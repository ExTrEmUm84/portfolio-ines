import hashlib
import json
import math
import re
import shutil
import sys
from html import escape
from pathlib import Path
from string import Template

RACINE = Path(__file__).parent
CONTENU = RACINE / "contenu"
MODELES = RACINE / "modeles"
PUBLIC = RACINE / "public"
SORTIE = RACINE / "dist"

CONTRASTE_MINIMUM = 4.5
LARGEUR_MAX_IMAGE = 1400
LARGEUR_PETITE_IMAGE = 700
PROPORTION_RANGEE = 2.3
VISUELS_MAX_PAR_RANGEE = 4
DUOS_MAX = 4
SUPPORTS_MIN = 4
SUPPORTS_MAX = 6

CHAMPS_PROJET = (
    "titre",
    "discipline",
    "filtres",
    "accroche",
    "enjeu",
    "parti_pris",
    "deploiement",
    "competences",
    "livrables",
    "anglais",
    "theme",
    "couverture",
    "visuels",
    "systeme",
)


def lire_json(chemin):
    try:
        return json.loads(chemin.read_text(encoding="utf-8"))
    except json.JSONDecodeError as erreur:
        sys.exit(f"{chemin.name}, ligne {erreur.lineno} : guillemet ou virgule à corriger")


def charger():
    site = lire_json(CONTENU / "site.json")
    projets = {f.stem: lire_json(f) for f in sorted((CONTENU / "projets").glob("*.json"))}
    return site, projets


def canaux(couleur):
    return [int(couleur[i : i + 2], 16) for i in (1, 3, 5)]


def luminance(couleur):
    lineaires = []
    for canal in canaux(couleur):
        valeur = canal / 255
        lineaires.append(valeur / 12.92 if valeur <= 0.03928 else ((valeur + 0.055) / 1.055) ** 2.4)
    rouge, vert, bleu = lineaires
    return 0.2126 * rouge + 0.7152 * vert + 0.0722 * bleu


def contraste(couleur_a, couleur_b):
    clair, sombre = sorted((luminance(couleur_a), luminance(couleur_b)), reverse=True)
    return (clair + 0.05) / (sombre + 0.05)


def saturation(couleur):
    return max(canaux(couleur)) - min(canaux(couleur))


def encre_lisible(fond):
    return max(("#000000", "#ffffff"), key=lambda encre: contraste(fond, encre))


def images_du_projet(projet):
    systeme = projet["systeme"]
    fichiers = [visuel["fichier"] for visuel in projet["visuels"]]
    fichiers += [bloc["image"] for bloc in (systeme["lettrage"], *systeme["motifs"])]
    if "vignette" in projet:
        fichiers.append(projet["vignette"]["fichier"])
    return fichiers


def erreurs_du_projet(slug, projet, filtres):
    manquants = [champ for champ in CHAMPS_PROJET if champ not in projet]
    if manquants:
        return [f"{slug} : champ manquant « {champ} »" for champ in manquants]
    erreurs = []
    theme = projet["theme"]
    if contraste(theme["fond"], theme["encre"]) < CONTRASTE_MINIMUM:
        erreurs.append(f"{slug} : texte peu lisible, éloigner les couleurs « fond » et « encre »")
    for filtre in projet["filtres"]:
        if filtre not in filtres:
            erreurs.append(f"{slug} : filtre inconnu « {filtre} »")
    for fichier in images_du_projet(projet):
        if not (PUBLIC / "img" / fichier).exists():
            erreurs.append(f"{slug} : image absente de public/img « {fichier} »")
    if projet["couverture"] not in {visuel["fichier"] for visuel in projet["visuels"]}:
        erreurs.append(f"{slug} : la couverture doit faire partie des visuels")
    if projet["couverture"].endswith(".mp4"):
        erreurs.append(f"{slug} : la couverture doit être une image")
    return erreurs


def verifier(site, projets):
    erreurs = []
    cites = [slug for expertise in site["expertises"] for slug in expertise["projets"]]
    for slug in dict.fromkeys(site["ordre_des_projets"] + cites):
        if slug not in projets:
            erreurs.append(f"site.json : projet inconnu « {slug} »")
    for slug, projet in projets.items():
        erreurs += erreurs_du_projet(slug, projet, site["filtres"])
    if erreurs:
        sys.exit("\n".join(erreurs))


def texte(contenu):
    return re.sub(r"&lt;(/?i)&gt;", r"<\1>", escape(contenu, quote=False))


def minuscule_initiale(contenu):
    return contenu[0].lower() + contenu[1:]


def espaces_insecables(html):
    return re.sub(r" ([:?!;»])", " \\1", html).replace("« ", "« ")


