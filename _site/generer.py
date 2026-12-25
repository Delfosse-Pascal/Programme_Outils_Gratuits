# -*- coding: utf-8 -*-
r"""Améthystème : générateur du site de Programme_Outils_Gratuits. Prompt v11, thème Géode.

Relance (depuis n'importe où) :  python _site\generer.py            (tout, inscription comprise)
                                  python _site\generer.py --sans-inscription
Lit   : Programmes/<catégorie>/<logiciel>/index.html (fiches.py), captures.py (vignettes et couleurs), medias.py (mesures des sons). Aucun original n'est modifié.
Écrit : index.html (avec toutes les catégories), pages/*.html (une page par logiciel, une par catégorie, essai, trousse, écoute),
        _site/ambiances.js, donnees.js, empreintes.js, spectres/*.js, site.json, musique.html,
        puis contrôle le contraste (échec = code de sortie 1) et inscrit le site.
Un logiciel ajouté dans Programmes/<catégorie>/ avec sa fiche apparaît partout à la génération suivante.
"""
import bisect
import datetime
import html
import json
import math
import os
import re
import subprocess
import sys
import unicodedata
from urllib.parse import quote

import numpy as np
from PIL import Image

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

SITE = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.dirname(SITE)

def trouver_bureau():
    """Dossier qui contient la bibliothèque des sites : le Bureau, un cran au-dessus du site, plus haut pendant un essai."""
    d = os.path.dirname(RACINE)
    while not os.path.isdir(os.path.join(d, "11111111", "_Bibliotheque_Sites")):
        if os.path.dirname(d) == d:
            return os.path.dirname(RACINE)
        d = os.path.dirname(d)
    return d


BUREAU = trouver_bureau()
MONTEE = os.path.relpath(BUREAU, RACINE).replace("\\", "/") + "/"   # de la racine du site au Bureau
BIBLIO = os.path.join(BUREAU, "11111111", "_Bibliotheque_Sites")
PAGES = os.path.join(RACINE, "pages")
ID = "Programme_Outils_Gratuits"
AUJOURDHUI = datetime.date.today().isoformat()
PALETTE = "geode"   # réponse de l'utilisateur : thème 32
NUIT, BLANC, FLAMME, SOIR, CITRINE = "#17151a", "#f5edfb", "#d9a6ff", "#241f2a", "#ffce6b"   # couleurs fixes de l'univers : roche, quartz, améthyste claire, cavité, citrine

sys.path.insert(0, SITE)
import captures  # noqa: E402  (vignettes et couleurs)
import fiches  # noqa: E402  (les fiches de Programmes)
import medias  # noqa: E402  (mesures des sons et cache)
import themes  # noqa: E402  (les 36 thèmes du catalogue)
from couleurs import chroma, dist, hexa, hls, hx, lum, mix, oklab, oklch_rgb, ratio, vers_hls  # noqa: E402

MODULES = {
    "galaxie": True, "curseur": True, "dock": True, "roue": True, "inondation": True, "lumiere": True, "aurore": True,
    "revelations": True, "camera": True, "decodage": True, "barre": True, "console": True, "allumage": True, "veille": True,
    "mur": True, "carte": True, "spectre": True, "onde": True, "ruban": True, "du_jour": True, "garde_fou": True, "spectacle": True,
    "sons": True, "geode": True, "essai": True, "trousse": True,
    "narration": False, "atelier": False, "capteurs": False, "ia_locale": False, "hud": False, "inclinaison": False, "synesthesie": False,
}
NB_GRAINES = 8
PAUSE = {"accueil": 75, "pages": 180}   # secondes sans action avant l'écran de pause ; plus long là où on lit


# ------------------------------------------------------------------------------------------------ nombres et mots
assert abs(ratio((255, 255, 255), (0, 0, 0)) - 21) < 1e-6 and hexa(hx("#13547a")) == "#13547a"
assert dist(oklch_rgb(0.7, 0.1, 140), oklch_rgb(0.7, 0.1, 140)) == 0 and hexa(oklch_rgb(1, 0, 0)) == "#ffffff"


def nombre(x, d=1):
    x = math.floor(x * 10 + 0.5) / 10 if d == 1 else x   # 6,25 donne 6,3, comme S.cadence
    s = f"{x:,.{d}f}".replace(",", "\u202f").replace(".", ",")
    return s[:-2] if d == 1 and s.endswith(",0") else s

def duree_fr(s):
    """Même règle que S.duree : arrondi avant découpe, jamais « 0,0 s »."""
    if s < 9.95:
        return f"{nombre(max(1, math.floor(s * 10 + 0.5)) / 10)}\u00a0s"
    s = math.floor(s + 0.5)
    if s < 60:
        return f"{s}\u00a0s"
    if s < 3600:
        return f"{s // 60}\u00a0min\u00a0{s % 60:02d}\u00a0s"
    return f"{s // 3600}\u00a0h\u00a0{s % 3600 // 60:02d}\u00a0min"


def mmss(s):
    s = int(round(s))
    return f"{s // 3600}:{s % 3600 // 60:02d}:{s % 60:02d}" if s >= 3600 else f"{s // 60}:{s % 60:02d}"


assert duree_fr(4.24) == "4,2\u00a0s" and duree_fr(4.25) == "4,3\u00a0s" and duree_fr(0.01) == "0,1\u00a0s" and duree_fr(59.7) == "1\u00a0min\u00a000\u00a0s"
assert duree_fr(131) == "2\u00a0min\u00a011\u00a0s" and nombre(1771, 0) == "1\u202f771" and mmss(4596) == "1:16:36"
def poids_fr(o):
    """Même règle que S.poids."""
    return f"{nombre(o / 1e9)}\u00a0Go" if o >= 999.95e6 else f"{nombre(o / 1e6)}\u00a0Mo" if o >= 999.5e3 else f"{nombre(o / 1e3, 0)}\u00a0Ko"


assert poids_fr(1659704) == "1,7\u00a0Mo" and poids_fr(116405) == "116\u00a0Ko" and poids_fr(6482409472) == "6,5\u00a0Go"


# ------------------------------------------------------------------------------------------------ catalogue
LICENCES = [("Open source", "code public, gratuit"), ("Gratuit", "sans payer, code fermé"), ("Freemium", "version gratuite, options payantes"), ("Payant", "à acheter après l’essai")]
SYSTEMES = ["Windows", "macOS", "Linux", "Android", "iOS"]
VIDES = set("a au aux avec ce ces cette comme dans de des du elle en entre est et il ils la le les leur leurs mais ne ou où par pas plus pour qu que qui sa sans se ses son sont sur un une vos votre vous y à été être tout tous toute toutes chaque plusieurs depuis sous peut permet propose offre fichier fichiers logiciel outil programme".split())


def sans_accent(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if not unicodedata.category(c).startswith("M")).lower()


def mots(t):
    return [m[:-1] if len(m) > 4 and m[-1] in "sx" else m for m in re.findall(r"[a-z0-9]{2,}", sans_accent(t)) if m not in VIDES]


def ressemblances(M):
    """Deux logiciels se ressemblent quand leurs fiches emploient les mêmes mots rares (TF-IDF, cosinus) ; la catégorie compte pour un quart."""
    textes = [mots(" ".join([m["usage"]] * 3 + [m["slogan"], m["resume"], *m["fonctions"]])) for m in M]
    voc = {w: k for k, w in enumerate(sorted({w for t in textes for w in t}))}
    X = np.zeros((len(M), len(voc)))
    for i, t in enumerate(textes):
        for w in t:
            X[i, voc[w]] += 1
    X = np.log1p(X) * np.log(len(M) / (X > 0).sum(0))
    X /= np.linalg.norm(X, axis=1, keepdims=True)
    c = np.array([m["cat"] for m in M])
    return 0.75 * (X @ X.T) + 0.25 * (c[:, None] == c[None])


def ecarter(P, ecart, tours=400):
    """Pousse les points trop proches jusqu'à l'écart voulu, sans sortir du disque de rayon 1. « ecart » : une valeur, ou une matrice."""
    for _ in range(tours):
        d = P[:, None] - P[None]
        n = np.linalg.norm(d, axis=2) + np.eye(len(P))
        manque = np.clip(ecart - n, 0, None) * (1 - np.eye(len(P)))
        P = P + (d / np.maximum(n, 1e-6)[..., None] * manque[..., None]).sum(1) * 0.25
        r = np.linalg.norm(P, axis=1, keepdims=True)
        P = np.where(r > 1, P / r, P)
    return P


def tournesol(n):
    k = np.arange(n) + 0.5
    return np.sqrt(k / n)[:, None] * np.stack([np.cos(k * 2.399963), np.sin(k * 2.399963)], 1)


def voisinage(S):
    """La carte des ressemblances (t-SNE, départ fixe) ramenée dans un disque."""
    n, D2 = len(S), 2 * (1 - S)
    P = np.zeros((n, n))
    for i in range(n):   # largeur de chaque gaussienne : environ 12 voisins qui comptent
        a, b, d = 1e-3, 1e3, np.delete(D2[i], i)
        for _ in range(50):
            m = math.sqrt(a * b)
            p = np.exp(-(d - d.min()) * m)
            p /= p.sum()
            if math.exp(-(p * np.log(p + 1e-12)).sum()) > 12:
                a = m
            else:
                b = m
        P[i, np.arange(n) != i] = p
    P = np.maximum((P + P.T) / (2 * n), 1e-12)
    Y, V = tournesol(n) * 1e-2, np.zeros((n, 2))
    for t in range(700):
        d = Y[:, None] - Y[None]
        q = 1 / (1 + (d ** 2).sum(2))
        np.fill_diagonal(q, 0)
        g = 4 * (((P * (8 if t < 150 else 1) - q / q.sum()) * q)[..., None] * d).sum(1)
        V = (0.5 if t < 150 else 0.8) * V - 60 * g
        Y = Y + V
        Y -= Y.mean(0)
    r = np.linalg.norm(Y, axis=1)
    rang = np.sqrt((np.argsort(np.argsort(r)) + 0.5) / n)
    return ecarter(Y / np.maximum(r, 1e-9)[:, None] * rang[:, None], 0.092)


