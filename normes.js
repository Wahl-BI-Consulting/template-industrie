// Valeurs normalisées partagées par la géométrie, le plan et le calcul d'ajustement (mm, sauf ISO 286 en µm).

// ISO 286 : [jusqu'au diamètre, IT6, IT7, es g6, es k6, ei k6, es p6, ei p6]
const ISO286 = [[3, 6, 10, -2, 6, 0, 12, 6], [6, 8, 12, -4, 9, 1, 20, 12], [10, 9, 15, -5, 10, 1, 24, 15], [18, 11, 18, -6, 12, 1, 29, 18], [30, 13, 21, -7, 15, 2, 35, 22], [50, 16, 25, -9, 18, 2, 42, 26], [80, 19, 30, -10, 21, 2, 51, 32], [120, 22, 35, -12, 25, 3, 59, 37], [180, 25, 40, -14, 28, 3, 68, 43]];
export function ajustement(D, arbre) {
  const [, it6, it7, g, ks, ki, ps, pi] = ISO286.find((l) => D <= l[0]), [es, ei] = { g6: [g, g - it6], h6: [0, -it6], k6: [ks, ki], p6: [ps, pi] }[arbre];
  return { ES: it7, EI: 0, es, ei, jeuMax: it7 - ei, jeuMin: -es, haut: Math.max(it7, ps), bas: g - it6 };
}
// Écarts d'une classe pour le plan, en µm : [supérieur, inférieur]
export const ecarts = (D, classe) => { const a = ajustement(D, classe === "H7" ? "h6" : classe); return classe === "H7" ? [a.ES, a.EI] : [a.es, a.ei]; };

// DIN 6885-1 : [jusqu'au diamètre, largeur, profondeur dans l'arbre, tolérance de profondeur, écart inférieur N9 en µm]
export const CLAVETTES = [[12, 4, 2.5, 0.1, -30], [17, 5, 3, 0.1, -30], [22, 6, 3.5, 0.1, -30], [30, 8, 4, 0.2, -36], [38, 10, 5, 0.2, -36], [44, 12, 5, 0.2, -43], [50, 14, 5.5, 0.2, -43], [58, 16, 6, 0.2, -43], [65, 18, 7, 0.2, -43]];
export const LONGUEURS = [10, 12, 14, 16, 18, 20, 22, 25, 28, 32, 36, 40, 45, 50, 56, 63, 70, 80, 90, 100, 110, 125, 140, 160];
// DIN 471 : [arbre, fond de gorge, largeur de gorge]
export const GORGES = [[8, 7.6, 0.9], [10, 9.6, 1.1], [12, 11.5, 1.1], [14, 13.4, 1.1], [15, 14.3, 1.1], [16, 15.2, 1.1], [17, 16.2, 1.1], [18, 17, 1.3], [20, 19, 1.3], [22, 21, 1.3], [24, 22.9, 1.3], [25, 23.9, 1.3], [26, 24.9, 1.3], [28, 26.6, 1.6], [30, 28.6, 1.6], [32, 30.3, 1.6], [35, 33, 1.6], [38, 36, 1.85], [40, 37.5, 1.85], [45, 42.5, 1.85], [50, 47, 2.15]];
// ISO 6411, centres de type A : [bout d'arbre jusqu'à, avant-trou, entrée]
export const CENTRES = [[12, 1.6, 3.35], [20, 2, 4.25], [28, 2.5, 5.3], [40, 3.15, 6.7], [99, 4, 8.5]];
// Surplats usuels des six pans
export const SURPLATS = [30, 34, 36, 41, 46, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 120];