def modele(fichier, /, **valeurs):
    return Template((MODELES / fichier).read_text(encoding="utf-8")).substitute(valeurs)


def avec_empreinte(chemin):
    empreinte = hashlib.sha256((PUBLIC / chemin).read_bytes()).hexdigest()[:8]
    return f"{chemin}?v={empreinte}"


def liste(elements):
    return "".join(f"<li>{escape(element)}</li>" for element in elements)


def petite_version(fichier):
    nom = Path(fichier)
    petite = f"{nom.stem}-{LARGEUR_PETITE_IMAGE}{nom.suffix}"
    return petite if (PUBLIC / "img" / petite).exists() else None


def image(visuel, description, base, tailles, prioritaire=False):
    fichier, largeur, hauteur = visuel["fichier"], visuel["largeur"], visuel["hauteur"]
    sources = []
    petite = petite_version(fichier)
    if petite and largeur > LARGEUR_PETITE_IMAGE:
        sources.append(f"{base}img/{petite} {LARGEUR_PETITE_IMAGE}w")
    sources.append(f"{base}img/{fichier} {min(largeur, LARGEUR_MAX_IMAGE)}w")
    chargement = 'fetchpriority="high"' if prioritaire else 'loading="lazy"'
    return (
        f'<img src="{base}img/{fichier}" srcset="{", ".join(sources)}" sizes="{tailles}" '
        f'width="{largeur}" height="{hauteur}" alt="{escape(description)}" {chargement}>'
    )


def video(visuel, description):
    affiche = Path(visuel["fichier"]).with_suffix(".webp")
    return (
        f'<video src="../img/{visuel["fichier"]}" poster="../img/{affiche}" '
        f'width="{visuel["largeur"]}" height="{visuel["hauteur"]}" muted loop playsinline '
        f'preload="none" aria-label="{escape(description)}, vidéo"></video>'
    )


def visuel_de_couverture(projet):
    return next(v for v in projet["visuels"] if v["fichier"] == projet["couverture"])


def carte(slug, projet):
    vignette = projet.get("vignette") or visuel_de_couverture(projet)
    bande = "".join(
        f'<i style="background:{couleur["hex"]}"></i>' for couleur in projet["systeme"]["palette"]
    )
    return (
        f'<li data-f="{" ".join(projet["filtres"])}" style="view-transition-name:c-{slug}">'
        f'<a href="projets/{slug}.html">'
        f'<span class="cadre">{image(vignette, "", "", "(max-width:760px) 94vw, 56vw")}</span>'
        f'<span class="bande" aria-hidden="true">{bande}</span>'
        f"<h3>{escape(projet['titre'])}</h3><p>{escape(projet['discipline'])}</p></a></li>"
    )


def boutons_de_filtre(site, projets):
    utilises = {f for slug in site["ordre_des_projets"] for f in projets[slug]["filtres"]}
    boutons = ['<button type="button" data-f="" aria-pressed="true">Tout</button>']
    for cle, nom in site["filtres"].items():
        if cle in utilises:
            boutons.append(
                f'<button type="button" data-f="{cle}" aria-pressed="false">{escape(nom)}</button>'
            )
    return "".join(boutons)


def expertise_en_html(expertise, projets):
    preuves = "".join(
        f'<a href="projets/{slug}.html">{escape(projets[slug]["titre"])}</a>'
        for slug in expertise["projets"]
    )
    return (
        f"<li><h3>{texte(expertise['titre'])}</h3><p>{texte(expertise['texte'])}</p>"
        f'<p class="preuves">{preuves}</p></li>'
    )


def rangees(visuels):
    proportions = [visuel["largeur"] / visuel["hauteur"] for visuel in visuels]
    total = len(visuels)
    meilleurs = [(0, 0)] + [(math.inf, 0)] * total
    for fin in range(1, total + 1):
        for debut in range(max(0, fin - VISUELS_MAX_PAR_RANGEE), fin):
            ecart = math.log(sum(proportions[debut:fin]) / PROPORTION_RANGEE) ** 2
            penalite = 0.15 if fin - debut == VISUELS_MAX_PAR_RANGEE else 0
            cout = meilleurs[debut][0] + ecart + penalite
            if cout < meilleurs[fin][0]:
                meilleurs[fin] = (cout, debut)
    resultat = []
    fin = total
    while fin:
        debut = meilleurs[fin][1]
        resultat.append(visuels[debut:fin])
        fin = debut
    return resultat[::-1]


