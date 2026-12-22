// Teste le plugin VYNT Sync sans Figma : code.js tourne contre une fausse API de variables.
// 1. Les tokens du dépôt sont importés dans un Figma vide.
// 2. L'export de ce Figma doit redonner les fichiers du dépôt à l'octet près.
// Usage : node figma-plugin/test.mjs
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import assert from "node:assert/strict";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// ---------- Fichiers du dépôt ----------

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : name.endsWith(".json") ? [p] : [];
  });
}

const repoFiles = {};
for (const p of walk(join(root, "tokens", "source"))) {
  const path = relative(root, p).split("\\").join("/");
  repoFiles[path] = readFileSync(p, "utf8").replace(/\r\n/g, "\n"); // git stocke les fichiers en LF
}

// ---------- Fausse API Figma ----------

function createFakeFigma() {
  let next = 1;
  const collections = [];
  const variables = new Map();

  function makeCollection(name) {
    const col = {
      id: "col" + next++,
      name,
      modes: [{ modeId: "m" + next++, name: "Mode 1" }],
      variableIds: [],
      renameMode(id, newName) { col.modes.find((m) => m.modeId === id).name = newName; },
      addMode(newName) { const id = "m" + next++; col.modes.push({ modeId: id, name: newName }); return id; },
    };
    collections.push(col);
    return col;
  }

  const api = {
    getLocalVariableCollectionsAsync: async () => collections.slice(),
    getLocalVariablesAsync: async () => [...variables.values()],
    getVariableByIdAsync: async (id) => variables.get(id) || null,
    createVariableCollection: makeCollection,
    createVariable(name, col, resolvedType) {
      if (typeof col !== "object") throw new Error("createVariable attend une collection");
      let scopes = ["ALL_SCOPES"];
      const v = {
        id: "v" + next++, name, resolvedType, description: "",
        get scopes() { return scopes; },
        set scopes(list) {
          if (/^(TIMING|EASING)$/.test(resolvedType)) throw new Error("Cannot set scopes on this variable type");
          scopes = list;
        },
        variableCollectionId: col.id, valuesByMode: {},
        setValueForMode(modeId, value) { v.valuesByMode[modeId] = value; },
      };
      variables.set(v.id, v);
      col.variableIds.push(v.id);
      return v;
    },
    createVariableAlias: (v) => ({ type: "VARIABLE_ALIAS", id: v.id }),
  };

  const ui = { posted: [], onmessage: null, postMessage(m) { ui.posted.push(m); } };
  const storage = new Map();
  const components = []; // nœuds renvoyés par findAllWithCriteria (icônes)
  let pagesLoaded = false;
  return {
    variables: api,
    ui,
    root: {
      name: "VYNT (test)",
      findAllWithCriteria({ types }) {
        if (!pagesLoaded) throw new Error("loadAllPagesAsync doit être appelé avant (documentAccess: dynamic-page)");
        return components.filter((n) => types.includes(n.type));
      },
    },
    loadAllPagesAsync: async () => { pagesLoaded = true; },
    _components: components,
    showUI() {},
    notify() {},
    openExternal() {},
    clientStorage: {
      getAsync: async (k) => storage.get(k),
      setAsync: async (k, v) => { storage.set(k, v); },
    },
    _variables: variables,
  };
}

function loadPlugin() {
  const figma = createFakeFigma();
  const context = vm.createContext({ figma, __html__: "", console });
  vm.runInContext(readFileSync(join(here, "code.js"), "utf8"), context, { filename: "code.js" });
  return { figma, context };
}

function loadUiLib() {
  const html = readFileSync(join(here, "ui.html"), "utf8");
  const src = html.match(/<script id="lib">([\s\S]*?)<\/script>/)[1];
  const context = vm.createContext({ atob, TextDecoder, Uint8Array });
  vm.runInContext(src, context, { filename: "ui.html#lib" });
  return context;
}

// ---------- Tests ----------

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
  console.log("OK : " + name);
}

const { figma, context: raw } = loadPlugin();
const rawLib = loadUiLib();

// Les objets créés dans vm ont un autre prototype : on les ramène en JSON avant de comparer.
const plain = (x) => JSON.parse(JSON.stringify(x));
const context = {
  importFiles: async (files, apply) => plain(await raw.importFiles(files, apply)),
  exportFiles: async () => plain(await raw.exportFiles()),
  exportIcons: async () => plain(await raw.exportIcons()),
  normalizeSvg: (svg, name, size) => plain(raw.normalizeSvg(svg, name, size)),
  toHex: raw.toHex,
  fromHex: raw.fromHex,
};
const lib = {
  diffFiles: (a, b) => plain(rawLib.diffFiles(a, b)),
  diffIconFiles: (a, b) => plain(rawLib.diffIconFiles(a, b)),
  prBody: rawLib.prBody,
  iconPrBody: rawLib.iconPrBody,
  branchName: rawLib.branchName,
};

