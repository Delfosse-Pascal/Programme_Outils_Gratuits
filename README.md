# Programme_Outils_Gratuits : « Améthystème »

Une bibliothèque de 283 logiciels, la plupart pour Windows, rangés en 26 catégories : 173 sont open source, 24 gratuits, 67 ont une version gratuite et 19 s'essaient avant l'achat. Chaque catégorie est une géode, chaque logiciel un cristal, d'autant plus long que son fichier est lourd.

Le site est statique : du HTML, du CSS et du JavaScript, sans serveur ni installation. Il s'ouvre d'un double-clic sur `index.html`.

## Les programmes ne sont pas dans ce dépôt

Le dépôt ne contient que les fichiers texte du site. Le site complet s'ouvre depuis le dossier local, qui contient en plus :

| Dossier local | Contenu |
|---|---|
| `Programmes/` | 26 dossiers de catégories, 283 logiciels : la fiche d'origine, la capture et l'installateur (45,2 Go, dont 42,5 Go de fichiers distincts : une suite comme LibreOffice a plusieurs fiches) |
| `musique/` | 13 fichiers mp3, 2 h 06 min |
| `_site/miniatures/` | les captures en petit (refaites par `captures.py`) |
| `_site/spectres/` | le spectre des sons (refait par `generer.py`) |
| `_site/tests/` | le banc de test et le contrôle des liens |
| `_site/cache/` | les mesures déjà faites |

`Programmes/index.html`, la liste d'origine, est dans le dépôt, mais ses liens ne mènent quelque part que dans le dossier local.

Un clone affiche donc les pages, les textes, les catégories et la grande géode, mais ni les captures, ni les programmes, ni la musique : la salle d'écoute y reste muette. Chaque fiche donne le site officiel, où les prendre.

## Avant d'installer

Les 283 empreintes SHA-256 ont été relues et correspondent aux fiches. Cela prouve que les fichiers n'ont pas changé depuis leur téléchargement, pas qu'ils sont sans danger : aucun antivirus n'a été passé sur l'ensemble. Certains installateurs ne sont pas signés ; leur fiche le dit.

## Ce qu'on peut y faire

- **Les 26 catégories**, dès l'accueil : leur nombre de logiciels, leur poids, et la liste de tous les noms.
- **La grande géode** : les 283 cristaux dans une scène en trois dimensions. On tourne à la souris, au doigt ou aux flèches ; trois rangements : par catégorie, par poids, par ressemblance.
- **Tous les logiciels** : recherche par nom ou par besoin (« retoucher une photo »), même mal tapée ; filtres par licence et par catégorie, six tris.
- **L'essai de pureté** (`pages/essai.html`) : on dépose un installateur, son empreinte est calculée dans le navigateur et comparée à celles des fiches. Rien n'est envoyé.
- **La trousse** (`pages/trousse.html`) : les logiciels mis de côté, leur poids total, une liste à copier, enregistrer ou imprimer.
- **La salle d'écoute** (`pages/ecoute.html`) : 13 musiques, leur onde et leur spectre réels.

## La barre du haut et la console

Sept boutons toujours visibles : **Accueil**, **Calligraphie** (police du texte), **Thèmes**, **Musique**, **Console**, **Hasard** et **Spectacle**. Le thème de départ est *Géode*. Le thème, la clarté et la police sont retenus d'une page à l'autre.

La console s'ouvre avec `Ctrl` + `K` ou `/`. Elle trouve un logiciel, une catégorie ou une musique, même mal tapés, et comprend des commandes : `nuit`, `jour`, `auto`, `thème ocean`, `hasard`, `spectacle`, `catégories`, `mur`, `essai`, `trousse`, `écoute`, `pause`, `son`, `caméléon`, `mes sites`.

## L'écran de pause

Sans action pendant 75 secondes sur l'accueil, 3 minutes sur les autres pages, un écran de pause apparaît. Il donne toujours **l'heure et la date**. Le premier geste le referme, et la page revient telle qu'elle était. Il ne vient jamais pendant une saisie, une fenêtre ouverte ou une vérification de fichier.

Il y en a cinq, tirés au hasard : tous passent avant que l'un d'eux revienne. Une longue pause en change toutes les 5 minutes.

| Commande de la console | Ce qu'on voit |
|---|---|
| `pause géode` | la grande géode tourne et s'éclaire, une catégorie après l'autre |
| `pause stèle` | un burin regrave l'heure dans la pierre à chaque minute |
| `pause cristaux` | un cristal pousse pour chaque logiciel, haut comme son fichier est lourd |
| `pause noms` | les noms des logiciels défilent en très grandes lettres |
| `pause musée` | un logiciel par minute est exposé dans un cadre ; l'heure est sur le cartel |

`pause` en montre un au hasard. `pause non` empêche l'écran de venir tout seul, `pause oui` le remet.

## Navigateur

Le site est fait pour Chrome ou Edge récents. Une capacité absente a un repli : sans WebGL2, la géode devient une liste de catégories et l'agate un halo de couleurs. Avec « réduire les animations », rien ne démarre seul et l'écran de pause reste immobile. Les menus et l'icône viennent de fichiers distants ; hors ligne, un menu réduit écrit dans la page remplace le menu distant, et l'icône manque.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html`, `pages/` | l'accueil, 26 géodes, 283 fiches, l'essai, la trousse, la salle d'écoute |
| `_site/generer.py` | fabrique toutes les pages et calcule les contrastes |
| `_site/fiches.py` | lit les fiches d'origine, sans jamais les modifier |
| `_site/captures.py`, `medias.py`, `empreintes.py` | mesurent les captures, les sons et les empreintes |
| `_site/themes.py`, `couleurs.py` | les thèmes et le calcul des couleurs |
| `_site/site.js`, `site.css`, `effets.js`, `pieces.css` | le socle : menus, curseur, console, thèmes, accueil |
| `_site/lumiere.js` | l'agate et la lumière (WebGL2) |
| `_site/geode.js`, `essai.js`, `trousse.js` | les trois salles propres à ce site |
| `_site/pause-*.js` | les cinq écrans de pause, chargés seulement quand ils apparaissent |
| `_site/univers.md` | l'univers graphique du site |

## Refaire les pages

Avec Python 3.12, NumPy et Pillow, depuis le dossier complet :

```
python _site/captures.py
python _site/medias.py
python _site/empreintes.py
python _site/generer.py --sans-inscription
```

`medias.py` demande aussi ffmpeg. `generer.py` s'arrête si un contraste descend sous son seuil.

Les logiciels appartiennent à leurs auteurs et gardent leurs licences.
