// Teste lint/lint-tokens.mjs comme un projet consommateur l'utilise : sortie exacte, numéros de ligne,
// codes de sortie, chemins lus depuis le dossier courant.
// Usage : node scripts/test-lint.mjs
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const lint = join(root, "lint", "lint-tokens.mjs");

function run(args, cwd = root) {
  const r = spawnSync(process.execPath, [lint, ...args], { cwd, encoding: "utf8" });
  const lines = r.stderr.split(/\r?\n/).filter((l) => l && !/problème\(s\) détecté/.test(l));
  return { code: r.status, lines, stdout: r.stdout, stderr: r.stderr };
}

const HEX = "couleur en dur : utilise une variable var(--…)";
const PX = "taille en dur : utilise une variable d'espacement, de rayon ou de typographie";
const PRIM = "primitive utilisée dans un composant : utilise la sémantique correspondante (ex. --accent)";
const PROP = "nom générique enregistré pour toute la page : préfixe-le par le composant (ex. --site-header-chamfer)";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log("OK : " + name);
}

test(".astro : seules les zones de style et de script sont vérifiées, aux bonnes lignes", () => {
  const r = run(["lint/fixtures/astro/invalid.astro"]);
  assert.equal(r.code, 1);
  assert.deepEqual(r.lines, [
    `lint/fixtures/astro/invalid.astro:4 : #B01E28 : ${HEX}`, // en-tête ---
    `lint/fixtures/astro/invalid.astro:7 : 24px : ${PX}`, // style="…"
    `lint/fixtures/astro/invalid.astro:9 : #0d0d0f : ${HEX}`, // style={{…}}
    `lint/fixtures/astro/invalid.astro:13 : var(--red-600) : ${PRIM}`, // <style>
    `lint/fixtures/astro/invalid.astro:15 : 900px : ${PX}`, // @media hors points de rupture
    `lint/fixtures/astro/invalid.astro:19 : #fff : ${HEX}`, // <script>
  ]);
});

test(".js : couleurs et primitives refusées, pixels et nombres GSAP permis", () => {
  const r = run(["lint/fixtures/js/invalid.js"]);
  assert.equal(r.code, 1);
  assert.deepEqual(r.lines, [
    `lint/fixtures/js/invalid.js:3 : #c93542 : ${HEX}`,
    `lint/fixtures/js/invalid.js:4 : var(--neutral-50) : ${PRIM}`,
  ]);
});

test(".css : les trois refus, comme avant", () => {
  const r = run(["lint/fixtures/invalid.css"]);
  assert.equal(r.code, 1);
  assert.deepEqual(r.lines, [
    `lint/fixtures/invalid.css:3 : #B01E28 : ${HEX}`,
    `lint/fixtures/invalid.css:4 : 16px : ${PX}`,
    `lint/fixtures/invalid.css:4 : 24px : ${PX}`,
  ]);
});

test("@property : nom générique --_… refusé, nom préfixé permis", () => {
  const r = run(["lint/fixtures/property/invalid.css"]);
  assert.equal(r.code, 1);
  assert.deepEqual(r.lines, [`lint/fixtures/property/invalid.css:3 : @property --_chamfer : ${PROP}`]);
});

test("les exemples conformes passent (.css, .astro, .js)", () => {
  const r = run(["examples"]);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /Lint OK : 4 fichier\(s\)/);
});

test("les chemins sont lus depuis le dossier courant, comme dans un projet consommateur", () => {
  const r = run(["astro"], join(root, "lint", "fixtures"));
  assert.equal(r.code, 1);
  assert.equal(r.lines[0], `astro/invalid.astro:4 : #B01E28 : ${HEX}`);
});

test("un chemin introuvable fait échouer (code 2), au lieu de passer sans rien vérifier", () => {
  const r = run(["src"], tmpdir());
  assert.equal(r.code, 2);
  assert.match(r.stderr, /Chemin introuvable : src/);
});

test("un dossier sans fichier à vérifier fait échouer (code 2)", () => {
  const empty = mkdtempSync(join(tmpdir(), "vynt-lint-"));
  try {
    const r = run([empty]);
    assert.equal(r.code, 2);
    assert.match(r.stderr, /Aucun fichier à vérifier/);
  } finally {
    rmSync(empty, { recursive: true });
  }
});

test("un motif (glob) est refusé avec une consigne claire (code 2)", () => {
  const r = run(["src/**/*.{css,astro,js,ts}"]);
  assert.equal(r.code, 2);
  assert.match(r.stderr, /Motif non pris en charge/);
});

console.log(`\n${passed} test(s) du lint réussi(s).`);