// SVG tel que Figma l'exporte : découpe au cadre, fond blanc, couleurs en hexadécimal
function figmaSvg(size, body, clip = true) {
  const inner = clip
    ? `<g clip-path="url(#clip0_12_34)">\n${body}\n</g>\n<defs>\n<clipPath id="clip0_12_34">\n<rect width="${size}" height="${size}" fill="white"/>\n</clipPath>\n</defs>`
    : body;
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" fill="none" xmlns="http://www.w3.org/2000/svg">\n${inner}\n</svg>`;
}
const PATH = '<path d="M5 12H19M13 6L19 12L13 18" stroke="#F2F2F2" stroke-width="1.5"/>';

await test("import des tokens du dépôt dans un Figma vide", async () => {
  const plan = await context.importFiles(repoFiles, false);
  assert.deepEqual(plan.errors, []);
  assert.ok(plan.created.length > 100, "toutes les variables doivent être prévues à la création");
  assert.equal(figma._variables.size, 0, "l'aperçu ne doit rien modifier");

  const report = await context.importFiles(repoFiles, true);
  assert.deepEqual(report.errors, []);
  assert.equal(report.created.length, plan.created.length);
  assert.deepEqual(report.collectionsCreated, ["Primitives", "Sémantique", "Spacing & Border", "Typographie & Trait", "Mouvement"]);
});

await test("l'export redonne exactement les fichiers du dépôt", async () => {
  const { files, problems } = await context.exportFiles();
  assert.deepEqual(problems, []);
  assert.deepEqual(Object.keys(files).sort(), Object.keys(repoFiles).sort());
  for (const path of Object.keys(repoFiles)) assert.equal(files[path], repoFiles[path], path);
  assert.deepEqual(lib.diffFiles(repoFiles, files), []);
});

await test("un second import ne change rien", async () => {
  const report = await context.importFiles(repoFiles, false);
  assert.deepEqual(report.errors, []);
  assert.equal(report.created.length + report.updated.length, 0);
  assert.deepEqual(report.extra, []);
  assert.ok(report.unchanged > 100);
});

await test("un changement dans Figma apparaît dans le diff de la pull request", async () => {
  const vars = [...figma._variables.values()];
  const shadow = vars.find((v) => v.name === "Effect/shadow_print_color");
  const neutral800 = vars.find((v) => v.name === "Neutral/neutral-800");
  const modeId = Object.keys(shadow.valuesByMode)[0];
  shadow.setValueForMode(modeId, { type: "VARIABLE_ALIAS", id: neutral800.id });
  // Apostrophe droite tapée au clavier à la place de l'apostrophe typographique du dépôt
  const warning = vars.find((v) => v.name === "Status/status_warning_bg");
  const original = warning.description;
  const at = original.indexOf("’");
  assert.ok(at > 0, "la description du dépôt contient une apostrophe typographique");
  warning.description = original.replace("’", "'");

  const { files } = await context.exportFiles();
  const diff = lib.diffFiles(repoFiles, files);
  // La description est commune aux deux modes ; la valeur n'a changé que dans le premier (Dark Mode)
  const descriptionChange =
    "Status.status_warning_bg : description modifiée\n" +
    "dépôt : « " + original + " »\n" +
    "Figma : « " + warning.description + " »\n" +
    "premier écart au caractère " + (at + 1) + " : « ’ » (U+2019) → « ' » (U+0027)";
  assert.deepEqual(diff.map((d) => d.path), [
    "tokens/source/Sémantique/Dark Mode.json",
    "tokens/source/Sémantique/Light Mode.json",
  ]);
  assert.deepEqual(diff[0].changes, [
    descriptionChange,
    "Effect.shadow_print_color : {Background.bg_tertiary} → {Neutral.neutral-800}",
  ]);
  assert.deepEqual(diff[1].changes, [descriptionChange]);
  const body = lib.prBody(diff, "VYNT");
  assert.match(body, /- Effect\.shadow_print_color : \{Background\.bg_tertiary\} → \{Neutral\.neutral-800\}/);
  assert.match(body, /- Status\.status_warning_bg : description modifiée\n  - dépôt : « /);

  warning.description = original;
});

