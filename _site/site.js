/* Améthystème : socle (données, recherche, thèmes, menus, dialogues, console, curseur, ruban) */
(function () {
"use strict";
var D = document, H = D.documentElement, R = H.getAttribute("data-racine") || "./", BUREAU = H.getAttribute("data-bureau") || "../", LECTEUR = H.hasAttribute("data-lecteur"), MOD = window.MODULES || {};
var A = window.AMBIANCES || { l: {}, ordre: [], familles: {} }, POLICES = window.POLICES || [["Calligraphie", "'Segoe Script',cursive"]], CAP = window.CAPACITES || {};
var NUIT = "#17151a", BLANC = "#f5edfb", FLAMME = "#d9a6ff"; // couleurs fixes de l'univers
var REDUIT = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

function $(id) { return D.getElementById(id); }
function lire(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
function ecrire(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* stockage bloqué */ } }
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
var CALME = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)"); // relue à chaque appel : la préférence peut changer en route
function reduit() { return !!(CALME && CALME.matches) || H.classList.contains("effets-reduits"); }
function sansAccent(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
function nettoyer(s) { return sansAccent(s).replace(/œ/g, "oe").replace(/æ/g, "ae").replace(/[^a-z0-9]+/g, " ").trim(); } // la même pour l'index et pour la saisie
console.assert(nettoyer("L’Épée,\xa0Cœur (B)") === "l epee coeur b", "site.js : nettoyer");

/* Les logiciels : donnees.js est chargé juste avant ce fichier */
var CATS = (window.CATEGORIES || []).map(function (c, k) { return { k: k, id: "cat-" + c[0], slug: c[0], titre: c[1], phrase: c[2], dossier: c[3], l: [], categorie: true }; }), LIC = window.LICENCES || [], SYS = window.SYSTEMES || [];
var TOUS = (window.LOGICIELS || []).map(function (r, i) {
  CATS[r[2]].l.push(i);
  return { i: i, id: r[0], titre: r[1], cat: r[2], usage: r[3], slogan: r[4], lic: r[5], sys: r[6], poids: r[7], c1: r[8], c2: r[9], c3: r[10], gx: r[11], gy: r[12], x: r[13], y: r[14], vois: r[15], mots: r[16], dossier: r[17] || r[1], grandeur: Math.max(0, Math.min(1, (Math.log(r[7]) / Math.LN10 - 5) / 4.9)) }; // grandeur : 116 Ko → 0 ; 6,5 Go → 1
});

var N = TOUS.length, PAR_ID = Object.create(null), CLE = null, VOCAB = null, MANQUE = "Bibliothèque introuvable\xa0: lancez python _site/generer.py";
TOUS.forEach(function (s) { PAR_ID[s.id] = s; });
function index(cb) { cb(N ? true : null); }
function logiciel(i) { return (typeof i === "number" || /^\d+$/.test(i) ? TOUS[i] : PAR_ID[i]) || null; } // 11, "11" ou "blender"
var MUSIQUES = (window.MUSIQUES || []).map(function (m) { return PAR_ID["son-" + m.id] = { id: "son-" + m.id, son: m.id, nom: m.nom, titre: m.nom, d: m.d, c1: m.g[0], c2: m.g[1], c3: m.g[2], bandes: m.f, ips: m.ips, rel: m.rel, musique: true }; });
function musique(id) { return PAR_ID["son-" + id] || null; }
function element(el) { var i = el.getAttribute("data-i"); return i !== null ? logiciel(i) : musique(el.getAttribute("data-son")); }
function cousins(i, nb) { // les six voisins mesurés sur les mots des fiches, puis les plus proches dans la géode
  var s = TOUS[i], d = TOUS.map(function (t) { var p = s.vois.indexOf(t.i); return Math.pow(t.x - s.x, 2) + Math.pow(t.y - s.y, 2) - (p < 0 ? 0 : 30 - p); });
  return TOUS.map(function (t) { return t.i; }).filter(function (j) { return j !== i; }).sort(function (a, b) { return d[a] - d[b] || a - b; }).slice(0, nb);
}
function poids(o) { function n(v, d) { return (Math.floor(v * Math.pow(10, d) + 0.5) / Math.pow(10, d)).toLocaleString("fr-FR"); } return o >= 999.95e6 ? n(o / 1e9, 1) + "\xa0Go" : o >= 999.5e3 ? n(o / 1e6, 1) + "\xa0Mo" : n(o / 1e3, 0) + "\xa0Ko"; } // même règle que poids_fr() de generer.py
console.assert([1659704, 116405, 6482409472].map(poids).join("|") === "1,7\xa0Mo|116\xa0Ko|6,5\xa0Go", "site.js : poids");

/* La trousse : les logiciels mis de côté, dans ce navigateur */
function trousse() { try { return [].concat(JSON.parse(lire("trousse")) || []).map(logiciel).filter(Boolean); } catch (e) { return []; } }
function rangerTrousse(l) { ecrire("trousse", JSON.stringify(l.map(function (s) { return s.id; }))); D.dispatchEvent(new CustomEvent("trousse")); return trousse().length === l.length; }
function basculerTrousse(i) { // un logiciel : l'ajoute ou le retire
  var s = logiciel(i), l = trousse(), k = l.indexOf(s); if (!s) return; if (k < 0) l.push(s); else l.splice(k, 1);
  toast(rangerTrousse(l) ? s.titre + (k < 0 ? " est dans la trousse" : " est sorti de la trousse") : "Ce navigateur refuse de garder la trousse", k < 0 ? "#ffce6b" : null);
}
function remplirTrousse(ids) { var l = trousse(), n = l.length; ids.forEach(function (i) { var s = logiciel(i); if (s && l.indexOf(s) < 0) l.push(s); }); n = l.length - n; if (n && !rangerTrousse(l)) return toast("Ce navigateur refuse de garder la trousse"); toast(n ? n + (n > 1 ? " logiciels ajoutés" : " logiciel ajouté") + " à la trousse" : "Tout y est déjà", "#ffce6b"); }
function poserTrousse(z) {
  var l = trousse(), b = $("trousse-badge");
  (z || D).querySelectorAll("[data-trousse]").forEach(function (x) { var dans = l.indexOf(TOUS[+x.getAttribute("data-trousse")]) >= 0; x.setAttribute("aria-pressed", String(dans)); x.textContent = x.classList.contains("ajouter") ? (dans ? "✓" : "＋") : dans ? "✓ Dans la trousse" : "＋ Mettre dans la trousse"; });
  if (H.getAttribute("data-page") === "trousse") return;
  if (!b) { b = D.createElement("a"); b.id = "trousse-badge"; b.href = R + "pages/trousse.html"; D.body.appendChild(b); }
  b.hidden = !l.length; b.textContent = "Trousse ·\xa0" + l.length; b.setAttribute("aria-label", "Ouvrir la trousse, " + l.length + (l.length > 1 ? " logiciels" : " logiciel"));
}

/* Recherche commune au mur et à la console → [i…]. Un nom exact, puis le début du nom, puis le nom, puis catégorie, usage, licence, système, fonctions. */
var VIDES = /^(un|une|des|de|du|le|la|les|mon|ma|mes|a|au|aux|en|et|ou|pour|avec|sans|d|l)$/;
function cles() {
  if (CLE) return CLE;
  CLE = TOUS.map(function (s) { return { t: nettoyer(s.titre), tout: " " + [s.titre, CATS[s.cat].titre, s.usage, LIC[s.lic][0], SYS.filter(function (x, k) { return s.sys >> k & 1; }).join(" "), s.slogan, s.mots, CATS[s.cat].phrase].map(nettoyer).join(" ") + " " }; });
  return CLE;
}
function racine(m) { return m.length > 5 ? m.replace(/(er|ez|es|e|s|x|ation|ations|ement|age)$/, "") : m; } // « retoucher », « retouche » : même début
function trouver(q, max) {
  var qn = nettoyer(q), mots = qn ? qn.split(" ") : [], utiles = mots.filter(function (m) { return !VIDES.test(m); }), rangs = [[], [], [], []], C = cles(); if (!mots.length) return []; if (!utiles.length) utiles = mots;
  function ranger(contient) { C.forEach(function (c, i) { if (utiles.every(function (m, j) { return contient(c, m, j); })) rangs[c.t === qn ? 0 : c.t.indexOf(qn) === 0 ? 1 : c.t.indexOf(qn) > 0 ? 2 : 3].push(i); }); }
  function vides() { return !rangs.some(function (r) { return r.length; }); }
  ranger(function (c, m) { return c.tout.indexOf((m.length < 4 ? " " : "") + m) >= 0; });
  if (vides()) ranger(function (c, m) { return c.tout.indexOf(" " + racine(m)) >= 0; });
  if (vides()) { // une faute de frappe par mot de 4 lettres et plus, ou une lettre oubliée à la fin d'un mot collé (« ofice » dans LibreOffice)
    VOCAB = VOCAB || Array.from(new Set(C.map(function (c) { return c.tout; }).join(" ").split(" "))).filter(function (m) { return m.length > 2; });
    var proches = utiles.map(function (m) { return m.length < 4 ? [] : VOCAB.filter(function (v) { return damerau1(m, v) || m.length > 4 && v.length > m.length + 2 && damerau1(m, v.slice(-m.length - 1)); }).map(function (v) { return " " + v + " "; }); });
    ranger(function (c, m, j) { return c.tout.indexOf(m) >= 0 || proches[j].some(function (v) { return c.tout.indexOf(v) >= 0; }); });
  }
  var out = [].concat.apply([], rangs); return max ? out.slice(0, max) : out;
}
/* Fichiers à la demande et spectres des musiques : un <script> par morceau (pas de fetch en file://) */
var SP = {}, PK = {};
function script(url, cb) { var sc = D.createElement("script"); sc.src = url; sc.onload = function () { cb(true); }; sc.onerror = function () { cb(false); }; D.head.appendChild(sc); }
function style(url, cb) { var l = D.createElement("link"); l.rel = "stylesheet"; l.href = url; l.onload = l.onerror = cb; D.head.appendChild(l); }
function b64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
function spectre(s, cb) { // cb({ d, i }) ou cb(null)
  var id = s && s.son; if (!id) return cb(null); if (SP[id]) return cb(SP[id]);
  if (PK[id]) return PK[id].push(cb); PK[id] = [cb];
  script(R + "_site/spectres/" + id + ".js", function () { var e = window.SPECTRES && window.SPECTRES[id], l = PK[id]; PK[id] = null; if (e) SP[id] = { d: b64(e.d), i: e.i }; l.forEach(function (f) { f(SP[id] || null); }); });
}
function bandesA(sp, t, out) { // trame = t × cadence, interpolation linéaire
  var n = sp.d.length / 16, f = Math.max(0, Math.min(n - 1, t * sp.i)), i0 = Math.floor(f), i1 = Math.min(n - 1, i0 + 1), u = f - i0;
  for (var j = 0; j < 16; j++) out[j] = ((1 - u) * sp.d[i0 * 16 + j] + u * sp.d[i1 * 16 + j]) / 255;
  return i0;
}
function chemin(p) { return R + p.split("/").map(encodeURIComponent).join("/"); }
function affiche(s) { return R + "_site/miniatures/l-" + s.id + ".jpg"; }
function capture(s) { return chemin("Programmes/" + CATS[s.cat].dossier + "/" + s.dossier + "/Screenshot.png"); }
function lien(l) { return R + "pages/" + (l.musique ? "ecoute.html#" + l.son : l.categorie ? "geode-" + l.slug + ".html" : "logiciel-" + l.id + ".html"); }
function duree(sec) { // même règle que duree_fr() de generer.py
  if (sec < 9.95) return String(Math.max(0.1, Math.floor(sec * 10 + 0.5) / 10)).replace(".", ",") + "\xa0s";
  var n = Math.floor(sec + 0.5), z = function (x) { return ("0" + x).slice(-2); };
  return n < 60 ? n + "\xa0s" : n < 3600 ? Math.floor(n / 60) + "\xa0min\xa0" + z(n % 60) + "\xa0s" : Math.floor(n / 3600) + "\xa0h\xa0" + z(Math.floor(n % 3600 / 60)) + "\xa0min";
}
console.assert([4.24, 4, 0.02, 59.7, 131].map(duree).join("|").replace(/\xa0/g, " ") === "4,2 s|4 s|0,1 s|1 min 00 s|2 min 11 s", "site.js : duree");
function mmss(s) { if (!isFinite(s)) return "0:00"; s = Math.round(s); var h = Math.floor(s / 3600), n = Math.floor(s % 3600 / 60); return (h ? h + ":" + ("0" + n).slice(-2) : n) + ":" + ("0" + s % 60).slice(-2); }
function fiche(l) { return l.musique ? "Musique ·\xa0" + duree(l.d) : l.categorie ? l.l.length + "\xa0logiciels" : LIC[l.lic][0] + " ·\xa0" + poids(l.poids); }
function hexRgb(h) { var m = /^rgb/.test(h) && h.match(/[\d.]+/g); if (m) return [+m[0], +m[1], +m[2]]; h = String(h).replace("#", ""); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
function dist2(a, b) { var x = hexRgb(a), y = hexRgb(b); return 2 * Math.pow(x[0] - y[0], 2) + 4 * Math.pow(x[1] - y[1], 2) + 3 * Math.pow(x[2] - y[2], 2); } // distance RGB pondérée
/* La tranche d'agate : seize anneaux, du plus grave au centre au plus aigu au bord ; chacun gonfle avec sa bande */
function rond(cv, s, niv) {
  var ctx = cv && cv.getContext("2d"); if (!ctx || !s) return;
  var r = cv.width / 2, c = [lumineux(s.c1), lumineux(s.c2), lumineux(s.c3)], k;
  ctx.clearRect(0, 0, r * 2, r * 2); ctx.fillStyle = NUIT; ctx.beginPath(); ctx.arc(r, r, r * 0.99, 0, 6.2832); ctx.fill();
  for (k = 15; k >= 0; k--) {
    var v = niv ? niv[k] : s.bandes[k] || 0, ray = r * (0.1 + (k + 0.5) / 16 * 0.85);
    ctx.globalAlpha = 0.35 + 0.65 * v; ctx.strokeStyle = c[Math.floor(k / 2) % 3]; ctx.lineWidth = r * 0.053 * (0.22 + 0.78 * v); ctx.beginPath(); for (var g = 0; g <= 48; g++) { var an = g / 48 * 6.2832, ry = ray * (1 + 0.035 * Math.sin(an * 3 + s.d) + 0.02 * Math.sin(an * 5 + k * 0.4)); ctx[g ? "lineTo" : "moveTo"](r + Math.cos(an) * ry, r + Math.sin(an) * ry); } ctx.closePath(); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.fillStyle = BLANC; ctx.beginPath(); ctx.arc(r, r, r * (0.05 + 0.04 * (niv ? niv[0] : 0.4)), 0, 6.2832); ctx.fill();
}
/* Messages et copie */
function zoneToasts() { // dans la fenêtre ouverte, sinon cachée sous son voile et muette ; une fenêtre qui s'ouvre reprend les messages en cours
  var z = $("toasts"), d = D.querySelectorAll("dialog[open]"), hote = (D.activeElement && D.activeElement.closest("dialog[open]")) || (d.length ? d[d.length - 1] : D.body);
  if (!z) { z = D.createElement("div"); z.id = "toasts"; z.setAttribute("aria-live", "polite"); }
  if (z.parentNode !== hote) hote.appendChild(z);
  if (HTMLElement.prototype.hasOwnProperty("popover")) { z.popover = "manual"; if (z.matches(":popover-open")) z.hidePopover(); z.showPopover(); var c = $("calque-curseur"); if (c && c.matches(":popover-open")) { c.hidePopover(); c.showPopover(); } } // le curseur reste au-dessus du message
  return z;
}
function toast(txt, couleur) {
  txt = String(txt).replace(/ ([:;!?»])/g, "\xa0$1").replace(/« /g, "«\xa0");
  var t = D.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
  t.innerHTML = "<i aria-hidden=\"true\"" + (couleur ? " style=\"--c:" + esc(couleur) + "\"" : "") + "></i>" + esc(txt);
  zoneToasts().appendChild(t); setTimeout(function () { t.remove(); }, 2700);
}
function copier(texte, quoi) {
  function fin(ok) { window.DERNIERE_COPIE = ok ? texte : null; toast(ok ? "Copié : " + (quoi || texte).slice(0, 60) : "Copie impossible : sélectionnez le texte à la main"); }
  function secours() {
    var ta = D.createElement("textarea"); ta.value = texte; ta.setAttribute("readonly", ""); ta.style.cssText = "position:fixed;left:-9999px;top:0";
    D.body.appendChild(ta); ta.select(); var ok = false; try { ok = D.execCommand("copy"); } catch (e) { ok = false; } ta.remove(); fin(ok);
  }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(function () { fin(true); }, secours); else secours();
}
function message(txt) {
  var m = $("message-popup");
  if (!m) { m = D.createElement("div"); m.id = "message-popup"; m.setAttribute("role", "alert"); D.body.appendChild(m); }
  m.textContent = txt; m.hidden = false; clearTimeout(message.t); message.t = setTimeout(function () { m.hidden = true; }, 7000);
}

/* Thèmes (palettes et graines × jour / nuit / auto) */
function ambianceActive() { return [H.getAttribute("data-ambiance") || A.defaut, H.getAttribute("data-mode-choisi") || "auto"]; }
function changerAmbiance(slug, mode, x, y, memoriser) {
  if (memoriser !== false) { if (slug) ecrire("ambiance", slug); ecrire("mode", mode); }
  slug = slug || ambianceActive()[0]; // clarté seule : thème choisi gardé
  var faire = function () { window.appliquerAmbiance(slug, mode); majRoue(); D.dispatchEvent(new CustomEvent("ambiance")); };
  if (reduit() || !D.startViewTransition) { faire(); return; }
  H.style.setProperty("--vtx", (x == null ? innerWidth / 2 : x) + "px"); H.style.setProperty("--vty", (y == null ? innerHeight / 2 : y) + "px");
  // pendant le fondu, les clics visent la racine : un dialogue « closedby=any » se fermerait → fermeture par clic extérieur suspendue
  var ouverts = [].slice.call(D.querySelectorAll("dialog[open][closedby=\"any\"]"));
  ouverts.forEach(function (d) { d.setAttribute("closedby", "closerequest"); });
  var rendre = function () { ouverts.forEach(function (d) { d.setAttribute("closedby", "any"); }); };
  try { D.startViewTransition(faire).finished.then(rendre, rendre); } catch (e) { rendre(); faire(); }
}
function themeProche(c) {
  var best = A.defaut, bd = 1e9;
  A.ordre.forEach(function (k) { var d = dist2(c, A.l[k].g[0]); if (d < bd) { bd = d; best = k; } });
  return best;
}

/* Police (9 choix, le libellé du dock donne le nom) */
function indicePolice() { var n = lire("police"); for (var i = 0; i < POLICES.length; i++) if (POLICES[i][0] === n) return i; return 0; }
var policeActive = 0; // gardée ici aussi : le stockage peut être refusé
function appliquerPolice(i) {
  policeActive = i; var p = POLICES[i] || POLICES[0], b = $("btn-police");
  H.style.setProperty("--police", p[1]);
  if (b) { var l = b.querySelector(".dock-lib"); if (l) l.textContent = p[0]; b.setAttribute("aria-label", "Police\xa0: " + p[0] + " (changer)"); }
}

/* Menus : menu.js injecte nav.menu ; hors-ligne, menu local */
function entreeMesSites(menu) {
  var ul = menu.querySelector("ul");
  if (!ul) { ul = D.createElement("ul"); menu.appendChild(ul); }
  var li = ul.querySelector("li.li-mes-sites");
  if (!li) { li = D.createElement("li"); li.className = "li-mes-sites"; li.innerHTML = "<a href=\"#galaxie\" id=\"btn-mes-sites\" role=\"button\" aria-haspopup=\"dialog\">✦ Mes sites</a>"; }
  if (ul.lastElementChild !== li) ul.appendChild(li);
}
function reparerMenus() {
  var b = D.body; if (!b) return;
  var menus = [].slice.call(D.querySelectorAll("nav.menu"));
  if (LECTEUR) { menus.forEach(function (m) { m.remove(); }); return; }
  var soc = D.querySelector("nav.social-menu"), anc = D.querySelector("header.ancre-menu");
  if (!anc) { anc = D.createElement("header"); anc.className = "ancre-menu"; }
  var menu = menus.filter(function (m) { return !m.classList.contains("menu-local"); })[0] || menus[0] || null;
  menus.forEach(function (m) { if (m !== menu) m.remove(); });
  if (!menu) { menu = D.createElement("nav"); menu.className = "menu menu-local"; menu.setAttribute("aria-label", "Menu"); }
  if (menu.parentNode !== anc) anc.appendChild(menu);
  var saut = D.querySelector("a.saut"), dk = D.querySelector(".dock");
  if (dk && saut && saut.nextElementSibling !== dk) saut.insertAdjacentElement("afterend", dk); // barre de commandes : juste après le lien d'évitement (fixée en haut)
  var tete = dk || saut, avant = tete ? tete.nextSibling : b.firstChild;
  if (soc && soc.previousElementSibling !== tete) b.insertBefore(soc, avant);
  if (soc) { if (soc.nextElementSibling !== anc) soc.insertAdjacentElement("afterend", anc); }
  else if (anc.parentNode !== b) b.insertBefore(anc, avant);
  [soc, menu, anc].forEach(function (e) { if (e) e.removeAttribute("style"); });
  entreeMesSites(menu);
  appliquerPolice(indicePolice());
}

/* Lecteur en fenêtre (la musique continue d'une page à l'autre) */
function fenetre(page, nom, dimensions) {
  var w = null;
  try { w = window.open("", nom, dimensions); } catch (e) { w = null; }
  if (!w) { message("Autorisez les fenêtres pop-up pour ce site afin d’ouvrir le lecteur."); return; }
  var aCharger;
  try { var h = w.location.href; aCharger = h === "about:blank" || h.indexOf(page) < 0; } catch (e) { aCharger = false; } // déjà ouvert (autre origine en file://) : ne pas recharger
  if (aCharger) w.location.href = new URL(R + "_site/" + page, location.href).href;
  try { w.focus(); } catch (e) { /* rien */ }
}
function etatMusique() {
  var v = null; try { v = JSON.parse(lire("piste") || "null"); } catch (e) { v = null; }
  clearTimeout(etatMusique.t);
  if (lire("lecture") === "1") { // un lecteur vivant publie toutes les 5 s
    var reste = v ? 15000 - Math.abs(Date.now() - v.at) : 0;
    if (reste > 0) etatMusique.t = setTimeout(etatMusique, reste + 100);
    else { ecrire("lecture", "0"); if (lire("lecture") === "0") dispatchEvent(new StorageEvent("storage", { key: "lecture" })); }
  }
  H.classList.toggle("musique-en-cours", lire("lecture") === "1");
}

/* Dock : loupe vers le bas (transform seulement) */
function dock() {
  var d = D.querySelector(".dock"); if (!d) return;
  var btns = d.querySelectorAll(".dock-btn"), raf = 0, mx = null;
  function maj() {
    raf = 0;
    for (var i = 0; i < btns.length; i++) {
      var r = btns[i].getBoundingClientRect();
      var m = mx == null || reduit() ? 0 : Math.max(0, 1 - Math.abs(mx - (r.left + r.width / 2)) / 150);
      btns[i].style.setProperty("--m", m.toFixed(3));
    }
  }
  d.addEventListener("mousemove", function (e) { mx = e.clientX; if (!raf) raf = requestAnimationFrame(maj); });
  d.addEventListener("mouseleave", function () { mx = null; if (!raf) raf = requestAnimationFrame(maj); });
}

/* Passage : la roche se referme en deux moitiés ; la page suivante se découvre quand elles s'écartent */
var voile = null;
function couleurDe(el) {
  var s = el && el.closest && el.closest("[data-i], [data-son]"), l = s && element(s);
  return l ? l.c1 : (el && getComputedStyle(el).getPropertyValue("--c1").trim()) || getComputedStyle(H).getPropertyValue("--accent1").trim();
}
function naviguer(url, couleur) {
  var u = new URL(url, location.href), ici = u.hash && u.href.split("#")[0] === location.href.split("#")[0]; // simple ancre : pas de rechargement, donc pas de voile
  if (!voile || ici || reduit() || !MOD.inondation) { location.href = url; return; }
  voile.style.setProperty("--voile-c", lumineux(couleur)); voile.className = ""; void voile.offsetWidth; voile.className = "couvre";
  try { sessionStorage.setItem("inondation", couleur); } catch (e) { /* rien */ }
  setTimeout(function () { location.href = url; }, 470);
}
function passage() {
  voile = D.createElement("div"); voile.id = "inondation"; voile.setAttribute("aria-hidden", "true"); voile.innerHTML = "<i></i>"; D.body.appendChild(voile);
  var s = null;
  try { s = sessionStorage.getItem("inondation"); sessionStorage.removeItem("inondation"); } catch (e) { s = null; }
  if (s && !reduit()) {
    voile.style.setProperty("--voile-c", lumineux(s)); voile.className = "plein";
    requestAnimationFrame(function () { requestAnimationFrame(function () { voile.className = "decouvre"; }); });
    voile.addEventListener("animationend", function () { if (voile.className === "decouvre") voile.className = ""; });
  }
  addEventListener("pageshow", function (e) { if (e.persisted) voile.className = ""; });
  D.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a || a.hasAttribute("data-hasard") || (a.target && a.target !== "_self") || a.hasAttribute("download")) return;
    var href = a.getAttribute("href");
    if (!href || href.charAt(0) === "#" || /^(javascript|mailto|tel):/i.test(href)) return;
    var u = new URL(a.href, location.href);
    if (u.protocol !== location.protocol || u.host !== location.host || !/\.html?$/i.test(u.pathname)) return;
    if (u.pathname === location.pathname && u.hash) return;
    if (reduit() || !MOD.inondation) return;
    e.preventDefault(); naviguer(a.href, couleurDe(a));
  });
}
function voir(l) { if (typeof l === "number") l = logiciel(l); if (l) naviguer(new URL(lien(l), location.href).href, l.c1); else toast(MANQUE); }
function hasard() { // jamais la page où l'on est
  var ici = H.getAttribute("data-logiciel"), k; if (!N) return toast(MANQUE);
  do k = Math.floor(Math.random() * N); while (TOUS[k].id === ici && N > 1);
  voir(TOUS[k]);
}
/* Dialogues natifs (<dialog> modal : couche supérieure, Échap, focus rendu) */
var FERMER = "<button type=\"button\" class=\"dlg-fermer\" aria-label=\"Fermer\">×</button>";
function dialogue(id, titreId, html, classe) {
  var d = D.createElement("dialog"); d.id = id; d.setAttribute("aria-labelledby", titreId);
  if ("closedBy" in d) d.setAttribute("closedby", "any");
  d.innerHTML = html; if (classe) d.className = classe; D.body.appendChild(d);
  d.addEventListener("click", function (e) {
    if (e.target.closest(".dlg-fermer")) { d.close(); return; }
    if (e.target === d && !("closedBy" in d)) { var r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); }
  });
  d.addEventListener("keydown", function (e) { if (e.key === "Tab") piege(e, d); });
  d.addEventListener("close", function () {
    remonterCurseur(); var o = d._origine; d._origine = null;
    if (d._bouton) d._bouton.setAttribute("aria-expanded", "false");
    var rendre = d._rendre = function () { if (o && o.isConnected && o.focus) o.focus({ preventScroll: true }); }; rendre();
    if (D.fullscreenElement) D.addEventListener("fullscreenchange", rendre, { once: true }); // en plein écran le reste de la page est inerte : focus rendu à la sortie
    d.dispatchEvent(new CustomEvent("ferme"));
  });
  return d;
}
function ouvrirDlg(d, depuis, bouton) {
  d._origine = depuis && depuis.focus ? depuis : D.activeElement; d._bouton = bouton || null;
  if (bouton) bouton.setAttribute("aria-expanded", "true");
  if (!d.open) d.showModal();
  if ($("toasts") && $("toasts").firstChild) zoneToasts();
  remonterCurseur();
}
function piege(e, boite) {
  var f = [].slice.call(boite.querySelectorAll("button, a[href], input, select, [tabindex='0']")).filter(function (x) { return x.offsetParent !== null && !x.disabled; });
  if (!f.length) return;
  if (e.shiftKey && D.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && D.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
}

/* Roue des thèmes */
var roue = null;
function majRoue() {
  if (!roue) return;
  var a = ambianceActive(), cam = lire("cameleon") === "1";
  roue.querySelectorAll(".orbe").forEach(function (o) { o.setAttribute("aria-pressed", String(o.getAttribute("data-amb") === a[0])); });
  roue.querySelectorAll(".segment button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-mode") === a[1])); });
  $("roue-cameleon").setAttribute("aria-checked", String(cam));
  apercuRoue(a[0]);
}
function apercuRoue(slug) {
  var a = A.l[slug]; if (!a || !roue) return;
  var c = roue.querySelector(".roue-coeur"); c.style.setProperty("--o1", a.g[0]); c.style.setProperty("--o2", a.g[1]);
  roue.querySelector(".roue-nom").textContent = a.n;
}
function construireRoue() {
  var n = A.ordre.length, nbD = A.ordre.filter(function (k) { return A.l[k].p; }).length, nbI = n - nbD, h = "";
  A.ordre.forEach(function (slug, k) {
    var a = A.l[slug], dehors = !!a.p, j = dehors ? k : k - nbD, nb = dehors ? nbD : nbI, ang = j / nb * 360 - 90;
    h += "<button type=\"button\" class=\"orbe " + (dehors ? "dehors" : "dedans") + "\" data-amb=\"" + slug + "\" style=\"--a:" + ang.toFixed(2) + "deg;--o1:" + a.g[0] + ";--o2:" + a.g[1] +
      "\" aria-label=\"" + esc(a.n + (a.p ? ", " + a.p.toLowerCase() : ", tiré d’une capture")) + "\" aria-pressed=\"false\"></button>";
  });
  roue = dialogue("roue", "roue-titre", "<div class=\"roue-boite\">" + FERMER +
    "<h2 id=\"roue-titre\" class=\"dlg-titre\">Thèmes <small>" + nbD + " thèmes du catalogue au bord, " + nbI + " tirés des captures au centre ·\xa0jour ou nuit</small></h2>" +
    "<div class=\"roue-cercle\"><div class=\"roue-coeur\" aria-hidden=\"true\"></div><div class=\"roue-anneau\">" + h + "</div></div>" +
    "<div class=\"roue-commandes\"><p class=\"roue-nom\" aria-live=\"polite\"></p>" +
    "<div class=\"segment\" role=\"group\" aria-label=\"Clarté\">" + [["jour", "☀ Jour"], ["nuit", "☾ Nuit"], ["auto", "◑ Auto"]].map(function (m) { return "<button type=\"button\" data-mode=\"" + m[0] + "\" aria-pressed=\"false\">" + m[1] + "</button>"; }).join("") + "</div>" +
    "<button type=\"button\" class=\"interrupteur\" role=\"switch\" id=\"roue-cameleon\" aria-checked=\"false\"><i aria-hidden=\"true\"></i>Caméléon\xa0: chaque fiche impose le thème le plus proche de sa capture</button>" +
    "<button type=\"button\" class=\"bouton\" id=\"roue-hasard\">⚄ Au hasard</button></div></div>");
  roue.addEventListener("click", function (e) {
    var o = e.target.closest(".orbe"), m = e.target.closest(".segment button");
    if (o) { var r = o.getBoundingClientRect(), s = o.getAttribute("data-amb"); changerAmbiance(s, ambianceActive()[1], r.left + r.width / 2, r.top + r.height / 2); toast("Thème «\xa0" + A.l[s].n + "\xa0»", A.l[s].g[0]); return; }
    if (m) { var rm = m.getBoundingClientRect(); changerAmbiance(null, m.getAttribute("data-mode"), rm.left + rm.width / 2, rm.top + rm.height / 2); return; }
    if (e.target.closest("#roue-cameleon")) { basculerCameleon(); return; }
    if (e.target.closest("#roue-hasard")) { var h2 = A.ordre[Math.floor(Math.random() * A.ordre.length)]; changerAmbiance(h2, ambianceActive()[1]); roue.querySelector(".orbe[data-amb=\"" + h2 + "\"]").focus(); }
  });
  var survol = function (e) { var o = e.target.closest && e.target.closest(".orbe"); if (o) apercuRoue(o.getAttribute("data-amb")); };
  roue.addEventListener("mouseover", survol); roue.addEventListener("focusin", survol);
  roue.querySelector(".roue-cercle").addEventListener("mouseleave", function () { apercuRoue(ambianceActive()[0]); });
  roue.addEventListener("keydown", function (e) {
    var os = [].slice.call(roue.querySelectorAll(".orbe")), i = os.indexOf(D.activeElement);
    if (i >= 0 && /^(Arrow(Right|Down|Left|Up)|Home|End)$/.test(e.key)) {
      e.preventDefault();
      os[e.key === "Home" ? 0 : e.key === "End" ? os.length - 1 : (i + (/Right|Down/.test(e.key) ? 1 : -1) + os.length) % os.length].focus();
    }
  });
}
function basculerCameleon() { ecrire("cameleon", lire("cameleon") === "1" ? "0" : "1"); var v = window.ambianceVoulue(); changerAmbiance(v[0], v[1], null, null, false); toast("Caméléon " + (lire("cameleon") === "1" ? "actif" : "coupé")); }
function ouvrirRoue() {
  if (!roue) construireRoue();
  majRoue(); ouvrirDlg(roue, $("btn-ambiances"), $("btn-ambiances"));
  (roue.querySelector(".orbe[aria-pressed=\"true\"]") || roue.querySelector(".orbe")).focus({ preventScroll: true });
}
function fermerRoue() { if (roue && roue.open) roue.close(); }

