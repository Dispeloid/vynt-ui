# Grille

Figma : page Guidelines – Grille.

| Écran | Largeur | Colonnes | Gouttière | Marge latérale |
|---|---|---|---|---|
| Mobile | moins de 768 px | `--grid-columns-mobile` (4) | `--grid-gutter-mobile` (16) | `--grid-margin-mobile` (24) |
| Tablette | 768 à 1023 px | `--grid-columns-tablet` (8) | `--grid-gutter-tablet` (24) | `--grid-margin-tablet` (32) |
| Desktop | 1024 px et plus | `--grid-columns-desktop` (12) | `--grid-gutter-desktop` (24) | `--grid-margin-desktop` (64) |

Colonnes fluides. La grille ne dépasse pas `--grid-max-width` (1312 px, soit 1440 − 2 × 64) : au-delà de 1440 px, elle reste centrée et les marges grandissent. Les paragraphes ne dépassent pas `--text-max-width` (720 px).

## HTML

```html
<div class="vynt-container">
  <div class="vynt-grid">
    <article style="--span: 4; --span-tablet: 4; --span-desktop: 6">…</article>
    <article style="--span: 4; --span-tablet: 4; --span-desktop: 6">…</article>
  </div>
  <p class="vynt-measure">Paragraphe de lecture…</p>
</div>
```

- `.vynt-container` : marges latérales et largeur maximale. Un par section, autour du contenu.
- `.vynt-grid` : colonnes et gouttières. Chaque enfant prend toute la largeur par défaut.
- `--span` : nombre de colonnes d'un enfant, à toutes les tailles. `--span-tablet` et `--span-desktop` le remplacent à partir de 768 et 1024 px. Une valeur plus grande que le nombre de colonnes est ramenée à toute la largeur (ex. `--span: 6` sur mobile = 4 colonnes).
- `.vynt-measure` : largeur de lecture des paragraphes.
- Pleine largeur (hero, fonds, animations) : en dehors de `.vynt-container`, ou fond sur la section et conteneur à l'intérieur.

## Accessibilité

- L'ordre du HTML est l'ordre de lecture : ne pas réordonner visuellement avec `order` ou des placements qui le contredisent.
- Zoom à 400 % : la page passe en mobile (4 colonnes), sans défilement horizontal.

## Démonstration

`demo.html`, à ouvrir après `npm run build`. Redimensionner la fenêtre pour voir les trois grilles.
