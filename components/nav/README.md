# Élément de navigation

Figma : composant `UI / Élément de navigation cyberpunk` (états Défaut, Survol, Pressé, Actif, Focus, Désactivé).

Lien d'une navigation principale. Dans l'en-tête du site : voir [`components/header/`](../header/README.md).

## HTML

```html
<nav aria-label="Navigation principale">
  <a class="vynt-nav-item" href="/projets" aria-current="page">Projets</a>
  <a class="vynt-nav-item" href="/a-propos">À propos</a>
</nav>
```

Désactivé : sans `href`, donc hors du parcours au clavier.

```html
<a class="vynt-nav-item" role="link" aria-disabled="true">Blog</a>
```

## États

| État | Déclencheur | Repères | Texte |
|---|---|---|---|
| Défaut | | aucun | `--text-primary` |
| Survol | `:hover` | 1 px, `--accent-graphic` | `--text-primary` |
| Actif | `aria-current` | 2 px, `--accent-graphic` | `--text-accent` |
| Pressé | `:active` | 2 px, `--accent-graphic`, rentrés | `--text-accent` |
| Focus | `:focus-visible` | pointillés 2 px, `--border-focus` | inchangé |
| Désactivé | `aria-disabled="true"` | petits, `--text-primary` | `--text-disabled` |

Taille : 104 × `--target-min` (44 px) au minimum, l'élément grandit avec le texte. Texte : `--font-family-code`, `--font-size-label`.

Les repères sont les tracés de Figma, intégrés au CSS comme masques : aucun fichier à copier.

## Accessibilité

- `aria-current="page"` sur la page affichée, `aria-current="true"` pour une section de la page. L'état n'est pas donné par la couleur seule : les repères l'accompagnent.
- Écrire le libellé en minuscules normales (« Projets ») : les capitales viennent du CSS, un lecteur d'écran n'épelle pas.
- Contraste élevé de Windows (`forced-colors`) : repères et contour aux couleurs du système.

## Démonstration

`demo.html`, à ouvrir après `npm run build`.
