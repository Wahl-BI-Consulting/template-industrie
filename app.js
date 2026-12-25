import "./menu.js";
import { MATIERES, piece, volume, maillage, vue3D } from "./piece.js";
import { dessin, feuille, contourDXF } from "./plan.js";
import { ajustement } from "./normes.js";

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// Au retour arrière, le navigateur ne remet pas d'anciens réglages sous un calcul remis à neuf
for (const c of document.querySelectorAll("form, input:not([autocomplete])")) c.autocomplete = "off";
const calme = matchMedia("(prefers-reduced-motion: reduce)");
const nb = (x, d = 0) => { const [e, f] = Math.abs(x).toFixed(d).split("."); return (x < 0 ? "−" : "") + e.replace(/\B(?=(\d{3})+$)/g, "’") + (f ? "," + f : ""); };
const masse = (g) => (g < 999.5 ? nb(g, g < 10 ? 2 : g < 100 ? 1 : 0) + " g" : nb(g / 1000, g < 1e5 ? 2 : 0) + " kg");
const cm3 = (mm3) => nb(mm3 / 1000, mm3 < 1e5 ? 2 : 1) + " cm³";

/* ---------- Pièce : état et règles de cotes ---------- */
const FORMES = {
  axe: { depart: { L: 190, D: 78, d: 35, e: 14 }, ajust: ["Tolérance de la portée", "d", ["g6", "h6", "k6", "p6"]], cotes: [["L", "Longueur totale", 80, 320], ["D", "Diamètre du collet", 30, 120], ["d", "Diamètre de la portée", 12, 60], ["e", "Épaisseur du collet", 6, 30]] },
  bague: { depart: { L: 64, D: 90, d: 58 }, ajust: ["Tolérance de l’alésage", "d", ["H7"]], cotes: [["L", "Longueur", 20, 160], ["D", "Diamètre extérieur", 30, 160], ["d", "Diamètre intérieur", 14, 144]] },
  buse: { depart: { L: 130, D: 56, col: 12, s: 26 }, ajust: ["Tolérance du col", "col", ["H7"]], cotes: [["L", "Longueur", 60, 220], ["D", "Diamètre du corps", 24, 100], ["col", "Diamètre du col", 2, 60], ["s", "Diamètre de sortie", 6, 78]] },
};
const etat = { forme: "axe", mat: "inox", qte: 50, ajust: { axe: "g6", bague: "H7", buse: "H7" }, k: Object.fromEntries(Object.entries(FORMES).map(([f, x]) => [f, { ...x.depart }])) };

// Après un réglage, les autres cotes s'ajustent pour que la pièce reste usinable. Rend l'explication.
function accorder(cle) {
  const k = etat.k[etat.forme], dit = []; const mettre = (c, v, texte) => { if (k[c] !== v) { k[c] = v; dit.push(texte + " " + v + " mm."); } };
  if (etat.forme === "axe") {
    if (k.D < k.d + 18) cle === "D" ? mettre("d", k.D - 18, "Portée ramenée pour garder 9 mm d’épaulement : Ø") : mettre("D", k.d + 18, "Collet agrandi pour garder 9 mm d’épaulement : Ø");
    const emax = Math.floor(k.L * 0.15); if (k.e > emax) mettre("e", emax, "Collet aminci pour laisser la place à la portée :");
  } else if (etat.forme === "bague") {
    if (k.D < k.d + 16) cle === "D" ? mettre("d", k.D - 16, "Alésage réduit pour garder 8 mm de paroi : Ø") : mettre("D", k.d + 16, "Extérieur agrandi pour garder 8 mm de paroi : Ø");
  } else {
    const smax = Math.floor(k.D * 0.88 - 9), dmin = Math.ceil((k.s + 9) / 0.88);
    if (k.s > smax) cle === "s" ? mettre("D", Math.min(100, dmin), "Corps agrandi pour garder la paroi à la sortie : Ø") : mettre("s", smax, "Sortie réduite pour garder la paroi : Ø");
    const cmax = Math.min(k.s - 2, Math.floor(k.D * 0.68 - 4)); if (k.col > cmax) { if (cle === "col" && k.col + 2 <= Math.floor(k.D * 0.88 - 9) && k.col <= Math.floor(k.D * 0.68 - 4)) mettre("s", k.col + 2, "Sortie agrandie, elle reste plus large que le col : Ø"); else mettre("col", cmax, "Col limité pour rester plus étroit que le corps et la sortie : Ø"); }
  }
  return dit.join(" ");
}