def rangee_en_html(rangee, titre, premier_numero):
    largeur_totale = sum(visuel["largeur"] / visuel["hauteur"] for visuel in rangee)
    figures = []
    for numero, visuel in enumerate(rangee, premier_numero):
        proportion = visuel["largeur"] / visuel["hauteur"]
        description = f"{titre}, visuel {numero}"
        if visuel["fichier"].endswith(".mp4"):
            media = video(visuel, description)
        else:
            part = round(proportion / largeur_totale * 96)
            media = image(visuel, description, "../", f"(max-width:760px) 94vw, {part}vw")
        figures.append(f'<figure style="flex:{proportion:.4f} 1 0">{media}</figure>')
    style = ""
    if largeur_totale < 1.25:
        style = f' style="max-width:{min(100, largeur_totale / 1.25 * 100):.0f}%"'
    return f'<div class="rang"{style}>{"".join(figures)}</div>'


def galerie(projet):
    titre = projet["titre"]
    photos = [visuel for visuel in projet["visuels"] if not visuel.get("detoure")]
    stickers = [visuel for visuel in projet["visuels"] if visuel.get("detoure")]
    blocs = []
    numero = 1
    for rangee in rangees(photos):
        blocs.append(rangee_en_html(rangee, titre, numero))
        numero += len(rangee)
    if stickers:
        figures = "".join(
            f"<figure>{image(sticker, f'{titre}, sticker', '../', '40vw')}</figure>"
            for sticker in stickers
        )
        blocs.append(f'<div class="stickers">{figures}</div>')
    return "\n".join(blocs)


def couleur_de_palette(couleur):
    code = couleur["hex"]
    return (
        f'<li><button type="button" data-hex="{code}" '
        f'style="background:{code};color:{encre_lisible(code)}">'
        f"<b>{escape(couleur['nom'])}</b><span>{escape(couleur['role'])}</span>"
        f"<code>{code.upper()}</code></button></li>"
    )


def duos(palette):
    paires = [
        (fond, encre)
        for fond in palette
        for encre in palette
        if fond is not encre and contraste(fond["hex"], encre["hex"]) >= CONTRASTE_MINIMUM
    ]
    paires.sort(key=lambda paire: -sum(saturation(couleur["hex"]) for couleur in paire))
    retenues = []
    fonds = set()
    for fond, encre in paires:
        if fond["hex"] not in fonds:
            fonds.add(fond["hex"])
            retenues.append((fond, encre))
    retenues += [paire for paire in paires if paire not in retenues]
    return retenues[:DUOS_MAX]


def duos_en_html(palette):
    elements = []
    for fond, encre in duos(palette):
        rapport = str(round(contraste(fond["hex"], encre["hex"]), 1)).replace(".", ",")
        elements.append(
            f'<li style="background:{fond["hex"]};color:{encre["hex"]}">'
            f'<b aria-hidden="true">Aa</b>'
            f"<span>{escape(encre['nom'])} sur {escape(minuscule_initiale(fond['nom']))}</span>"
            f"<span>Contraste {rapport}</span></li>"
        )
    if not elements:
        return ""
    return f'<h3>Duos qui fonctionnent</h3><ul class="duos">{"".join(elements)}</ul>'


def supports_en_html(projet):
    fichiers = []
    for visuel in projet["visuels"]:
        if visuel.get("detoure") or visuel["fichier"] == projet["couverture"]:
            continue
        fichiers.append(visuel["fichier"].replace(".mp4", ".webp"))
    if len(fichiers) < SUPPORTS_MIN:
        return ""
    elements = "".join(
        f'<li><img src="../img/{petite_version(fichier) or fichier}" alt=""></li>'
        for fichier in fichiers[:SUPPORTS_MAX]
    )
    return f'<h3>Le système sur ses supports</h3><ul class="supports">{elements}</ul>'


def detail_du_systeme(bloc):
    return (
        f'<figure><img src="../img/{bloc["image"]}" width="1000" height="750" alt="">'
        f"<figcaption><b>{escape(bloc['titre'])}</b> {texte(bloc['note'])}</figcaption></figure>"
    )


def projet_suivant(slug, site, projets):
    ordre = site["ordre_des_projets"]
    if slug not in ordre:
        return {
            "suite_lien": "../index.html#projets",
            "suite_fond": "#a04fff",
            "suite_encre": "#000000",
            "suite_mention": "Portfolio",
            "suite_titre": "Tous les projets",
            "suite_discipline": "",
        }
    suivant = ordre[(ordre.index(slug) + 1) % len(ordre)]
    projet = projets[suivant]
    return {
        "suite_lien": f"{suivant}.html",
        "suite_fond": projet["theme"]["fond"],
        "suite_encre": projet["theme"]["encre"],
        "suite_mention": "Projet suivant",
        "suite_titre": escape(projet["titre"]),
        "suite_discipline": escape(projet["discipline"]),
    }


