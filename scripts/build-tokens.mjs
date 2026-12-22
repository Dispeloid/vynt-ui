#!/usr/bin/env node
// Transforme les tokens de tokens/source/ (synchronisés avec Figma par le plugin VYNT Sync) en variables CSS.
// Sans dépendances. Usage : node scripts/build-tokens.mjs [dossier source] [fichier de sortie]
// (par défaut tokens/source et tokens/dist/tokens.css ; les arguments servent aux tests)
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, dirname, basename, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = process.argv[2] ? resolve(process.argv[2]) : join(root, "tokens", "source");
const outFile = process.argv[3] ? resolve(process.argv[3]) : join(root, "tokens", "dist", "tokens.css");

function walkJson(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return walkJson(p);
    return name.endsWith(".json") && !name.startsWith("$") ? [p] : [];
  });
}

// Aplatit un fichier Tokens Studio en { "Groupe.sous.nom": valeur }
function flatten(node, prefix = "", out = {}) {
  for (const [key, val] of Object.entries(node)) {
    if (key.startsWith("$")) continue;
    if (val && typeof val === "object" && ("$value" in val || "value" in val)) {
      out[prefix + key] = val.$value ?? val.value;
    } else if (val && typeof val === "object") {
      flatten(val, prefix + key + ".", out);
    }
  }
  return out;
}

// Unité d'un nombre, d'après le nom du token. Par défaut : px (espacements, rayons, tailles, traits).
const UNITLESS = /^(line_height|font_weight|grid_columns)_/; // ratios, graisses et nombres de colonnes : sans unité
const PERCENT = /^opacity_/; // opacité : en %, comme dans Figma. Valable dans opacity et dans color-mix()
const EM = /^letter_spacing_/; // espacement des lettres : en em (-1 % dans Figma = -0.01em)

// Police de secours ajoutée après chaque famille, le temps que la police se charge
const FONT_FALLBACK = { font_family_heading: "serif", font_family_code: "monospace" };
// Polices dont la version variable auto-hébergée (Fontsource) porte un autre nom : placé en premier
const FONT_VARIABLE = { Fraunces: "Fraunces Variable" };

// Valeur brute : hex, nombre, texte ou alias "{Groupe.nom}"
function normalize(v, key) {
  if (v && typeof v === "object" && "hex" in v) return v.hex.toUpperCase();
  if (typeof v === "number") {
    if (UNITLESS.test(key)) return String(v);
    if (PERCENT.test(key)) return `${v}%`;
    if (EM.test(key)) return `${v}em`;
    return `${v}px`;
  }
  if (typeof v === "string" && v.startsWith("#")) return v.toUpperCase();
  if (key.startsWith("font_family_")) {
    const names = FONT_VARIABLE[v] ? [FONT_VARIABLE[v], v] : [v];
    return `${names.map((n) => `"${n}"`).join(", ")}, ${FONT_FALLBACK[key] || "sans-serif"}`;
  }
  return String(v);
}

// Nom CSS : dernier segment, en minuscules, underscores remplacés par des tirets
function cssName(path) {
  return path.split(".").pop().replace(/_/g, "-").toLowerCase();
}

// Une collection Figma = un dossier, un mode = un fichier. Une collection à plusieurs modes est un jeu de thèmes :
// « Dark Mode.json » donne le thème dark, « Light Mode.json » le thème light.
const DEFAULT_THEME = "dark"; // thème de :root, quand une collection a plusieurs modes
const themeOf = (mode) => mode.replace(/\s*mode$/i, "").trim().toLowerCase().replace(/\s+/g, "-");

const collections = new Map(); // dossier -> [{ mode, tokens }]
for (const file of walkJson(srcDir)) {
  const dir = dirname(file);
  if (!collections.has(dir)) collections.set(dir, []);
  collections.get(dir).push({ mode: basename(file, ".json"), tokens: flatten(JSON.parse(readFileSync(file, "utf8"))) });
}

const base = {}; // variables de :root
const themes = {}; // thème -> variables propres au thème
for (const [dir, modes] of collections) {
  if (modes.length === 1) {
    Object.assign(base, modes[0].tokens);
    continue;
  }
  const label = relative(srcDir, dir);
  const byTheme = Object.fromEntries(modes.map((m) => [themeOf(m.mode), m.tokens]));
  if (!byTheme[DEFAULT_THEME]) {
    throw new Error(`${label} : plusieurs modes (${modes.map((m) => m.mode).join(", ")}) mais aucun thème « ${DEFAULT_THEME} » pour :root`);
  }
  const names = Object.keys(byTheme[DEFAULT_THEME]).sort().join();
  for (const [theme, tokens] of Object.entries(byTheme)) {
    if (Object.keys(tokens).sort().join() !== names) {
      throw new Error(`${label} : le thème « ${theme} » n'a pas les mêmes variables que « ${DEFAULT_THEME} »`);
    }
    themes[theme] = { ...themes[theme], ...tokens };
  }
  Object.assign(base, byTheme[DEFAULT_THEME]);
}

function declarations(tokens) {
  const seen = new Set();
  return Object.entries(tokens).map(([path, raw]) => {
    const name = cssName(path);
    if (seen.has(name)) throw new Error(`Nom CSS en double : --${name} (${path})`);
    seen.add(name);
    if (typeof raw === "string" && raw.startsWith("{")) return `  --${name}: var(--${cssName(raw.slice(1, -1))});`; // alias
    return `  --${name}: ${normalize(raw, path.split(".").pop())};`;
  });
}

const themeNames = Object.keys(themes);
const block = (selector, lines, scheme) =>
  `${selector} {\n${scheme ? `  color-scheme: ${scheme};\n` : ""}${lines.join("\n")}\n}\n`;

const rootLines = declarations(base);
let css = `/* Généré par scripts/build-tokens.mjs. Ne pas modifier à la main. */\n`;
css += block(":root", rootLines, themeNames.length ? DEFAULT_THEME : "");
if (themeNames.length) {
  css += `\n/* Thèmes : data-theme sur <html> ou sur une section. Chaque bloc redonne toutes les variables du thème,\n   pour que les alias soient recalculés là où le thème change. Sans attribut : thème ${DEFAULT_THEME}. */\n`;
  for (const theme of themeNames) css += block(`[data-theme="${theme}"]`, declarations(themes[theme]), theme);
}

mkdirSync(dirname(outFile), { recursive: true });
writeFileSync(outFile, css);
const themeInfo = themeNames.length ? `, thèmes : ${themeNames.map((t) => (t === DEFAULT_THEME ? `${t} (défaut)` : t)).join(", ")}` : "";
console.log(`tokens.css généré : ${rootLines.length} variables${themeInfo}`);
