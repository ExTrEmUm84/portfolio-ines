(() => {
  const FORMES = [
    { x: 0.15, y: 0.52, a: 0.3, b: 0.3, angle: 0, raideur: 0.05 },
    { x: 0.4, y: 0.56, a: 0.5, b: 0.26, angle: -0.38, raideur: 0.038 },
    { x: 0.64, y: 0.46, a: 0.46, b: 0.16, angle: 1.13, raideur: 0.06 },
    { x: 0.83, y: 0.5, a: 0.44, b: 0.21, angle: 1.57, raideur: 0.044 },
    { x: 0.55, y: 0.8, a: 0.1, b: 0.1, angle: 0, raideur: 0.085, suitLePointeur: true },
  ];
  const ANNEAUX = [
    { x: 0.19, y: 0.5, rayon: 0.45, raideur: 0.07 },
    { x: 0.33, y: 0.42, rayon: 0.34, raideur: 0.055 },
    { x: 0.29, y: 0.7, rayon: 0.25, raideur: 0.09 },
    { x: 0.9, y: 0.7, rayon: 0.21, raideur: 0.06 },
    { x: 0.85, y: 0.8, rayon: 0.14, raideur: 0.095 },
    { x: 0.6, y: 0.62, rayon: 0.2, raideur: 0.12, suitLePointeur: true },
  ];
  const FORCE_REPULSION = 0.34;
  const PORTEE_REPULSION = 0.75;
  const FROTTEMENT = 0.84;
  const ELASTICITE = 0.45;
  const VITESSE_ROTATION = 0.06;
  const SEUIL_REPOS = 0.03;
  const DUREE_IMAGE = 16.7;
  const LARGEUR_MOBILE = 760;
  const HAUTEUR_MAX = 3000;

  const SOMMETS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FRAGMENTS = `
    precision highp float;
    uniform vec2 resolution;
    uniform vec4 zoneTexte;
    uniform float echelle;
    uniform float pixel;
    uniform vec4 formes[${FORMES.length}];
    uniform float angles[${FORMES.length}];
    uniform vec3 anneaux[${ANNEAUX.length}];

    float fusion(float a, float b, float k) {
      float h = max(k - abs(a - b), 0.) / k;
      return min(a, b) - h * h * k * .25;
    }

    float ellipse(vec2 p, vec2 rayons, float angle) {
      float c = cos(angle);
      float s = sin(angle);
      p = vec2(c * p.x + s * p.y, -s * p.x + c * p.y);
      float k0 = length(p / rayons);
      float k1 = length(p / (rayons * rayons)) + 1e-6;
      return k0 * (k0 - 1.) / k1;
    }

    float distanceViolet(vec2 p) {
      float d = 1e5;
      for (int i = 0; i < ${FORMES.length}; i++) {
        d = fusion(d, ellipse(p - formes[i].xy, formes[i].zw, angles[i]), echelle * .13);
      }
      return d;
    }

    float distanceChrome(vec2 p) {
      float d = 1e5;
      for (int i = 0; i < ${ANNEAUX.length}; i++) {
        d = fusion(d, abs(length(p - anneaux[i].xy) - anneaux[i].z), echelle * .1);
      }
      return d - 1.1 * pixel;
    }

    vec3 chrome(vec2 p, float d, float violet) {
      vec2 dx = vec2(pixel, 0.);
      vec2 dy = vec2(0., pixel);
      vec2 pente = vec2(
        distanceChrome(p + dx) - distanceChrome(p - dx),
        distanceChrome(p + dy) - distanceChrome(p - dy)
      ) / (2. * pixel);
      float epaisseur = clamp(-d / (echelle * .026), 0., 1.);
      vec2 n = pente * sqrt(1. - epaisseur);
      float z = sqrt(max(0., 1. - dot(n, n)));
      float reflet = .5 + .5 * sin(n.y * 4.6 - n.x * 3.1 + z * 2.4);
      float lumiere = mix(.2, .98, smoothstep(.12, .88, reflet));
      vec3 source = normalize(vec3(-.45, -.6, .66));
      lumiere += pow(max(0., dot(normalize(vec3(n, z + .001)), source)), 22.) * .5;
      return min(mix(vec3(lumiere), lumiere * vec3(.86, .74, 1.), violet * .55), 1.);
    }

    void main() {
      vec2 p = vec2(gl_FragCoord.x, resolution.y - gl_FragCoord.y);
      float violet = clamp(.5 - distanceViolet(p), 0., 1.);
      vec4 couleur = vec4(.627, .31, 1., 1.) * violet;
      float d = distanceChrome(p);
      if (d < 1.) {
        vec2 ecart = max(abs(p - zoneTexte.xy) - zoneTexte.zw, 0.);
        float opacite = clamp(.5 - d, 0., 1.) * smoothstep(0., 26. * pixel, length(ecart));
        couleur = mix(couleur, vec4(chrome(p, d, violet), 1.), opacite);
      }
      gl_FragColor = couleur;
    }`;

  const section = document.querySelector(".ouverture");
  const scene = section.querySelector(".scene");
  const presentation = section.querySelector(".chapo p");
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false });
  if (!gl) return;

  const creerProgramme = () => {
    const programme = gl.createProgram();
    const sources = [
      [gl.VERTEX_SHADER, SOMMETS],
      [gl.FRAGMENT_SHADER, FRAGMENTS],
    ];
    sources.forEach(([type, source]) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(programme, shader);
    });
    gl.linkProgram(programme);
    return gl.getProgramParameter(programme, gl.LINK_STATUS) ? programme : null;
  };

  const programme = creerProgramme();
  if (!programme) return;

  gl.useProgram(programme);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const sommet = gl.getAttribLocation(programme, "a");
  gl.enableVertexAttribArray(sommet);
  gl.vertexAttribPointer(sommet, 2, gl.FLOAT, false, 0, 0);

  const variable = (nom) => gl.getUniformLocation(programme, nom);
  const variables = {
    resolution: variable("resolution"),
    zoneTexte: variable("zoneTexte"),
    echelle: variable("echelle"),
    pixel: variable("pixel"),
    formes: variable("formes"),
    angles: variable("angles"),
    anneaux: variable("anneaux"),
  };

  const animationsReduites = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const immobile = { px: 0, py: 0, vx: 0, vy: 0, rotation: 0 };
  const formes = FORMES.map((forme) => ({ ...forme, ...immobile }));
  const anneaux = ANNEAUX.map((anneau) => ({ ...anneau, ...immobile }));
  const elements = [...formes, ...anneaux];
  elements.forEach((element, position) => {
    element.sens = position % 2 === 0 ? -1 : 1;
  });

  let largeur = 0;
  let hauteur = 0;
  let hautScene = 0;
  let hauteurScene = 1;
  let echelle = 1;
  let densite = 1;
  let pointeur = null;
  let visible = true;
  let animation = 0;
  let instantPrecedent = 0;

  const destination = (element) => {
    let x = element.x * largeur;
    let y = hautScene + element.y * hauteurScene;
    if (animationsReduites) return [x, y];
    x += element.sens * window.scrollY * 0.05;
    y += element.sens * window.scrollY * 0.12;
    if (!pointeur) return [x, y];
    if (element.suitLePointeur) return pointeur;
    const dx = x - pointeur[0];
    const dy = y - pointeur[1];
    const distance = Math.hypot(dx, dy) || 1;
    const portee = distance / (echelle * PORTEE_REPULSION);
    const force = echelle * FORCE_REPULSION * Math.exp(-(portee ** 2));
    x += (dx / distance) * force - (pointeur[0] - largeur / 2) * 0.05 * element.sens;
    y += (dy / distance) * force - (pointeur[1] - hauteur / 2) * 0.07 * element.sens;
    return [x, y];
  };

  const inclinaison = (forme) => {
    if (!pointeur || animationsReduites) return 0;
    const amplitude = forme.b < 0.2 ? -0.5 : 0.35;
    return (pointeur[0] / largeur - 0.5) * amplitude;
  };

  const dessiner = () => {
    const unite = echelle * densite;
    gl.uniform2f(variables.resolution, canvas.width, canvas.height);
    gl.uniform1f(variables.echelle, unite);
    gl.uniform1f(variables.pixel, densite);
    gl.uniform4fv(
      variables.formes,
      formes.flatMap(({ px, py, a, b }) => [px * densite, py * densite, a * unite, b * unite]),
    );
    gl.uniform1fv(
      variables.angles,
      formes.map(({ angle, rotation }) => angle + rotation),
    );
    gl.uniform3fv(
      variables.anneaux,
      anneaux.flatMap(({ px, py, rayon }) => [px * densite, py * densite, rayon * unite]),
    );
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const deplacer = (element, pas) => {
    const [x, y] = destination(element);
    const frein = FROTTEMENT ** pas;
    const rappel = element.raideur * ELASTICITE * pas;
    element.vx = (element.vx + (x - element.px) * rappel) * frein;
    element.vy = (element.vy + (y - element.py) * rappel) * frein;
    element.px += element.vx * pas;
    element.py += element.vy * pas;
    return Math.max(
      Math.abs(element.vx),
      Math.abs(element.vy),
      Math.abs(x - element.px) * 0.1,
      Math.abs(y - element.py) * 0.1,
    );
  };

  const pivoter = (forme, pas) => {
    const ecart = (inclinaison(forme) - forme.rotation) * VITESSE_ROTATION * pas;
    forme.rotation += ecart;
    return Math.abs(ecart) * 100;
  };

  const animer = (instant) => {
    const pas = Math.min(3, (instant - instantPrecedent) / DUREE_IMAGE || 1);
    instantPrecedent = instant;
    const mouvement = Math.max(
      ...elements.map((element) => deplacer(element, pas)),
      ...formes.map((forme) => pivoter(forme, pas)),
    );
    dessiner();
    animation = visible && mouvement > SEUIL_REPOS ? requestAnimationFrame(animer) : 0;
  };

  const lancer = () => {
    if (animation || !visible || animationsReduites) return;
    instantPrecedent = performance.now();
    animation = requestAnimationFrame(animer);
  };

  const mesurer = () => {
    const cadre = section.getBoundingClientRect();
    const cadreScene = scene.getBoundingClientRect();
    const cadreTexte = presentation.getBoundingClientRect();
    largeur = cadre.width;
    hauteur = Math.min(cadre.height, HAUTEUR_MAX);
    hautScene = cadreScene.top - cadre.top;
    hauteurScene = cadreScene.height;
    echelle =
      largeur > LARGEUR_MOBILE ? Math.min(hauteurScene * 0.98, largeur * 0.4) : largeur * 0.62;
    densite = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(largeur * densite);
    canvas.height = Math.round(hauteur * densite);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform4f(
      variables.zoneTexte,
      (cadreTexte.left - cadre.left + cadreTexte.width / 2) * densite,
      (cadreTexte.top - cadre.top + cadreTexte.height / 2) * densite,
      (cadreTexte.width / 2) * densite,
      (cadreTexte.height / 2) * densite,
    );
    elements.forEach((element) => {
      [element.px, element.py] = destination(element);
      element.vx = 0;
      element.vy = 0;
    });
    dessiner();
  };

  const viser = (evenement) => {
    const cadre = section.getBoundingClientRect();
    pointeur = [evenement.clientX - cadre.left, evenement.clientY - cadre.top];
    lancer();
  };

  const relacher = () => {
    pointeur = null;
    lancer();
  };

  canvas.setAttribute("aria-hidden", "true");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  section.style.position = "relative";
  section.style.overflow = "hidden";
  section.prepend(canvas);
  section.classList.add("vivante");

  section.addEventListener("pointermove", viser, { passive: true });
  section.addEventListener("pointerdown", viser, { passive: true });
  section.addEventListener("pointerleave", relacher);
  section.addEventListener("pointercancel", relacher);
  window.addEventListener("scroll", lancer, { passive: true });
  canvas.addEventListener("webglcontextlost", () => {
    canvas.remove();
    section.classList.remove("vivante");
  });

  new IntersectionObserver(([entree]) => {
    visible = entree.isIntersecting;
    lancer();
  }).observe(section);
  new ResizeObserver(mesurer).observe(section);
  mesurer();
  document.fonts.ready.then(mesurer);
})();
