/* Écran de pause « noms » : les 283 noms défilent en très grandes lettres, une rangée dans un sens, la suivante dans l'autre ; l'heure coupe l'écran d'un bandeau plein.
   Couleurs du thème, donc clair le jour et sombre la nuit : texte et accent sont contrôlés par generer.py sur --fond. */
(function () {
"use strict";
var S = window.SITE;
var CSS = "<style>#pause[data-style=noms]{--encre:var(--fond);--toile:var(--fond)}" +
  ".nm-rangs{position:absolute;inset:0;display:grid;grid-template-rows:1fr 1.5fr minmax(0,var(--bande)) 1.5fr 1fr;--bande:44vh;background:var(--fond);translate:0 var(--dy);transition:translate 3s ease-in-out}.nm-rang{min-height:0;overflow:clip;display:flex;align-items:center;white-space:nowrap;color:var(--texte);background:var(--fond);font:700 11vh/1 var(--titre);font-stretch:75%;letter-spacing:-.02em}.nm-rang:nth-child(2),.nm-rang:nth-child(4){font-size:17vh;color:var(--accent1)}.nm-rang:nth-child(3){visibility:hidden}" +
  ".nm-rang div{flex:none;padding-right:.35em;animation:nm-file var(--d) linear infinite var(--s,normal)}@keyframes nm-file{to{translate:-100% 0}}" +
  "#pause[data-style=noms] .ps-horloge{inset:auto 0;top:28vh;height:44vh;place-content:center;gap:.4vh;color:var(--fond)!important;background:var(--texte);box-shadow:-50vw 0 var(--texte),50vw 0 var(--texte)}#pause[data-style=noms] :is(.ps-heure,.ps-date){color:var(--fond)!important}" +
  "#pause[data-style=noms] .ps-heure{font-weight:700;font-size:clamp(3.5rem,min(30vw,34vh),30rem);line-height:.86}#pause[data-style=noms] .ps-date{font-size:clamp(1.2rem,min(4.6vw,6vh),4rem);font-weight:700;font-stretch:75%}</style>";
window.PAUSES.noms = {
  entrer: function (decor, p) {
    var l = S.tous.map(function (s) { return [Math.random(), s]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }), n = Math.ceil(l.length / 4), h = "";
    for (var k = 0, r = 0; k < 5; k++) {
      if (k === 2) { h += '<div class="nm-rang"></div>'; continue; }
      var t = "<div>" + l.slice(r * n, r * n + 18).map(function (s) { return S.esc(s.titre); }).join(" ❖ ") + " ❖</div>"; r++;
      h += '<div class="nm-rang" style="--d:' + [150, 105, 0, 120, 165][k] + "s;--s:" + (k % 2 ? "reverse" : "normal") + '">' + t + t + "</div>";
    }
    decor.innerHTML = CSS + '<div class="nm-rangs">' + h + "</div>"; this.p = p;
  },
  minute: function () { var h = this.p.heure; if (!this.p.fige) h.animate([{ scale: "1 .1" }, { scale: "1 1" }], { duration: 700, easing: "cubic-bezier(.2,.8,.2,1)" }); },
  sortir: function () { this.p = null; }
};
})();
