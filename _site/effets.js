/* Améthystème : spectre vivant, salle d'écoute, catégories, mur, cristal du jour, spectacle, allumage, écran de pause, garde-fou. La grande géode, l'essai et la trousse ont leur fichier. */
(function () {
"use strict";
var D = document, H = D.documentElement, S = window.SITE;
if (!S || H.hasAttribute("data-lecteur")) return;
var MOD = window.MODULES || {}, CAP = window.CAPACITES || {}, T = S.tous, CATS = S.cats, PAGE = H.getAttribute("data-page") || "";
var E = window.EFFETS = window.EFFETS || {}, esc = S.esc, reduit = S.reduit;
function $(id) { return D.getElementById(id); }
function nb(n) { return n.toLocaleString("fr-FR"); }
function cite(t) { return "«\xa0" + t + "\xa0»"; }
function pluriel(n, mot) { return nb(n) + "\xa0" + mot + (n > 1 ? "s" : ""); }
function remarquable() { return T[Math.floor(Math.random() * T.length)]; }

/* État partagé avec le moteur de lumière */
var etat = E.etat = { fiche: null, vedette: null, joue: null, bandes: new Float32Array(16), niveau: 0 };
etat.courant = function () { return etat.joue || etat.vedette || etat.fiche; };
etat.couleurs = function () {
  var s = etat.courant(), cs = H.style, g = ["--g1", "--g2", "--g3"].map(function (n) { return cs.getPropertyValue(n).trim() || "#a04fe0"; });
  if (s && (S.lire("cameleon") === "1" || etat.joue)) return [s.c1, s.c2, s.c3];
  return s ? [g[0], g[1], s.c1] : g; // la palette garde la main ; le logiciel regardé teinte une couleur sur trois
};
var dernierC = "";
function majCouleurs() { var c = etat.couleurs(), k = c.join(); if (k !== dernierC) { dernierC = k; c.forEach(function (v, j) { H.style.setProperty("--c" + (j + 1), v); }); } }
D.addEventListener("ambiance", majCouleurs); E.majCouleurs = majCouleurs;

/* Spectre vivant : la seule boucle d'image de la lecture */
var spectre = E.spectre = { bandes: etat.bandes, audio: null, son: null, sp: null, trame: -1, images: 0 }, bouclage = 0;
function suivre(audio, s) {
  var neuf = spectre.son !== s; spectre.audio = audio; spectre.son = s; // avant S.spectre, qui répond tout de suite si le paquet est déjà là
  if (neuf) { spectre.sp = null; etat.bandes.fill(0); S.spectre(s, function (sp) { if (spectre.son === s) spectre.sp = sp; }); }
  etat.joue = s; majCouleurs(); media(s);
  if (!bouclage) bouclage = requestAnimationFrame(boucleSpectre);
}
/* Platine d'une autre fenêtre : ses bandes sont recalculées ici */
var distant = null;
function lireDistant() {
  var v = null; try { v = JSON.parse(S.lire("piste") || "null"); } catch (e) { v = null; }
  var s = v && S.lire("lecture") === "1" ? S.musique(v.sp) : null;
  if (!s || v.n !== s.nom) { distant = null; return; } // le lecteur d'un autre site
  distant = { s: s, t: +v.t || 0, at: +v.at || Date.now(), sp: distant && distant.s === s ? distant.sp : null };
  S.spectre(s, function (sp) { if (distant && distant.s === s) distant.sp = sp; });
  if (!bouclage) bouclage = requestAnimationFrame(boucleSpectre);
}
addEventListener("storage", function (e) { if (e.key === "piste" || e.key === "lecture") lireDistant();
  if (e.key === "musique-ici" || e.key === "lecture" && e.newValue === "1") { D.querySelectorAll(".piste audio").forEach(function (a) { a.pause(); }); } // une seule musique à la fois, toutes fenêtres confondues
});
E.distant = function () { return distant && { id: distant.s.son, pret: !!distant.sp }; };
var posees = {};
function poser(n, v) { v = v.toFixed(2); if (posees[n] !== v) { posees[n] = v; H.style.setProperty(n, v); } } // chaque écriture recalcule tous les styles
function boucleSpectre() {
  bouclage = 0;
  var a = spectre.audio, s = spectre.son, sp = null, t = 0;
  if (a && !a.paused && !a.ended) { sp = spectre.sp; t = a.currentTime; }
  else if (distant) { s = distant.s; sp = distant.sp; t = distant.t + (Date.now() - distant.at) / 1000; }
  else {
    etat.niveau = 0; etat.bandes.fill(0); poser("--niveau", 0);
    if (etat.joue) { etat.joue = null; majCouleurs(); }
    return;
  }
  if (etat.joue !== s) { etat.joue = s; majCouleurs(); }
  if (sp) {
    spectre.trame = S.bandesA(sp, t, etat.bandes);
    var b = etat.bandes, niv = 0; for (var j = 0; j < 16; j++) niv += b[j];
    etat.niveau = niv / 16; spectre.images++; E.suivi = t;
    poser("--niveau", reduit() ? 0 : etat.niveau);
    if (!reduit()) { var dq = spectre.images % 3 === 0 && D.querySelector(".piste.joue .disque canvas"); if (dq) S.rond(dq, s, b); }
  }
  if (!bouclage) bouclage = requestAnimationFrame(boucleSpectre);
}
E.suivre = suivre;
function media(s) { if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: s.nom || s.titre, artist: "Améthystème", album: "La salle d’écoute" }); }
if (navigator.mediaSession) [["play", function () { if (spectre.audio) spectre.audio.play(); }], ["pause", function () { if (spectre.audio) spectre.audio.pause(); }]].forEach(function (x) { try { navigator.mediaSession.setActionHandler(x[0], x[1]); } catch (e) { /* touche inconnue du navigateur */ } });

