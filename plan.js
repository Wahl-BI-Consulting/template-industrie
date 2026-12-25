// Dessin technique des pièces, en premier dièdre : feuille A4 en millimètres (écran, impression, SVG) et vue réduite.
import { tranches } from "./piece.js";
import { ecarts } from "./normes.js";

const nf = (x) => String(+x.toFixed(3)).replace(".", ",").replace("-", "−"), v = (x) => +x.toFixed(2);
const F = 4, larg = (t, f = F) => t.length * 0.6 * f; // JetBrains Mono : chasse de 0,6
const ecart = (µ, n = 3) => (µ ? (µ > 0 ? "+" : "−") + Math.abs(µ / 1000).toFixed(n).replace(".", ",") : "0"), tol = (D, c) => (c ? ecarts(D, c).map((x) => ecart(x)) : null);
let numero = 0;

/* ---------- Tracés de base (mm sur la feuille) ---------- */
const li = (x1, y1, x2, y2, k = "f") => `<path class="${k}" d="M${v(x1)} ${v(y1)}L${v(x2)} ${v(y2)}"/>`;
const po = (p, k, ferme) => `<path class="${k}" d="M${p.map((q) => v(q[0]) + " " + v(q[1])).join("L")}${ferme ? "Z" : ""}"/>`;
const ce = (x, y, r, k) => `<circle class="${k}" cx="${v(x)}" cy="${v(y)}" r="${v(r)}"/>`;
const tx = (x, y, t, a = "middle", f = F, k = "") => `<text class="${k}" x="${v(x)}" y="${v(y)}" font-size="${f}" text-anchor="${a}">${t}</text>`;
const fleche = (x, y, a, l = 2.8) => { const c = Math.cos(a), s = Math.sin(a), e = 0.5; return `<path class="n" d="M${v(x)} ${v(y)}L${v(x - l * c - e * s)} ${v(y - l * s + e * c)}L${v(x - l * c + e * s)} ${v(y - l * s - e * c)}Z"/>`; };
const axe = (x1, y1, x2, y2) => li(x1, y1, x2, y2, "a");
// Texte de cote, avec ses deux écarts superposés
const lt = (t, e) => larg(t) + (e ? 0.9 + Math.max(...e.map((x) => larg(x, 2.6))) : 0);
const mot = (x, y, t, e, rot = 0) => { const g = -lt(t, e) / 2, d = g + larg(t) + 0.9; return `<g transform="translate(${v(x)} ${v(y)})${rot ? ` rotate(${rot})` : ""}">${tx(g, 0, t, "start")}${e ? tx(d, -2.35, e[0], "start", 2.6) + tx(d, 0.25, e[1], "start", 2.6) : ""}</g>`; };
const groupe = (o, s) => `<g class="d${o.vif ? " vif" : ""}">${s}</g>`;

// Cote horizontale à la hauteur y, lignes d'attache depuis y1 et y2 ; le texte sort à droite (ou à gauche) s'il ne tient pas.
function coteH(x1, x2, y, y1, y2, t, o = {}) {
  const e = x2 - x1, W = lt(t, o.e), dedans = e >= 7.5, tient = W <= e - (dedans ? 0.8 : 0.4), g = o.sens === -1, att = (x, a) => li(x, a + Math.sign(y - a) * 0.8, x, y + Math.sign(y - a) * 1.4);
  const a = tient ? (dedans ? x1 : x1 - 5) : g ? x1 - (dedans ? 0 : 4) - W - 1.5 : dedans ? x1 : x1 - 5, b = tient ? (dedans ? x2 : x2 + 5) : g ? (dedans ? x2 : x2 + 5) : x2 + (dedans ? 0 : 4) + W + 1.5;
  return groupe(o, att(x1, y1) + att(x2, y2) + li(a, y, b, y) + fleche(x1, y, dedans ? Math.PI : 0) + fleche(x2, y, dedans ? 0 : Math.PI) + mot(tient ? (x1 + x2) / 2 : g ? a + W / 2 : b - W / 2, y - 1.1, t, o.e));
}
// Cote verticale en x, entre y1 (haut) et y2 (bas) ; elle se lit depuis la droite et sort par le haut.
function coteV(x, y1, y2, xa, t, o = {}) {
  const e = y2 - y1, W = lt(t, o.e), dedans = e >= 7.5, tient = W <= e - 0.8, s = Math.sign(x - xa), h = tient ? (dedans ? y1 : y1 - 5) : y1 - (dedans ? 0 : 4) - W - 1.5;
  return groupe(o, li(xa + s * 0.8, y1, x + s * 1.4, y1) + li(xa + s * 0.8, y2, x + s * 1.4, y2) + li(x, h, x, dedans ? y2 : y2 + 5) + fleche(x, y1, dedans ? -Math.PI / 2 : Math.PI / 2) + fleche(x, y2, dedans ? Math.PI / 2 : -Math.PI / 2) + mot(x - 1.1, tient ? (y1 + y2) / 2 : h + W / 2, t, o.e, -90));
}
const hautV = (e, t, d) => (lt(t, d) <= e - 0.8 ? 0 : lt(t, d) + (e >= 7.5 ? 2 : 6)); // ce qu'une cote verticale dépasse par le haut
// Repère fléché vers (x, y), coudé en (xc, yc), avec son texte sur une tablette vers la droite (1) ou la gauche (-1)
const rappel = (x, y, xc, yc, sens, t, o = {}) => { const W = lt(t, o.e); return groupe(o, li(x, y, xc, yc) + li(xc, yc, xc + sens * (W + 1.5), yc) + fleche(x, y, Math.atan2(y - yc, x - xc)) + mot(xc + sens * (W / 2 + 0.8), yc - 1.1, t, o.e)); };
// Symbole d'état de surface, enlèvement de matière exigé ; la pointe est en (x, y)
const signe = (x, y, k = 1) => po([[x - 2.02 * k, y - 3.5 * k], [x, y], [x + 4.33 * k, y - 7.5 * k]], "f") + li(x - 2.02 * k, y - 3.5 * k, x + 2.02 * k, y - 3.5 * k);
const rugosite = (x, y, t) => signe(x, y) + li(x + 4.33, y - 7.5, x + 5.4 + larg(t, 3.2), y - 7.5) + tx(x + 4.7, y - 4.1, t, "start", 3.2);
// Trait à main levée d'une coupe locale
const brise = (x1, y1, x2, y2, a = 0.5) => { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(4, Math.ceil(L / 1.1)), nx = -(y2 - y1) / L, ny = (x2 - x1) / L; return Array.from({ length: n + 1 }, (_, i) => { const f = i / n, q = i && i < n ? a * Math.sin(i * 2.1) * (0.6 + 0.4 * Math.cos(i * 1.3)) : 0; return [x1 + (x2 - x1) * f + nx * q, y1 + (y2 - y1) * f + ny * q]; }); };
// Plan de coupe : deux bouts forts, flèches dans le sens du regard (depuis la gauche)
const plan = (x, y1, y2, n) => axe(x, y1, x, y2) + [[y1, -4], [y2, 4]].map(([y, s]) => li(x, y, x, y + s, "t") + li(x - 7, y + s / 2, x, y + s / 2) + fleche(x, y + s / 2, 0, 3.4) + tx(x - 7.6, y + s / 2 + 1.5, n, "end", 4.4, "b")).join("");

