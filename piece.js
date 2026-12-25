// Géométrie des pièces (profil, volume) et rendu WebGL du métal tourné.
import { CLAVETTES, LONGUEURS, GORGES, CENTRES, SURPLATS } from "./normes.js";
const TAU = Math.PI * 2, NT = 192;

export const MATIERES = {
  inox: { nom: "Inox 316L", rho: 7.99, f0: [0.58, 0.59, 0.61], rug: 0.17 },
  titane: { nom: "Titane grade 5", rho: 4.43, f0: [0.47, 0.44, 0.41], rug: 0.24 },
  laiton: { nom: "Laiton CuZn39Pb3", rho: 8.47, f0: [0.9, 0.68, 0.32], rug: 0.13 },
  alu: { nom: "Aluminium 6082", rho: 2.7, f0: [0.86, 0.88, 0.9], rug: 0.21 },
};

class Profil {
  constructor(z, r) { this.p = [z, r]; this.seg = []; this.seg.conges = []; } // conges : vrais arcs, pour le fichier DXF
  l(z, r, o) { this.seg.push({ a: this.p, b: [z, r], ...o }); this.p = [z, r]; return this; }
  // Congé concave de centre (zc, rc), de l'angle a0 à a1 : la normale vise le centre.
  conge(zc, rc, R, a0, a1, n = 5) {
    this.seg.conges.push([zc, rc, R, a0, a1]);
    for (let i = 1; i <= n; i++) {
      const t0 = a0 + ((a1 - a0) * (i - 1)) / n, t1 = a0 + ((a1 - a0) * i) / n;
      this.l(zc + R * Math.cos(t1), rc + R * Math.sin(t1), { na: [-Math.cos(t0), -Math.sin(t0)], nb: [-Math.cos(t1), -Math.sin(t1)], arc: 1 });
    }
    return this;
  }
}

const H = Math.PI / 2, CT = 0.5; // CT : chanfrein à l'entrée des trous
const cercle = (h) => (f) => [h * Math.cos(f), h * Math.sin(f)];
const oblong = (demi, h) => (f) => {
  const c = Math.cos(f), s = Math.sin(f), droit = demi - h;
  const t = h / Math.max(Math.abs(s), 1e-6);
  if (Math.abs(c * t) <= droit) return [c * t, Math.sign(s) * h];
  const e = Math.sign(c) * droit, b = c * e, k = b + Math.sqrt(b * b - e * e + h * h);
  return [c * k, s * k];
};