/* Galaxie des sites (« ✦ Mes sites ») */
var gx = null;
function surBureau(p) { return /^[a-z][a-z0-9+.-]*:/i.test(p) ? p : BUREAU + String(p).split("/").map(encodeURIComponent).join("/"); }
console.assert(surBureau("file:///I:/a%20b") === "file:///I:/a%20b" && surBureau("x y/z") === BUREAU + "x%20y/z", "site.js : surBureau");
function relatif(date) {
  var j = Math.round((new Date(date + "T00:00:00") - new Date(new Date().toDateString())) / 864e5);
  try { return new Intl.RelativeTimeFormat("fr", { numeric: "auto" }).format(j, "day"); } catch (e) { return date; }
}
function carteSite(s, ici, k) {
  var nouveau = s.date && (Date.now() - new Date(s.date + "T00:00:00").getTime()) < 7 * 864e5;
  var img = s.apercu ? "<img src=\"" + esc(surBureau(s.apercu)) + "\" alt=\"\" loading=\"lazy\" decoding=\"async\">" : "<span class=\"gx-vide\" aria-hidden=\"true\">✦</span>";
  return "<li style=\"--k:" + Math.min(k, 30) + "\"><a class=\"gx-carte" + (ici ? " ici" : "") + "\" href=\"" + esc(surBureau(s.chemin) + "/index.html") + "\"" + (ici ? " aria-current=\"page\"" : "") + ">" +
    "<span class=\"gx-apercu\">" + img + "</span><span class=\"gx-titre\">" + esc(s.titre) + "</span>" +
    "<span class=\"gx-meta\">" + (s.medias != null ? esc((+s.medias).toLocaleString("fr-FR")) + (s.medias > 1 ? " médias" : " média") + " ·\xa0" : "") + esc(s.date ? relatif(s.date) : "") + "</span>" +
    (nouveau ? "<span class=\"gx-badge\">Nouveau</span>" : "") + (ici ? "<span class=\"gx-ici\">Vous êtes ici</span>" : "") + "</a></li>";
}
function remplirGalaxie() {
  var reg = window.SITES_PASCAL, zone = gx.querySelector(".gx-liste"), info = gx.querySelector(".gx-info");
  if (!reg || !reg.sites) { zone.innerHTML = ""; info.textContent = "Les autres sites ne s’affichent que sur l’ordinateur où ils sont rangés."; return; }
  var q = sansAccent(gx.querySelector("#gx-recherche").value), tri = gx.querySelector("#gx-tri").value, ici = new URL(R, location.href).href;
  var l = reg.sites.filter(function (s) { return sansAccent(s.titre + " " + s.chemin).indexOf(q) >= 0; });
  l.sort(tri === "nom" ? function (a, b) { return a.titre.localeCompare(b.titre, "fr"); } : function (a, b) { return (b.date || "").localeCompare(a.date || ""); });
  if (!zone._e) { zone._e = true; zone.addEventListener("error", function (e) { if (e.target.tagName === "IMG") e.target.outerHTML = "<span class=\"gx-vide\" aria-hidden=\"true\">✦</span>"; }, true); } // site déplacé : pas d’image cassée
  zone.innerHTML = l.map(function (s, k) { return carteSite(s, new URL(surBureau(s.chemin) + "/", location.href).href === ici, k); }).join("");
  info.textContent = l.length + " site" + (l.length > 1 ? "s" : "") + " sur " + reg.sites.length + (reg.maj ? " ·\xa0registre du " + reg.maj.replace(/(\d+)-(\d+)-(\d+)T(\d+:\d+).*/, "$3/$2/$1 à $4") : "");
}
function ouvrirGalaxie(depuis) {
  if (!gx) {
    gx = dialogue("galaxie", "gx-titre", "<div class=\"gx-boite\">" + FERMER + "<h2 id=\"gx-titre\" class=\"dlg-titre\">✦ Mes sites</h2>" +
      "<div class=\"gx-outils\"><label>Rechercher <input id=\"gx-recherche\" type=\"search\" autocomplete=\"off\"></label>" +
      "<label>Trier <select id=\"gx-tri\"><option value=\"date\">par date</option><option value=\"nom\">par nom</option></select></label></div>" +
      "<p class=\"gx-info\" aria-live=\"polite\"></p><ul class=\"gx-liste\"></ul></div>");
    gx.querySelector("#gx-recherche").addEventListener("input", remplirGalaxie);
    gx.querySelector("#gx-tri").addEventListener("change", remplirGalaxie);
    gx.addEventListener("keydown", function (e) {
      var cartes = [].slice.call(gx.querySelectorAll(".gx-carte")), i = cartes.indexOf(D.activeElement);
      if (i >= 0 && /^Arrow(Right|Down|Left|Up)$/.test(e.key)) { e.preventDefault(); cartes[(i + (/Right|Down/.test(e.key) ? 1 : -1) + cartes.length) % cartes.length].focus(); }
    });
    gx.addEventListener("mousemove", function (e) { // parallaxe
      if (reduit()) return;
      var dx = (e.clientX / innerWidth - 0.5) * 14, dy = (e.clientY / innerHeight - 0.5) * 14;
      gx.style.setProperty("--gx", dx.toFixed(1) + "px"); gx.style.setProperty("--gy", dy.toFixed(1) + "px");
    });
  }
  remplirGalaxie(); ouvrirDlg(gx, depuis || $("btn-mes-sites"));
  gx.querySelector("#gx-recherche").focus();
}
/* Console de bord (Ctrl+K, « / », ⌘) : logiciels, catégories, musiques et commandes en français */
var cs = null, csSel = 0, csRes = [], CMDS = null;
function aller(page) { naviguer(new URL(R + page, location.href).href, couleurDe()); }
function effet(nom, f) { return function () { var m = window.EFFETS && EFFETS[nom]; if (m) f(m); }; }
function commandes() { // faire : une fonction, ou la page où aller
  function clarte(m) { return function () { changerAmbiance(null, m); }; }
  var c = [
    ["☾", "nuit", "Passer en nuit", clarte("nuit")],
    ["☀", "jour", "Passer en jour", clarte("jour")],
    ["◑", "auto", "Suivre le système (jour ou nuit)", clarte("auto")],
    ["◐", "thèmes", "Ouvrir la roue des thèmes", ouvrirRoue],
    ["⚄", "hasard", "Un logiciel au hasard", hasard],
    ["✺", "spectacle", "Spectacle\xa0: les logiciels en plein écran", function () { effet("spectacle", function (s) { s.ouvrir(); })(); }],
    ["♫", "musique", "Ouvrir le lecteur en fenêtre", ouvrirLecteur],
    ["⌂", "accueil", "Aller à l’accueil", "index.html"],
    ["❖", "catégories", "Les " + CATS.length + " catégories", "index.html#categories"],
    ["⌕", "mur", "Tous les logiciels, avec recherche et tris", "index.html#mur"],
    ["◇", "essai", "L’essai de pureté\xa0: vérifier un installateur", "pages/essai.html"],
    ["✚", "trousse", "La trousse\xa0: les logiciels mis de côté", "pages/trousse.html"],
    ["◉", "écoute", "La salle d’écoute", "pages/ecoute.html"],
    ["◌", "pause", "Écran de pause, un style au hasard", effet("veille", function (v) { v.lancer(); })],
    ["♪", "son", "Sons d’interface\xa0: activer ou couper", effet("sons", function (s) { s.basculer(); })],
    ["◈", "caméléon", "Caméléon\xa0: chaque fiche impose son thème (activer ou couper)", basculerCameleon],
    ["✦", "mes sites", "Voir tous mes sites", ouvrirGalaxie]
  ].map(function (t) { return { ico: t[0], cle: t[1], lib: t[2], faire: t[3], cmd: true }; });
  commandes.nb = c.length;
  [["geode", "géode", "la grande géode"], ["stele", "stèle", "l’heure gravée dans la pierre"], ["cristaux", "cristaux", "un cristal pousse par logiciel"], ["noms", "noms", "les noms en grandes lettres"], ["musee", "musée", "un logiciel exposé par minute"]].forEach(function (p) { c.push({ ico: "◌", cle: "pause " + p[1], lib: "Écran de pause\xa0: " + p[2], cmd: true, faire: effet("veille", function (v) { v.lancer(p[0]); }) }); });
  [["non", "Ne plus afficher l’écran de pause tout seul"], ["oui", "Afficher l’écran de pause tout seul"]].forEach(function (p) { c.push({ ico: "◌", cle: "pause " + p[0], lib: p[1], cmd: true, faire: effet("veille", function (v) { v.regler(p[0] === "oui"); }) }); });
  A.ordre.forEach(function (k) { var n = A.l[k].n; c.push({ ico: "●", cle: "thème " + n.toLowerCase().replace("palette ", ""), lib: "Thème «\xa0" + n + "\xa0»", cmd: true, faire: function () { changerAmbiance(k, ambianceActive()[1]); toast("Thème «\xa0" + n + "\xa0»", A.l[k].g[0]); } }); });
  POLICES.forEach(function (p, i) { c.push({ ico: "Aa", cle: "police " + p[0].toLowerCase(), lib: "Police " + p[0], cmd: true, faire: function () { ecrire("police", p[0]); appliquerPolice(i); toast("Police : " + p[0]); } }); });
  c.forEach(function (x) { var p = x.faire; if (typeof p === "string") x.faire = function () { aller(p); }; });
  return c;
}
function damerau1(a, b) { // distance de Damerau-Levenshtein ≤ 1 ?
  if (a === b) return true;
  var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
  var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
  if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
console.assert(damerau1("tronconneuse", "troncoonneuse") && damerau1("orgae", "orage") && !damerau1("pluie", "plage"), "site.js : damerau1");
function score(q, t) { // → [score, positions] ; sous-chaîne > sous-séquence ; null si aucun
  var i = t.indexOf(q);
  if (i >= 0) { var p = []; for (var k = 0; k < q.length; k++) p.push(i + k); return [1000 - i * 2 + (i === 0 || t[i - 1] === " " ? 200 : 0) - t.length * 0.5, p]; }
  var pos = [], j = 0, s = 0, suite = 0;
  for (var c = 0; c < t.length && j < q.length; c++) if (t[c] === q[j]) { pos.push(c); suite = pos.length > 1 && pos[pos.length - 2] === c - 1 ? suite + 1 : 0; s += 10 + suite * 8 + (c === 0 || t[c - 1] === " " ? 12 : 0); j++; }
  s -= t.length * 0.5; return j === q.length ? [s < 900 ? s : 1000 - 90000 / s, pos] : null; // lâche : sous 1000
}
console.assert(score("pluie", "pluie et orage")[0] > score("plie", "pluie et orage")[0], "site.js : score");
function historique() { try { return [].concat(JSON.parse(lire("console")) || []); } catch (e) { return []; } }
function chercher(q) {
  var res = [], qn = nettoyer(q), hist = historique();
  if (!CMDS) CMDS = commandes();
  if (!qn && !q.trim()) {
    hist.forEach(function (h) { var o = CMDS.filter(function (x) { return x.cle === h; })[0] || PAR_ID[h] || CATS.filter(function (x) { return x.id === h; })[0]; if (o) res.push({ o: o, pos: [] }); });
    return res.concat(CMDS.slice(0, commandes.nb).filter(function (c) { return hist.indexOf(c.cle) < 0; }).map(function (c) { return { o: c, pos: [] }; }));
  }
  if (qn) CMDS.forEach(function (c) { var t = nettoyer(c.cle), s = score(qn, t); if (s && (s[0] > 900 || qn.length < 4)) res.push({ o: c, pos: [], s: s[0] + (t === qn || t === qn + "s" ? 2000 : 400) }); });
  if (qn) CATS.forEach(function (c) { var t = nettoyer(c.titre), s = score(qn, t); if (s && s[0] > 900) res.push({ o: c, pos: [], s: s[0] + (t === qn ? 2200 : 700) }); });
  if (qn) MUSIQUES.forEach(function (m) { var t = nettoyer(m.nom), s = score(qn, t); if (s && s[0] > 900) res.push({ o: m, pos: [], s: s[0] + (t === qn ? 1450 : 200) }); });
  trouver(q, 40).forEach(function (k, r) {
    var s = TOUS[k], nom = sansAccent(s.titre), pos = [];
    qn.split(" ").forEach(function (m) { var p = nom.indexOf(m); for (var j = 0; p >= 0 && j < m.length; j++) pos.push(p + j); });
    res.push({ o: s, pos: pos, s: (cles()[k].t === qn ? 3500 : 1300) - r });
  });
  return res.sort(function (a, b) { return b.s - a.s; }).slice(0, 40);
}
function afficherConsole() {
  var ul = $("cs-liste");
  csRes = chercher($("cs-saisie").value); csSel = 0;
  ul.innerHTML = csRes.map(function (r, k) {
    var o = r.o, ico = o.cmd ? "<i>" + esc(o.ico) + "</i>" : o.musique ? "<i>♫</i>" : o.categorie ? "<i>❖</i>" : "<i class=\"cs-image\"><img src=\"" + esc(affiche(o)) + "\" alt=\"\"></i>";
    var meta = o.cmd ? (o.cle.indexOf(" ") < 0 ? o.cle : "") : o.musique || o.categorie ? fiche(o) : o.usage + " ·\xa0" + fiche(o);
    return "<li id=\"cs-o" + k + "\" role=\"option\" aria-selected=\"" + (k === 0) + "\" data-k=\"" + k + "\">" + ico + "<span class=\"cs-nom\">" + esc(o.cmd ? o.lib : o.titre) + "</span><small>" + esc(meta) + "</small></li>";
  }).join("") || "<li role=\"option\" aria-disabled=\"true\" aria-selected=\"false\"><i>∅</i><span>" + (N ? "Rien ne répond. Essayez «\xa0montage\xa0», «\xa0mot de passe\xa0», «\xa0Linux\xa0», «\xa0nuit\xa0»…" : MANQUE) + "</span><small></small></li>";
  $("cs-saisie").setAttribute("aria-activedescendant", csRes.length ? "cs-o0" : "");
  $("cs-compte").textContent = csRes.length + (csRes.length === 40 ? " premiers" : "") + " résultat" + (csRes.length > 1 ? "s" : "");
  surligner();
}
function surligner() { // lettres trouvées : CSS Custom Highlight API, repli <mark>
  var lis = $("cs-liste").querySelectorAll("li[data-k]"), ranges = [];
  lis.forEach(function (li) {
    var r = csRes[+li.getAttribute("data-k")]; if (!r || !r.pos.length) return;
    var span = li.querySelector(".cs-nom"), txt = span.firstChild; if (!txt) return;
    if (window.Highlight && CSS.highlights) r.pos.forEach(function (p) { if (p < txt.length) { var g = new Range(); g.setStart(txt, p); g.setEnd(txt, p + 1); ranges.push(g); } });
    else { var t = txt.textContent; span.innerHTML = t.split("").map(function (ch, i) { return r.pos.indexOf(i) >= 0 ? "<mark>" + esc(ch) + "</mark>" : esc(ch); }).join(""); }
  });
  if (window.Highlight && CSS.highlights) { var h = new Highlight(); ranges.forEach(function (g) { h.add(g); }); CSS.highlights.set("trouve", h); }
}
function choisirConsole(k) {
  var r = csRes[k]; if (!r) return;
  var hist = historique();
  var cle = r.o.cmd ? r.o.cle : r.o.id; hist = [cle].concat(hist.filter(function (h) { return h !== cle; })).slice(0, 8); ecrire("console", JSON.stringify(hist));
  cs._origine = null; cs.close();
  if (r.o.cmd) r.o.faire();
  else voir(r.o);
}
function selection(k) {
  var lis = $("cs-liste").querySelectorAll("li[data-k]"); if (!lis.length) return;
  csSel = (k + lis.length) % lis.length;
  lis.forEach(function (li, i) { li.setAttribute("aria-selected", i === csSel ? "true" : "false"); });
  lis[csSel].scrollIntoView({ block: "nearest" }); $("cs-saisie").setAttribute("aria-activedescendant", lis[csSel].id);
}
function ouvrirConsole(depuis) {
  if (!cs) {
    cs = dialogue("console", "cs-titre", "<div class=\"cs-boite\"><h2 id=\"cs-titre\" class=\"visuellement-cache\">Console de bord</h2>" +
      "<div class=\"cs-champ\"><span aria-hidden=\"true\">⌘</span><input id=\"cs-saisie\" type=\"text\" role=\"combobox\" aria-expanded=\"true\" aria-controls=\"cs-liste\" aria-autocomplete=\"list\" autocomplete=\"off\" spellcheck=\"false\" placeholder=\"Un nom, un besoin, une catégorie, une commande\" aria-label=\"Commande ou recherche\"></div>" +
      "<ul id=\"cs-liste\" role=\"listbox\" aria-label=\"Résultats\"></ul><p class=\"cs-aide\"><span id=\"cs-compte\" aria-live=\"polite\"></span> ·\xa0↑ ↓ pour choisir ·\xa0Entrée pour lancer ·\xa0Échap pour fermer</p></div>");
    var inp = $("cs-saisie");
    inp.addEventListener("input", afficherConsole);
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); selection(csSel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selection(csSel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); choisirConsole(csSel); }
    });
    $("cs-liste").addEventListener("click", function (e) { var li = e.target.closest("li[data-k]"); if (li) choisirConsole(+li.getAttribute("data-k")); });
  }
  $("cs-saisie").value = ""; afficherConsole();
  ouvrirDlg(cs, depuis || D.activeElement, $("btn-console")); $("cs-saisie").focus();
}

