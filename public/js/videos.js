(() => {
  const videos = document.querySelectorAll(".galerie video");

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    videos.forEach((video) => {
      video.controls = true;
    });
    return;
  }

  const observateur = new IntersectionObserver(
    (entrees) => {
      entrees.forEach(({ target: video, isIntersecting }) => {
        if (isIntersecting) {
          video.play().catch(() => {
            video.controls = true;
          });
        } else {
          video.pause();
        }
      });
    },
    { rootMargin: "100px" },
  );

  videos.forEach((video) => observateur.observe(video));
})();