// Chaque forme rend : profil, éléments fraisés, volume retiré, cotes à dessiner.
export function piece(forme, k) {
  const L = k.L, c = 1;
  if (forme === "axe") {
    const { d, D, e } = k, demi = (x) => Math.floor(x * 2) / 2, dg = Math.round(d * 0.72), [dd, gd, gm] = GORGES.findLast((g) => g[0] <= Math.min(d - 4, d * 0.85));
    const z1 = Math.round(L * 0.22), z2 = z1 + e, z3 = L - Math.round(L * 0.2), R = Math.max(1, demi(Math.min(2.5, d / 12, (D - d) / 16))), Rf = demi(Math.min(R, (d - dd) / 2 - 1.3));
    const [, bl, pr, tp, n9] = CLAVETTES.find((x) => d <= x[0]), [, cd, cD] = CENTRES.find((x) => Math.min(dg, dd) <= x[0]);
    const zone = z3 - z2, lc = LONGUEURS.findLast((x) => x <= Math.max(zone * 0.64, bl + 3)), pk = Math.round((zone - lc) / 2), zc = z2 + pk + lc / 2;
    const Dp = Math.round((D + d) / 2 + R - 1), Rc = Dp / 2, h = demi(2 * Math.min(((D - d) / 2 - R - 3.5) / 2, (D - d) * 0.13, Rc * 0.22)) / 2, trou = { n: 8, Rc, h };
    const ca = (cD - cd) * 0.866, cb = ca + cd * 0.6, cp = cb + cd * 0.289; // centre à 60° et son avant-trou
    const p = new Profil(cp, 0)
      .l(cb, cd / 2).l(ca, cd / 2).l(0, cD / 2).l(0, dg / 2 - c).l(c, dg / 2).l(z1 - R, dg / 2)
      .conge(z1 - R, dg / 2 + R, R, -H, 0).l(z1, D / 2 - c, { face: trou }).l(z1 + c, D / 2).l(z2 - c, D / 2).l(z2, D / 2 - c)
      .l(z2, d / 2 + R, { face: trou }).conge(z2 + R, d / 2 + R, R, Math.PI, Math.PI + H)
      .l(z3 - c, d / 2, { rainure: { zc, lc, bl, pr } }).l(z3, d / 2 - c).l(z3, dd / 2 + Rf).conge(z3 + Rf, dd / 2 + Rf, Rf, Math.PI, Math.PI + H)
      .l(L - 5 - gm, dd / 2).l(L - 5 - gm, gd / 2).l(L - 5, gd / 2).l(L - 5, dd / 2).l(L - c, dd / 2).l(L, dd / 2 - c).l(L, cD / 2).l(L - ca, cd / 2).l(L - cb, cd / 2).l(L - cp, 0);
    const cf = (Math.PI / 3) * CT * ((h + CT) ** 2 + (h + CT) * h + h * h) - Math.PI * h * h * CT; // chanfrein d'un bord de trou
    const enleve = 8 * (Math.PI * h * h * e + 2 * cf) + volRainure(d / 2, lc, bl, pr);
    return {
      forme, L, Rmax: D / 2, seg: p.seg, percees: [{ z1, z2, ...trou }], enleve, plein: true, coupe0: 0, rainure: { zc, lc, bl, pr }, nom: "Axe épaulé", g: { d, D, e, dg, dd, gd, gm, z1, z2, z3, R, Rf, Dp, Rc, h, bl, pr, tp, n9, lc, pk, zc, cd, cD },
      cotes: [
        { t: "D", z: 0, r: dg / 2, cote: -1, niv: 1 }, { t: "D", z: z1, r: D / 2, cote: -1, niv: 2, cle: "D" },
        { t: "D", z: L, r: dd / 2, cote: 1, niv: 1 }, { t: "D", z: z3, r: d / 2, cote: 1, niv: 2, cle: "d" },
        { t: "L", a: 0, b: z1, ra: dg / 2, rb: D / 2, niv: 1 }, { t: "L", a: z1, b: z2, ra: D / 2, rb: D / 2, niv: 1, cle: "e" }, { t: "L", a: z3, b: L, ra: d / 2, rb: dd / 2, niv: 1 },
        { t: "L", a: 0, b: L, ra: dg / 2, rb: dd / 2, niv: 2, cle: "L" },
      ],
      reperes: [{ z: (z1 + z2) / 2, r: D / 2, t: D, h: 0.16 }, { z: z3 - (z3 - z2) * 0.22, r: d / 2, t: d, h: 0.3 }],
    };
  }
  if (forme === "bague") {
    const { D, d } = k, ep = (D - d) / 2, g = Math.round(Math.min(2.5, ep * 0.28) * 2) / 2, court = L < 30, w = court ? 1.5 : Math.max(2.5, Math.round(L * 0.11) / 2), zj = court ? 2 : Math.round(L * 0.13), g0 = Math.round(L * 0.34), gl = g0 + ((L - g0) % 2), zm = L / 2;
    const h = Math.floor(Math.min(gl, d / 2) * 1.2) / 4, Ro = D / 2 - g, trou = { zc: zm, h };
    const p = new Profil(0, d / 2 + c)
      .l(0, D / 2 - c).l(c, D / 2).l(zj, D / 2).l(zj, Ro).l(zj + w, Ro).l(zj + w, D / 2).l(zm - gl / 2, D / 2).l(zm - gl / 2, Ro)
      .l(zm + gl / 2, Ro, { radial: trou }).l(zm + gl / 2, D / 2).l(L - zj - w, D / 2).l(L - zj - w, Ro).l(L - zj, Ro).l(L - zj, D / 2).l(L - c, D / 2).l(L, D / 2 - c)
      .l(L, d / 2 + c).l(L - c, d / 2).l(c, d / 2, { radial: trou }).l(0, d / 2 + c);
    let enleve = 0; const N = 200;
    for (let i = 0; i < N; i++) { const b = -h + ((i + 0.5) * 2 * h) / N; enleve += (Math.sqrt(Ro * Ro - b * b) - Math.sqrt((d * d) / 4 - b * b)) * 2 * Math.sqrt(h * h - b * b) * ((2 * h) / N); }
    return {
      forme, L, Rmax: D / 2, seg: p.seg, radiales: { zc: zm, h, ro: Ro, ri: d / 2 }, enleve: enleve * 8, coupe0: 0, nom: "Bague", g: { d, D, Ro, w, zj, gl, zm, h },
      cotes: [
        { t: "D", z: 0, r: d / 2, cote: -1, niv: 1, cle: "d" }, { t: "D", z: 0, r: D / 2, cote: -1, niv: 2, cle: "D" }, { t: "D", z: L - zj, r: Ro, cote: 1, niv: 1 },
        { t: "L", a: zm - gl / 2, b: zm + gl / 2, ra: Ro, rb: Ro, niv: 1 }, { t: "L", a: 0, b: L, ra: D / 2, rb: D / 2, niv: 2, cle: "L" },
      ],
      reperes: [{ z: zj / 2, r: D / 2, t: D, h: 0.14 }],
    };
  }
  const { D, col, s } = k, ap = SURPLATS.find((x) => x >= D * 1.2) / 2, ri = Math.round(D * 0.68) / 2, re = Math.round(D * 0.88) / 2, za = Math.round(L * 0.24), zh0 = Math.round(L * 0.4), zh1 = Math.max(Math.round(L * 0.53), zh0 + Math.ceil(0.1786 * ap + 2)), t0 = Math.round(L * 0.5), t1 = Math.round(L * 0.56), ze = Math.max(Math.round(L * 0.62), zh1 + 4); // le six pans garde 2 mm de plat entre ses deux chanfreins
  const rb = s / 2 + 3.5, r15 = ap / Math.cos(TAU / 24), r30 = ap / Math.cos(TAU / 12);
  // Profil tourné (0), ou section passant par l'hexagone au rayon donné.
  const trace = (rh) => {
    const hc = (rh - ap) * 0.577;
    const p = new Profil(0, ri + c).l(0, D / 2 - c).l(c, D / 2).l(zh0 - 4, D / 2).l(zh0 - 4, D / 2 - 1.5).l(zh0, D / 2 - 1.5);
    p.l(zh0, ap);
    if (rh) p.l(zh0 + hc, rh).l(zh1 - hc, rh).l(zh1, ap); else p.l(zh1, ap, { hexa: 1 });
    return p.l(zh1, re + 2).conge(zh1 + 2, re + 2, 2, Math.PI, Math.PI + H).l(ze, re).l(L - c, rb).l(L, rb - c).l(L, s / 2)
      .l(t1, col / 2).l(t0, col / 2).l(za, ri).l(c, ri).l(0, ri + c).seg;
  };
  let hexa = 0; const N = 720;
  for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU, r = rayonHexa(a, ap), h = zh1 - zh0, q = 1.1547; const F = (x) => ((h + q * ap) * x * x) / 2 - (q * x * x * x) / 3; hexa += (F(r) - F(ap)) * (TAU / N); }
  return {
    forme: "buse", L, Rmax: r30, seg: trace(0), segCoupe: trace(r15), segPlan: trace(r30), hexa: { z0: zh0, z1: zh1, ap, r30 }, enleve: -hexa, coupe0: TAU / 24, nom: "Buse", g: { D, col, s, ap, r30, ri, re, rb, za, zh0, zh1, t0, t1, ze },
    cotes: [
      { t: "D", z: 0, r: ri, cote: -1, niv: 1 }, { t: "D", z: 0, r: D / 2, cote: -1, niv: 2, cle: "D" }, { t: "D", z: L, r: s / 2, cote: 1, niv: 1, cle: "s" }, { t: "D", z: t1, r: col / 2, cote: 1, niv: 2, cle: "col" },
      { t: "L", a: 0, b: zh0, ra: D / 2, rb: ap, niv: 1 }, { t: "L", a: zh0, b: zh1, ra: ap, rb: ap, niv: 1 }, { t: "L", a: 0, b: L, ra: D / 2, rb: rb, niv: 2, cle: "L" },
    ],
    reperes: [{ z: L * 0.12, r: D / 2, t: D, h: 0.3 }, { z: L, r: s / 2, t: s, h: 0.26 }],
  };
}

