/* Écran de pause « géode » : la grande géode tourne seule, une catégorie s'éclaire toutes les 9 s, les thèmes défilent. L'heure est posée au pied de la pierre.
   Sur l'accueil, c'est la géode de la page ; ailleurs, geode.js est chargé ici. Sans WebGL2 : la même agate en CSS. */
(function () {
"use strict";
var D = document, S = window.SITE, E = window.EFFETS, boite = null, tour = 0, a0 = null, carte = null; // carte : l'extension, gardée car un contexte perdu ne la donne plus
var CSS = "<style>#pause[data-style=geode].nue{background:none!important}" +
  "#pause[data-style=geode] .ps-horloge{place-content:end center;gap:.4vh;padding-bottom:4.5vh}#pause[data-style=geode] .ps-heure{font-size:clamp(3.5rem,min(14vw,24vh),15rem)}#pause[data-style=geode] .ps-date{font-size:clamp(1.2rem,min(3vw,5vh),3rem)}" +
  "@media(max-aspect-ratio:11/10){#pause[data-style=geode] .ps-heure{font-size:clamp(3.5rem,27vw,15rem)}#pause[data-style=geode] .ps-date{font-size:clamp(1.2rem,5vw,3rem)}}" +
  "#pause[data-style=geode] .ps-horloge::before{content:'';position:absolute;inset:auto -6vw -6vh;height:58vh;z-index:-1;background:linear-gradient(transparent,rgba(23,21,26,.86) 42%,#17151a 88%)}" +
  ".ps-agate{position:absolute;left:50%;top:50%;width:170vmax;height:170vmax;margin:-85vmax;border-radius:46% 54% 51% 49%/52% 47% 53% 48%;background:repeating-radial-gradient(circle,#17151a 0 2vmin,#4c2b69 3vmin 4.4vmin,#8a5fb0 5vmin,#d9c4ea 5.4vmin,#34293f 6vmin 8vmin,#5b5560 9vmin,#17151a 11vmin);animation:ps-agate 90s linear infinite}@keyframes ps-agate{50%{scale:1.16}to{rotate:360deg}}</style>";
function geode() { return (boite || D.getElementById("geode") || D).querySelector("canvas:not([id])"); }
function perte() { var c = geode(), g = c && c.getContext("webgl2"); return g && g.getExtension("WEBGL_lose_context"); }
window.PAUSES.geode = {
  entrer: function (decor, p) {
    decor.innerHTML = CSS;
    function agate() { decor.insertAdjacentHTML("beforeend", '<div class="ps-agate"></div>'); }
    function partir() {
      if (!p.vif()) return; if (!E.geode || E.geode.mode !== "webgl2") return agate();
      if (!boite) p.zone.classList.add("nue"); E.geode.plein(true); if (p.fige) return;
      var A = window.AMBIANCES, i = 0; a0 = S.ambianceActive();
      function pas() { E.etat.vedette = S.tous[Math.floor(Math.random() * S.N)]; window.appliquerAmbiance(A.ordre[(A.ordre.indexOf(a0[0]) + ++i) % A.ordre.length], a0[1]); E.majCouleurs(); }
      pas(); tour = setInterval(pas, 9000);
    }
    if (D.getElementById("geode")) return partir(); // l'accueil
    if (window.CAPACITES && !CAPACITES.webgl2) return agate();
    if (boite) { // déjà venue sur cette page : la carte graphique lui rend sa place
      decor.appendChild(boite); if (E.geode.mode !== "perdu" || !carte) return partir();
      geode().addEventListener("webglcontextrestored", partir, { once: true }); return carte.restoreContext();
    }
    boite = D.createElement("div"); boite.id = "geode"; decor.appendChild(boite);
    S.style(S.R + "_site/geode.css", function () { S.script(S.R + "_site/geode.js", partir); });
  },
  sortir: function () {
    clearInterval(tour); E.etat.vedette = null; if (E.geode) E.geode.plein(false); if (a0) window.appliquerAmbiance(a0[0], a0[1]); a0 = null; E.majCouleurs(); // le style suivant retrouve le thème choisi
    var z = D.getElementById("pause"); if (z) z.classList.remove("nue");
    if (boite && E.geode && E.geode.mode === "webgl2") { carte = perte(); if (carte) carte.loseContext(); } // hors de l'accueil, elle ne sert plus
  }
};
})();
