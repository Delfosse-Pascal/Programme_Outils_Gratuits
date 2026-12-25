/* La grande géode : un cristal par logiciel dans une cavité de roche ouverte (WebGL2, une seule géométrie instanciée, aucun fichier d'image).
   Longueur = poids du fichier, teinte = couleur de sa capture. Trois rangements : par catégorie, par poids, par ressemblance mesurée sur les fiches.
   Chaque catégorie vibre avec une bande du son ; les cristaux mis dans la trousse deviennent citrine. Repli : les catégories en liens. */
(function () {
"use strict";
var D = document, S = window.SITE, E = window.EFFETS || {}, z = D.getElementById("geode"); if (!z || !S || !(window.MODULES || {}).geode) return;
var T = S.tous, N = T.length, CATS = S.cats, TAU = 6.2831853, et = E.etat || { bandes: new Float32Array(16), niveau: 0, couleurs: function () { return ["#a04fe0", "#8a8790", "#5b5560"]; } };
var RANGS = [["categories", "Par catégorie"], ["poids", "Par poids"], ["ressemblance", "Par ressemblance"]];
function rien() {}
var api = E.geode = { mode: "attente", rangement: "categories", images: 0, choisi: function () { return ordre[sel]; }, ranger: rien, eclairer: rien, aller: rien, plein: rien, viser: function () { return -1; } };

/* Les places sur le disque et l'ordre des flèches, pour chaque rangement */
var lourds = T.map(function (s) { return s.i; }).sort(function (a, b) { return T[b].poids - T[a].poids || a - b; }), PLACES = { categories: T.map(function (s) { return [s.gx, s.gy]; }), ressemblance: T.map(function (s) { return [s.x, s.y]; }), poids: [] }, ORDRES = { categories: T.map(function (s) { return s.i; }), poids: lourds };
lourds.forEach(function (i, k) { var r = Math.sqrt((k + 0.5) / N) * 0.985, a = k * 2.399963; PLACES.poids[i] = [r * Math.cos(a), r * Math.sin(a)]; });
ORDRES.ressemblance = (function () { var reste = T.slice(1), l = [0], c = T[0], k, j; function d(s) { return Math.pow(s.x - c.x, 2) + Math.pow(s.y - c.y, 2); } while (reste.length) { for (j = k = 0; j < reste.length; j++) if (d(reste[j]) < d(reste[k])) k = j; c = reste.splice(k, 1)[0]; l.push(c.i); } return l; })();
var ordre = ORDRES.categories, sel = 0, survole = -1, cat = -1;

function mq(q) { return !!(window.matchMedia && matchMedia(q).matches); }
function repli(raison) {
  api.mode = "grille"; api.raison = raison; z.classList.add("repli"); z.classList.remove("plein");
  z.innerHTML = '<ul class="mots">' + CATS.map(function (c) { return '<li><a class="mini" href="' + S.esc(S.lien(c)) + '">' + S.esc(c.titre) + " <small>" + c.l.length + "</small></a></li>"; }).join("") + "</ul>";
}
if (mq("(forced-colors: active)") || (window.CAPACITES && !CAPACITES.webgl2)) return repli("WebGL2 absent ou couleurs forcées");

z.innerHTML = '<div class="gd-haut"><div class="filtres" role="group" aria-label="Rangement des cristaux">' + RANGS.map(function (r, k) { return '<button type="button" class="filtre" data-r="' + r[0] + '" aria-pressed="' + !k + '">' + r[1] + "</button>"; }).join("") + "</div></div>" +
  '<canvas tabindex="0" role="application" aria-label="La grande géode, ' + N + ' cristaux. Flèches : passer d’un logiciel à l’autre. Entrée : ouvrir sa fiche." aria-describedby="gd-dit"></canvas>' +
  '<div class="gd-bas"><label class="champ">Éclairer <select id="gd-cat"><option value="-1">toute la géode</option>' + CATS.map(function (c) { return '<option value="' + c.k + '">' + S.esc(c.titre) + "</option>"; }).join("") + '</select></label><button type="button" class="mini" id="gd-pause" aria-pressed="false">❚❚ Arrêter la rotation</button></div>' +
  '<p class="gd-fiche"><b></b><span></span><a class="bouton">Ouvrir</a></p><p id="gd-dit" class="visuellement-cache" aria-live="polite"></p><div class="gd-heure" aria-hidden="true"></div>';
var cv = z.querySelector("canvas"), fiche = z.querySelector(".gd-fiche"), lien = fiche.querySelector("a"), dit = z.querySelector("#gd-dit"), heure = z.querySelector(".gd-heure"), pause = z.querySelector("#gd-pause"), choix = z.querySelector("#gd-cat"), gl = null;
try { gl = cv.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: "low-power" }); } catch (e) { gl = null; }
if (!gl || !E.lumiere) return repli("contexte WebGL2 refusé");

