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

// Galerie : un clic ouvre le carrousel plein écran, aux couleurs du projet
const medias = [...document.querySelectorAll(".galerie img, .galerie video")];
if (medias.length && window.HTMLDialogElement) {
  const boite = document.createElement("dialog");
  boite.className = "carrousel";
  boite.setAttribute("aria-label", "Visuels du projet en plein écran");
  const fleche = d => `<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="${d}"/></svg>`;
  boite.innerHTML = `<div class="piste" tabindex="-1"></div><p class="rangn" aria-live="polite"></p>
<button type="button" class="fermer" aria-label="Fermer">${fleche("M5 5l14 14M19 5L5 19")}</button>
<button type="button" class="prec" aria-label="Visuel précédent">${fleche("M15 4l-8 8 8 8")}</button>
<button type="button" class="suiv" aria-label="Visuel suivant">${fleche("M9 4l8 8-8 8")}</button>`;
  document.body.append(boite);
  const piste = boite.querySelector(".piste"), rang = boite.querySelector(".rangn");
  const doux = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth";
  let i = 0;

  const vues = medias.map(m => {
    const vue = document.createElement("div"), c = m.cloneNode();
    vue.className = "vue";
    if (c.tagName === "VIDEO") { c.controls = true; c.preload = "none"; }
    else { c.loading = "lazy"; c.sizes = "100vw"; }
    // agrandi au maximum dans l'écran, sans déformer ni couper
    c.style.setProperty("--r", m.getAttribute("width") / m.getAttribute("height"));
    vue.append(c); piste.append(vue);
    return vue;
  });
  if (vues.length < 2) boite.classList.add("seul");

  const marquer = n => {
    i = n;
    rang.textContent = `${n + 1} / ${vues.length}`;
    vues.forEach((v, k) => {
      v.inert = k !== n;
      const film = v.querySelector("video");
      if (film) k === n && boite.open && doux === "smooth" ? film.play().catch(() => {}) : film.pause();
      if (Math.abs(k - n) < 2 && v.firstChild.loading) v.firstChild.loading = "eager"; // voisins prêts d'avance
    });
  };
  const aller = (n, comment = doux) => {
    const bout = n < 0 || n >= vues.length; // après le dernier, on revient au premier
    n = (n + vues.length) % vues.length;
    piste.scrollTo({ left: n * piste.clientWidth, behavior: bout ? "instant" : comment });
    marquer(n);
  };
  const ouvrir = n => {
    boite.showModal();
    document.documentElement.style.overflow = "hidden";
    aller(n, "instant");
    piste.focus({ preventScroll: true });
  };

  let pause;
  piste.addEventListener("scroll", () => { // balayage au doigt ou au trackpad
    clearTimeout(pause);
    pause = setTimeout(() => {
      const n = Math.round(piste.scrollLeft / piste.clientWidth);
      if (boite.open && n !== i) marquer(n);
    }, 120);
  }, { passive: true });
  boite.querySelector(".prec").addEventListener("click", () => aller(i - 1));
  boite.querySelector(".suiv").addEventListener("click", () => aller(i + 1));
  boite.querySelector(".fermer").addEventListener("click", () => boite.close());
  boite.addEventListener("click", e => { if (e.target.classList.contains("vue")) boite.close(); });
  boite.addEventListener("keydown", e => {
    const n = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: vues.length - 1 }[e.key];
    if (n !== undefined) { e.preventDefault(); aller(n); }
  });
  boite.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    vues.forEach(v => v.querySelector("video")?.pause());
    boutons[i].focus({ preventScroll: true });
    boutons[i].scrollIntoView({ block: "nearest", behavior: "instant" });
  });
  addEventListener("resize", () => { if (boite.open) aller(i, "instant"); });

  const enBouton = (m, n) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "agrandir";
    b.setAttribute("aria-label", `Agrandir le visuel ${n + 1}`);
    m.replaceWith(b); b.append(m);
    b.addEventListener("click", () => ouvrir(n));
    return b;
  };
  const boutons = medias.map(enBouton);
  // Les vignettes du design system ouvrent le même carrousel
  const nom = m => (m.getAttribute("src") || "").split("/").pop().replace(/(-700)?\.\w+$/, "");
  document.querySelectorAll(".supports img").forEach(m => {
    const n = medias.findIndex(x => nom(x) === nom(m));
    if (n >= 0) enBouton(m, n);
  });
}