const classe = () => etat.ajust[etat.forme], reference = () => [etat.forme, ...FORMES[etat.forme].cotes.map(([c]) => etat.k[etat.forme][c]), ...(classe() ? [classe()] : [])].join("-");
// Délais indicatifs de l'atelier : [jusqu'à, semaines]
const DELAIS = [[10, 3], [500, 4], [5000, 6], [50000, 8]], delai = (q) => DELAIS.find((l) => q <= l[0]);

/* ---------- Affichage de la pièce ---------- */
const datePlan = () => new Date().toLocaleDateString("fr-CH", { day: "2-digit", month: "2-digit", year: "numeric" });
const plan = $("#plan"), avis = $("#avis"), outil = $("#outil"), cotesBox = $("#cotes"); let P, infos, vif = "", hero = null, iso = null, prete = false;
function reglages() {
  const k = etat.k[etat.forme], [titre, , classes] = FORMES[etat.forme].ajust;
  $("#ajust").innerHTML = `<fieldset class="choix"><legend>${titre}</legend>${[...classes, ""].map((c) => `<label><input type="radio" name="classe" value="${c}"${etat.ajust[etat.forme] === c ? " checked" : ""}><span>${c || "ISO 2768-m"}</span></label>`).join("")}</fieldset>`;
  cotesBox.innerHTML = FORMES[etat.forme].cotes.map(([c, nom, a, b]) => `<div class="cote" data-c="${c}"><label for="c-${c}">${nom}, en mm</label><input type="range" min="${a}" max="${b}" value="${k[c]}" aria-label="${nom}, curseur"><input id="c-${c}" type="number" inputmode="numeric" min="${a}" max="${b}" step="1" value="${k[c]}" aria-describedby="e-${c}"><p class="erreur" id="e-${c}"></p></div>`).join("");
}
function maj() {
  const k = etat.k[etat.forme], m = MATIERES[etat.mat]; P = piece(etat.forme, k);
  const V = volume(P), g = (V / 1000) * m.rho, lu = { D: nb(Math.round(P.Rmax * 2)) + " mm", V: cm3(V), M: masse(g), lot: masse(g * etat.qte), delai: delai(etat.qte)[1] + " semaines" };
  infos = { mat: m.nom, masse: masse(g), lot: masse(g * etat.qte), qte: `${nb(etat.qte)} pièce${etat.qte > 1 ? "s" : ""}`, ref: [etat.forme.toUpperCase(), ...reference().split("-").slice(1)].join("-"), date: datePlan() };
  for (const e of $$("[data-lu]")) e.textContent = lu[e.dataset.lu];
  for (const d of $$(".cote")) { const [r, n] = $$("input", d), v = k[d.dataset.c]; r.value = v; if (document.activeElement !== n || +n.value !== v) n.value = v; r.style.setProperty("--r", ((v - r.min) / (r.max - r.min)) * 100 + "%"); erreur(n, ""); }
  tracer();
  const max = Math.max(...Object.values(MATIERES).map((x) => x.rho));
  for (const li of $$("#barres li")) { const x = MATIERES[li.dataset.m]; $("i", li).style.setProperty("--l", (x.rho / max) * 100 + "%"); $("strong", li).textContent = masse((V / 1000) * x.rho); }
  $("#mat-phrase").textContent = `À volume égal, la masse varie du simple au triple. Voici ce que pèse ${{ axe: "l’axe épaulé", bague: "la bague", buse: "la buse" }[etat.forme]} de ${k.L} mm dessiné${etat.forme === "axe" ? "" : "e"} plus haut.`;
  $("#jointe-txt").textContent = resume();
  if (hero) { for (const v of [hero, iso]) v.mat = etat.mat; clearTimeout(attente3D); forme3D() === posee ? demander() : prete && cout > 20 ? (attente3D = setTimeout(poser, 110)) : poser(); }
  else if (prete) $(".secours").innerHTML = dessin(P, 900, 360, { cotes: false });
}
// Le volume se remaille après le plan ; sur une machine lente, il attend la fin du geste
let attente3D, cout = 0, posee; const forme3D = () => etat.forme + Object.values(etat.k[etat.forme]);
function poser() {
  if (!hero) return; const t = performance.now(), m = maillage(P); for (const v of [hero, iso]) v.charger(P, m); posee = forme3D(); cout = performance.now() - t; cadrer(); demander();
}
const resume = () => `${P.nom}, ${MATIERES[etat.mat].nom}, ${FORMES[etat.forme].cotes.map(([c, n]) => `${n.toLowerCase()} ${etat.k[etat.forme][c]} mm${classe() && c === FORMES[etat.forme].ajust[1] ? " " + classe() : ""}`).join(", ")}, ${infos.qte}`;
// Feuille A4 dès que la place suffit à la lire, vue réduite sinon
const a4 = () => feuille(P, { ajust: classe(), infos });
function tracer() {
  const l = plan.clientWidth, grand = l >= 760; outil.classList.toggle("a4", grand);
  if (l) plan.innerHTML = grand ? feuille(P, { ajust: classe(), vif, infos }) : dessin(P, l, plan.clientHeight, { vif, ajust: classe() });
  const m = $("#mini").getBoundingClientRect(); if (m.width) $("#mini").innerHTML = dessin(P, Math.round(m.width), 150, { cotes: false });
}
function erreur(champ, texte) { champ.toggleAttribute("aria-invalid", !!texte); if (texte) champ.setAttribute("aria-invalid", "true"); const e = document.getElementById(champ.getAttribute("aria-describedby")); if (e && e.textContent !== texte) e.textContent = texte; return !!texte; }
const synchroniser = () => { for (const [n, v] of [["h-forme", etat.forme], ["forme", etat.forme], ["h-mat", etat.mat], ["mat", etat.mat]]) $(`input[name="${n}"][value="${v}"]`).checked = true; };

