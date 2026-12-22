# VYNT UI

VYNT UI, le design system de Lyes Ouahrani : tokens, composants, lint et icônes.

Ce dépôt contient la partie technique du système : les variables de couleur, d'espacement et de rayon, exportées depuis Figma, et les outils pour les utiliser sans valeurs en dur. Les maquettes et le fichier Figma restent la source visuelle.

## Contenu

- `tokens/source/` : tokens au format Tokens Studio (primitives, sémantiques, espacement et rayons), synchronisés avec Figma par le plugin
- `figma-plugin/` : plugin Figma VYNT Sync, qui ouvre une pull request depuis Figma et met à jour Figma depuis le dépôt (voir son README)
- `tokens/dist/tokens.css` : variables CSS générées à partir de l'export
- `lint/` : vérification qui refuse les couleurs et les tailles écrites en dur
- `icons/` : SVG des icônes, exportés de Figma
- `logos/` : logos de la Logothèque Figma et marques GitHub et LinkedIn, en SVG (voir son README)
- `components/` : composants en HTML et CSS, sans framework, un dossier par composant (CSS, README avec le HTML attendu et l'accessibilité, démonstration)
- `docs/` : règles d'usage des tokens et des icônes
- `examples/` : exemples conformes

## Utilisation

```bash
npm run build      # génère tokens.css, les sprites d'icônes et components.css
npm run lint       # refuse les valeurs en dur
npm test           # build, lint, tests du lint, contrastes et plugin
npm run test:install  # installe le paquet dans un projet vide
```

Aucune dépendance. Node 22 ou plus récent ; la CI teste avec Node 24.

```css
@import "tokens/dist/tokens.css";

.button-primary {
  background: var(--button-primary-bg);
  color: var(--button-primary-text);
  padding: var(--spacing-100) var(--spacing-200);
}
```

## Utiliser VYNT UI dans un projet

Installer une version figée, depuis son tag :

```bash
npm install --save-dev github:Dispeloid/vynt-ui#v0.5.0
```

Puis, dans le `package.json` du projet :

```json
"scripts": {
  "tokens": "vynt-tokens",
  "icons": "vynt-icons",
  "components": "vynt-components",
  "lint:tokens": "vynt-lint src"
}
```

- `vynt-tokens` génère `node_modules/vynt-ui/tokens/dist/tokens.css`, à importer avec `@import "vynt-ui/tokens/dist/tokens.css";`. À lancer après chaque installation, par exemple dans `predev` et `prebuild`. Thème sombre par défaut, clair avec `<html data-theme="light">` (voir [docs/tokens.md](docs/tokens.md#thèmes)).
- `vynt-icons` génère les sprites d'icônes `node_modules/vynt-ui/icons/dist/sprite-<taille>.svg` (voir [docs/icons.md](docs/icons.md)).
- `vynt-components` génère `node_modules/vynt-ui/components/dist/components.css`, à importer après `tokens.css`. Chaque composant s'importe aussi seul : `vynt-ui/components/button/button.css`.
- `vynt-lint src` vérifie le dossier `src` (chemins lus depuis le dossier courant). À lancer en CI comme étape bloquante.

Sans installation, `tokens.css`, `components.css` et les sprites d'icônes (`sprite-16.svg`, `sprite-20.svg`, `sprite-24.svg`) sont aussi joints à chaque release :

```bash
curl -LO https://github.com/Dispeloid/vynt-ui/releases/download/v0.5.0/tokens.css
curl -LO https://github.com/Dispeloid/vynt-ui/releases/download/v0.5.0/components.css
curl -LO https://github.com/Dispeloid/vynt-ui/releases/download/v0.5.0/sprite-24.svg
```

## Lint

| Fichier | Ce qui est vérifié | Refus |
|---|---|---|
| `.css` | tout le fichier | couleur hexadécimale, taille en `px`, primitive, `@property --_…` |
| `.astro`, `.html` | `<style>`, `style="…"`, `style={…}`, `define:vars={…}` | couleur hexadécimale, taille en `px`, primitive, `@property --_…` |
| `.astro`, `.html` | en-tête `---`, `<script>` | couleur hexadécimale, primitive |
| `.js`, `.mjs`, `.ts`, `.tsx` | tout le fichier | couleur hexadécimale, primitive |

Les pixels restent permis en JavaScript (valeurs d'animation). Exceptions : voir `docs/tokens.md`.

Codes de sortie : `0` conforme, `1` problèmes trouvés, `2` chemin introuvable ou aucun fichier à vérifier.

## Publier une version

1. Mettre à jour `version` dans `package.json`, puis fusionner dans `main` par pull request.
2. Créer le tag et le pousser :
   ```bash
   git checkout main && git pull
   git tag v0.5.0
   git push origin v0.5.0
   ```
3. La CI refuse un tag différent de `version`, relance les tests, génère `tokens.css` et crée la release GitHub avec les fichiers joints.

## Principe

Deux couches : les **primitives** (valeurs brutes, `--red-600`) et les **sémantiques** (noms d'usage, `--accent`). Un composant consomme toujours une sémantique. Si la couleur de marque change, une seule ligne se modifie.

## Licence

MIT. Voir `LICENSE`.
