// Vérifie les thèmes de build-tokens : une collection à plusieurs modes (Dark Mode, Light Mode)
// donne :root (thème dark) et un bloc [data-theme="…"] par thème.
// Travaille sur une copie de tokens/source dans un dossier temporaire. Usage : node scripts/test-themes.mjs
import { cpSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const build = join(root, "scripts", "build-tokens.mjs");
const tmp = mkdtempSync(join(tmpdir(), "vynt-themes-"));

function run(src) {
  const out = join(tmp, "tokens.css");
  const r = spawnSync(process.execPath, [build, src, out], { encoding: "utf8" });
  return { code: r.status, stderr: r.stderr, css: r.status === 0 ? readFileSync(out, "utf8") : "" };
}

function block(css, selector) {
  const start = css.indexOf(selector + " {");
  assert.ok(start >= 0, `bloc ${selector} absent`);
  const body = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries([...body.matchAll(/(--[\w-]+|color-scheme):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
}

// Copie de tokens/source : la collection Sémantique passe en deux modes, Dark Mode et Light Mode
function fixture(name, edit) {
  const src = join(tmp, name);
  cpSync(join(root, "tokens", "source"), src, { recursive: true });
  const dir = join(src, "Sémantique");
  const single = ["Mode 1.json", "Dark Mode.json"].map((f) => join(dir, f)).find(existsSync);
  renameSync(single, join(dir, "Dark Mode.json"));
  const light = JSON.parse(readFileSync(join(dir, "Dark Mode.json"), "utf8"));
  light.Background.bg_primary.value = "{Neutral.neutral-50}";
  light.Text.text_primary.value = "{Neutral.neutral-950}";
  edit?.(light, dir);
  writeFileSync(join(dir, "Light Mode.json"), JSON.stringify(light, null, 2));
  return src;
}

try {
  // 1. Deux modes : :root en dark, puis un bloc par thème
  const ok = run(fixture("ok"));
  assert.equal(ok.code, 0, ok.stderr);
  const rootVars = block(ok.css, ":root");
  const dark = block(ok.css, '[data-theme="dark"]');
  const light = block(ok.css, '[data-theme="light"]');
  assert.equal(rootVars["color-scheme"], "dark");
  assert.equal(rootVars["--bg-primary"], "var(--neutral-950)", ":root garde le thème dark");
  assert.equal(rootVars["--red-600"], "#B01E28", ":root garde les primitives");
  assert.equal(light["color-scheme"], "light");
  assert.equal(light["--bg-primary"], "var(--neutral-50)");
  assert.equal(light["--text-primary"], "var(--neutral-950)");
  assert.equal(dark["--bg-primary"], "var(--neutral-950)");
  // Les alias sont redonnés dans chaque thème, pour être recalculés là où le thème change
  assert.equal(light["--button-secondary-bg"], "var(--bg-secondary)");
  assert.equal(light["--red-600"], undefined, "les primitives ne sont pas répétées dans les thèmes");
  assert.deepEqual(Object.keys(light).sort(), Object.keys(dark).sort(), "les deux thèmes ont les mêmes variables");
  console.log("OK : thèmes : :root en dark, blocs [data-theme=\"dark\"] et [data-theme=\"light\"]");

  // 2. Un thème qui n'a pas les mêmes variables fait échouer le build
  const missing = run(fixture("missing", (light) => delete light.Background.bg_tertiary));
  assert.notEqual(missing.code, 0);
  assert.match(missing.stderr, /n'a pas les mêmes variables/);
  console.log("OK : thèmes : une variable absente d'un thème fait échouer le build");

  // 3. Plusieurs modes sans thème dark : échec explicite
  const noDark = fixture("nodark");
  renameSync(join(noDark, "Sémantique", "Dark Mode.json"), join(noDark, "Sémantique", "Night Mode.json"));
  const r = run(noDark);
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /aucun thème « dark »/);
  console.log("OK : thèmes : sans mode Dark, le build échoue avec un message clair");
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