const rayonHexa = (a, ap) => { const m = ((a % (TAU / 6)) + TAU / 6) % (TAU / 6), x = m > TAU / 12 ? m - TAU / 6 : m; return ap / Math.cos(x); };
function volRainure(r, lc, bl, pr) {
  let v = 0; const h = bl / 2, N = 200;
  for (let i = 0; i < N; i++) { const b = -h + ((i + 0.5) * bl) / N; v += (Math.sqrt(r * r - b * b) - (r - pr)) * (lc - bl + 2 * Math.sqrt(h * h - b * b)) * (bl / N); }
  return v;
}
/** Volume exact en mm³ : troncs de cône du profil, moins les perçages, plus l'hexagone. */
export function volume(p) {
  let v = 0;
  for (const { a, b } of p.seg) v += (Math.PI / 3) * (b[0] - a[0]) * (a[1] * a[1] + a[1] * b[1] + b[1] * b[1]);
  return v - p.enleve;
}

// Rayon extérieur et intérieur sur chaque tranche entre deux arêtes : sert aux faces de coupe et à l'occlusion.
export function tranches(seg) {
  const zs = [...new Set(seg.flatMap((s) => [s.a[0], s.b[0]]).map((z) => +z.toFixed(4)))].sort((x, y) => x - y), out = [];
  const lire = (s, z) => s.a[1] + ((s.b[1] - s.a[1]) * (z - s.a[0])) / (s.b[0] - s.a[0]);
  for (let i = 0; i + 1 < zs.length; i++) {
    const z0 = zs[i], z1 = zs[i + 1], m = (z0 + z1) / 2; let e, n;
    for (const s of seg) {
      const lo = Math.min(s.a[0], s.b[0]), hi = Math.max(s.a[0], s.b[0]);
      if (hi - lo < 1e-4 || m < lo || m > hi) continue;
      if (s.b[0] > s.a[0]) { if (!e || lire(s, m) > lire(e, m)) e = s; } else if (!n || lire(s, m) > lire(n, m)) n = s;
    }
    if (e) out.push([z0, z1, lire(e, z0), lire(e, z1), n ? lire(n, z0) : 0, n ? lire(n, z1) : 0]);
  }
  return out;
}