await test("l'import depuis le dépôt remet la valeur de Figma", async () => {
  const plan = await context.importFiles(repoFiles, false);
  assert.equal(plan.updated.length, 1);
  assert.equal(plan.updated[0].name, "Sémantique/Dark Mode : Effect/shadow_print_color");
  assert.deepEqual(plan.updated[0].changes, ["valeur : {Neutral.neutral-800} → {Background.bg_tertiary}"]);

  await context.importFiles(repoFiles, true);
  const { files } = await context.exportFiles();
  assert.deepEqual(lib.diffFiles(repoFiles, files), []);
});

await test("une variable absente du dépôt est signalée, jamais supprimée", async () => {
  const col = (await figma.variables.getLocalVariableCollectionsAsync()).find((c) => c.name === "Primitives");
  figma.variables.createVariable("Red/red-1000", col, "COLOR");
  const plan = await context.importFiles(repoFiles, true);
  assert.deepEqual(plan.extra, ["Primitives : Red/red-1000"]);
  assert.ok([...figma._variables.values()].some((v) => v.name === "Red/red-1000"));
});

await test("les erreurs du dépôt sont signalées sans bloquer le reste", async () => {
  const broken = { ...repoFiles };
  const sem = JSON.parse(broken["tokens/source/Sémantique/Dark Mode.json"]);
  sem.Tag.tag_text.value = "{Text.inexistant}";
  broken["tokens/source/Sémantique/Dark Mode.json"] = JSON.stringify(sem, null, 2);
  const plan = await context.importFiles(broken, false);
  assert.equal(plan.errors.length, 1);
  assert.match(plan.errors[0], /tag_text.*alias vers une variable inconnue/);
});

await test("couleurs : conversion hexadécimale aller-retour", () => {
  for (const hex of ["#000000", "#ffffff", "#c93542", "#0d0d0f", "#c9354280"]) {
    assert.equal(context.toHex(context.fromHex(hex)), hex);
  }
  assert.equal(context.toHex(context.fromHex("#FFF")), "#ffffff");
});

await test("mouvement : secondes et courbes de Figma converties dans les deux sens", async () => {
  const find = (name) => [...figma._variables.values()].find((v) => v.name === name);
  const slow = find("Mouvement/duration_slow");
  const ease = find("Mouvement/ease_out");
  const slowMode = Object.keys(slow.valuesByMode)[0];
  assert.equal(slow.resolvedType, "TIMING");
  assert.equal(slow.valuesByMode[slowMode], 0.45);
  assert.deepEqual(plain(ease.valuesByMode[slowMode]), { type: "CUSTOM_CUBIC_BEZIER", easingFunctionCubicBezier: { x1: 0.22, y1: 1, x2: 0.36, y2: 1 } });

  // Figma garde des nombres sur 32 bits : l'arrondi doit redonner la valeur du dépôt
  slow.setValueForMode(slowMode, Math.fround(0.45));
  ease.setValueForMode(slowMode, { type: "CUSTOM_CUBIC_BEZIER", easingFunctionCubicBezier: { x1: Math.fround(0.22), y1: 1, x2: Math.fround(0.36), y2: 1 } });
  assert.deepEqual(lib.diffFiles(repoFiles, (await context.exportFiles()).files).filter((d) => /Mouvement/.test(d.path)), []);

  // Un préréglage de Figma n'a pas d'équivalent dans les fichiers : signalé, puis remis par l'import
  ease.setValueForMode(slowMode, { type: "EASE_OUT" });
  const { problems } = await context.exportFiles();
  assert.ok(problems.includes("Mouvement/Mode 1 : Mouvement/ease_out n'est pas une courbe de Bézier personnalisée (ignorée)"));
  const plan = await context.importFiles(repoFiles, true);
  assert.deepEqual(plan.updated.map((u) => u.changes), [["valeur : EASE_OUT → cubic-bezier(0.22, 1, 0.36, 1)"]]);

  for (const bad of ["200", "vite", ""]) assert.throws(() => raw.fromDuration(bad), /durée invalide/);
  for (const bad of ["ease-out", "cubic-bezier(0.22, 1, 0.36)", "cubic-bezier(a, 1, 0.36, 1)", "cubic-bezier(, 1, 0.36, 1)"]) assert.throws(() => raw.fromBezier(bad), /courbe invalide/);
  assert.equal(raw.fromDuration("0.2s"), 0.2);
});