def page(
    site,
    titre,
    description,
    contenu,
    scripts=(),
    base="",
    style="",
    classe="",
    feuilles=(),
    masquee=False,
):
    visible = site["visible_sur_google"] and not masquee
    robots = "" if visible else '<meta name="robots" content="noindex" />'
    liens = "\n".join(
        f'<link rel="stylesheet" href="{base}{avec_empreinte(f"css/{feuille}")}" />'
        for feuille in ("style.css", *feuilles)
    )
    balises = "\n".join(
        f'<script src="{base}{avec_empreinte(f"js/{script}")}"></script>' for script in scripts
    )
    return modele(
        "base.html",
        titre=escape(titre),
        description=escape(description),
        robots=robots,
        base=base,
        styles=liens,
        classe=classe,
        style=style,
        nom=escape(site["nom"]),
        mail=site["contact"]["mail"],
        contenu=espaces_insecables(contenu),
        scripts=balises,
    )


def page_accueil(site, projets):
    prenom, nom_famille = site["nom"].split(" ", 1)
    contact = site["contact"]
    a_propos = site["a_propos"]
    contenu = modele(
        "accueil.html",
        prenom=escape(prenom),
        nom_famille=escape(nom_famille),
        presentation=texte(site["accueil"]["presentation"]),
        titre_expertises=texte(site["accueil"]["titre_expertises"]),
        filtres=boutons_de_filtre(site, projets),
        cartes="".join(carte(slug, projets[slug]) for slug in site["ordre_des_projets"]),
        expertises="".join(expertise_en_html(e, projets) for e in site["expertises"]),
        titre_a_propos=texte(a_propos["titre"]),
        accroche_a_propos=texte(a_propos["accroche"]),
        texte_a_propos=texte(a_propos["texte"]),
        telephone_lien=re.sub(r"^0", "+33", contact["telephone"].replace(" ", "")),
        **contact,
    )
    return page(
        site,
        site["titre_google"],
        site["description_google"],
        contenu,
        ["filtres.js", "ouverture.js"],
        classe="accueil",
    )


def page_projet(slug, site, projets):
    projet = projets[slug]
    systeme = projet["systeme"]
    theme = projet["theme"]
    titre = projet["titre"]
    contenu = modele(
        "projet.html",
        slug=slug,
        titre=escape(titre),
        discipline=escape(projet["discipline"]),
        couverture=image(
            visuel_de_couverture(projet),
            f"{titre}, visuel principal",
            "../",
            "(max-width:760px) 100vw, 50vw",
            prioritaire=True,
        ),
        competences=liste(projet["competences"]),
        livrables=liste(projet["livrables"]),
        principe=texte(systeme["principe"]),
        lettrage=detail_du_systeme(systeme["lettrage"]),
        nombre_motifs=len(systeme["motifs"]),
        motifs="".join(detail_du_systeme(motif) for motif in systeme["motifs"]),
        palette="".join(couleur_de_palette(couleur) for couleur in systeme["palette"]),
        duos=duos_en_html(systeme["palette"]),
        supports=supports_en_html(projet),
        regles="".join(f"<li>{texte(regle)}</li>" for regle in systeme["regles"]),
        galerie=galerie(projet),
        **{
            champ: texte(projet[champ])
            for champ in ("accroche", "enjeu", "parti_pris", "deploiement", "anglais")
        },
        **projet_suivant(slug, site, projets),
    )
    return page(
        site,
        f"{titre}, {minuscule_initiale(projet['discipline'])} | {site['nom']}",
        projet["accroche"],
        contenu,
        ["palette.js", "videos.js", "carrousel.js"],
        base="../",
        style=f"--fond:{theme['fond']};--encre:{theme['encre']};--accent:{theme['accent']}",
        classe="projet",
    )


def page_guide(site):
    return page(
        site,
        f"Guide de prise en main | {site['nom']}",
        "Modifier le site, choisir un hébergement et brancher un nom de domaine.",
        modele("guide.html", depot=site["depot"]),
        feuilles=["guide.css"],
        masquee=True,
    )


def construire():
    site, projets = charger()
    verifier(site, projets)
    shutil.rmtree(SORTIE, ignore_errors=True)
    shutil.copytree(PUBLIC, SORTIE, ignore=shutil.ignore_patterns(".DS_Store"))
    (SORTIE / "projets").mkdir()
    (SORTIE / "index.html").write_text(page_accueil(site, projets), encoding="utf-8")
    (SORTIE / "guide.html").write_text(page_guide(site), encoding="utf-8")
    for slug in projets:
        html = page_projet(slug, site, projets)
        (SORTIE / "projets" / f"{slug}.html").write_text(html, encoding="utf-8")
    print(f"Site construit dans dist : accueil et {len(projets)} pages projet")


if __name__ == "__main__":
    construire()
