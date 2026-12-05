// VYNT Sync : partie du plugin qui a accès aux variables Figma.
// Convertit les variables locales au format de tokens/source/ (format Tokens Studio)
// et applique ces fichiers aux variables. L'accès à GitHub se fait dans ui.html.
// Pas de syntaxe récente (?. ou ??) : le bac à sable de Figma ne la garantit pas.

var TOKENS_DIR = "tokens/source/";
var METADATA_PATH = TOKENS_DIR + "$metadata.json";
var SETTINGS_KEY = "vynt-sync-settings";

var TYPE_OUT = { COLOR: "color", FLOAT: "number", STRING: "text", BOOLEAN: "boolean" };
var TYPE_IN = {
  color: "COLOR",
  number: "FLOAT", dimension: "FLOAT", spacing: "FLOAT", sizing: "FLOAT",
  borderRadius: "FLOAT", borderWidth: "FLOAT", fontSizes: "FLOAT", opacity: "FLOAT",
  boolean: "BOOLEAN",
  text: "STRING", string: "STRING",
};

// ---------- Valeurs ----------

function toHex(c) {
  function h(x) {
    var s = Math.round(x * 255).toString(16);
    return s.length === 1 ? "0" + s : s;
  }
  var hex = "#" + h(c.r) + h(c.g) + h(c.b);
  if (c.a !== undefined && Math.round(c.a * 255) < 255) hex += h(c.a);
  return hex;
}