const RAYONS = Array.from({ length: 56 }, (_, i) => { const y = 1 - (i + 0.5) / 56, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [r * Math.cos(a), y, r * Math.sin(a)]; });

export function maillage(p) {
  const V = [], I = [], X = p.L / 2, tr = tranches(p.seg), NZ = 256, ext = new Float32Array(NZ), int = new Float32Array(NZ), T = p.L * 0.9;
  for (let i = 0; i < NZ; i++) { const z = ((i + 0.5) / NZ) * p.L, t = tr.find((t) => z >= t[0] && z <= t[1]); if (t) { const f = (z - t[0]) / (t[1] - t[0]); ext[i] = t[2] + (t[3] - t[2]) * f; int[i] = t[4] + (t[5] - t[4]) * f; } }
  // Part du ciel vue depuis un point du profil (occlusion ambiante de la pièce sur elle-même).
  const connus = new Map(), jour = (z, r, nz, nr) => { // les huit trous se partagent le même calcul
    const c = (((z * 50) | 0) * 1e5 + ((r * 50) | 0)) * 64 + Math.round(nz * 3 + 3) * 8 + Math.round(nr * 3 + 3); let d = connus.get(c); if (d === undefined) connus.set(c, (d = calculerJour(z, r, nz, nr))); return d;
  };
  const calculerJour = (z, r, nz, nr) => {
    let vu = 0; const tz = -nr, tr2 = nz;
    for (const [a, b, c] of RAYONS) {
      const dz = nz * b + tz * a, dy = nr * b + tr2 * a, dx = c; let libre = 1;
      for (let i = 1; i <= 12; i++) { const t = 0.4 + T * (i / 12) ** 2, zz = z + dz * t, k = ((zz / p.L) * NZ) | 0; if (zz < 0 || zz >= p.L) break; const rr = Math.hypot(r + dy * t, dx * t); if (rr < ext[k] && rr > int[k]) { libre = 0; break; } }
      vu += libre * b;
    }
    return vu / 28;
  };
  const s = (x, y, z, nx, ny, nz, tx, ty, tz, ao, g) => { V.push(x - X, y, z, nx, ny, nz, tx, ty, tz, ao, g); return V.length / 11 - 1; };
  const quad = (a, b, c, d) => I.push(a, b, c, b, d, c);
  const rev = (z, r, nz, nr, th, ao, g = 0) => { const c = Math.cos(th), q = Math.sin(th); return s(z, r * c, r * q, nz, nr * c, nr * q, 0, -q, c, ao, g); };
  const bande = (A, B, na, nb, i0 = 0, i1 = NT) => {
    const long = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.min(14, Math.max(1, Math.ceil(long / (p.L / 26)))); let av;
    for (let j = 0; j <= n; j++) {
      const f = j / n, z = A[0] + (B[0] - A[0]) * f, r = A[1] + (B[1] - A[1]) * f; let nz = na[0] + (nb[0] - na[0]) * f, nr = na[1] + (nb[1] - na[1]) * f; const q = Math.hypot(nz, nr) || 1; nz /= q; nr /= q;
      const ao = jour(z, r, nz, nr), rang = []; for (let i = i0; i <= i1; i++) rang.push(rev(z, r, nz, nr, (i / NT) * TAU, ao));
      if (av) for (let i = 0; i < rang.length - 1; i++) quad(av[i], av[i + 1], rang[i], rang[i + 1]); av = rang;
    }
  };
  // Secteur percé : anneau de facettes entre le contour du trou et le bord du secteur.
  const secteur = (seg, n, ic, demi, uc, Rr, contour, versUT) => {
    const face = Math.abs(seg.a[0] - seg.b[0]) < 1e-6, k = face ? 1 : 0, u0 = Math.min(seg.a[k], seg.b[k]), u1 = Math.max(seg.a[k], seg.b[k]), bord = [], tc = (ic / NT) * TAU;
    for (let i = -demi; i < demi; i++) bord.push([u0, i]); for (let i = 0; i < 14; i++) bord.push([u0 + ((u1 - u0) * i) / 14, demi]);
    for (let i = demi; i > -demi; i--) bord.push([u1, i]); for (let i = 14; i > 0; i--) bord.push([u0 + ((u1 - u0) * i) / 14, -demi]);
    const pts = bord.map(([u, i]) => { const th = (i / NT) * TAU, phi = Math.atan2(th * Rr, u - uc), [a, b] = contour(phi), [uu, tt] = versUT(a, b); return { u, th, uu, tt, phi, a, b }; });
    const pas = [0, 0.06, 0.2, 0.45, 0.72, 1]; let av;
    for (const f of pas) {
      const rang = pts.map((q) => { const u = q.uu + (q.u - q.uu) * f, th = tc + q.tt + (q.th - q.tt) * f, z = face ? seg.a[0] : u, r = face ? u : seg.a[1]; return rev(z, r, n[0], n[1], th, q.ao ??= jour(z, r, n[0], n[1])); });
      if (av) for (let i = 0; i < rang.length; i++) { const j = (i + 1) % rang.length; quad(av[i], av[j], rang[i], rang[j]); } av = rang;
    }
    return { pts, tc };
  };
  // Paroi d'un trou, en repère local : axial x, radial e, tangentiel t.
  const paroi = (tc, rangs, genre = 1) => {
    const c = Math.cos(tc), q = Math.sin(tc); let av;
    for (const { pts, nor, ao, tan } of rangs) {
      const rang = pts.map(([x, r, t], i) => { const [nx, ne, nt] = nor(i), [tx, te, tt] = tan(i); return s(x, r * c - t * q, r * q + t * c, nx, ne * c - nt * q, ne * q + nt * c, tx, te * c - tt * q, te * q + tt * c, ao, genre); });
      if (av) for (let i = 0; i < rang.length; i++) { const j = (i + 1) % rang.length; quad(av[i], av[j], rang[i], rang[j]); } av = rang;
    }
  };
  for (const seg of p.seg) {
    const { a, b } = seg, q = Math.hypot(b[0] - a[0], b[1] - a[1]); if (q < 1e-6) continue;
    const n = [-(b[1] - a[1]) / q, (b[0] - a[0]) / q];
    if (seg.hexa) continue;
    if (seg.face) {
      const { Rc, h } = seg.face, hc = h + CT;
      for (let i = 0; i < 8; i++) secteur(seg, n, 12 + 24 * i, 12, Rc, Rc, cercle(hc), (a, b) => [Math.hypot(Rc + a, b), Math.atan2(b, Rc + a)]);
    } else if (seg.radial) {
      const { zc, h } = seg.radial, r = a[1];
      const gauche = Math.min(a[0], b[0]), droite = Math.max(a[0], b[0]), za = Math.max(gauche, zc - h * 1.9), zb = Math.min(droite, zc + h * 1.9);
      if (za > gauche) bande([gauche, r], [za, r], n, n); if (zb < droite) bande([zb, r], [droite, r], n, n);
      for (let i = 0; i < 8; i++) {
        const { pts, tc } = secteur({ a: [za, r], b: [zb, r] }, n, 12 + 24 * i, 12, zc, r, cercle(h), (x, y) => [zc + x, Math.asin(y / r)]);
        if (n[1] > 0) { const ri = p.radiales.ri, lig = (f, ao) => ({ pts: pts.map(({ a, b }) => [zc + a, Math.sqrt(r * r - b * b) * (1 - f) + Math.sqrt(ri * ri - b * b) * f, b]), nor: (i) => [-pts[i].a / h, 0, -pts[i].b / h], tan: (i) => [-pts[i].b / h, 0, pts[i].a / h], ao }); paroi(tc, [lig(0, 0.75), lig(0.25, 0.35), lig(0.75, 0.3), lig(1, 0.4)]); }
      }
    } else if (seg.rainure) {
      const { zc, lc, bl, pr } = seg.rainure, r = a[1], za = zc - lc / 2 - 3, zb = Math.min(b[0], zc + lc / 2 + 3), ct = oblong(lc / 2, bl / 2);
      bande(a, [za, r], n, n); if (zb < b[0]) bande([zb, r], b, n, n);
      bande([za, r], [zb, r], n, n, 120, NT + 96); // rainure dans l'axe d'un trou du collet
      const { pts, tc } = secteur({ a: [za, r], b: [zb, r] }, n, 108, 12, zc, r, ct, (x, y) => [zc + x, Math.asin(y / r)]);
      const N = (i) => { const { a, b } = pts[i], dr = lc / 2 - bl / 2, e = Math.abs(a) > dr ? a - Math.sign(a) * dr : 0, q = Math.hypot(e, b) || 1; return [-e / q, 0, -b / q]; }, T2 = (i) => { const m = N(i); return [-m[2], 0, m[0]]; };
      const lig = (f, ao) => ({ pts: pts.map(({ a, b }) => [zc + a, Math.sqrt(r * r - b * b) * (1 - f) + (r - pr) * f, b]), nor: N, tan: T2, ao });
      paroi(tc, [lig(0, 0.8), lig(1, 0.38)]);
      const plat = (f, ao) => ({ pts: pts.map(({ a, b }) => [zc + a * f, r - pr, b * f]), nor: () => [0, 1, 0], tan: () => [1, 0, 0], ao });
      paroi(tc, [plat(1, 0.16), plat(0.72, 0.34), plat(0.001, 0.38)], 2);
    } else bande(a, b, seg.na || n, seg.nb || n);
  }
  for (const { z1, z2, Rc, h } of p.percees || []) for (let i = 0; i < 8; i++) {
    const ph = Array.from({ length: 40 }, (_, j) => (j / 40) * TAU), co = ph.map(Math.cos), si = ph.map(Math.sin);
    const lig = (z, ry, nx, ao) => ({ pts: ph.map((_, j) => [z, Rc + ry * co[j], ry * si[j]]), nor: (j) => [nx, -co[j], -si[j]], tan: (j) => [0, -si[j], co[j]], ao });
    paroi(((12 + 24 * i) / NT) * TAU, [lig(z1, h + CT, -1, 0.9), lig(z1 + CT, h, -1, 0.8)]); paroi(((12 + 24 * i) / NT) * TAU, [lig(z1 + CT, h, 0, 0.7), lig(z1 + (z2 - z1) * 0.35, h, 0, 0.3), lig(z2 - (z2 - z1) * 0.35, h, 0, 0.3), lig(z2 - CT, h, 0, 0.7)]);
    paroi(((12 + 24 * i) / NT) * TAU, [lig(z2 - CT, h, 1, 0.8), lig(z2, h + CT, 1, 0.9)]);
  }
  if (p.hexa) {
    const { z0, z1, ap } = p.hexa, q = 0.577, nl = Math.hypot(1, q);
    for (let f = 0; f < 6; f++) {
      const tf = (f * TAU) / 6, cf = Math.cos(tf), sf = Math.sin(tf), R = [[], [], [], [], [], []];
      for (let i = 0; i <= 32; i++) {
        const x = (i / 32 - 0.5) * (TAU / 6), r = ap / Math.cos(x), th = tf + x, zc = (r - ap) * q, c = Math.cos(th), si = Math.sin(th);
        const cone = (z, rr, sens) => s(z, rr * c, rr * si, (sens * 1) / nl, (q * c) / nl, (q * si) / nl, 0, -si, c, 0.9, 0);
        R[0].push(cone(z0, ap, -1)); R[1].push(cone(z0 + zc, r, -1)); R[2].push(s(z0 + zc, r * c, r * si, 0, cf, sf, 1, 0, 0, 0.95, 2)); R[3].push(s(z1 - zc, r * c, r * si, 0, cf, sf, 1, 0, 0, 0.95, 2)); R[4].push(cone(z1 - zc, r, 1)); R[5].push(cone(z1, ap, 1));
      }
      for (const [a, b] of [[0, 1], [2, 3], [4, 5]]) for (let i = 0; i < 32; i++) quad(R[a][i], R[a][i + 1], R[b][i], R[b][i + 1]);
    }
  }
  const nPiece = I.length; // les faces de coupe suivent
  for (const [i, dir] of [[0, 1], [1, -1]]) {
    const th = p.coupe0 + i * H, c = Math.cos(th), q = Math.sin(th);
    for (const [za, zb, ea, eb, ia, ib] of tranches(p.segCoupe || p.seg)) { const f = (z, r) => s(z, r * c, r * q, 0, -q * dir, c * dir, 1, 0, 0, 1, 3); quad(f(za, ia), f(zb, ib), f(za, ea), f(zb, eb)); }
  }
  return { V: new Float32Array(V), I: new Uint32Array(I), nPiece, ext, NZ };
}

