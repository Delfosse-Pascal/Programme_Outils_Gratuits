/* Écran de pause « cristaux » : une druse pousse pendant la pause, un cristal par logiciel, haut comme son fichier est lourd, à la couleur de sa capture (canvas 2D).
   Aucun ne monte jusqu'à l'heure. Si une musique joue, chaque catégorie vibre avec sa bande. */
(function () {
"use strict";
var D = document, S = window.SITE, E = window.EFFETS, cv = null, cx = null, P = null, L = 0, H = 0, L0 = [], POUSSE = 200;
var CSS = "<style>#pause[data-style=cristaux]{--encre:#f5edfb;--toile:#120f17}.cr-toile{position:absolute;inset:0;width:100%;height:100%}" +
  "#pause[data-style=cristaux] .ps-horloge{place-content:start end;justify-items:end;text-align:right;padding:6vh 5vw 0 0;gap:1vh}#pause[data-style=cristaux] .ps-heure{font-size:clamp(3.5rem,min(17vw,34vh),19rem);font-weight:300;font-stretch:100%;letter-spacing:-.05em}#pause[data-style=cristaux] .ps-date{font-weight:400;font-stretch:100%}@media(max-aspect-ratio:11/10){#pause[data-style=cristaux] .ps-heure{font-size:clamp(3.5rem,21vw,19rem)}}</style>";
function h(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); } // hasard toujours pareil : la même druse à chaque visite
function mel(a, b, u) { return "rgb(" + a.map(function (v, j) { return Math.round(v + (b[j] - v) * u); }).join() + ")"; }
function planter() { // place et taille de chaque cristal, du fond vers l'avant
  L = innerWidth; H = innerHeight; var d = Math.min(window.devicePixelRatio || 1, 1.5); cv.width = L * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
  var r = P.horloge.querySelector(".ps-heure").getBoundingClientRect(), q = P.horloge.querySelector(".ps-date").getBoundingClientRect(), gauche = Math.min(r.left, q.left) - L * 0.05, bas = q.bottom + H * 0.05, rang = S.tous.map(function (s) { return s.i; }).sort(function (a, b) { return h(a, 1) - h(b, 1); });
  var c = E.etat.couleurs().map(function (x) { return S.hexRgb(S.lumineux(x)); });
  L0 = rang.map(function (i, k) {
    var s = S.tous[i], fond = 1 - k / S.N, x = (h(i, 2) * 1.06 - 0.03) * L, pied = H * (1.02 - fond * 0.10), bord = 1 - x / L, haut = H * (0.10 + 0.52 * s.grandeur * (0.45 + 0.55 * h(i, 3)) + 0.30 * bord * bord * h(i, 4)) * (0.72 + 0.4 * fond), a = (x / L - 0.32) * 0.5 + (h(i, 5) - 0.5) * 0.34;
    var bout = x + Math.sin(a) * haut; if (bout > gauche || x > gauche) haut = Math.min(haut, Math.max(H * 0.05, (pied - bas) / Math.cos(a))); // la place de l'heure reste libre
    var t = S.hexRgb(S.lumineux(s.c1)).map(function (v, j) { return v * 0.5 + c[k % 3][j] * 0.5; }), o = [18, 15, 23], n = 0.30 + 0.62 * (1 - fond);
    var z = Math.max(0, (H + 12 - pied) / Math.cos(a)); // le pied est sous le bord de l'écran : rien ne pousse en l'air
    return { x: x - Math.sin(a) * z, y: pied + Math.cos(a) * z, l: haut + z, w: Math.max(4, Math.min(L, H * 1.4) * (0.007 + 0.017 * s.grandeur) * (0.8 + 0.5 * (1 - fond))), sx: Math.sin(a), cx: Math.cos(a), b: s.cat % 16, debut: h(i, 6) * POUSSE * 0.62, f: [mel(o, t, n * 0.42), mel(o, t, n * 0.78), mel(o, t.map(function (v) { return v + (255 - v) * 0.35; }), n)], p: h(i, 7) * 6.28 };
  });
}
function prisme(k, l, eclat) {
  var w = k.w * Math.min(1, 0.35 + l / k.l), px = k.cx, py = k.sx, corps = Math.max(0, l - w * 1.7);
  function pt(u, v) { return [k.x + px * u + k.sx * v, k.y + py * u - k.cx * v]; }
  var A = [-w, -w * 0.38, w * 0.42, w], som = pt(-w * 0.12, l);
  for (var j = 0; j < 3; j++) { var a = pt(A[j], -20), b = pt(A[j + 1], -20), c = pt(A[j + 1], corps + (j === 0 ? w * 0.35 : 0)), d = pt(A[j], corps + (j === 1 ? w * 0.35 : 0)); cx.fillStyle = k.f[j === 0 ? 1 : j === 1 ? 2 : 0]; cx.beginPath(); cx.moveTo(a[0], a[1]); cx.lineTo(b[0], b[1]); cx.lineTo(c[0], c[1]); cx.lineTo(som[0], som[1]); cx.lineTo(d[0], d[1]); cx.closePath(); cx.fill(); }
  if (eclat > 0.02) { var e = pt(A[1], corps); cx.globalAlpha = eclat; cx.strokeStyle = "#fff"; cx.lineWidth = 1.4; cx.beginPath(); cx.moveTo(som[0], som[1]); cx.lineTo(e[0], e[1]); cx.lineTo(pt(A[1], corps * 0.25)[0], pt(A[1], corps * 0.25)[1]); cx.stroke(); cx.globalAlpha = 1; }
}
window.PAUSES.cristaux = {
  entrer: function (decor, p) { P = p; decor.innerHTML = CSS + '<canvas class="cr-toile"></canvas>'; cv = decor.querySelector("canvas"); cx = cv.getContext("2d"); planter(); addEventListener("resize", planter); },
  image: function (t) {
    if (innerWidth !== L || innerHeight !== H) planter(); cx.clearRect(0, 0, L, H);
    var g = cx.createRadialGradient(L * 0.22, H * 1.05, 0, L * 0.22, H * 1.05, Math.max(L, H) * 0.8); g.addColorStop(0, "#4b2370"); g.addColorStop(0.5, "#231731"); g.addColorStop(1, "#120f17"); cx.fillStyle = g; cx.fillRect(0, 0, L, H);
    var son = E.etat.niveau ? E.etat.bandes : null;
    L0.forEach(function (k) { var u = Math.min(1, Math.max(0, (t + 9 - k.debut) / (POUSSE * 0.38))); if (!u) return; u = 1 - Math.pow(1 - u, 3); prisme(k, k.l * u * (son ? 0.94 + 0.06 * son[k.b] : 1), Math.pow(Math.max(0, Math.sin(t * 0.5 + k.p)), 24) * 0.8 + (son ? son[k.b] * 0.4 : 0)); });
  },
  sortir: function () { removeEventListener("resize", planter); cv = cx = P = null; L0 = []; L = H = 0; }
};
})();
