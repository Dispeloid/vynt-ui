// VYNT Sync : partie du plugin qui a accès au fichier Figma.
// Convertit les variables locales au format de tokens/source/ (format Tokens Studio)
// et applique ces fichiers aux variables. Exporte aussi les composants icon_* en SVG (icons/).
// L'accès à GitHub se fait dans ui.html.
// Pas de syntaxe récente (?. ou ??) : le bac à sable de Figma ne la garantit pas.

var TOKENS_DIR = "tokens/source/";
var METADATA_PATH = TOKENS_DIR + "$metadata.json";
var SETTINGS_KEY = "vynt-sync-settings";

var TYPE_OUT = { COLOR: "color", FLOAT: "number", STRING: "text", BOOLEAN: "boolean", TIMING: "duration", EASING: "cubicBezier" };
var TYPE_IN = {
  color: "COLOR",
  number: "FLOAT", dimension: "FLOAT", spacing: "FLOAT", sizing: "FLOAT",
  borderRadius: "FLOAT", borderWidth: "FLOAT", fontSizes: "FLOAT", opacity: "FLOAT",
  boolean: "BOOLEAN",
  text: "STRING", string: "STRING",
  duration: "TIMING", cubicBezier: "EASING",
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

// Durée : en secondes dans Figma (0.2), en millisecondes dans les fichiers ("200ms")
function toDuration(seconds) {
  return Math.round(seconds * 1000) + "ms";
}

function fromDuration(text) {
  var m = /^(\d+(?:\.\d+)?)(ms|s)$/.exec(String(text).trim());
  if (!m) throw new Error("durée invalide " + JSON.stringify(text) + " (attendu : 200ms)");
  return m[2] === "ms" ? Number(m[1]) / 1000 : Number(m[1]);
}

// Courbe : quatre nombres dans Figma, cubic-bezier(…) dans les fichiers. Renvoie null pour les autres
// courbes de Figma (préréglages, ressorts), que les fichiers ne savent pas décrire.
function toBezier(easing) {
  var b = easing && easing.type === "CUSTOM_CUBIC_BEZIER" ? easing.easingFunctionCubicBezier : null;
  return b ? "cubic-bezier(" + [b.x1, b.y1, b.x2, b.y2].map(roundNumber).join(", ") + ")" : null;
}

function fromBezier(text) {
  var m = /^cubic-bezier\(([^)]*)\)$/.exec(String(text).trim());
  var n = m ? m[1].split(",").map(function (x) { return x.trim() === "" ? NaN : Number(x); }) : [];
  if (n.length !== 4 || n.some(isNaN)) throw new Error("courbe invalide " + JSON.stringify(text) + " (attendu : cubic-bezier(0.22, 1, 0.36, 1))");
  return { type: "CUSTOM_CUBIC_BEZIER", easingFunctionCubicBezier: { x1: n[0], y1: n[1], x2: n[2], y2: n[3] } };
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
        } else if (v.resolvedType === "TIMING") {
          value = toDuration(raw);
        } else if (v.resolvedType === "EASING") {
          value = toBezier(raw);
          if (!value) {
            problems.push(setName + " : " + v.name + " n'est pas une courbe de Bézier personnalisée (ignorée)");
            continue;
          }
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
  if (type === "TIMING") return toDuration(value);
  if (type === "EASING") return toBezier(value) || value.type;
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
  var newKeys = {}; // collection + nom des variables créées (ou prévues) par cet import, tous modes confondus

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
      var key = set.col.id + "\n" + entry.name;
      var v = varByKey[key];
      // Variable déjà prévue ou créée pour un autre mode de la même collection : comptée une seule fois
      if (newKeys[key]) {
        entry.isNew = true;
        entry.variable = v || null;
        continue;
      }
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
        newKeys[key] = true;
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
        } else if (entry.figmaType === "TIMING") {
          desired = fromDuration(raw);
          desiredLabel = toDuration(desired);
        } else if (entry.figmaType === "EASING") {
          desired = fromBezier(raw);
          desiredLabel = toBezier(desired);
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
      if (/^(BOOLEAN|TIMING|EASING)$/.test(entry.figmaType)) scopes = null; // types sans portée : Figma refuse de la fixer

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

// ---------- Icônes : Figma -> fichiers SVG ----------

var ICONS_DIR = "icons/";
var ICON_SIZES = [16, 20, 24];
var ICON_STROKE = "1.5";
var ACCENTS = { "à": "a", "â": "a", "ä": "a", "ç": "c", "é": "e", "è": "e", "ê": "e", "ë": "e", "î": "i", "ï": "i", "ô": "o", "ö": "o", "ù": "u", "û": "u", "ü": "u", "ÿ": "y", "œ": "oe", "æ": "ae" };

// Nom du composant Figma -> nom de fichier : "icon_Pièce jointe" -> "icon_piece_jointe".
function iconFileName(name) {
  var s = name.toLowerCase().replace(/[^ -~]/g, function (c) { return ACCENTS[c] || "_"; });
  return s.replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
}

function escapeRegExp(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Nettoie le SVG exporté par Figma pour qu'il soit utilisable tel quel dans le code :
// couleurs en currentColor, découpe inutile retirée, identifiants uniques.
// Renvoie { svg, problems } ; les problèmes signalent un écart aux règles des icônes.
function normalizeSvg(svg, name, size) {
  var problems = [];
  var s = String(svg).replace(/\r\n/g, "\n").trim();

  // Découpe au cadre de l'icône (« Clip content ») : inutile, et ses identifiants
  // entreraient en collision quand plusieurs icônes sont dans la même page.
  var defs = /<defs>([\s\S]*?)<\/defs>/.exec(s);
  if (defs) {
    var clipIds = [];
    var rest = defs[1].replace(/<clipPath id="([^"]+)">\s*<rect width="([\d.]+)" height="([\d.]+)"[^>]*\/>\s*<\/clipPath>/g,
      function (all, id, w, h) {
        if (Number(w) === size && Number(h) === size) { clipIds.push(id); return ""; }
        return all;
      });
    clipIds.forEach(function (id) {
      s = s.replace(new RegExp('\\s*clip-path="url\\(#' + escapeRegExp(id) + '\\)"', "g"), "");
    });
    s = rest.trim() ? s.replace(defs[0], "<defs>" + rest + "</defs>") : s.replace(/\s*<defs>[\s\S]*?<\/defs>/, "");
    s = s.replace(/<g>([\s\S]*?)<\/g>/g, function (all, inner) { return /<g[\s>]/.test(inner) ? all : inner; });
  }

  // Identifiants restants (masques, découpes réelles) : préfixés par le nom de l'icône
  s = s.replace(/\bid="([^"]+)"/g, function (all, id) { return 'id="' + name + "-" + id + '"'; })
    .replace(/url\(#([^)]+)\)/g, function (all, id) { return "url(#" + name + "-" + id + ")"; });

  // Fond du composant exporté comme un rectangle plein de la taille de l'icône
  s = s.replace(new RegExp('\\s*<rect width="' + size + '" height="' + size + '" fill="[^"]+"\\s*/>', "g"), "");

  if (/<(linearGradient|radialGradient)\b/.test(s)) problems.push(name + " (" + size + ") : dégradé interdit sur une icône");
  if (/<(filter|image)\b/.test(s)) problems.push(name + " (" + size + ") : effet ou image interdit sur une icône");

  // Couleurs : la couleur vient du CSS (color), jamais du fichier.
  // Sauf dans un masque ou une découpe : leur blanc dit « visible » et doit rester blanc.
  var keep = [];
  s.replace(/<(mask|clipPath)\b[\s\S]*?<\/\1>/g, function (all, tag, i) { keep.push([i, i + all.length]); return all; });
  s = s.replace(/\b(fill|stroke)="(?!none")[^"]*"/g, function (all, attr, i) {
    if (i < s.indexOf(">")) return all;
    for (var k = 0; k < keep.length; k++) if (i >= keep[k][0] && i < keep[k][1]) return all;
    return attr + '="currentColor"';
  });
  s = s.replace(/(<svg\b[^>]*?)\s(fill|stroke)="(?!none")[^"]*"/, "$1");

  var widths = {};
  s.replace(/stroke-width="([^"]+)"/g, function (all, w) { widths[w] = true; return all; });
  Object.keys(widths).forEach(function (w) {
    if (w !== ICON_STROKE) problems.push(name + " (" + size + ") : trait de " + w + " px au lieu de " + ICON_STROKE + " (trait intérieur ou extérieur ? le passer en centré)");
  });
  if (/stroke-line(cap|join)="round"/.test(s)) problems.push(name + " (" + size + ") : extrémités ou jonctions arrondies");
  if (!/viewBox="0 0 [\d.]+ [\d.]+"/.test(s)) problems.push(name + " (" + size + ") : viewBox absent");

  s = s.replace(/\n\s*\n/g, "\n"); // lignes vides laissées par les éléments retirés
  return { svg: s + "\n", problems: problems };
}

