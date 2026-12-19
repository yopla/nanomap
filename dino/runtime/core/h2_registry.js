// Registre déclaratif des plugins d'effets, créatures et taxonomie (catégories & tags) pour H2 Studio / Export User.
(function () {
  const DEFAULT_CATEGORIES = [
    { id: "surface", label: "Effet 360", color: "#c3a4ff", domClass: "lib-acc-cat-effect", builtin: true },
    { id: "living", label: "Bestioles", color: "#6fe8b4", domClass: "lib-acc-cat-bestioles", builtin: true },
    { id: "typo", label: "Effet typo", color: "#ffd56b", domClass: "lib-acc-cat-typo", builtin: true },
    { id: "tools", label: "Outils", color: "#60cfff", domClass: "lib-acc-cat-tools", builtin: true },
    { id: "minigames", label: "Mini-jeux", color: "#ff7a45", domClass: "lib-acc-cat-minigames", builtin: true }
  ];

  const BUILTIN_CAT_BY_ID = {
    surface: { domClass: "lib-acc-cat-effect", builtin: true, defaultColor: "#c3a4ff", defaultLabel: "Effet 360" },
    living: { domClass: "lib-acc-cat-bestioles", builtin: true, defaultColor: "#6fe8b4", defaultLabel: "Bestioles" },
    typo: { domClass: "lib-acc-cat-typo", builtin: true, defaultColor: "#ffd56b", defaultLabel: "Effet typo" },
    tools: { domClass: "lib-acc-cat-tools", builtin: true, defaultColor: "#60cfff", defaultLabel: "Outils" },
    minigames: { domClass: "lib-acc-cat-minigames", builtin: true, defaultColor: "#ff7a45", defaultLabel: "Mini-jeux" }
  };

  const V3_TOOLS_MODULE_IDS = new Set([
    "paint",
    "mesh3d",
    "asset3d",
    "physCutout",
    "imageGraph",
    "videoGraph",
    "publicSim",
    "camPlane",
    "droneProjector",
    "cameraRig",
    "cursorBeam",
    "cursorSquare",
    "patteu",
    "customCode"
  ]);

  const PALETTE = [
    "#60cfff",
    "#c3a4ff",
    "#6fe8b4",
    "#ffd56b",
    "#ff8fa3",
    "#7ef29d",
    "#ffa96b",
    "#a5b4fc"
  ];

  const modules = new Map();
  const order = [];
  const listeners = new Set();
  const taxonomyListeners = new Set();

  let categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
  let tags = [];
  let moduleOverrides = Object.create(null);
  let taxonomyUpdatedAt = 0;

  function slugify(input) {
    const str = String(input || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
    return str || "item";
  }

  function normalizeColor(col, fallback) {
    const s = String(col || "").trim();
    if (/^#[0-9a-fA-F]{6}$/.test(s)) return s.toLowerCase();
    return fallback || PALETTE[0];
  }

  function nextPaletteColor(index) {
    return PALETTE[Math.abs(index) % PALETTE.length];
  }

  function cloneCategory(cat) {
    return cat ? {
      id: cat.id,
      label: cat.label,
      color: cat.color,
      domClass: cat.domClass || "",
      builtin: Boolean(cat.builtin)
    } : null;
  }

  function cloneTag(tag) {
    return tag ? {
      id: tag.id,
      label: tag.label,
      color: tag.color
    } : null;
  }

  function findCategoryObj(id) {
    const target = String(id || "");
    for (let i = 0; i < categories.length; i++) {
      if (categories[i].id === target) return categories[i];
    }
    return null;
  }

  function findTagObj(id) {
    const target = String(id || "");
    for (let i = 0; i < tags.length; i++) {
      if (tags[i].id === target) return tags[i];
    }
    return null;
  }

  function resolveValidCategoryId(preferredId) {
    const found = findCategoryObj(preferredId);
    if (found) return found.id;
    return categories.length ? categories[0].id : "living";
  }

  function dedupeTagIds(rawList) {
    const out = [];
    const seen = new Set();
    if (!Array.isArray(rawList)) return out;
    for (let i = 0; i < rawList.length; i++) {
      const tid = String(rawList[i] || "").trim();
      if (!tid || seen.has(tid)) continue;
      if (!findTagObj(tid)) continue;
      seen.add(tid);
      out.push(tid);
    }
    return out;
  }

  function ensureTagInternal(label, color) {
    const cleanLabel = String(label || "").trim().replace(/^#+/, "");
    if (!cleanLabel) return null;
    const slug = slugify(cleanLabel);
    for (let i = 0; i < tags.length; i++) {
      if (tags[i].id === slug || slugify(tags[i].label) === slug) {
        return tags[i];
      }
    }
    const tagObj = {
      id: slug,
      label: cleanLabel,
      color: normalizeColor(color, nextPaletteColor(tags.length))
    };
    tags.push(tagObj);
    return tagObj;
  }

  let notifyScheduled = false;
  function flushNotify() {
    notifyScheduled = false;
    listeners.forEach((fn) => {
      try {
        fn();
      } catch (err) {
        console.warn("[H2Registry] listener error:", err);
      }
    });
  }

  function notify() {
    if (notifyScheduled) return;
    notifyScheduled = true;
    Promise.resolve().then(flushNotify);
  }

  function notifyTaxonomy(meta) {
    const info = meta || { reason: "update", persist: false };
    if (info.persist) {
      taxonomyUpdatedAt = Date.now();
    }
    taxonomyListeners.forEach((fn) => {
      try {
        fn(info);
      } catch (err) {
        console.warn("[H2Registry] taxonomy listener error:", err);
      }
    });
  }

  function isModuleEnabled(def) {
    if (!def || !def.api) return false;
    const p = def.api.params;
    if (p && typeof p.enabled === "boolean") return p.enabled;
    if (typeof def.api.isEnabled === "function") return Boolean(def.api.isEnabled());
    return false;
  }

  function applyParamToApi(api, key, value) {
    if (!api) return false;
    if (key === "enabled" && typeof api.setEnabled === "function") {
      api.setEnabled(Boolean(value));
      return true;
    }
    if (typeof api.setParam === "function") {
      api.setParam(key, value);
      return true;
    }
    if (typeof api.updateParam === "function") {
      api.updateParam(key, value);
      return true;
    }
    if (typeof api.setParams === "function") {
      const patch = {};
      patch[key] = value;
      api.setParams(patch);
      return true;
    }
    if (api.params && typeof api.params === "object") {
      api.params[key] = value;
      return true;
    }
    return false;
  }

  function normalizeTimestampMs(value) {
    const num = Number(value);
    if (!Number.isFinite(num) || num <= 0) return 0;
    return num < 1e11 ? Math.round(num * 1000) : Math.round(num);
  }

  function resolveInjectedDates(id, scriptFile) {
    const manifest = (typeof window !== "undefined" && window.__H2_MODULE_DATES__ && typeof window.__H2_MODULE_DATES__ === "object")
      ? window.__H2_MODULE_DATES__
      : null;
    if (!manifest) return { addedAt: 0, editedAt: 0 };
    const byFile = (manifest.byFile && typeof manifest.byFile === "object") ? manifest.byFile : null;
    const byId = (manifest.byId && typeof manifest.byId === "object") ? manifest.byId : null;
    const raw = (scriptFile && byFile && byFile[scriptFile]) || (id && byId && byId[id]) || null;
    if (!raw || typeof raw !== "object") return { addedAt: 0, editedAt: 0 };
    const editedAt = normalizeTimestampMs(raw.editedAt);
    const addedAt = normalizeTimestampMs(raw.addedAt) || editedAt;
    return { addedAt, editedAt: editedAt || addedAt };
  }

  function register(def) {
    if (!def || !def.id) return null;
    const id = String(def.id);
    const defaultCategory = String(def.category || "living");
    const rawDefaultTags = Array.isArray(def.tags) ? def.tags : [];
    const defaultTagIds = [];
    const defaultTagLabels = [];
    const seenDefault = new Set();

    for (let i = 0; i < rawDefaultTags.length; i++) {
      const rawLbl = String(rawDefaultTags[i] || "").trim().replace(/^#+/, "");
      const t = ensureTagInternal(rawLbl);
      if (t && !seenDefault.has(t.id)) {
        seenDefault.add(t.id);
        defaultTagIds.push(t.id);
        defaultTagLabels.push(rawLbl || t.label);
      }
    }

    const override = moduleOverrides[id];
    const effectiveCategory = resolveValidCategoryId(
      override && override.category ? override.category : defaultCategory
    );
    const effectiveTags = (override && Array.isArray(override.tags))
      ? dedupeTagIds(override.tags)
      : defaultTagIds.slice();
    const scriptFile = String(def.scriptFile || "");
    const injectedDates = resolveInjectedDates(id, scriptFile);

    const entry = {
      id,
      label: String(def.label || id),
      desc: String(def.desc || ""),
      category: effectiveCategory,
      defaultCategory,
      wip: Boolean(override && override.wip),
      favorite: Boolean(override && override.favorite),
      tags: effectiveTags,
      defaultTags: defaultTagIds,
      defaultTagLabels,
      scriptFile,
      addedAt: normalizeTimestampMs(def.addedAt) || injectedDates.addedAt,
      editedAt: normalizeTimestampMs(def.editedAt) || injectedDates.editedAt,
      configKey: String(def.configKey || id),
      kbEstimate: Number(def.kbEstimate) || 12,
      supportsStyle: Boolean(def.supportsStyle),
      legacyEnabledId: def.legacyEnabledId ? String(def.legacyEnabledId) : "",
      schema: Array.isArray(def.schema) ? def.schema : [],
      actions: Array.isArray(def.actions) ? def.actions : [],
      api: def.api || null,
      managedByApp: def.managedByApp !== false,
      hiddenInCatalog: Boolean(def.hiddenInCatalog)
    };
    if (!modules.has(id)) {
      order.push(id);
    }
    modules.set(id, entry);
    notify();
    return entry;
  }

  function get(id) {
    return modules.get(String(id)) || null;
  }

  function list(category) {
    const out = [];
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry) continue;
      if (category && entry.category !== category) continue;
      out.push(entry);
    }
    return out;
  }

  function getActive(category) {
    return list(category).filter((entry) => isModuleEnabled(entry));
  }

  function setModuleEnabled(id, enabled) {
    const entry = get(id);
    if (!entry || !entry.api) return false;
    const ok = applyParamToApi(entry.api, "enabled", Boolean(enabled));
    if (ok) notify();
    return ok;
  }

  function updateModuleParam(id, key, value, opts) {
    const entry = get(id);
    if (!entry || !entry.api) return false;
    const ok = applyParamToApi(entry.api, key, value);
    if (ok && !(opts && opts.silent)) notify();
    return ok;
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    listeners.add(fn);
    return function unsubscribe() {
      listeners.delete(fn);
    };
  }

  function subscribeTaxonomy(fn) {
    if (typeof fn !== "function") return function () {};
    taxonomyListeners.add(fn);
    return function unsubscribe() {
      taxonomyListeners.delete(fn);
    };
  }

  // --- Catégories de la Librairie ---

  function getCategories() {
    return categories.map(cloneCategory);
  }

  function getCategory(id) {
    return cloneCategory(findCategoryObj(id));
  }

  function addCategory(def) {
    const rawLabel = typeof def === "string" ? def : (def && def.label);
    const label = String(rawLabel || "").trim();
    if (!label) return null;

    const baseId = (def && typeof def === "object" && def.id) ? slugify(def.id) : slugify(label);
    let candidateId = baseId;
    let suffix = 2;
    while (findCategoryObj(candidateId)) {
      candidateId = baseId + "-" + suffix;
      suffix += 1;
    }

    const builtinMeta = BUILTIN_CAT_BY_ID[candidateId];
    const catObj = {
      id: candidateId,
      label,
      color: normalizeColor(def && typeof def === "object" ? def.color : "", nextPaletteColor(categories.length)),
      domClass: builtinMeta ? builtinMeta.domClass : "",
      builtin: Boolean(builtinMeta)
    };
    categories.push(catObj);
    notifyTaxonomy({ reason: "category-add", persist: true });
    return cloneCategory(catObj);
  }

  function updateCategory(id, patch) {
    const cat = findCategoryObj(id);
    if (!cat || !patch || typeof patch !== "object") return null;
    let changed = false;
    if (typeof patch.label === "string") {
      const nextLabel = patch.label.trim();
      if (nextLabel && nextLabel !== cat.label) {
        cat.label = nextLabel;
        changed = true;
      }
    }
    if (typeof patch.color === "string") {
      const nextCol = normalizeColor(patch.color, cat.color);
      if (nextCol !== cat.color) {
        cat.color = nextCol;
        changed = true;
      }
    }
    if (changed) {
      notifyTaxonomy({ reason: "category-update", persist: true });
    }
    return cloneCategory(cat);
  }

  function moveCategory(id, delta) {
    const idx = categories.findIndex((c) => c.id === String(id || ""));
    if (idx < 0) return false;
    const step = Number(delta) || 0;
    const nextIdx = Math.max(0, Math.min(categories.length - 1, idx + step));
    if (nextIdx === idx) return false;
    const moved = categories.splice(idx, 1)[0];
    categories.splice(nextIdx, 0, moved);
    notifyTaxonomy({ reason: "category-move", persist: true });
    return true;
  }

  function removeCategory(id, fallbackId) {
    if (categories.length <= 1) {
      return { ok: false, error: "last_category" };
    }
    const targetId = String(id || "");
    const idx = categories.findIndex((c) => c.id === targetId);
    if (idx < 0) return { ok: false, error: "not_found" };

    let resolvedFallback = "";
    if (fallbackId && String(fallbackId) !== targetId && findCategoryObj(fallbackId)) {
      resolvedFallback = String(fallbackId);
    } else {
      for (let i = 0; i < categories.length; i++) {
        if (categories[i].id !== targetId) {
          resolvedFallback = categories[i].id;
          break;
        }
      }
    }
    if (!resolvedFallback) return { ok: false, error: "no_fallback" };

    categories.splice(idx, 1);

    modules.forEach((entry) => {
      if (entry.category === targetId) {
        entry.category = resolvedFallback;
        const ov = moduleOverrides[entry.id] || {};
        ov.category = resolvedFallback;
        moduleOverrides[entry.id] = ov;
      }
    });

    const ovKeys = Object.keys(moduleOverrides);
    for (let i = 0; i < ovKeys.length; i++) {
      const ov = moduleOverrides[ovKeys[i]];
      if (ov && ov.category === targetId) {
        ov.category = resolvedFallback;
      }
    }

    notifyTaxonomy({ reason: "category-remove", persist: true });
    return { ok: true, fallbackId: resolvedFallback };
  }

  // --- Tags ---

  function getTags() {
    return tags.map(cloneTag);
  }

  function getTag(id) {
    return cloneTag(findTagObj(id));
  }

  function ensureTag(label, color) {
    const beforeLen = tags.length;
    const tagObj = ensureTagInternal(label, color);
    if (!tagObj) return null;
    if (tags.length !== beforeLen) {
      notifyTaxonomy({ reason: "tag-add", persist: true });
    }
    return cloneTag(tagObj);
  }

  function addTag(label, color) {
    const cleanLabel = String(label || "").trim().replace(/^#+/, "");
    if (!cleanLabel) return null;
    const existing = ensureTagInternal(cleanLabel, color);
    if (!existing) return null;
    if (color && /^#[0-9a-fA-F]{6}$/.test(String(color).trim())) {
      existing.color = normalizeColor(color, existing.color);
    }
    notifyTaxonomy({ reason: "tag-add", persist: true });
    return cloneTag(existing);
  }

  function replaceTagInList(list, oldId, newId) {
    if (!Array.isArray(list)) return [];
    const out = [];
    const seen = new Set();
    for (let i = 0; i < list.length; i++) {
      const cur = list[i] === oldId ? newId : list[i];
      if (!cur || seen.has(cur)) continue;
      seen.add(cur);
      out.push(cur);
    }
    return out;
  }

  function updateTag(id, patch) {
    const tag = findTagObj(id);
    if (!tag || !patch || typeof patch !== "object") return null;

    if (typeof patch.label === "string") {
      const nextLabel = patch.label.trim().replace(/^#+/, "");
      if (nextLabel) {
        const nextSlug = slugify(nextLabel);
        const mergeTarget = tags.find((other) => other.id !== tag.id && (other.id === nextSlug || slugify(other.label) === nextSlug));
        if (mergeTarget) {
          if (typeof patch.color === "string") {
            mergeTarget.color = normalizeColor(patch.color, mergeTarget.color);
          }
          modules.forEach((entry) => {
            if (entry.tags.indexOf(tag.id) >= 0) {
              entry.tags = replaceTagInList(entry.tags, tag.id, mergeTarget.id);
              const ov = moduleOverrides[entry.id] || {};
              ov.tags = entry.tags.slice();
              moduleOverrides[entry.id] = ov;
            }
          });
          const ovKeys = Object.keys(moduleOverrides);
          for (let i = 0; i < ovKeys.length; i++) {
            const ov = moduleOverrides[ovKeys[i]];
            if (ov && Array.isArray(ov.tags) && ov.tags.indexOf(tag.id) >= 0) {
              ov.tags = replaceTagInList(ov.tags, tag.id, mergeTarget.id);
            }
          }
          tags = tags.filter((t) => t.id !== tag.id);
          notifyTaxonomy({ reason: "tag-merge", persist: true });
          return cloneTag(mergeTarget);
        }
        tag.label = nextLabel;
      }
    }

    if (typeof patch.color === "string") {
      tag.color = normalizeColor(patch.color, tag.color);
    }

    notifyTaxonomy({ reason: "tag-update", persist: true });
    return cloneTag(tag);
  }

  function removeTag(id) {
    const targetId = String(id || "");
    const idx = tags.findIndex((t) => t.id === targetId);
    if (idx < 0) return false;
    tags.splice(idx, 1);

    modules.forEach((entry) => {
      if (entry.tags.indexOf(targetId) >= 0) {
        entry.tags = entry.tags.filter((tid) => tid !== targetId);
        const ov = moduleOverrides[entry.id] || {};
        ov.tags = entry.tags.slice();
        moduleOverrides[entry.id] = ov;
      }
    });

    const ovKeys = Object.keys(moduleOverrides);
    for (let i = 0; i < ovKeys.length; i++) {
      const ov = moduleOverrides[ovKeys[i]];
      if (ov && Array.isArray(ov.tags)) {
        ov.tags = ov.tags.filter((tid) => tid !== targetId);
      }
    }

    notifyTaxonomy({ reason: "tag-remove", persist: true });
    return true;
  }

  // --- Affectations par module ---

  function setModuleCategory(moduleId, categoryId) {
    const entry = get(moduleId);
    const cat = findCategoryObj(categoryId);
    if (!cat) return false;
    const ov = moduleOverrides[String(moduleId)] || {};
    ov.category = cat.id;
    moduleOverrides[String(moduleId)] = ov;
    if (entry) {
      entry.category = cat.id;
    }
    notifyTaxonomy({ reason: "module-category", persist: true });
    return true;
  }

  function isModuleWip(moduleId) {
    const entry = get(moduleId);
    if (entry) return Boolean(entry.wip);
    const ov = moduleOverrides[String(moduleId)];
    return Boolean(ov && ov.wip);
  }

  function setModuleWip(moduleId, wip) {
    const mid = String(moduleId || "");
    if (!mid) return false;
    const entry = get(mid);
    const nextWip = Boolean(wip);
    const ov = moduleOverrides[mid] || {};
    ov.wip = nextWip;
    moduleOverrides[mid] = ov;
    if (entry) {
      entry.wip = nextWip;
    }
    notifyTaxonomy({ reason: "module-wip", persist: true });
    return true;
  }

  function isModuleFavorite(moduleId) {
    const entry = get(moduleId);
    if (entry) return Boolean(entry.favorite);
    const ov = moduleOverrides[String(moduleId)];
    return Boolean(ov && ov.favorite);
  }

  function setModuleFavorite(moduleId, favorite) {
    const mid = String(moduleId || "");
    if (!mid) return false;
    const entry = get(mid);
    const nextFav = Boolean(favorite);
    const ov = moduleOverrides[mid] || {};
    ov.favorite = nextFav;
    moduleOverrides[mid] = ov;
    if (entry) {
      entry.favorite = nextFav;
    }
    notifyTaxonomy({ reason: "module-favorite", persist: true });
    return true;
  }

  function toggleModuleFavorite(moduleId) {
    const mid = String(moduleId || "");
    if (!mid) return false;
    const nextFav = !isModuleFavorite(mid);
    setModuleFavorite(mid, nextFav);
    return nextFav;
  }

  function setModuleTags(moduleId, tagIds) {
    const entry = get(moduleId);
    const cleanTags = dedupeTagIds(tagIds);
    const ov = moduleOverrides[String(moduleId)] || {};
    ov.tags = cleanTags.slice();
    moduleOverrides[String(moduleId)] = ov;
    if (entry) {
      entry.tags = cleanTags;
    }
    notifyTaxonomy({ reason: "module-tags", persist: true });
    return true;
  }

  function toggleModuleTag(moduleId, tagId) {
    const entry = get(moduleId);
    const tid = String(tagId || "");
    if (!entry || !findTagObj(tid)) return false;
    const has = entry.tags.indexOf(tid) >= 0;
    const next = has ? entry.tags.filter((x) => x !== tid) : entry.tags.concat([tid]);
    return setModuleTags(moduleId, next);
  }

  // --- Sérialisation Taxonomie ---

  function exportTaxonomy() {
    const modulesMap = {};
    const ovKeys = Object.keys(moduleOverrides);
    for (let i = 0; i < ovKeys.length; i++) {
      const mid = ovKeys[i];
      const ov = moduleOverrides[mid];
      if (!ov) continue;
      const item = {
        category: ov.category || resolveValidCategoryId(""),
        tags: Array.isArray(ov.tags) ? ov.tags.slice() : []
      };
      if (ov.wip) item.wip = true;
      if (ov.favorite) item.favorite = true;
      modulesMap[mid] = item;
    }
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry) continue;
      const item = {
        category: entry.category,
        tags: entry.tags.slice()
      };
      if (entry.wip) item.wip = true;
      if (entry.favorite) item.favorite = true;
      modulesMap[entry.id] = item;
    }
    return {
      version: 5,
      updatedAt: taxonomyUpdatedAt || Date.now(),
      categories: getCategories(),
      tags: getTags(),
      modules: modulesMap
    };
  }

  function importTaxonomy(data, opts) {
    if (!data || typeof data !== "object") return false;

    const migratingToV5 = Number(data.version || 1) < 5;
    const nextCats = [];
    const seenCatIds = new Set();
    if (Array.isArray(data.categories)) {
      for (let i = 0; i < data.categories.length; i++) {
        const raw = data.categories[i];
        if (!raw || typeof raw !== "object") continue;
        const cid = slugify(raw.id || raw.label || ("cat-" + (i + 1)));
        if (!cid || seenCatIds.has(cid)) continue;
        if (migratingToV5 && cid === "wip") continue;
        seenCatIds.add(cid);
        const builtinMeta = BUILTIN_CAT_BY_ID[cid];
        nextCats.push({
          id: cid,
          label: String(raw.label || (builtinMeta ? builtinMeta.defaultLabel : cid)).trim() || cid,
          color: normalizeColor(raw.color, builtinMeta ? builtinMeta.defaultColor : nextPaletteColor(nextCats.length)),
          domClass: builtinMeta ? builtinMeta.domClass : "",
          builtin: Boolean(builtinMeta)
        });
      }
    }
    if (Number(data.version || 1) < 2 && !seenCatIds.has("minigames")) {
      seenCatIds.add("minigames");
      const mgMeta = BUILTIN_CAT_BY_ID.minigames;
      nextCats.push({
        id: "minigames",
        label: mgMeta.defaultLabel,
        color: mgMeta.defaultColor,
        domClass: mgMeta.domClass,
        builtin: true
      });
    }
    const migratingToV3 = Number(data.version || 1) < 3;
    if (migratingToV3 && !seenCatIds.has("tools")) {
      seenCatIds.add("tools");
      const toolsMeta = BUILTIN_CAT_BY_ID.tools;
      const mgIdx = nextCats.findIndex((c) => c.id === "minigames");
      const toolsCat = {
        id: "tools",
        label: toolsMeta.defaultLabel,
        color: toolsMeta.defaultColor,
        domClass: toolsMeta.domClass,
        builtin: true
      };
      if (mgIdx >= 0) {
        nextCats.splice(mgIdx, 0, toolsCat);
      } else {
        nextCats.push(toolsCat);
      }
    }
    categories = nextCats.length ? nextCats : DEFAULT_CATEGORIES.map((c) => ({ ...c }));

    const nextTags = [];
    const seenTagIds = new Set();
    if (Array.isArray(data.tags)) {
      for (let i = 0; i < data.tags.length; i++) {
        const raw = data.tags[i];
        if (!raw || typeof raw !== "object") continue;
        const rawLabel = String(raw.label || raw.id || "").trim().replace(/^#+/, "");
        if (!rawLabel) continue;
        const tid = slugify(raw.id || rawLabel);
        if (!tid || seenTagIds.has(tid)) continue;
        seenTagIds.add(tid);
        nextTags.push({
          id: tid,
          label: rawLabel,
          color: normalizeColor(raw.color, nextPaletteColor(nextTags.length))
        });
      }
    }
    tags = nextTags;

    const nextOverrides = Object.create(null);
    if (data.modules && typeof data.modules === "object") {
      const mIds = Object.keys(data.modules);
      for (let i = 0; i < mIds.length; i++) {
        const mid = String(mIds[i]);
        const spec = data.modules[mid];
        if (!spec || typeof spec !== "object") continue;
        const isLegacyWipCat = String(spec.category || "") === "wip";
        const isWip = Boolean(spec.wip) || isLegacyWipCat;
        const isFavorite = Boolean(spec.favorite);
        let catId = "";
        if (isLegacyWipCat) {
          const existingEntry = modules.get(mid);
          catId = existingEntry ? resolveValidCategoryId(existingEntry.defaultCategory) : "";
        } else {
          catId = resolveValidCategoryId(spec.category);
          if (migratingToV3 && V3_TOOLS_MODULE_IDS.has(mid) && (catId === "surface" || catId === "typo" || catId === "living") && findCategoryObj("tools")) {
            catId = "tools";
          }
        }
        const modTags = [];
        const seenModTag = new Set();
        if (Array.isArray(spec.tags)) {
          for (let j = 0; j < spec.tags.length; j++) {
            const rawTag = String(spec.tags[j] || "").trim();
            if (!rawTag) continue;
            let tObj = findTagObj(rawTag);
            if (!tObj) {
              tObj = ensureTagInternal(rawTag);
            }
            if (tObj && !seenModTag.has(tObj.id)) {
              seenModTag.add(tObj.id);
              modTags.push(tObj.id);
            }
          }
        }
        nextOverrides[mid] = { category: catId, tags: modTags, wip: isWip, favorite: isFavorite };
      }
    }
    moduleOverrides = nextOverrides;

    modules.forEach((entry) => {
      const ov = moduleOverrides[entry.id];
      if (ov) {
        entry.category = resolveValidCategoryId(ov.category || entry.defaultCategory);
        entry.tags = dedupeTagIds(ov.tags);
        entry.wip = Boolean(ov.wip);
        entry.favorite = Boolean(ov.favorite);
      } else {
        entry.category = resolveValidCategoryId(entry.defaultCategory);
        const restored = [];
        const srcLabels = Array.isArray(entry.defaultTagLabels) ? entry.defaultTagLabels : entry.defaultTags;
        for (let i = 0; i < srcLabels.length; i++) {
          const t = ensureTagInternal(srcLabels[i]);
          if (t && restored.indexOf(t.id) < 0) restored.push(t.id);
        }
        entry.tags = restored;
        entry.wip = false;
        entry.favorite = false;
      }
    });

    if (typeof data.updatedAt === "number" && Number.isFinite(data.updatedAt)) {
      taxonomyUpdatedAt = data.updatedAt;
    }

    notifyTaxonomy({
      reason: "import",
      persist: Boolean(opts && opts.persist)
    });
    return true;
  }

  function resetTaxonomy() {
    categories = DEFAULT_CATEGORIES.map((c) => ({ ...c }));
    tags = [];
    moduleOverrides = Object.create(null);

    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry) continue;
      entry.category = resolveValidCategoryId(entry.defaultCategory);
      const nextTags = [];
      const srcLabels = Array.isArray(entry.defaultTagLabels) ? entry.defaultTagLabels : entry.defaultTags;
      for (let j = 0; j < srcLabels.length; j++) {
        const t = ensureTagInternal(srcLabels[j]);
        if (t && nextTags.indexOf(t.id) < 0) nextTags.push(t.id);
      }
      entry.tags = nextTags;
      entry.wip = false;
      entry.favorite = false;
    }

    notifyTaxonomy({ reason: "reset", persist: true });
    return exportTaxonomy();
  }

  function estimateUserBundleKb() {
    const baseKb = 45;
    let modulesKb = 0;
    const activeFiles = ["core/h2_math.js", "core/h2_room.js", "core/h2_camera.js", "core/h2_action.js", "core/h2_app.js"];
    const active = getActive();
    for (let i = 0; i < active.length; i++) {
      const entry = active[i];
      modulesKb += entry.kbEstimate;
      if (entry.scriptFile && activeFiles.indexOf(entry.scriptFile) < 0) {
        activeFiles.push(entry.scriptFile);
      }
    }
    return {
      baseKb,
      modulesKb,
      totalKb: baseKb + modulesKb,
      activeCount: active.length,
      totalCount: order.length,
      activeFiles
    };
  }

  function stepUnmanaged(dt) {
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry || entry.managedByApp || !entry.api) continue;
      if (typeof entry.api.step === "function") {
        entry.api.step(dt);
      }
    }
  }

  function dispatchPointerUnmanaged(eventType, x, y, canvas, camera) {
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry || entry.managedByApp || !entry.api || !isModuleEnabled(entry)) continue;
      const fn = entry.api[eventType];
      if (typeof fn === "function") {
        fn(x, y, canvas, camera);
      }
    }
  }

  let activeShiftModuleId = "";

  function getShiftManipulableModules() {
    const out = [];
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry || !entry.api || !isModuleEnabled(entry)) continue;
      if (typeof entry.api.onShiftDown === "function" || typeof entry.api.onShiftWheel === "function") {
        out.push(entry);
      }
    }
    return out;
  }

  function hasShiftManipulable() {
    return getShiftManipulableModules().length > 0;
  }

  function dispatchShiftKey(held) {
    const flag = Boolean(held);
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry || !entry.api) continue;
      if (!flag || isModuleEnabled(entry)) {
        if (typeof entry.api.onShiftKey === "function") {
          entry.api.onShiftKey(flag);
        }
      }
    }
    if (!flag) activeShiftModuleId = "";
  }

  function dispatchShiftHover(x, y, canvas, camera) {
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftHover === "function") {
        const res = entry.api.onShiftHover(x, y, canvas, camera);
        if (res && res.hit) {
          return Object.assign({ moduleId: entry.id }, res);
        }
      }
    }
    return null;
  }

  function dispatchShiftDown(x, y, button, canvas, camera, ev) {
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftDown === "function") {
        const consumed = entry.api.onShiftDown(x, y, button, canvas, camera, ev);
        if (consumed) {
          activeShiftModuleId = entry.id;
          return true;
        }
      }
    }
    return false;
  }

  function dispatchShiftMove(x, y, canvas, camera, ev) {
    if (activeShiftModuleId) {
      const entry = modules.get(activeShiftModuleId);
      if (entry && entry.api && typeof entry.api.onShiftMove === "function") {
        entry.api.onShiftMove(x, y, canvas, camera, ev);
        return true;
      }
      return false;
    }
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftMove === "function") {
        if (entry.api.onShiftMove(x, y, canvas, camera, ev)) return true;
      }
    }
    return false;
  }

  function dispatchShiftUp() {
    if (activeShiftModuleId) {
      const entry = modules.get(activeShiftModuleId);
      activeShiftModuleId = "";
      if (entry && entry.api && typeof entry.api.onShiftUp === "function") {
        entry.api.onShiftUp();
      }
      return true;
    }
    return false;
  }

  function dispatchShiftWheel(x, y, deltaY, canvas, camera, ev) {
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftWheel === "function") {
        if (entry.api.onShiftWheel(x, y, deltaY, canvas, camera, ev)) {
          return true;
        }
      }
    }
    return false;
  }

  function dispatchShiftDblClick(x, y, canvas, camera, ev) {
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftDblClick === "function") {
        if (entry.api.onShiftDblClick(x, y, canvas, camera, ev)) {
          return true;
        }
      }
    }
    return false;
  }

  function dispatchShiftDelete() {
    const list = getShiftManipulableModules();
    for (let i = list.length - 1; i >= 0; i--) {
      const entry = list[i];
      if (typeof entry.api.onShiftDelete === "function") {
        if (entry.api.onShiftDelete()) {
          return true;
        }
      }
    }
    return false;
  }

  function disposeAll(renderer, opts) {
    for (let i = 0; i < order.length; i++) {
      const entry = modules.get(order[i]);
      if (!entry || !entry.api) continue;
      try {
        if (isModuleEnabled(entry)) {
          applyParamToApi(entry.api, "enabled", false);
        }
      } catch (err) {
        console.warn("[H2Registry] disable error on " + entry.id + ":", err);
      }
      try {
        if (typeof entry.api.dispose === "function") {
          entry.api.dispose();
        }
      } catch (err) {
        console.warn("[H2Registry] dispose error on " + entry.id + ":", err);
      }
    }
    if (renderer && typeof renderer.dispose === "function") {
      try {
        renderer.dispose();
      } catch (err) {
        console.warn("[H2Registry] renderer.dispose error:", err);
      }
    }
    if (opts && opts.clearListeners) {
      listeners.clear();
      taxonomyListeners.clear();
    }
  }

  window.H2Registry = {
    register,
    get,
    list,
    getActive,
    disposeAll,
    isEnabled(id) {
      return isModuleEnabled(get(id));
    },
    setModuleEnabled,
    updateModuleParam,
    subscribe,
    subscribeTaxonomy,
    notify,
    notifyTaxonomy,
    getCategories,
    getCategory,
    addCategory,
    updateCategory,
    moveCategory,
    removeCategory,
    getTags,
    getTag,
    ensureTag,
    addTag,
    updateTag,
    removeTag,
    setModuleCategory,
    isModuleWip,
    setModuleWip,
    isModuleFavorite,
    setModuleFavorite,
    toggleModuleFavorite,
    setModuleTags,
    toggleModuleTag,
    exportTaxonomy,
    importTaxonomy,
    resetTaxonomy,
    getTaxonomyUpdatedAt() {
      return taxonomyUpdatedAt;
    },
    estimateUserBundleKb,
    stepUnmanaged,
    dispatchPointerUnmanaged,
    getShiftManipulableModules,
    hasShiftManipulable,
    dispatchShiftKey,
    dispatchShiftHover,
    dispatchShiftDown,
    dispatchShiftMove,
    dispatchShiftUp,
    dispatchShiftWheel,
    dispatchShiftDblClick,
    dispatchShiftDelete
  };
})();
