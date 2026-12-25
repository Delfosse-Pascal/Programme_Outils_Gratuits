/* Écran de pause « stèle » : une dalle de roche où un burin d'or regrave l'heure à chaque minute, à la lueur d'une lampe qui passe. SVG et CSS seulement. */
(function () {
"use strict";
var D = document, S = window.SITE, burin = null, H = null;
var CSS = "<style>#pause[data-style=stele]{--encre:#f5edfb;--toile:#0f0d12}" +
  ".st-dalle{position:absolute;inset:5vh 4vw 5vh 3vw;background:#2a2530;clip-path:polygon(0 4%,3% 0,38% 1.6%,71% 0,97% 1%,100% 6%,99% 47%,100% 92%,96% 100%,64% 98.6%,29% 100%,2% 99%,.6% 61%)}.st-dalle svg{position:absolute;inset:0;width:100%;height:100%}" +
  ".st-lampe{position:absolute;inset:-30%;background:radial-gradient(circle at 50% 50%,rgba(255,206,107,.2),rgba(255,206,107,.06) 22%,transparent 42%);animation:st-lampe 46s ease-in-out infinite}@keyframes st-lampe{0%,to{translate:-34% -16%}35%{translate:22% 10%}65%{translate:30% -20%}}" +
  ".st-noms{position:absolute;left:7vw;right:8vw;bottom:9vh;margin:0;columns:4 13rem;column-gap:2.4vw;font:600 clamp(.72rem,1.05vw,1.05rem)/1.65 var(--titre);font-stretch:82%;color:#d8cbe4;text-shadow:0 -1px 0 #000;list-style:none;padding:0}" +
  "#pause[data-style=stele] .ps-horloge{place-content:start;justify-items:start;text-align:left;padding:13vh 0 0 7vw;gap:1.6vh}" +
  "#pause[data-style=stele] .ps-heure{font-size:clamp(3.5rem,min(28vw,43vh),30rem);text-shadow:0 -2px 1px #000,0 2px 1px rgba(255,255,255,.08)}" +
  "#pause[data-style=stele] .ps-heure::after{content:attr(data-t);position:absolute;inset:0;color:#ffce6b;text-shadow:0 -3px 2px #000,0 2px 1px rgba(255,255,255,.08);animation:st-or 14s linear both}@keyframes st-or{from{clip-path:inset(-10% 100% -10% 0)}to{clip-path:inset(-10% -4% -10% 0)}}" +
  "#pause[data-style=stele] .ps-date{padding-top:1.4vh;border-top:3px solid #ffce6b;text-shadow:0 -1px 1px #000}" +
  ".st-burin{position:absolute;top:6%;left:0;width:.34em;height:.62em;translate:-6% -34%;overflow:visible;animation:st-avance 14s linear both,st-frappe .42s cubic-bezier(.3,0,.9,.4) 33;transform-origin:0 100%}@keyframes st-avance{0%{left:0;top:-20%}25%{top:40%}50%{top:-10%}75%{top:42%}94%{left:100%;top:0;opacity:1}to{left:100%;top:-20%;opacity:0}}@keyframes st-frappe{0%{transform:none}70%{transform:translate(.05em,-.05em)}to{transform:none}}" +
  ".st-eclat{position:absolute;left:0;bottom:0;width:.028em;height:.028em;background:#f5edfb;clip-path:polygon(50% 0,100% 100%,0 70%);animation:st-tombe 1.3s ease-in infinite 0s}@keyframes st-tombe{from{transform:none;opacity:1}to{transform:translate(calc(var(--x)*.6),.3em) rotate(400deg);opacity:0}}" +
  "html.effets-reduits .st-burin{display:none}@media(prefers-reduced-motion:reduce){#pause .st-burin{display:none}}@media(max-width:760px){.st-noms{columns:2;bottom:8vh}}@media(max-width:760px) and (max-height:640px){.st-noms{display:none}}</style>";
window.PAUSES.stele = {
  entrer: function (decor, p) {
    H = p.heure;
    decor.innerHTML = CSS + '<div class="st-dalle"><svg aria-hidden="true"><filter id="st-roc" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".011 .019" numOctaves="5" seed="32"/><feDiffuseLighting surfaceScale="5" lighting-color="#4d4456"><feDistantLight azimuth="235" elevation="48"/></feDiffuseLighting></filter><rect width="100%" height="100%" filter="url(#st-roc)"/></svg><div class="st-lampe"></div></div>' +
      '<ul class="st-noms">' + S.cats.map(function (c) { return "<li>" + S.esc(c.titre) + "</li>"; }).join("") + "</ul>";
    var e = ""; for (var i = 0; i < 9; i++) e += '<i class="st-eclat" style="--x:' + ((i * 37 % 100) / 100 - 0.5).toFixed(2) + "em;animation-delay:-" + (i * 0.29).toFixed(2) + 's"></i>';
    burin = D.createElement("span"); burin.className = "st-burin";
    burin.innerHTML = '<svg viewBox="0 0 34 62" width="100%" height="100%" style="overflow:visible"><g stroke="#0f0d12" stroke-width=".8" stroke-linejoin="round"><path d="M0 62 5 46l9 7z" fill="#f5edfb"/><path d="M5 46 39-8l5 3.4L10 50z" fill="#c9c3d0"/><path d="M10 50 44-4.6l5 3.4L14 53z" fill="#6f6a78"/><path d="M36-9c2-4 5-6 8-4l9 6c3 2 2 5-1 8z" fill="#4a4552"/></g></svg>' + e;
  },
  minute: function (t) { H.setAttribute("data-t", t); H.appendChild(burin); H.getAnimations({ subtree: true }).forEach(function (a) { if (a.animationName === "st-or") { a.cancel(); a.play(); } }); }, // le texte vient de changer : la gravure reprend au début,
  sortir: function () { if (H) H.removeAttribute("data-t"); if (burin) burin.remove(); burin = H = null; }
};
})();
