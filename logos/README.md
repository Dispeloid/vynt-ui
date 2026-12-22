# Logos

Figma : page Logothèque, composants `Logo / Lyes Ouahrani` et `Logo / Pixel Art`. Texte vectorisé : aucune police à charger.

| Fichier | Format | Usage |
|---|---|---|
| `logo_horizontal_couleur_sombre.svg` | Horizontal, 113 × 40 | Header, sur fond sombre |
| `logo_horizontal_couleur_clair.svg` | Horizontal, 113 × 40 | Sur fond clair (impression, documents) |
| `logo_vertical_couleur_sombre.svg` | Vertical, 64 × 90 | Sur fond sombre |
| `logo_vertical_couleur_clair.svg` | Vertical, 64 × 90 | Sur fond clair |
| `logo_symbole_couleur_sombre.svg` | Symbole, 64 × 64 | Favicon, avatar, sur fond sombre |
| `logo_symbole_couleur_clair.svg` | Symbole, 64 × 64 | Sur fond clair |
| `logo_<format>_monochrome.svg` | Les trois formats | Une seule couleur, celle du texte (`currentColor`) |
| `logo_pixel_art.svg` | 36 × 24 | Variante secondaire, usages ponctuels, sur fond sombre |

Les couleurs du logo sont celles de la marque, écrites dans le SVG : elles ne suivent pas les tokens.

Monochrome : Figma a une version sombre (`neutral-50`) et une version claire (`neutral-950`). Ici un seul fichier par format, en `currentColor` : la couleur vient du CSS, par exemple `color: var(--text-primary)`. Inséré en SVG dans la page (pas en `<img>`), sinon `currentColor` reste noir.

Pixel art : Figma propose ×1, ×2 et ×3, c'est le même dessin. Le SVG s'agrandit sans perte : afficher à 36, 72 ou 108 px de large. `shape-rendering="crispEdges"` garde des pixels nets.

## Marques tierces

| Fichier | Marque |
|---|---|
| `marque_github.svg` | GitHub |
| `marque_linkedin.svg` | LinkedIn (« in » seul) |

Tracés de [Simple Icons](https://simpleicons.org) (CC0), jamais redessinés. 24 × 24, une seule couleur, celle du texte (`currentColor`). Les marques restent à leurs propriétaires : les utiliser seulement pour un lien vers le profil correspondant.

```html
<a href="https://github.com/…" aria-label="GitHub">
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">…</svg>
</a>
```

## HTML

Logo qui ramène à l'accueil : le lien porte le nom, l'image est décorative.

```html
<a href="/" aria-label="Lyes Ouahrani, accueil">
  <img src="/logos/logo_horizontal_couleur_sombre.svg" alt="" width="113" height="40">
</a>
```

Logo seul, porteur de sens : `alt="Lyes Ouahrani"`.

## Accessibilité

- Toujours une alternative : `alt` sur l'image, ou `aria-label` sur le lien qui l'entoure (et `alt=""` sur l'image).
- Version couleur sombre sur fond sombre, couleur claire sur fond clair. En contraste élevé (Windows), préférer la version monochrome insérée en SVG : elle prend la couleur du système.