var L = "#version 300 es\nprecision highp float;uniform mat3 rot;uniform vec3 vue;uniform float temps,niveau,bandes[16];uniform vec3 c1,c2,c3;", CREUX = 0.62, LOIN = 5.2;
var FIN = "vec4 cadre(vec3 w){w=rot*w;float q=" + LOIN.toFixed(1) + "-w.z;return vec4(w.x*vue.x,w.y*vue.y+vue.z*q,1.0225*q-2.0225,q);}";
// un prisme à six pans et sa pointe ; A : pied et longueur, B : direction, tour et largeur, C : teinte et éclat (négatif : citrine)
var VS = L + "layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 A;layout(location=3) in vec4 B;layout(location=4) in vec4 C;out vec3 nm,mo;out float h;flat out vec4 tc;" + FIN +
  "void main(){vec3 d=vec3(B.xy,sqrt(max(0.,1.-dot(B.xy,B.xy)))),u=normalize(cross(vec3(.13,.97,.21),d)),v=cross(d,u);float c=cos(B.z),s=sin(B.z);mat3 R=mat3(u*c+v*s,v*c-u*s,d);vec3 q=vec3(p.xy*B.w,p.z>.99?A.w:p.z>.5?A.w-B.w*1.5:0.),w=A.xyz+R*q;nm=rot*(R*n);mo=rot*w;h=p.z>.5?q.z/A.w:0.;tc=C;gl_Position=cadre(w);}";
var FS = L + "in vec3 nm,mo;in float h;flat in vec4 tc;out vec4 o;void main(){vec3 n=normalize(nm),v=normalize(vec3(0.,0.," + LOIN.toFixed(1) + ")-mo),l=normalize(vec3(-.5,.75,.75));float e=abs(tc.w),d=max(dot(n,l),0.),r=pow(1.-max(dot(n,v),0.),2.),sp=pow(max(dot(reflect(-l,n),v),0.),22.);" +
  "vec3 t=tc.w<0.?vec3(1.,.74,.27):mix(tc.rgb*tc.rgb,c1,.46),c=t*(.10+.62*d+.34*h)*(.42+.78*e)+t*pow(h,2.)*.34*e+mix(t,vec3(1.),.45)*(sp*.55+r*.26)*(.35+.65*e);o=vec4(c,1.);}";
// la roche : cavité tapissée de grains, puis la tranche polie dont les anneaux d'agate suivent les seize bandes
var VR = L + "layout(location=0) in vec2 p;out vec2 q;out vec3 mo;" + FIN + "void main(){float r=p.x,b=.5+.27*sin(p.y*3.+1.)+.16*sin(p.y*7.+2.)+.12*sin(p.y*13.);float R=r<=1.?r*1.05:1.05+(r-1.)*(.88+.34*b);vec3 w=vec3(cos(p.y)*R,sin(p.y)*R,r<=1.?" + CREUX.toFixed(2) + "*(r*r-1.):r>1.35?-(r-1.35)*3.4:0.);q=p;mo=rot*w;gl_Position=cadre(w);}";
var FR = L + "in vec2 q;in vec3 mo;out vec4 o;" + E.lumiere.BRUIT + "void main(){vec2 u=vec2(cos(q.y),sin(q.y))*q.x;vec3 N=vec3(.09,.082,.102),c;if(q.x<=1.){float g=bruit(u*46.),h=bruit(u*17.);c=mix(N*.7,c1*.42,g*g*(.35+.5*q.x))+vec3(.9,.8,1.)*smoothstep(.93,1.,g)*.28*(.5+niveau)+c1*.10*(1.-q.x)*(1.+niveau*2.);c*=.62+.5*h;}" +
  "else{float n=bruit(u*3.1),k=(q.x-1.)/.35*9.+n*1.5-.4,i=clamp(floor(k),0.,15.),f=fract(k),b=bandes[int(i)],x=mod(i,4.);vec3 a=x<1.?vec3(.90,.85,.95):x<2.?c1*.72:x<3.?mix(c1,vec3(.95,.9,1.),.55):c3*.72+.05;c=a*(.46+.12*sin(k*19.)+.62*b);c=mix(c,vec3(.27,.25,.29)*(.6+.5*bruit(u*22.)),smoothstep(7.2,8.,k));if(q.x>1.35)c=vec3(.20,.185,.215)*(.35+.6*bruit(u*14.));}" +
  "o=vec4(c,1.);}";
