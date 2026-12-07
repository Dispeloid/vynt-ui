# Champ de saisie

Figma : composant `Champ` (états Vide, Focus, Rempli, Erreur, Désactivé).

## HTML

```html
<div class="vynt-field">
  <label class="vynt-field__label" for="email">Adresse e-mail</label>
  <input class="vynt-field__input" id="email" name="email" type="email" autocomplete="email"
         placeholder="vous@exemple.fr" aria-describedby="email-aide">
  <p class="vynt-field__help" id="email-aide">Pour vous répondre au sujet de votre projet.</p>
</div>
```

Erreur : `aria-invalid="true"` sur le champ, et le texte d'aide est remplacé par le message d'erreur (même élément, toujours relié par `aria-describedby`).

```html
<input class="vynt-field__input" id="email" type="email" aria-invalid="true" aria-describedby="email-aide">
<p class="vynt-field__help" id="email-aide">Saisissez une adresse e-mail valide.</p>
```

Désactivé : `disabled`. Zone de texte sur plusieurs lignes : `<textarea class="vynt-field__input">`, mêmes états.

## États

| État | Déclencheur | Fond | Contour | Texte |
|---|---|---|---|---|
| Vide | | `--bg-secondary` | `--stroke-border` en `--border-default` | placeholder `--text-secondary` |
| Focus | `:focus-visible` | `--bg-secondary` | `--stroke-focus` en `--border-focus`, intérieur | `--text-primary` |
| Rempli | | `--bg-secondary` | `--stroke-border` en `--border-default` | `--text-primary` |
| Erreur | `aria-invalid="true"` | `--bg-secondary` | `--stroke-border` en `--border-error` | message `--text-error` |
| Désactivé | `disabled` | `--bg-tertiary` | `--stroke-border` en `--border-default` | `--text-disabled` |

Hauteur minimale `--field-height`, marges `--spacing-100` × `--spacing-200`, rayon `--border-radius-100`. Le champ prend toute la largeur de son conteneur.

## Accessibilité

- Libellé visible et toujours présent (`<label for>`). Le placeholder donne un exemple, il ne remplace jamais le libellé.
- Aide et erreur reliées au champ par `aria-describedby` : elles sont lues avec le champ.
- Le message d'erreur dit comment corriger (« Saisissez une adresse e-mail valide »), pas seulement « Erreur ».
- Valider à l'envoi ou à la sortie du champ, pas à chaque frappe. Après l'envoi, placer le focus sur le premier champ en erreur.
- `type` et `autocomplete` adaptés (`email`, `tel`, `name`) : clavier mobile et remplissage automatique.

## Démonstration

`demo.html`, à ouvrir après `npm run build`.