/* Salle d'écoute : chaque disque est une tranche d'agate, ses seize anneaux sont les seize bandes */
function regler(o, t, d) { // valeurs lues par les lecteurs d'écran : une fois par seconde au plus
  o.style.setProperty("--prog", d ? Math.min(1, t / d).toFixed(4) : 0); var v = t.toFixed(0); if (o._v === v) return; o._v = v;
  o.setAttribute("aria-valuemax", d.toFixed(0)); o.setAttribute("aria-valuenow", v); o.setAttribute("aria-valuetext", S.mmss(t) + " sur " + S.mmss(d)); if (o._t) o._t.textContent = S.mmss(t) + " / " + S.mmss(d);
}
function reglette(o, duree, place, vers) { // clic et clavier ; vers(secondes, lire)
  o.addEventListener("click", function (e) { var r = o.getBoundingClientRect(); vers(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * duree(), true); });
  o.addEventListener("keydown", function (e) {
    var d = duree(), pas = d > 100 ? 5 : d / 20, n = { ArrowRight: pas, ArrowUp: pas, ArrowLeft: -pas, ArrowDown: -pas, PageUp: d / 10, PageDown: -d / 10, Home: -1e9, End: 1e9 }[e.key];
    if (!n || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); e.stopPropagation(); vers(Math.max(0, Math.min(d * 0.995, place() + n)), false);
  });
}
function houle(o, v) { // l'onde réelle, en houle ; --prog découpe la partie jouée
  var n = v.length, h = "", b = "";
  for (var k = 0; k < n; k++) { var y = 3 + v[k] * 45; h += (k ? "L" : "M") + k + " " + (50 - y).toFixed(1); b = "L" + k + " " + (50 + y).toFixed(1) + b; }
  o.innerHTML = '<svg viewBox="0 0 ' + Math.max(1, n - 1) + ' 100" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="' + h + b + 'z"/><path class="joue-part" fill="currentColor" d="' + h + b + 'z"/></svg>';
}
function etiqueter(b, joue, nom) { b.firstChild.textContent = joue ? "❚❚" : "▶"; b.setAttribute("aria-label", (joue ? "Pause " : "Écouter ") + cite(nom)); }
function salleEcoute() {
  D.querySelectorAll(".onde[data-pics]").forEach(function (o) { houle(o, o.getAttribute("data-pics").split("").map(function (x) { return parseInt(x, 36) / 35; })); });
  D.querySelectorAll(".piste audio").forEach(function (a) {
    var p = a.closest(".piste"), s = S.musique(p.getAttribute("data-son")), cv = p.querySelector("canvas"); if (!s) return; S.rond(cv, s);
    var b = p.querySelector(".piste-jouer"), o = p.querySelector(".onde-cliquable"); o._t = p.querySelector(".piste-temps");
    function duree() { return a.duration || s.d; }
    function lire() { var q = a.play(); if (q) q.catch(function (x) { if (x.name === "AbortError") return; a.pause(); S.toast("Lecture impossible : " + cite(s.nom) + ". Le dossier musique doit être à côté du site."); }); }
    a.addEventListener("play", function () { D.querySelectorAll("audio").forEach(function (x) { if (x !== a && !x.paused) x.pause(); }); p.classList.add("joue"); S.ecrire("musique-ici", String(Date.now())); suivre(a, s); etiqueter(b, true, s.nom); D.dispatchEvent(new CustomEvent("son")); });
    a.addEventListener("pause", function () { p.classList.remove("joue"); S.rond(cv, s); etiqueter(b, false, s.nom); D.dispatchEvent(new CustomEvent("son")); }); // « pause » précède toujours « ended »
    a.addEventListener("timeupdate", function () { regler(o, a.currentTime, duree()); });
    b.addEventListener("click", function () { if (a.paused) lire(); else a.pause(); });
    reglette(o, duree, function () { return a.currentTime; }, function (t, l) { a.currentTime = t; regler(o, t, duree()); if (l && a.paused) lire(); });
  });
}

/* Un cristal du mur (mêmes balises que carte() dans generer.py) */
function licence(l) { return '<b class="licence"><i aria-hidden="true">' + S.licences[l.lic][1] + "</i> " + S.licences[l.lic][0] + "</b>"; }
function carte(l) {
  return '<article class="cristal" data-i="' + l.i + '" style="--c1:' + l.c1 + ";--c2:" + l.c2 + '"><a class="cristal-lien" href="' + esc(S.lien(l)) + '"><span class="cristal-vue"><img src="' + esc(S.affiche(l)) + '" alt="" width="480" height="299" loading="lazy" decoding="async"></span>' +
    '<span class="cristal-nom">' + esc(l.titre) + '</span><span class="cristal-usage">' + esc(l.usage) + '</span><span class="cristal-meta">' + licence(l) + "<small>" + S.poids(l.poids) + "</small></span></a>" +
    '<button type="button" class="ajouter" data-trousse="' + l.i + '" aria-pressed="false" aria-label="' + esc(l.titre) + ' dans la trousse">＋</button></article>';
}
E.carte = carte; E.licence = licence;