def grappes(M, cats):
    """Une grappe par catégorie, assez écartée des autres pour se lire d'un coup d'œil."""
    nb = np.array([len(c["l"]) for c in cats])
    R = 0.047 * np.sqrt(nb)
    C = ecarter(tournesol(len(cats)) * 0.86, R[:, None] + R[None] + 0.035, 1500)
    C *= min(1, 0.985 / (np.linalg.norm(C, axis=1) + R).max())
    return np.concatenate([C[k] + tournesol(n) * R[k] for k, n in enumerate(nb)])


def lire_collection():
    """Les logiciels dans l'ordre des catégories : fiche, mesures de la capture, voisins, places dans la géode."""
    captures.main()
    mes = medias.lire_json("captures.json", {})
    M, cats = [], []
    for f in fiches.lire_tout():
        if not cats or cats[-1]["dossier"] != f["cat"]:
            cats.append({"k": len(cats), "nom": f["cat"].replace("'", "’"), "slug": fiches.slug(f["cat"]), "dossier": f["cat"], "l": []})
        s, dl = fiches.slug(f["nom"]), f["dl"]
        fichier = f["fichiers"][0]
        lic, _, detail = dl["Type de licence"].partition(".")
        detail = detail.strip().rstrip(".")
        sys_ = dl["Systèmes compatibles"]
        m = {"i": len(M), "slug": s, "nom": f["nom"], "cat": cats[-1]["k"], "usage": f["usage"], "slogan": f["slogan"].rstrip("."), "resume": f["resume"], "note": f["note"], "version": dl["Version"], "systemes": sys_,
             "sys": sum(1 << k for k, x in enumerate(SYSTEMES) if re.search(rf"\b{x}\b", sys_)) or 32, "lic": [x[0] for x in LICENCES].index(lic), "detail": detail if detail.lower() != lic.lower() else "",
             "site": dl["Site officiel"], "sha": dl["Empreinte SHA-256"], "fichier": fichier, "rel": f"Programmes/{f['cat']}/{f['dossier']}", "poids": os.path.getsize(os.path.join(fiches.SOURCE, f["cat"], f["dossier"], fichier)),
             "fonctions": f["listes"]["fonctionnalités"], "avantages": f["listes"]["avantages"], "installation": f["listes"]["installation"], "c": mes[s]["c"], "w": mes[s]["w"], "h": mes[s]["h"], "page": f"logiciel-{s}.html"}
        for k in ("nom", "slogan", "resume", "note", "detail", "usage", "systemes"):
            m[k] = m[k].replace("'", "’")
        for k in ("fonctions", "avantages", "installation"):
            m[k] = [x.replace("'", "’") for x in m[k]]
        M.append(m)
        cats[-1]["l"].append(m)
    assert len({m["slug"] for m in M}) == len(M), "deux logiciels du même nom"
    S = ressemblances(M)
    G, V = grappes(M, cats), voisinage(S)
    np.fill_diagonal(S, -1)
    for m, s, g, v in zip(M, S, G, V):
        m["vois"], m["g"], m["v"] = [int(k) for k in np.argsort(-s, kind="stable")[:6]], g, v
    pres = np.argsort(np.linalg.norm(V[:, None] - V[None], axis=2) + 9 * np.eye(len(M)), axis=1)[:, :12]
    return M, cats, float(np.mean([len(set(m["vois"]) & set(p)) / 6 for m, p in zip(M, pres)]))


def lire_musiques(M):
    """Les mp3, du plus long au plus court ; chacun prend les couleurs d'un logiciel aux teintes vives."""
    src, an = medias.recenser(), medias.lire_json("analyses.json", {})
    if set(src) != set(an):
        subprocess.run([sys.executable, os.path.join(SITE, "medias.py")], check=True)
        an = medias.lire_json("analyses.json", {})
    l = [{"id": k, "titre": re.sub(r"\s*\([^)]*kbit[^)]*\)", "", os.path.splitext(os.path.basename(s["rel"]))[0]), "rel": s["rel"], "poids": s["poids"], **an[k]} for k, s in src.items() if k in an]
    l.sort(key=lambda m: -m["duree"])
    vifs = sorted((m for m in M if not any(bleu(c) for c in m["c"][:2])), key=lambda m: -chroma(hx(m["c"][0])))[:26]
    for k, m in enumerate(l):
        m["c"] = vifs[k * 2 % len(vifs)]["c"]
    return l


def bleu(c):
    _, a, b = oklab(hx(c))
    return math.hypot(a, b) > 0.02 and 200 <= math.degrees(math.atan2(b, a)) % 360 <= 268


# ------------------------------------------------------------------------------------------------ ambiances (thèmes)
AURORE = 0.16    # voile du moteur de lumière / de l'aurore au fond de page
VERRE = 0.12     # transparence des panneaux de verre


def lum_np(rgb):
    v = rgb / 255
    v = np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    return v @ np.array([0.2126, 0.7152, 0.0722])


def lums(fonds, T=None):
    """Luminances triées (dédoublonnées) des fonds fixes + des voiles de lumière et de verre teintés par chaque couleur de T."""
    L = [lum(f) for f in fonds]
    if T is not None:
        f, c = np.array(fonds[0], float), np.array(fonds[1], float)
        L += lum_np(f * (1 - AURORE) + T * AURORE).tolist() + lum_np(c * (1 - VERRE) + T * VERRE).tolist()
    return sorted(set(round(x, 7) for x in L))


def pire(c, L):
    """Ratio minimal de c contre une liste triée de luminances de fond (le pire fond est celui de luminance la plus proche)."""
    lc = lum(c)
    i = bisect.bisect(L, lc)
    return min((max(lc, l) + 0.05) / (min(lc, l) + 0.05) for l in L[max(0, i - 1):i + 1])


def ajuster(c, L, cible, sens):
    h, l, s = vers_hls(c)
    for _ in range(120):
        col = hls(h, l, s)
        if pire(col, L) >= cible:
            return col
        l = min(1.0, max(0.0, l + 0.01 * sens))
    col = (255, 255, 255) if sens > 0 else (0, 0, 0)
    assert pire(col, L) >= cible, (hexa(c), cible)
    return col


def ambiance(cs, T, fond_nuit=None, fond_jour=None):
    """Six couleurs par mode. La teinte des fonds vient de la couleur la plus saturée ; les accents sont celles qui le restent après ajustement."""
    h0, _, s0 = vers_hls(max(cs, key=chroma))
    res = {}
    for mode in ("jour", "nuit"):
        if mode == "nuit":   # la nuit (fond imposé par une palette : son « fond nuit »)
            fond, carte_, sens = hls(h0, 0.065, min(s0, 0.55)), hls(h0, 0.12, min(s0, 0.45)), +1
            if fond_nuit:
                fond = hx(fond_nuit)
                carte_ = mix(mix(fond, (255, 255, 255), 0.06), max(cs, key=chroma), 0.08)
            texte0, bord0 = hls(h0, 0.93, 0.35), hls(h0, 0.5, 0.3)
        else:                # le jour
            fond, carte_, sens = hls(h0, 0.95, min(s0, 0.55)), hls(h0, 0.985, 0.5), -1
            if fond_jour:
                fond = hx(fond_jour)
                carte_ = mix(fond, (255, 255, 255), 0.6)
            texte0, bord0 = hls(h0, 0.13, 0.5), hls(h0, 0.5, 0.3)
        L = lums([fond, carte_], T)
        texte = ajuster(texte0, L, 7.0, sens)
        k = max(range(len(cs)), key=lambda k: chroma(ajuster(cs[k], L, 4.8, sens)))
        a1 = ajuster(cs[k], L, 4.8, sens)
        a2 = max((ajuster(c, L, 3.3, sens) for j, c in enumerate(cs) if j != k), key=chroma)
        Lb = lums([fond, carte_])
        bord = ajuster(bord0, Lb, 3.0, sens)
        res[mode] = [hexa(x) for x in (fond, carte_, texte, a1, a2, bord)]
        res[mode + "_min"] = {"texte": pire(texte, L), "accent1": pire(a1, L), "accent2": pire(a2, L),
                              "bordure": pire(bord, Lb), "fond/accent1": ratio(fond, a1)}
    return res

def graines(M):
    """NB_GRAINES thèmes pris dans les captures : les plus éloignés les uns des autres (OKLab), rangés par teinte. Rend aussi le thème le plus proche de chaque logiciel."""
    L = np.array([[*oklab(hx(m["c"][0])), *(0.5 * np.array(oklab(hx(m["c"][1]))))] for m in M])
    vifs = [k for k, m in enumerate(M) if chroma(hx(m["c"][0])) > 0.09]
    pris = [max(vifs, key=lambda k: chroma(hx(M[k]["c"][0])))]
    while len(pris) < NB_GRAINES:
        pris.append(max(vifs, key=lambda k: min(np.linalg.norm(L[k] - L[p]) for p in pris)))
    pris.sort(key=lambda k: math.atan2(L[k][2], L[k][1]))
    res = {"logiciel-" + M[k]["slug"]: {"n": M[k]["nom"], "g": M[k]["c"][:2]} for k in pris}
    return res, {m["slug"]: "logiciel-" + M[pris[int(np.argmin(np.linalg.norm(L[pris] - L[m["i"]], axis=1)))]]["slug"] for m in M}