// Contour extérieur d'une pièce de révolution, haut puis bas
const contour = (tr, X, Y) => [...tr.flatMap((t) => [[X(t[0]), Y(t[2])], [X(t[1]), Y(t[3])]]), ...tr.flatMap((t) => [[X(t[0]), Y(-t[2])], [X(t[1]), Y(-t[3])]]).reverse()];
const interieur = (tr, X, Y) => tr.flatMap((t) => [[X(t[0]), Y(t[4])], [X(t[1]), Y(t[5])]]);
const exterieur = (tr, X, Y) => tr.flatMap((t) => [[X(t[0]), Y(t[2])], [X(t[1]), Y(t[3])]]);

/* ---------- Mises en page : encombrement selon l'échelle, puis tracé ---------- */
const ZONE = { x: 21, y: 11.5, l: 265, h: 150 };
const FEUILLES = {
  axe: {
    mesure(p, s, c) {
      const { d, D, dd } = p.g, R = (D / 2) * s, haut = Math.max(R + 12, (d / 2) * s + Math.max(17, hautV(d * s, c ? "Ø" + d + " " + c : "Ø" + d, tol(d, c)) + 1), (dd / 2) * s + hautV(dd * s, c ? "Ø" + dd + " h6" : "Ø" + dd, tol(dd, c && "h6")) + 1);
      return { l: 20 + p.L * s + 20 + D * s + 1, h: haut + R + 16 + Math.max(8.5 + d * s + 11, 41), haut };
    },
    trace(p, s, ox, yc, { c, vif, hach, jeu }) {
      const g = p.g, { d, D, e, dg, dd, gd, gm, z1, z2, z3, R, Rf, Dp, Rc, h, bl, pr, tp, n9, lc, pk, cD } = g, L = p.L, X = (z) => ox + z * s, Y = (r) => yc - r * s, tr = tranches(p.seg), fin = s >= 1; let o = "";
      // Vue de face
      o += po(contour(tr, X, Y), "t", 1); const ar = (z, r, h = r) => li(X(z), Y(h), X(z), Y(-r), "t");
      o += `<rect class="t" x="${v(X(z2 + pk))}" y="${v(Y(bl / 2))}" width="${v(lc * s)}" height="${v(bl * s)}" rx="${v((bl / 2) * s)}"/>`;
      // Coupe locale d'un trou du collet
      const tt = Rc + h, tb = Rc - h, ra = dg / 2 + R, rc = d / 2 + R, fond = Math.max(dg * 0.18, dg / 2 - 3.5 / s), c2 = 2 * fond - (ra + rc) / 2, P = (a) => a.map(([z, q]) => [X(z), Y(q)]);
      const creuse = (f) => (1 - f) ** 2 * ra + 2 * f * (1 - f) * c2 + f * f * rc, vague = Array.from({ length: 15 }, (_, i) => [X(z1 + (e * i) / 14), Y(creuse(i / 14)) + (i % 14 ? 0.35 * Math.sin(i * 2.1) : 0)]);
      o += ar(z1, D / 2 - 1, dg / 2 + R) + ar(z2, D / 2 - 1, d / 2 + R) + ar(z3, d / 2 - 1) + ar(L - 5 - gm, dd / 2) + ar(L - 5, dd / 2); if (fin) o += ar(1, dg / 2) + ar(z1 + 1, D / 2, creuse(1 / e)) + ar(z2 - 1, D / 2, creuse(1 - 1 / e)) + ar(z3 - 1, d / 2) + ar(L - 1, dd / 2);
      o += po(P([[z1, tt + 0.5], [z1 + 0.5, tt], [z2 - 0.5, tt], [z2, tt + 0.5], [z2, D / 2 - 1], [z2 - 1, D / 2], [z1 + 1, D / 2], [z1, D / 2 - 1]]), "t h" + hach, 1);
      const levre = P([[z2, tb - 0.5], [z2 - 0.5, tb], [z1 + 0.5, tb], [z1, tb - 0.5]]); o += `<path class="h${hach}" style="stroke:none" d="M${[...vague, ...levre].map((q) => v(q[0]) + " " + v(q[1])).join("L")}Z"/>` + po(vague, "f") + po(levre, "t") + li(X(z1), Y(tb - 0.5), X(z1), Y(ra), "t") + li(X(z2), Y(tb - 0.5), X(z2), Y(rc), "t") + li(X(z1), Y(tt + 0.5), X(z1), Y(tb - 0.5), "t") + li(X(z2), Y(tt + 0.5), X(z2), Y(tb - 0.5), "t");
      if (fin) o += li(X(z1 + 0.5), Y(tt), X(z1 + 0.5), Y(tb), "t") + li(X(z2 - 0.5), Y(tt), X(z2 - 0.5), Y(tb), "t");
      for (const q of [Rc, -Rc]) o += axe(X(z1) - 3, Y(q), X(z2) + 3, Y(q)); o += axe(X(0) - 4, yc, X(L) + 3, yc);
      // Cotes de longueur
      const b1 = yc + (D / 2) * s + 8, b2 = b1 + 8, hk = Y(d / 2) - 11, dR = X(L) + 15.5;
      o += coteH(X(0), X(z1), b1, Y(-dg / 2), Y(-D / 2), nf(z1)) + coteH(X(z1), X(z2), b1, Y(-D / 2), Y(-D / 2), nf(e), { vif: vif === "e" }) + coteH(X(z3), X(L), b1, Y(-d / 2), Y(-dd / 2), nf(L - z3)) + coteH(X(0), X(L), b2, Y(-dg / 2), Y(-dd / 2), nf(L), { vif: vif === "L" });
      o += coteH(X(z2), X(z2 + pk), hk, Y(d / 2 + R), Y(0), nf(pk)) + coteH(X(z2 + pk), X(z2 + pk + lc), hk, Y(0), Y(0), nf(lc));
      // Diamètres, référence C et battement du collet
      o += coteV(ox - 7.5, Y(dg / 2), Y(-dg / 2), X(0), "Ø" + dg) + coteV(ox - 15.5, Y(D / 2), Y(-D / 2), X(z1), "Ø" + D, { vif: vif === "D" });
      o += coteV(X(L) + 8, Y(dd / 2), Y(-dd / 2), X(L), "Ø" + dd + (c ? " h6" : ""), { e: tol(dd, c && "h6") }) + coteV(dR, Y(d / 2), Y(-d / 2), X(z3), "Ø" + d + (c ? " " + c : ""), { e: tol(d, c), vif: vif === "d" });
      if (c) {
        const yb = Y(-d / 2) + (d * s >= 7.5 ? 0 : 5), xf = X(z2) - 24, yf = Y(D / 2) - 11, xl = X(z1) - Math.min(6, z1 * s * 0.5), yl = Y((D / 2 - 1 + tt) / 2);
        o += `<path class="n" d="M${v(dR - 1.5)} ${v(yb)}h3l-1.5 2.6z"/>` + li(dR, yb + 2.6, dR, yb + 5) + `<rect class="f" x="${v(dR - 2.75)}" y="${v(yb + 5)}" width="5.5" height="5.5"/>` + tx(dR, yb + 9.2, "C");
        o += `<path class="f" d="M${v(xf)} ${v(yf)}h23v6h-23zM${v(xf + 6)} ${v(yf)}v6M${v(xf + 17.5)} ${v(yf)}v6"/>` + li(xf + 1.6, yf + 4.6, xf + 4.2, yf + 1.7) + fleche(xf + 4.5, yf + 1.4, -0.85, 1.9) + tx(xf + 11.75, yf + 4.4, "0,02") + tx(xf + 20.25, yf + 4.4, "C") + li(xl, yf + 6, xl, yl) + li(xl, yl, X(z1), yl) + fleche(X(z1), yl, 0);
      }
      // Plan de coupe, congé, détail
      const zk = z2 + pk + lc * 0.75, xk = X(zk), rd = Math.max(4, (gm / 2 + 4.5) * s); o += plan(xk, Y(d / 2) - 1.2, Y(-d / 2) + 1.2, "A");
      o += rappel(X(z3) + Rf * 0.3 * s, Y(-dd / 2 - Rf * 0.3), X(z3) + 4, Y(-dd / 2) + 5, 1, "R" + nf(Rf));
      const xd = X(L - 5 - gm / 2), yd = Y(dd / 2); o += ce(xd, yd, rd, "f") + tx(xd, yd - rd - 1.2, "B", "middle", 4.4, "b");
      const libre = zk - z2 - pk, y0 = Y(d / 2); let place = c && (libre * s > 32 ? X(z2 + pk) + 3 : (L - 5 - gm / 2 - z2 - pk - lc) * s - rd > 21 ? X(z2 + pk + lc) + 3 : 0); if (place) o += rugosite(place, y0, "Ra 0,8");
      // Vue de gauche
      const ex = X(L) + 20 + (D / 2) * s, r45 = Math.SQRT1_2; o += ce(ex, yc, (D / 2) * s, "t") + ce(ex, yc, (dg / 2) * s, "t") + ce(ex, yc, (cD / 2) * s, "t") + ce(ex, yc, (Dp / 2) * s, "a");
      if (fin) o += ce(ex, yc, (D / 2 - 1) * s, "t") + ce(ex, yc, (dg / 2 - 1) * s, "t");
      for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, cx = ex + Rc * s * Math.cos(a), cy = yc + Rc * s * Math.sin(a), k = h * s + 1.2; o += ce(cx, cy, h * s, "t") + li(cx - k * Math.cos(a), cy - k * Math.sin(a), cx + k * Math.cos(a), cy + k * Math.sin(a)); }
      o += axe(ex - (D / 2) * s - 3, yc, ex + (D / 2) * s + 1, yc) + axe(ex, Y(D / 2) - 3, ex, Y(-D / 2) + 3) + coteH(ex - Rc * s, ex + Rc * s, b1, yc, yc, "Ø" + Dp);
      const qy = Y(D / 2) - 5; { const hx = ex + (Rc * r45 + h * 0.5) * s, hy = yc - (Rc * r45 + h * 0.866) * s; o += rappel(hx, hy, hx + (hy - qy) * 0.577, qy, -1, "8 × Ø" + nf(2 * h)); }
      // Section A-A, vue depuis la gauche : la rainure, tournée vers l'avant, apparaît à droite
      const r = d / 2, ys = b2 + 9 + jeu + Math.max(r * s, 8), x0 = Math.sqrt(r * r - (bl * bl) / 4), PX = (x) => xk + x * s, PY = (y) => ys - y * s;
      o += `<path class="t h${hach}" d="M${v(PX(x0))} ${v(PY(bl / 2))}A${v(r * s)} ${v(r * s)} 0 1 0 ${v(PX(x0))} ${v(PY(-bl / 2))}L${v(PX(r - pr))} ${v(PY(-bl / 2))}L${v(PX(r - pr))} ${v(PY(bl / 2))}Z"/>` + axe(PX(-r) - 3, ys, PX(r) + 3, ys) + axe(xk, PY(r) - 2, xk, PY(-r) + 2) + tx(xk, PY(r) - 3.6, "A-A", "middle", 4.4, "b");
      o += coteH(PX(-r), PX(r - pr), PY(-r) + 7, ys, PY(-bl / 2), nf(d - pr), { e: ["0", ecart(-tp * 1000, 1)], sens: -1 });
      { const x = PX(r) + 5, W = lt(bl + " N9", ["0", ecart(n9)]), y1 = PY(bl / 2), y2 = PY(-bl / 2), dd = y2 - y1 >= 7.5, yt = y2 + (dd ? 3 : 6); o += `<g class="d">` + li(PX(x0) + 0.8, y1, x + 1.4, y1) + li(PX(x0) + 0.8, y2, x + 1.4, y2) + li(x, dd ? y1 : y1 - 5, x, yt) + li(x, yt, x + W + 1.5, yt) + fleche(x, y1, dd ? -Math.PI / 2 : Math.PI / 2) + fleche(x, y2, dd ? Math.PI / 2 : -Math.PI / 2) + mot(x + W / 2 + 0.8, yt - 1.1, bl + " N9", ["0", ecart(n9)]) + "</g>"; }
      // Détail B : la gorge du bout d'arbre, agrandie
      const sd = s >= 2 ? 5 : 2, w = 5 + gm + (sd > 2 ? 1.5 : 4), prof = sd > 2 ? 3 : 6, gauche = xk - r * s - 3 - (w * sd + 16) > ZONE.x, xb = gauche ? Math.max(ZONE.x + 14, xk - r * s - 60) : xk + r * s + 48, yb = b2 + 19.5 + jeu * 0.6, B = (z) => xb + (z - L + w) * sd, C = (q) => yb + (dd / 2 - q) * sd, bas = dd / 2 - prof;
      const bo = brise(B(L - w), C(dd / 2), B(L - w), C(bas)), bb = brise(B(L - w), C(bas), B(L), C(bas));
      o += po([[L - w, dd / 2], [L - 5 - gm, dd / 2], [L - 5 - gm, gd / 2], [L - 5, gd / 2], [L - 5, dd / 2], [L - 1, dd / 2], [L, dd / 2 - 1], [L, bas]].map(([z, q]) => [B(z), C(q)]), "t") + po(bo, "f") + po(bb, "f");
      for (const [z, q] of [[L - 5 - gm, gd / 2], [L - 5, gd / 2], [L - 1, dd / 2]]) o += li(B(z), C(q), B(z), C(bas), "t");
      o += coteH(B(L - 5 - gm), B(L - 5), yb - 5.5, yb, yb, nf(gm), { sens: -1 }) + coteH(B(L - 5), B(L), yb - 5.5, yb, C(dd / 2 - 1), "5") + rappel(B(L - 5 - gm / 2), C(gd / 2), B(L - 5 - gm / 2) - 3, C(bas) + 7, -1, "Ø" + nf(gd)) + tx(B(L - w / 2), yb - 13, `B (${sd}:1)`, "middle", 4.4, "b");
      const xv = (gauche ? xk + r * s + 36 : B(L) + 10); return { o, vides: [[xv, b2 + 5, 285 - xv, 158 - b2 - 5]], notes: ["Chanfreins non cotés 1 × 45°, trous 0,5 × 45°.", `Congés non cotés R${nf(R)}.`, "Trous également répartis, l’un face à la rainure.", `Centres aux deux bouts : ISO 6411-A ${nf(g.cd)}/${nf(cD)}.`, `Rainure DIN 6885-1, gorge B DIN 471 pour arbre de ${dd}.`, c && !place ? `Portée Ø${d} ${c} : Ra 0,8.` : ""] };
    },
  },
  bague: {
    mesure(p, s, c) { const { d, D } = p.g, R = (D / 2) * s, haut = Math.max(R + 19, (d / 2) * s + hautV(d * s, "Ø" + d + (c ? " H7" : ""), tol(d, c)) + 1); return { l: 20 + p.L * s + 14 + D * s + 1, h: haut + R + 22, haut }; },
    trace(p, s, ox, yc, { c, vif, hach }) {
      const { d, D, Ro, w, zj, gl, zm, h } = p.g, L = p.L, ri = d / 2, X = (z) => ox + z * s, Y = (r) => yc - r * s, tr = tranches(p.seg), fin = s >= 1; let o = "";
      const vides = [];
      // Coupe longitudinale : deux bandes de matière, interrompues par le trou du haut et celui du bas
      const creux = (q) => (b) => Math.sqrt(q * q - b * b), arc = (q, e) => Array.from({ length: 17 }, (_, i) => { const x = -h + (i * h) / 8; return [X(zm + x), Y(e * creux(q)(Math.sqrt(Math.max(0, h * h - x * x))))]; });
      for (const e of [1, -1]) {
        const ext = tr.flatMap((t) => [[t[0], t[2]], [t[1], t[3]]]), int = tr.flatMap((t) => [[t[0], t[4]], [t[1], t[5]]]), g = (a) => a.filter((q) => q[0] <= zm - h), dr = (a) => a.filter((q) => q[0] >= zm + h), P2 = (a) => a.map(([z, r]) => [X(z), Y(e * r)]);
        o += po(P2([...g(ext), [zm - h, Ro], [zm - h, ri], ...g(int).reverse()]), "t h" + hach, 1) + po(P2([[zm + h, ri], [zm + h, Ro], ...dr(ext), ...dr(int).reverse()]), "t h" + hach, 1) + po(arc(Ro, e), "t") + po(arc(ri, e), "t") + axe(X(zm), Y(e * (Ro + 5 / s)), X(zm), Y(e * (ri - 4 / s)));
      }
      // Fond visible : arêtes des bouts et trous de l'arrière
      o += li(X(0), Y(ri + 1), X(0), Y(-ri - 1), "t") + li(X(L), Y(ri + 1), X(L), Y(-ri - 1), "t"); if (fin) o += li(X(1), Y(ri), X(1), Y(-ri), "t") + li(X(L - 1), Y(ri), X(L - 1), Y(-ri), "t");
      for (const a of [-1, 0, 1]) o += po(Array.from({ length: 41 }, (_, i) => { const t = (i * Math.PI) / 20, b = h * Math.sin(t), q = creux(ri)(b), f = (a * Math.PI) / 4; return [X(zm + h * Math.cos(t)), Y(q * Math.sin(f) + b * Math.cos(f))]; }), "t", 1);
      o += axe(X(0) - 4, yc, X(L) + 3, yc) + axe(X(zm), Y(h) - 3, X(zm), Y(-h) + 3) + plan(X(zm), Y(D / 2) - 1.5, Y(-D / 2) + 1.5, "A");
      const b1 = yc + (D / 2) * s + 13, b2 = b1 + 8;
      o += coteH(X(0), X(zj), b1, Y(-D / 2), Y(-D / 2), nf(zj), { sens: -1 }) + coteH(X(zj), X(zj + w), b1, Y(-D / 2), Y(-D / 2), nf(w)) + coteH(X(zm + gl / 2), X(L), Y(D / 2) - 7, Y(D / 2), Y(D / 2), nf((L - gl) / 2)) + coteH(X(0), X(L), b2, Y(-D / 2), Y(-D / 2), nf(L), { vif: vif === "L" });
      o += coteV(ox - 7.5, Y(ri), Y(-ri), X(0), "Ø" + d + (c ? " H7" : ""), { e: tol(d, c), vif: vif === "d" }) + coteV(ox - 15.5, Y(D / 2), Y(-D / 2), X(0), "Ø" + D, { vif: vif === "D" }) + coteV(X(L) + 8, Y(Ro), Y(-Ro), X(L - zj), "Ø" + nf(2 * Ro));
      const place = c && (zm - h) * s > 21 && ri * s > 12; if (place) o += rugosite(X(1.5) + 3, Y(-ri), "Ra 0,8");
      // Coupe A-A par les huit trous
      const ex = X(L) + 14 + (D / 2) * s, pol = (q, a) => [ex + q * s * Math.cos(a), yc - q * s * Math.sin(a)];
      for (let i = 0; i < 8; i++) {
        const a0 = (i * Math.PI) / 4, a1 = a0 + Math.PI / 4, eo = Math.asin(h / Ro), ei = Math.asin(h / ri), A = pol(Ro, a0 + eo), B = pol(Ro, a1 - eo), C = pol(ri, a1 - ei), E = pol(ri, a0 + ei), q = (x) => v(x[0]) + " " + v(x[1]);
        o += `<path class="t h${hach}" d="M${q(A)}A${v(Ro * s)} ${v(Ro * s)} 0 0 0 ${q(B)}L${q(C)}A${v(ri * s)} ${v(ri * s)} 0 0 1 ${q(E)}Z"/>`; const [m, n] = [pol(ri - 3 / s, a0), pol(D / 2 + 2.5 / s, a0)]; if (i % 2) o += axe(...m, ...n);
      }
      o += ce(ex, yc, (D / 2) * s, "t") + ce(ex, yc, Ro * s, "t") + ce(ex, yc, ri * s, "t") + axe(ex - (D / 2) * s - 3, yc, ex + (D / 2) * s + 1, yc) + axe(ex, Y(D / 2) - 3, ex, Y(-D / 2) + 3);
      const yo = creux(Ro)(h); o += coteH(ex - h * s, ex + h * s, Y(D / 2) - 6.5, Y(yo), Y(yo), "8 × Ø" + nf(2 * h)) + tx(ex, Y(D / 2) - 14.5, "A-A", "middle", 4.4, "b");
      { const xv = ex + (D / 2) * s + 6; vides.push([xv, 14, 285 - xv, 144], [24, b2 + 5, 259, 158 - b2 - 5]); } return { o, vides, notes: ["Pièce symétrique par rapport au plan A-A.", "Chanfreins non cotés 1 × 45°.", "Trous également répartis.", `Gorges extérieures : toutes à Ø${nf(2 * Ro)}.`, c && !place ? `Alésage Ø${d} H7 : Ra 0,8.` : ""] };
    },
  },
  buse: {
    mesure(p, s) { const { r30, ap } = p.g; return { l: 20 + p.L * s + 27 + 2 * ap * s + 1, h: r30 * s * 2 + 13 + 18, haut: r30 * s + 13 }; },
    trace(p, s, ox, yc, { c, vif, hach }) {
      const { D, col, s: so, ap, r30, ri, re, rb, za, zh0, zh1, t0, t1, ze } = p.g, L = p.L, X = (z) => ox + z * s, Y = (r) => yc - r * s, tr = tranches(p.segPlan), vides = []; let o = "";
      for (const e of [1, -1]) o += po([...exterieur(tr, X, (r) => Y(e * r)), ...interieur(tr, X, (r) => Y(e * r)).reverse()], "t h" + hach, 1);
      for (const [z, r] of [[0, ri + 1], [za, ri], [t0, col / 2], [t1, col / 2], [L, so / 2]]) o += li(X(z), Y(r), X(z), Y(-r), "t"); if (s >= 1) o += li(X(1), Y(ri), X(1), Y(-ri), "t");
      o += axe(X(0) - 4, yc, X(L) + 3, yc);
      const R = r30 * s, b1 = yc + R + 8, b2 = b1 + 8, h1 = yc - R - 7;
      o += coteH(X(0), X(zh0), b1, Y(-D / 2), Y(-ap), nf(zh0)) + coteH(X(zh0), X(zh1), b1, Y(-ap), Y(-ap), nf(zh1 - zh0)) + coteH(X(ze), X(L), b1, Y(-re), Y(-rb), nf(L - ze)) + coteH(X(0), X(L), b2, Y(-D / 2), Y(-rb), nf(L), { vif: vif === "L" });
      o += coteH(X(0), X(za), h1, Y(D / 2), Y(ri), nf(za)) + coteH(X(za), X(t0), h1, Y(ri), Y(col / 2), nf(t0 - za)) + coteH(X(t0), X(t1), h1, Y(col / 2), Y(col / 2), nf(t1 - t0));
      o += coteV(ox - 7.5, Y(ri), Y(-ri), X(0), "Ø" + 2 * ri) + coteV(ox - 15.5, Y(D / 2), Y(-D / 2), X(0), "Ø" + D, { vif: vif === "D" });
      o += coteV(X(L) + 8, Y(so / 2), Y(-so / 2), X(L), "Ø" + so, { vif: vif === "s" }) + coteV(X(L) + 15, Y(rb), Y(-rb), X(L), "Ø" + nf(2 * rb)) + coteV(X(L) + 22.5, Y(re), Y(-re), X(ze), "Ø" + 2 * re);
      o += rappel(X((t0 + t1) / 2), Y(col / 2), X(t1) + 6, Y(re) - 5, 1, "Ø" + col + (c ? " H7" : ""), { e: tol(col, c), vif: vif === "col" }) + rappel(X(zh0 - 2), Y(-D / 2 + 1.5), X(zh0 - 2) - 4, Y(-D / 2) + 5.5, -1, "4 × 1,5");
      // Vue de gauche : le six pans, le corps et l'alésage jusqu'au col
      const ex = X(L) + 27 + ap * s, hexa = Array.from({ length: 6 }, (_, i) => [ex + r30 * s * Math.sin((i * Math.PI) / 3), yc - r30 * s * Math.cos((i * Math.PI) / 3)]);
      o += po(hexa, "t", 1) + ce(ex, yc, ap * s, "t") + ce(ex, yc, (D / 2) * s, "t") + ce(ex, yc, ri * s, "t") + ce(ex, yc, (col / 2) * s, "t") + axe(ex - ap * s - 3, yc, ex + ap * s + 1, yc) + axe(ex, yc - R - 3, ex, yc + R + 3) + coteH(ex - ap * s, ex + ap * s, b1, yc + (R / 2), yc + (R / 2), nf(2 * ap));
      { const xv = ex + ap * s + 6; vides.push([xv, 14, 285 - xv, 144], [24, b2 + 5, 259, 158 - b2 - 5]); } return { o, vides, notes: ["Vue de face en coupe longitudinale.", "Chanfreins non cotés 1 × 45°, six pans 30°.", "Congé sous le six pans R2.", "Rayons et angles rentrants non cotés : R0,2 maxi.", c ? `Col Ø${col} H7 : Ra 0,8.` : ""] };
    },
  },
};

