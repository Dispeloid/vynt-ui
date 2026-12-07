# Message d'état

Figma : composant `Message d'état` (statuts error, success, warning, info).

Retour d'état uniquement : formulaire, confirmation d'envoi, notification. Les couleurs de statut ne servent à rien d'autre.

## HTML

L'icône vient du sprite 20 px (`icons/dist/sprite-20.svg`, voir le README des icônes).

```html
<div class="vynt-message vynt-message--success" role="status">
  <svg class="vynt-message__icon" aria-hidden="true"><use href="/icons/sprite-20.svg#icon_valider"></use></svg>
  <p>Succès : votre message a bien été envoyé.</p>
</div>
```

| Statut | Classe | Icône |
|---|---|---|
| Erreur | `vynt-message--error` | `icon_erreur` |
| Succès | `vynt-message--success` | `icon_valider` |
| Attention | `vynt-message--warning` | `icon_alerte` |
| Information | `vynt-message--info` (par défaut) | `icon_information` |

Chaque statut utilise `--status-<statut>-bg` (fond), `--status-<statut>-border` (contour et icône) et `--status-<statut>-text` (texte). Contour `--stroke-default`, marges `--spacing-150` × `--spacing-200`, icône `--status-icon-size`. Le message prend toute la largeur de son conteneur.

## Accessibilité

- Le texte commence par le statut (« Erreur : », « Succès : ») : la couleur et l'icône ne sont pas les seuls repères. L'icône est décorative (`aria-hidden="true"`).
- Message qui apparaît après une action : le conteneur doit exister dans la page avant d'y insérer le texte, pour être annoncé.
  - `role="status"` pour un succès ou une information (annonce sans interrompre).
  - `role="alert"` pour une erreur qui bloque (annonce immédiate).
- Message présent dès le chargement : pas de rôle.
- Ne pas faire disparaître un message tout seul : la personne doit avoir le temps de le lire.

## Démonstration

`demo.html`, à ouvrir après `npm run build` (il lit aussi le sprite d'icônes).
