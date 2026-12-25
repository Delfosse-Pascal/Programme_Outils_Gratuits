/* La trousse : les logiciels mis de côté, leur poids, une liste à copier, enregistrer ou imprimer, et quatre lots pour commencer */
(function () {
"use strict";
var D = document, S = window.SITE, F = window.EMPREINTES, z = D.getElementById("trousse-liste"); if (!z || !S || !F) return;
var $ = function (i) { return D.getElementById(i); }, esc = S.esc, dit = $("trousse-dit"), VIDE = dit.textContent, un = function (n) { return n + (n > 1 ? " logiciels" : " logiciel"); };
var LOTS = [
  ["PC tout neuf", "Écrire, lire une vidéo, ouvrir une archive, ranger ses mots de passe.", ["libreoffice-writer", "vlc-media-player", "7-zip", "keepass", "mozilla-thunderbird", "everything"]],
  ["Atelier d’images", "Dessiner, retoucher, développer ses photos, créer en 3D.", ["gimp", "krita", "inkscape", "darktable", "blender"]],
  ["Son et vidéo", "Enregistrer, monter, convertir, diffuser.", ["audacity", "handbrake", "obs-studio", "avidemux", "musescore"]],
  ["Trousse de secours", "Retrouver des fichiers, sauvegarder, chercher un virus, préparer une clé USB.", ["testdisk", "photorec", "freefilesync", "clamwin", "rufus"]]];
var api = window.TROUSSE = { lots: LOTS, texte: texte };
function somme(l) { return l.reduce(function (n, s) { return n + s.poids; }, 0); }
function texte() {
  var l = S.trousse(); return ["Ma trousse Améthystème : " + un(l.length) + ", " + S.poids(somme(l)), ""].concat(l.map(function (s, n) { var f = F[s.i]; return (n + 1) + ". " + s.titre + " " + f[0] + " (" + s.usage + ", " + S.licences[s.lic][0] + ", " + S.poids(s.poids) + ")\n   Site officiel : " + f[3] + "\n   Fichier : " + f[4] + "/" + f[1] + "\n   SHA-256 : " + f[2]; })).join("\n").replace(/[\u202f\u00a0]/g, " ") + "\n";
}
function peindre() {
  var l = S.trousse(); dit.textContent = l.length ? un(l.length) + " dans la trousse, " + S.poids(somme(l)) + " en tout. La liste reste dans ce navigateur." : VIDE; $("trousse-actions").hidden = !l.length;
  z.innerHTML = l.map(function (s) { var f = F[s.i]; return '<li class="trousse-ligne" data-i="' + s.i + '"><img src="' + esc(S.affiche(s)) + '" alt="" width="480" height="299" loading="lazy" decoding="async"><div><h3><a href="' + esc(S.lien(s)) + '">' + esc(s.titre) + "</a></h3><p>" + esc(s.usage) + " · " + S.licences[s.lic][0] + " · " + S.poids(s.poids) + '</p><p class="trousse-version">Version ' + esc(f[0].replace(/^version /i, "")) + '</p></div><button type="button" class="ajouter" data-trousse="' + s.i + '" aria-pressed="true" aria-label="' + esc(s.titre) + ' dans la trousse">✓</button></li>'; }).join("");
}
function garder(f) { return function () { var i = [].indexOf.call(z.querySelectorAll(".ajouter"), D.activeElement); f(); if (i >= 0) { var b = z.querySelectorAll(".ajouter"); (b[Math.min(i, b.length - 1)] || $("t-lots").nextElementSibling.nextElementSibling.querySelector("button")).focus(); } }; } // retirer une ligne ne perd pas le focus
$("trousse-copier").addEventListener("click", function () { S.copier(texte(), "Liste copiée"); });
$("trousse-texte").addEventListener("click", function () { var a = D.createElement("a"), u = URL.createObjectURL(new Blob(["\ufeff" + texte().replace(/\n/g, "\r\n")], { type: "text/plain;charset=utf-8" })); a.href = u; a.download = "ma-trousse.txt"; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); });
$("trousse-imprimer").addEventListener("click", function () { print(); });
var arme = 0; $("trousse-vider").addEventListener("click", function () { var b = this; if (!arme) { b.textContent = "Vider pour de bon ?"; arme = setTimeout(function () { arme = 0; b.textContent = "Vider la trousse"; }, 4000); return; } clearTimeout(arme); arme = 0; b.textContent = "Vider la trousse"; S.rangerTrousse([]); lots.querySelector("button").focus(); S.toast("La trousse est vide"); });
var lots = $("lots"); lots.innerHTML = LOTS.map(function (x, n) { var l = x[2].map(S.logiciel).filter(Boolean); return '<article class="lot"><h3>' + x[0] + "</h3><p>" + x[1] + "</p><ul>" + l.map(function (s) { return '<li><a href="' + esc(S.lien(s)) + '">' + esc(s.titre) + "</a></li>"; }).join("") + '</ul><button type="button" class="bouton" data-lot="' + n + '" aria-label="Ajouter le lot ' + x[0] + '">Ajouter les ' + l.length + " · " + S.poids(somme(l)) + "</button></article>"; }).join("");
lots.addEventListener("click", function (e) { var b = e.target.closest("[data-lot]"); if (b) S.remplirTrousse(LOTS[+b.getAttribute("data-lot")][2]); });
D.addEventListener("trousse", garder(peindre)); peindre(); S.poserTrousse(z);
})();
