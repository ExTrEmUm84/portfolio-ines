// Filtres de la grille
const grille = document.querySelector(".mosaique");
if (grille) {
  const boutons = [...document.querySelectorAll(".filtres button")];
  const cartes = [...grille.children];
  const appliquer = f => {
    boutons.forEach(b => b.setAttribute("aria-pressed", b.dataset.f === f));
    cartes.forEach(c => { c.hidden = Boolean(f) && !c.dataset.f.split(" ").includes(f); });
    grille.classList.toggle("filtree", Boolean(f));
    const n = cartes.filter(c => !c.hidden).length;
    document.getElementById("compte").textContent = `${n} projet${n > 1 ? "s" : ""}`;
  };
  boutons.forEach(b => b.addEventListener("click", () => {
    const f = () => appliquer(b.dataset.f);
    document.startViewTransition ? document.startViewTransition(f).ready.catch(() => {}) : f();
  }));
}

// Palette : un clic copie le code couleur
document.querySelectorAll("[data-hex]").forEach(b => b.addEventListener("click", async () => {
  const code = b.querySelector("code"), hex = b.dataset.hex.toUpperCase();
  try { await navigator.clipboard.writeText(hex); code.textContent = "Copié"; }
  catch { code.textContent = hex; }
  setTimeout(() => { code.textContent = hex; }, 1200);
}));

// Vidéos : lecture seulement à l'écran ; commandes manuelles si l'animation est réduite
const videos = document.querySelectorAll("video");
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  videos.forEach(v => { v.controls = true; });
} else {
  const io = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => {
    if (isIntersecting) v.play().catch(() => { v.controls = true; });
    else v.pause();
  }), { rootMargin: "100px" });
  videos.forEach(v => io.observe(v));
}
