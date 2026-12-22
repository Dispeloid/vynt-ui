# Header

Figma : composants `Header` (Format Desktop et Mobile, Position Repos et Décollé) et `Header_menu`.

Signature à gauche, navigation au centre, bascule du thème à droite. Sous 768 px : signature et bouton du menu, qui contient les liens et la bascule.

A besoin de `components/nav/nav.css` pour les liens (déjà dans `components.css`).

## HTML

```html
<header class="vynt-header">
  <div class="vynt-header__bar">
    <a class="vynt-header__signature" href="/">
      <svg class="vynt-header__symbol" viewBox="0 0 64 64" role="img" aria-label="Lyes Ouahrani">
        <path d="M42.7331 42.7332V26.3344L37.6656 21.2669H21.2669V8.00003H43.161L56 20.8391V42.7332H42.7331Z" fill="#B01E28"/>
        <path d="M21.2669 21.2668V37.6656L26.3344 42.7331H42.7331V56H20.839L8 43.1609V21.2668H21.2669Z" fill="currentColor"/>
        <path d="M8 8H21.2669V21.2669H8ZM42.7332 42.7332H56V56H42.7332Z" fill="#C93542"/>
      </svg>
      <span>Portfolio/<span class="vynt-header__signature-accent">2027</span></span>
    </a>

    <nav class="vynt-header__nav" aria-label="Navigation principale">
      <button class="vynt-header__button vynt-header__menu-only" type="button" popovertarget="menu" aria-label="Menu">
        <svg aria-hidden="true"><use href="/sprite-24.svg#icon_menu"/></svg>
      </button>
      <ul class="vynt-header__list" id="menu" popover>
        <li><a class="vynt-nav-item" href="/projets" aria-current="page">Projets</a></li>
        <li><a class="vynt-nav-item" href="/a-propos">À propos</a></li>
        <li><a class="vynt-nav-item" href="/contact">Contact</a></li>
        <li class="vynt-header__menu-only">
          <button class="vynt-header__button" type="button" aria-label="Passer au thème clair">
            <svg aria-hidden="true"><use href="/sprite-24.svg#icon_soleil"/></svg>
          </button>
        </li>
      </ul>
    </nav>

    <button class="vynt-header__button vynt-header__wide-only" type="button" aria-label="Passer au thème clair">
      <svg aria-hidden="true"><use href="/sprite-24.svg#icon_soleil"/></svg>
    </button>
  </div>
</header>
```

Le symbole est celui de `logos/logo_symbole_couleur_sombre.svg`, tracé clair en `currentColor` : il reste lisible dans les deux thèmes.

## Script

Le menu s'ouvre et se ferme sans script. Ces lignes ajoutent la barre décollée aux navigateurs sans requête `scroll-state`, et ferment le menu quand il n'a plus lieu d'être :

```js
const header = document.querySelector(".vynt-header");
const menu = header.querySelector("[popover]");
const closeMenu = () => menu.matches(":popover-open") && menu.hidePopover();

if (!CSS.supports("container-type: scroll-state")) {
  const update = () => header.classList.toggle("vynt-header--stuck", scrollY > 0);
  addEventListener("scroll", update, { passive: true });
  update();
}
matchMedia("(min-width: 768px)").addEventListener("change", closeMenu); // passage en ligne
menu.addEventListener("click", (event) => event.target.closest("a") && closeMenu()); // ancres de la page
```

La bascule du thème change `data-theme` sur `<html>` (voir `docs/tokens.md`) : son script appartient à la page.

## Positions

| | Repos | Décollé (dès qu'on défile) |
|---|---|---|
| Hauteur | `--spacing-800` | `--spacing-600`, à `--spacing-300` du bord |
| Largeur | toute la page | marges de la grille, `--grid-max-width` au plus |
| Fond | `--bg-primary`, bordure basse `--border-subtle` | `--bg-secondary` à `--opacity-surface`, flou `--blur-surface` |
| Biseau | aucun | `--bevel-150` |

L'en-tête occupe toujours `--spacing-800` dans la page : son changement de forme ne déplace rien. Il doit être un enfant direct de `<body>`, ou d'un bloc aussi haut que la page : `position: sticky` s'arrête à la fin de son parent.

## Accessibilité

- Cibles de `--target-min` (44 px) pour les liens et les boutons.
- Boutons à icône : `aria-label` obligatoire. Celui de la bascule dit l'action (« Passer au thème clair ») et change avec le thème.
- Menu : `popover` natif, fermé par Échap ou un clic ailleurs, focus rendu au bouton, état ouvert annoncé.
- Ancres de la page : `scroll-padding-block-start` sur `<html>`, pour qu'un titre n'arrive pas sous la barre.
- `prefers-reduced-motion` : la barre change de forme sans transition.
- Contraste élevé de Windows (`forced-colors`) : bord visible, couleurs du système.

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
