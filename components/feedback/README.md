# Avis

Figma : composants `Avis` (Défaut, Choisi, Erreur) et `Pouce`.

Une question, deux pouces, un seul choix. À placer en fin de contenu, dans un formulaire.

A besoin de `components/field/field.css` et `components/button/button.css` pour le commentaire et l'envoi (déjà dans `components.css`).

## HTML

```html
<form method="post" action="/avis">
  <fieldset class="vynt-feedback" role="radiogroup" aria-required="true" aria-describedby="avis-erreur">
    <legend class="vynt-feedback__question">Cette page vous a servi ?</legend>
    <div class="vynt-feedback__choices">
      <label class="vynt-feedback__choice">
        <input class="vynt-feedback__input" type="radio" name="avis" value="utile" required>
        <svg aria-hidden="true"><use href="/sprite-24.svg#icon_pouce_haut"/></svg>
        <span class="vynt-feedback__name">Utile</span>
      </label>
      <label class="vynt-feedback__choice">
        <input class="vynt-feedback__input" type="radio" name="avis" value="pas-utile" required>
        <svg aria-hidden="true"><use href="/sprite-24.svg#icon_pouce_bas"/></svg>
        <span class="vynt-feedback__name">Pas utile</span>
      </label>
    </div>
    <p class="vynt-feedback__error" id="avis-erreur" hidden>Erreur : choisissez un pouce.</p>
  </fieldset>

  <!-- commentaire facultatif : components/field/, envoi : components/button/ -->
</form>
```

Plusieurs avis dans une page : un `name` et un `id` d'erreur différents pour chacun.

## Script

Sans script, `required` bloque l'envoi et le navigateur affiche son propre message. Pour afficher celui du composant :

```js
form.noValidate = true;
const group = form.querySelector(".vynt-feedback");
const error = group.querySelector(".vynt-feedback__error");
const radios = [...group.querySelectorAll(".vynt-feedback__input")];

const check = () => {
  const valid = radios.some((radio) => radio.checked);
  group.setAttribute("aria-invalid", String(!valid));
  error.hidden = valid;
  return valid;
};

group.addEventListener("change", check);
form.addEventListener("submit", (event) => {
  if (check()) return;
  event.preventDefault();
  radios[0].focus();
});
```

L'envoi et la réponse (`components/message/`) appartiennent au site.

## États

| État | Déclencheur | Trait | Fond | Icône |
|---|---|---|---|---|
| Défaut | | `--border-default` | `--bg-primary` | `--text-primary` |
| Survol | `:hover` | `--accent-graphic` | `--bg-primary` | `--accent-graphic` |
| Choisi | `:checked` | `--accent-graphic` | `--accent` | `--text-on-accent` |
| Focus | `:focus-visible` | `--stroke-focus` en `--border-focus` | inchangé | inchangée |

Choisi et focus : un filet `--bg-primary` sépare l'anneau du fond rouge.

## Accessibilité

- Boutons radio natifs : Tab entre dans le groupe, les flèches changent le choix.
- Cible de 48 px.
- `role="radiogroup"` : `aria-invalid` et `aria-required` ne sont pas permis sur un `<fieldset>` simple.
- L'erreur est un texte, reliée au groupe par `aria-describedby` et lue quand le focus revient sur le premier pouce.
- À poser sur `--bg-primary` : les contrastes sont vérifiés sur ce fond.
- Contraste élevé de Windows (`forced-colors`) : couleurs du système.

## Démonstration

`demo.html`, à servir depuis la racine du dépôt après `npm run build` : les navigateurs refusent le sprite d'icônes en `file://`.