for (const n of ["h-forme", "forme", "h-mat", "mat"]) for (const i of $$(`input[name="${n}"]`)) i.addEventListener("change", () => {
  if (n.endsWith("forme")) { etat.forme = i.value; vif = ""; avis.textContent = ""; reglages(); ouvrirCoupe(i.value === "buse"); } else etat.mat = i.value;
  synchroniser(); maj();
});
cotesBox.addEventListener("input", (e) => {
  const c = e.target.closest(".cote").dataset.c, n = e.target, v = Number(n.value);
  if (n.type === "number" && (n.value === "" || !Number.isInteger(v) || v < +n.min || v > +n.max)) return erreur(n, `Un nombre entier entre ${n.min} et ${n.max} mm.`);
  etat.k[etat.forme][c] = v; vif = c; avis.textContent = accorder(c); maj();
});
$("#ajust").addEventListener("change", (e) => { etat.ajust[etat.forme] = e.target.value; vif = FORMES[etat.forme].ajust[1]; maj(); });
cotesBox.addEventListener("focusin", (e) => { vif = e.target.closest(".cote").dataset.c; tracer(); });
cotesBox.addEventListener("focusout", (e) => { const n = e.target; if (n.type === "number" && n.hasAttribute("aria-invalid")) { n.value = etat.k[etat.forme][n.closest(".cote").dataset.c]; erreur(n, ""); } });
$("#qte").addEventListener("input", (e) => { const v = Number(e.target.value); if (erreur(e.target, Number.isInteger(v) && v >= 1 && v <= 50000 ? "" : "Une quantité de 1 à 50’000 pièces.")) return; etat.qte = v; maj(); livraisons(); });
outil.addEventListener("submit", (e) => e.preventDefault());

