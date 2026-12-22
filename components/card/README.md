# Carte

Figma : composant `Carte` (états Défaut, Survol, Focus, À venir).

Présente un projet ou un article : visuel, tags, titre, description, action. Toute la carte est cliquable.

A besoin de `components/tag/tag.css` pour les tags (déjà dans `components.css`).

## HTML

```html
<article class="vynt-card" aria-labelledby="projet-1">
  <div class="vynt-card__media">
    <img class="vynt-card__visual" src="/projet-1.webp" alt="" width="800" height="320">
    <ul class="vynt-card__tags" role="list" aria-label="Expertises">
      <li><span class="vynt-tag">Design system</span></li>
      <li><span class="vynt-tag">Accessibilité</span></li>
    </ul>
  </div>
  <div class="vynt-card__body">
    <h3 class="vynt-card__title" id="projet-1">Un titre qui dit ce que le projet apporte</h3>
    <p class="vynt-card__description">Une ou deux phrases pour situer le projet.</p>
    <div class="vynt-card__actions">
      <a class="vynt-card__action" href="/projets/1" id="projet-1-voir" aria-labelledby="projet-1-voir projet-1">
        Voir le projet
        <svg aria-hidden="true"><use href="/sprite-20.svg#icon_suivant"/></svg>
      </a>
      <ul class="vynt-card__links" role="list">
        <li>
          <a class="vynt-card__link" href="https://github.com/…" id="projet-1-github" aria-labelledby="projet-1-github projet-1">
            GitHub
            <svg aria-hidden="true"><use href="/sprite-16.svg#icon_lien_externe"/></svg>
          </a>
        </li>
      </ul>
    </div>
  </div>
</article>
```

- L'action est un `<a>` si elle mène à une page, un `<button type="button">` si elle ouvre une fenêtre.
- Le visuel est une `<img>`, une `<video>` ou un `<canvas>`. Sans visuel ni tags, retirer `vynt-card__media` et donner une marge haute au corps.
- Les liens externes sont facultatifs.

À venir : un texte remplace l'action, la carte ne réagit pas au survol.

```html
<p class="vynt-card__soon">À venir</p>
```

## États

| État | Déclencheur | Rendu |
|---|---|---|
| Défaut | | visuel à 40 %, fondu vers la carte |
| Survol | `:hover` sur la carte | visuel à pleine opacité, la flèche avance de `--spacing-100` |
| Focus | `:focus-visible` sur l'action | visuel à pleine opacité, anneau `--border-focus` autour de la carte |
| À venir | sans `vynt-card__action` | comme au repos |

Fond `--bg-secondary`, biseaux `--bevel-300` en haut à droite et en bas à gauche.

## Dimensions

La carte prend la largeur et la hauteur de sa case : la placer dans une grille ou une colonne, pas dans un bloc qui se règle sur son contenu. Dans une même rangée, les actions s'alignent en bas.

Le titre suit la largeur de la carte, de `--font-size-h4` à `--font-size-h3` (atteint à 400 px).

## Accessibilité

- `aria-labelledby` relie chaque lien au titre : « Voir le projet, Un titre… ». Lu seul, « Voir le projet » ne dit pas lequel.
- Le niveau de titre suit la page (`h2`, `h3`).
- Visuel décoratif : `alt=""`. S'il porte une information, la décrire.
- L'anneau de focus suit le biseau. Un filet du fond de la carte le sépare du visuel : il reste visible sur une image claire.
- `prefers-reduced-motion` : le visuel change sans transition, la flèche ne bouge pas.
- Contraste élevé de Windows (`forced-colors`) : bord et focus aux couleurs du système, sans biseau.

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
