# VYNT Sync : plugin Figma

Relie les variables Figma au dossier `tokens/source/`, dans les deux sens, sans Tokens Studio ni export manuel.

- **Figma → GitHub** : exporte les variables du fichier ouvert et ouvre une pull request. La CI vérifie le build, le lint et les contrastes.
- **Icônes, Figma → GitHub** : exporte les composants `icon_*` en SVG dans `icons/16`, `icons/20` et `icons/24` (couleur en `currentColor`, découpe et fond retirés) et ouvre une pull request. Signale les écarts aux règles : trait différent de 1,5 px, extrémités arrondies, dégradé, variante manquante, nom hors format.
- **GitHub → Figma** : lit les tokens de `main` et met à jour les variables, descriptions et portées comprises. Rien n'est supprimé.

Chaque action montre d'abord ce qui va changer, token par token, avant d'écrire quoi que ce soit.

## Installation (une fois)

1. Ouvre **Figma desktop** (les plugins en développement ne se chargent pas dans le navigateur).
2. Menu **Plugins → Development → Import plugin from manifest…**
3. Choisis `figma-plugin/manifest.json` dans ton clone du dépôt.

Le plugin apparaît ensuite dans **Plugins → Development → VYNT Sync**. Il n'est visible que par toi.

## Jeton GitHub (une fois)

Crée un jeton *fine-grained* sur GitHub : **Settings → Developer settings → Personal access tokens → Fine-grained tokens**.

- **Repository access** : *Only select repositories* → `vynt-ui`
- **Permissions** : *Contents* en lecture et écriture, *Pull requests* en lecture et écriture
- **Expiration** : celle que tu veux ; le plugin dira « jeton refusé » quand il aura expiré

Colle-le dans **Connexion GitHub** puis **Enregistrer**. Il est gardé dans le stockage local de Figma, sur cet ordinateur seulement, et n'est envoyé qu'à `api.github.com`.

## Utilisation

**Après une modification dans Figma** : *Comparer avec le dépôt* → relis la liste des changements → *Ouvrir la pull request*. Une branche `figma-sync/<date>` est créée depuis `main`.

**Après une modification d'icône dans Figma** : *Comparer les icônes* → relis la liste → *Ouvrir la pull request* (branche `figma-icons/<date>`). Une icône absente de Figma est supprimée du dépôt dans la pull request.

**Après une modification dans le dépôt** (merge d'une PR) : *Charger depuis le dépôt* → relis l'aperçu → *Appliquer à Figma*.

## Correspondance Figma ↔ fichiers

| Figma | Dépôt |
|---|---|
| Collection `Sémantique`, mode `Mode 1` | `tokens/source/Sémantique/Mode 1.json` |
| Variable `Background/bg_primary` | clé `Background.bg_primary` dans ce fichier |
| Alias vers `Neutral/neutral-950` | `"value": "{Neutral.neutral-950}"` |
| Couleur | `"type": "color"`, hexadécimal en minuscules |
| Nombre | `"type": "number"` |
| Description | `"description"` (omise si vide) |
| Portées, si différentes de « toutes » | `$extensions["com.figma.scopes"]` |

L'ordre des collections et des modes est écrit dans `$metadata.json`. Le format est celui que Tokens Studio produisait : `scripts/build-tokens.mjs` n'a pas changé.

## Limites

- Un alias doit viser une variable **locale** au fichier (pas une bibliothèque externe).
- Les noms de variables doivent être uniques d'une collection à l'autre, car un alias ne contient pas le nom de la collection.
- Icônes : composant ou ensemble de variantes dont le nom commence par `icon_`. Nom de fichier : minuscules, sans accent, espaces en `_` ; deux icônes qui donnent le même fichier sont signalées. La taille est lue dans la propriété de variante qui vaut 16, 20 ou 24, sinon dans la largeur du composant.
- L'import ne supprime jamais de variable : celles qui manquent dans le dépôt sont listées pour que tu décides.

## Tests

`npm run test:figma-plugin` (inclus dans `npm test`) fait tourner le plugin contre une fausse API Figma : les tokens du dépôt sont importés dans un fichier vide, puis réexportés, et doivent redonner les fichiers du dépôt à l'octet près.