def palettes(T):
    return {slug: {"n": nom, "g": cs, "a": ambiance([hx(c) for c in cs], T, fn, fj), "p": 1, "f": themes.famille(n)} for n, slug, nom, cs, fn, fj in themes.roue()}

# ------------------------------------------------------------------------------------------------ HTML commun
E = html.escape
EXT = """<link rel="canonical" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.png" type="image/png">
<link rel="icon" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/favicondepascal.ico" type="image/x-icon">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/style.css">
<link rel="stylesheet" href="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/basedusite.css">
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/script.js" defer></script>
<script src="https://filedn.eu/llN3kr5vmyEBPIWCwFj3O6h/Site_Web/menu.js" defer></script>"""
SOCIAL = """<nav class="social-menu" aria-label="Réseaux sociaux">
  <ul>
    <li><a href="https://fr.pinterest.com/pascal509/mes-tableaux-tous-genre/" target="_blank" rel="noopener">Pinterest</a></li>
    <li><a href="https://www.flickr.com/photos/delfossepascal" target="_blank" rel="noopener">Flickr</a></li>
    <li><a href="https://www.tumblr.com/lestoilesdepascal" target="_blank" rel="noopener">Tumblr</a></li>
    <li><a href="https://x.com/PascalDelfossee" target="_blank" rel="noopener">X</a></li>
    <li><a href="https://www.youtube.com/c/DelfossePascal" target="_blank" rel="noopener">YouTube</a></li>
  </ul>
</nav>"""

def bouton_dock(ident, glyphe, lib, extra=""):
    return (f'<button id="{ident}" class="dock-btn" type="button"{extra}><span class="dock-ico" aria-hidden="true">'
            f'<span class="glyphe">{glyphe}</span></span><span class="dock-lib">{lib}</span></button>')

