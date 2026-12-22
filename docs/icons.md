# Icônes

Règles complètes dans le skill `lyes-icons` (SKILL.md et references/inventaire-v1.md).

## Résumé

- Grille de 24 px, tailles 16, 20 et 24 px
- Trait de 1,5 px, extrémités plates
- Angles droits ; coin biseauté à 45° seulement quand l'icône le prévoit
- Couleur au repos : `--text-primary`. Au survol : `--accent-graphic`, sur l'icône concernée seulement.
- Nommage : `icon_<Nom>` dans Figma (`icon_Pièce jointe`), un composant par icône, une variante par taille. Fichier : nom en minuscules, sans accent, espaces en `_` (`icon_piece_jointe.svg`)
- Aucun effet riso, texture, dégradé ni ombre sur le glyphe
- Logos de marque (GitHub, LinkedIn) : tracé officiel, jamais redessiné. Dans `logos/`, pas dans `icons/`

## Fichiers

- Source : `icons/16`, `icons/20` et `icons/24`, un SVG par icône, exportés de Figma par le plugin VYNT Sync (section « Icônes »). Une taille par dossier : le trait reste à 1,5 px dans chaque taille.
- Couleur : `currentColor` dans chaque fichier. L'icône prend la couleur du texte (`color: var(--text-primary)`).
- Sprites : `npm run build` (ou `vynt-icons` dans un projet) assemble `icons/dist/sprite-<taille>.svg`, une `<symbol>` par icône.

## Utilisation

HTML, avec le sprite :

```html
<svg class="icon" width="24" height="24" aria-hidden="true"><use href="/sprite-24.svg#icon_navigation_suivant"/></svg>
```

Astro : importer le SVG de la bonne taille comme composant (`import Suivant from "vynt-ui/icons/24/icon_navigation_suivant.svg"`), ou passer par le sprite.

Une icône seule, sans texte, porte un nom accessible (`aria-label` sur le bouton qui la contient). Sinon, `aria-hidden="true"`.

## Périmètre v1

Voir l'inventaire dans le skill. Médias et données restent hors v1.
