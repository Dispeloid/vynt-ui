// Installe le paquet dans un projet vide, comme un projet consommateur, et lance les quatre commandes vynt-*.
// Vérifie que tout ce dont elles ont besoin est publié (champ "files" de package.json).
// Usage : node scripts/test-install.mjs
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import assert from "node:assert/strict";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const tmp = mkdtempSync(join(tmpdir(), "vynt-install-"));
const project = join(tmp, "projet");

// Réglages npm de la machine ignorés, y compris ceux que « npm run » transmet (npm_config_*) :
// même résultat en local et en CI. shell : npm est un .cmd sous Windows.
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^npm_/i.test(name)));
env.npm_config_userconfig = join(tmp, "npmrc");
function run(command, cwd, expected = 0) {
  const r = spawnSync(command, { cwd, env, shell: true, encoding: "utf8" });
  assert.equal(r.status, expected, `${command} : code ${r.status}, attendu ${expected}\n${r.stdout}${r.stderr}`);
  return r.stdout;
}

try {
  writeFileSync(join(tmp, "npmrc"), "");
  mkdirSync(join(project, "src"), { recursive: true });
  writeFileSync(join(project, "package.json"), '{ "name": "projet", "private": true }\n');

  const [{ filename }] = JSON.parse(run(`npm pack --json --pack-destination "${tmp}"`, root));
  run(`npm install --offline --no-audit --no-fund "${join(tmp, filename)}"`, project);

  for (const bin of ["vynt-tokens", "vynt-icons", "vynt-components"]) run(`npx --no-install ${bin}`, project);
  const read = (file) => readFileSync(join(project, "node_modules", "vynt-ui", file), "utf8");
  assert.match(read("tokens/dist/tokens.css"), /--accent: /);
  assert.match(read("components/dist/components.css"), /\.vynt-button/);
  for (const size of [16, 20, 24]) assert.match(read(`icons/dist/sprite-${size}.svg`), /<symbol /);

  const css = join(project, "src", "page.css");
  writeFileSync(css, "a { color: var(--accent); }\n");
  run("npx --no-install vynt-lint src", project);
  writeFileSync(css, "a { color: #ff0000; }\n");
  run("npx --no-install vynt-lint src", project, 1);

  console.log(`OK : ${filename} installé dans un projet vide, quatre commandes vynt-* vérifiées`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}