/* ---------- Emporter la pièce : impression, fichier SVG, lien ---------- */
const dit = $("#emporte"), papier = $("#papier"), dire = (t) => { dit.textContent = ""; requestAnimationFrame(() => (dit.textContent = t)); };
document.body.classList.add("imprimable"); document.head.append(Object.assign(document.createElement("style"), { textContent: "@page{size:A4 landscape;margin:0}" }));
addEventListener("beforeprint", () => (papier.innerHTML = a4())); addEventListener("afterprint", () => papier.replaceChildren());
$("#imprimer").addEventListener("click", () => { papier.innerHTML = a4(); print(); });
const enregistrer = (texte, type, ext, mot) => { const u = URL.createObjectURL(new Blob([texte], { type })); Object.assign(document.createElement("a"), { href: u, download: `ostrane-${reference()}.${ext}` }).click(); setTimeout(() => URL.revokeObjectURL(u), 4000); dire(mot); };
$("#svg").addEventListener("click", () => enregistrer('<?xml version="1.0" encoding="UTF-8"?>\n' + a4(), "image/svg+xml", "svg", "Plan enregistré au format A4, à l’échelle."));
$("#dxf").addEventListener("click", () => enregistrer(contourDXF(P), "image/vnd.dxf", "dxf", "Contour enregistré à l’échelle 1:1, en millimètres."));
const ancre = () => `#piece=${etat.forme}-${FORMES[etat.forme].cotes.map(([c]) => etat.k[etat.forme][c]).join("-")}-${classe() || "libre"}-${etat.mat}-${etat.qte}`;
$("#lien").addEventListener("click", async () => {
  history.replaceState(null, "", ancre()); const champ = $("#lien-texte"); let ok = true; try { await navigator.clipboard.writeText(location.href); } catch { ok = false; }
  champ.parentNode.hidden = ok; champ.value = location.href; if (!ok) champ.select(); dire(ok ? "Lien copié. Il rouvre cette pièce avec ses cotes." : "Lien prêt à copier.");
});
const grand = $("#grand"); $("#agrandir").addEventListener("click", () => { $("#grand-plan").innerHTML = a4(); grand.showModal(); }); $("#fermer").addEventListener("click", () => grand.close()); grand.addEventListener("click", (e) => e.target === grand && grand.close());
// Lecture d'un lien : chaque valeur est contrôlée, rien n'est repris tel quel
function ouvrirLien() {
  if (!location.hash.startsWith("#piece=")) return false;
  const [forme, ...v] = location.hash.slice(7).split("-"), F = Object.hasOwn(FORMES, forme) && FORMES[forme], n = F ? F.cotes.length : 0, [cl, mat, q] = v.slice(n), entier = (x, a, b) => /^\d{1,5}$/.test(x) && +x >= a && +x <= b;
  const bon = F && v.length === n + 3 && F.cotes.every(([, , a, b], i) => entier(v[i], a, b)) && (cl === "libre" || F.ajust[2].includes(cl)) && Object.hasOwn(MATIERES, mat) && entier(q, 1, 50000);
  if (bon) { Object.assign(etat, { forme, mat, qte: +q }); etat.ajust[forme] = cl === "libre" ? "" : cl; F.cotes.forEach(([c], i) => (etat.k[forme][c] = +v[i])); $("#qte").value = etat.qte; erreur($("#qte"), ""); }
  const mot = bon ? accorder("") : "Ce lien ne décrit pas une pièce réalisable. La pièce affichée n’a pas changé."; vif = ""; reglages(); synchroniser(); avis.textContent = mot; return true;
}
const montrer = () => { ouvrirCoupe(etat.forme === "buse"); $("#piece").scrollIntoView(); };
addEventListener("hashchange", () => { if (ouvrirLien()) { maj(); livraisons(); montrer(); } });

