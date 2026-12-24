// Menu repliable du téléphone : bouton, Échap, ou choix d'un lien.
const b = document.querySelector(".menu"), nav = document.getElementById("nav");
const ouvrir = (o) => { b.setAttribute("aria-expanded", o); nav.classList.toggle("ouvert", o); };
document.documentElement.classList.add("js");
b.addEventListener("click", () => ouvrir(b.getAttribute("aria-expanded") !== "true"));
nav.addEventListener("click", (e) => e.target.closest("a") && ouvrir(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && b.getAttribute("aria-expanded") === "true") { ouvrir(false); b.focus(); } });
