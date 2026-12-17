#!/usr/bin/env python3
"""Construit le site dans docs/ : python3 build.py
Textes et design systems : contenu/<projet>.json. Images des galeries : galeries.json."""
import hashlib, json, math, pathlib, re, sys
from html import escape

ICI = pathlib.Path(__file__).parent
SITE = ICI / "docs"
G = json.loads((ICI / "galeries.json").read_text(encoding="utf-8"))
INSTA = "https://www.instagram.com/graph.ines/"
LINKEDIN = "https://www.linkedin.com/in/ines-delplanque-87419524b/"
MAIL = "inesdelplanque@outlook.com"
TEL, TEL_AFFICHE = "+33645531560", "06 45 53 15 60"

# Ordre de la grille d'accueil et du parcours « projet suivant »
ORDRE = ["delta-festival-branding", "la-ruche", "octobre-rose", "delta-festival-signaletique", "contre-pied", "filigrane", "enako", "moon-marseille",
         "la-boite-collector", "omnidia", "blocos", "luxe-packshot", "sprite-en-fete", "multi-languages", "ici-la-bas"]
# Construits mais absents de la grille, comme sur le site d'origine
HORS_GRILLE = ["ajn-archibook"]

FILTRES = {"branding": "Branding", "campagne": "Campagne", "evenement": "Événementiel", "packaging": "Packaging & merch",
           "digital": "Digital", "espace": "Scénographie", "editorial": "Édition & typo"}

EXPERTISES = [
 ("Direction artistique", "Une idée forte, puis chaque support qui la raconte sans la diluer.", ["delta-festival-branding", "octobre-rose"]),
 ("Branding et design system", "Logo, palette, lettrages, motifs et règles d’usage : une marque qui tient partout.", ["la-ruche", "delta-festival-branding", "contre-pied"]),
 ("Événementiel et signalétique", "Des lieux que l’on comprend au premier regard et que l’on a envie de photographier.", ["delta-festival-signaletique", "filigrane"]),
 ("Campagne, print et motion", "De l’affiche au format animé, une même accroche visuelle pour la rue et pour l’écran.", ["octobre-rose", "sprite-en-fete", "luxe-packshot"]),
 ("Packaging et merchandising", "Des objets que l’on prend en main, que l’on garde et que l’on porte.", ["enako", "la-ruche", "moon-marseille"]),
 ("UI et webdesign", "Des interfaces avec du caractère, pensées pour l’ordinateur et le mobile.", ["la-boite-collector"]),
 ("Scénographie", "Le graphisme sort de la page et occupe l’espace, la vitrine, la lumière.", ["omnidia", "filigrane", "ici-la-bas"]),
 ("Création typographique", "Des lettres dessinées sur mesure quand aucune autre ne convient.", ["blocos", "multi-languages"]),
]

C = {s: json.loads((ICI / "contenu" / f"{s}.json").read_text(encoding="utf-8")) for s in ORDRE + HORS_GRILLE}
VIGNETTES = {c["slug"]: c for c in G["_grille"]}


def v(f):
    """Adresse d'un fichier avec son empreinte : le navigateur ne mélange jamais deux versions."""
    return f"{f}?v={hashlib.md5((SITE / f).read_bytes()).hexdigest()[:8]}"


def lum(h):
    v = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    v = [x / 12.92 if x <= .03928 else ((x + .055) / 1.055) ** 2.4 for x in v]
    return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]