/* Clics délégués (survivent au innerHTML de menu.js) */
function ouvrirLecteur() { fenetre("musique.html", "lecteurPascal", "width=420,height=640"); }
function surClic(e) {
  var c = e.target.closest ? e.target.closest("button, a") : null;
  if (!c) return;
  if (c.hasAttribute("data-spectacle") && window.EFFETS && EFFETS.spectacle) return EFFETS.spectacle.ouvrir(c);
  if (c.hasAttribute("data-hasard")) { e.preventDefault(); return hasard(c); }
  switch (c.id) {
    case "btn-musique": case "btn-musique-page": ouvrirLecteur(); return;
    case "btn-police": {
      var i = (policeActive + 1) % POLICES.length;
      ecrire("police", POLICES[i][0]); appliquerPolice(i);
      c.classList.remove("morph"); void c.offsetWidth; c.classList.add("morph"); toast("Police : " + POLICES[i][0]); return;
    }
    case "btn-ambiances": if (roue && roue.open) fermerRoue(); else ouvrirRoue(); return;
    case "btn-console": ouvrirConsole(c); return;
    case "btn-hasard": hasard(c); return;
    case "btn-spectacle": if (window.EFFETS && EFFETS.spectacle) EFFETS.spectacle.ouvrir(c); return;
    case "btn-mes-sites": e.preventDefault(); ouvrirGalaxie(c); return;
  }
  if (c.hasAttribute("data-trousse")) { basculerTrousse(+c.getAttribute("data-trousse")); return; }
  if (c.hasAttribute("data-toute")) { remplirTrousse(CATS[+c.getAttribute("data-toute")].l); return; }
  if (c.hasAttribute("data-copier")) { copier(c.getAttribute("data-copier"), c.getAttribute("data-quoi")); return; }
  if (c.hasAttribute("data-adopter")) {
    var s = c.getAttribute("data-adopter"), r = c.getBoundingClientRect();
    ecrire("cameleon", "0"); changerAmbiance(s, ambianceActive()[1], r.left + r.width / 2, r.top + r.height / 2);
    toast("Thème adopté : " + (A.l[s] ? A.l[s].n : s), A.l[s] && A.l[s].g[0]);
  }
}
function surTouche(e) {
  var champ = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey) && !e.altKey) { e.preventDefault(); if (cs && cs.open) cs.close(); else ouvrirConsole(); }
  else if (e.key === "/" && !champ && !e.ctrlKey && !e.metaKey && !D.querySelector("dialog[open]")) { e.preventDefault(); ouvrirConsole(); }
}

