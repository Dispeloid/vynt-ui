# Bouton

Figma : composants `Bouton_primaire` et `Bouton_secondaire` (états Défaut, Survol, Pressé, Focus, Désactivé).

## HTML

Action dans la page :

```html
<button class="vynt-button" type="button">Me contacter</button>
```

Navigation vers une autre page : un lien, avec le même style.

```html
<a class="vynt-button" href="/contact">Me contacter</a>
```

Secondaire : ajouter `vynt-button--secondary`.

```html
<a class="vynt-button vynt-button--secondary" href="/projets">Voir les projets</a>
```

Désactivé :

```html
<button class="vynt-button" type="button" disabled>Me contacter</button>
```

## États

### Primaire

| État | Déclencheur | Fond | Texte |
|---|---|---|---|
| Défaut | | `--button-primary-bg` | `--button-primary-text` |
| Survol | `:hover` | `--button-primary-bg-hover` | `--button-primary-text` |
| Pressé | `:active` | `--button-primary-bg-pressed` | `--button-primary-text` |
| Focus | `:focus-visible` | `--button-primary-bg`, trait intérieur `--stroke-focus` en `--border-focus` | `--button-primary-text` |
| Désactivé | `disabled` ou `aria-disabled="true"` | `--bg-tertiary` | `--text-disabled` |

### Secondaire

| État | Fond | Contour | Texte |
|---|---|---|---|
| Défaut | `--button-secondary-bg` | `--stroke-border` en `--button-secondary-border` | `--button-secondary-text` |
| Survol | `--button-secondary-bg-hover` | idem | idem |
| Pressé | `--button-secondary-bg-pressed` | idem | idem |
| Focus | `--button-secondary-bg` | `--stroke-focus` en `--border-focus` | idem |
| Désactivé | `--bg-tertiary` | `--stroke-border` en `--button-secondary-border` | `--text-disabled` |

Le contour est intérieur, comme dans Figma : il ne change pas la taille du bouton.

Taille (les deux variantes) : `--button-height` et `--button-min-width` sont des minimums. Le bouton grandit si le texte grandit (zoom, libellé long). Biseau : `--spacing-150`.

## Accessibilité

- `<button>` pour une action, `<a href>` pour une navigation. Jamais de `<div>` cliquable.
- Le libellé dit l'action (« Me contacter », pas « Cliquez ici »). Bouton sans texte visible (icône seule) : `aria-label`.
- Le focus clavier reste visible : il suit le biseau, comme dans Figma.
- `disabled` retire le bouton de la navigation au clavier. Pour qu'il reste atteignable et qu'on puisse expliquer pourquoi il est inactif, utiliser `aria-disabled="true"` et bloquer l'action en JavaScript.
- Contraste élevé de Windows (`forced-colors`) : contour aux couleurs du système.

## Démonstration

`demo.html`, à ouvrir après `npm run build` (il lit `tokens/dist/tokens.css`).