var P, Q, vao, vaoR, nR = 0, tampon, inst = new Float32Array(N * 12);
function attribut(k, taille, pas, debut, div) { gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, taille, gl.FLOAT, false, pas, debut); if (div) gl.vertexAttribDivisor(k, 1); }
function monter() {
  P = E.lumiere.programme(gl, VS, FS); Q = E.lumiere.programme(gl, VR, FR); var f = [], g = [], k, j, a, b, m;
  for (k = 0; k < 6; k++) { a = k / 6 * TAU; b = (k + 1) / 6 * TAU; m = (a + b) / 2; var A0 = [Math.cos(a), Math.sin(a)], B0 = [Math.cos(b), Math.sin(b)], nx = Math.cos(m), ny = Math.sin(m);
    [[A0, 0], [B0, 0], [B0, 0.8], [A0, 0], [B0, 0.8], [A0, 0.8]].forEach(function (v) { f.push(v[0][0], v[0][1], v[1], nx, ny, 0); }); [[A0, 0.8], [B0, 0.8], [[0, 0], 1]].forEach(function (v) { f.push(v[0][0], v[0][1], v[1], nx * 0.87, ny * 0.87, 0.5); }); }
  vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(f), gl.STATIC_DRAW); attribut(0, 3, 24, 0); attribut(1, 3, 24, 12);
  tampon = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferData(gl.ARRAY_BUFFER, inst.byteLength, gl.DYNAMIC_DRAW); [2, 3, 4].forEach(function (n) { attribut(n, 4, 48, (n - 2) * 16, true); });
  var ray = [0, 0.15, 0.3, 0.45, 0.6, 0.72, 0.83, 0.92, 1, 1.001, 1.12, 1.24, 1.35, 1.44];
  for (j = 0; j < ray.length - 1; j++) for (k = 0; k < 96; k++) { a = k / 96 * TAU; b = (k + 1) / 96 * TAU; g.push(ray[j], a, ray[j + 1], a, ray[j + 1], b, ray[j], a, ray[j + 1], b, ray[j], b); }
  nR = g.length / 2; vaoR = gl.createVertexArray(); gl.bindVertexArray(vaoR); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g), gl.STATIC_DRAW); attribut(0, 2, 8, 0); gl.bindVertexArray(null); gl.enable(gl.DEPTH_TEST);
}
try { monter(); } catch (e) { console.warn("geode.js : shader refusé", e.message); return repli("shader refusé"); }
api.mode = "webgl2";