/* Les catégories de l'accueil et la recherche du haut */
function categories() {
  var b = $("tout-ouvrir"), l = [].slice.call(D.querySelectorAll(".geode details")), f = $("hero-cherche");
  function dire() { var o = l.every(function (d) { return d.open; }); b.setAttribute("aria-pressed", String(o)); b.textContent = o ? "Fermer toutes les listes" : "Ouvrir toutes les listes"; }
  if (b) { b.addEventListener("click", function () { var o = b.getAttribute("aria-pressed") !== "true"; l.forEach(function (d) { d.open = o; }); dire(); }); l.forEach(function (d) { d.addEventListener("toggle", dire); }); dire(); }
  function ancre() { var g = /^#cat-/.test(location.hash) && $(location.hash.slice(1)); if (g) g.querySelector("details").open = true; } ancre(); addEventListener("hashchange", ancre);
  if (f) f.addEventListener("submit", function (e) { e.preventDefault(); mur.chercher($("hero-q").value); });
}
/* La capture d'une fiche vient du dossier du logiciel ; dans une copie sans Programmes, la vignette du site prend sa place */
function secours() { D.querySelectorAll("img[data-secours]").forEach(function (i) { function f() { if (i.src.indexOf("_site/") < 0) i.src = i.getAttribute("data-secours"); var a = D.querySelector(".fiche-absent"); if (a) a.hidden = false; } if (i.complete && !i.naturalWidth) f(); else i.addEventListener("error", f); }); }
/* Le mur : les cartes sont déjà dans la page */
var mur = E.mur = { resultats: 0, etat: { q: "", tri: "cat", cat: -1, lic: 0 }, maj: function () {}, chercher: function () {} };
var TRIS = [["cat", "Par catégorie"], ["nom", "De A à Z"], ["leger", "Du plus léger au plus lourd"], ["lourd", "Du plus lourd au plus léger"], ["teinte", "Par couleur de la capture"], ["proche", "Par ressemblance avec le dernier ouvert"]];
var LICS = [["Toutes", function () { return true; }]].concat(S.licences.map(function (x, k) { return [x[1] + " " + x[0], function (l) { return l.lic === k; }]; }));
function teinte(h) { var c = S.hexRgb(h).map(function (v) { return v / 255; }), M = Math.max.apply(0, c), m = Math.min.apply(0, c), d = M - m; if (d < 0.09) return 7 + M; return ((M === c[0] ? (c[1] - c[2]) / d + 6 : M === c[1] ? (c[2] - c[0]) / d + 2 : (c[0] - c[1]) / d + 4) % 6); } // les gris à la fin
function boutons(z, l, choisir) { // un groupe de filtres, un seul enfoncé
  z.innerHTML = l.map(function (t, n) { return '<button type="button" class="filtre" data-n="' + n + '" aria-pressed="' + !n + '">' + t[0] + " <small></small></button>"; }).join("");
  z.addEventListener("click", function (x) { var b = x.target.closest("[data-n]"); if (!b) return; [].forEach.call(z.children, function (y) { y.setAttribute("aria-pressed", String(y === b)); }); choisir(+b.getAttribute("data-n")); });
}
function construireMur() {
  var g = $("mur-grille"); if (!g || !MOD.mur) return;
  var e = mur.etat, tempo = 0, cq = $("mur-recherche"), ct = $("mur-tri"), cc = $("mur-cat"), cl = $("mur-lic"), dit = D.querySelector(".mur-compte"), cartes = [].slice.call(g.children), vide = D.createElement("p"); vide.className = "mur-vide"; vide.textContent = "Aucun logiciel ne répond. Essayez un besoin comme «\xa0sauvegarde\xa0», ou enlevez un filtre.";
  ct.innerHTML = TRIS.map(function (t) { return '<option value="' + t[0] + '">' + t[1] + "</option>"; }).join("");
  boutons(cl, LICS, function (n) { e.lic = n; maj(); });
  function champs() { ct.value = e.tri; cq.value = e.q; cc.value = e.cat; } addEventListener("pageshow", champs); // champs rendus par le navigateur après F5
  function trier(l) {
    var ref = S.logiciel(S.lire("dernier") || -1), v = {}, C = { leger: function (x) { return x.poids; }, lourd: function (x) { return -x.poids; }, teinte: function (x) { return teinte(x.c1); } }[e.tri];
    if (e.tri === "nom") return l.sort(function (a, b) { return T[a].titre.localeCompare(T[b].titre, "fr", { sensitivity: "base", numeric: true }); });
    if (e.tri === "proche") { S.cousins(ref.i, S.N).forEach(function (k, n) { v[k] = n + 1; }); v[ref.i] = 0; } else if (C) l.forEach(function (k) { v[k] = C(T[k]); }); else return l;
    return l.sort(function (a, b) { return v[a] - v[b] || a - b; });
  }
  function compter(l) { [].forEach.call(cl.children, function (b, n) { b.querySelector("small").textContent = l.filter(function (k) { return LICS[n][1](T[k]); }).length; }); }
  function maj() {
    var q = e.q.trim(), base = (q ? S.trouver(q) : T.map(function (x) { return x.i; })).filter(function (k) { return e.cat < 0 || T[k].cat === e.cat; }), avant = {}, vus = innerHeight + 200;
    compter(base);
    var l = trier(base.filter(function (k) { return LICS[e.lic][1](T[k]); }));
    function vue(r) { return r.bottom > -200 && r.top < vus; }
    if (!reduit()) cartes.forEach(function (c, k) { if (c.isConnected) { var r = c.getBoundingClientRect(); if (vue(r)) avant[k] = r; } });
    g.replaceChildren.apply(g, l.length ? l.map(function (k) { return cartes[k]; }) : [vide]);
    if (!reduit()) l.slice(0, 80).forEach(function (k) { // FLIP, pour les seules cartes à l'écran
      var a = avant[k], b = cartes[k].getBoundingClientRect(); if (!vue(b)) return;
      cartes[k].animate([{ transform: a ? "translate(" + (a.left - b.left) + "px," + (a.top - b.top) + "px)" : "translateY(40px)" }, { transform: "none" }], { duration: 460, easing: "cubic-bezier(.2,.9,.25,1.1)" });
    });
    mur.resultats = l.length; dit.textContent = pluriel(l.length, "logiciel") + (l.length < S.N ? " sur " + S.N : "") + (e.tri === "proche" ? ", les plus proches de " + cite(S.logiciel(S.lire("dernier")).titre) + " d’abord" : "");
  }
  mur.maj = maj; compter(T.map(function (x) { return x.i; }));
  mur.chercher = function (q, cat) { e.q = q || ""; e.cat = cat == null ? -1 : cat; e.lic = 0; [].forEach.call(cl.children, function (b, n) { b.setAttribute("aria-pressed", String(!n)); }); champs(); maj(); $("mur").scrollIntoView({ behavior: reduit() ? "instant" : "smooth" }); cq.focus({ preventScroll: true }); };
  cq.addEventListener("input", function () { e.q = cq.value; clearTimeout(tempo); tempo = setTimeout(maj, 140); });
  cc.addEventListener("change", function () { e.cat = +cc.value; maj(); });
  ct.addEventListener("change", function () { if (ct.value === "proche" && !S.logiciel(S.lire("dernier") || -1)) { ct.value = e.tri; S.toast("Ouvrez d’abord une fiche : les autres se rangeront par ressemblance avec elle"); return; } e.tri = ct.value; maj(); });
}
/* Le cristal du jour (change chaque jour sans régénérer) */
function duJour() {
  var z = $("cristal-du-jour"); if (!z || !MOD.du_jour || !T.length) return;
  var j = new Date(), k = Math.floor(Date.UTC(j.getFullYear(), j.getMonth(), j.getDate()) / 864e5) * 101 % T.length, l = T[k]; // 101 et 283 sont premiers entre eux : tous passent avant qu'un seul revienne
  z.innerHTML = carte(l) + '<div><p class="jour-titre">' + esc(l.slogan) + '</p><p class="intro">' + esc(l.titre + " est rangé dans « " + CATS[l.cat].titre + " ». " + CATS[l.cat].phrase).replace(/« /g, "«\xa0").replace(/ »/g, "\xa0»") + '</p><p class="actions"><a class="bouton bouton-plein" href="' + esc(S.lien(l)) + '">Ouvrir sa fiche</a><a class="bouton" href="' + esc(S.lien(CATS[l.cat])) + '">Voir sa géode</a></p></div>'; E.duJour = { id: l.id, indice: k };
}
/* Spectacle : un logiciel toutes les 7 s, sa capture sertie dans la roche */
var spectacle = E.spectacle = { ouvert: false, vues: 0, ouvrir: ouvrirSpectacle }, sp = null, spTimer = 0, spPause = false, verrou = null, spHist = [];
function ouvrirSpectacle(depuis) {
  if (!MOD.spectacle) return; if (!T.length) return S.toast(S.MANQUE);
  if (!sp) {
    sp = S.dialogue("spectacle", "sp-titre", '<div class="sp-scene"><img class="sp-vue" alt=""><img class="sp-vue" alt=""><div class="sp-legende"><h2 id="sp-titre"></h2><p></p><i class="sp-temps" aria-hidden="true"></i></div>' +
      '<div class="sp-commandes"><button type="button" class="mini" data-sp="-1" aria-label="Précédent">←</button><button type="button" class="mini" data-sp="pause" autofocus>❚❚ Pause</button><button type="button" class="mini" data-sp="1" aria-label="Suivant">→</button><button type="button" class="mini dlg-fermer">✕ Fermer</button></div></div>', "spectacle");
    sp.addEventListener("click", function (e) { var b = e.target.closest("[data-sp]"); if (!b) return; var v = b.getAttribute("data-sp"); if (v === "pause") { spPause = !spPause; b.textContent = spPause ? "▶ Reprendre" : "❚❚ Pause"; programmer(); } else suivante(+v); });
    sp.addEventListener("keydown", function (e) { if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); suivante(e.key === "ArrowRight" ? 1 : -1); } else if (e.key === " " && !e.target.closest("button")) { e.preventDefault(); sp.querySelector("[data-sp=pause]").click(); } });
    sp.addEventListener("ferme", function () { spectacle.ouvert = false; clearTimeout(spTimer); if (verrou) { verrou.release().catch(function () {}); verrou = null; } if (D.fullscreenElement) D.exitFullscreen().catch(function () {}); etat.vedette = null; majCouleurs(); });
    D.addEventListener("visibilitychange", function () { if (!D.hidden && sp.open) eveiller(); });
    D.addEventListener("fullscreenchange", function () { var f = spectacle.pleinEcran = sp.contains(D.fullscreenElement); if (D.fullscreenElement && !f) return; if (f && !sp.open) D.exitFullscreen().then(sp._rendre, function () {}); else if (!f && sp.open && !(D.activeElement && D.activeElement.closest("dialog[open]:not(#spectacle)"))) sp.close(); }); // un seul Échap ferme tout
  }
  spectacle.ouvert = true; S.ouvrirDlg(sp, depuis && depuis.focus ? depuis : D.activeElement);
  var scene = sp.querySelector(".sp-scene"); // la norme interdit le plein écran sur <dialog>
  setTimeout(function () { // après la première image : le clic répond tout de suite
    if (sp.open && scene.requestFullscreen && !reduit()) scene.requestFullscreen().catch(function () { /* refusé : le dialogue occupe déjà toute la fenêtre */ });
  }, 300);
  eveiller(); suivante(1);
}
function eveiller() { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(function (v) { if (sp.open) verrou = v; else v.release(); }, function () { /* refusé */ }); } // le navigateur lâche ce verrou quand l'onglet est caché
function suivante(sens) {
  var l; if (sens < 0 && spHist.length > 1) { spHist.pop(); l = spHist.pop(); } else do l = remarquable(); while (T.length > 1 && l === spHist[spHist.length - 1]);
  spHist.push(l); if (spHist.length > 50) spHist.shift();
  var cur = sp.querySelector(".sp-vue.vue"), nxt = sp.querySelector(".sp-vue:not(.vue)");
  nxt.onerror = function () { nxt.onerror = null; nxt.src = S.affiche(l); }; nxt.src = S.capture(l); nxt.alt = "Capture d’écran : " + l.titre; nxt.classList.add("vue"); if (cur) cur.classList.remove("vue");
  sp.querySelector("#sp-titre").textContent = l.titre; sp.querySelector(".sp-legende p").textContent = l.slogan + " · " + S.fiche(l);
  sp.style.setProperty("--c1", l.c1); sp.style.setProperty("--c2", l.c2); etat.vedette = l; majCouleurs(); spectacle.vues++; programmer();
}
function programmer() { clearTimeout(spTimer); var b = sp.querySelector(".sp-temps"); b.classList.remove("court"); void b.offsetWidth; if (!spPause && spectacle.ouvert) { b.classList.add("court"); spTimer = setTimeout(function () { suivante(1); }, 7000); } }

