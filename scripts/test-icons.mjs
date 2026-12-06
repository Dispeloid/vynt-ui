// Vérifie l'assemblage des sprites d'icônes (scripts/build-icons.mjs) sur des SVG d'exemple.
// Usage : node scripts/test-icons.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const script = join(dirname(fileURLToPath(import.meta.url)), "build-icons.mjs");
const tmp = mkdtempSync(join(tmpdir(), "vynt-icons-"));
const run = (...args) => execFileSync(process.execPath, [script, ...args], { encoding: "utf8" });

try {
  // SVG au format produit par le plugin VYNT Sync
  const svg = (size) =>
    `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">\n` +
    `<path d="M5 12H19" stroke="currentColor" stroke-width="1.5"/>\n</svg>\n`;
  mkdirSync(join(tmp, "24"));
  mkdirSync(join(tmp, "16"));
  writeFileSync(join(tmp, "24", "icon_navigation_suivant.svg"), svg(24));
  writeFileSync(join(tmp, "24", "icon_actions_copier.svg"), svg(24));
  writeFileSync(join(tmp, "16", "icon_navigation_suivant.svg"), svg(16));

  const out = join(tmp, "dist");
  assert.match(run(tmp, out), /sprite-16\.svg : 1 icône\(s\)\nsprite-24\.svg : 2 icône\(s\)/);
  assert.ok(!existsSync(join(out, "sprite-20.svg")), "pas de sprite pour une taille sans icône");

  const sprite = readFileSync(join(out, "sprite-24.svg"), "utf8");
  assert.equal(sprite,
    '<svg xmlns="http://www.w3.org/2000/svg">\n' +
    '  <symbol id="icon_actions_copier" viewBox="0 0 24 24" fill="none"><path d="M5 12H19" stroke="currentColor" stroke-width="1.5"/></symbol>\n' +
    '  <symbol id="icon_navigation_suivant" viewBox="0 0 24 24" fill="none"><path d="M5 12H19" stroke="currentColor" stroke-width="1.5"/></symbol>\n' +
    "</svg>\n");

  // Dossier sans icônes : rien à faire, sans erreur
  const empty = join(tmp, "vide");
  mkdirSync(empty);
  assert.match(run(empty), /Aucune icône/);
  console.log("OK : sprites d'icônes");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
