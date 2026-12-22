// Vérifie les unités de tokens/dist/tokens.css (à lancer après npm run build).
// Usage : node scripts/test-build.mjs
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(root, "tokens", "dist", "tokens.css"), "utf8");
const vars = Object.fromEntries([...css.matchAll(/--([\w-]+): ([^;]+);/g)].map((m) => [m[1], m[2]]));

const expected = {
  "spacing-200": "16px", // nombres : px par défaut
  "font-size-body": "16px",
  "stroke-default": "1.5px",
  "line-height-body": "1.55", // ratios : sans unité
  "line-height-h1": "1.08",
  "font-weight-semibold": "600",
  "opacity-80": "80%", // opacité : en %
  "letter-spacing-h1": "-0.01em", // espacement des lettres : em
  "duration-fast": "200ms", // durées et courbes : telles quelles
  "duration-slow": "450ms",
  "ease-out": "cubic-bezier(0.22, 1, 0.36, 1)",
  "font-family-heading": '"Fraunces Variable", "Fraunces", serif', // polices : guillemets et secours
  "font-family-body": '"IBM Plex Sans", sans-serif',
  "font-family-code": '"IBM Plex Mono", monospace',
  "accent": "var(--red-600)", // alias
  "red-600": "#B01E28",
};
for (const [name, value] of Object.entries(expected)) assert.equal(vars[name], value, "--" + name);

for (const [name, value] of Object.entries(vars)) {
  if (/^(line-height|font-weight|grid-columns)-/.test(name)) assert.doesNotMatch(value, /px|em/, "--" + name + " doit être sans unité");
}
console.log(`OK : unités de tokens.css (${Object.keys(vars).length} variables)`);
