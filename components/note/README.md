# Note

Figma : composant `Note`.

Encadré qui précise un contenu : « Exemple », « À venir », « À retenir ». Pour le résultat d'une action (erreur, succès), utiliser `components/message/`.

## HTML

```html
<div class="vynt-note" role="note">
  <p class="vynt-note__label">À retenir</p>
  <p class="vynt-note__text">Les tokens sont la seule source des couleurs et des espacements.</p>
</div>
```

Plusieurs paragraphes ou une liste : `vynt-note__text` devient un `<div>`.

## Tokens

- Fond `--bg-secondary`, trait gauche `--stroke-focus` en `--accent-graphic`
- Libellé `--text-accent`, texte `--text-secondary` en `--font-size-body-small`
- Largeur maximale `--text-max-width`

## Accessibilité

- `role="note"` signale l'aparté aux lecteurs d'écran.
- Le libellé dit de quoi il s'agit : la couleur du trait n'est jamais le seul repère.
- Pas de titre dans la note : elle ne fait pas partie du plan de la page.

## Démonstration

Ouvrir `demo.html` après `npm run build`.
