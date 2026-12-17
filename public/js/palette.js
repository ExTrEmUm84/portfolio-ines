(() => {
  const DUREE_CONFIRMATION = 1200;

  document.querySelectorAll("[data-hex]").forEach((bouton) => {
    const code = bouton.querySelector("code");
    const couleur = bouton.dataset.hex.toUpperCase();

    bouton.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(couleur);
        code.textContent = "Copié";
        setTimeout(() => {
          code.textContent = couleur;
        }, DUREE_CONFIRMATION);
      } catch {
        code.textContent = couleur;
      }
    });
  });
})();