const VS = `#version 300 es
in vec3 p,n,t;in vec2 g;uniform mat4 VP;uniform mat3 R;uniform float S;out vec3 P,N,T,Q;out vec2 G;
void main(){P=R*(p*S);N=R*n;T=R*t;Q=p;G=g;gl_Position=VP*vec4(P,1.);}`;
const FS = `#version 300 es
precision highp float;in vec3 P,N,T,Q;in vec2 G;uniform vec3 cam,f0;uniform float rug,coupe,c0,ech;out vec4 o;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
float br(float x){float i=floor(x),f=fract(x);return mix(h1(i),h1(i+1.),f*f*(3.-2.*f));}
float boite(vec3 d,vec3 c,vec3 u,vec2 t,float b){vec3 v=cross(c,u);float k=dot(d,c);if(k<.02)return 0.;vec2 q=abs(vec2(dot(d,u),dot(d,v))/k)-t;vec2 e=smoothstep(vec2(b),vec2(-b),q);return e.x*e.y;}
vec3 env(vec3 d,float b){
 float y=d.y;vec3 c=mix(vec3(.05,.055,.07),vec3(.4,.44,.5),smoothstep(-.05-b,1.,y));
 c=mix(c,vec3(.34,.35,.37),smoothstep(-.12+b,-.75-b,y));
 c*=1.-.93*exp(-pow((y+.04)/(.26+b),2.));
 c+=vec3(4.6,4.66,4.8)*boite(d,normalize(vec3(-.25,.9,.38)),normalize(vec3(1.,.28,0.)),vec2(1.15,.26),.05+b);
 c+=vec3(1.7,1.76,1.9)*boite(d,normalize(vec3(-.95,.12,.35)),normalize(vec3(.35,0.,.95)),vec2(.14,.95),.04+b);
 c+=vec3(3.4,3.45,3.6)*boite(d,normalize(vec3(.88,.42,.5)),normalize(vec3(-.5,0.,.88)),vec2(.09,.8),.03+b);
 c+=vec3(2.1,2.15,2.3)*boite(d,normalize(vec3(.8,-.02,-.6)),normalize(vec3(.6,0.,.8)),vec2(.13,.75),.05+b);
 c+=vec3(1.5,.46,.08)*boite(d,normalize(vec3(.75,-.28,.42)),normalize(vec3(-.42,0.,.75)),vec2(.42,.09),.06+b);
 return c;}
vec3 ton(vec3 c){c*=.86;return clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);}
void main(){
 if(coupe>.5&&G.y<2.9){float a=mod(atan(Q.z,Q.y)-c0,6.2831853);if(a<1.5707963)discard;}
 vec3 E=normalize(cam-P),n=normalize(N),t=normalize(T);if(dot(n,E)<0.&&G.y<2.9&&G.y>.5)n=-n;
 if(G.y>2.9){float l=.5+.5*max(dot(n,normalize(vec3(-.3,.75,.6))),0.);float w=(Q.x+length(Q.yz))*.55;float aa=fwidth(w);float s=smoothstep(.5-aa,.5+aa,abs(fract(w)-.5)*2.2);vec3 c=mix(vec3(.66,.075,.0),vec3(.78,.13,.01),s)*l*1.25;o=vec4(pow(ton(c),vec3(.4545)),1.);return;}
 vec3 b=normalize(cross(n,t));float r=rug;
 // stries d'usinage : une gorge = une valeur, estompée quand elle passe sous le pixel
 float u=G.y<.5?(abs(n.x)>.5?length(Q.yz):Q.x)*2.6:Q.x*1.7+Q.y*1.7,f=clamp(1.2-fwidth(u),0.,1.);
 float st=(br(u)-.5)*f+(br(u*.23+7.)-.5)*.6*clamp(1.4-fwidth(u*.23),0.,1.);n=normalize(n+b*st*.055);
 if(G.y>1.5)r*=1.25;
 vec3 c=vec3(0.);float w=0.;
 for(int i=0;i<15;i++){float x=(float(i)-7.)/7.;float g=exp(-x*x*3.2);vec3 m=normalize(n+b*x*r*2.1);vec3 d=reflect(-E,m);c+=env(d,.05+r*.16)*g;w+=g;}
 c/=w;float nv=max(dot(n,E),0.);vec3 F=f0+(1.-f0)*pow(1.-nv,5.)*.75;
 float ao=G.x;vec3 oc=mix(vec3(ao*ao),vec3(1.),ao*.35);
 c=c*F*oc*(1.+st*.22)+f0*.035*ao;c=pow(ton(c),vec3(.4545));
 o=vec4(mix(c,c*c*(3.-2.*c),.75),1.);}`;
