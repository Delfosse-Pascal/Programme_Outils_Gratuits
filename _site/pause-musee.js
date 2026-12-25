/* Écran de pause « musée » : un logiciel par minute, exposé dans un cadre sous un projecteur ; l'heure et la date sont écrites sur le cartel. Des visiteurs passent. */
(function () {
"use strict";
var D = document, S = window.SITE, p = null, scene = null, oeuvre = null, sac = [];
var CSS = "<style>#pause[data-style=musee]{--encre:#17151a;--toile:#e6dfe9}html[data-mode=nuit] #pause[data-style=musee]{--toile:#2b2531}" +
  ".mu-mur{position:absolute;inset:0;background:radial-gradient(ellipse 52vw 62vh at 32vw 40vh,rgba(255,244,224,.62),transparent 72%),var(--toile)}html[data-mode=nuit] .mu-mur{background:radial-gradient(ellipse 48vw 60vh at 32vw 40vh,rgba(255,232,196,.34),transparent 74%),var(--toile)}" +
  ".mu-sol{position:absolute;inset:84vh 0 0;background:repeating-linear-gradient(96deg,rgba(0,0,0,.16) 0 2px,transparent 2px 11vw),linear-gradient(#5d4a3f,#8d7462);box-shadow:0 -1.1vh 0 #f7f2f9,0 -1.4vh 0 #a99fb0}html[data-mode=nuit] .mu-sol{background:repeating-linear-gradient(96deg,rgba(0,0,0,.3) 0 2px,transparent 2px 11vw),linear-gradient(#2a1f1a,#463529);box-shadow:0 -1.1vh 0 #4b4354,0 -1.4vh 0 #17131b}" +
  ".mu-cadre{position:absolute;left:5vw;top:11vh;width:min(50vw,96vh);aspect-ratio:16/10;padding:1.5vmin;background:linear-gradient(135deg,#e2bd68,#8b6420 30%,#f3d995 52%,#7a551a 78%,#d6ad55);box-shadow:0 .4vh .6vh #0006,0 4vh 6vh -1vh #000a}.mu-cadre::before{content:'';position:absolute;inset:1.1vmin;border:.35vmin solid #4d3510}.mu-vue{position:relative;width:100%;height:100%;background:#fbf8fc;overflow:clip;border:1.6vmin solid #fbf8fc}.mu-vue img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:top}.mu-vue>*{animation:mu-vient 1.6s both}.mu-peint{position:absolute;inset:0;background:#17151a;container-type:size}.mu-peint i{position:absolute;left:50%;top:7%;width:26cqw;height:58%;translate:-50%;rotate:9deg;background:linear-gradient(100deg,var(--c1) 50%,var(--c2) 50%);clip-path:polygon(50% 0,100% 24%,86% 100%,14% 100%,0 24%);outline:0}.mu-peint i+i{width:15cqw;height:38%;top:27%;left:33%;rotate:-16deg;filter:brightness(.8)}.mu-peint i+i+i{left:68%;top:31%;height:34%;rotate:24deg}.mu-peint b{position:absolute;inset:auto 0 0;padding:4% 4% 5%;text-align:center;background:#17151a;color:#fdfbfe;font:600 min(9cqw,15cqh)/1 var(--titre);font-stretch:82%}@keyframes mu-vient{from{opacity:0}}" +
  ".mu-passant{position:absolute;bottom:-9vh;left:-24vw;width:22vh;height:52vh;opacity:.86;filter:blur(.35vh);background:center/100% 100% no-repeat url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 236' preserveAspectRatio='none'%3E%3Cpath fill='%230c0a0e' d='M50 3c11 0 18 8 18 20 0 9-4 16-9 20 1 5 4 7 10 9 15 5 21 13 23 30l7 78c1 9-8 11-10 2L80 98l-2 138H22L20 98l-9 64c-2 9-11 7-10-2l7-78c2-17 8-25 23-30 6-2 9-4 10-9-5-4-9-11-9-20C32 11 39 3 50 3z'/%3E%3C/svg%3E\");animation:mu-passe 38s linear infinite var(--r,0s)}@keyframes mu-passe{0%{translate:0 0}50%,to{translate:150vw 0}}" +
  "#pause[data-style=musee] .ps-horloge{inset:auto 3.4vw auto auto;top:20vh;place-content:start;justify-items:start;text-align:left;gap:1vh;box-sizing:border-box;width:max-content;max-width:39vw;padding:3vh 1.8vw;background:#fdfbfe;box-shadow:0 .3vh .5vh #0005,0 1.6vh 2.4vh -.6vh #0007}" +
  "#pause[data-style=musee] :is(.ps-heure,.ps-date){color:#17151a!important}#pause[data-style=musee] .ps-heure{font-size:clamp(3.5rem,min(12vw,30vh),13rem)}#pause[data-style=musee] .ps-date{font-size:clamp(1.1rem,2.2vw,2rem)}" +
  ".mu-titre{display:block;margin-top:1.4vh;padding-top:1.6vh;border-top:2px solid #17151a;color:#17151a;font:600 clamp(1rem,1.5vw,1.5rem)/1.3 var(--ui)}.mu-titre b{display:block;font:600 clamp(1.3rem,2.4vw,2.4rem)/1.1 var(--titre);font-stretch:82%;color:#17151a}" +
  "html.effets-reduits .mu-passant{display:none}@media(prefers-reduced-motion:reduce){#pause .mu-passant{display:none}}" +
  "@media(max-aspect-ratio:11/10){.mu-mur{background:radial-gradient(ellipse 80vw 30vh at 50vw 22vh,rgba(255,240,214,.4),transparent 74%),var(--toile)!important}.mu-cadre{left:8vw;top:7vh;width:min(84vw,60vh)}.mu-sol{top:92vh}#pause[data-style=musee] .ps-horloge{inset:auto auto 11vh 8vw;top:auto;max-width:84vw;padding:2.4vh 5vw}#pause[data-style=musee] .ps-heure{font-size:clamp(3.5rem,min(21vw,20vh),13rem)}}</style>";
window.PAUSES.musee = {
  entrer: function (decor, x) {
    p = x; decor.innerHTML = CSS + '<div class="mu-mur"></div><div class="mu-sol"></div><div class="mu-cadre"><div class="mu-vue"></div></div><i class="mu-passant"></i><i class="mu-passant" style="--r:-15s;height:45vh;width:20vh"></i>'; scene = decor.querySelector(".mu-vue");
    oeuvre = D.createElement("span"); oeuvre.className = "mu-titre"; p.horloge.appendChild(oeuvre);
  },
  minute: function () { // l'œuvre suivante ; la capture entière si elle est là, sinon sa vignette, sinon un cristal peint à ses couleurs (le dépôt public n'a aucune image)
    if (!sac.length) sac = S.tous.map(function (s) { return [Math.random(), s]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
    var s = sac.pop(), im = new Image(), ici = scene; im.alt = "";
    function poser(o) { if (scene !== ici) return; var v = [].slice.call(scene.children); scene.appendChild(o); setTimeout(function () { v.forEach(function (a) { a.remove(); }); }, 1700); }
    function peindre() { var d = D.createElement("div"); d.className = "mu-peint"; d.style.cssText = "--c1:" + s.c1 + ";--c2:" + s.c2; d.innerHTML = "<i></i><i></i><i></i><b>" + S.esc(s.titre) + "</b>"; poser(d); }
    im.onload = function () { poser(im); };
    im.onerror = function () { im.onerror = peindre; im.src = S.affiche(s); }; im.src = S.capture(s);
    oeuvre.innerHTML = "<b>" + S.esc(s.titre) + "</b>" + S.esc(s.usage) + "<br>" + S.esc(S.cats[s.cat].titre);
  },
  sortir: function () { if (oeuvre) oeuvre.remove(); p = scene = oeuvre = null; }
};
})();
