(() => {
  const medias = [...document.querySelectorAll(".galerie img, .galerie video")];
  if (medias.length === 0 || !window.HTMLDialogElement) return;

  const DELAI_FIN_DEFILEMENT = 120;
  const CROIX = "M5 5l14 14M19 5L5 19";
  const FLECHE_GAUCHE = "M15 4l-8 8 8 8";
  const FLECHE_DROITE = "M9 4l8 8-8 8";
  const animationsReduites = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const defilement = animationsReduites ? "instant" : "smooth";

  let courant = 0;
  let minuterie = 0;

  const bouton = (classe, description, trace) => `
    <button type="button" class="${classe}" aria-label="${description}">
      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor"
        stroke-width="2.5" aria-hidden="true"><path d="${trace}"/></svg>
    </button>`;

  const boite = document.createElement("dialog");
  boite.className = "carrousel";
  boite.setAttribute("aria-label", "Visuels du projet en plein écran");
  boite.innerHTML = `
    <div class="piste" tabindex="-1"></div>
    <p class="rangn" aria-live="polite"></p>
    ${bouton("fermer", "Fermer", CROIX)}
    ${bouton("prec", "Visuel précédent", FLECHE_GAUCHE)}
    ${bouton("suiv", "Visuel suivant", FLECHE_DROITE)}`;
  document.body.append(boite);

  const piste = boite.querySelector(".piste");
  const compteur = boite.querySelector(".rangn");

  const creerVue = (media) => {
    const vue = document.createElement("div");
    const copie = media.cloneNode();
    const proportion = media.getAttribute("width") / media.getAttribute("height");
    vue.className = "vue";
    copie.style.setProperty("--proportion", proportion);
    if (copie.tagName === "VIDEO") {
      copie.controls = true;
      copie.preload = "none";
    } else {
      copie.loading = "lazy";
      copie.sizes = "100vw";
    }
    vue.append(copie);
    piste.append(vue);
    return vue;
  };

  const vues = medias.map(creerVue);
  boite.classList.toggle("seul", vues.length < 2);

  const afficher = (numero) => {
    courant = numero;
    compteur.textContent = `${numero + 1} / ${vues.length}`;
    vues.forEach((vue, position) => {
      const media = vue.firstElementChild;
      const active = position === numero;
      vue.inert = !active;
      if (media.tagName === "VIDEO") {
        if (active && boite.open && !animationsReduites) media.play().catch(() => {});
        else media.pause();
      } else if (Math.abs(position - numero) < 2) {
        media.loading = "eager";
      }
    });
  };

  const aller = (demande, comportement = defilement) => {
    const boucle = demande < 0 || demande >= vues.length;
    const numero = (demande + vues.length) % vues.length;
    piste.scrollTo({
      left: numero * piste.clientWidth,
      behavior: boucle ? "instant" : comportement,
    });
    afficher(numero);
  };

  const ouvrir = (numero) => {
    boite.showModal();
    document.documentElement.style.overflow = "hidden";
    aller(numero, "instant");
    piste.focus({ preventScroll: true });
  };

  const rendreCliquable = (media, numero) => {
    const declencheur = document.createElement("button");
    declencheur.type = "button";
    declencheur.className = "agrandir";
    declencheur.setAttribute("aria-label", `Agrandir le visuel ${numero + 1}`);
    media.replaceWith(declencheur);
    declencheur.append(media);
    declencheur.addEventListener("click", () => ouvrir(numero));
    return declencheur;
  };

  const declencheurs = medias.map(rendreCliquable);

  const nomDuVisuel = (media) =>
    media
      .getAttribute("src")
      .split("/")
      .pop()
      .replace(/(-700)?\.\w+$/, "");

  document.querySelectorAll(".supports img").forEach((vignette) => {
    const numero = medias.findIndex((media) => nomDuVisuel(media) === nomDuVisuel(vignette));
    if (numero >= 0) rendreCliquable(vignette, numero);
  });

  piste.addEventListener(
    "scroll",
    () => {
      clearTimeout(minuterie);
      minuterie = setTimeout(() => {
        const numero = Math.round(piste.scrollLeft / piste.clientWidth);
        if (boite.open && numero !== courant) afficher(numero);
      }, DELAI_FIN_DEFILEMENT);
    },
    { passive: true },
  );

  boite.querySelector(".prec").addEventListener("click", () => aller(courant - 1));
  boite.querySelector(".suiv").addEventListener("click", () => aller(courant + 1));
  boite.querySelector(".fermer").addEventListener("click", () => boite.close());

  boite.addEventListener("click", (evenement) => {
    if (evenement.target.classList.contains("vue")) boite.close();
  });

  boite.addEventListener("keydown", (evenement) => {
    const destinations = {
      ArrowLeft: courant - 1,
      ArrowRight: courant + 1,
      Home: 0,
      End: vues.length - 1,
    };
    const destination = destinations[evenement.key];
    if (destination === undefined) return;
    evenement.preventDefault();
    aller(destination);
  });

  boite.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    boite.querySelectorAll("video").forEach((video) => video.pause());
    declencheurs[courant].focus({ preventScroll: true });
    declencheurs[courant].scrollIntoView({ block: "nearest", behavior: "instant" });
  });

  window.addEventListener("resize", () => {
    if (boite.open) aller(courant, "instant");
  });
})();
