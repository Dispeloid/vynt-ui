// Vérifie les composants (à lancer après npm run build) :
// chaque variable var(--…) utilisée existe dans tokens.css, et components.css contient chaque composant.
// Usage : node scripts/test-components.mjs
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tokens = readFileSync(join(root, "tokens", "dist", "tokens.css"), "utf8");
const defined = new Set([...tokens.matchAll(/--([\w-]+):/g)].map((m) => m[1]));
const bundle = readFileSync(join(root, "components", "dist", "components.css"), "utf8");

const dir = join(root, "components");
const names = readdirSync(dir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "dist")
  .map((d) => d.name);
assert.ok(names.length > 0, "aucun composant");

let checked = 0;
for (const name of names) {
  for (const file of readdirSync(join(dir, name)).filter((f) => /\.(css|html)$/.test(f))) {
    const text = readFileSync(join(dir, name, file), "utf8");
    // Variables locales au composant : --_nom déclarées dans le fichier, ou nom enregistré par @property
    const local = new Set([...text.matchAll(/(--_[\w-]+)\s*:|@property\s+(--[\w-]+)/g)].map((m) => (m[1] ?? m[2]).slice(2)));
    // var(--nom, secours) : paramètre réglé par la page (ex. --span de la grille), pas un token
    for (const m of text.matchAll(/var\(--([\w-]+)\s*(,?)/g)) {
      const v = m[1];
      if (m[2] && !defined.has(v) && !local.has(v)) continue;
      assert.ok(defined.has(v) || local.has(v), `${name}/${file} : --${v} n'existe pas dans tokens.css`);
      checked++;
    }
  }
  assert.ok(existsSync(join(dir, name, "README.md")), `${name} : README.md manquant`);
  assert.ok(bundle.includes(`/* ---- ${name} ---- */`), `${name} absent de components.css`);
}
console.log(`OK : composants (${names.join(", ")}), ${checked} variable(s) vérifiée(s)`);
