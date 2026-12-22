# Lien

Figma : composant `Lien` (états Défaut, Survol, Focus, Désactivé).

Lien autonome (« Découvrir le projet », lien de fin de carte). Dans un paragraphe, le soulignement par défaut du navigateur suffit : pas de marge intérieure au milieu du texte.

## HTML

```html
<a class="vynt-link" href="/projets/vynt">Découvrir le projet</a>
```

Désactivé : pas de `href`, et `aria-disabled="true"`.

```html
<a class="vynt-link" aria-disabled="true">Découvrir le projet</a>
```

Bouton au style d'un lien, pour une action secondaire comme ouvrir une fenêtre :

```html
<button class="vynt-link" type="button">À propos de ce site</button>
```

## États

| État | Déclencheur | Texte | Soulignement |
|---|---|---|---|
| Défaut | | `--link-default` | épaisseur de la police |
| Survol | `:hover` | `--link-hover` | `--stroke-underline-hover` |
| Focus | `:focus-visible` | `--link-default`, trait intérieur `--stroke-focus` en `--border-focus` | épaisseur de la police |
| Désactivé | `aria-disabled="true"` | `--text-disabled` | épaisseur de la police |

Marge intérieure `--spacing-100`, rayon `--border-radius-50`.

## Accessibilité

- Un lien mène quelque part (`href`). Pour une action, utiliser un `<button>`, même s'il a l'apparence d'un lien.
- Le libellé dit où va le lien, même lu seul (« Découvrir le projet VYNT », pas « En savoir plus »).
- Le soulignement reste dans tous les états : la couleur n'est pas le seul repère.
- Lien ouvrant un nouvel onglet : le dire dans le libellé.

## Démonstration

`demo.html`, à ouvrir après `npm run build`.
