#!/usr/bin/env node
// Assemble les SVG de icons/16, icons/20 et icons/24 (exportés de Figma par le plugin VYNT Sync)
// en un sprite par taille : icons/dist/sprite-<taille>.svg, une <symbol> par icône.
// Usage : node scripts/build-icons.mjs [dossier-source] [dossier-sortie]
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = process.argv[2] ? resolve(process.argv[2]) : join(root, "icons");
const outDir = process.argv[3] ? resolve(process.argv[3]) : join(srcDir, "dist");
const SIZES = [16, 20, 24];

// <svg attributs>contenu</svg> -> <symbol id viewBox attributs de présentation>contenu</symbol>
function toSymbol(svg, id) {
  const m = /<svg\b([^>]*)>([\s\S]*)<\/svg>\s*$/.exec(svg.trim());
  if (!m) throw new Error(`${id} : SVG illisible`);
  const attrs = [...m[1].matchAll(/([\w:-]+)="([^"]*)"/g)]
    .filter(([, name]) => !["width", "height", "xmlns", "xmlns:xlink"].includes(name))
    .map(([, name, value]) => `${name}="${value}"`);
  if (!attrs.some((a) => a.startsWith("viewBox="))) throw new Error(`${id} : viewBox absent`);
  return `  <symbol id="${id}" ${attrs.join(" ")}>${m[2].trim()}</symbol>`;
}

let total = 0;
for (const size of SIZES) {
  const dir = join(srcDir, String(size));
  if (!existsSync(dir)) continue;
  const names = readdirSync(dir).filter((n) => n.endsWith(".svg")).sort();
  if (!names.length) continue;
  const symbols = names.map((n) => toSymbol(readFileSync(join(dir, n), "utf8"), n.slice(0, -4)));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, `sprite-${size}.svg`), `<svg xmlns="http://www.w3.org/2000/svg">\n${symbols.join("\n")}\n</svg>\n`);
  total += names.length;
  console.log(`sprite-${size}.svg : ${names.length} icône(s)`);
}
if (!total) console.log("Aucune icône dans " + srcDir + " : rien à assembler.");
