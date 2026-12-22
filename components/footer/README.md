# Footer

Figma : composant `Footer` (Format Desktop et Mobile).

Pied de page : mention à gauche, liens, version et bascules à droite. Sur petit écran, la liste passe sous la mention.

A besoin de `components/layout/layout.css`, `components/link/link.css` et `components/toggle/toggle.css` (déjà dans `components.css`).

## HTML

```html
<footer class="vynt-footer">
  <div class="vynt-container vynt-footer__row">
    <p class="vynt-footer__mention">© 2026 Prénom Nom</p>
    <ul class="vynt-footer__list" role="list">
      <li><button class="vynt-link" type="button">À propos de ce site</button></li>
      <li><a class="vynt-link" href="https://github.com/…">GitHub</a></li>
      <li><span class="vynt-footer__version">VYNT UI v0.7.0</span></li>
      <li><!-- bascule au format texte : voir components/toggle/ --></li>
      <li>
        <a class="vynt-link" href="#haut">
          Haut de page
          <svg aria-hidden="true"><use href="/sprite-16.svg#icon_haut"/></svg>
        </a>
      </li>
    </ul>
  </div>
</footer>
```

Tous les éléments de la liste sont facultatifs. Un lien qui ouvre une fenêtre est un `<button>` au style du lien.

## Tokens

- Fond `--bg-primary`, texte `--text-secondary`, filet haut `--stroke-default` en `--border-subtle`
- Marges de la grille (`.vynt-container`)
- Liens et bascules en `--font-size-body-small`
- Repère de version : `--accent-graphic`

## Accessibilité

- `<footer>` enfant direct de `<body>` : il est annoncé comme pied de page.
- Cibles de `--target-min` (44 px) pour les liens, les boutons et les bascules.
- « Haut de page » vise un élément existant, par exemple `id="haut"` sur `<main tabindex="-1">`, pour que le focus suive.
- La bascule des animations a sa place ici dès que la page contient un mouvement de plus de 5 secondes (WCAG 2.2.2).

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