/* Curseur « goniomètre » (univers.md) : le pivot sur la cible exacte, deux bras dont l'angle mesure le poids du logiciel survolé, quatre facettes qui se ferment sur la carte, la lumière dispersée derrière */
var CAPS = null, remonterCurseur = function () {};
function lumL(c) { var p = [0.2126, 0.7152, 0.0722]; return c.reduce(function (s, x, j) { x /= 255; return s + p[j] * (x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)); }, 0); }
function versCouleur(h, but, ok) { var c = hexRgb(h), r = hexRgb(but); for (var k = 0; k < 12 && !ok(lumL(c)); k++) c = c.map(function (v, j) { return Math.round(v + (r[j] - v) * 0.2); }); return "#" + c.map(function (v) { return ("0" + v.toString(16)).slice(-2); }).join(""); }
function lumineux(h) { return versCouleur(h, BLANC, function (l) { return l >= 0.24; }); } // lisible sur la nuit
function lisible(h) { return H.getAttribute("data-mode") === "jour" ? versCouleur(h, NUIT, function (l) { return l <= 0.16; }) : lumineux(h); } // lisible sur le fond du moment
console.assert(lumineux("#ffffff") === "#ffffff" && lumineux("#1b1614") !== "#1b1614", "site.js : lumineux");
function libelle(el) {
  var m = el && el.closest ? el.closest("[data-curseur]") : null; if (m) return m.getAttribute("data-curseur"); // mot choisi par un module
  var c = el && el.closest ? el.closest("a, button, [role=option], [role=slider], input, select, textarea, summary, audio, label, .ruban-piste") : null;
  if (!c) return "";
  if (c.matches("textarea, input:not([type=range]):not([type=color]):not([type=checkbox]):not([type=radio]):not([type=file]), select")) return "saisie";
  if (c.hasAttribute("data-copier")) return "⧉ Copier";
  if (c.classList.contains("orbe")) return "◐ Choisir";
  if (c.hasAttribute("data-trousse")) return c.getAttribute("aria-pressed") === "true" ? "− Sortir de la trousse" : "＋ Dans la trousse";
  if (c.hasAttribute("data-fichier")) return "⤓ Télécharger"; if (c.tagName === "SUMMARY") return "▾ Dérouler";
  if (c.matches("[role=slider], input[type=range]")) return "↔ Régler";
  if (c.closest("[data-son]") || c.id === "btn-musique") return c.closest(".piste.joue") ? "❚❚ Pause" : "▶ Écouter";
  if (c.tagName === "A" || c.classList.contains("ruban-piste")) return "↗ Ouvrir";
  return "presse";
}
function goniometre() {
  if (!MOD.curseur || !window.matchMedia || !matchMedia("(pointer: fine)").matches || matchMedia("(forced-colors: active)").matches) return;
  function couche(t, id) { var e = D.createElement(t); e.id = id; e.setAttribute("aria-hidden", "true"); return e; }
  var go = couche("div", "gonio"), fa = couche("div", "facettes"), cv = couche("canvas", "dispersion"), etq = couche("div", "etiquette"), arc = "M7 30A23 23 0 0 1 53 30", tics = "", j;
  for (j = 0; j <= 9; j++) { var an = Math.PI * (1 + j / 9), r1 = j % 3 ? 20 : 17; tics += "M" + (30 + Math.cos(an) * 23).toFixed(1) + " " + (30 + Math.sin(an) * 23).toFixed(1) + "L" + (30 + Math.cos(an) * r1).toFixed(1) + " " + (30 + Math.sin(an) * r1).toFixed(1); }
  function bras(n) { return '<g class="g-a' + n + '"><path class="g-bord" d="M30 26V3"/><path class="g-bras g-b' + n + '" d="M30 26V3"/></g>'; }
  go.innerHTML = '<svg viewBox="0 0 60 60"><path class="g-bord" d="' + arc + tics + '"/><path class="g-arc" d="' + arc + tics + '"/>' + bras(1) + bras(2) + '<circle class="g-cerne" cx="30" cy="30" r="4.6"/><circle class="g-pivot" cx="30" cy="30" r="3.2"/></svg>'; fa.innerHTML = "<i></i><i></i><i></i><i></i>"; etq.innerHTML = "<b></b><span></span>";
  // calque popover (couche du dessus) remonté sur chaque fenêtre : curseur toujours visible, survol effacé
  var k = couche("div", "calque-curseur"), pop = HTMLElement.prototype.hasOwnProperty("popover"), ctx = cv.getContext("2d"), svg = go.firstChild, a1 = go.querySelector(".g-a1"), a2 = go.querySelector(".g-a2");
  k.append(cv, fa, etq, go); D.body.appendChild(k); H.classList.add("curseur-actif");
  remonterCurseur = function () { sur = null; viser(null); if (!pop || !k.isConnected) return; if (k.matches(":popover-open")) k.hidePopover(); k.showPopover(); };
  if (pop) { k.popover = "manual"; k.showPopover(); } D.addEventListener("fullscreenchange", remonterCurseur);
  var mx = -100, my = -100, lx = -100, ly = -100, visible = false, saisie = false, boucle = false, avant = 0, fin = 0, sur = null, iSur = null, vu = null, cible = null, cols = [], trait = [], PRISME = ["#a04fe0", "#ffce6b", "#ff8fc7"];
  var b = { x: 0, y: 0, l: 0, h: 0 }, angle = 36, but = 36, penche = 0, vx = 0, vy = 0, trace = [], cristaux = [], eclats = [];
  function taille() { var r = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = innerWidth * r; cv.height = innerHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0); }
  taille(); addEventListener("resize", taille);
  function actif() { return !reduit(); }
  function surFond() { trait = PRISME.map(lisible); } // les rubans restent lisibles de jour comme de nuit
  function teinter(c) { if (c.join() === cols.join()) return; cols = c; k.style.setProperty("--t1", lumineux(c[0])); k.style.setProperty("--t2", lumineux(c[1])); }
  D.addEventListener("ambiance", surFond); surFond();
  function lancer() { if (!boucle) { boucle = true; avant = performance.now(); requestAnimationFrame(pas); } }
  function poly(p, c, bord) { ctx.beginPath(); p.forEach(function (q, n) { ctx[n ? "lineTo" : "moveTo"](q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); if (bord) { ctx.strokeStyle = NUIT; ctx.lineWidth = 1; ctx.stroke(); } }
  function pas(t) {
    var dt = Math.min(0.033, (t - avant) / 1000) || 0.016, vif = actif(), doux = vif ? 1 - Math.exp(-dt * 16) : 1; avant = t;
    vx += ((mx - lx) / dt - vx) * doux; vy += ((my - ly) / dt - vy) * doux; lx = mx; ly = my;
    angle += (but - angle) * doux * 0.8; penche += ((vif ? Math.max(-28, Math.min(28, vx * 0.02)) : 0) - penche) * doux;
    svg.style.transform = "rotate(" + penche.toFixed(1) + "deg)"; a1.style.transform = "rotate(" + (-angle / 2).toFixed(1) + "deg)"; a2.style.transform = "rotate(" + (angle / 2).toFixed(1) + "deg)"; // le pivot ne bouge pas : il est au centre du tracé
    if (cible && cible.isConnected) { // les quatre facettes viennent de la souris et se ferment sur la carte
      var r = cible.getBoundingClientRect(), va = [r.left - 7, r.top - 7, r.width + 14, r.height + 14];
      b.x += (va[0] - b.x) * doux; b.y += (va[1] - b.y) * doux; b.l += (va[2] - b.l) * doux; b.h += (va[3] - b.h) * doux;
      fa.style.width = b.l.toFixed(1) + "px"; fa.style.height = b.h.toFixed(1) + "px"; fa.style.transform = "translate(" + b.x.toFixed(1) + "px," + b.y.toFixed(1) + "px)";
    }
    etq.style.transform = "translate(" + Math.max(4, Math.min(mx + 26, innerWidth - etq.offsetWidth - 8)).toFixed(0) + "px," + Math.max(4, Math.min(my + 22, innerHeight - etq.offsetHeight - 6)).toFixed(0) + "px)";
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (visible && vif && !saisie) trace.push([mx, my, t]); while (trace.length && t - trace[0][2] > 240) trace.shift();
    if (trace.length > 2) { // dispersion : trois rubans qui s'écartent avec la vitesse
      var ec = Math.min(9, Math.hypot(vx, vy) * 0.006); ctx.lineCap = "round";
      for (var c = 0; c < 3; c++) for (var n = 1; n < trace.length; n++) {
        var p = trace[n - 1], q = trace[n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, u = n / trace.length, e = (c - 1) * ec * (1 - u) * 1.6, e0 = (c - 1) * ec * (1 - (n - 1) / trace.length) * 1.6; if (l < 0.5) continue;
        ctx.globalAlpha = u * 0.85; ctx.strokeStyle = trait[c]; ctx.lineWidth = 0.6 + 2 * u; ctx.beginPath(); ctx.moveTo(p[0] - dy / l * e0, p[1] + dx / l * e0); ctx.lineTo(q[0] - dy / l * e, q[1] + dx / l * e); ctx.stroke();
      }
    }
    cristaux = cristaux.filter(function (o) { // clivage : le cristal pousse, puis se brise
      var u = (t - o.t) / 240; if (u >= 1) { if (o.n) for (var g = o.n; g--;) eclats.push({ x: o.x + Math.cos(o.a) * 26, y: o.y + Math.sin(o.a) * 26, vx: Math.cos(o.a) * (120 + Math.random() * 260), vy: Math.sin(o.a) * (120 + Math.random() * 260) - 60, a: Math.random() * 6, va: (Math.random() - 0.5) * 14, s: 5 + Math.random() * 6, c: o.c, t: t }); return false; }
      var L = 12 + 30 * Math.sin(u * 1.57), w = 4.5, cs = Math.cos(o.a), sn = Math.sin(o.a); function P(d, f) { return [o.x + cs * d - sn * f, o.y + sn * d + cs * f]; }
      ctx.globalAlpha = 1; poly([P(9, -w), P(L * 0.75, -w), P(L, 0), P(L * 0.75, w), P(9, w)], o.c, true); return true;
    });
    eclats = eclats.filter(function (o) { var u = (t - o.t) / 620; if (u >= 1) return false; o.vy += 520 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt; ctx.globalAlpha = Math.min(1, (1 - u) * 2); poly([0, 2.1, 4].map(function (f) { return [o.x + Math.cos(o.a + f) * o.s, o.y + Math.sin(o.a + f) * o.s]; }), o.c, true); return true; });
    ctx.globalAlpha = 1;
    if (cristaux.length || eclats.length || t < fin) requestAnimationFrame(pas); else { boucle = false; trace = []; ctx.clearRect(0, 0, innerWidth, innerHeight); } // au repos : plus une image
  }
  function viser(t) {
    if (D.querySelector("dialog[open]") && !(t && t.closest("dialog[open]"))) t = null; // hors du dialogue : inerte
    var mot = libelle(t), el = t && t.closest ? t.closest("[data-i], [data-son]") : null, l = el && element(el), haut = mot && mot !== "presse" && mot !== "saisie" ? mot : "", bas = "", avantC = cible;
    saisie = mot === "saisie"; vu = l; teinter(l ? [l.c1, l.c2] : [FLAMME, BLANC]); but = l && !l.musique ? 20 + 140 * l.grandeur : l ? 90 : haut ? 60 : 36;
    if (l && !saisie && !(t.closest("[data-trousse]"))) { haut = l.titre; bas = l.musique ? fiche(l) : CATS[l.cat].titre + " · " + fiche(l); }
    go.classList.toggle("saisie", saisie);
    if (etq.firstChild.textContent !== haut || etq.lastChild.textContent !== bas) { etq.firstChild.textContent = haut; etq.lastChild.textContent = bas; } etq.classList.toggle("visible", !!haut);
    cible = t && t.closest ? t.closest(".cristal, .geode-lien, .piste, .gx-carte, .fiche-vue, .essai-depot, .trousse-ligne") : null; if (cible && !avantC) { b.x = mx - 20; b.y = my - 20; b.l = b.h = 40; } fa.classList.toggle("visible", visible && !saisie && !!cible);
  }
  function cacher() { visible = false; [go, etq, fa].forEach(function (z) { z.classList.remove("visible"); }); cible = sur = null; fin = performance.now() + 400; lancer(); }
  D.addEventListener("mousemove", function (e) {
    if (!visible || Math.hypot(e.clientX - mx, e.clientY - my) > 260) { lx = e.clientX; ly = e.clientY; vx = vy = 0; trace = []; visible = true; sur = null; go.classList.add("visible"); }
    mx = e.clientX; my = e.clientY; go.style.transform = "translate(" + mx + "px," + my + "px)"; // le pivot ne traîne jamais
    var z = e.target.closest && e.target.closest("[data-i], [data-curseur]"), n = z && z.getAttribute("data-i") + z.getAttribute("data-curseur"); // la géode change de mot sans changer d'élément
    if (e.target !== sur || n !== iSur) { sur = e.target; iSur = n; viser(sur); }
    fin = performance.now() + 700; lancer();
  }, { passive: true });
  addEventListener("scroll", function () { if (sur) { sur = D.elementFromPoint(mx, my); viser(sur); } fin = performance.now() + 400; lancer(); }, { passive: true, capture: true });
  ["son", "trousse"].forEach(function (n) { D.addEventListener(n, function () { if (sur) setTimeout(function () { viser(sur); }, 0); }); });
  D.addEventListener("mouseout", function (e) { if (!e.relatedTarget) cacher(); });
  D.addEventListener("mousedown", function (e) {
    if (e.button !== 0 || !actif() || (e.target.closest && e.target.closest("input, textarea, select"))) return;
    var t = performance.now(), total = 8 + Math.floor(Math.random() * 7), a = Math.random(); // 8 à 14 éclats, partagés entre six cristaux
    for (var n = 0; n < 6; n++) cristaux.push({ x: e.clientX, y: e.clientY, a: a + n * 1.0472, c: n % 2 ? BLANC : lumineux(cols[0]), n: Math.floor(total / 6) + (n < total % 6 ? 1 : 0), t: t });
    lancer();
  });
  viser(null);
  CAPS = { element: go, centre: go, cadreEl: fa, toile: cv, calque: k, trace: function () { return trace.length; }, cristaux: function () { return cristaux.length; }, eclats: function () { return eclats.length; }, couleurs: function () { return cols.slice(); }, visible: function () { return visible; }, tourne: function () { return boucle; }, angle: function () { return angle; }, but: function () { return but; },
    etiquette: function () { return etq.classList.contains("visible") ? (etq.firstChild.textContent + " " + etq.lastChild.textContent).trim() : ""; }, cadre: function () { return cible ? [b.x, b.y, b.l, b.h] : null; }, vise: function () { return vu && vu.id; } };
}
function onde(e) { // au toucher : une onde brève au point de contact
  if (e.pointerType !== "touch" || reduit()) return;
  var o = D.createElement("i"); o.className = "onde-toucher"; o.setAttribute("aria-hidden", "true"); o.style.left = e.clientX + "px"; o.style.top = e.clientY + "px";
  D.body.appendChild(o); setTimeout(function () { o.remove(); }, 600);
}

/* Ruban : la bibliothèque entière sur une seule image, 56 px par logiciel (captures.py) ; un seul arrêt de tabulation */
function ruban() {
  var f = D.querySelector("footer.ruban"); if (!f || !MOD.ruban || !N) return;
  var PX = 56, W = N * PX, sel = 0, l0 = TOUS[0];
  f.innerHTML = "<h2 class=\"ruban-titre\">Les " + N + " logiciels dans une seule veine ·\xa0au clavier\xa0: Tab jusqu’ici, puis ← →</h2><div class=\"ruban-piste\"><div class=\"ruban-bande\" style=\"--w:" + W + "px;background-image:url(" + R + "_site/miniatures/ruban.jpg)\"></div>" +
    "<span class=\"ruban-marque\" aria-hidden=\"true\"></span><span class=\"ruban-loupe\" aria-hidden=\"true\"></span></div><a class=\"ruban-lien\" data-i=\"0\" href=\"" + esc(lien(l0)) + "\">" + esc(l0.titre) + "</a>";
  var piste = f.querySelector(".ruban-piste"), bande = f.querySelector(".ruban-bande"), loupe = f.querySelector(".ruban-loupe"), lk = f.querySelector(".ruban-lien");
  function indice(x) { var r = bande.getBoundingClientRect(); return ((Math.floor((x - r.left) / PX) % N) + N) % N; }
  function montrer(i, x) { var s = TOUS[i], w; loupe.textContent = s.titre + " ·\xa0" + s.usage; loupe.classList.add("vue"); w = loupe.offsetWidth / 2 + 6; loupe.style.setProperty("--x", Math.max(w, Math.min(piste.clientWidth - w, x)) + "px"); }
  piste.addEventListener("mousemove", function (e) { var i = indice(e.clientX); if (i !== piste._i) montrer(piste._i = i, e.clientX - piste.getBoundingClientRect().left); });
  piste.addEventListener("mouseleave", function () { piste._i = -1; loupe.classList.remove("vue"); });
  piste.addEventListener("click", function (e) { voir(TOUS[sel = indice(e.clientX)]); });
  function choisir(i) { // clavier : la bande s'arrête sur le logiciel choisi
    sel = (i + N) % N; var s = TOUS[sel], w = piste.clientWidth, d = w / 2 - sel * PX - PX / 2; lk.href = lien(s); lk.textContent = s.titre; lk.setAttribute("data-i", sel);
    piste.classList.add("arret"); bande.style.transform = "translateX(" + Math.round(d > 0 ? d - W : d) + "px)"; montrer(sel, w / 2);
  }
  lk.addEventListener("keydown", function (e) { if (!/^(ArrowRight|ArrowLeft|Home|End)$/.test(e.key)) return; e.preventDefault(); var p = e.shiftKey ? 10 : 1; choisir(e.key === "Home" ? 0 : e.key === "End" ? N - 1 : sel + (e.key === "ArrowRight" ? p : -p)); });
  lk.addEventListener("focus", function () { choisir(sel); });
  lk.addEventListener("blur", function () { piste.classList.remove("arret"); bande.style.transform = ""; loupe.classList.remove("vue"); });
}
/* Synchronisation entre pages et fenêtres */
addEventListener("storage", function (e) {
  if (e.key === "ambiance" || e.key === "mode" || e.key === "cameleon") { var v = window.ambianceVoulue(); window.appliquerAmbiance(v[0], v[1]); majRoue(); D.dispatchEvent(new CustomEvent("ambiance")); }
  else if (e.key === "police") appliquerPolice(indicePolice());
  else if (e.key === "lecture") etatMusique();
  else if (e.key === "trousse") D.dispatchEvent(new CustomEvent("trousse"));
});

window.SITE = {
  R: R, N: N, tous: TOUS, cats: CATS, licences: LIC, index: index, logiciel: logiciel, musique: musique, poids: poids, trousse: trousse, rangerTrousse: rangerTrousse, basculerTrousse: basculerTrousse, remplirTrousse: remplirTrousse, poserTrousse: poserTrousse, musiques: MUSIQUES, element: element, nettoyer: nettoyer, trouver: trouver, damerau1: damerau1, cousins: cousins, spectre: spectre, bandesA: bandesA, rond: rond,
  script: script, style: style, affiche: affiche, capture: capture, chemin: chemin, lien: lien, fiche: fiche, duree: duree, mmss: mmss, lumineux: lumineux, lisible: lisible, hexRgb: hexRgb, dist2: dist2, esc: esc, sansAccent: sansAccent, couleurDe: couleurDe,
  changerAmbiance: changerAmbiance, ambianceActive: ambianceActive, themeProche: themeProche, appliquerPolice: function (i) { if (POLICES[i]) { ecrire("police", POLICES[i][0]); appliquerPolice(i); } },
  ouvrirRoue: ouvrirRoue, fermerRoue: fermerRoue, ouvrirGalaxie: function () { ouvrirGalaxie($("btn-mes-sites")); }, ouvrirConsole: ouvrirConsole, chercher: chercher,
  dialogue: dialogue, ouvrirDlg: ouvrirDlg, naviguer: naviguer, voir: voir, hasard: hasard, toast: toast, message: message, copier: copier, fenetre: fenetre, lire: lire, ecrire: ecrire,
  curseur: function () { return CAPS; }, capacites: CAP, reduit: reduit, REDUIT: REDUIT, FERMER: FERMER, MANQUE: MANQUE
};

function init() {
  reparerMenus();
  if (LECTEUR) return;
  poserTrousse(); D.addEventListener("trousse", function () { poserTrousse(); }); dock(); passage(); etatMusique();
  try { goniometre(); } catch (e) { H.classList.remove("curseur-actif"); console.error("site.js : curseur", e); } // le curseur du système reste
  D.addEventListener("click", surClic); D.addEventListener("keydown", surTouche); D.addEventListener("pointerdown", onde, { passive: true });
  addEventListener("load", reparerMenus); setTimeout(reparerMenus, 800);
  var oisif = window.requestIdleCallback || function (f) { return setTimeout(f, 200); };
  oisif(ruban, { timeout: 4000 }); oisif(function () { if (N) cles(); }, { timeout: 5000 }); oisif(function () { if (!roue) construireRoue(); }, { timeout: 3000 }); // roue construite d'avance : 1er clic rapide
}
if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else init();
})();
