/* L'essai de pureté : un installateur déposé est lu par morceaux dans un Worker, son SHA-256 calculé ici, puis comparé aux empreintes des fiches.
   Rien n'est envoyé. Le cristal pousse avec les octets lus et sa forme vient de l'empreinte : deux fichiers identiques donnent la même pierre. */
(function () {
"use strict";
var D = document, S = window.SITE, F = window.EMPREINTES, champ = D.getElementById("essai-fichier"); if (!champ || !S || !F) return;
var $ = function (i) { return D.getElementById(i); }, depot = $("essai-depot"), cv = $("essai-toile"), ctx = cv.getContext("2d"), liste = $("essai-liste"), rien = $("essai-rien"), dit = $("essai-attendu"), esc = S.esc, attendu = null, raf = 0;

/* SHA-256 par morceaux (FIPS 180-4) : crypto.subtle exigerait le fichier entier en mémoire, et certains pèsent 6 Go */
function sha256() {
  var K = new Uint32Array(64), h = new Uint32Array(8), w = new Uint32Array(64), reste = new Uint8Array(64), plein = 0, total = 0, n = 0, p, d;
  function frac(x) { return (x - Math.floor(x)) * 4294967296; }
  for (p = 2; n < 64; p++) { for (d = 2; d * d <= p; d++) if (p % d === 0) break; if (d * d > p) { if (n < 8) h[n] = frac(Math.sqrt(p)); K[n++] = frac(Math.cbrt(p)); } }
  function blocs(t, o, fin) {
    var a, b, c, e, f, g, i, k, x, y, r, s;
    for (; o + 64 <= fin; o += 64) {
      for (k = 0; k < 16; k++) { i = o + k * 4; w[k] = t[i] << 24 | t[i + 1] << 16 | t[i + 2] << 8 | t[i + 3]; }
      for (; k < 64; k++) { x = w[k - 15]; y = w[k - 2]; w[k] = w[k - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + w[k - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
      a = h[0] | 0; b = h[1] | 0; c = h[2] | 0; r = h[3] | 0; e = h[4] | 0; f = h[5] | 0; g = h[6] | 0; s = h[7] | 0;
      for (k = 0; k < 64; k++) {
        x = s + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[k] + w[k] | 0; y = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
        s = g; g = f; f = e; e = r + x | 0; r = c; c = b; b = a; a = x + y | 0;
      }
      h[0] += a; h[1] += b; h[2] += c; h[3] += r; h[4] += e; h[5] += f; h[6] += g; h[7] += s;
    }
    return o;
  }
  return {
    ajouter: function (t) { var o = 0; total += t.length; if (plein) { while (plein < 64 && o < t.length) reste[plein++] = t[o++]; if (plein < 64) return; blocs(reste, 0, 64); plein = 0; } o = blocs(t, o, t.length); while (o < t.length) reste[plein++] = t[o++]; },
    finir: function () { var q = new Uint8Array(plein < 56 ? 64 : 128), v = new DataView(q.buffer); q.set(reste.subarray(0, plein)); q[plein] = 128; v.setUint32(q.length - 8, Math.floor(total / 536870912)); v.setUint32(q.length - 4, total * 8 >>> 0); blocs(q, 0, q.length); return Array.from(h, function (x) { return ("0000000" + x.toString(16)).slice(-8); }).join(""); }
  };
}
async function hacher(f, avance) { var s = sha256(), pas = 8388608, o = 0; while (o < f.size) { s.ajouter(new Uint8Array(await f.slice(o, o + pas).arrayBuffer())); o = Math.min(f.size, o + pas); avance(o); } return s.finir(); }
function empreinte(f, avance) { // Worker né d'un Blob (permis en file://) ; sans lui, le même calcul dans la page, un souffle entre deux morceaux
  return new Promise(function (oui, non) {
    var w = null, url = ""; try { url = URL.createObjectURL(new Blob([sha256 + "\n" + hacher + "\nonmessage=function(e){hacher(e.data,function(o){postMessage(o)}).then(function(h){postMessage(h)},function(x){postMessage({erreur:String(x&&x.message||x)})})}"], { type: "text/javascript" })); w = new Worker(url); } catch (e) { w = null; }
    function page() { api.mode = "page"; hacher(f, avance).then(oui, non); }
    if (!w) return page();
    api.mode = "worker"; w.onmessage = function (e) { if (typeof e.data === "number") return avance(e.data); w.terminate(); URL.revokeObjectURL(url); if (typeof e.data === "string") oui(e.data); else non(new Error(e.data.erreur)); };
    w.onerror = function () { w.terminate(); page(); }; w.postMessage(f);
  });
}
var api = window.ESSAI = { mode: "attente", empreinte: empreinte, sha256: sha256, essayer: essayer, resultats: [] };

function mix(a, b, u) { a = S.hexRgb(a); b = S.hexRgb(b); return "rgb(" + a.map(function (x, k) { return Math.round(x + (b[k] - x) * u); }).join(",") + ")"; }

/* La pierre : douze pans tirés de l'empreinte, dessinés jusqu'où la lecture est arrivée */
var pierre = { part: 0, vise: 0, forme: null, teinte: "#a04fe0" };
function peindre() {
  raf = 0; var L = cv.width, c = L / 2, n = 12, u, k, vif = !S.reduit(); pierre.part += (pierre.vise - pierre.part) * (vif ? 0.18 : 1); u = pierre.part;
  ctx.clearRect(0, 0, L, L); ctx.lineJoin = "round";
  function P(j, f) { var h = pierre.forme ? parseInt(pierre.forme.substr((j % n) * 2, 2), 16) / 255 : 0.5, a = (j % n) / n * 6.2832 - 1.5708, r = c * 0.92 * (0.62 + 0.38 * h) * f; return [c + Math.cos(a) * r, c + Math.sin(a) * r]; }
  for (k = 0; k < n; k++) { var a = P(k, 1), b = P(k + 1, 1), m = pierre.forme ? parseInt(pierre.forme.substr(24 + k * 2, 2), 16) / 255 : (k % 4) / 4; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fillStyle = mix("#17151a", pierre.teinte, 0.12 + 0.16 * m); ctx.fill(); ctx.strokeStyle = mix("#17151a", pierre.teinte, 0.6); ctx.lineWidth = 1.5; ctx.stroke(); }
  if (u > 0.002) for (k = 0; k < n; k++) { a = P(k, u); b = P(k + 1, u); m = pierre.forme ? parseInt(pierre.forme.substr(40 + k * 2, 2), 16) / 255 : (k % 3) / 3; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fillStyle = mix(pierre.teinte, k % 2 ? "#17151a" : "#f5edfb", 0.08 + 0.34 * m); ctx.fill(); }
  if (Math.abs(pierre.vise - pierre.part) > 0.002) raf = requestAnimationFrame(peindre); else api.repos = true;
}
function pousser(v, forme, teinte) { pierre.vise = v; if (forme !== undefined) pierre.forme = forme; if (teinte) pierre.teinte = teinte; api.repos = false; depot.classList.toggle("remplie", v > 0); if (!raf) raf = requestAnimationFrame(peindre); }

function juger(h, nom, attendu) {
  var pareils = [], memeNom = []; F.forEach(function (r, i) { if (r[2] === h) pareils.push(i); else if (r[1].toLowerCase() === nom.toLowerCase()) memeNom.push(i); });
  if (attendu && pareils.length && pareils.indexOf(attendu.i) < 0) return { etat: "autre", l: pareils };
  if (pareils.length) return { etat: "intact", l: attendu ? [attendu.i] : pareils };
  if (memeNom.length || attendu) return { etat: "different", l: attendu ? [attendu.i] : memeNom }; return { etat: "inconnu", l: [] };
}
var DIRES = {
  intact: ["✓", "Identique à la fiche", "Même empreinte que sur la fiche : c’est exactement ce fichier-là. Cela ne dit pas qu’il est sans danger : passez un antivirus."],
  autre: ["◈", "Connu, mais c’est un autre logiciel", "Son empreinte est connue de la bibliothèque, pour une autre fiche que celle que vous vérifiez."],
  different: ["✕", "Fichier différent", "L’empreinte ne correspond pas à celle de la fiche. C’est peut-être une autre version, ou un fichier abîmé ou modifié. Dans le doute, ne l’ouvrez pas et reprenez-le sur le site officiel."],
  inconnu: ["?", "Fichier inconnu de la bibliothèque", "Ni son nom ni son empreinte ne figurent dans les fiches. L’essai ne peut rien dire de plus."]
};
var suite = Promise.resolve(); // un dépôt pendant une lecture attend son tour
function essayer(fichiers) {
  var l = [].slice.call(fichiers); if (!l.length) return Promise.resolve();
  rien.hidden = true; var vise = attendu; // le verdict vaut pour la fiche visée au moment du dépôt
  return suite = l.map(function (f) { return [f, ligne(f)]; }).reduce(function (file, x) { return file.then(function () { return un(x[0], x[1], vise); }); }, suite);
}
function ligne(f) { // visible dès le dépôt ; aria-busy : seul le verdict est annoncé
  var li = D.createElement("li"); li.setAttribute("aria-busy", "true"); li.className = "essai-ligne lecture"; li.innerHTML = '<span class="essai-signe" aria-hidden="true">…</span><div><h3></h3><p class="essai-fait">En attente</p><progress max="1" value="0">0</progress></div>'; li.querySelector("h3").textContent = f.name; liste.prepend(li); return li;
}
function un(f, li, vise) {
  var t0 = performance.now(), barre = li.querySelector("progress"); pierre.part = 0; pousser(0, null, "#a04fe0");
  return empreinte(f, function (o) { var u = f.size ? o / f.size : 1; barre.value = u; pousser(u); li.querySelector(".essai-fait").textContent = "Lecture : " + S.poids(o) + " sur " + S.poids(f.size); }).then(function (h) {
    var j = juger(h, f.name, vise), d = DIRES[j.etat]; j.nom = f.name; j.sha = h; j.ms = performance.now() - t0; api.resultats.unshift(j); li.className = "essai-ligne " + j.etat; barre.remove(); li.querySelector(".essai-signe").textContent = d[0]; pousser(1, h, { intact: "#d9a6ff", autre: "#ffce6b", different: "#ff8a7a", inconnu: "#b9b3c0" }[j.etat]);
    var p = li.querySelector(".essai-fait"); p.innerHTML = "<strong>" + d[1] + "</strong><br>" + d[2]; var z = p.parentNode, x = D.createElement("p"); x.className = "essai-details"; x.innerHTML = S.poids(f.size) + (j.l.length ? " · " + j.l.slice(0, 6).map(function (i) { return '<a href="' + esc(S.lien(S.tous[i])) + '">' + esc(S.tous[i].titre) + "</a>"; }).join(", ") + (j.l.length > 6 ? " et " + (j.l.length - 6) + " autres fiches" : "") : "") + '<br><code class="sha"></code>'; x.querySelector("code").textContent = h; z.appendChild(x); li.removeAttribute("aria-busy"); return j;
  }, function (e) { li.className = "essai-ligne inconnu"; barre.remove(); li.querySelector(".essai-signe").textContent = "!"; li.querySelector(".essai-fait").innerHTML = "<strong>Lecture impossible</strong><br>Le navigateur n’a pas pu lire ce fichier. Copiez-le dans un autre dossier et réessayez."; li.removeAttribute("aria-busy"); console.warn("essai : " + e.message); pousser(0); });
}
champ.addEventListener("change", function () { essayer(champ.files).then(function () { champ.value = ""; }); });
var dessus = 0; function porte(e) { return e.dataTransfer && [].indexOf.call(e.dataTransfer.types, "Files") >= 0; }
D.addEventListener("dragenter", function (e) { if (porte(e)) { dessus++; depot.classList.add("dessus"); } }); D.addEventListener("dragleave", function (e) { if (porte(e) && --dessus <= 0) { dessus = 0; depot.classList.remove("dessus"); } });
D.addEventListener("dragover", function (e) { if (porte(e)) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; } });
D.addEventListener("drop", function (e) { if (!porte(e)) return; e.preventDefault(); dessus = 0; depot.classList.remove("dessus"); var dossier = [].some.call(e.dataTransfer.items || [], function (i) { var x = i.webkitGetAsEntry && i.webkitGetAsEntry(); return x && x.isDirectory; }); if (!dossier && e.dataTransfer.files.length) essayer(e.dataTransfer.files); else S.toast("Déposez un fichier, pas un dossier"); });
function viser() { var s = null; try { s = S.logiciel(decodeURIComponent(location.hash.slice(1))); } catch (e) {} attendu = s && location.hash.length > 1 ? s : null; dit.hidden = !attendu; if (attendu) dit.innerHTML = "Fichier attendu pour <a href=\"" + esc(S.lien(attendu)) + '">' + esc(attendu.titre) + "</a> : <code>" + esc(F[attendu.i][1]) + "</code>, " + S.poids(attendu.poids) + '. <a href="#t-resultats" data-libre>Vérifier n’importe quel fichier</a>'; }
dit.addEventListener("click", function (e) { if (e.target.hasAttribute("data-libre")) { e.preventDefault(); history.replaceState(null, "", location.pathname + location.search); viser(); champ.focus(); } });
addEventListener("hashchange", viser); viser(); peindre();
})();
