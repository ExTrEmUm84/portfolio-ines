# Consignes pour l'assistant

Portfolio d'Inès Delplanque, directrice artistique et designer graphique freelance. Inès est designer, pas développeuse : lui parler en français, simplement, sans jargon. Expliquer ce qui change à l'écran plutôt que dans le code.

## Le projet

Site statique sans framework. `build.py` lit les contenus, remplit les modèles et écrit le site dans `dist/`.

| Emplacement                  | Rôle                                                                |
| ---------------------------- | ------------------------------------------------------------------- |
| `contenu/site.json`          | Accueil, à propos, contact, expertises, filtres, ordre des projets  |
| `contenu/projets/<nom>.json` | Un projet : textes, couleurs, visuels, design system                |
| `modeles/*.html`             | Structure des pages, variables au format `$nom`                     |
| `public/css/style.css`       | Styles du site                                                      |
| `public/css/guide.css`       | Styles de la page guide                                             |
| `public/js/ouverture.js`     | Animation WebGL de l'accueil, réglages dans les constantes du début |
| `public/js/carrousel.js`     | Galerie plein écran                                                 |
| `public/js/filtres.js`       | Filtres de la grille de projets                                     |
| `public/js/palette.js`       | Copie d'un code couleur au clic                                     |
| `public/js/videos.js`        | Lecture des vidéos visibles à l'écran                               |
| `public/img/`                | Photos et vidéos                                                    |
| `dist/`                      | Résultat généré, ne jamais le modifier à la main                    |

## Commandes

```bash
python3 build.py
python3 -m http.server 8000 --directory dist
npm install
npm run lint
npm run format
ruff check build.py
ruff format build.py
```

Python 3.12 minimum, aucune dépendance Python. Node.js et Ruff servent uniquement aux contrôles.

## Méthode

1. Modifier les contenus dans `contenu/` chaque fois que c'est possible, plutôt que le code.
2. Lancer `python3 build.py` après chaque modification et corriger les erreurs affichées.
3. Regarder le résultat dans un navigateur, en largeur ordinateur puis à 390 pixels.
4. Lancer `npm run lint` si du code a changé.
5. Demander l'accord d'Inès avant tout envoi sur `main` : chaque envoi met le site en ligne.

## Fiche d'un projet

- Le nom du fichier devient l'adresse de la page. Minuscules, tirets, sans accent.
- Un projet n'apparaît sur l'accueil que s'il figure dans `ordre_des_projets` de `contenu/site.json`.
- `filtres` n'accepte que les clés de `filtres` dans `contenu/site.json`.
- `couverture` est le nom d'une image de `visuels`, jamais une vidéo. Choisir une image en hauteur : elle occupe la moitié de l'écran.
- `vignette` est facultative. Sans elle, la couverture sert sur l'accueil.
- `visuels` demande `fichier`, `largeur` et `hauteur` réelles en pixels. `"detoure": true` range un sticker à fond transparent à part.
- `theme.fond` et `theme.encre` doivent avoir un contraste de 4,5 au moins. `build.py` le vérifie.
- `systeme` contient `principe`, `palette`, `lettrage`, `motifs` (deux ou trois) et `regles` (trois).
- Dans les textes, seule la balise `<i>` est acceptée.

## Images

- WebP de préférence, 1 400 pixels de large au maximum, nom sans espace ni accent.
- Version réduite facultative de 700 pixels de large, nommée `<nom>-700.webp` : elle est utilisée automatiquement sur mobile.
- Une vidéo `<nom>.mp4`, sans son, a besoin d'une image d'attente `<nom>.webp`.
- Les détails du design system, nommés `ds-<projet>-<numéro>.webp`, font 1 000 × 750 pixels.

## Style du code

- Aucun commentaire dans le code : des noms clairs suffisent.
- Noms en français, sans accent.
- JavaScript sans bibliothèque, un fichier par fonction.
- Aucune nouvelle dépendance sans raison forte.
- ESLint, Stylelint, Prettier et Ruff doivent passer sans erreur.

## Identité visuelle

- Violet `#a04fff`, noir `#0b0b0c`, papier `#f9f9f9`.
- Police Archivo seule, titres très condensés, texte courant à 16 pixels au moins.
- Les pages projet prennent les couleurs du projet.
- Éviter les dégradés décoratifs, les ombres portées, les émojis et les petites capitales espacées.
- Respecter `prefers-reduced-motion`, la navigation au clavier et des zones cliquables de 44 pixels.

## Rédaction

- Ton direct et vivant, phrases courtes, aucun tiret cadratin.
- Intitulés orientés métier : « Direction artistique événementielle » plutôt que « Signalétique ».
- Ne jamais inventer un client, un résultat, un prix, une date ou un logiciel. Demander à Inès.
- Présenter un exercice ou un projet d'école comme tel, surtout avec une marque connue.
- Mettre à jour le champ `anglais` quand le texte français change.

## Publication

Un envoi sur `main` lance `.github/workflows/publier.yml`, qui construit et publie le site. En cas d'erreur, la version en ligne ne change pas.

Le site reste masqué de Google tant que `visible_sur_google` vaut `false` dans `contenu/site.json`. Ne le passer à `true` que sur demande d'Inès.

Après un transfert du projet, mettre à jour `depot` dans `contenu/site.json` et l'adresse du guide dans `README.md`.