// Taille d'une variante : propriété dont la valeur est 16, 20 ou 24 (Taille, Size...), sinon la largeur.
function iconSize(node) {
  var props = node.variantProperties || {};
  var keys = Object.keys(props);
  for (var i = 0; i < keys.length; i++) {
    var n = parseInt(String(props[keys[i]]).replace(/px$/i, ""), 10);
    if (ICON_SIZES.indexOf(n) >= 0) return n;
  }
  return Math.round(node.width);
}

async function exportIcons() {
  await figma.loadAllPagesAsync();
  var nodes = figma.root.findAllWithCriteria({ types: ["COMPONENT_SET", "COMPONENT"] });
  var files = {};
  var problems = [];
  var count = 0;
  var used = {}; // nom de fichier -> nom Figma

  for (var i = 0; i < nodes.length; i++) {
    var node = nodes[i];
    if (node.type === "COMPONENT" && node.parent && node.parent.type === "COMPONENT_SET") continue; // traité avec son ensemble
    if (node.name.trim().toLowerCase().indexOf("icon_") !== 0) continue;
    var name = iconFileName(node.name.trim());
    if (name === "icon" || used[name]) {
      problems.push(node.name + " : nom de fichier " + name + ".svg " + (used[name] ? "déjà pris par " + used[name] : "vide") + ", ignorée");
      continue;
    }
    used[name] = node.name;
    count++;
    var variants = node.type === "COMPONENT_SET" ? node.children.filter(function (c) { return c.type === "COMPONENT"; }) : [node];
    var seen = {};
    for (var j = 0; j < variants.length; j++) {
      var size = iconSize(variants[j]);
      if (ICON_SIZES.indexOf(size) < 0) {
        problems.push(name + " : variante de " + size + " px ignorée (tailles attendues : " + ICON_SIZES.join(", ") + ")");
        continue;
      }
      if (seen[size]) {
        problems.push(name + " : deux variantes en " + size + " px, seule la première est exportée");
        continue;
      }
      seen[size] = true;
      var raw = await variants[j].exportAsync({ format: "SVG_STRING", svgOutlineText: false, svgIdAttribute: false, svgSimplifyStroke: true });
      var out = normalizeSvg(raw, name, size);
      problems = problems.concat(out.problems);
      files[ICONS_DIR + size + "/" + name + ".svg"] = out.svg;
    }
    ICON_SIZES.forEach(function (sz) {
      if (!seen[sz]) problems.push(name + " : variante " + sz + " px absente");
    });
  }

  // Aucune icône reconnue : montrer les noms qui y ressemblent, pour corriger le nommage
  if (!count) {
    var names = [];
    nodes.forEach(function (n) {
      if (n.type === "COMPONENT" && n.parent && n.parent.type === "COMPONENT_SET") return;
      if (/ic[oô]ne?/i.test(n.name) && names.indexOf(n.name) < 0) names.push(n.name);
    });
    var setsCount = nodes.filter(function (n) { return n.type === "COMPONENT_SET"; }).length;
    problems.push(nodes.length + " composant(s) dans le fichier, dont " + setsCount + " ensemble(s) de variantes. Aucun ne commence par « icon_ ».");
    if (names.length) {
      problems.push("Noms qui contiennent « icon » ou « icône » (" + names.length + ") : " + names.slice(0, 15).join(" · ") + (names.length > 15 ? " …" : ""));
    } else {
      problems.push("Aucun nom ne contient « icon » ou « icône » : les icônes sont peut-être dans un autre fichier (bibliothèque).");
    }
  }

  return { files: files, problems: problems, count: count };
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
    } else if (msg.type === "export-icons") {
      var icons = await exportIcons();
      post({ type: "icons-exported", files: icons.files, problems: icons.problems, count: icons.count });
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