function fromHex(hex) {
  var s = String(hex).replace("#", "");
  if (s.length === 3 || s.length === 4) s = s.split("").map(function (c) { return c + c; }).join("");
  if (!/^[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(s)) throw new Error("Couleur invalide : " + hex);
  function n(i) { return parseInt(s.slice(i, i + 2), 16) / 255; }
  return { r: n(0), g: n(2), b: n(4), a: s.length === 8 ? n(6) : 1 };
}

function roundNumber(n) {
  return Math.round(n * 10000) / 10000;
}

function isAlias(v) {
  return v !== null && typeof v === "object" && v.type === "VARIABLE_ALIAS";
}

function isAllScopes(scopes) {
  return Array.isArray(scopes) && scopes.length === 1 && scopes[0] === "ALL_SCOPES";
}

function sameList(a, b) {
  return JSON.stringify(a || []) === JSON.stringify(b || []);
}

// Nom de variable Figma ("Statut/Warning/warning-700") <-> alias ("{Statut.Warning.warning-700}")
function aliasFor(name) {
  return "{" + name.split("/").join(".") + "}";
}

function nameFromAlias(ref) {
  return ref.slice(1, -1).split(".").join("/");
}

// Nom d'un set : "<collection>/<mode>". Le mode est après le dernier "/".
function splitSetName(setName) {
  var i = setName.lastIndexOf("/");
  if (i < 1) throw new Error("Nom de set sans mode : " + setName + " (attendu : Collection/Mode)");
  return { collection: setName.slice(0, i), mode: setName.slice(i + 1) };
}

// ---------- Figma -> fichiers ----------

function setPath(root, parts, leaf) {
  var node = root;
  for (var i = 0; i < parts.length - 1; i++) {
    if (!node[parts[i]] || typeof node[parts[i]] !== "object") node[parts[i]] = {};
    node = node[parts[i]];
  }
  node[parts[parts.length - 1]] = leaf;
}

async function exportFiles() {
  var collections = await figma.variables.getLocalVariableCollectionsAsync();
  var files = {};
  var order = [];
  var problems = [];

  for (var c = 0; c < collections.length; c++) {
    var col = collections[c];
    for (var m = 0; m < col.modes.length; m++) {
      var mode = col.modes[m];
      var setName = col.name + "/" + mode.name;
      var root = {};

      for (var i = 0; i < col.variableIds.length; i++) {
        var v = await figma.variables.getVariableByIdAsync(col.variableIds[i]);
        if (!v) continue;
        var raw = v.valuesByMode[mode.modeId];
        var value;
        if (raw === undefined || raw === null) {
          problems.push(setName + " : " + v.name + " n'a pas de valeur dans ce mode (ignorée)");
          continue;
        }
        if (isAlias(raw)) {
          var target = await figma.variables.getVariableByIdAsync(raw.id);
          if (!target) {
            problems.push(setName + " : " + v.name + " pointe vers une variable introuvable (bibliothèque externe ?)");
            continue;
          }
          value = aliasFor(target.name);
        } else if (v.resolvedType === "COLOR") {
          value = toHex(raw);
        } else if (v.resolvedType === "FLOAT") {
          value = roundNumber(raw);
        } else {
          value = raw;
        }

        // Ordre des clés identique à l'export Tokens Studio, pour des diffs lisibles
        var token = {};
        if (!isAllScopes(v.scopes)) token.$extensions = { "com.figma.scopes": v.scopes.slice() };
        token.value = value;
        token.type = TYPE_OUT[v.resolvedType] || "text";
        if (v.description) token.description = v.description;
        setPath(root, v.name.split("/"), token);
      }

      order.push(setName);
      files[TOKENS_DIR + setName + ".json"] = JSON.stringify(root, null, 2);
    }
  }

  files[METADATA_PATH] = JSON.stringify({ tokenSetOrder: order }, null, 2);
  return { files: files, problems: problems };
}

// ---------- Fichiers -> Figma ----------

function flattenSet(node, prefix, out) {
  var keys = Object.keys(node);
  for (var i = 0; i < keys.length; i++) {
    var key = keys[i];
    if (key.charAt(0) === "$") continue;
    var val = node[key];
    if (val && typeof val === "object" && ("value" in val || "$value" in val)) {
      out.push({ name: prefix + key, token: val });
    } else if (val && typeof val === "object") {
      flattenSet(val, prefix + key + "/", out);
    }
  }
  return out;
}

function tokenField(token, field) {
  return token["$" + field] !== undefined ? token["$" + field] : token[field];
}

function readSets(files) {
  var setNames;
  if (files[METADATA_PATH]) {
    setNames = JSON.parse(files[METADATA_PATH]).tokenSetOrder || [];
  } else {
    setNames = Object.keys(files)
      .filter(function (p) { return p.indexOf(TOKENS_DIR) === 0 && /\.json$/.test(p) && p !== METADATA_PATH; })
      .map(function (p) { return p.slice(TOKENS_DIR.length, -5); });
  }
  return setNames.map(function (setName) {
    var path = TOKENS_DIR + setName + ".json";
    if (!(path in files)) throw new Error("Fichier manquant pour le set " + setName + " : " + path);
    var parts = splitSetName(setName);
    return {
      setName: setName,
      collection: parts.collection,
      mode: parts.mode,
      tokens: flattenSet(JSON.parse(files[path]), "", []),
    };
  });
}

function display(value, type, nameById) {
  if (isAlias(value)) return nameById[value.id] ? aliasFor(nameById[value.id]) : "{?}";
  if (value === undefined) return "(vide)";
  if (type === "COLOR") return toHex(value);
  if (type === "FLOAT") return String(roundNumber(value));
  return JSON.stringify(value);
}

// Compare les fichiers aux variables locales et, si apply est vrai, met Figma à jour.
// Ne supprime jamais rien : les variables absentes des fichiers sont seulement signalées.
async function importFiles(files, apply) {
  var sets = readSets(files);
  var report = {
    applied: !!apply,
    collectionsCreated: [], modesCreated: [],
    created: [], updated: [], unchanged: 0, extra: [], errors: [],
  };

  var collections = await figma.variables.getLocalVariableCollectionsAsync();
  var existing = await figma.variables.getLocalVariablesAsync();
  var colByName = {};
  collections.forEach(function (c) { colByName[c.name] = c; });

  var nameById = {};
  var varByKey = {}; // collection + nom -> variable
  var varByName = {}; // nom -> variable (pour les alias)
  existing.forEach(function (v) {
    nameById[v.id] = v.name;
    varByKey[v.variableCollectionId + "\n" + v.name] = v;
    varByName[v.name] = v;
  });
  var plannedNames = {}; // variables à créer (aperçu sans application)

  // 1. Collections et modes
  var isNewCol = {};
  var defaultModeUsed = {};
  for (var s = 0; s < sets.length; s++) {
    var set = sets[s];
    var col = colByName[set.collection];
    if (!col) {
      report.collectionsCreated.push(set.collection);
      col = apply
        ? figma.variables.createVariableCollection(set.collection)
        : { id: "new:" + set.collection, name: set.collection, modes: [] };
      colByName[set.collection] = col;
      isNewCol[set.collection] = true;
    }
    var mode = col.modes.filter(function (md) { return md.name === set.mode; })[0];
    if (!mode) {
      var label = set.collection + " / " + set.mode;
      if (!apply) {
        mode = { modeId: "new:" + label, name: set.mode };
        col.modes.push(mode);
      } else if (isNewCol[set.collection] && !defaultModeUsed[set.collection]) {
        // Une collection neuve a déjà un mode par défaut : on le renomme
        col.renameMode(col.modes[0].modeId, set.mode);
        mode = { modeId: col.modes[0].modeId, name: set.mode };
      } else {
        mode = { modeId: col.addMode(set.mode), name: set.mode };
      }
      defaultModeUsed[set.collection] = true;
      if (!isNewCol[set.collection]) report.modesCreated.push(label);
    }
    set.col = col;
    set.modeId = mode.modeId;
  }

  // 2. Variables à créer
  for (s = 0; s < sets.length; s++) {
    set = sets[s];
    for (var t = 0; t < set.tokens.length; t++) {
      var entry = set.tokens[t];
      var type = TYPE_IN[tokenField(entry.token, "type")];
      if (!type) {
        report.errors.push(set.setName + " : " + entry.name + " a un type inconnu (" + tokenField(entry.token, "type") + ")");
        entry.skip = true;
        continue;
      }
      entry.figmaType = type;
      var v = varByKey[set.col.id + "\n" + entry.name];
      if (v && v.resolvedType !== type) {
        report.errors.push(set.setName + " : " + entry.name + " est de type " + v.resolvedType + " dans Figma et " + type + " dans le dépôt");
        entry.skip = true;
        continue;
      }
      if (!v) {
        if (apply) {
          v = figma.variables.createVariable(entry.name, set.col, type);
          nameById[v.id] = v.name;
          varByKey[set.col.id + "\n" + entry.name] = v;
          varByName[v.name] = v;
        } else {
          plannedNames[entry.name] = true;
        }
        report.created.push(set.setName + " : " + entry.name);
        entry.isNew = true;
      }
      entry.variable = v || null;
    }
  }

  // 3. Valeurs, descriptions et portées
  for (s = 0; s < sets.length; s++) {
    set = sets[s];
    for (t = 0; t < set.tokens.length; t++) {
      entry = set.tokens[t];
      if (entry.skip) continue;
      var raw = tokenField(entry.token, "value");
      var desired = null;
      var desiredLabel;
      var aliasTarget = null;
      try {
        if (typeof raw === "string" && raw.charAt(0) === "{" && raw.charAt(raw.length - 1) === "}") {
          var targetName = nameFromAlias(raw);
          aliasTarget = varByName[targetName] || null;
          if (!aliasTarget && !plannedNames[targetName]) throw new Error("alias vers une variable inconnue " + raw);
          desiredLabel = raw;
        } else if (entry.figmaType === "COLOR") {
          desired = fromHex(raw);
          desiredLabel = toHex(desired);
        } else if (entry.figmaType === "FLOAT") {
          desired = typeof raw === "number" ? raw : parseFloat(raw);
          if (isNaN(desired)) throw new Error("nombre invalide " + JSON.stringify(raw));
          desiredLabel = String(roundNumber(desired));
        } else if (entry.figmaType === "BOOLEAN") {
          desired = raw === true || raw === "true";
          desiredLabel = JSON.stringify(desired);
        } else {
          desired = String(raw);
          desiredLabel = JSON.stringify(desired);
        }
      } catch (e) {
        report.errors.push(set.setName + " : " + entry.name + " : " + e.message);
        continue;
      }

      var description = tokenField(entry.token, "description") || "";
      var ext = entry.token.$extensions;
      var scopes = ext && ext["com.figma.scopes"] ? ext["com.figma.scopes"] : ["ALL_SCOPES"];
      if (entry.figmaType === "BOOLEAN") scopes = null; // pas de portée sur les booléens

      v = entry.variable;
      var changes = [];
      if (v) {
        var current = v.valuesByMode[set.modeId];
        var currentLabel = display(current, v.resolvedType, nameById);
        if (currentLabel !== desiredLabel) changes.push("valeur : " + currentLabel + " → " + desiredLabel);
        if ((v.description || "") !== description) changes.push("description");
        if (scopes && !sameList(v.scopes, scopes)) changes.push("portée : " + (v.scopes || []).join(", ") + " → " + scopes.join(", "));
      }

      if (apply && v && (changes.length || entry.isNew)) {
        v.setValueForMode(set.modeId, aliasTarget ? figma.variables.createVariableAlias(aliasTarget) : desired);
        v.description = description;
        if (scopes) v.scopes = scopes;
      }

      if (entry.isNew) continue;
      if (changes.length) report.updated.push({ name: set.setName + " : " + entry.name, changes: changes });
      else report.unchanged++;
    }
  }

  // 4. Variables présentes dans Figma mais absentes du dépôt
  var inFiles = {};
  sets.forEach(function (st) {
    st.tokens.forEach(function (en) { inFiles[st.col.id + "\n" + en.name] = true; });
  });
  var touched = {};
  sets.forEach(function (st) { touched[st.col.id] = st.col.name; });
  existing.forEach(function (v) {
    if (touched[v.variableCollectionId] && !inFiles[v.variableCollectionId + "\n" + v.name]) {
      report.extra.push(touched[v.variableCollectionId] + " : " + v.name);
    }
  });

  return report;
}

// ---------- Messages avec l'interface ----------

function post(msg) {
  figma.ui.postMessage(msg);
}

figma.showUI(__html__, { width: 440, height: 620, themeColors: true });

figma.ui.onmessage = async function (msg) {
  try {
    if (msg.type === "load-settings") {
      var saved = await figma.clientStorage.getAsync(SETTINGS_KEY);
      post({ type: "settings", settings: saved || null, fileName: figma.root.name });
    } else if (msg.type === "save-settings") {
      await figma.clientStorage.setAsync(SETTINGS_KEY, msg.settings);
      post({ type: "settings-saved" });
    } else if (msg.type === "export") {
      var result = await exportFiles();
      post({ type: "exported", files: result.files, problems: result.problems });
    } else if (msg.type === "plan-import" || msg.type === "apply-import") {
      var apply = msg.type === "apply-import";
      var report = await importFiles(msg.files, apply);
      if (apply) figma.notify("Variables mises à jour depuis GitHub");
      post({ type: apply ? "import-applied" : "import-planned", report: report });
    } else if (msg.type === "open-url") {
      figma.openExternal(msg.url);
    }
  } catch (e) {
    post({ type: "error", message: e && e.message ? e.message : String(e) });
  }
};