/* Chaque cristal glisse vers sa place, pousse et s'éclaire à son allure */
var etats = T.map(function (s) { var p = PLACES.categories[s.i]; return [p[0], p[1], 0, 0.5]; }), teintes = T.map(function (s) { return S.hexRgb(S.lumineux(s.c1)).map(function (v) { return v / 255; }); }), chauds = {};
var tour = 0, elan = 0, penche = -0.42, lacet = 0.1, pencheV = penche, lacetV = lacet, rot = new Float32Array(9), vueU = [1, 1, 0], souris = null, tenue = null, plein = false, raf = 0, avant = 0, vue = false, agite = 0, W = 0, H = 0, bouge = S.lire("rotation") !== "arretee";
function matrice() { // Rx(penche) · Ry(lacet) · Rz(tour), rangée en colonnes
  var c = Math.cos(tour), s = Math.sin(tour), cy = Math.cos(lacetV), sy = Math.sin(lacetV), cx = Math.cos(pencheV), sx = Math.sin(pencheV);
  rot.set([cy * c, cx * s + sx * sy * c, sx * s - cx * sy * c, -cy * s, cx * c - sx * sy * s, sx * c + cx * sy * s, sy, -sx * cy, cx * cy]);
}
function ecran(x, y, w) { var X = rot[0] * x + rot[3] * y + rot[6] * w, Y = rot[1] * x + rot[4] * y + rot[7] * w, Z = rot[2] * x + rot[5] * y + rot[8] * w, q = LOIN - Z; return [(X * vueU[0] / q + 1) / 2, (1 - Y * vueU[1] / q - vueU[2]) / 2, q]; }
function pointe(i) { var o = i * 12, bx = inst[o + 4], by = inst[o + 5], bz = Math.sqrt(Math.max(0, 1 - bx * bx - by * by)), l = inst[o + 3]; return [inst[o] + bx * l, inst[o + 1] + by * l, inst[o + 2] + bz * l]; }
function viser(cx, cy) { // le cristal dont l'axe passe le plus près du point, le plus proche de l'œil d'abord
  var r = cv.getBoundingClientRect(), x = cx - r.left, y = cy - r.top, best = -1, bd = 1e9;
  for (var i = 0; i < N; i++) {
    var o = i * 12, a = ecran(inst[o], inst[o + 1], inst[o + 2]), p = pointe(i), b = ecran(p[0], p[1], p[2]), ax = a[0] * r.width, ay = a[1] * r.height, dx = b[0] * r.width - ax, dy = b[1] * r.height - ay, u = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 0.01))), d = Math.hypot(x - ax - dx * u, y - ay - dy * u), w = inst[o + 7] * vueU[1] / a[2] * r.height / 2 + 2;
    if (d < w && b[2] - u * 0.2 < bd) { bd = b[2] - u * 0.2; best = i; }
  }
  return best;
}
api.viser = viser; api.centre = function (i) { var r = cv.getBoundingClientRect(), p = pointe(i), o = i * 12, e = ecran((inst[o] + p[0]) / 2, (inst[o + 1] + p[1]) / 2, (inst[o + 2] + p[2]) / 2); return [r.left + e[0] * r.width, r.top + e[1] * r.height]; };
function taille() { var d = Math.min(window.devicePixelRatio || 1, (E.palier || 0) >= 1 ? 1 : 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (w !== W || h !== H) { cv.width = W = w; cv.height = H = h; } }
function peindre(now) {
  var dt = Math.min(0.05, (now - avant) / 1000) || 0.016, net = S.reduit(), reste = 0, pl = PLACES[api.rangement], i, j; avant = now;
  if (!tenue) { tour += elan * dt; elan *= Math.exp(-dt * 3); if (Math.abs(elan) < 0.01) elan = 0; if (tourneSeule() && survole < 0) tour += dt * (plein ? 0.12 : 0.05); }
  if (plein && !net && now - (peindre.t || 0) > 9000) { peindre.t = now; cat = (cat + 1) % CATS.length; }
  var vp = penche + (souris && !tenue ? souris[1] * 0.10 : 0), vl = lacet + (souris && !tenue ? souris[0] * 0.14 : 0), dx = net ? 1 : Math.min(1, dt * 5); reste += Math.abs(vp - pencheV) + Math.abs(vl - lacetV); pencheV += (vp - pencheV) * dx; lacetV += (vl - lacetV) * dx;
  for (i = 0; i < N; i++) {
    var s = T[i], p = etats[i], q = pl[i], v = net ? 1 : 1 - Math.exp(-dt * (3 + (i * 7 % 10) * 0.35)), vif = i === survole || (survole < 0 && i === ordre[sel] && choisir.fait), b = net ? 0 : et.bandes[s.cat % 16], lon = (0.16 + 0.5 * s.grandeur) * (1 + 0.55 * b) * (vif ? 1.28 : 1) * (cat >= 0 && s.cat !== cat ? 0.55 : 1), ecl = vif ? 1.5 : (cat < 0 ? 0.55 : s.cat === cat ? 1.1 : 0.12) + 0.6 * b;
    var but = [q[0], q[1], lon, ecl]; for (j = 0; j < 4; j++) { var e = but[j] - p[j]; p[j] += e * v; reste += Math.abs(e); }
    var r2 = p[0] * p[0] + p[1] * p[1], hx = Math.sin(i * 12.9) * 0.16, hy = Math.cos(i * 7.7) * 0.16, nx = -p[0] * 0.42 + hx, ny = -p[1] * 0.42 + hy, m = Math.hypot(nx, ny, 1), o = i * 12;
    inst[o] = p[0]; inst[o + 1] = p[1]; inst[o + 2] = CREUX * (r2 - 1) - 0.02; inst[o + 3] = p[2]; inst[o + 4] = nx / m; inst[o + 5] = ny / m; inst[o + 6] = i * 1.7; inst[o + 7] = 0.027 + 0.021 * s.grandeur; inst[o + 8] = teintes[i][0]; inst[o + 9] = teintes[i][1]; inst[o + 10] = teintes[i][2]; inst[o + 11] = chauds[i] ? -Math.max(0.5, p[3]) : p[3];
  }
  taille(); matrice(); var asp = W / Math.max(1, H), f = asp < 1.18 ? 3.1 * asp : 3.66; if (plein) f *= 1.05; vueU = [f / asp, f, 0]; var cs = et.couleurs().map(function (h) { return S.hexRgb(S.lumineux(h)).map(function (x) { return x / 255; }); });
  gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  [[Q, vaoR], [P, vao]].forEach(function (x, k) {
    gl.useProgram(x[0].pg); gl.bindVertexArray(x[1]); gl.uniformMatrix3fv(gl.getUniformLocation(x[0].pg, "rot"), false, rot); x[0].poser({ vue: vueU, temps: [now / 1000], niveau: [et.niveau || 0], bandes: et.bandes, c1: cs[0], c2: cs[1], c3: cs[2] || cs[1] });
    if (!k) gl.drawArrays(gl.TRIANGLES, 0, nR); else { gl.bindBuffer(gl.ARRAY_BUFFER, tampon); gl.bufferSubData(gl.ARRAY_BUFFER, 0, inst); gl.drawArraysInstanced(gl.TRIANGLES, 0, 54, N); }
  });
  gl.bindVertexArray(null); api.images++; return reste;
}
function tourneSeule() { return (bouge || plein) && !S.reduit() && (E.palier || 0) < 2 && !D.querySelector("dialog[open]"); }
function boucle(now) { raf = 0; if (!vue || D.hidden || api.mode !== "webgl2") return; if (plein && now - avant < 30) { raf = requestAnimationFrame(boucle); return; } if (peindre(now) > 0.03) agite = now; if (tenue || elan || et.niveau || tourneSeule() || now - agite < 200) raf = requestAnimationFrame(boucle); }
function lancer() { agite = performance.now(); if (!raf && vue && api.mode === "webgl2") { avant = agite; raf = requestAnimationFrame(boucle); } }
api.tourne = function () { return !!raf; }; api.tour = function () { return tour; };

function montrer(i, dire) {
  var s = T[i]; fiche.querySelector("b").textContent = s.titre; fiche.querySelector("span").textContent = s.usage + " · " + S.fiche(s); lien.href = S.lien(s); lien.setAttribute("aria-label", "Ouvrir la fiche de " + s.titre); fiche.setAttribute("data-i", i);
  clearTimeout(montrer.t); if (dire) montrer.t = setTimeout(function () { dit.textContent = s.titre + ", " + s.usage + ", " + S.fiche(s); }, 400);
}
function choisir(n) { sel = ((n % N) + N) % N; choisir.fait = true; survole = -1; montrer(ordre[sel], true); lancer(); }
api.aller = choisir;
api.ranger = function (r) { if (!ORDRES[r]) return; var k = ordre[sel]; api.rangement = r; ordre = ORDRES[r]; sel = ordre.indexOf(k); z.querySelectorAll("[data-r]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.getAttribute("data-r") === r)); }); lancer(); };
api.eclairer = function (c) { cat = c; choix.value = c; if (c >= 0) { sel = ordre.indexOf(CATS[c].l[0]); choisir.fait = false; montrer(CATS[c].l[0], false); dit.textContent = CATS[c].titre + ", " + CATS[c].l.length + " logiciels éclairés"; } lancer(); };
var horloge = 0, avantVeille = null;
api.plein = function (v) {
  if (v && api.mode !== "webgl2") return; plein = !!v; z.classList.toggle("plein", plein); clearInterval(horloge); survole = -1; choisir.fait = false; peindre.t = 0;
  function dire() { var d = new Date(); heure.textContent = d.getHours() + "\xa0h\xa0" + ("0" + d.getMinutes()).slice(-2); }
  if (plein) { avantVeille = [cat, api.rangement]; api.ranger("categories"); dire(); horloge = setInterval(dire, 1000); vue = true; } else if (avantVeille) { cat = avantVeille[0]; api.ranger(avantVeille[1]); avantVeille = null; } lancer();
};
z.addEventListener("click", function (e) { var b = e.target.closest("[data-r]"); if (b) api.ranger(b.getAttribute("data-r")); });
choix.addEventListener("change", function () { api.eclairer(+choix.value); });
function direPause() { pause.textContent = bouge ? "❚❚ Arrêter la rotation" : "▶ Relancer la rotation"; pause.setAttribute("aria-pressed", String(!bouge)); pause.hidden = S.reduit(); }
pause.addEventListener("click", function () { bouge = !bouge; S.ecrire("rotation", bouge ? "vive" : "arretee"); direPause(); lancer(); }); direPause();
cv.addEventListener("keydown", function (e) {
  if (e.key === "Enter") { e.preventDefault(); S.voir(T[ordre[sel]]); return; }
  var p = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 10, PageUp: -10 }[e.key]; if (e.key === "Home") p = -sel; if (e.key === "End") p = N - 1 - sel; if (p == null) return; e.preventDefault(); choisir(choisir.fait ? sel + p : sel);
});
/* Tirer fait tourner la pierre ; un clic ouvre le cristal visé ; au doigt, le premier appui le désigne */
cv.addEventListener("pointerdown", function (e) { if (e.button) return; tenue = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp }; elan = 0; cv.setPointerCapture(e.pointerId); lancer(); });
cv.addEventListener("pointermove", function (e) {
  var r = cv.getBoundingClientRect(); souris = e.pointerType === "touch" ? null : [(e.clientX - r.left) / r.width * 2 - 1, (e.clientY - r.top) / r.height * 2 - 1];
  if (tenue) { // la pierre suit la main autour de son centre
    var cx = r.left + r.width / 2, cy = r.top + r.height / 2, d = Math.atan2(tenue.y - cy, tenue.x - cx) - Math.atan2(e.clientY - cy, e.clientX - cx), dt = Math.max(1, e.timeStamp - tenue.t) / 1000; d -= Math.round(d / TAU) * TAU; if (Math.hypot(e.clientX - cx, e.clientY - cy) < 24) d = 0;
    tour += d; elan = Math.max(-5, Math.min(5, elan * 0.6 + d / dt * 0.4)); tenue.x = e.clientX; tenue.y = e.clientY; tenue.t = e.timeStamp;
  } else { var k = viser(e.clientX, e.clientY); if (k !== survole) { survole = k; if (k >= 0) { cv.setAttribute("data-i", k); cv.removeAttribute("data-curseur"); montrer(k, false); sel = ordre.indexOf(k); } else { cv.removeAttribute("data-i"); cv.setAttribute("data-curseur", "↻ Tourner la pierre"); } } }
  lancer();
});
function lacher(e) {
  if (!tenue) return; var clic = Math.hypot(e.clientX - tenue.x0, e.clientY - tenue.y0) < 6; tenue = null; if (S.reduit()) elan = 0;
  if (clic && e.type === "pointerup") { elan = 0; var k = viser(e.clientX, e.clientY); if (k >= 0) { if (e.pointerType === "touch" && !(choisir.fait && ordre[sel] === k)) choisir(ordre.indexOf(k)); else S.voir(T[k]); } } lancer();
}
cv.addEventListener("pointerup", lacher); cv.addEventListener("pointercancel", lacher);
cv.addEventListener("pointerleave", function () { souris = null; survole = -1; cv.removeAttribute("data-i"); cv.setAttribute("data-curseur", "↻ Tourner la pierre"); lancer(); });
function chauffer() { chauds = {}; S.trousse().forEach(function (s) { chauds[s.i] = true; }); lancer(); } D.addEventListener("trousse", chauffer);
["palier", "ambiance", "visibilitychange", "son"].forEach(function (n) { D.addEventListener(n, lancer); }); addEventListener("resize", lancer); D.addEventListener("close", lancer, true); /* une fenêtre fermée : la rotation reprend */ addEventListener("storage", function (e) { if (e.key === "piste" || e.key === "lecture") lancer(); }); // une musique joue ailleurs : la géode suit
cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); cancelAnimationFrame(raf); raf = 0; api.mode = "perdu"; });
cv.addEventListener("webglcontextrestored", function () { try { monter(); api.mode = "webgl2"; lancer(); } catch (e) { repli("restauration impossible"); } });
new IntersectionObserver(function (es) { vue = es[0].isIntersecting || plein; if (vue) lancer(); }, { rootMargin: "80px" }).observe(z);
sel = ordre.indexOf(E.duJour ? S.logiciel(E.duJour.id).i : 0); montrer(ordre[sel], false); chauffer();
})();
