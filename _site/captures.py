# -*- coding: utf-8 -*-
"""Captures d'écran des logiciels : vignettes 480 px, trois couleurs dominantes, bande du ruban. Les originaux ne sont jamais modifiés.

    python _site/captures.py          → miniatures/l-<slug>.jpg, miniatures/ruban.jpg, cache/captures.json
"""
import json
import os

from PIL import Image

import fiches
from couleurs import chroma, dist, hexa

SITE = os.path.dirname(os.path.abspath(__file__))
MINI, CACHE = os.path.join(SITE, "miniatures"), os.path.join(SITE, "cache", "captures.json")
PAS = 56   # largeur d'un logiciel sur le ruban


def dominantes(im):
    """Trois couleurs : les plus vives d'abord, pesées par la place qu'elles prennent, bien distinctes entre elles."""
    q = im.resize((64, 40)).quantize(12, method=Image.Quantize.MEDIANCUT).convert("RGB")
    l = sorted(((n / 2560) ** 0.4 * (chroma(c) + 0.015), c) for n, c in q.getcolors(4096))[::-1]
    pris = [l[0][1]]
    for _, c in l[1:]:
        if len(pris) < 3 and all(dist(c, p) > 0.12 for p in pris):
            pris.append(c)
    while len(pris) < 3:
        pris.append(pris[-1])
    return [hexa(c) for c in pris]


def main():
    os.makedirs(MINI, exist_ok=True)
    vus = {}
    if os.path.isfile(CACHE):
        with open(CACHE, encoding="utf-8") as f:
            vus = json.load(f)
    L, res = fiches.lire_tout(), {}
    ruban = Image.new("RGB", (PAS * len(L), 60))
    for k, x in enumerate(L):
        s = fiches.slug(x["nom"])
        src, dst = os.path.join(fiches.SOURCE, x["cat"], x["dossier"], "Screenshot.png"), os.path.join(MINI, f"l-{s}.jpg")
        cle = f"{os.path.getsize(src)}|{int(os.path.getmtime(src))}"
        if s not in vus or vus[s]["cle"] != cle or not os.path.isfile(dst):
            with Image.open(src) as im:
                w, h = im.size
                im = im.convert("RGB").crop((0, 0, w, min(h, round(w * 0.625))))
                im.thumbnail((480, 300), Image.Resampling.LANCZOS)
                im.save(dst, quality=80, optimize=True, progressive=True)
                vus[s] = {"cle": cle, "c": dominantes(im), "w": w, "h": h, "mw": im.width, "mh": im.height}
        res[s] = vus[s]
        with Image.open(dst) as im:
            r = im.resize((96, 60))
            ruban.paste(r.crop((20, 0, 20 + PAS, 60)), (k * PAS, 0))
        if k % 50 == 0:
            print(k, flush=True)
    ruban.save(os.path.join(MINI, "ruban.jpg"), quality=78, optimize=True)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    with open(CACHE, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False)
    for f in set(os.listdir(MINI)) - {f"l-{s}.jpg" for s in res} - {"ruban.jpg"}:
        os.remove(os.path.join(MINI, f))
    print(len(res), "captures")


if __name__ == "__main__":
    main()