const VSO = `#version 300 es
in vec2 q;uniform mat4 VP;uniform float sol;out vec3 P;void main(){P=vec3(q.x*4.,sol,q.y*4.);gl_Position=VP*vec4(P,1.);}`;
const FSO = `#version 300 es
precision highp float;in vec3 P;uniform vec4 b[16];out vec4 o;
void main(){float s=0.;for(int i=0;i<16;i++){vec3 d=b[i].xyz-P;float l=dot(d,d);s+=d.y/sqrt(l)*b[i].w/l;}
 float a=(1.-exp(-1.9*s))*.72*smoothstep(3.8,1.5,length(P.xz));o=vec4(vec3(.05,.06,.075)*a,a);}`;

const mul = (a, b) => { const o = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) o[j * 4 + i] += a[k * 4 + i] * b[j * 4 + k]; return o; };
const rot = (y, x, z, s) => { // Rz·Rx·Ry·Rx(s), rangé par colonnes
  const m = (A, B) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * B[j] + A[i * 3 + 1] * B[3 + j] + A[i * 3 + 2] * B[6 + j]; return o; };
  const [cy, sy, cx, sx, cz, sz, cs, ss] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z), Math.cos(s), Math.sin(s)];
  return m(m([cz, -sz, 0, sz, cz, 0, 0, 0, 1], [1, 0, 0, 0, cx, -sx, 0, sx, cx]), m([cy, 0, sy, 0, 1, 0, -sy, 0, cy], [1, 0, 0, 0, cs, -ss, 0, ss, cs]));
};