/* ---------- Pièce en volume ---------- */
const scene = $("#scene"), rep = $("#reperes"), bPause = $("#pause"), bCoupe = $("#coupe"); let pause = calme.matches, vues = new Set(), boucle = 0, av = 0;
// Cadrage de l'accueil : les pièces trapues sont reculées pour laisser la place au titre et aux cotes.
const cadrer = () => { const petit = scene.clientWidth < 701, k = { axe: 1, bague: 0.74, buse: 0.96 }[etat.forme]; Object.assign(hero, petit ? { taille: 1.72 * k, dx: 0.02, dy: 0.02 } : { taille: 1.66 * k, dx: etat.forme === "bague" ? 0.27 : 0.2, dy: -0.1 }); };
const POSE = { yaw: -0.52, pitch: 0.3, roulis: 0.46 };
function ouvrirCoupe(o) { for (const v of [hero, iso]) if (v) v.coupe = o; bCoupe.setAttribute("aria-pressed", o); bCoupe.textContent = o ? "Refermer la pièce" : "Ouvrir la pièce"; if (o && hero) hero.tour = iso.tour = 5.6; demander(); }
function reperer() {
  const f = (z, r) => hero.ecran(z, r).map((x) => +x.toFixed(1)), R = P.Rmax, k = Math.hypot(P.L, 2 * R), W = scene.clientWidth, bas = -(R + k * 0.07), l = (a, b) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}"/>`;
  const c = P.cotes.at(-1), a = f(0, bas), b = f(P.L, bas), q = Math.hypot(b[0] - a[0], b[1] - a[1]); if (q < 90) { rep.innerHTML = ""; return; }
  const u = [(b[0] - a[0]) / q, (b[1] - a[1]) / q], fl = (p, s) => `<path class="fl" d="M${p}l${s * (u[0] * 11 - u[1] * 3.6)} ${s * (u[1] * 11 + u[0] * 3.6)}L${p[0] + s * (u[0] * 11 + u[1] * 3.6)} ${p[1] + s * (u[1] * 11 - u[0] * 3.6)}z"/>`;
  let o = l(f(0, -c.ra - k * 0.012), f(0, bas - k * 0.018)) + l(f(P.L, -c.rb - k * 0.012), f(P.L, bas - k * 0.018)) + l(a, b) + fl(a, 1) + fl(b, -1);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ang = (Math.atan2(u[1], u[0]) * 180) / Math.PI, ret = Math.abs(ang) > 90 ? ang + 180 : ang;
  o += `<text text-anchor="middle" transform="translate(${m}) rotate(${ret.toFixed(1)}) translate(0 20)">${nb(P.L)}</text>`;
  for (const x of P.reperes) { const p = f(x.z, x.r), h = f(x.z, x.r + k * x.h * 0.55), droite = h[0] < W - 90; o += l(p, h) + `<line x1="${h[0]}" y1="${h[1]}" x2="${h[0] + (droite ? 64 : -64)}" y2="${h[1]}"/><circle class="fl" cx="${p[0]}" cy="${p[1]}" r="3"/><text x="${h[0] + (droite ? 6 : -60)}" y="${h[1] - 7}">Ø ${nb(x.t)}</text>`; }
  rep.innerHTML = o;
}
image.lentes = 0;
function image(t) {
  boucle = 0; if (!hero) return; const pas = t - av, dt = Math.min(0.05, pas / 1000 || 0); av = t;
  // Machine lente : le rendu s'allège, puis la rotation s'arrête et la page reste fluide
  if (pas > 75 && pas < 900) image.lentes++; else if (image.lentes) image.lentes--;
  if (image.lentes > 5) { image.lentes = 0; if (hero.finesse > 0.6) { hero.finesse *= 0.7; iso.finesse *= 0.7; } else if (!pause) { hero.finesse = iso.finesse = 0.8; regler(true); } }
  if (!pause) for (const v of [hero, iso]) v.tour += dt * 0.32;
  if (vues.has(scene)) { hero.dessiner(); reperer(); } if (vues.has($(".iso"))) iso.dessiner();
  if (!pause && vues.size && !document.hidden) boucle = requestAnimationFrame(image);
}
function demander() { if (hero && !boucle) boucle = requestAnimationFrame(image); }
function sans3D() { hero = iso = null; scene.classList.remove("vive"); scene.removeAttribute("tabindex"); document.body.classList.add("sans-3d"); $(".scene-actions").hidden = true; rep.innerHTML = ""; $("#vue").hidden = true; if (prete) $(".secours").innerHTML = dessin(P, 900, 360, { cotes: false }); }
outil.hidden = false; $("#jointe").hidden = false;
hero = vue3D($("#vue"), { ...POSE, large: 1.5, perdu: sans3D }); iso = hero && vue3D($("#iso"), { yaw: -0.62, pitch: 0.34, roulis: 0.1, large: 0.92, perdu: sans3D });
if (iso) {
  scene.classList.add("vive"); scene.tabIndex = 0; $(".scene-actions").hidden = false; cadrer(); iso.taille = 1.78; hero.tour = iso.tour = 3.15; // la rainure de clavette se présente au départ
  new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? vues.add(e.target) : vues.delete(e.target); av = performance.now(); demander(); }).observe(scene);
  new IntersectionObserver((es) => { for (const e of es) e.isIntersecting ? vues.add(e.target) : vues.delete(e.target); av = performance.now(); demander(); }).observe($(".iso"));
  document.addEventListener("visibilitychange", demander);
  let prise = null;
  scene.addEventListener("pointerdown", (e) => { if (e.target.closest("button")) return; prise = [e.clientX, e.clientY]; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener("pointermove", (e) => { if (!prise) return; tourner((e.clientX - prise[0]) * 0.007, (e.clientY - prise[1]) * 0.005); prise = [e.clientX, e.clientY]; });
  for (const n of ["pointerup", "pointercancel"]) scene.addEventListener(n, () => (prise = null));
  scene.addEventListener("keydown", (e) => { const d = { ArrowLeft: [-0.14, 0], ArrowRight: [0.14, 0], ArrowUp: [0, -0.12], ArrowDown: [0, 0.12] }[e.key]; if (d && e.target === scene) { e.preventDefault(); tourner(...d); } });
  bPause.addEventListener("click", () => regler(!pause)); bCoupe.addEventListener("click", () => ouvrirCoupe(!hero.coupe));
  $("#recentrer").addEventListener("click", () => { Object.assign(hero, POSE); demander(); });
  regler(pause); vues.add(scene).add($(".iso"));
} else sans3D();
function regler(p) { pause = p; bPause.setAttribute("aria-pressed", p); bPause.textContent = p ? "Reprendre" : "Pause"; av = performance.now(); demander(); }
function tourner(x, y) { hero.yaw += x; hero.pitch = Math.max(-1, Math.min(1.1, hero.pitch + y)); demander(); }
let attente; addEventListener("resize", () => { clearTimeout(attente); attente = setTimeout(() => { if (hero) cadrer(); tracer(); schema(); demander(); }, 60); });

/* ---------- Ajustements ISO 286 ---------- */
let vu = null, anim = 0;
const signe = (x) => (x > 0 ? "+" : "") + nb(x);
function calculer(e) {
  const champ = $("#dia"), cur = $("#dia-c"), arbre = $('input[name="arbre"]:checked').value;
  if (e?.target === cur) champ.value = cur.value;
  const v = Number(champ.value.trim().replace(",", ".") || NaN);
  if (erreur(champ, v >= 1 && v <= 180 ? "" : "Un diamètre de 1 à 180 mm, par exemple 35 ou 12,5.")) return;
  cur.value = Math.round(v); cur.style.setProperty("--r", ((cur.value - cur.min) / (cur.max - cur.min)) * 100 + "%");
  const a = ajustement(v, arbre), mm = (µ) => nb(v + µ / 1000, Math.max(3, (String(v).split(".")[1] || "").length)), nom = `Ø ${nb(v, (String(v).split(".")[1] || "").length)} H7/${arbre}`;
  $("#r-al-i").textContent = mm(0); $("#r-al-s").textContent = mm(a.ES); $("#r-ar").textContent = arbre; $("#r-ar-i").textContent = mm(a.ei); $("#r-ar-s").textContent = mm(a.es);
  $("#aju-dit").textContent = nom + " : " + (a.jeuMin >= 0 ? `toujours du jeu, de ${nb(a.jeuMin)} à ${nb(a.jeuMax)} µm.` : a.jeuMax <= 0 ? `toujours serré, de ${nb(-a.jeuMax)} à ${nb(-a.jeuMin)} µm.` : `selon les pièces, jusqu’à ${nb(a.jeuMax)} µm de jeu ou ${nb(-a.jeuMin)} µm de serrage.`);
  const portable = Number.isInteger(v) && v >= 12 && v <= 60; $("#reporter").hidden = !portable; $("#reporter").textContent = `Porter Ø ${v} ${arbre} sur le plan de l’axe`; $("#reporter-non").hidden = portable;
  const de = vu || { ...a }, t0 = performance.now(); cancelAnimationFrame(anim);
  const pas = (t) => { const f = calme.matches ? 1 : Math.min(1, (t - t0) / 420), q = 1 - (1 - f) ** 3; vu = {}; for (const k in a) vu[k] = de[k] + (a[k] - de[k]) * q; schema(arbre); if (f < 1) anim = requestAnimationFrame(pas); };
  pas(t0);
}
function schema(arbre = $('input[name="arbre"]:checked').value) {
  if (!vu) return; const W = Math.max(300, Math.round($("#schema").clientWidth)), petit = W < 620, H = petit ? 330 : 380, a = vu, y0 = 46, yb = H - 34, k = (yb - y0) / (a.haut - a.bas + 16), Y = (µ) => +(y0 + (a.haut + 8 - µ) * k).toFixed(1);
  const g = petit ? 40 : 56, ec = petit ? 8 : 32, col = petit ? (W - g + ec) / 2 : (W - g + ec) / 3, l = (x1, y1, x2, y2, s) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${s}/>`, noir = 'stroke="#15181C"';
  let o = `<defs><pattern id="ha" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#5B636C"/><path d="M0 0V9" stroke="#2B3037" stroke-width="5"/></pattern><pattern id="hb" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="9" height="9" fill="#F3F5F6"/><path d="M0 0V9" stroke="#9AA2AA" stroke-width="3"/></pattern><pattern id="hc" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#D24600"/><path d="M0 3.5h7" stroke="#fff" stroke-width="1.4"/></pattern></defs>`;
  const dix = a.haut - a.bas > 60 ? 20 : 10; for (let µ = Math.ceil(a.bas / dix) * dix; µ <= a.haut + 6; µ += dix) o += l(g - 6, Y(µ), W, Y(µ), µ ? 'stroke="#C3C8CD"' : noir + ' stroke-width="1.6"') + `<text x="${g - 10}" y="${Y(µ) + 4.5}" text-anchor="end">${signe(µ)}</text>`;
  // Zones de tolérance
  if (!petit) {
    const u = col - ec, b = (u - 14) / 2, zone = (x, s, i, f, n, c) => `<rect x="${x}" y="${Y(s)}" width="${b}" height="${Math.max(1, Y(i) - Y(s))}" fill="${f}" ${noir}/><text x="${x + b / 2}" y="${(Y(s) + Y(i)) / 2 + 5}" text-anchor="middle" style="fill:${c};font-size:16px;font-weight:700;paint-order:stroke;stroke:${c === "#fff" ? "#2B3037" : "#fff"};stroke-width:5px">${n}</text>`;
    o += `<text class="titre" x="${g}" y="20">Zones de tolérance, en µm</text>` + zone(g, a.ES, a.EI, "url(#ha)", "H7", "#fff") + zone(g + b + 14, a.es, a.ei, "url(#hb)", arbre, "#15181C");
  }
  // Deux montages extrêmes : la matière de l'alésage en haut, l'arbre en bas, le jeu ou le serrage entre les deux
  [["Montage le plus libre", a.ES, a.ei], ["Montage le plus serré", a.EI, a.es]].forEach(([titre, al, ar], i) => {
    const x = g + (petit ? i : i + 1) * col, w = col - ec, j = al - ar, ya = Y(al), yr = Y(ar), dit = Math.abs(j) < 0.5 ? "contact, 0 µm" : (j > 0 ? "jeu " : "serrage ") + nb(Math.abs(j)) + " µm";
    o += `<text class="titre" x="${x}" y="20">${petit ? (i ? "Le plus serré" : "Le plus libre") : titre}</text><rect x="${x}" y="${y0 - 14}" width="${w}" height="${Math.max(0, ya - y0 + 14)}" fill="url(#ha)"/><rect x="${x}" y="${yr}" width="${w}" height="${Math.max(0, yb + 10 - yr)}" fill="url(#hb)"/>` + (j < -0.5 ? `<rect x="${x}" y="${yr}" width="${w}" height="${ya - yr}" fill="url(#hc)"/>` : j > 0.5 ? `<rect x="${x}" y="${ya}" width="${w}" height="${yr - ya}" fill="#fff"/>` : "") + l(x, ya, x + w, ya, noir + ' stroke-width="2.4"') + l(x, yr, x + w, yr, noir + ' stroke-width="2.4"');
    const m = (ya + yr) / 2, dedans = Math.abs(yr - ya) > 26; o += `<text x="${x + w / 2}" y="${dedans ? m + 5 : Math.max(ya, yr) + 22}" text-anchor="middle" style="font-size:${petit ? 13 : 15}px;font-weight:700;fill:${j < -0.5 && dedans ? "#fff" : "#15181C"};paint-order:stroke;stroke:${j < -0.5 && dedans ? "#A83800" : "#fff"};stroke-width:5px">${dit}</text>`;
  });
  $("#schema").innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${o}</svg>`;
}
$("#reporter").addEventListener("click", () => {
  etat.forme = "axe"; etat.k.axe.d = Number($("#dia").value.replace(",", ".")); etat.ajust.axe = $('input[name="arbre"]:checked').value; vif = "d"; reglages(); synchroniser(); avis.textContent = accorder("d"); ouvrirCoupe(false); maj();
  $("#piece").scrollIntoView({ behavior: calme.matches ? "auto" : "smooth" }); $("#c-d").focus({ preventScroll: true });
});
$("#iso286").hidden = false; $("#iso286").addEventListener("input", calculer); $("#iso286").addEventListener("submit", (e) => e.preventDefault());

/* ---------- Demande de devis ---------- */
// Jours fériés du canton du Jura : dates fixes, puis Vendredi saint, lundi de Pâques, Ascension, lundi de Pentecôte et Fête-Dieu
function chome(d) {
  const n = d.getFullYear(), a = n % 19, b = Math.floor(n / 100), c = n % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, w = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, q = h + w - 7 * Math.floor((a + 11 * h + 22 * w) / 451) + 114;
  const jour = Math.round((Date.UTC(n, d.getMonth(), d.getDate()) - Date.UTC(n, Math.floor(q / 31) - 1, (q % 31) + 1)) / 864e5);
  return ["1.1", "2.1", "1.5", "23.6", "1.8", "15.8", "1.11", "25.12"].includes(`${d.getDate()}.${d.getMonth() + 1}`) || [-2, 1, 39, 50, 60].includes(jour);
}
// Livraison : lundis à venir, une fois passé le délai de la quantité choisie
function livraisons() {
  const s = $("#f-sem"), choix = s.value, [max, sem] = delai(etat.qte), l = new Date(), f = new Intl.DateTimeFormat("fr-CH", { day: "numeric", month: "long", year: "numeric" }), jour = (d = l) => f.format(d).replace(/^1 /, "1er ");
  l.setHours(12, 0, 0, 0); l.setDate(l.getDate() + 7 * sem); l.setDate(l.getDate() + ((8 - l.getDay()) % 7)); s.length = 1;
  const premier = new Date(l); while (chome(premier)) premier.setDate(premier.getDate() + 1);
  $("#delai-dit").textContent = `Pour ${infos.qte} commandée${etat.qte > 1 ? "s" : ""} aujourd’hui, livraison dès le ${jour(premier)}.`;
  for (let i = 0; i < 8; i++) { s.add(new Option("Semaine du " + jour())); l.setDate(l.getDate() + 7); }
  if ([...s.options].some((o) => o.value === choix)) s.value = choix;
  for (const t of $$("#delais tbody tr")) t.classList.toggle("actif", +t.dataset.max === max);
}
const REGLES = { nom: [(v) => v.trim().length > 1, "Indiquez un nom."], courriel: [(v) => /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v.trim()), "Indiquez un courriel complet, par exemple prenom@societe.ch."], tel: [(v) => !v.trim() || v.replace(/\D/g, "").length >= 9, "Ce numéro semble incomplet."] };
const verifier = (c) => { const r = REGLES[c.name]; return !r || !erreur(c, r[0](c.value) ? "" : r[1]); };
const fd = $("#f-devis"), recap = $("#recap");
fd.addEventListener("focusout", (e) => { if (e.target.value) verifier(e.target); });
fd.addEventListener("input", (e) => { if (e.target.hasAttribute("aria-invalid")) verifier(e.target); });
fd.addEventListener("submit", (e) => {
  e.preventDefault(); const refus = [...fd.elements].filter((c) => !verifier(c)); if (refus.length) { recap.hidden = true; refus[0].focus(); return; }
  const d = Object.fromEntries(new FormData(fd)), lignes = [["Nom", d.nom], ["Société", d.societe], ["Courriel", d.courriel], ["Téléphone", d.tel], ["Pièce", $("#f-piece").checked ? resume() : "à décrire avec le bureau d’études"], ["Masse estimée", $("#f-piece").checked ? masse((volume(P) / 1000) * MATIERES[etat.mat].rho) + " par pièce" : ""], ["Tolérance", d.tolerance], ["Autres quantités", d.quantites], ["Documents", new FormData(fd).getAll("documents").join(", ")], ["Livraison", d.semaine], ["Précisions", d.message]];
  recap.replaceChildren(); const h = document.createElement("h3"), dl = document.createElement("dl"), p = document.createElement("p"), b = document.createElement("button");
  h.textContent = "Récapitulatif de la demande"; for (const [t, v] of lignes) if (v?.trim()) { const a = document.createElement("dt"), c = document.createElement("dd"); a.textContent = t; c.textContent = v.trim(); dl.append(a, c); }
  p.textContent = "Démonstration : rien n’est envoyé."; b.type = "button"; b.className = "bouton"; b.textContent = "Modifier la demande"; b.addEventListener("click", () => { recap.hidden = true; $("#f-nom").focus(); });
  recap.append(h, dl, p, b); recap.hidden = false; recap.focus({ preventScroll: true }); recap.scrollIntoView({ block: "center", behavior: calme.matches ? "auto" : "smooth" });
});

const venu = ouvrirLien(); if (!venu) { reglages(); synchroniser(); } maj(); livraisons(); prete = true; setInterval(() => { if (infos.date !== datePlan()) { maj(); livraisons(); } }, 30000); /* minuit passe */ if (venu) montrer(); calculer(); document.fonts?.ready.then(tracer);
