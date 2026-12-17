// Ouverture : formes violettes liquides et anneaux chromés, sensibles à la souris, au doigt et au défilement.
(() => {
  const section = document.querySelector(".ouverture"), zone = section.querySelector(".scene");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  // Hors du flux quoi qu'il arrive : le dessin ne doit jamais pouvoir agrandir la section
  canvas.style.cssText = "position:absolute;top:0;left:0;width:100%;height:100%;pointer-events:none";
  section.style.position = "relative"; section.style.overflow = "hidden";
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return; // le dessin SVG de secours reste affiché

  const NE = 5, NR = 6;
  const vert = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const frag = `precision highp float;
uniform vec2 res;uniform vec4 tx;uniform float S,px;uniform vec4 e[${NE}];uniform float er[${NE}];uniform vec3 r[${NR}];
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float ell(vec2 p,vec2 q,float t){float c=cos(t),s=sin(t);p=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);float k0=length(p/q),k1=length(p/(q*q))+1e-6;return k0*(k0-1.)/k1;}
float violet(vec2 p){float d=1e5;for(int i=0;i<${NE};i++)d=smin(d,ell(p-e[i].xy,e[i].zw,er[i]),S*.13);return d;}
float fil(vec2 p){float d=1e5;for(int i=0;i<${NR};i++)d=smin(d,abs(length(p-r[i].xy)-r[i].z),S*.1);return d-1.1*px;}
void main(){
  vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);
  float v=clamp(.5-violet(p),0.,1.);
  vec4 c=vec4(.627,.31,1.,1.)*v;
  float f=fil(p);
  if(f<1.){
    float h=px;
    vec2 g=vec2(fil(p+vec2(h,0.))-fil(p-vec2(h,0.)),fil(p+vec2(0.,h))-fil(p-vec2(0.,h)))/(2.*h);
    float m=clamp(-f/(S*.026),0.,1.);
    vec2 xy=g*sqrt(1.-m);float z=sqrt(max(0.,1.-dot(xy,xy)));
    float b=.5+.5*sin(xy.y*4.6-xy.x*3.1+z*2.4);
    float l=mix(.2,.98,smoothstep(.12,.88,b));
    l+=pow(max(0.,dot(normalize(vec3(xy,z+.001)),normalize(vec3(-.45,-.6,.66)))),22.)*.5;
    vec3 ch=mix(vec3(l),vec3(l)*vec3(.86,.74,1.),v*.55);
    vec2 q=max(abs(p-tx.xy)-tx.zw,0.);
    float a=clamp(.5-f,0.,1.)*smoothstep(0.,26.*px,length(q)); // le chrome s'efface sous le texte
    c=mix(c,vec4(min(ch,1.),1.),a);
  }
  gl_FragColor=c;
}`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(prog)); return; }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, "a");
  gl.vertexAttribPointer(gl.getAttribLocation(prog, "a"), 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { res: U("res"), S: U("S"), px: U("px"), e: U("e"), er: U("er"), r: U("r"), tx: U("tx") };
  section.prepend(canvas); section.classList.add("vivante");

  // x, y dans la scène (0 à 1), tailles relatives à S ; suit : la forme accompagne le curseur
  const formes = [
    { x: .15, y: .52, a: .30, b: .30, t: 0, k: .050 },
    { x: .40, y: .56, a: .50, b: .26, t: -.38, k: .038 },
    { x: .64, y: .46, a: .46, b: .16, t: 1.13, k: .060 },
    { x: .83, y: .50, a: .44, b: .21, t: 1.57, k: .044 },
    { x: .55, y: .80, a: .10, b: .10, t: 0, k: .085, suit: 1 },
    { x: .19, y: .50, a: .45, anneau: 1, k: .070 },
    { x: .33, y: .42, a: .34, anneau: 1, k: .055 },
    { x: .29, y: .70, a: .25, anneau: 1, k: .090 },
    { x: .90, y: .70, a: .21, anneau: 1, k: .060 },
    { x: .85, y: .80, a: .14, anneau: 1, k: .095 },
    { x: .60, y: .62, a: .20, anneau: 1, k: .120, suit: 1 },
  ].map(f => ({ ...f, px: 0, py: 0, vx: 0, vy: 0, rot: 0 }));

  let W = 0, H = 0, S = 1, dpr = 1, haut = 0, zh = 1, souris = null, vue = true, boucle = 0;
  const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cible = f => {
    let x = f.x * W, y = haut + f.y * zh;
    if (calme) return [x, y];
    const i = formes.indexOf(f), sens = i % 2 ? 1 : -1;
    y += sens * scrollY * .12; x += sens * scrollY * .05;
    if (!souris) return [x, y];
    if (f.suit) return souris;
    const dx = x - souris[0], dy = y - souris[1], d = Math.hypot(dx, dy) || 1;
    const force = S * .34 * Math.exp(-((d / (S * .75)) ** 2)); // le curseur repousse ce qui est proche
    x += dx / d * force - (souris[0] - W / 2) * .05 * sens;
    y += dy / d * force - (souris[1] - H / 2) * .07 * sens;
    return [x, y];
  };

  const dessiner = () => {
    const e = [], er = [], r = [];
    for (const f of formes) {
      if (f.anneau) r.push(f.px * dpr, f.py * dpr, f.a * S * dpr);
      else { e.push(f.px * dpr, f.py * dpr, f.a * S * dpr, f.b * S * dpr); er.push(f.t + f.rot); }
    }
    gl.uniform2f(u.res, canvas.width, canvas.height);
    gl.uniform1f(u.S, S * dpr); gl.uniform1f(u.px, dpr);
    gl.uniform4fv(u.e, e); gl.uniform1fv(u.er, er); gl.uniform3fv(u.r, r);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let avant = 0;
  const image = t => {
    const pas = Math.min(3, (t - avant) / 16.7 || 1); avant = t;
    let bouge = 0;
    for (const f of formes) {
      const [x, y] = cible(f);
      const frein = Math.pow(.84, pas);
      f.vx = (f.vx + (x - f.px) * f.k * .45 * pas) * frein;
      f.vy = (f.vy + (y - f.py) * f.k * .45 * pas) * frein;
      f.px += f.vx * pas; f.py += f.vy * pas;
      const inclinaison = souris && !calme ? (souris[0] / W - .5) * (f.b < .2 ? -.5 : .35) : 0;
      const dr = (inclinaison - f.rot) * .06 * pas; f.rot += dr;
      bouge = Math.max(bouge, Math.abs(f.vx), Math.abs(f.vy), Math.abs(x - f.px) * .1, Math.abs(y - f.py) * .1, Math.abs(dr) * 100);
    }
    dessiner();
    boucle = vue && bouge > .03 ? requestAnimationFrame(image) : 0; // tout est posé : plus aucun calcul
  };
  const lancer = () => { if (!boucle && vue && !calme) { avant = performance.now(); boucle = requestAnimationFrame(image); } };

  const mesurer = () => {
    const b = section.getBoundingClientRect(), z = zone.getBoundingClientRect(), large = b.width > 760;
    W = b.width; H = Math.min(b.height, 3000); haut = z.top - b.top; zh = z.height;
    S = large ? Math.min(zh * .98, W * .40) : W * .62;
    dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const q = section.querySelector(".chapo p").getBoundingClientRect();
    gl.uniform4f(u.tx, (q.left - b.left + q.width / 2) * dpr, (q.top - b.top + q.height / 2) * dpr, q.width / 2 * dpr, q.height / 2 * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    for (const f of formes) { [f.px, f.py] = cible(f); f.vx = f.vy = 0; }
    dessiner();
  };

  const viser = ev => { const b = section.getBoundingClientRect(); souris = [ev.clientX - b.left, ev.clientY - b.top]; lancer(); };
  section.addEventListener("pointermove", viser, { passive: true });
  section.addEventListener("pointerdown", viser, { passive: true });
  section.addEventListener("pointerleave", () => { souris = null; lancer(); });
  section.addEventListener("pointercancel", () => { souris = null; lancer(); });
  addEventListener("scroll", lancer, { passive: true });
  new IntersectionObserver(([x]) => { vue = x.isIntersecting; lancer(); }).observe(section);
  new ResizeObserver(mesurer).observe(section);
  canvas.addEventListener("webglcontextlost", () => { canvas.remove(); section.classList.remove("vivante"); });
  mesurer();
  document.fonts.ready.then(mesurer);
})();
