# Améthystème : l'univers du site

**Idée.** Une bibliothèque de logiciels qui a poussé dans la roche. On ne range plus des fichiers, on ouvre des géodes.

**Projection : 2086.** Les disques durs ont disparu. Les 283 logiciels ont cristallisé dans une veine d'améthyste : chaque catégorie est une géode, chaque logiciel un cristal.
Plus un fichier est lourd, plus son cristal est long. L'agate autour des cavités a gardé le son : ses anneaux s'éclairent avec la musique.

**Le nom.** Améthystème : améthyste et système.

**Ambiance** : minérale, calme, précise. Une salle de minéralogie la nuit.

**Palette : Géode** (choix de l'utilisateur). Couleurs fixes : roche `#17151a`, roche claire `#241f2a`, quartz `#f5edfb`, améthyste `#d9a6ff`, citrine `#ffce6b`.
La citrine est réservée à la trousse et au focus : ce qui est doré est à vous.
La roue propose 12 thèmes du catalogue au bord et 8 thèmes tirés des captures au centre.

**Matières du futur**
- agate sensible : des bandes concentriques se forment autour de l'image regardée, et s'éclairent avec les seize bandes du son ;
- roche taillée : panneaux, boutons et captures ont des angles en biseau, comme des facettes ;
- lumière interne : les cristaux sont plus clairs à la pointe, comme s'ils conduisaient la lumière.

**Typographie** : titres en Bahnschrift étroite, texte dans la police choisie (Segoe Script au départ), commandes en Segoe UI, empreintes en Consolas.

**Shader** (`lumiere.js`) : l'agate, ses filets, le mica qui scintille. Dans `#zone-mur`, elle est à pleine intensité ; ailleurs, 16 % au plus, avec une veine qui luit en bas.
Elle reçoit les couleurs du thème ou du logiciel regardé, le pointeur (qui réchauffe la pierre), le dernier clic (une onde) et les 16 bandes du son.

**Signature animée**
- titres : chaque lettre pousse comme un germe de cristal ;
- changement de page : deux moitiés de roche se referment, puis se fendent sur la page suivante ;
- dock : un bloc de roche ; ses sept boutons sont des tranches d'agate ;
- allumage : la pierre se fend et le compte des cristaux défile, une fois par session ;
- écran de pause : cinq styles, décrits plus bas.

**Curseur : le goniomètre.** L'instrument qui mesure l'angle des cristaux. Un pivot exactement sur la cible, un rapporteur, deux bras.
Sur un logiciel, les bras s'ouvrent de 20° à 160° selon le poids du fichier, et quatre facettes se ferment sur la carte. L'étiquette donne le nom, la catégorie, la licence et le poids. Derrière lui, la lumière se disperse en trois rubans.
Au clic, six cristaux poussent, puis se brisent en 8 à 14 éclats.

**Écrans de pause** (75 s sans action sur l'accueil, 180 s ailleurs ; l'heure et la date toujours affichées ; tirage sans répétition)

| Nom | Famille | Ce qui se passe | L'heure et la date |
|---|---|---|---|
| géode | orbite | la grande géode tourne, une catégorie s'éclaire toutes les 9 s, les thèmes défilent (WebGL2 ; sans lui, une agate en CSS) | au pied de la pierre |
| stèle | écriture | une dalle porte le nom des 26 catégories ; une lampe passe (SVG et CSS) | regravées en or par un burin, à chaque minute |
| cristaux | croissance | une druse pousse, un cristal par logiciel, haut selon son poids (canvas 2D) | en haut à droite, là où aucun cristal ne monte |
| noms | typographie | les noms filent en rangées géantes, de sens contraires, aux couleurs du thème | un bandeau plein qui coupe l'écran |
| musée | carte postale | un logiciel par minute dans un cadre doré ; des visiteurs passent | écrites sur le cartel |

**Modules signature**
1. **La grande géode** (`geode.js`) : les 283 cristaux dans une cavité ouverte, en WebGL2. Trois rangements : par catégorie, par poids, par ressemblance. On peut éclairer une seule catégorie.
   *Pourquoi* : voir toute la bibliothèque d'un regard, et ce qui pèse lourd. *Réagit au son en temps réel.*
2. **L'essai de pureté** (`essai.js`, `pages/essai.html`) : un installateur déposé est lu par morceaux, son empreinte SHA-256 calculée dans le navigateur et comparée à celles des fiches. La pierre dessinée vient de l'empreinte : deux fichiers identiques donnent la même.
   *Pourquoi* : savoir si un installateur a changé avant de l'ouvrir. *Réagit au fichier en temps réel, rien n'est envoyé.*
3. **La trousse** (`trousse.js`, `pages/trousse.html`) : les logiciels mis de côté, leur poids total, une liste à copier, enregistrer ou imprimer, et quatre lots pour commencer. Dans la géode, ils deviennent citrine.
   *Pourquoi* : préparer un PC sans rien oublier.
4. **La taille en facettes** (`site.css`) : tous les angles du site sont taillés par le navigateur lui-même. *Emploie une capacité récente : `corner-shape: bevel`.*

**Vocabulaire** (chaque mot est expliqué à l'écran)

| Mot | Sens | Où il est expliqué |
|---|---|---|
| Améthystème | le nom du lieu | accueil, présentation |
| géode | une catégorie | accueil, présentation |
| cristal | un logiciel | accueil, présentation |
| essai de pureté | comparer une empreinte SHA-256 | page de l'essai |
| trousse | les logiciels mis de côté | accueil et page de la trousse |

**Capacités du navigateur et repli** (radar : `tests/capacites.json`)

| Capacité | Usage | Repli |
|---|---|---|
| WebGL2 | grande géode, moteur de lumière | catégories en liens, aurore CSS |
| `corner-shape` | biseaux des panneaux et des boutons | coins arrondis |
| Worker né d'un Blob | empreinte des gros fichiers | même calcul dans la page |
| `animation-timeline` | apparition des blocs, barre de lecture | IntersectionObserver |
| View Transitions | ouverture des thèmes | changement immédiat |
| popover | curseur et messages au-dessus des fenêtres | curseur du système dans les fenêtres |
| CSS Custom Highlight | lettres trouvées dans la console | balise `<mark>` |
| Screen Wake Lock | écran allumé pendant le spectacle | rien ne manque |

**Ce qui est retiré du socle Diachrome, et pourquoi**

| Retiré | Raison |
|---|---|
| grand panier, temps étiré, âges, mots-souvenirs, petite télé | modules signature de Diachrome |
| cache de diapositive, perforations | le curseur ne se répète pas d'un site à l'autre |
| carton, papier peint à ronds, faisceau | décor de Diachrome |
| lecture vidéo et albums | aucun média de ce genre ici |

**Comparaison avec les univers proches**

| Univers | Ce qui le distingue d'Améthystème |
|---|---|
| Diachrome | salon des années 70, carton, chaleur ; ici la roche, le froid, les angles |
| Phosphorama | écrans et phosphore ; ici aucune lumière d'écran, elle vient des cristaux |