/** Une vue 3D : pose(yaw, pitch), rotation propre, projection de points pour les cotes. Rend null sans WebGL 2. */
export function vue3D(canvas, opt = {}) {
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return null;
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || "programme"); return p; };
  let A, O; try { A = prog(VS, FS); O = prog(VSO, FSO); } catch (e) { console.warn(e.message); return null; }
  const U = (p, n) => gl.getUniformLocation(p, n), vao = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer();
  gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  [["p", 3, 0], ["n", 3, 12], ["t", 3, 24], ["g", 2, 36]].forEach(([n, k, o]) => { const l = gl.getAttribLocation(A, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 44, o); });
  const vaoSol = gl.createVertexArray(), sb = gl.createBuffer(); gl.bindVertexArray(vaoSol); gl.bindBuffer(gl.ARRAY_BUFFER, sb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); { const l = gl.getAttribLocation(O, "q"); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); }
  let M, P, ech = 1, VP, R, W = 0, Hh = 0;
  const v = { yaw: opt.yaw ?? -0.62, pitch: opt.pitch ?? 0.3, roulis: opt.roulis ?? 0.16, tour: 0, mat: "inox", coupe: false, taille: 1, dx: 0, dy: 0, finesse: 1 };
  v.charger = (p, m) => { P = p; M = m; ech = 2.3 / Math.hypot(p.L, p.Rmax * 2 * 0.95) / (1 + 0.42 * Math.min(1, (p.Rmax / p.L) * 1.1) ** 1.5); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, M.V, gl.DYNAMIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, M.I, gl.DYNAMIC_DRAW); };
  v.dessiner = () => {
    const r = canvas.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, r.width > 1600 ? 1.5 : 2) * v.finesse, w = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (!w || !h || !M) return;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } W = r.width; Hh = r.height;
    // Caméra fixe, légèrement plongeante ; la pièce tourne comme dans la main.
    const el = 0.16, D = 6.2, cam = [0, Math.sin(el) * D, Math.cos(el) * D], as = w / h, fy = 3.9 * v.taille * Math.min(1, as / (opt.large ?? 1.15)), fx = fy / as, ce = Math.cos(el), se = Math.sin(el), n = 1, f = 14;
    const proj = new Float32Array([fx, 0, 0, 0, 0, fy, 0, 0, -v.dx, -v.dy, -(f + n) / (f - n), -1, 0, 0, (-2 * f * n) / (f - n), 0]);
    const vue = new Float32Array([1, 0, 0, 0, 0, ce, se, 0, 0, -se, ce, 0, 0, 0, -D, 1]);
    VP = mul(proj, vue); R = rot(v.yaw, v.pitch, v.roulis, v.tour);
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const boules = new Float32Array(64), pas = P.L / 16; for (let i = 0; i < 16; i++) { const x = (i + 0.5) * pas - P.L / 2, rr = M.ext[Math.min(M.NZ - 1, ((i + 0.5) / 16) * M.NZ | 0)] * ech; boules.set([R[0] * x * ech, R[3] * x * ech, R[6] * x * ech, rr * pas * ech * 0.62], i * 4); }
    gl.disable(gl.DEPTH_TEST); gl.useProgram(O); gl.uniformMatrix4fv(U(O, "VP"), false, VP); gl.uniform1f(U(O, "sol"), -0.9); gl.uniform4fv(U(O, "b"), boules); gl.bindVertexArray(vaoSol); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const m = MATIERES[v.mat]; gl.enable(gl.DEPTH_TEST); gl.useProgram(A); gl.uniformMatrix4fv(U(A, "VP"), false, VP); gl.uniformMatrix3fv(U(A, "R"), true, new Float32Array(R)); gl.uniform1f(U(A, "S"), ech); gl.uniform3fv(U(A, "cam"), cam); gl.uniform3fv(U(A, "f0"), m.f0); gl.uniform1f(U(A, "rug"), m.rug); gl.uniform1f(U(A, "coupe"), v.coupe ? 1 : 0); gl.uniform1f(U(A, "c0"), P.coupe0);
    gl.bindVertexArray(vao); gl.drawElements(gl.TRIANGLES, v.coupe ? M.I.length : M.nPiece, gl.UNSIGNED_INT, 0);
  };
  // Point de la pièce (z sur l'axe, r vers le haut de l'écran) en pixels du canvas.
  v.ecran = (z, r) => {
    const ax = [R[0], R[3], R[6]], el = 0.16, vd = [0, Math.sin(el), Math.cos(el)]; let u = [ax[1] * vd[2] - ax[2] * vd[1], ax[2] * vd[0] - ax[0] * vd[2], ax[0] * vd[1] - ax[1] * vd[0]]; const q = Math.hypot(...u) || 1; u = u.map((x) => (-x / q) * Math.sign(-u[1] || 1));
    const x = (z - P.L / 2) * ech, p = [0, 1, 2].map((i) => ax[i] * x + u[i] * r * ech), c = [0, 1, 3].map((i) => VP[i] * p[0] + VP[4 + i] * p[1] + VP[8 + i] * p[2] + VP[12 + i]);
    return [((c[0] / c[2]) * 0.5 + 0.5) * W, (0.5 - (c[1] / c[2]) * 0.5) * Hh];
  };
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); opt.perdu?.(); });
  return v;
}
