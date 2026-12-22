# Tokens

## Couches

| Couche | Exemple | Rôle |
|---|---|---|
| Primitives | `--red-600` | Valeur brute, nommée par famille et palier |
| Sémantiques | `--accent` | Nom d'usage, pointe vers une primitive |

## Familles

- `neutral` : fonds, textes, bordures (50 à 950)
- `red` : signature unique, ancrée sur `red-600`
- `ambiance` : teal, ochre, brown, sage, navy. Réservée au traitement des images, jamais à l'interface.
- `error`, `warning`, `info`, `success` : statuts, réservés aux messages d'état (formulaire de contact, résultats d'audit de VYNT Acces)

## Thèmes

Les sémantiques ont deux thèmes, un par mode de la collection Sémantique dans Figma : `dark` (« Dark Mode ») et `light` (« Light Mode »). Les primitives ne changent pas.

| Sélecteur | Thème |
|---|---|
| `:root` (sans attribut) | dark, par défaut |
| `[data-theme="dark"]` | dark |
| `[data-theme="light"]` | light |

```html
<html data-theme="light">
```

- L'attribut se pose sur `<html>`, ou sur une section pour l'afficher dans l'autre thème.
- Chaque bloc fixe aussi `color-scheme` (barres de défilement et champs natifs).
- Suivre le réglage du système (`prefers-color-scheme`) revient au site : un script pose `data-theme` avant l'affichage, pour éviter un flash du mauvais thème.
- `npm run contrast` vérifie les paires de `lint/contrast-pairs.json` dans chaque thème.
- Une collection à plusieurs modes doit avoir un mode Dark, et les mêmes variables dans chaque mode : sinon le build échoue.

## Espacements et rayons

- `--spacing-0` à `--spacing-800`
- `--border-radius-0` à `--border-radius-500`
- `--bevel-100`, `150`, `300`, `400`, `600` : biseau à 45°, coins haut droit et bas gauche. Même valeur que l'espacement du même numéro : 8 (petits éléments), 12 (boutons, header décollé), 24 (cartes), 32 (panneaux), 48 (fenêtres)
- `--target-min` : 44 px, cible tactile minimale. À utiliser en `min-block-size` et `min-inline-size`

## Surfaces translucides

Pour une surface posée sur le contenu, comme le header décollé :

```css
background: color-mix(in srgb, var(--bg-secondary) var(--opacity-surface), transparent);
backdrop-filter: blur(var(--blur-surface));
```

## Mouvement

| Variable | Valeur | Usage |
|---|---|---|
| `--duration-fast` | 200 ms | Retour immédiat : couleur ou icône au survol |
| `--duration-slow` | 450 ms | Changement de forme ou de place : header, carte, fenêtre |
| `--ease-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Départ rapide, arrivée douce, avec `--duration-slow` |

```css
@media (prefers-reduced-motion: no-preference) {
  .carte svg {
    transition: translate var(--duration-slow) var(--ease-out);
  }
}
```

- Toujours dans `prefers-reduced-motion: no-preference`, sauf un fondu court.
- Une durée à usage unique reste dans son composant : 80 ms pour la navigation, 150 ms pour le fondu de la fenêtre en mouvement réduit.

## Typographie

| Style | Police | Taille | Graisse | Interligne | Lettres |
|---|---|---|---|---|---|
| h1 | `font-family-heading` | `font-size-h1` | `font-weight-semibold` | `line-height-h1` | `letter-spacing-h1` |
| h2 | `font-family-heading` | `font-size-h2` | `font-weight-regular` | `line-height-h2` | |
| h3 | `font-family-heading` | `font-size-h3` | `font-weight-regular` | `line-height-h3` | |
| h4 | `font-family-body` | `font-size-h4` | `font-weight-semibold` | `line-height-h4` | |
| body large | `font-family-body` | `font-size-body-large` | `font-weight-regular` | `line-height-body-large` | |
| body | `font-family-body` | `font-size-body` | `font-weight-regular` | `line-height-body` | |
| body small | `font-family-body` | `font-size-body-small` | `font-weight-regular` | `line-height-body-small` | |
| code | `font-family-code` | `font-size-body-small` | `font-weight-regular` | `line-height-code` | |
| code small | `font-family-code` | `font-size-label` | `font-weight-regular` | `line-height-code-small` | |
| HUD | `font-family-hud` | `font-size-body-small` | `font-weight-semibold` | `line-height-hud` | `letter-spacing-hud` |

- Interlignes et graisses sans unité, espacement des lettres en `em`, opacités en `%` (valables dans `opacity` et `color-mix()`).
- Chaque police est suivie d'une police de secours générique (`serif`, `sans-serif` ou `monospace`). Pour Fraunces, `"Fraunces Variable"` passe en premier : c'est le nom de la version variable auto-hébergée.
- Les fichiers de police ne sont pas fournis : le projet qui consomme les tokens les héberge.

## Règles

1. Un composant utilise une sémantique, jamais une primitive.
2. Le rouge de marque passe uniquement par `--accent` et ses dérivés. Fond plein (bouton, tag) : `--accent`. Petit élément graphique posé sur le fond (repère, icône au survol) : `--accent-graphic`, plus clair en thème sombre pour atteindre 3:1. Texte : `--text-accent`.
3. Pas de dégradé, pas d'effet de texture sur l'interface.
4. Les tokens de statut ne servent qu'aux messages d'état : les retours du formulaire de contact du portfolio et les résultats d'audit de VYNT Acces (erreur détectée, à vérifier, aucune erreur). Jamais pour décorer, et toujours doublés par un texte : la couleur seule ne porte pas l'information (RGAA 3.1). Décidé le 03/12/2026 ; tout autre usage demande une nouvelle décision.
5. Pas de `@property` sur un nom générique (`--_…`). Un `@property` vaut pour toute la page, et `--_nom` est réservé aux variables locales des composants : enregistrer `--_chamfer` casse le biseau de `.vynt-button`. Préfixer par le composant : `--site-header-chamfer`. Le lint le refuse.

## Exceptions

- **Icônes** : la marge de 2 px et le trait de 1,5 px sont limités à la construction des icônes (`icons/`). Ces valeurs ne sont pas des tokens d'espacement et ne servent jamais à espacer des éléments dans une page.
- **Points de rupture** : `768px` et `1024px` sont permis dans les conditions `@media` et `@container`, où une variable CSS ne peut pas servir. Aucune autre valeur en pixels n'y est acceptée.
