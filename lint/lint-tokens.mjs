#!/usr/bin/env node
// Refuse les valeurs en dur (couleurs hexadécimales, pixels, primitives) et les @property au nom générique
// dans le code qui consomme VYNT UI.
// Usage : node lint/lint-tokens.mjs [dossier ou fichier...]
//   Les chemins sont lus depuis le dossier courant. Sans argument : examples/, icons/ et components/ de vynt-ui.
//   Codes de sortie : 0 conforme, 1 problèmes trouvés, 2 erreur d'usage (chemin introuvable, aucun fichier).
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative, resolve, extname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const base = args.length ? process.cwd() : root;
const targets = args.length ? args : ["examples", "icons", "components"];

const IGNORE = new Set(["node_modules", ".git", "dist", "source", "fixtures", ".astro"]);
const CSS_EXTS = new Set([".css"]);
const JS_EXTS = new Set([".js", ".mjs", ".ts", ".tsx"]);
const MIXED_EXTS = new Set([".astro", ".html"]); // découpés par zone, voir zones()
const EXTS = new Set([...CSS_EXTS, ...JS_EXTS, ...MIXED_EXTS]);

// Exceptions documentées (voir docs/tokens.md)
const ICON_DIR = "icons/"; // construction des icônes : trait 1,5 px et marge 2 px
const ICON_PX = new Set(["1.5px", "2px"]);
const BREAKPOINT_PX = new Set(["768px", "1024px"]); // points de rupture, dans @media et @container seulement

const RULES = {
  hex: { re: /#[0-9a-fA-F]{3,8}\b/g, msg: "couleur en dur : utilise une variable var(--…)" },
  px: { re: /\b\d+(\.\d+)?px\b/g, msg: "taille en dur : utilise une variable d'espacement, de rayon ou de typographie" },
  // Un composant consomme des sémantiques (accent, text-primary...), jamais des primitives (red-600, neutral-50...)
  primitive: {
    re: /var\(--(red|neutral|ambiance|error|warning|info|success)-[\w-]+\)/g,
    msg: "primitive utilisée dans un composant : utilise la sémantique correspondante (ex. --accent)",
  },
  // Un @property vaut pour toute la page : --_nom est réservé aux variables locales des composants
  property: {
    re: /@property\s+--_[\w-]*/g,
    msg: "nom générique enregistré pour toute la page : préfixe-le par le composant (ex. --site-header-chamfer)",
  },
};
// CSS : tous les refus. JS et TS : pas de refus des pixels (valeurs d'animation GSAP, calculs de mise en page).
const RULESETS = { css: ["hex", "px", "primitive", "property"], js: ["hex", "primitive"] };

function fail(message) {
  console.error(message);
  process.exit(2);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (IGNORE.has(name)) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (EXTS.has(extname(name))) out.push(p);
  }
  return out;
}

// Zones d'un fichier .astro ou .html : [début, fin, type de règles].
// En-tête --- et <script> : règles JS. <style>, style="…", style={…} et define:vars={…} : règles CSS.
// Le balisage lui-même n'est pas vérifié (href="#ancre", textes, attributs).
function zones(text, ext) {
  const out = [];
  let markupStart = 0;
  if (ext === ".astro") {
    const fm = /^---[^\n]*\n([\s\S]*?)\n---[^\n]*(\n|$)/.exec(text);
    if (fm) {
      out.push([fm.index + fm[0].indexOf(fm[1]), fm.index + fm[0].indexOf(fm[1]) + fm[1].length, "js"]);
      markupStart = fm.index + fm[0].length;
    }
  }
  const blocks = /<(script|style)\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;
  const markup = []; // morceaux de balisage entre les blocs
  let cursor = markupStart;
  for (const m of text.slice(markupStart).matchAll(blocks)) {
    const start = markupStart + m.index;
    const contentStart = start + m[0].indexOf(">") + 1;
    out.push([contentStart, contentStart + m[2].length, m[1].toLowerCase() === "style" ? "css" : "js"]);
    markup.push([cursor, start + m[0].indexOf(">") + 1]); // la balise ouvrante peut porter style="…"
    cursor = start + m[0].length;
  }
  markup.push([cursor, text.length]);

  for (const [from, to] of markup) {
    const chunk = text.slice(from, to);
    for (const m of chunk.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/g)) {
      const value = m[2] !== undefined ? m[2] : m[3];
      const start = from + m.index + m[0].length - value.length - 1;
      out.push([start, start + value.length, "css"]);
    }
    for (const m of chunk.matchAll(/\s(style|define:vars)\s*=\s*\{/g)) {
      const open = from + m.index + m[0].length - 1;
      let depth = 0;
      let i = open;
      for (; i < to; i++) {
        if (text[i] === "{") depth++;
        else if (text[i] === "}" && --depth === 0) break;
      }
      out.push([open + 1, i, "css"]);
    }
  }
  return out;
}

// Texte de même longueur où seules les zones du type demandé sont conservées :
// les numéros de ligne et de colonne restent ceux du fichier.
function keepOnly(text, list, kind) {
  const chars = text.replace(/[^\n]/g, " ").split("");
  for (const [from, to, k] of list) {
    if (k !== kind) continue;
    for (let i = from; i < to; i++) chars[i] = text[i];
  }
  return chars.join("");
}

function views(text, ext) {
  if (CSS_EXTS.has(ext)) return [["css", text]];
  if (JS_EXTS.has(ext)) return [["js", text]];
  const list = zones(text, ext);
  return [["css", keepOnly(text, list, "css")], ["js", keepOnly(text, list, "js")]];
}

function lintFile(file) {
  const inRepo = relative(root, file).replace(/\\/g, "/");
  const isTokenFile = inRepo.startsWith("tokens/");
  const isIcon = inRepo.startsWith(ICON_DIR);
  const shown = relative(base, file).replace(/\\/g, "/");
  const text = readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const found = [];

  for (const [kind, view] of views(text, extname(file))) {
    view.split("\n").forEach((line, i) => {
      if (isTokenFile && /--[\w-]+\s*:/.test(line)) return; // déclaration de token
      const isQuery = /@(media|container)\b/.test(line);
      for (const id of RULESETS[kind]) {
        for (const m of line.matchAll(RULES[id].re)) {
          if (id === "px" && isIcon && ICON_PX.has(m[0])) continue;
          if (id === "px" && isQuery && BREAKPOINT_PX.has(m[0])) continue;
          found.push({ line: i + 1, col: m.index, text: `${shown}:${i + 1} : ${m[0]} : ${RULES[id].msg}` });
        }
      }
    });
  }
  return found.sort((a, b) => a.line - b.line || a.col - b.col).map((f) => f.text);
}

// ---------- Fichiers à vérifier ----------

const files = [];
for (const t of targets) {
  if (/[*?{}[\]]/.test(t)) {
    fail(`Motif non pris en charge : ${t}\nDonne un dossier ou un fichier, par exemple : vynt-lint src`);
  }
  const p = resolve(base, t);
  let stat;
  try {
    stat = statSync(p);
  } catch {
    fail(`Chemin introuvable : ${t} (cherché dans ${base})`);
  }
  files.push(...(stat.isDirectory() ? walk(p) : [p]));
}
if (!files.length) {
  fail(`Aucun fichier à vérifier (${[...EXTS].join(", ")}) dans : ${targets.join(", ")}`);
}

const problems = files.flatMap(lintFile);
if (problems.length) {
  problems.forEach((p) => console.error(p));
  console.error(`\n${problems.length} problème(s) détecté(s).`);
  process.exit(1);
}
console.log(`Lint OK : ${files.length} fichier(s) vérifié(s).`);