/* Sons d'interface : coupés par défaut, muets avant un geste et pendant une lecture ; plus le cristal est petit, plus la note est haute */
var sons = E.sons = { actif: S.lire("sons") === "1", ctx: null, notes: 0 };
function note(f, d, v, retard) {
  if (!sons.actif || etat.joue || (navigator.userActivation && !navigator.userActivation.hasBeenActive)) return; var ac = sons.ctx = sons.ctx || new (window.AudioContext || window.webkitAudioContext)(), o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (retard || 0);
  o.type = "sine"; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.5, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + 0.02); sons.notes++;
}
sons.basculer = function () { sons.actif = !sons.actif; S.ecrire("sons", sons.actif ? "1" : "0"); S.toast("Sons d’interface " + (sons.actif ? "activés" : "coupés")); note(330, 0.4, 0.08); };
function construireSons() {
  D.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("a, button")) note(240, 0.14, 0.05); });
  D.addEventListener("mouseover", function (e) { var c = e.target.closest && e.target.closest(".cristal"); if (c && !c.contains(e.relatedTarget)) { var l = T[+c.getAttribute("data-i")]; if (l) note(920 - 640 * l.grandeur, 0.22, 0.02); } });
  D.addEventListener("ambiance", function () { if (D.hidden) return; var c = S.hexRgb(etat.couleurs()[0]), f = 140 + (c[0] - c[2] + 255) * 0.3; [1, 1.25, 1.5].forEach(function (m, n) { note(f * m, 0.9, 0.035, n * 0.05); }); }); // accord tiré de la teinte
}

