(() => {
  const grille = document.querySelector(".mosaique");
  const compteur = document.getElementById("compte");
  const boutons = [...document.querySelectorAll(".filtres button")];
  const cartes = [...grille.children];

  const appliquer = (filtre) => {
    boutons.forEach((bouton) => {
      bouton.setAttribute("aria-pressed", String(bouton.dataset.f === filtre));
    });
    cartes.forEach((carte) => {
      carte.hidden = filtre !== "" && !carte.dataset.f.split(" ").includes(filtre);
    });
    grille.classList.toggle("filtree", filtre !== "");
    const visibles = cartes.filter((carte) => !carte.hidden).length;
    compteur.textContent = `${visibles} projet${visibles > 1 ? "s" : ""}`;
  };

  boutons.forEach((bouton) => {
    bouton.addEventListener("click", () => {
      const changer = () => appliquer(bouton.dataset.f);
      if (document.startViewTransition) {
        document.startViewTransition(changer).ready.catch(() => {});
      } else {
        changer();
      }
    });
  });
})();