/* ---------- Perspective isométrique au trait, du bout éloigné vers le bout proche : chaque tronçon recouvre le précédent ---------- */
function perspective(p, [zx, zy, zl, zh], id) {
  const g = p.g, L = p.L, tr = tranches(p.seg), R = p.Rmax, lm = 0.7071 * L + 1.42 * R, hm = 0.4082 * L + 1.83 * R, k = Math.min((zl - 4) / lm, (zh - 4) / hm, 60 / lm * 1.5); if (!(k > 0) || lm * k < 22) return { k: 0, o: "" };
  const cx = zx + zl / 2, cy = zy + zh / 2, Q = Math.PI / 4, pt = (z, u, f) => [cx + 0.7071 * k * (z - L / 2 - f), cy + 0.4082 * k * (z - L / 2 + f) - 0.8165 * k * u], rond = (z, r, a = 0, b = 2 * Math.PI, n = 60) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return pt(z, r * Math.cos(t), r * Math.sin(t)); });
  const B = 'style="fill:#fff;stroke-width:.32"', N = 'style="fill:#fff;stroke:none"', L2 = 'style="stroke-width:.32"', tr2 = (a, st, f) => po(a, "t", f).replace("<path", "<path " + st), pente = (t) => Math.atan2(t[3] - t[2], t[1] - t[0]); let o = "", nc = 0;
  // Creux vu de face : le contour d'entrée, et le fond visible à travers lui
  const creux = (bord, fond) => { const c = id + "c" + nc++; return tr2(bord, B, 1) + `<clipPath id="${c}"><path d="M${bord.map((q) => v(q[0]) + " " + v(q[1])).join("L")}Z"/></clipPath><g clip-path="url(#${c})">${tr2(fond, L2, 1)}</g>`; };
  tr.forEach((t, i) => {
    const [z0, z1, r0, r1] = t, nz = r0 - r1, nr = z1 - z0, m = -nz / (nr * Math.SQRT2), av = tr[i - 1], ap = tr[i + 1], a = Math.acos(Math.max(-1, Math.min(1, m)));
    if (p.hexa && Math.abs(z0 - p.hexa.z0) < 1e-3 && z1 > z0 + 2) {
      const S = (z, n) => { const q = (n * Math.PI) / 3; return pt(z, g.r30 * Math.cos(q), g.r30 * Math.sin(q)); }, hc = (g.r30 - g.ap) * 0.577; // chanfrein ramené au plan des arêtes
      for (let n = 0; n < 6; n++) if (Math.cos((n + 0.5) * (Math.PI / 3) - Q) > 0) o += tr2([S(z0 + hc, n), S(z1 - hc, n), S(z1 - hc, n + 1), S(z0 + hc, n + 1)], B, 1);
      o += tr2([0, 1, 2, 3, 4, 5].map((n) => S(z1 - hc, n)), B, 1) + tr2(rond(z1, g.ap), B, 1);
    } else if (a > 0) {
      const vive = !av || Math.abs(av[3] - r0) > 0.05 || Math.abs(pente(av) - pente(t)) > 0.36, A = rond(z0, r0, Q - a, Q + a), C = rond(z1, r1, Q - a, Q + a);
      o += tr2([...A, ...C.slice().reverse()], N, 1); if (vive) o += tr2(A, L2); if (a < Math.PI - 1e-3) o += tr2([A[0], C[0]], L2) + tr2([A[60], C[60]], L2);
      const vive2 = !ap || Math.abs(ap[2] - r1) > 0.05 || Math.abs(pente(ap) - pente(t)) > 0.36; o += tr2(rond(z1, r1), vive2 ? B : N, 1);
    }
    if (p.forme === "axe" && Math.abs(z1 - g.z2) < 1e-3) for (let n = 0; n < 8; n++) { const q = (n * Math.PI) / 4, b = (z) => Array.from({ length: 33 }, (_, j) => { const w = (j * Math.PI) / 16; return pt(z, g.Rc * Math.cos(q) + g.h * Math.cos(w), g.Rc * Math.sin(q) + g.h * Math.sin(w)); }); o += creux(b(g.z2), b(g.z1)); }
    if (p.rainure && Math.abs(z1 - (g.z3 - 1)) < 1e-3) { const h = g.bl / 2, dr = g.lc / 2 - h, b = (fond) => Array.from({ length: 48 }, (_, j) => { const w = ((j + 0.5) * Math.PI) / 24, x = Math.sign(Math.cos(w)) * dr + h * Math.cos(w), y = h * Math.sin(w); return pt(g.zc + x, y, fond ? g.d / 2 - g.pr : Math.sqrt((g.d * g.d) / 4 - y * y)); }); o += creux(b(0), b(1)); }
    if (p.radiales && z0 < g.zm && z1 > g.zm) for (let n = 0; n < 8; n++) { const q = (n * Math.PI) / 4; if (Math.cos(q - Q) < 0.1) continue; const b = (r) => Array.from({ length: 41 }, (_, j) => { const w = (j * Math.PI) / 20, y = g.h * Math.sin(w), x = Math.sqrt(r * r - y * y); return pt(g.zm + g.h * Math.cos(w), x * Math.cos(q) - y * Math.sin(q), x * Math.sin(q) + y * Math.cos(q)); }); o += creux(b(g.Ro), b(g.d / 2)); }
  });
  if (p.forme === "axe") o += tr2(rond(L, g.cD / 2), L2, 1); if (p.forme === "bague") o += tr2(rond(L, g.d / 2 + 1), L2, 1) + creux(rond(L - 1, g.d / 2), rond(0, g.d / 2)); if (p.forme === "buse") o += creux(rond(L, g.s / 2), rond(g.t1, g.col / 2));
  return { k, o };
}

