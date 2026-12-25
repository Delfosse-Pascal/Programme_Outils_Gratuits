# -*- coding: utf-8 -*-
"""Relit chaque programme et compare son SHA-256 à celui de sa fiche. Rien n'est exécuté ni modifié.

    python _site/empreintes.py        → cache/empreintes.json, code de sortie 1 au premier écart
"""
import hashlib
import json
import os
import sys

import fiches

CACHE = os.path.join(fiches.SITE, "cache", "empreintes.json")


def main():
    par_inode, res, faux = {}, {}, []
    for k, x in enumerate(fiches.lire_tout()):
        p = os.path.join(fiches.SOURCE, x["cat"], x["dossier"], x["fichiers"][0])
        st = os.stat(p)
        if st.st_ino not in par_inode:   # un installateur partagé par plusieurs fiches (lien physique) n'est lu qu'une fois
            h = hashlib.sha256()
            with open(p, "rb") as f:
                while b := f.read(1 << 22):
                    h.update(b)
            par_inode[st.st_ino] = h.hexdigest()
        lu = par_inode[st.st_ino]
        res[x["nom"]] = lu
        if lu != x["dl"]["Empreinte SHA-256"]:
            faux.append(x["nom"])
        if k % 20 == 0:
            print(k, flush=True)
    os.makedirs(os.path.dirname(CACHE), exist_ok=True)
    with open(CACHE, "w", encoding="utf-8") as f:
        json.dump(res, f, ensure_ascii=False, indent=0)
    print(f"{len(res)} fiches, {len(par_inode)} fichiers distincts lus, écarts : {faux or 'aucun'}")
    return 1 if faux else 0


if __name__ == "__main__":
    sys.exit(main())
