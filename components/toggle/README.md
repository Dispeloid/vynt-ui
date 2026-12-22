# Bascule

Figma : composant `Bascule` (Format Icône et Texte, états Défaut, Survol, Focus).

Bouton à deux états : thème, animations, sons. Format icône par défaut, format texte avec `vynt-toggle--text`.

## HTML

Les deux icônes sont dans le bouton : `vynt-toggle__rest` pour l'état de départ, `vynt-toggle__active` pour l'autre. Le CSS montre la bonne.

Animations et sons : `aria-label` fixe, `aria-pressed` donne l'état.

```html
<button class="vynt-toggle vynt-toggle--text" type="button" aria-pressed="false" aria-label="Mettre les animations en pause">
  <svg class="vynt-toggle__rest" aria-hidden="true"><use href="/sprite-16.svg#icon_pause"/></svg>
  <svg class="vynt-toggle__active" aria-hidden="true"><use href="/sprite-16.svg#icon_lecture"/></svg>
  <span class="vynt-toggle__label">Animations</span>
</button>

<button class="vynt-toggle vynt-toggle--text" type="button" aria-pressed="false" aria-label="Couper les sons">
  <svg class="vynt-toggle__rest" aria-hidden="true"><use href="/sprite-16.svg#icon_volume"/></svg>
  <svg class="vynt-toggle__active" aria-hidden="true"><use href="/sprite-16.svg#icon_muet"/></svg>
  <span class="vynt-toggle__label">Sons</span>
</button>
```

Thème : `vynt-toggle--theme`, sans `aria-pressed`. L'icône et le nom suivent `data-theme` sur `<html>` et disent l'action.

```html
<button class="vynt-toggle vynt-toggle--theme" type="button">
  <span class="vynt-toggle__rest">
    <svg aria-hidden="true"><use href="/sprite-24.svg#icon_soleil"/></svg>
    <span class="vynt-toggle__name">Passer au thème clair</span>
  </span>
  <span class="vynt-toggle__active">
    <svg aria-hidden="true"><use href="/sprite-24.svg#icon_lune"/></svg>
    <span class="vynt-toggle__name">Passer au thème sombre</span>
  </span>
</button>
```

## Script

Le changement d'état appartient à la page (mémorisation, animations à arrêter, sons à couper) :

```js
themeToggle.addEventListener("click", () => {
  const root = document.documentElement;
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
});

motionToggle.addEventListener("click", () => {
  const paused = motionToggle.getAttribute("aria-pressed") !== "true";
  motionToggle.setAttribute("aria-pressed", String(paused));
});
```

## États

| État | Déclencheur | Format icône | Format texte |
|---|---|---|---|
| Défaut | | `--text-primary` | `--link-default`, souligné |
| Survol | `:hover` | `--accent-graphic` | `--link-hover`, soulignement `--stroke-underline-hover` |
| Focus | `:focus-visible` | trait intérieur `--stroke-focus` en `--border-focus` | identique |

Icône de 24 px dans le format icône, de 16 px dans le format texte. Rayon `--border-radius-50`.

## Accessibilité

- Cible de `--target-min` (44 px) dans les deux formats.
- Avec `aria-pressed`, le nom ne change jamais : « Couper les sons », enfoncé ou non. Sans `aria-pressed`, c'est le nom qui change.
- Le mot affiché fait partie du nom accessible (« Sons » dans « Couper les sons »), pour la commande vocale.
- L'état est donné par la forme de l'icône, pas par la couleur.
- Contraste élevé de Windows (`forced-colors`) : couleurs du système.

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