const ECHELLES = [5, 2, 1, 0.5, 0.2];
const nomEchelle = (s) => (s < 1 ? "1:" + 1 / s : s + ":1");

/** Feuille A4 en travers. infos : matière, masse, lot, quantité, référence, date ; ajust : classe de la cote ajustée ou "". */
export function feuille(p, { ajust: c = "", vif = "", infos }) {
  const F1 = FEUILLES[p.forme], id = "p" + ++numero, s = ECHELLES.find((e) => { const m = F1.mesure(p, e, c); return m.l <= ZONE.l && m.h <= ZONE.h; }) || 0.2, m = F1.mesure(p, s, c);
  const reste = ZONE.h - m.h, axe1 = p.forme === "axe", ox = ZONE.x + 20 + (axe1 ? Math.min(16, (ZONE.l - m.l) / 2) : Math.min(8, (ZONE.l - m.l) / 2)), yc = ZONE.y + m.haut + ({ axe: Math.min(10, reste * 0.3), bague: Math.min(6, reste * 0.3), buse: 0 })[p.forme];
  const { o, notes, vides } = F1.trace(p, s, ox, yc, { c, vif, hach: id, jeu: Math.min(8, reste * 0.3) }), persp = vides.map((z) => perspective(p, z, id)).sort((a, b) => b.k - a.k)[0].o;
  const style = `.${id} path,.${id} circle,.${id} rect{fill:none;stroke:#15181c;stroke-linejoin:round;stroke-linecap:round}.${id} .f{stroke-width:.22}.${id} .t{stroke-width:.5}.${id} .a{stroke-width:.22;stroke-dasharray:7 1.2 .9 1.2;stroke-linecap:butt}.${id} .n{fill:#15181c;stroke:none}.${id} .h${id}{fill:url(#${id})}.${id} text{fill:#15181c;font-family:"JetBrains Mono",Consolas,monospace;font-weight:500}.${id} .b{font-weight:700}.${id} .e{font-family:Archivo,Arial,sans-serif;font-weight:400;fill:#42484f}.${id} .g{font-family:Archivo,Arial,sans-serif;font-weight:700}.${id} .vif path{stroke:#d24600;stroke-width:.4}.${id} .vif .n{fill:#d24600;stroke:none}.${id} .vif text{fill:#a83800;font-weight:700}`;
  // Cadre, repères de centrage, cartouche de 180 mm
  let q = `<rect class="t" style="stroke-width:.7" x="20" y="10" width="267" height="190"/>` + [[148.5, 5, 148.5, 10], [148.5, 200, 148.5, 205], [287, 105, 292, 105], [15, 105, 20, 105]].map((l) => `<path class="t" style="stroke-width:.7" d="M${l[0]} ${l[1]}L${l[2]} ${l[3]}"/>`).join("");
  const cx = 107, cy = 163, case1 = (x, y, e, t, f = 3.9) => tx(x + 2, y + 3.6, e, "start", 3, "e") + tx(x + 2, y + 8.2, t, "start", f);
  q += `<rect class="t" x="${cx}" y="${cy}" width="180" height="37" style="fill:#fff"/>` + li(cx, cy + 10, 287, cy + 10) + li(cx, cy + 20, 287, cy + 20) + li(cx + 52, cy, cx + 52, cy + 20) + li(cx + 62, cy + 20, cx + 62, 200) + li(cx + 98, cy, cx + 98, cy + 20) + li(cx + 134, cy, cx + 134, 200) + li(cx + 134, cy + 28.5, 287, cy + 28.5);
  q += case1(cx, cy, "Matière", infos.mat) + case1(cx + 52, cy, "Masse", infos.masse) + case1(cx + 98, cy, "Quantité", infos.qte) + case1(cx + 134, cy, "Masse du lot", infos.lot);
  q += case1(cx, cy + 10, "Tolérances générales", "ISO 2768-m") + tx(cx + 54, cy + 13.6, "Surface", "start", 3, "e") + `<g transform="translate(${cx + 69} ${cy + 18.8}) scale(.86)">${rugosite(0, 0, "Ra 3,2")}${c ? tx(18, -1.4, "(", "start", 6) + signe(23.6, 0, 0.75) + tx(26.6, -1.4, ")", "start", 6) : ""}</g>` + case1(cx + 98, cy + 10, "Échelle", nomEchelle(s));
  // Symbole du premier dièdre : le petit bout du cône est à gauche, sa vue de gauche à droite
  { const x = cx + 157, y = cy + 15; q += tx(cx + 136, cy + 13.6, "Projection", "start", 3, "e") + po([[x, y - 1.6], [x + 7, y - 3.2], [x + 7, y + 3.2], [x, y + 1.6]], "t", 1) + ce(x + 14, y, 3.2, "t") + ce(x + 14, y, 1.6, "t") + axe(x - 2, y, x + 9, y) + axe(x + 9.4, y, x + 18.6, y) + axe(x + 14, y - 4.4, x + 14, y + 4.4); }
  q += `<text class="g" x="${cx + 2}" y="${cy + 26}" font-size="4.6">OSTRANE Précision SA</text>` + tx(cx + 2, cy + 30.4, "Rue du Micron 12, 2800 Delémont", "start", 3, "e") + tx(cx + 2, cy + 34.6, "Site de démonstration : entreprise fictive", "start", 3, "e");
  q += `<text class="g" x="${cx + 64}" y="${cy + 28}" font-size="7">${p.nom}</text>` + tx(cx + 64, cy + 34, infos.ref, "start", 3.3) + tx(cx + 136, cy + 25.8, infos.date, "start", 3.7) + tx(cx + 136, cy + 34.2, "A4, feuille 1/1", "start", 3.7);
  q += [...notes.filter(Boolean), "Cotes en mm. Esquisse pour devis : ne pas fabriquer."].map((n, i) => tx(22, 200 - 3 - 4.6 * (notes.filter(Boolean).length - i), n, "start", 3.1, "e")).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" class="${id}" viewBox="0 0 297 210" width="297mm" height="210mm" role="img" aria-label="Plan coté A4 à l’échelle ${nomEchelle(s)} : ${p.nom.toLowerCase()}, longueur ${p.L} mm"><style>${style}</style><defs><pattern id="${id}" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0-1V3" style="stroke:#15181c;stroke-width:.3"/></pattern></defs><rect width="297" height="210" style="fill:#fff;stroke:none"/>${o}${persp}${q}</svg>`;
}

/* ---------- Vue réduite, en pixels : petits écrans, vignette, dessin de secours ---------- */
export function dessin(p, w, h, { cotes = true, vif = "", ajust = "" } = {}) {
  const id = "h" + ++numero, etroit = w < 480, pas = cotes ? (etroit ? 25 : 32) : 0, gauche = p.cotes.filter((c) => c.cote === -1).length, droite = p.cotes.filter((c) => c.cote === 1).length;
  const ml = 14 + pas * gauche, mr = 14 + pas * droite, mh = 14, mb = cotes ? 18 + pas * 2 : 14, s = Math.min((w - ml - mr) / p.L, (h - mh - mb) / (2 * p.Rmax));
  const x0 = ml + (w - ml - mr - p.L * s) / 2, yc = mh + (h - mh - mb) / 2, X = (z) => +(x0 + z * s).toFixed(1), Y = (r) => +(yc - r * s).toFixed(1);
  const tr = tranches(p.segPlan || p.seg), seg = (a, b, c, d, k) => `<line class="${k}" x1="${a}" y1="${b}" x2="${c}" y2="${d}"/>`;
  const haut = tr.map((t) => `${X(t[0])} ${Y(t[2])}L${X(t[1])} ${Y(t[3])}`).join("L"), bas = tr.map((t) => `${X(t[0])} ${Y(-t[2])}L${X(t[1])} ${Y(-t[3])}`).reverse().map((q) => q.split("L").reverse().join("L")).join("L");
  let o = `<defs><pattern id="${id}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V7" stroke="#15181C" stroke-width="1.1"/></pattern><linearGradient id="${id}g" x2="0" y2="1"><stop offset="0" stop-color="#c4c9ce"/><stop offset=".3" stop-color="#fff"/><stop offset=".7" stop-color="#e3e6e9"/><stop offset="1" stop-color="#b4bac0"/></linearGradient></defs>`;
  o += `<path d="M${haut}L${bas}Z" style="fill:url(#${id}g)" class="trait"/>`;
  // Arêtes visibles de la vue extérieure
  const pente = (t) => Math.atan2(t[3] - t[2], t[1] - t[0]);
  tr.forEach((t, i) => { if (!i) return; const q = tr[i - 1], r = Math.max(q[3], t[2]); if (Math.abs(q[3] - t[2]) > 0.05 || Math.abs(pente(q) - pente(t)) > 0.36) o += seg(X(t[0]), p.plein ? Y(r) : Y(0), X(t[0]), Y(-r), "fin"); });
  if (p.hexa) o += seg(X(p.hexa.z0 + 2), Y(-p.hexa.r30 / 2), X(p.hexa.z1 - 2), Y(-p.hexa.r30 / 2), "trait");
  if (!p.plein) {
    // Demi-coupe : moitié haute hachurée, intérieur visible
    const inte = tr.map((t) => `${X(t[0])} ${Y(t[4])}L${X(t[1])} ${Y(t[5])}`).reverse().map((q) => q.split("L").reverse().join("L")).join("L");
    o += `<path d="M${haut}L${X(p.L)} ${Y(0)}L${X(0)} ${Y(0)}Z" fill="#fff"/>`;
    tr.forEach((t, i) => { if (i && Math.abs(t[4] - tr[i - 1][5]) + Math.abs((t[5] - t[4]) - (tr[i - 1][5] - tr[i - 1][4])) > 0.01) o += seg(X(t[0]), Y(0), X(t[0]), Y(t[4]), "fin"); });
    o += `<path d="M${haut}L${inte}Z" fill="#fff"/><path d="M${haut}L${inte}Z" style="fill:url(#${id})" class="trait"/>` + seg(X(0), Y(0), X(0), Y(tr[0][4]), "trait") + seg(X(p.L), Y(0), X(p.L), Y(tr.at(-1)[5]), "trait");
  }
  if (p.radiales) {
    const { zc, h: t, ro, ri } = p.radiales, a = X(zc - t), b = X(zc + t), q = Math.SQRT1_2 * ro;
    o += `<path d="M${a} ${Y(ro)}V${Y(ri)}H${b}V${Y(ro)}" fill="#fff"/>` + seg(a, Y(ro), a, Y(ri), "trait") + seg(b, Y(ro), b, Y(ri), "trait") + seg(X(zc), Y(ro + 6 / s), X(zc), Y(ri - 6 / s), "axe");
    o += `<path class="trait" d="M${a} ${Y(0)}A${t * s} ${t * s} 0 0 0 ${b} ${Y(0)}"/><ellipse class="trait" cx="${X(zc)}" cy="${Y(-q)}" rx="${t * s}" ry="${t * s * 0.707}"/>`;
  }
  if (p.rainure) { const { zc, lc, bl } = p.rainure; o += `<rect class="trait" style="fill:#d9dde1" x="${X(zc - lc / 2)}" y="${Y(bl / 2)}" width="${lc * s}" height="${bl * s}" rx="${(bl / 2) * s}"/>`; }
  for (const t of p.percees || []) for (const e of [1, -1]) o += seg(X(t.z1), Y(e * t.Rc + t.h), X(t.z2), Y(e * t.Rc + t.h), "cache") + seg(X(t.z1), Y(e * t.Rc - t.h), X(t.z2), Y(e * t.Rc - t.h), "cache") + seg(X(t.z1) - 7, Y(e * t.Rc), X(t.z2) + 7, Y(e * t.Rc), "axe");
  o += seg(X(0) - 10, yc, X(p.L) + 10, yc, "axe");
  if (cotes) for (const c of p.cotes) {
    let g = "";
    if (c.t === "L") {
      const y = Y(-p.Rmax) + 14 + pas * (c.niv - 1) + 10, a = X(c.a), b = X(c.b), t = nf(c.b - c.a), serre = b - a < t.length * 8 + 22, m = (a + b) / 2;
      g = seg(a, Y(-c.ra) + 3, a, y + 5, "") + seg(b, Y(-c.rb) + 3, b, y + 5, "") + (serre ? seg(a - 13, y, b + 13, y, "") + `<path d="M${a} ${y}l-8-3v6zM${b} ${y}l8-3v6z"/>` : seg(a, y, b, y, "") + `<path d="M${a} ${y}l8-3v6zM${b} ${y}l-8-3v6z"/>`) + `<text x="${m}" y="${serre ? y - 6 : y + 4.5}">${t}</text>`;
    } else {
      const x = c.cote < 0 ? X(0) - 10 - pas * (c.niv - 0.5) : X(p.L) + 10 + pas * (c.niv - 0.5), a = Y(c.r), b = Y(-c.r), t = "Ø" + nf(c.r * 2) + (ajust && c.cle === { axe: "d", bague: "d", buse: "col" }[p.forme] ? " " + ajust : ""), serre = b - a < t.length * 8 + 22, xa = X(c.z) + (c.cote < 0 ? -3 : 3);
      g = seg(xa, a, x + c.cote * 5, a, "") + seg(xa, b, x + c.cote * 5, b, "") + (serre ? seg(x, a - 13, x, b + 13, "") + `<path d="M${x} ${a}l-3-8h6zM${x} ${b}l-3 8h6z"/>` : seg(x, a, x, b, "") + `<path d="M${x} ${a}l-3 8h6zM${x} ${b}l-3-8h6z"/>`);
      const ty = serre ? a - 18 - t.length * 3.9 : yc; g += `<text transform="translate(${x + (serre ? 4 : 4.5)} ${ty}) rotate(-90)">${t}</text>`;
    }
    o += `<g class="dim${c.cle && c.cle === vif ? " vif" : ""}">${g}</g>`;
  }
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${cotes ? "Plan coté" : "Dessin"} : ${p.nom.toLowerCase()}, longueur ${Math.round(p.L)} mm">${o}</svg>`;
}

