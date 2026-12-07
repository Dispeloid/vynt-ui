# Tag

Figma : composant `Tag` (styles Neutre, Accent, Contour).

Métadonnée courte et non interactive : technologie, catégorie, année.

## HTML

```html
<span class="vynt-tag">Design UI</span>
<span class="vynt-tag vynt-tag--accent">Nouveau</span>
<span class="vynt-tag vynt-tag--outline">Astro</span>
```

Une liste de tags est une liste :

```html
<ul class="tags" aria-label="Technologies">
  <li><span class="vynt-tag">Figma</span></li>
  <li><span class="vynt-tag">Astro</span></li>
</ul>
```

## Styles

| Style | Classe | Fond | Texte | Contour |
|---|---|---|---|---|
| Neutre | `vynt-tag` | `--tag-bg` | `--tag-text` | |
| Accent | `vynt-tag--accent` | `--accent` | `--text-on-accent` | |
| Contour | `vynt-tag--outline` | | `--text-primary` | `--stroke-border` en `--border-default`, intérieur |

Marges `--spacing-50` × `--spacing-150`, rayon `--border-radius-50`. Texte : `--font-family-code`, `--font-size-label`.

## Accessibilité

- Non interactif : pas de lien ni de bouton stylé en tag. Pour filtrer, il faudra un composant dédié.
- L'accent sert à signaler, pas à décorer : un seul tag accent par groupe.

## Démonstration

`demo.html`, à ouvrir après `npm run build`.