def contraste(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


def sur(h):
    return "#000000" if contraste(h, "#000000") >= contraste(h, "#ffffff") else "#ffffff"


def verifier():
    err = []
    for s, c in C.items():
        t = c["theme"]
        if contraste(t["fond"], t["encre"]) < 4.5: err.append(f"{s} : contraste {contraste(t['fond'], t['encre']):.1f}")
        for f in c["filtres"]:
            if f not in FILTRES: err.append(f"{s} : filtre inconnu {f}")
        y = c["systeme"]
        for b in [y["lettrage"], *y["motifs"]]:
            if not (SITE / "img" / b["img"]).exists(): err.append(f"{s} : image absente {b['img']}")
        if G[s]["items"][c["couverture"] - 1]["video"]: err.append(f"{s} : couverture en vidéo")
        if "—" in json.dumps(c, ensure_ascii=False): err.append(f"{s} : tiret cadratin")
    if err: sys.exit("\n".join(err))


def texte(t):  # seul l'italique est admis dans les contenus
    return re.sub(r"&lt;(/?i)&gt;", r"<\1>", escape(t, quote=False))


def image(n, w, h, alt, base, sizes, lazy=True, extra=""):
    petit = f"{base}img/{n}-700.webp 700w, " if (SITE / "img" / f"{n}-700.webp").exists() and w > 700 else ""
    return (f'<img src="{base}img/{n}.webp" srcset="{petit}{base}img/{n}.webp {min(w, 1400)}w" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{escape(alt)}"{" loading=lazy" if lazy else " fetchpriority=high"}{extra}>')


def page(titre, desc, corps, base="", style="", classe=""):
    corps = re.sub(r" ([:?!;»])", "\u00a0\\1", corps).replace("« ", "«\u00a0")  # espaces insécables
    return f"""<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{escape(titre)}</title>
<meta name="robots" content="noindex">
<meta name="description" content="{escape(desc)}">
<link rel="icon" href="{base}favicon.svg" type="image/svg+xml">
<link rel="preload" href="{base}fonts/archivo.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}{v("style.css")}">
</head>
<body class="{classe}" style="{style}">
<a class="evite" href="#contenu">Aller au contenu</a>
<header class="barre"><a class="nom" href="{base}index.html">Inès Delplanque</a>
<nav aria-label="Principale"><a href="{base}index.html#projets">Projets</a><a class="large" href="{base}index.html#expertises">Expertises</a><a class="large" href="{base}index.html#apropos">À propos</a><a class="contact" href="mailto:{MAIL}">Contact</a></nav></header>
{corps}
<script src="{base}{v("site.js")}"></script>
</body>
</html>
"""


def bande(c):
    return '<span class="bande" aria-hidden="true">' + "".join(f'<i style="background:{p["hex"]}"></i>' for p in c["systeme"]["palette"]) + "</span>"


def carte(s):
    c = C[s]
    v = VIGNETTES.get(s)
    if not v:
        it = G[s]["items"][c.get("vignette", c["couverture"]) - 1]; v = dict(img=it["img"], w0=it["w0"], h0=it["h0"])
    return f"""<li data-f="{' '.join(c['filtres'])}" style="view-transition-name:c-{s}"><a href="projets/{s}.html">
<span class="cadre">{image(v["img"], v["w0"], v["h0"], "", "", "(max-width:760px) 94vw, 56vw")}</span>{bande(c)}
<h3>{escape(c["titre"])}</h3><p>{escape(c["discipline"])}</p></a></li>"""


def accueil():
    n = {f: sum(f in C[s]["filtres"] for s in ORDRE) for f in FILTRES}
    boutons = '<button type="button" data-f="" aria-pressed="true">Tout</button>' + "".join(
        f'<button type="button" data-f="{k}" aria-pressed="false">{escape(v)}</button>' for k, v in FILTRES.items() if n[k])
    exp = "".join(f"""<li><h3>{t}</h3><p>{d}</p><p class="preuves">{"".join(f'<a href="projets/{s}.html">{escape(C[s]["titre"])}</a>' for s in ps)}</p></li>""" for t, d, ps in EXPERTISES)
    return page("Inès Delplanque, directrice artistique et designer graphique freelance",
        "Directrice artistique et designer graphique freelance entre Lille et Nice. Branding, design systems, campagnes, packaging, événementiel, webdesign et scénographie.", f"""
<main id="contenu">
<section class="ouverture">
<h1>Inès <span>Delplanque</span></h1>
<div class="chapo"><p>Directrice artistique et designer graphique freelance. Je crée des univers de marque qui se voient de loin et se retiennent longtemps.</p>
<p class="actions"><a class="bouton plein" href="#projets">Voir les projets</a><a class="bouton" href="mailto:{MAIL}">Me confier un projet</a></p></div>
<div class="scene"><svg viewBox="0 0 1440 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="#a04fff"><circle cx="216" cy="290" r="165"/><ellipse cx="576" cy="313" rx="275" ry="143" transform="rotate(-22 576 313)"/><ellipse cx="921" cy="258" rx="253" ry="88" transform="rotate(65 921 258)"/><ellipse cx="1195" cy="280" rx="115" ry="242"/></svg></div>
</section>
<section class="projets" id="projets">
<div class="tete"><h2>Projets</h2><div class="filtres" role="group" aria-label="Filtrer par expertise">{boutons}</div></div>
<p class="sr" role="status" id="compte"></p>
<ul class="mosaique">{"".join(carte(s) for s in ORDRE)}</ul>
</section>
<section class="expertises" id="expertises">
<h2>Ce que je fais pour vous</h2>
<ul>{exp}</ul>
</section>
</main>
<footer class="apropos" id="apropos">
<h2>Entre les lignes</h2>
<div class="bio"><p>Créer des images qui racontent, des compositions qui touchent, des univers que l’on n’oublie pas.</p>
<p>Mon travail puise souvent dans le passé : objets oubliés, souvenirs de famille, images vintage. J’en fais une nostalgie joyeuse, au service de projets bien d’aujourd’hui. Curieuse et engagée, j’avance avec réflexion, intuition et sensibilité.</p></div>
<div class="coord"><a class="mail" href="mailto:{MAIL}">{MAIL}</a>
<p><a href="tel:{TEL}">{TEL_AFFICHE}</a><a href="{LINKEDIN}" target="_blank" rel="noopener">LinkedIn</a><a href="{INSTA}" target="_blank" rel="noopener">Instagram</a><span>Lille et Nice</span></p></div>
</footer>
<script src="{v("ouverture.js")}"></script>""", classe="accueil")


def rangees(items, cible=2.3):
    """Répartit les visuels en rangées pleines (1 à 3 par rangée) au plus près de la même hauteur."""
    a = [i["w0"] / i["h0"] for i in items]; n = len(a); best = [(0, None)] + [(1e9, None)] * n
    for j in range(1, n + 1):
        for k in range(max(0, j - 4), j):
            r = sum(a[k:j]); cout = best[k][0] + math.log(r / cible) ** 2 + (.15 if j - k == 4 else 0)
            if cout < best[j][0]: best[j] = (cout, k)
    out = []; j = n
    while j: k = best[j][1]; out.append(items[k:j]); j = k
    return out[::-1]


def galerie(s, c):
    vus = set(); items = []
    for i in G[s]["items"]:
        if i["img"] in vus or i["img"] in DETOURES: continue
        vus.add(i["img"]); items.append(i)
    n = 0; out = []
    for r in rangees(items):
        tot = sum(i["w0"] / i["h0"] for i in r); f = []
        for i in r:
            n += 1; ar = i["w0"] / i["h0"]; alt = f"{c['titre']}, visuel {n}"
            if i["video"]:
                m = f'<video src="../img/{i["img"]}.mp4" poster="../img/{i["img"]}.webp" width="{i["w0"]}" height="{i["h0"]}" muted loop playsinline preload="none" aria-label="{escape(alt)}, vidéo"></video>'
            else:
                m = image(i["img"], i["w0"], i["h0"], alt, "../", f"(max-width:760px) 94vw, {round(ar / tot * 96)}vw")
            f.append(f'<figure style="flex:{ar:.4f} 1 0">{m}</figure>')
        # une rangée trop haute (un seul visuel en hauteur) est bornée et centrée
        larg = f' style="max-width:{min(100, tot / 1.25 * 100):.0f}%"' if tot < 1.25 else ""
        out.append(f'<div class="rang"{larg}>{"".join(f)}</div>')
    det = {i["img"]: i for i in G[s]["items"] if i["img"] in DETOURES}
    if det: out.append('<div class="stickers">' + "".join(f'<figure>{image(k, i["w0"], i["h0"], f"{c['titre']}, sticker", "../", "40vw")}</figure>' for k, i in det.items()) + "</div>")
    return '<section class="galerie" aria-label="Visuels du projet">' + "\n".join(out) + "</section>"


DETOURES = {"octobre-rose-04", "octobre-rose-07", "moon-marseille-04", "moon-marseille-05"}


def duos(c):
    """Associations de la palette qui restent lisibles (contraste 4,5 ou plus), fonds variés d'abord."""
    p = c["systeme"]["palette"]
    sat = lambda h: max(int(h[i:i + 2], 16) for i in (1, 3, 5)) - min(int(h[i:i + 2], 16) for i in (1, 3, 5))
    paires = [(sat(f["hex"]) + sat(t["hex"]), f, t) for f in p for t in p if f is not t and contraste(f["hex"], t["hex"]) >= 4.5]
    paires.sort(key=lambda x: -x[0]); out = []; fonds = set()
    for _, f, t in paires:
        if f["hex"] not in fonds: fonds.add(f["hex"]); out.append((f, t))
    for _, f, t in paires:
        if len(out) < 4 and (f, t) not in out: out.append((f, t))
    return out[:4]


def systeme(s, c):
    y = c["systeme"]
    pal = "".join(f'<li><button type="button" data-hex="{p["hex"]}" style="background:{p["hex"]};color:{sur(p["hex"])}"><b>{escape(p["nom"])}</b><span>{escape(p["role"])}</span><code>{p["hex"].upper()}</code></button></li>' for p in y["palette"])
    bloc = lambda b: f'<figure><img src="../img/{b["img"]}" width="1000" height="750" alt=""><figcaption><b>{escape(b["titre"])}</b> {texte(b["note"])}</figcaption></figure>'
    ds = duos(c)
    duo = "".join(f'<li style="background:{f["hex"]};color:{t["hex"]}"><b aria-hidden="true">Aa</b><span>{escape(t["nom"])} sur {escape(f["nom"][0].lower() + f["nom"][1:])}</span><span>Contraste {str(round(contraste(f["hex"], t["hex"]), 1)).replace(".", ",")}</span></li>' for f, t in ds)
    vus = []; couv = G[s]["items"][c["couverture"] - 1]["img"]
    for i in G[s]["items"]:
        if i["img"] not in vus and i["img"] not in DETOURES and i["img"] != couv: vus.append(i["img"])
    petit = lambda n: f"{n}-700" if (SITE / "img" / f"{n}-700.webp").exists() else n
    sup = "".join(f'<li><img src="../img/{petit(n)}.webp" alt=""></li>' for n in vus[:6])
    return f"""<section class="systeme" aria-labelledby="ds">
<div class="ds-tete"><h2 id="ds">Le design system</h2><p>{texte(y["principe"])}</p></div>
<div class="ds-duo"><div class="ds-let"><h3>Typographie</h3>{bloc(y["lettrage"])}</div>
<div class="ds-mot"><h3>Formes et motifs</h3><div class="m{len(y["motifs"])}">{"".join(bloc(m) for m in y["motifs"])}</div></div></div>
<h3>Couleurs</h3><ul class="palette">{pal}</ul>
{f'<h3>Duos qui fonctionnent</h3><ul class="duos">{duo}</ul>' if ds else ""}
{f'<h3>Le système sur ses supports</h3><ul class="supports">{sup}</ul>' if len(vus) > 3 else ""}
<h3>Règles d’usage</h3><ul class="regles">{"".join(f"<li>{texte(r)}</li>" for r in y["regles"])}</ul>
</section>"""


def projet(s):
    c = C[s]; t = c["theme"]; it = G[s]["items"][c["couverture"] - 1]
    liste = lambda l: "<ul>" + "".join(f"<li>{escape(x)}</li>" for x in l) + "</ul>"
    if s in ORDRE:
        nx = ORDRE[(ORDRE.index(s) + 1) % len(ORDRE)]; d = C[nx]
        suite = f'<a class="suite" href="{nx}.html" style="--fond:{d["theme"]["fond"]};--encre:{d["theme"]["encre"]}"><span>Projet suivant</span><b>{escape(d["titre"])}</b><span>{escape(d["discipline"])}</span></a>'
    else:
        suite = '<a class="suite" href="../index.html#projets" style="--fond:#a04fff;--encre:#000"><span>Portfolio</span><b>Tous les projets</b></a>'
    return page(f"{c['titre']}, {c['discipline'][0].lower() + c['discipline'][1:]} | Inès Delplanque", c["accroche"], f"""
<main id="contenu">
<section class="couv" >
<div><p class="disc">{escape(c["discipline"])}</p><h1>{escape(c["titre"])}</h1><p class="accroche">{texte(c["accroche"])}</p></div>
<div class="visuel" style="view-transition-name:c-{s}">{image(it["img"], it["w0"], it["h0"], f"{c['titre']}, visuel principal", "../", "(max-width:760px) 100vw, 50vw", False)}</div>
</section>
<section class="recit">
<div class="temps"><div><h2>L’enjeu</h2><p>{texte(c["enjeu"])}</p></div><div><h2>Le parti pris</h2><p>{texte(c["parti_pris"])}</p></div><div><h2>Le déploiement</h2><p>{texte(c["deploiement"])}</p></div></div>
<div class="fiche"><div><h2>Compétences</h2>{liste(c["competences"])}</div><div><h2>Livrables</h2>{liste(c["livrables"])}</div></div>
<details lang="en"><summary>Read in English</summary><p>{texte(c["en"])}</p></details>
</section>
{systeme(s, c)}
{galerie(s, c)}
</main>
{suite}""", "../", f'--fond:{t["fond"]};--encre:{t["encre"]};--accent:{t["accent"]}', "projet")


if __name__ == "__main__":
    verifier()
    for f in (SITE / "projets").glob("*.html"): f.unlink()
    (SITE / "index.html").write_text(accueil(), encoding="utf-8")
    for s in C: (SITE / "projets" / f"{s}.html").write_text(projet(s), encoding="utf-8")
    print(f"accueil + {len(C)} pages projet")
