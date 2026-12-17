# Portfolio d'Inès Delplanque

Site statique sans framework. Un script Python assemble les contenus et les modèles dans `dist/`.

Guide complet pour modifier et héberger le site : [guide.html](https://extremum84.github.io/portfolio-ines/guide.html). Archives à télécharger : [dernière version](../../releases/latest).

## Structure

| Emplacement                 | Rôle                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `contenu/site.json`         | Accueil, à propos, contact, expertises, ordre des projets   |
| `contenu/projets/*.json`    | Textes, couleurs, visuels et design system de chaque projet |
| `public/img/`               | Photos et vidéos                                            |
| `public/css/`, `public/js/` | Styles et interactions                                      |
| `modeles/`                  | Structure HTML des pages                                    |
| `build.py`                  | Vérifie les contenus et génère le site                      |

Consignes pour Claude Code et Codex : `CLAUDE.md` et `AGENTS.md`.

## Commandes

Python 3.12 ou plus récent suffit pour construire le site.

```bash
python3 build.py
python3 -m http.server 8000 --directory dist
```

Les contrôles de qualité demandent Node.js et Ruff.

```bash
npm install
npm run lint
ruff check build.py
```

## Mise en ligne

Chaque modification de la branche `main` lance `.github/workflows/publier.yml`, qui construit et publie le site sur GitHub Pages. Si un contenu comporte une erreur, la version en ligne reste inchangée et le message s'affiche dans l'onglet Actions.

Pour un autre hébergeur, construire le site puis envoyer le contenu de `dist/`.

## Droits

Visuels et textes © Inès Delplanque. Police Archivo sous licence SIL Open Font.