/* Caméléon : les couleurs du logiciel au centre de l'écran (sur une fiche : les siennes) */
var centrer = function () {};
function cameleon() {
  var t = 0, fixe = S.logiciel(H.getAttribute("data-logiciel") || -1); if (fixe) S.ecrire("dernier", fixe.id);
  centrer = function () {
    t = 0; var best = null, bd = 1e9, cy = innerHeight / 2, z = D.querySelector(".hero"), r0 = z && z.getBoundingClientRect();
    if (r0 && r0.bottom > cy) best = null;
    else D.querySelectorAll("main .cristal[data-i], main .piste[data-son]").forEach(function (e) { var r = e.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; var d = Math.abs(r.top + r.height / 2 - cy); if (d < bd) { bd = d; best = e; } });
    etat.fiche = fixe || (best ? S.element(best) : null); majCouleurs();
  };
  addEventListener("scroll", function () { if (!t) t = setTimeout(centrer, 250); }, { passive: true });
  centrer();
}
/* Révélations, compteurs, barre de lecture (repli), décodage */
function revelations() {
  var cibles = D.querySelectorAll(".revele"), vu = function (c) { c.classList.add("vu"); };
  if (!CAP.defilement || !H.classList.contains("cap-defilement")) {
    if (!("IntersectionObserver" in window) || reduit()) cibles.forEach(vu);
    else {
      H.classList.add("js-revele");
      var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { vu(e.target); io.unobserve(e.target); } }); }, { threshold: 0.08 });
      cibles.forEach(function (c) { io.observe(c); });
    }
    var fil = $("barre-lecture"), raf = 0;
    if (fil && !(window.CSS && CSS.supports("animation-timeline: scroll()"))) addEventListener("scroll", function () { if (!raf) raf = requestAnimationFrame(function () { raf = 0; var h = H.scrollHeight - innerHeight; fil.style.setProperty("--p", h > 0 ? (scrollY / h).toFixed(4) : 0); }); }, { passive: true });
  } else cibles.forEach(vu);
  var cpt = D.querySelectorAll("[data-compte]");
  if (!reduit() && "IntersectionObserver" in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; io2.unobserve(e.target);
        var el = e.target, fin = +el.getAttribute("data-compte"), t0 = performance.now(); el.style.cssText = "display:inline-block;text-align:right;min-width:" + Math.ceil(el.getBoundingClientRect().width) + "px"; // la ligne ne se recoupe pas pendant le compte
        (function pas(t) { var u = Math.max(0, Math.min(1, (t - t0) / 1100)); el.textContent = nb(Math.round(fin * (1 - Math.pow(1 - u, 3)))); if (u < 1) requestAnimationFrame(pas); })(t0);
      });
    });
    cpt.forEach(function (c) { io2.observe(c); });
  } else cpt.forEach(function (c) { c.textContent = nb(+c.getAttribute("data-compte")); });
  var lettres = D.querySelectorAll(".titre-cinetique .l").length;
  E.decodage = { fini: reduit(), duree: lettres * 25 + 600 };
  setTimeout(function () { E.decodage.fini = true; }, reduit() ? 0 : lettres * 25 + 650);
}