await test("icônes : le SVG de Figma est nettoyé (currentColor, découpe et fond retirés)", () => {
  const { svg, problems } = context.normalizeSvg(figmaSvg(24, '<rect width="24" height="24" fill="white"/>\n' + PATH), "icon_navigation_suivant", 24);
  assert.deepEqual(problems, []);
  assert.equal(svg,
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">\n' +
    '<path d="M5 12H19M13 6L19 12L13 18" stroke="currentColor" stroke-width="1.5"/>\n</svg>\n');
});

await test("icônes : les écarts aux règles sont signalés", () => {
  const body = '<path d="M5 12H19" stroke="#F2F2F2" stroke-width="3" stroke-linecap="round"/>\n' +
    '<linearGradient id="g"/><circle cx="12" cy="12" r="1" fill="url(#g)"/>';
  const { svg, problems } = context.normalizeSvg(figmaSvg(16, body, false), "icon_actions_test", 16);
  assert.deepEqual(problems, [
    "icon_actions_test (16) : dégradé interdit sur une icône",
    "icon_actions_test (16) : trait de 3 px au lieu de 1.5 (trait intérieur ou extérieur ? le passer en centré)",
    "icon_actions_test (16) : extrémités ou jonctions arrondies",
  ]);
  assert.match(svg, /id="icon_actions_test-g"/, "identifiants préfixés par le nom de l'icône");
  assert.doesNotMatch(svg, /#F2F2F2/);
});

await test("icônes : le blanc d'un masque reste blanc (trait intérieur)", () => {
  // Export réel de Figma pour icon_Enregistrer : trait intérieur rendu par un masque
  const body = '<path d="M8 3H16L21 8V16L16 21H8L3 16V8L8 3Z" stroke="#F2F2F2" stroke-width="1.5"/>\n' +
    '<mask id="path-2-inside-1_199_12896" fill="white">\n<path d="M14 8H10L8 10V14L10 16H14L16 14V10L14 8Z"/>\n</mask>\n' +
    '<path d="M10 8H14L16 10V14L14 16H10L8 14V10L10 8Z" stroke="#F2F2F2" stroke-width="3" mask="url(#path-2-inside-1_199_12896)"/>';
  const { svg, problems } = context.normalizeSvg(figmaSvg(24, body, false), "icon_enregistrer", 24);
  assert.match(svg, /<mask id="icon_enregistrer-path-2-inside-1_199_12896" fill="white">/);
  assert.match(svg, /stroke="currentColor" stroke-width="3" mask="url\(#icon_enregistrer-path-2-inside-1_199_12896\)"/);
  assert.equal(problems.length, 1, "le trait de 3 px reste signalé");
});

await test("icônes : nom Figma converti en nom de fichier", () => {
  const cases = {
    "icon_Pièce jointe": "icon_piece_jointe",
    "icon_Défilement_hero": "icon_defilement_hero",
    "icon_Plein écran": "icon_plein_ecran",
    "icon_Étoile": "icon_etoile",
    "icon_Branche_Git": "icon_branche_git",
    "icon_WiFi": "icon_wifi",
    "icon_accueil": "icon_accueil",
    "icon_Icon / Défilement hero": "icon_icon_defilement_hero",
  };
  for (const [figmaName, file] of Object.entries(cases)) assert.equal(raw.iconFileName(figmaName), file, figmaName);
});

await test("icônes : deux noms qui donnent le même fichier sont signalés", async () => {
  const set = (name) => {
    const s = { type: "COMPONENT_SET", name, children: [] };
    s.children = [16, 20, 24].map((size) => ({ type: "COMPONENT", width: size, parent: s, variantProperties: { Taille: String(size) }, exportAsync: async () => figmaSvg(size, PATH) }));
    return s;
  };
  figma._components.push(set("icon_Télécharger"), set("icon_telecharger"));
  const { files, problems, count } = await context.exportIcons();
  assert.equal(count, 1);
  assert.ok(files["icons/24/icon_telecharger.svg"]);
  assert.deepEqual(problems, ["icon_telecharger : nom de fichier icon_telecharger.svg déjà pris par icon_Télécharger, ignorée"]);
  figma._components.length = 0;
});

await test("icônes : sans icon_*, les noms proches sont listés", async () => {
  figma._components.push({ type: "COMPONENT_SET", name: "Icône/Navigation/Suivant", children: [] }, { type: "COMPONENT", name: "Bouton", parent: { type: "FRAME" } });
  const { count, problems } = await context.exportIcons();
  assert.equal(count, 0);
  assert.deepEqual(problems, [
    "2 composant(s) dans le fichier, dont 1 ensemble(s) de variantes. Aucun ne commence par « icon_ ».",
    "Noms qui contiennent « icon » ou « icône » (1) : Icône/Navigation/Suivant",
  ]);
  figma._components.length = 0;
});

await test("icônes : export des composants icon_* par taille", async () => {
  const variant = (size, svg) => ({
    type: "COMPONENT", width: size, variantProperties: { Taille: String(size) },
    exportAsync: async (opts) => { assert.equal(opts.format, "SVG_STRING"); return svg; },
  });
  const set = { type: "COMPONENT_SET", name: "icon_navigation_suivant", children: [16, 20, 24].map((s) => variant(s, figmaSvg(s, PATH))) };
  set.children.forEach((c) => { c.parent = set; });
  const incomplete = { type: "COMPONENT_SET", name: "icon_actions_copier", children: [variant(24, figmaSvg(24, PATH)), variant(32, figmaSvg(32, PATH))] };
  incomplete.children.forEach((c) => { c.parent = incomplete; });
  figma._components.push(set, ...set.children, incomplete, ...incomplete.children,
    { type: "COMPONENT", name: "Icône Menu", width: 24, parent: { type: "FRAME" } },
    { type: "COMPONENT", name: "Bouton_primaire", width: 160, parent: { type: "FRAME" } });

  const { files, problems, count } = await context.exportIcons();
  assert.equal(count, 2);
  assert.deepEqual(Object.keys(files).sort(), [
    "icons/16/icon_navigation_suivant.svg", "icons/20/icon_navigation_suivant.svg", "icons/24/icon_actions_copier.svg", "icons/24/icon_navigation_suivant.svg",
  ]);
  assert.match(files["icons/16/icon_navigation_suivant.svg"], /viewBox="0 0 16 16"/);
  assert.deepEqual(problems, [
    "icon_actions_copier : variante de 32 px ignorée (tailles attendues : 16, 20, 24)",
    "icon_actions_copier : variante 16 px absente",
    "icon_actions_copier : variante 20 px absente",
  ]);

  // Comparaison avec le dépôt et texte de la pull request
  const repo = { "icons/24/icon_navigation_suivant.svg": files["icons/24/icon_navigation_suivant.svg"], "icons/24/icon_vieux_nom.svg": "<svg/>" };
  const diff = lib.diffIconFiles(repo, files);
  assert.deepEqual(diff.map((f) => f.status + " " + f.path), [
    "nouveau icons/16/icon_navigation_suivant.svg", "nouveau icons/20/icon_navigation_suivant.svg",
    "nouveau icons/24/icon_actions_copier.svg", "supprimé icons/24/icon_vieux_nom.svg",
  ]);
  const body = lib.iconPrBody(diff, "VYNT", problems);
  assert.match(body, /### Nouvelles \(3\)\n- `icons\/16\/icon_navigation_suivant\.svg`/);
  assert.match(body, /### Supprimées \(absentes de Figma\) \(1\)/);
  assert.match(body, /### À vérifier dans Figma\n- icon_actions_copier : variante de 32 px/);
  assert.match(lib.branchName(new Date(2026, 11, 6, 9, 5, 0), "figma-icons"), /^figma-icons\/20261206-090500$/);
});

await test("les messages de l'interface passent par figma.ui.onmessage", async () => {
  await figma.ui.onmessage({ type: "export" });
  const msg = figma.ui.posted.at(-1);
  assert.equal(msg.type, "exported", msg.message);
  assert.ok(msg.files["tokens/source/$metadata.json"]);
  // Red/red-1000, créée sans valeur au test précédent, est signalée et pas exportée
  assert.deepEqual(plain(msg.problems), ["Primitives/Value : Red/red-1000 n'a pas de valeur dans ce mode (ignorée)"]);
  assert.doesNotMatch(msg.files["tokens/source/Primitives/Value.json"], /red-1000/);
});

await test("les scripts de l'interface se compilent", () => {
  const html = readFileSync(join(here, "ui.html"), "utf8");
  const scripts = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)];
  assert.equal(scripts.length, 2);
  scripts.forEach((m, i) => new vm.Script(m[1], { filename: "ui.html#" + i }));
});

await test("code.js évite la syntaxe que le bac à sable de Figma ne garantit pas", () => {
  const code = readFileSync(join(here, "code.js"), "utf8").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /\?\.|\?\?/);
});

console.log(`\n${passed} test(s) du plugin réussi(s).`);
