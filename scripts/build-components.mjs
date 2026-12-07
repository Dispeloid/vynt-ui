#!/usr/bin/env node
// Assemble le CSS des composants (components/<nom>/<nom>.css) en un fichier : components/dist/components.css.
// Usage : node scripts/build-components.mjs
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = join(root, "components");
const outDir = join(srcDir, "dist");

const names = readdirSync(srcDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "dist" && existsSync(join(srcDir, d.name, d.name + ".css")))
  .map((d) => d.name)
  .sort();

const parts = names.map((n) => `/* ---- ${n} ---- */\n` + readFileSync(join(srcDir, n, n + ".css"), "utf8").trim());
mkdirSync(outDir, { recursive: true });
writeFileSync(
  join(outDir, "components.css"),
  `/* Généré par scripts/build-components.mjs. Ne pas modifier à la main. A besoin de tokens.css. */\n\n${parts.join("\n\n")}\n`,
);
console.log(`components.css généré : ${names.length} composant(s) (${names.join(", ")})`);