/* Allumage : la pierre se fend et le compte des cristaux défile (1,2 s, une fois par session) */
E.allumage = { joue: false, vu: false };
function allumage() {
  if (PAGE !== "accueil" || !MOD.allumage || reduit()) return;
  var deja = null; try { deja = sessionStorage.getItem("allumage"); sessionStorage.setItem("allumage", "1"); } catch (e) { deja = "1"; }
  if (deja) return;
  var a = D.createElement("div"); a.id = "allumage"; a.setAttribute("aria-hidden", "true"); a.innerHTML = '<i></i><i></i><p><span>0</span> cristaux dans la roche</p>';
  D.body.appendChild(a); E.allumage.joue = E.allumage.vu = true;
  var spn = a.querySelector("span"), t0 = performance.now();
  function fin() { if (!a.isConnected) return; a.remove(); E.allumage.joue = false; D.removeEventListener("keydown", fin); D.removeEventListener("pointerdown", fin); }
  (function pas(t) { var u = Math.max(0, Math.min(1, (t - t0) / 700)); spn.textContent = nb(Math.round(S.N * u * u)); if (u < 1 && a.isConnected) requestAnimationFrame(pas); })(t0);
  setTimeout(fin, 1180); D.addEventListener("keydown", fin); D.addEventListener("pointerdown", fin);
}