/* ---------- Contour à l'échelle 1:1, en millimètres : DXF R12, lu par les logiciels de CAO et de FAO ---------- */
export function contourDXF(p) {
  const o = [], n4 = (x) => +x.toFixed(4) + "", g = p.g, seg = p.segPlan || p.seg, ligne = (k, x1, y1, x2, y2) => o.push(0, "LINE", 8, k, 10, n4(x1), 20, n4(y1), 11, n4(x2), 21, n4(y2)), cercle = (k, x, y, r) => o.push(0, "CIRCLE", 8, k, 10, n4(x), 20, n4(y), 40, n4(r)), deg = (x) => n4((((x * 180) / Math.PI) % 360 + 360) % 360);
  for (const e of [1, -1]) {
    for (const { a, b, arc } of seg) if (!arc && Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6) ligne("CONTOUR", a[0], e * a[1], b[0], e * b[1]);
    for (const [z, r, R, a0, a1] of seg.conges) o.push(0, "ARC", 8, "CONTOUR", 10, n4(z), 20, n4(e * r), 40, n4(R), 50, deg(e > 0 ? a0 : -a1), 51, deg(e > 0 ? a1 : -a0));
  }
  ligne("AXE", -5, 0, p.L + 5, 0);
  // Vue de gauche, placée à droite de la vue de face
  const x = p.L + 30 + p.Rmax, rond = (r) => cercle("VUE_GAUCHE", x, 0, r);
  if (p.forme === "axe") { [g.D / 2, g.dg / 2].forEach(rond); for (let i = 0; i < 8; i++) cercle("VUE_GAUCHE", x + g.Rc * Math.cos((i * Math.PI) / 4), g.Rc * Math.sin((i * Math.PI) / 4), g.h); }
  else if (p.forme === "bague") { [g.D / 2, g.d / 2].forEach(rond); cercle("TROUS", g.zm, 0, g.h); }
  else { [g.D / 2, g.ri, g.col / 2].forEach(rond); for (let i = 0; i < 6; i++) { const s = (j) => [x + g.r30 * Math.sin((j * Math.PI) / 3), g.r30 * Math.cos((j * Math.PI) / 3)]; ligne("VUE_GAUCHE", ...s(i), ...s(i + 1)); } }
  return [0, "SECTION", 2, "HEADER", 9, "$ACADVER", 1, "AC1009", 0, "ENDSEC", 0, "SECTION", 2, "ENTITIES", ...o, 0, "ENDSEC", 0, "EOF"].join("\r\n") + "\r\n";
}
