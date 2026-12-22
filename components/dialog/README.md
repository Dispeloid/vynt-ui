# Fenêtre

Figma : composants `Fenêtre` (Desktop, Mobile), `Fenêtre_fermer`, `Fenêtre_contenu`, `Fenêtre_voile`.

Grande feuille pour lire un contenu long sans quitter la page. Trop grande pour une simple confirmation.

## HTML

```html
<button class="vynt-button" type="button" command="show-modal" commandfor="article" aria-haspopup="dialog">Lire l'article</button>

<dialog class="vynt-dialog" id="article" aria-labelledby="article-titre" closedby="any">
  <div class="vynt-dialog__bar">
    <p class="vynt-dialog__path">Article / Design system</p>
    <form method="dialog">
      <button class="vynt-dialog__close" autofocus>
        Fermer
        <svg aria-hidden="true"><use href="/sprite-24.svg#icon_fermer"/></svg>
      </button>
    </form>
  </div>
  <div class="vynt-dialog__scroll" role="region" aria-labelledby="article-titre" tabindex="0">
    <div class="vynt-dialog__content">
      <p class="vynt-dialog__kicker">Article · 6 min de lecture</p>
      <h1 class="vynt-dialog__title" id="article-titre">Titre de l'article</h1>
      <p class="vynt-dialog__intro">Une phrase d'introduction.</p>
      <div class="vynt-dialog__text">
        <p>Le contenu.</p>
      </div>
    </div>
  </div>
</dialog>
```

`vynt-dialog__text` limite les lignes à `--text-max-width`. Un contenu large (image, tableau) se place à côté, directement dans `vynt-dialog__content`.

## Script

Aucun dans les navigateurs récents. Pour les autres, ouverture et clic hors de la feuille :

```js
if (!("commandForElement" in HTMLButtonElement.prototype)) {
  for (const button of document.querySelectorAll('[command="show-modal"]')) {
    button.addEventListener("click", () => document.getElementById(button.getAttribute("commandfor"))?.showModal());
  }
}

if (!("closedBy" in HTMLDialogElement.prototype)) {
  const outside = (event, dialog) => {
    const box = dialog.getBoundingClientRect();
    return event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  };
  for (const dialog of document.querySelectorAll('.vynt-dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener("pointerdown", (event) => { pressedOutside = outside(event, dialog); });
    dialog.addEventListener("pointerup", (event) => { if (pressedOutside && outside(event, dialog)) dialog.close(); });
  }
}
```

Depuis un script, ouvrir avec `dialog.showModal()`, jamais avec l'attribut `open`.

À la réouverture, le navigateur peut garder la position de lecture. Pour repartir du haut : `scroll.scrollTop = 0` après l'ouverture.

## Formats

| | Moins de 768 px | À partir de 768 px |
|---|---|---|
| Feuille | plein écran | marge de `--spacing-300` |
| Biseau | `--bevel-300` | `--bevel-600` |
| Marges du contenu | `--grid-margin-mobile` | `--grid-margin-desktop` |
| Titre | h2, graisse normale | h1, demi-gras |

Les marges sont au moins aussi larges que le biseau : il ne coupe jamais le texte qui défile.

## États de Fermer

| État | Déclencheur | Rendu |
|---|---|---|
| Défaut | | traits en `--border-default` |
| Survol | `:hover` | traits et croix en `--accent-graphic`, la croix fait un quart de tour |
| Focus | `:focus-visible` | cadre `--stroke-focus` en `--border-focus`, le long du biseau |

## Accessibilité

- `<dialog>` natif : page inerte, focus retenu, Échap, retour du focus au bouton d'origine. Ne pas ajouter `role="dialog"` ni `aria-modal`.
- Trois façons de fermer : le bouton, Échap, un clic hors de la feuille. Avec un formulaire à remplir, retirer `closedby="any"`.
- `tabindex="0"` sur la zone de lecture : elle défile au clavier dans tous les navigateurs.
- La page ne défile pas derrière la feuille. Ne pas mettre `overflow: hidden` sur `<body>`.
- Mouvement réduit : un fondu court, sans déplacement.
- Contraste élevé de Windows (`forced-colors`) : couleurs du système, sans biseau.

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