/* Écran de pause (« veille » dans le code) : cinq styles tirés au sort, chacun dans son fichier pause-<nom>.js ; l'heure et la date toujours affichées */
var PAUSES = window.PAUSES = {}, dernierePause = {}; // gardé aussi en mémoire : le stockage peut être refusé
function tirerPause(ids) { // sac mélangé : chaque style une fois avant de revenir, jamais deux fois de suite
  var e = dernierePause; try { e = JSON.parse(localStorage.getItem("pauses")) || e; } catch (x) { /* absent, refusé ou abîmé */ }
  var sac = [].concat(e.sac || []).filter(function (i) { return ids.indexOf(i) >= 0; });
  if (!sac.length) {
    sac = ids.slice();
    for (var k = sac.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = sac[k]; sac[k] = sac[j]; sac[j] = t; }
    if (sac[0] === e.dernier) sac.push(sac.shift());
  }
  var id = sac.shift(); dernierePause = { sac: sac, dernier: id };
  try { localStorage.setItem("pauses", JSON.stringify(dernierePause)); } catch (x) { /* la mémoire suffit */ }
  return id;
}
function heureEtDate(d) {
  return { heure: d.getHours() + "\u00a0h\u00a0" + ("0" + d.getMinutes()).slice(-2),
    date: new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d).replace(/ 1 /, " 1er ") };
}
function prochaineMinute(d) { return 60000 - (d.getSeconds() * 1000 + d.getMilliseconds()) + 20; }
var veille = E.veille = { active: false, style: null, styles: ["geode", "stele", "cristaux", "noms", "musee"], tirer: function () { return tirerPause(veille.styles); } };
function initVeille() {
  if (!MOD.veille) return;
  var attente = ((window.PAUSE || {})[PAGE === "accueil" ? "accueil" : "pages"] || 180) * 1000, GESTES = ["mousemove", "keydown", "pointerdown", "touchstart", "wheel"], coins = [[-1.5, -1.5], [1.5, 1.5], [-1.5, 1.5], [1.5, -1.5]];
  var minut = 0, suite = 0, tic = 0, raf = 0, essai = 0, tours = 0, t0 = 0, der = 0, coupee = S.lire("pause") === "non", avant = null, zone = null, decor = null, horloge = null, heure = null, date = null, style = null;
  function libre() { // rien d'ouvert, rien en cours, rien de choisi
    var a = D.activeElement, s = getSelection();
    return !D.hidden && !D.querySelector('dialog[open], #essai-liste [aria-busy="true"]') && !(a && a.matches("input, textarea, select")) && !(s && !s.isCollapsed && String(s).trim());
  }
  function armer() { clearTimeout(minut); if (!coupee) minut = setTimeout(function () { if (libre()) lancer(); else armer(); }, attente); }
  function essayer(f) { try { return f(); } catch (e) { console.warn("effets.js : écran de pause", veille.style, e); quitter(); if (zone) zone.removeAttribute("data-style"); } } // un style qui casse laisse l'heure et la date seules
  function quitter() { var s = style; style = null; cancelAnimationFrame(raf); raf = 0; try { if (s && s.sortir) s.sortir(); } catch (e) { console.warn("effets.js : sortie d'un écran de pause", e); } if (decor) decor.remove(); decor = null; }
  function dire() {
    var d = new Date(), t = heureEtDate(d), c = coins[tours++ % 4]; heure.textContent = t.heure; date.textContent = t.date; heure.setAttribute("datetime", ("0" + d.getHours()).slice(-2) + ":" + ("0" + d.getMinutes()).slice(-2)); date.setAttribute("datetime", d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2));
    zone.style.setProperty("--dx", c[0] + "vw"); zone.style.setProperty("--dy", c[1] + "vh"); // rien ne reste au même endroit : l'écran ne marque pas
    if (style && style.minute) essayer(function () { style.minute(t.heure); });
    clearTimeout(tic); tic = setTimeout(dire, prochaineMinute(d));
  }
  function boucle(t) { raf = 0; if (!style || !style.image || D.hidden) return; if (t - der >= 32) { der = t; essayer(function () { style.image((t - t0) / 1000); }); } if (style) raf = requestAnimationFrame(boucle); }
  function montrer(nom) {
    var k = ++essai; veille.style = nom;
    function poser() {
      if (!veille.active || k !== essai) return; quitter(); if (!PAUSES[nom]) return zone.removeAttribute("data-style"); // fichier absent : l'heure et la date seules
      decor = D.createElement("div"); decor.className = "ps-decor"; zone.insertBefore(decor, horloge); zone.setAttribute("data-style", nom); style = PAUSES[nom]; t0 = der = performance.now(); var fige = reduit();
      essayer(function () { style.entrer(decor, { zone: zone, horloge: horloge, heure: heure, fige: fige, vif: function () { return veille.active && k === essai; } }); if (style.minute) style.minute(heure.textContent); if (fige && style.image) style.image(1e4); });
      if (!fige && decor) { decor.animate([{ opacity: 0 }, { opacity: 1 }], 1000); if (style && style.image && !raf) raf = requestAnimationFrame(boucle); }
    }
    if (PAUSES[nom]) poser(); else S.script(S.R + "_site/pause-" + nom + ".js", poser);
  }
  function lancer(nom) {
    nom = veille.styles.indexOf(nom) >= 0 ? nom : null; if (veille.active) { if (nom && nom !== veille.style) montrer(nom); return; }
    clearTimeout(minut); avant = { y: scrollY, amb: S.ambianceActive() }; veille.active = true; H.classList.add("veille");
    zone = D.createElement("div"); zone.id = "pause"; zone.setAttribute("aria-hidden", "true"); zone.innerHTML = '<p class="ps-horloge"><time class="ps-heure"></time> <time class="ps-date"></time></p>';
    horloge = zone.firstChild; heure = horloge.firstChild; date = horloge.lastChild; D.body.appendChild(zone); dire();
    if (!reduit()) { if (E.lumiere) E.lumiere.figer(12); suite = setInterval(function () { montrer(veille.tirer()); }, 300000); } // le fond caché s'arrête
    montrer(nom || veille.tirer());
    setTimeout(function () { if (veille.active) GESTES.forEach(function (n) { D.addEventListener(n, arreter, true); }); }, 300);
  }
  // le geste du réveil n'agit pas sur la page cachée (une souris bouge avant le clic)
  var reveil = -1e9, appui = 0;
  addEventListener("pointerdown", function (x) { appui = x.timeStamp; if (appui - reveil < 400) x.stopImmediatePropagation(); }, true);
  ["pointerup", "mousedown", "click", "auxclick"].forEach(function (n) { addEventListener(n, function (x) { if ((x.detail || n === "pointerup") && appui - reveil < 400) { x.preventDefault(); x.stopImmediatePropagation(); } }, true); });
  function immobile(e) { return e && e.type === "mousemove" && e.movementX === 0 && e.movementY === 0; } // Chrome en envoie un quand un calque passe sous la souris
  function arreter(e) {
    if (!veille.active || immobile(e)) return;
    if (e && (e.key === "Enter" || e.key === " ")) {
      var stop = function (x) { if (x === e || x.repeat) { x.preventDefault(); x.stopPropagation(); } }; stop(e); // touche tenue : ses répétitions aussi
      addEventListener("keydown", stop, true); addEventListener("keyup", function () { removeEventListener("keydown", stop, true); }, { once: true, capture: true });
    }
    else if (e) { reveil = e.timeStamp; if (e.type === "pointerdown" || e.key === "Escape") e.stopPropagation(); }
    veille.active = false; veille.style = null; essai++; clearInterval(suite); clearTimeout(tic); GESTES.forEach(function (n) { D.removeEventListener(n, arreter, true); });
    zone.remove(); H.classList.remove("veille"); quitter(); zone = horloge = heure = date = null;
    if (S.ambianceActive().join() !== avant.amb.join()) { window.appliquerAmbiance(avant.amb[0], avant.amb[1]); D.dispatchEvent(new CustomEvent("ambiance")); }
    if (E.lumiere && !reduit()) E.lumiere.reprendre(); scrollTo({ top: avant.y, behavior: "instant" }); armer();
  }
  veille.lancer = lancer; veille.arreter = arreter;
  veille.regler = function (oui) { coupee = !oui; S.ecrire("pause", oui ? "oui" : "non"); armer(); S.toast(oui ? "L’écran de pause reviendra tout seul" : "L’écran de pause ne viendra plus tout seul"); };
  D.addEventListener("visibilitychange", function () { if (!veille.active || D.hidden) return; dire(); if (style && style.image && !raf && !reduit()) raf = requestAnimationFrame(boucle); });
  addEventListener("beforeprint", function () { arreter(); });
  addEventListener("storage", function (e) { if (e.key === "pause") { coupee = e.newValue === "non"; armer(); } else if (veille.active && /^(ambiance|mode|cameleon)$/.test(e.key)) avant.amb = S.ambianceActive(); }); // changé dans une autre fenêtre
  ["mousemove", "keydown", "pointerdown", "scroll", "touchstart", "wheel"].forEach(function (ev) { addEventListener(ev, function (e) { if (!veille.active && !immobile(e)) armer(); }, { passive: true, capture: ev !== "scroll" }); });
  armer();
}