def dock(R):
    """Barre de commandes fixée en haut ; ordre imposé (prompt §8-D) : Accueil, Police, Thèmes, Musique, puis Console, Hasard, Spectacle."""
    b = [f'<a id="btn-accueil" class="dock-btn" href="{R}index.html" aria-label="Accueil"><span class="dock-ico" aria-hidden="true"><span class="glyphe">⌂</span></span><span class="dock-lib">Accueil</span></a>',
         '<button id="btn-police" class="dock-btn" type="button" aria-label="Changer de police"><span class="dock-ico" aria-hidden="true"><span class="glyphe glyphe-police">Aa</span></span><span class="dock-lib">Calligraphie</span></button>',
         bouton_dock("btn-ambiances", "◐", "Thèmes", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Thèmes : ouvrir la roue des thèmes"'),
         '<button id="btn-musique" class="dock-btn" type="button" aria-label="Musique : ouvrir le lecteur en fenêtre"><span class="dock-ico" aria-hidden="true"><i class="eq"><b></b><b></b><b></b></i><span class="glyphe">♫</span></span><span class="dock-lib">Musique</span></button>',
         bouton_dock("btn-console", "⌘", "Console", ' aria-haspopup="dialog" aria-expanded="false" aria-label="Console de bord (Ctrl+K)" aria-keyshortcuts="Control+K /"'),
         bouton_dock("btn-hasard", "⚄", "Hasard", ' aria-label="Un logiciel au hasard"'),
         bouton_dock("btn-spectacle", "✺", "Spectacle", ' aria-haspopup="dialog" aria-label="Spectacle : les logiciels en plein écran"')]
    return '<div class="dock" role="toolbar" aria-label="Outils du site">\n  ' + "\n  ".join(b) + "\n</div>"


def page(titre, desc, R, corps, attrs="", lecteur=False, classe="", modules=()):
    B = ("../" if R else "") + MONTEE
    corps = re.sub(r" ([:;?!»%])(?=[\s<.,\"])", "\u00a0\\1", corps).replace("« ", "«\u00a0").replace(" · ", " ·\u00a0")   # jamais de signe orphelin en bout de ligne
    css = "" if lecteur else f'\n<link rel="stylesheet" href="{R}_site/pieces.css">'
    css += "".join(f"\n<link rel=\"stylesheet\" href=\"{R}_site/{m}.css\">" for m in modules if m != "empreintes")
    tete = f"""<!DOCTYPE html>
<html lang="fr" data-racine="{R}" data-bureau="{B}"{attrs}{' data-lecteur' if lecteur else ''}>
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(titre)}</title>
<meta name="description" content="{E(desc)}">
{EXT}
<!-- Nos fichiers APRÈS les externes : ils ont le dernier mot. capacites.js et ambiances.js sont synchrones (radar, anti-flash) -->
<script src="{R}_site/capacites.js"></script>
<script src="{R}_site/ambiances.js"></script>
<link rel="stylesheet" href="{R}_site/site.css">{css}
<script src="{B}11111111/_Bibliotheque_Sites/sites.js" defer></script>
<script src="{R}_site/donnees.js" defer></script>
<script src="{R}_site/site.js" defer></script>"""
    if lecteur:
        return tete + f'\n</head>\n<body class="{classe}">\n{corps}\n</body>\n</html>\n'
    js = "".join(f'\n<script src="{R}_site/{m}.js" defer></script>' for m in modules)
    return tete + f"""
<script src="{R}_site/effets.js" defer></script>
<script src="{R}_site/lumiere.js" defer></script>{js}
</head>
<body class="{classe}">
<a class="saut" href="#contenu">Aller au contenu</a>
{dock(R)}
{SOCIAL}
<header class="ancre-menu"></header>
<canvas id="lumiere" aria-hidden="true"></canvas>
<div id="aurore" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
<div id="barre-lecture" aria-hidden="true"></div>
<svg class="filtres" width="0" height="0" aria-hidden="true" focusable="false"><filter id="verre" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".008 .013" numOctaves="2" seed="7"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter></svg>
{corps}
<footer class="ruban" aria-label="Tous les logiciels"></footer>
</body>
</html>
"""


def ecrire(chemin, texte):
    os.makedirs(os.path.dirname(chemin), exist_ok=True)
    with open(chemin, "w", encoding="utf-8", newline="\n") as f:
        f.write(texte)


def graphemes(texte):
    out = []
    for ch in texte:
        if out and unicodedata.category(ch).startswith("M"):
            out[-1] += ch
        else:
            out.append(ch)
    return out


def titre_cinetique(texte, balise="h1", ident="titre-site"):
    """Lettres groupées par mot (la ligne ne se coupe qu'entre deux mots) ; avant d'apparaître, chaque lettre est un germe de cristal (calque ::before)."""
    i, mots = 0, []
    for mot in texte.split(" "):
        g = graphemes(mot)
        mots.append('<span class="mot">' + "".join(f'<span class="l" style="--i:{i + k}">{E(ch)}</span>' for k, ch in enumerate(g)) + "</span>")
        i += len(g) + 1
    return f'<{balise} id="{ident}" class="titre-cinetique" aria-label="{E(texte)}"><span aria-hidden="true">{" ".join(mots)}</span></{balise}>'


def fil(R, *etapes):
    t = f'<nav class="fil" aria-label="Fil d’Ariane"><a href="{R}index.html">Accueil</a>'
    for nom, lien in etapes:
        t += '<span aria-hidden="true"> › </span>' + (f'<a href="{lien}">{E(nom)}</a>' if lien else f'<span aria-current="page">{E(nom)}</span>')
    return t + "</nav>"

def pluriel(n, mot, mots=None):
    return f"{nombre(n, 0)} {(mots or mot + 's') if n > 1 else mot}"



# ------------------------------------------------------------------------------------------------ géodes, cartes et pages
PHRASES = {
    "animation-3d-et-plans": "Modeler en trois dimensions, dessiner un plan, animer un personnage image par image.",
    "antivirus-et-protection": "Chercher un virus, un logiciel espion ou une publicité de trop.",
    "audio-et-creation-musicale": "Enregistrer, convertir, écrire une partition, répéter à distance, mixer.",
    "bureautique": "Textes, tableaux, présentations, formules et mises en page.",
    "capture-d-ecran-et-streaming": "Photographier l’écran, le filmer, l’annoter ou le diffuser en direct.",
    "cartes-mentales-et-diagrammes": "Poser ses idées en arbre, tracer un schéma ou un organigramme.",
    "decompresseur": "Ouvrir et créer des archives ZIP, 7z ou RAR.",
    "dessin-et-polices": "Peindre, dessiner en vectoriel, créer ou ranger ses polices.",
    "developpement": "Écrire du code, comparer des versions, suivre des bogues, créer un jeu.",
    "ecriture-et-traduction": "Écrire un roman ou un scénario sans distraction, corriger, traduire.",
    "education-sciences-et-donnees": "Réviser, taper au clavier, enseigner, cartographier, explorer des données.",
    "finances-et-gestion-d-entreprise": "Tenir ses comptes, gérer une petite entreprise, suivre des prix.",
    "lecteurs-multimedia": "Lire ses films et sa musique, ranger sa médiathèque.",
    "livres-numeriques-et-bibliotheque": "Lire, convertir et classer ses livres, emporter Wikipédia hors ligne.",
    "messagerie-et-communication": "Courriels, messages, appels et réunions en vidéo.",
    "montage-et-conversion-video": "Couper, monter, sous-titrer et convertir une vidéo.",
    "mots-de-passe-et-chiffrement": "Garder ses mots de passe à l’abri, chiffrer ses fichiers.",
    "notes-taches-et-projets": "Prendre des notes, tenir une liste, suivre un projet.",
    "photo-et-images": "Développer, retoucher, convertir et classer ses photos.",
    "recuperation-de-donnees": "Retrouver des fichiers effacés ou une partition perdue.",
    "reseau-serveurs-et-bureau-a-distance": "Surveiller un réseau, dépanner un ordinateur à distance, protéger un serveur.",
    "sauvegarde-et-synchronisation": "Copier ses fichiers ailleurs avant d’en avoir besoin.",
    "sites-web-et-serveurs": "Construire un site, tenir un forum ou un blog, monter un serveur local.",
    "stockage-partage-et-telechargement": "Stocker en ligne, envoyer de gros fichiers, accélérer un téléchargement.",
    "utilitaires-et-systemes": "Chercher un fichier, préparer une clé USB, essayer un autre système.",
    "vpn-et-vie-privee": "Chiffrer sa connexion, partager sans se montrer, régler la confidentialité de Windows.",
}
SIGNES = ["◆", "◇", "◈", "⬖"]   # une licence se lit au signe et au mot, jamais à la couleur seule
G = lambda c: f'geode-{c["slug"]}.html'


def druse(l, graine):
    """Une géode ouverte, un cristal par logiciel : sa longueur suit le poids du fichier, sa teinte vient de sa capture mêlée d'améthyste."""
    r, W, H_ = np.random.default_rng(graine), 320, 214
    P = lambda a, rx, ry: (W / 2 + math.cos(a) * rx, H_ / 2 + math.sin(a) * ry)
    pts = lambda q: " ".join(f"{x:.0f},{y:.0f}" for x, y in q)
    def tour(rx, ry, f, n=26):
        return [P(k / n * math.tau, rx * (1 - f * b), ry * (1 - f * b)) for k, b in enumerate(np.convolve(np.tile(bosses, 3), [0.25, 0.5, 0.25], "same")[26:52])]
    bosses = r.random(26)
    h = "".join(f'<polygon class="dr{k}" points="{pts(tour(rx, ry, f))}"/>' for k, (rx, ry, f) in enumerate([(158, 105, 0.12), (143, 93, 0.09), (133, 85, 0.07), (123, 77, 0.05)]))
    n = len(l)
    C = []
    for k, m in enumerate(l):
        a = (k + 0.5) / n * math.tau + (r.random() - 0.5) * 2 / n + math.pi / 2
        C.append((math.sin(a), a, m))
    for s, a, m in sorted(C, key=lambda c: c[0]):
        t = (math.log10(m["poids"]) - 5) / 4.9   # 116 Ko → 0 ; 6,5 Go → 1
        bx, by = P(a, 116, 71)
        dx, dy = W / 2 - bx, H_ / 2 - by
        d = math.hypot(dx, dy)
        L_, e = 26 + 54 * t, 7 + 5 * t + 9 / math.sqrt(n)
        L_ = min(L_, d * 0.92)
        dx, dy = dx / d, dy / d
        q = lambda u, v: (bx + dx * u - dy * v, by + dy * u + dx * v)
        c = mix(vers_clair(hx(m["c"][0])), hx("#a04fe0"), 0.55)
        h += (f'<g fill="{hexa(c)}"><polygon points="{pts([q(-3, -e), q(L_ * 0.74, -e), q(L_, -e * 0.1), q(L_ * 0.66, e * 0.25), q(-3, e * 0.25)])}"/>'
              f'<polygon class="dc" points="{pts([q(-3, e * 0.25), q(L_ * 0.66, e * 0.25), q(L_, -e * 0.1), q(L_ * 0.72, e), q(-3, e)])}"/></g>')
    return f'<svg class="druse" viewBox="0 0 {W} {H_}" aria-hidden="true" focusable="false">{h}</svg>'


def vers_clair(c):
    while lum(c) < 0.3:
        c = mix(c, hx(BLANC), 0.8)
    return c


def licence(m):
    return f'<b class="licence"><i aria-hidden="true">{SIGNES[m["lic"]]}</i> {LICENCES[m["lic"]][0]}</b>'


def carte(m, R):
    """Un cristal du mur : capture, nom, usage, licence, poids (mêmes balises que carte() dans effets.js)."""
    return (f'<article class="cristal" data-i="{m["i"]}" style="--c1:{m["c"][0]};--c2:{m["c"][1]}"><a class="cristal-lien" href="{R}pages/{m["page"]}"><span class="cristal-vue"><img src="{R}_site/miniatures/l-{m["slug"]}.jpg" alt="" width="480" height="299" loading="lazy" decoding="async"></span>'
            f'<span class="cristal-nom">{E(m["nom"])}</span><span class="cristal-usage">{E(m["usage"])}</span><span class="cristal-meta">{licence(m)}<small>{poids_fr(m["poids"])}</small></span></a>'
            f'<button type="button" class="ajouter" data-trousse="{m["i"]}" aria-pressed="false" aria-label="{E(m["nom"])} dans la trousse">＋</button></article>')


def liens(l, R):
    return "".join(f'<li><a href="{R}pages/{m["page"]}" data-i="{m["i"]}">{E(m["nom"])}</a> <small>{E(m["usage"])}</small></li>' for m in l)


def total(l):
    return poids_fr(sum(m["poids"] for m in l))


def geode_carte(c, R=""):
    l = c["l"]
    noms = [m["nom"] for m in l]
    debut = ", ".join(noms[:3 if len(l) > 4 else 4])
    return (f'<li class="geode" id="cat-{c["slug"]}"><a class="geode-lien" href="{R}pages/{G(c)}">{druse(l, c["k"] + 7)}<h3>{E(c["nom"])}</h3></a>'
            f'<p class="geode-compte"><b>{pluriel(len(l), "logiciel")}</b> · {total(l)}</p><p class="geode-phrase">{PHRASES[c["slug"]]}</p>'
            f'<details><summary>{E(debut)}{f" et {len(l) - 3} autres" if len(l) > 4 else ""}</summary><ul>{liens(l, R)}</ul></details></li>')


def page_accueil(M, cats, mus):
    n, par = len(M), [sum(m["lic"] == k for m in M) for k in range(4)]
    corps = f"""<main id="contenu" class="accueil">
<section class="hero soir" id="zone-mur" aria-labelledby="titre-site">
  <div class="hero-texte">
    {titre_cinetique("Améthystème")}
    <p class="sous-titre"><span data-compte="{n}">{n}</span> logiciels rangés dans <span data-compte="{len(cats)}">{len(cats)}</span> géodes. {par[0]} sont open source, {par[1]} gratuits, {par[2]} ont une version gratuite et {par[3]} s’essaient avant l’achat.</p>
    <form class="hero-cherche" id="hero-cherche" role="search"><label for="hero-q">Que voulez-vous faire ?</label><span class="hero-champ"><input id="hero-q" type="search" autocomplete="off" placeholder="retoucher une photo"><button type="submit" class="bouton bouton-plein">Chercher</button></span></form>
    <div class="actions"><a class="bouton" href="#categories">Voir les {len(cats)} catégories</a><button type="button" class="bouton" data-spectacle>✺ Spectacle</button></div>
  </div>
  <div class="hero-toile" id="zone-toile"><div id="geode"></div></div>
</section>

<section class="categories" id="categories" aria-labelledby="t-categories">
  <div class="categories-tete"><h2 id="t-categories" class="titre-section">Les {len(cats)} catégories</h2><button type="button" class="bouton" id="tout-ouvrir" aria-pressed="false">Ouvrir toutes les listes</button></div>
  <ul class="geodes">{"".join(geode_carte(c) for c in cats)}</ul>
</section>

<section class="presentation revele" aria-labelledby="t-presentation">
  <h2 id="t-presentation" class="titre-section">Une bibliothèque de pierre</h2>
  <div class="presentation-corps">
    <p class="intro">Nous sommes en 2086. Les logiciels ne se rangent plus dans des dossiers, ils poussent dans la roche. Chaque catégorie est une géode, chaque logiciel un <strong>cristal</strong>\u00a0: plus son fichier est lourd, plus il est long. Le plus petit pèse {poids_fr(min(m["poids"] for m in M))}, le plus gros {poids_fr(max(m["poids"] for m in M))}.</p>
    <p class="intro">La version complète du site range les fichiers dans le dossier Programmes. La copie publiée en ligne ne les contient pas\u00a0: prenez-les sur le site officiel, donné par chaque fiche. Les {n} empreintes SHA-256 ont été relues une par une et correspondent aux fiches. Aucun antivirus n’a été passé\u00a0: faites-le avant d’installer.</p>
    <p class="intro">Le bouton ＋ met un logiciel dans votre trousse. <kbd>Ctrl</kbd> <kbd>K</kbd> cherche partout\u00a0: un nom, une catégorie, un besoin comme «\u00a0sauvegarde\u00a0».</p>
  </div>
</section>

<section class="du-jour revele" aria-labelledby="t-jour">
  <h2 id="t-jour" class="titre-section">Le cristal du jour</h2>
  <div id="cristal-du-jour" class="jour-carte"></div>
</section>

<section class="salles revele" aria-labelledby="t-salles">
  <h2 id="t-salles" class="titre-section">Trois autres salles</h2>
  <ul class="salles-liste">
    <li><a class="salle" href="pages/essai.html"><b>L’essai de pureté</b><span>Déposez un installateur\u00a0: son empreinte est calculée ici et comparée aux {n} fiches. Vous savez s’il est identique, différent ou inconnu.</span></a></li>
    <li><a class="salle" href="pages/trousse.html"><b>La trousse</b><span>Les logiciels que vous mettez de côté, leur poids total, et une liste à copier ou à imprimer pour installer un PC.</span></a></li>
    <li><a class="salle" href="pages/ecoute.html"><b>La salle d’écoute</b><span>{pluriel(len(mus), "morceau", "morceaux")}, {duree_fr(sum(m["duree"] for m in mus))} en tout, avec leur onde et leur spectre.</span></a></li>
  </ul>
</section>

<section id="mur" class="mur-section" aria-labelledby="t-mur">
  <h2 id="t-mur" class="titre-section">Tous les logiciels</h2>
  <div class="mur-outils panneau">
    <label class="champ">Rechercher <input id="mur-recherche" type="search" autocomplete="off" placeholder="nom, besoin, système"></label>
    <label class="champ">Catégorie <select id="mur-cat"><option value="-1">Toutes</option>{"".join(f'<option value="{c["k"]}">{E(c["nom"])}</option>' for c in cats)}</select></label>
    <label class="champ">Trier <select id="mur-tri"></select></label>
    <div id="mur-lic" class="filtres" role="group" aria-label="Licence"></div>
  </div>
  <p class="mur-compte" aria-live="polite">{n} logiciels</p>
  <div class="mur" id="mur-grille">{"".join(carte(m, "") for m in M)}</div>
</section>
</main>"""
    ecrire(os.path.join(RACINE, "index.html"), page(f"Améthystème · {n} logiciels en {len(cats)} géodes", f"{n} logiciels, la plupart pour Windows, classés en {len(cats)} catégories, avec fiche, capture, licence, poids et empreinte. Fonctionne hors ligne.",
                                                    "", corps, ' data-page="accueil"', classe="page-accueil", modules=("geode",)))


def pages_geodes(M, cats):
    R = "../"
    for k, c in enumerate(cats):
        l, av, ap = c["l"], cats[k - 1], cats[(k + 1) % len(cats)]
        lic = ", ".join(f"{sum(m['lic'] == j for m in l)} {LICENCES[j][0].lower()}{'s' if j in (1, 3) and sum(m['lic'] == j for m in l) > 1 else ''}" for j in range(4) if any(m["lic"] == j for m in l))
        autres = "".join(f'<li><a class="mini" href="{G(x)}"{" aria-current=page" if x is c else ""}>{E(x["nom"])} <small>{len(x["l"])}</small></a></li>' for x in cats)
        corps = f"""<main id="contenu" class="une-geode">
{fil(R, ("Les catégories", "../index.html#categories"), (c["nom"], None))}
<div class="fiche-corps soir" id="zone-mur">
<div class="geode-grande" id="zone-toile">{druse(l, c["k"] + 7)}</div>
<section class="fiche-texte" aria-labelledby="titre-geode">
  {titre_cinetique(c["nom"], "h1", "titre-geode")}
  <p class="intro">{PHRASES[c["slug"]]}</p>
  <dl class="fiche-faits"><div><dt>Logiciels</dt><dd>{len(l)}</dd></div><div><dt>Poids total</dt><dd>{total(l)}</dd></div><div><dt>Licences</dt><dd>{lic}</dd></div></dl>
  <div class="actions"><button type="button" class="bouton" data-toute="{c["k"]}">＋ Tout mettre dans la trousse</button></div>
</section>
</div>
<section aria-labelledby="t-liste"><h2 id="t-liste" class="titre-section">Dans cette géode</h2><div class="mur">{"".join(carte(m, R) for m in l)}</div></section>
<nav class="voisins" aria-label="Catégories voisines"><a class="bouton" href="{G(av)}" rel="prev">← {E(av["nom"])}</a><a class="bouton" href="{G(ap)}" rel="next">{E(ap["nom"])} →</a></nav>
<nav aria-labelledby="t-autres"><h2 id="t-autres" class="titre-section">Toutes les catégories</h2><ul class="mots">{autres}</ul></nav>
</main>"""
        ecrire(os.path.join(PAGES, G(c)), page(f"{c['nom']} · Améthystème", f"{PHRASES[c['slug']]} {len(l)} logiciels.", R, corps, f' data-page="geode" data-cat="{k}"', classe="page-geode"))


def pages_logiciels(M, cats, proche):
    R = "../"
    for c in cats:
        for k, m in enumerate(c["l"]):
            av, ap = c["l"][k - 1], c["l"][(k + 1) % len(c["l"])]
            src, lienf = R + quote(m["rel"]) + "/", R + quote(f"{m['rel']}/{m['fichier']}")
            puces = lambda t, ident, l, b="ul": f'<section aria-labelledby="{ident}"><h2 id="{ident}">{t}</h2><{b}>{"".join(f"<li>{E(x)}</li>" for x in l)}</{b}></section>'
            corps = f"""<main id="contenu" class="fiche">
{fil(R, (c["nom"], G(c)), (m["nom"], None))}
<div class="fiche-corps soir" id="zone-mur">
<a class="fiche-vue" id="zone-toile" data-origine href="{src}Screenshot.png" target="_blank" rel="noopener" aria-label="Capture du site officiel de {E(m["nom"])}, en taille réelle"><img src="{src}Screenshot.png" data-secours="{R}_site/miniatures/l-{m["slug"]}.jpg" alt="Site officiel de {E(m["nom"])}" width="{m["w"]}" height="{m["h"]}" fetchpriority="high" decoding="async"><small class="fiche-legende">Le site officiel, photographié pour la fiche</small></a>
<section class="fiche-texte" aria-labelledby="titre-logiciel">
  {titre_cinetique(m["nom"], "h1", "titre-logiciel")}
  <p class="fiche-slogan">{E(m["slogan"])}</p>
  <p class="intro">{E(m["resume"])}</p>
  <p class="fiche-licence">{licence(m)} {E(m["detail"])}</p>
  <div class="actions"><a class="bouton bouton-plein" data-origine data-fichier href="{lienf}" download>Télécharger · {poids_fr(m["poids"])}</a><a class="bouton" href="{E(m["site"])}" target="_blank" rel="noopener">Site officiel ↗</a><button type="button" class="bouton" data-trousse="{m["i"]}" aria-pressed="false">＋ Mettre dans la trousse</button></div>
  <p class="fiche-absent" hidden>Cette copie du site ne contient pas les programmes\u00a0: passez par le site officiel.</p>
</section>
</div>
<aside class="fiche-note" aria-labelledby="t-note"><h2 id="t-note">À savoir avant d’installer</h2><p>{E(m["note"])}</p></aside>
<div class="fiche-listes">{puces("Ce qu’il fait", "t-fait", m["fonctions"])}{puces("Ses points forts", "t-forts", m["avantages"])}{puces("L’installer", "t-installer", m["installation"], "ol")}</div>
<section class="fiche-fichier" aria-labelledby="t-fichier"><h2 id="t-fichier" class="titre-section">Le fichier</h2>
  <dl class="fiche-faits"><div><dt>Nom</dt><dd>{E(m["fichier"])}</dd></div><div><dt>Version</dt><dd>{E(m["version"])}</dd></div><div><dt>Systèmes</dt><dd>{E(m["systemes"])}</dd></div><div><dt>Usage</dt><dd>{E(m["usage"])}</dd></div><div class="large"><dt>Empreinte SHA-256</dt><dd><code>{m["sha"]}</code></dd></div></dl>
  <div class="actions"><button type="button" class="bouton" data-copier="{m["sha"]}" data-quoi="empreinte de {E(m["nom"])}">Copier l’empreinte</button><a class="bouton" href="essai.html#{m["slug"]}">Vérifier ce fichier</a><a class="bouton" data-origine href="{src}index.html">Fiche d’origine</a><button type="button" class="bouton" data-adopter="{proche[m["slug"]]}">◐ En faire mon thème</button></div>
</section>
<section class="cousins" aria-labelledby="t-cousins"><h2 id="t-cousins" class="titre-section">Dans la même veine</h2><div class="mur">{"".join(carte(M[j], R) for j in m["vois"])}</div></section>
<nav class="voisins" aria-label="Logiciels voisins dans la catégorie"><a class="bouton" href="{av["page"]}" rel="prev">← {E(av["nom"])}</a><a class="bouton" href="{ap["page"]}" rel="next">{E(ap["nom"])} →</a></nav>
</main>"""
            ecrire(os.path.join(PAGES, m["page"]), page(f"{m['nom']} · Améthystème", f"{m['nom']}\u00a0: {m['slogan']}. {LICENCES[m['lic']][0]}, {poids_fr(m['poids'])}.", R, corps, f' data-page="logiciel" data-logiciel="{m["slug"]}"', classe="page-logiciel"))


def page_essai(M):
    R = "../"
    corps = f"""<main id="contenu" class="essai">
{fil(R, ("L’essai de pureté", None))}
<div class="fiche-corps soir" id="zone-mur">
<div class="essai-pierre" id="zone-toile"><label class="essai-depot" id="essai-depot" for="essai-fichier"><canvas id="essai-toile" width="440" height="440" aria-hidden="true"></canvas><span class="essai-invite"><b>Déposez un fichier ici</b><small>ou cliquez pour le choisir</small></span></label><input type="file" id="essai-fichier" multiple></div>
<section class="fiche-texte" aria-labelledby="titre-essai">
  {titre_cinetique("L’essai de pureté", "h1", "titre-essai")}
  <p class="intro">Une pierre se reconnaît à sa rayure, un fichier à son empreinte SHA-256. La page lit le fichier que vous déposez et cherche son empreinte parmi les {len(M)} de la bibliothèque.</p>
  <p class="essai-attendu" id="essai-attendu" hidden></p>
  <p class="intro">Tout se passe dans ce navigateur, rien n’est envoyé. Une empreinte identique prouve que le fichier est celui de la fiche. Elle ne prouve pas qu’il est sans danger\u00a0: pour cela, il faut un antivirus.</p>
</section>
</div>
<section aria-labelledby="t-resultats"><h2 id="t-resultats" class="titre-section">Résultats</h2><p id="essai-rien" class="intro">Aucun fichier essayé pour l’instant.</p><ol id="essai-liste" class="essai-liste" aria-live="polite"></ol></section>
</main>"""
    ecrire(os.path.join(PAGES, "essai.html"), page("L’essai de pureté · Améthystème", f"Comparer un installateur aux {len(M)} empreintes SHA-256 de la bibliothèque, sans rien envoyer.", R, corps, ' data-page="essai"', classe="page-essai", modules=("empreintes", "essai")))


def page_trousse(M):
    R = "../"
    corps = f"""<main id="contenu" class="trousse">
{fil(R, ("La trousse", None))}
<section class="pages-tete" aria-labelledby="titre-trousse">
  {titre_cinetique("La trousse", "h1", "titre-trousse")}
  <p class="intro" id="trousse-dit" aria-live="polite">Votre trousse est vide. Le bouton ＋ d’un logiciel l’ajoute ici. La liste reste dans ce navigateur.</p>
  <div class="actions" id="trousse-actions" hidden><button type="button" class="bouton bouton-plein" id="trousse-copier">Copier la liste</button><button type="button" class="bouton" id="trousse-texte">Enregistrer en .txt</button><button type="button" class="bouton" id="trousse-imprimer">Imprimer</button><button type="button" class="bouton" id="trousse-vider">Vider la trousse</button></div>
</section>
<ol class="trousse-liste" id="trousse-liste"></ol>
<section aria-labelledby="t-lots"><h2 id="t-lots" class="titre-section">Pour commencer</h2><p class="intro">Quatre lots tout prêts, pris dans la bibliothèque. Ils s’ajoutent à ce que vous avez déjà.</p><div class="lots" id="lots"></div></section>
</main>"""
    ecrire(os.path.join(PAGES, "trousse.html"), page("La trousse · Améthystème", "Les logiciels mis de côté, leur poids total et une liste à copier, enregistrer ou imprimer.", R, corps, ' data-page="trousse"', classe="page-trousse", modules=("empreintes", "trousse")))


# ------------------------------------------------------------------------------------------------ salle d'écoute, lecteur
def piste(m, R, k):
    pics = "".join("0123456789abcdefghijklmnopqrstuvwxyz"[min(35, round(x * 35))] for x in m["pics"])
    t = E(m["titre"])
    return f"""<article class="piste revele" id="{m['id']}" data-son="{m['id']}" style="--i:{k % 10};--c1:{m['c'][0]};--c2:{m['c'][1]};--c3:{m['c'][2]}">
  <span class="disque"><canvas width="320" height="320" aria-hidden="true"></canvas></span>
  <div class="piste-corps">
    <h2 class="piste-titre">{t}</h2>
    <p class="piste-meta"><span class="duree">{mmss(m["duree"])}</span> · {nombre(m["poids"] / 1e6)} Mo</p>
    <div class="onde onde-cliquable" data-pics="{pics}" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" aria-label="Position dans « {t} » : cliquez sur l’onde ou utilisez les flèches ← →"></div>
    <div class="piste-commandes"><button type="button" class="piste-jouer" aria-label="Écouter « {t} »"><span aria-hidden="true">▶</span></button><span class="piste-temps">0:00 / {mmss(m["duree"])}</span></div>
  </div>
  <audio data-son="{m['id']}" src="{R}{quote(m['rel'])}" preload="none"></audio>
</article>"""


def page_ecoute(mus):
    R = "../"
    corps = f"""<main id="contenu" class="ecoute">
{fil(R, ("La salle d’écoute", None))}
<section class="pages-tete" aria-labelledby="titre-ecoute">
  {titre_cinetique("La salle d’écoute", "h1", "titre-ecoute")}
  <p class="intro">{pluriel(len(mus), "morceau", "morceaux")}, {duree_fr(sum(m["duree"] for m in mus))} en tout, du plus long au plus court. Chaque tranche d’agate a seize anneaux, un par bande de fréquences\u00a0: les graves au centre, les aigus au bord. Ils gonflent avec le son. L’onde est mesurée sur la vraie musique\u00a0; cliquez dedans pour changer d’endroit.</p>
  <p class="actions"><button type="button" class="bouton bouton-plein" id="btn-musique-page">♫ Écouter en se promenant (lecteur en fenêtre)</button></p>
</section>
<section class="pistes" aria-label="Morceaux">{"".join(piste(m, R, i) for i, m in enumerate(mus))}</section>
</main>"""
    ecrire(os.path.join(PAGES, "ecoute.html"), page("La salle d’écoute · Améthystème", f"{pluriel(len(mus), 'morceau', 'morceaux')} avec leur onde et leur spectre réels.", R, corps, ' data-page="ecoute"', classe="page-ecoute"))


def secteurs(m):
    """Les 16 bandes du morceau ramenées entre 0 et 1 (racine : les bandes faibles restent visibles)."""
    b = np.array(m["bandes"], float)
    return [round(float(x), 3) for x in np.sqrt(b / (b.max() + 1e-9))]


def lecteur(mus):
    pl = [{"t": m["titre"], "s": "../" + quote(m["rel"]), "o": round(m["duree"], 2), "z": mmss(m["duree"]), "pics": [round(v, 2) for v in m["pics"][::2]],
           "g": m["c"], "sp": m["id"]} for m in mus]
    corps = f"""<main class="lecteur platine" aria-label="Lecteur de musique">
  <h1 class="platine-titre">♫ La salle d’écoute</h1>
  <div class="platine-scene" aria-hidden="true">
    <svg class="platine-onde" viewBox="-160 -160 320 320"><g id="onde-anneau"></g><circle class="platine-progres" r="152" pathLength="1000"></circle></svg>
    <div class="platine-disque"><canvas id="platine-figure" width="220" height="220" aria-hidden="true"></canvas></div>
  </div>
  <p id="titre-piste" class="titre-piste" aria-live="polite">…</p>
  <div class="temps"><span id="temps-ecoule">0:00</span><input id="progression" type="range" min="0" max="1000" value="0" aria-label="Position dans le morceau"><span id="temps-total">0:00</span></div>
  <div class="commandes">
    <button type="button" id="btn-alea" aria-pressed="false" aria-label="Aléatoire">⤮</button>
    <button type="button" id="btn-prec" aria-label="Précédent">⏮&#xFE0E;</button>
    <button type="button" id="btn-lecture" class="btn-lecture" aria-label="Lecture">▶</button>
    <button type="button" id="btn-suiv" aria-label="Suivant">⏭&#xFE0E;</button>
    <button type="button" id="btn-repet" aria-pressed="false" aria-label="Répéter la liste">↻</button>
  </div>
  <label class="volume">Volume <input id="volume" type="range" min="0" max="1" step="0.01" value="1"><span id="volume-val">100 %</span></label>
  <p id="vide" class="vide" hidden>Aucune musique dans ce dossier.</p>
  <ol id="liste" class="liste-pistes"></ol>
  <audio id="audio" preload="metadata"></audio>
</main>
<script>window.PLAYLIST = {json.dumps(pl, ensure_ascii=False).replace("</", "<\\/")};</script>
<script src="lecteur.js" defer></script>
<script src="platine.js" defer></script>"""
    ecrire(os.path.join(SITE, "musique.html"), page("♫ La salle d’écoute · Améthystème", "Lecteur de musique en fenêtre.", "../", corps, lecteur=True, classe="page-lecteur"))


# ------------------------------------------------------------------------------------------------ données JS


POLICES = [["Calligraphie", "'Segoe Script','Brush Script MT',cursive"], ["Segoe UI", "'Segoe UI',system-ui,sans-serif"], ["Georgia", "Georgia,'Times New Roman',serif"],
           ["Palatino", "'Palatino Linotype','Book Antiqua',Palatino,serif"], ["Cambria", "Cambria,Georgia,serif"], ["Trebuchet", "'Trebuchet MS',sans-serif"],
           ["Verdana", "Verdana,Geneva,sans-serif"], ["Garamond", "Garamond,'EB Garamond',Georgia,serif"], ["Consolas", "Consolas,'Courier New',monospace"]]


AMBIANCE_JS = r"""(function () {
  "use strict";
  var H = document.documentElement, A = window.AMBIANCES;
  function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  var NOMS = ["--fond", "--fond-carte", "--texte", "--accent1", "--accent2", "--bordure"];
  var auto = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  /* Applique une ambiance : 6 couleurs de thème + 2 couleurs de la graine (moteur de lumière, titres) sur <html>. */
  window.appliquerAmbiance = function (slug, mode) {
    if (!A.l[slug]) slug = A.defaut;
    var a = A.l[slug], choisi = mode === "jour" || mode === "nuit" || mode === "auto" ? mode : "auto";
    var reel = choisi === "auto" ? (auto && auto.matches ? "nuit" : "jour") : choisi;
    var v = reel === "jour" ? a.j : a.s, g = a.g;
    for (var i = 0; i < 6; i++) H.style.setProperty(NOMS[i], v[i]);
    H.style.setProperty("--g1", g[0]); H.style.setProperty("--g2", g[1]); H.style.setProperty("--g3", v[3]);
    H.style.setProperty("--ambiance", "linear-gradient(135deg," + g[0] + "," + g[1] + ")");
    H.setAttribute("data-ambiance", slug); H.setAttribute("data-mode", reel); H.setAttribute("data-mode-choisi", choisi);
  };
  window.ambianceVoulue = function () {
    var mode = lire("mode");
    if (mode !== "jour" && mode !== "nuit" && mode !== "auto") mode = "auto"; // première visite : le réglage du système
    var slug = lire("ambiance") || A.defaut, num = H.getAttribute("data-logiciel");
    if (num && A.proches[num] && lire("cameleon") === "1") slug = A.proches[num];
    return [slug, mode];
  };
  var v = window.ambianceVoulue();
  window.appliquerAmbiance(v[0], v[1]);
  if (auto && auto.addEventListener) auto.addEventListener("change", function () { var w = [H.getAttribute("data-ambiance"), H.getAttribute("data-mode-choisi")]; if (w[1] === "auto") { window.appliquerAmbiance(w[0], w[1]); document.dispatchEvent(new CustomEvent("ambiance")); } });
  var p = lire("police"), P = window.POLICES, k = 0;
  for (var j = 0; j < P.length; j++) if (P[j][0] === p) k = j;
  H.style.setProperty("--police", P[k][1]);
})();
"""


def donnees(M, cats, mus, grs, proche, pals, ambs):
    j = lambda x: json.dumps(x, ensure_ascii=False, separators=(",", ":"))
    themes_ = {k: {"n": v["n"], "g": v["g"], "p": v["f"], "j": v["a"]["jour"], "s": v["a"]["nuit"]} for k, v in pals.items()}
    themes_.update({k: {**g, "j": ambs[k]["jour"], "s": ambs[k]["nuit"]} for k, g in grs.items()})
    amb = {"defaut": PALETTE, "ordre": list(themes_), "l": themes_, "proches": proche}
    assert len(themes_) <= 20 and PALETTE in themes_
    ecrire(os.path.join(SITE, "ambiances.js"), f"""/* Généré par generer.py : {len(pals)} thèmes du catalogue (défaut : {PALETTE}) + {len(grs)} tirés des captures, × jour/nuit (contraste vérifié), et polices.
   SYNCHRONE : anti-flash. */
window.AMBIANCES = {j(amb)};
window.POLICES = {j(POLICES)};
""" + AMBIANCE_JS)
    musiques = [{"id": m["id"], "nom": m["titre"], "d": round(m["duree"], 2), "g": m["c"], "f": secteurs(m), "ips": m["ips"], "rel": m["rel"]} for m in mus]
    js = f"""/* Généré par generer.py : toute la bibliothèque. Une ligne = page, nom, catégorie, usage, slogan, licence (0 à 3), systèmes (un bit chacun ; 32 : autre), poids en octets, trois couleurs, place dans la géode par catégorie puis par ressemblance, six voisins, mots des fonctions, dossier s'il n'a pas le même nom. */
window.LOGICIELS = {j([[m["slug"], m["nom"], m["cat"], m["usage"], m["slogan"], m["lic"], m["sys"], m["poids"], *m["c"], *(round(float(v), 3) for v in (*m["g"], *m["v"])), m["vois"], " ".join(m["fonctions"]), *([m["rel"].split("/")[-1]] if m["rel"].split("/")[-1] != m["nom"] else [])] for m in M])};
window.CATEGORIES = {j([[c["slug"], c["nom"], PHRASES[c["slug"]], c["dossier"]] for c in cats])};
window.LICENCES = {j([[x[0], s, x[1]] for x, s in zip(LICENCES, SIGNES)])};
window.SYSTEMES = {j(SYSTEMES)};
window.MUSIQUES = {j(musiques)};
window.MODULES = {j(MODULES)};
window.PAUSE = {j(PAUSE)};
"""
    ecrire(os.path.join(SITE, "donnees.js"), js)
    ecrire(os.path.join(SITE, "empreintes.js"), f"/* Généré par generer.py : version, fichier, empreinte SHA-256, site officiel, dossier ; même ordre que LOGICIELS. Chargé par l'essai et la trousse seulement. */\nwindow.EMPREINTES = {j([[m['version'], m['fichier'], m['sha'], m['site'], m['rel']] for m in M])};\n")
    os.makedirs(os.path.join(SITE, "spectres"), exist_ok=True)
    attendus = set()
    for m in mus:   # un paquet par morceau, chargé au premier ▶
        with open(os.path.join(SITE, "cache", "spectres", m["id"] + ".b64"), encoding="ascii") as f:
            ecrire(os.path.join(SITE, "spectres", m["id"] + ".js"), f'(window.SPECTRES=window.SPECTRES||{{}})["{m["id"]}"]={{i:{m["ips"]},d:"{f.read()}"}};\n')
        attendus.add(m["id"] + ".js")
    for f in set(os.listdir(os.path.join(SITE, "spectres"))) - attendus:
        os.remove(os.path.join(SITE, "spectres", f))
    ecrire(os.path.join(SITE, "site.json"), json.dumps({"id": ID, "titre": f"Améthystème · {len(M)} logiciels en {len(cats)} géodes", "date": AUJOURDHUI, "palette": PALETTE,
                                                        "medias": len(M) + len(mus), "types": ["logiciel", "image", "musique"], "apercu": "_site/apercu.jpg", "curseur": CURSEUR}, ensure_ascii=False, indent=1))
    return len(js.encode("utf-8"))


# ------------------------------------------------------------------------------------------------ contrôle du contraste
SEUILS = {"texte": 7.0, "accent1": 4.8, "accent2": 3.3, "bordure": 3.0, "fond/accent1": 4.5}


def controle(ambs):
    echecs, lignes = [], []
    for gid, a in ambs.items():
        for mode in ("jour", "nuit"):
            m = a[mode + "_min"]
            for k, s in SEUILS.items():
                if m[k] < s:
                    echecs.append(f"{gid}/{mode} {k} {m[k]:.2f} < {s}")
            lignes.append((gid, mode, m))
    voile = hexa(mix((255, 255, 255), hx(NUIT), 0.88))   # nuit semi-opaque posée sur le blanc le plus fort
    fixes = [("Accueil pastels / encre #1f1020", ["#fbc2eb", "#a6c1ee", "#d4fc79", "#ffecd2", "#89f7fe", "#e0c3fc", "#ffd56b"], "#1f1020", 4.5),
             ("Musique miel / brun #2a1410", ["#f6c3cf", "#f3d9a0", "#e0965a"], "#2a1410", 4.5),
             (f"Dock, messages, allumage : quartz {BLANC} sur roche {NUIT} et cavité {SOIR}", [NUIT, SOIR], BLANC, 4.5),
             (f"Étiquette du curseur, plaque du spectacle : roche {NUIT} sur quartz {BLANC}", [BLANC], NUIT, 4.5),
             (f"Améthyste {FLAMME} sur roche {NUIT} et cavité {SOIR}, et l'inverse", [NUIT, SOIR], FLAMME, 4.5),
             (f"Citrine {CITRINE} sur roche {NUIT} et cavité {SOIR}, et l'inverse", [NUIT, SOIR], CITRINE, 4.5),
             (f"Texte sur image : {BLANC} sur voile de roche 88 % au-dessus du blanc", [voile], BLANC, 4.5),
             (f"Texte sur image : améthyste {FLAMME} sur le même voile", [voile], FLAMME, 4.5)]
    with open(os.path.join(SITE, "site.css"), encoding="utf-8") as f:   # objets de nuit : les valeurs réelles de la feuille de style
        css = f.read()
    bas = dict(re.findall(r"--([\w-]+):\s*(#[0-9a-f]{6})", re.search(r"^\.soir[^{]*\{([^}]*)\}", css, re.M)[1]))
    fixes += [(f"Objets de nuit : {k} {bas[k]} sur fond et carte", [bas["fond"], bas["fond-carte"]], bas[k], s) for k, s in (("texte", 4.5), ("accent1", 4.5), ("accent2", 3.0))]
    fixes.append((f"Objets de nuit : bordure {bas['bordure']} sur fond et carte", [bas["fond"], bas["fond-carte"]], bas["bordure"], 3.0))
    for nom, fonds, txt, s in fixes:
        r = min(ratio(hx(txt), hx(f)) for f in fonds)
        lignes.append((nom, "fixe", {"ratio": r}))
        if r < s:
            echecs.append(f"{nom} {r:.2f} < {s}")
    d = {f"{mode} {k}": ambs[PALETTE][mode][i] for mode in ("jour", "nuit") for i, k in enumerate(("fond", "carte", "texte", "accent1", "accent2", "bordure"))}
    d.update({f"couleur fixe {c}": c for c in (NUIT, BLANC, FLAMME, SOIR, CITRINE, *bas.values(), *next(p[3] for p in themes.PALETTES if p[1] == PALETTE), *re.findall(r"initial-value:\s*(#[0-9a-f]{6})", css))})
    for k, c in d.items():   # §6.0 : jamais de bleu par défaut
        _, a, b = oklab(hx(c))
        h = math.degrees(math.atan2(b, a)) % 360
        if math.hypot(a, b) > 0.02 and 200 <= h <= 265:
            echecs.append(f"palette par défaut, {k} : teinte bleue {h:.0f}°")
    for k in SEUILS:
        p = min((l for l in lignes if l[1] != "fixe"), key=lambda l: l[2][k])
        print(f"  {k:<13} pire {p[2][k]:5.2f}:1  ({p[0]} / {p[1]})")
    for l in lignes:
        if l[1] == "fixe":
            print(f"  {l[0]:<86} {l[2]['ratio']:5.2f}:1")
    return echecs

# ------------------------------------------------------------------------------------------------ inscription
CURSEUR = {
    "forme": "goniomètre de cristallographe : rapporteur en demi-cercle gradué de 46 px et deux bras, fixe et léger, sans plaque ni miroir",
    "centre": "pivot exact des deux bras : disque quartz de 5 px à double liseré roche et quartz, sur le point visé",
    "couleur": "les deux bras prennent les deux premières couleurs de la capture survolée ; au repos, améthyste claire et quartz",
    "trainee": "dispersion de prisme : trois rubans fins, violet, citrine et rose, qui s'écartent quand la souris accélère et se referment au repos (canvas)",
    "survol": "les bras s'ouvrent d'un angle qui mesure le poids du fichier (de 20° à 160°), quatre coins taillés en biseau se ferment sur la carte + étiquette « nom, catégorie, licence, poids »",
    "clic": "clivage : six cristaux poussent en étoile autour du pivot puis se brisent en 8 à 14 éclats triangulaires",
}


PAUSES = [dict(zip(("nom", "famille", "scene", "matiere", "mouvement", "horloge", "effet", "contenu"), x)) for x in (
    ("géode", "orbite", "la grande géode ouverte, seule dans le noir", "agate et améthyste en WebGL2", "rotation lente, thèmes qui défilent toutes les 9 s", "centrée au pied de la pierre", "une catégorie s'éclaire à la fois ; vibre avec la musique", "283 cristaux, longs selon le poids du fichier"),
    ("stèle", "écriture", "une dalle de roche brute, plein écran", "roche en relief (filtre SVG), or et quartz", "un burin frappe et avance ; une lampe passe", "très grande, à gauche, regravée en or chaque minute", "éclats de pierre qui tombent", "les noms des 26 catégories gravés au bas"),
    ("cristaux", "croissance", "une druse vue de côté, qui monte du bas de l'écran", "prismes à facettes en canvas 2D", "pousse pendant plus de trois minutes", "fine et large, en haut à droite, jamais recouverte", "arêtes qui scintillent ; hauteur qui suit la musique", "un cristal par logiciel, à la couleur de sa capture"),
    ("noms", "typographie", "une affiche faite seulement de lettres", "aplats aux couleurs du thème, clair ou sombre", "quatre rangées qui filent en sens contraires", "bandeau plein en couleurs inversées, qui se déplie chaque minute", "aucun ornement", "les noms des logiciels, mélangés à chaque fois"),
    ("musée", "carte postale", "une salle de musée : mur, parquet, projecteur, cadre doré", "dorure, plâtre et bois en CSS", "l'œuvre change chaque minute, des visiteurs passent", "sur le cartel, à côté du cadre", "ombres et halo du projecteur", "la capture d'un logiciel, son nom, son usage et sa catégorie"),
)]


def inscrire_pauses():
    """Registre commun des écrans de pause : aucun site ne reprend celui d'un autre."""
    reg = os.path.join(BIBLIO, "pauses.json")
    r = {"pauses": []}
    if os.path.isfile(reg):
        with open(reg, encoding="utf-8") as f:
            r = json.load(f)
    autres = [p for p in r["pauses"] if p["site"] != ID]
    for a in autres:
        for s in a["styles"]:
            for p in PAUSES:
                assert sum(s.get(k) == p[k] for k in ("scene", "mouvement", "horloge")) == 0, f"écran « {p['nom']} » déjà vu sur {a['site']}"
    r["pauses"] = autres + [{"site": ID, "date": AUJOURDHUI, "univers": "Améthystème : une bibliothèque de pierre (2086)", "styles": PAUSES}]
    ecrire(reg, json.dumps(r, ensure_ascii=False, indent=1))
    print(f"Écrans de pause inscrits dans pauses.json ({len(PAUSES)} styles, {len(r['pauses'])} site(s)).")


def inscrire():
    reg = os.path.join(BIBLIO, "curseurs.json")
    if not os.path.isfile(reg):
        return print("curseurs.json introuvable : curseur non inscrit")
    with open(reg, encoding="utf-8") as f:
        r = json.load(f)
    mini = len(CURSEUR)
    for c in r["curseurs"]:
        if c["site"] != ID:
            diff = [k for k in CURSEUR if c.get(k) != CURSEUR[k]]
            assert len(diff) >= 3, f"curseur trop proche de {c['site']}"
            mini = min(mini, len(diff))
    r["curseurs"] = [c for c in r["curseurs"] if c["site"] != ID] + [dict(site=ID, date=AUJOURDHUI, univers="Améthystème : une bibliothèque de pierre (2086), un cristal par logiciel, une géode par catégorie", reference="_site/univers.md du site", **CURSEUR)]
    ecrire(reg, json.dumps(r, ensure_ascii=False, indent=2))
    print(f"Curseur inscrit dans curseurs.json ({len(r['curseurs'])} curseurs, au moins {mini} champs sur 6 différents de chaque autre).")


def apercu():
    """Photo de l'accueil prise par le pilote du banc, qui attend l'ouverture de la géode."""
    png, pilote = os.path.join(SITE, "apercu.png"), os.path.join(SITE, "tests", "pleine.mjs")
    try:
        subprocess.run(["node", pilote, png, "apercu"], check=True, capture_output=True, timeout=120)
    except (OSError, subprocess.SubprocessError) as e:
        return print(f"Aperçu non refait ({type(e).__name__}) : apercu.jpg précédent gardé")
    im = Image.open(png).convert("RGB")
    im.thumbnail((640, 640))
    im.save(os.path.join(SITE, "apercu.jpg"), quality=86)
    os.remove(png)
    print("Aperçu : _site/apercu.jpg")


# ------------------------------------------------------------------------------------------------ principal
def main():
    inconnues = set(sys.argv[1:]) - {"--sans-inscription"}
    if inconnues:
        sys.exit(f"Option inconnue : {', '.join(sorted(inconnues))} (option : --sans-inscription)")
    M, cats, var = lire_collection()
    verifies = medias.lire_json("empreintes.json", {})   # avant toute écriture : un arrêt ici laisse l'ancien site entier
    manque = [m["nom"] for m in M if m["sha"] not in (verifies.get(m["nom"]), verifies.get(m["nom"].replace("’", "'")))]
    assert not manque, f"{len(manque)} empreintes non relues, dont {manque[0]} : lancer empreintes.py"
    mus = lire_musiques(M)
    grs, proche = graines(M)
    # toutes les couleurs que la lumière ou le verre peuvent poser derrière un texte : couleurs des captures et des thèmes
    T = np.array([hx(c) for c in sorted({c for m in M for c in m["c"]} | {c for t in themes.roue() for c in t[3]})], dtype=float)
    ambs = {k: ambiance([hx(c) for c in g["g"]], T) for k, g in grs.items()}
    pals = palettes(T)
    print(f"Profil : {len(M)} logiciels en {len(cats)} catégories ({poids_fr(sum(m['poids'] for m in M))} comptés fiche par fiche), {len(mus)} mp3 ({duree_fr(sum(m['duree'] for m in mus))})")
    poids = donnees(M, cats, mus, grs, proche, pals, ambs)
    print(f"Données : donnees.js {poids / 1e3:.0f} ko ; ressemblance : {var:.0%} des six plus proches voisins restent parmi les douze plus proches dans la géode")
    page_accueil(M, cats, mus)
    pages_geodes(M, cats)
    pages_logiciels(M, cats, proche)
    page_essai(M)
    page_trousse(M)
    page_ecoute(mus)
    lecteur(mus)
    attendues = {m["page"] for m in M} | {G(c) for c in cats} | {"essai.html", "trousse.html", "ecoute.html"}
    for f in os.listdir(PAGES):   # une page d'une génération précédente devenue inutile
        if f.endswith(".html") and f not in attendues:
            os.remove(os.path.join(PAGES, f))
    print(f"Pages : index.html · pages/ ({len(M)} logiciels, {len(cats)} géodes, essai, trousse, écoute) · _site/musique.html · Bureau à {MONTEE}")
    print("Modules : " + ", ".join(k for k, v in MODULES.items() if v))
    print("Écartés : " + ", ".join(k for k, v in MODULES.items() if not v))
    print(f"Palette choisie : {PALETTE} ; thèmes : {len(pals)} du catalogue + {len(grs)} captures × jour/nuit")
    print(f"Contraste (pire cas lumière {AURORE:.0%} / verre {VERRE:.0%} sur les {len(T)} couleurs distinctes de la collection) :")
    tous = {**ambs, **{k: v["a"] for k, v in pals.items()}}
    echecs = controle(tous)
    bas = sorted((k for k in tous if k != PALETTE), key=lambda k: min(tous[k][m + "_min"][x] / s for m in ("jour", "nuit") for x, s in SEUILS.items()))[:5]
    ecrire(os.path.join(SITE, "cache", "themes_a_mesurer.json"), json.dumps([PALETTE, *bas], ensure_ascii=False))
    if echecs:
        print("ÉCHECS :\n  " + "\n  ".join(echecs))
        sys.exit(1)
    print("Contraste : 0 échec")
    if "--sans-inscription" not in sys.argv:
        inscrire()
        inscrire_pauses()
        apercu()
        a = os.path.join(BIBLIO, "actualiser_sites.py")
        if os.path.isfile(a):
            subprocess.run([sys.executable, a])


if __name__ == "__main__":
    main()
