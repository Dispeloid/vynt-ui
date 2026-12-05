# Tokens

## Couches

| Couche | Exemple | Rôle |
|---|---|---|
| Primitives | `--red-600` | Valeur brute, nommée par famille et palier |
| Sémantiques | `--accent` | Nom d'usage, pointe vers une primitive |

## Familles

- `neutral` : fonds, textes, bordures (50 à 950)
- `red` : signature unique, ancrée sur `red-600`
- `ambiance` : teal, ochre, brown, sage, navy. Réservée au traitement des images, jamais à l'interface.
- `error`, `warning`, `info`, `success` : statuts, réservés aux messages d'état (formulaire de contact, résultats d'audit de VYNT Acces)

## Espacements et rayons

- `--spacing-0` à `--spacing-800`
- `--border-radius-0` à `--border-radius-500`

## Règles

1. Un composant utilise une sémantique, jamais une primitive.
2. Le rouge de marque passe uniquement par `--accent` et ses dérivés.
3. Pas de dégradé, pas d'effet de texture sur l'interface.
4. Les tokens de statut ne servent qu'aux messages d'état : les retours du formulaire de contact du portfolio et les résultats d'audit de VYNT Acces (erreur détectée, à vérifier, aucune erreur). Jamais pour décorer, et toujours doublés par un texte : la couleur seule ne porte pas l'information (RGAA 3.1). Décidé le 03/12/2026 ; tout autre usage demande une nouvelle décision.

## Exceptions

- **Icônes** : la marge de 2 px et le trait de 1,5 px sont limités à la construction des icônes (`icons/`). Ces valeurs ne sont pas des tokens d'espacement et ne servent jamais à espacer des éléments dans une page.
- **Points de rupture** : `768px` et `1024px` sont permis dans les conditions `@media` et `@container`, où une variable CSS ne peut pas servir. Aucune autre valeur en pixels n'y est acceptée.