/* Garde-fou de fluidité (paliers P0 → P3, hystérésis) */
var gardeFou = E.gardeFou = { palier: 0, ips: 60, simule: null, actif: S.lire("garde-fou") !== "non" };
E.simuler = function (ips) { gardeFou.simule = ips; };
Object.defineProperty(E, "palier", { get: function () { return gardeFou.palier; } });
function poserPalier(p) {
  gardeFou.palier = p;
  H.classList.toggle("palier-1", p === 1); H.classList.toggle("palier-2", p >= 2); H.classList.toggle("effets-reduits", p >= 3);
  D.dispatchEvent(new CustomEvent("palier", { detail: p }));
}
function surveiller() {
  if (!gardeFou.actif || S.REDUIT) return;
  if ((navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4)) poserPalier(2);
  var images = [], haut = 0, bas = 0, monte = -1e9, patience = 6000; // une remontée qui échoue quadruple l’attente de la suivante
  (function boucle(t) {
    if (!D.hidden) {
      images.push(t); while (images.length && t - images[0] > 2000) images.shift();
      var ips = gardeFou.simule != null ? gardeFou.simule : images.length > 10 ? (images.length - 1) / ((t - images[0]) / 1000) : 60;
      gardeFou.ips = ips;
      if (images.length > 20 || gardeFou.simule != null) {
        if (ips < 50) { haut = 0; if (!bas) bas = t; if (t - bas > 2000 && gardeFou.palier < 3) { if (t - monte < 15000) patience *= 4; poserPalier(gardeFou.palier + 1); images = []; bas = t; } } // 2 s sous 50 i/s
        else if (ips > 58) { bas = 0; if (!haut) haut = t; if (t - haut > patience && gardeFou.palier > 0) { poserPalier(gardeFou.palier - 1); haut = 0; monte = t; } }
        else haut = bas = 0;
      }
    }
    requestAnimationFrame(boucle);
  })(performance.now());
}

function init() {
  secours(); revelations(); allumage(); surveiller(); duJour(); construireMur(); categories(); S.poserTrousse($("cristal-du-jour")); construireSons(); salleEcoute(); initVeille(); cameleon(); lireDistant();
}
if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
