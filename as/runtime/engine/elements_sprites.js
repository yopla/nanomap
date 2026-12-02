// Index des éléments, recettes (exactes & par tags), spritesheets éléments/biomes & formatage HTML riche.
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createElementsAndSprites = function createElementsAndSprites(app) {
    const { consts, data, state, world, api } = app;
    const { pairKey, isTagIngredient } = consts;
    const {
      extensionElementsByFile,
      knownExtensionElementIdsByExt,
      elementsById,
      recipeMap,
      tagRecipes,
      level1Elements,
      chunks,
      alien,
      inventory,
      discovered,
      failedRecipes,
    } = world;

    function elementMatchesIngredient(el, ing) {
      if (!el || !ing) return false;
      const s = String(ing).trim();
      if (s.startsWith("#")) {
        const tid = s.replace(/^#+/, "").trim();
        return Boolean(tid) && api.itemMatchesTag(el, tid);
      }
      return el.id === s;
    }

    function findRecipeResult(idA, idB) {
      if (!idA || !idB) return "";
      const exact = recipeMap.get(pairKey(idA, idB));
      if (exact) return exact;
      const elA = elementsById.get(idA);
      const elB = elementsById.get(idB);
      if (!elA || !elB) return "";
      for (const tr of tagRecipes) {
        const direct = elementMatchesIngredient(elA, tr.ingA) && elementMatchesIngredient(elB, tr.ingB);
        const swapped = elementMatchesIngredient(elA, tr.ingB) && elementMatchesIngredient(elB, tr.ingA);
        if (direct || swapped) return tr.resultId;
      }
      return "";
    }

    function sanitizeExtensionElement(raw) {
      if (!raw || typeof raw !== "object") return null;
      const id = String(raw.id || "").trim();
      if (!id) return null;
      const lvl = Math.max(1, Math.floor(Number(raw.level) || 1));
      const recipe = Array.isArray(raw.recipe)
        ? raw.recipe.map(r => String(r || "").trim()).filter(Boolean)
        : [];
      const biome = lvl === 1 ? (String(raw.biome || "").trim() || "plaine_astrale") : String(raw.biome || "").trim();
      const out = {
        id,
        name: String(raw.name || id).trim(),
        level: lvl,
        biome,
        icon: String(raw.icon || "🔹").trim(),
        color: String(raw.color || "#66d9ff").trim(),
        description: String(raw.description || "").trim(),
        recipe,
        tags: Array.isArray(raw.tags) ? raw.tags.map(t => String(t || "").trim()).filter(Boolean) : [],
      };
      if (Array.isArray(raw.biomes)) out.biomes = raw.biomes.map(b => String(b || "").trim()).filter(Boolean);
      if (Array.isArray(raw.biomeSpawns)) out.biomeSpawns = raw.biomeSpawns;
      if (raw.visualId) out.visualId = String(raw.visualId).trim();
      if (raw.animationId) out.animationId = String(raw.animationId).trim();
      return out;
    }

    function rebuildElementsIndex() {
      const baseElementsData = data.baseElementsData;
      const mergedById = new Map();
      const baseList = Array.isArray(baseElementsData?.elements) ? baseElementsData.elements : [];
      for (const el of baseList) {
        if (el && el.id) mergedById.set(el.id, el);
      }
      for (const extEls of extensionElementsByFile.values()) {
        if (!Array.isArray(extEls)) continue;
        for (const el of extEls) {
          if (el && el.id) mergedById.set(el.id, el);
        }
      }
      const nextList = Array.from(mergedById.values());
      state.elementsList = nextList;
      data.elementsData = {
        version: Number(baseElementsData?.version || 1),
        spriteSheet: String(baseElementsData?.spriteSheet || "").trim(),
        elements: nextList,
      };
      elementsById.clear();
      recipeMap.clear();
      tagRecipes.length = 0;
      level1Elements.length = 0;
      let maxLvl = 1;
      for (const el of nextList) {
        if (!el || !el.id) continue;
        elementsById.set(el.id, el);
        maxLvl = Math.max(maxLvl, Number(el.level) || 1);
        if (Number(el.level) === 1) level1Elements.push(el);
        if (Array.isArray(el.recipe) && el.recipe.length === 2) {
          const ra = String(el.recipe[0] || "").trim();
          const rb = String(el.recipe[1] || "").trim();
          if (isTagIngredient(ra) || isTagIngredient(rb)) {
            const spec = (isTagIngredient(ra) ? 0 : 1) + (isTagIngredient(rb) ? 0 : 1);
            tagRecipes.push({ resultId: el.id, ingA: ra, ingB: rb, specificity: spec });
          } else {
            const k = pairKey(ra, rb);
            if (!recipeMap.has(k)) recipeMap.set(k, el.id);
          }
        }
      }
      state.maxElementLevel = maxLvl;
      tagRecipes.sort((x, y) => y.specificity - x.specificity);
      ensureElementsSpriteSheetLoaded();
      ensureBiomesSpriteSheetLoaded();
      ensureShipMenuSpriteSheetLoaded();
    }

    function getActiveElementsSpriteSheetId() {
      return String(data.elementsData?.spriteSheet || data.baseElementsData?.spriteSheet || "").trim();
    }

    function isPixelSpriteSheet(sheetId, entry) {
      if (String(sheetId || "").toLowerCase().includes("pixel")) return true;
      const tags = entry && entry.meta && Array.isArray(entry.meta.tags) ? entry.meta.tags : [];
      return tags.some(t => String(t).toLowerCase() === "pixel_art" || String(t).toLowerCase() === "pixel");
    }

    let _loadingElemSheetId = "";
    let _loadingElemSheetPromise = null;
    function ensureElementsSpriteSheetLoaded(forceReload = false) {
      const sheetId = getActiveElementsSpriteSheetId();
      if (!sheetId || !window.AssemblageVisuals) return Promise.resolve(false);
      const cached = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (cached && !forceReload) return Promise.resolve(true);
      if (_loadingElemSheetId === sheetId && _loadingElemSheetPromise && !forceReload) {
        return _loadingElemSheetPromise;
      }
      _loadingElemSheetId = sheetId;
      const loader = forceReload
        ? window.AssemblageVisuals.reloadSpriteSheet(sheetId)
        : window.AssemblageVisuals.ensureSpriteSheet(sheetId);
      const prom = Promise.resolve(loader).then((ok) => {
        if (_loadingElemSheetId === sheetId) {
          _loadingElemSheetId = "";
          _loadingElemSheetPromise = null;
        }
        if (ok) {
          hydratePendingSpriteIcons();
          if (state.uiOpen && typeof api.renderShipUI === "function") {
            api.renderShipUI();
          }
        }
        return Boolean(ok);
      });
      _loadingElemSheetPromise = prom;
      return prom;
    }

    function getElementSpriteInfo(elOrId) {
      const el = (typeof elOrId === "string") ? elementsById.get(elOrId) : elOrId;
      if (!el || !window.AssemblageVisuals) return null;
      const sheetId = getActiveElementsSpriteSheetId();
      if (!sheetId) return null;
      const entry = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (!entry || !entry.img || !entry.framesById) {
        ensureElementsSpriteSheetLoaded();
        return null;
      }
      const frameId = String(el.spriteFrame || el.id || "").trim();
      const frame = entry.framesById.get(frameId);
      if (!frame) return null;
      return {
        sheetId,
        entry,
        frame,
        frameId,
        isPixel: isPixelSpriteSheet(sheetId, entry),
      };
    }

    function escapeHtmlText(str) {
      return String(str ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    function isElementsSheetPending() {
      const sheetId = getActiveElementsSpriteSheetId();
      return Boolean(sheetId && window.AssemblageVisuals && !window.AssemblageVisuals.getSpriteSheet(sheetId));
    }

    function isBiomesSheetPending() {
      const sheetId = getActiveBiomesSpriteSheetId();
      return Boolean(sheetId && window.AssemblageVisuals && !window.AssemblageVisuals.getSpriteSheet(sheetId));
    }

    function getActiveShipMenuSpriteSheetId() {
      const gameConfig = data.gameConfig;
      if (gameConfig && Object.prototype.hasOwnProperty.call(gameConfig, "shipMenuSpriteSheet")) {
        return String(gameConfig.shipMenuSpriteSheet || "").trim();
      }
      return "ship_menu_icons";
    }

    function isShipMenuSheetPending() {
      const sheetId = getActiveShipMenuSpriteSheetId();
      return Boolean(sheetId && window.AssemblageVisuals && !window.AssemblageVisuals.getSpriteSheet(sheetId));
    }

    let _loadingShipMenuSheetId = "";
    let _loadingShipMenuSheetPromise = null;
    function ensureShipMenuSpriteSheetLoaded(forceReload = false) {
      const sheetId = getActiveShipMenuSpriteSheetId();
      if (!sheetId || !window.AssemblageVisuals) return Promise.resolve(false);
      const cached = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (cached && !forceReload) return Promise.resolve(true);
      if (_loadingShipMenuSheetId === sheetId && _loadingShipMenuSheetPromise && !forceReload) {
        return _loadingShipMenuSheetPromise;
      }
      _loadingShipMenuSheetId = sheetId;
      const loader = forceReload
        ? window.AssemblageVisuals.reloadSpriteSheet(sheetId)
        : window.AssemblageVisuals.ensureSpriteSheet(sheetId);
      const prom = Promise.resolve(loader).then((ok) => {
        if (_loadingShipMenuSheetId === sheetId) {
          _loadingShipMenuSheetId = "";
          _loadingShipMenuSheetPromise = null;
        }
        if (ok) {
          hydratePendingSpriteIcons();
          if (state.uiOpen && typeof api.renderShipUI === "function") {
            api.renderShipUI();
          }
        }
        return Boolean(ok);
      });
      _loadingShipMenuSheetPromise = prom;
      return prom;
    }

    function getShipMenuSpriteInfo(frameId) {
      const fid = String(frameId || "").trim();
      if (!fid || !window.AssemblageVisuals) return null;
      const sheetId = getActiveShipMenuSpriteSheetId();
      if (!sheetId) return null;
      const entry = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (!entry || !entry.img || !entry.framesById) {
        ensureShipMenuSpriteSheetLoaded();
        return null;
      }
      const frame = entry.framesById.get(fid);
      if (!frame) return null;
      return {
        sheetId,
        entry,
        frame,
        frameId: fid,
        isPixel: isPixelSpriteSheet(sheetId, entry),
      };
    }

    function renderShipMenuIconHtml(frameId, sizePx = 68, extraClass = "", fallbackIcon = "") {
      const fid = String(frameId || "").trim();
      if (!fid) return escapeHtmlText(fallbackIcon);
      const info = getShipMenuSpriteInfo(fid);
      if (!info) {
        if (isShipMenuSheetPending()) {
          const cls = `ship-menu-sprite-pending${extraClass ? " " + extraClass : ""}`;
          return `<span class="${cls}" data-ship-menu-id="${escapeHtmlText(fid)}" data-ship-menu-size="${sizePx}" data-ship-menu-cls="${escapeHtmlText(extraClass)}" aria-hidden="true">${escapeHtmlText(fallbackIcon)}</span>`;
        }
        return escapeHtmlText(fallbackIcon);
      }
      const { entry, frame, isPixel } = info;
      const imgW = entry.img.naturalWidth || entry.img.width || 1;
      const imgH = entry.img.naturalHeight || entry.img.height || 1;
      const fw = Math.max(1, Number(frame.w || 1));
      const fh = Math.max(1, Number(frame.h || 1));
      const scale = sizePx / Math.max(fw, fh);
      const dispW = (fw * scale).toFixed(2);
      const dispH = (fh * scale).toFixed(2);
      const bgW = (imgW * scale).toFixed(2);
      const bgH = (imgH * scale).toFixed(2);
      const bgX = (-Number(frame.x || 0) * scale).toFixed(2);
      const bgY = (-Number(frame.y || 0) * scale).toFixed(2);
      const cls = `ship-menu-sprite${isPixel ? " pixelated" : ""}${extraClass ? " " + extraClass : ""}`;
      const safeUrl = String(entry.imgUrl || entry.img.src || "").replace(/"/g, "&quot;");
      return `<span class="${cls}" style="width:${dispW}px;height:${dispH}px;background-image:url(&quot;${safeUrl}&quot;);background-size:${bgW}px ${bgH}px;background-position:${bgX}px ${bgY}px;" aria-hidden="true"></span>`;
    }

    function renderElementIconHtml(el, sizePx = 32, extraClass = "") {
      if (!el) return "";
      const info = getElementSpriteInfo(el);
      if (!info) {
        if (el.id && isElementsSheetPending()) {
          const cls = `el-sprite-pending${extraClass ? " " + extraClass : ""}`;
          return `<span class="${cls}" data-el-id="${escapeHtmlText(el.id)}" data-el-size="${sizePx}" data-el-cls="${escapeHtmlText(extraClass)}" aria-hidden="true">${escapeHtmlText(el.icon || "🔹")}</span>`;
        }
        return escapeHtmlText(el.icon || "🔹");
      }
      const { entry, frame, isPixel } = info;
      const imgW = entry.img.naturalWidth || entry.img.width || 1;
      const imgH = entry.img.naturalHeight || entry.img.height || 1;
      const fw = Math.max(1, Number(frame.w || 1));
      const fh = Math.max(1, Number(frame.h || 1));
      const scale = sizePx / Math.max(fw, fh);
      const dispW = (fw * scale).toFixed(2);
      const dispH = (fh * scale).toFixed(2);
      const bgW = (imgW * scale).toFixed(2);
      const bgH = (imgH * scale).toFixed(2);
      const bgX = (-Number(frame.x || 0) * scale).toFixed(2);
      const bgY = (-Number(frame.y || 0) * scale).toFixed(2);
      const cls = `el-sprite${isPixel ? " pixelated" : ""}${extraClass ? " " + extraClass : ""}`;
      const safeUrl = String(entry.imgUrl || entry.img.src || "").replace(/"/g, "&quot;");
      return `<span class="${cls}" style="width:${dispW}px;height:${dispH}px;background-image:url(&quot;${safeUrl}&quot;);background-size:${bgW}px ${bgH}px;background-position:${bgX}px ${bgY}px;" aria-hidden="true"></span>`;
    }

    function getActiveBiomesSpriteSheetId() {
      const gameConfig = data.gameConfig;
      if (gameConfig && Object.prototype.hasOwnProperty.call(gameConfig, "biomesSpriteSheet")) {
        return String(gameConfig.biomesSpriteSheet || "").trim();
      }
      return "biomes_icons";
    }

    let _loadingBiomesSheetId = "";
    let _loadingBiomesSheetPromise = null;
    function ensureBiomesSpriteSheetLoaded(forceReload = false) {
      const sheetId = getActiveBiomesSpriteSheetId();
      if (!sheetId || !window.AssemblageVisuals) return Promise.resolve(false);
      const cached = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (cached && !forceReload) return Promise.resolve(true);
      if (_loadingBiomesSheetId === sheetId && _loadingBiomesSheetPromise && !forceReload) {
        return _loadingBiomesSheetPromise;
      }
      _loadingBiomesSheetId = sheetId;
      const loader = forceReload
        ? window.AssemblageVisuals.reloadSpriteSheet(sheetId)
        : window.AssemblageVisuals.ensureSpriteSheet(sheetId);
      const prom = Promise.resolve(loader).then((ok) => {
        if (_loadingBiomesSheetId === sheetId) {
          _loadingBiomesSheetId = "";
          _loadingBiomesSheetPromise = null;
        }
        if (ok) {
          hydratePendingSpriteIcons();
          if (state.uiOpen && typeof api.renderShipUI === "function") {
            api.renderShipUI();
          }
        }
        return Boolean(ok);
      });
      _loadingBiomesSheetPromise = prom;
      return prom;
    }

    function preloadActiveSpriteSheets(timeoutMs = 4000) {
      const tasks = [
        ensureElementsSpriteSheetLoaded(false),
        ensureBiomesSpriteSheetLoaded(false),
        ensureShipMenuSpriteSheetLoaded(false),
      ];
      const allDone = Promise.all(tasks.map((p) => Promise.resolve(p).catch(() => false))).then(() => {
        hydratePendingSpriteIcons();
        return true;
      });
      if (!timeoutMs || timeoutMs <= 0) return allDone;
      return Promise.race([
        allDone,
        new Promise((resolve) => setTimeout(() => resolve(false), timeoutMs)),
      ]);
    }

    function getBiomeSpriteInfo(bOrId) {
      const biomes = state.biomes;
      const b = (typeof bOrId === "string")
        ? (Array.isArray(biomes) ? biomes.find(x => x && x.id === bOrId) : null)
        : bOrId;
      if (!b || !window.AssemblageVisuals) return null;
      const sheetId = getActiveBiomesSpriteSheetId();
      if (!sheetId) return null;
      const entry = window.AssemblageVisuals.getSpriteSheet(sheetId);
      if (!entry || !entry.img || !entry.framesById) {
        ensureBiomesSpriteSheetLoaded();
        return null;
      }
      const frameId = String(b.spriteFrame || b.id || "").trim();
      const frame = entry.framesById.get(frameId);
      if (!frame) return null;
      return {
        sheetId,
        entry,
        frame,
        frameId,
        isPixel: isPixelSpriteSheet(sheetId, entry),
      };
    }

    function renderBiomeIconHtml(b, sizePx = 56, extraClass = "", fallbackIcon = "🌍") {
      if (!b) return escapeHtmlText(fallbackIcon);
      const info = getBiomeSpriteInfo(b);
      if (!info) {
        if (b.id && isBiomesSheetPending()) {
          const cls = `biome-sprite-pending${extraClass ? " " + extraClass : ""}`;
          return `<span class="${cls}" data-biome-id="${escapeHtmlText(b.id)}" data-biome-size="${sizePx}" data-biome-cls="${escapeHtmlText(extraClass)}" aria-hidden="true">${escapeHtmlText(b.icon || fallbackIcon)}</span>`;
        }
        return escapeHtmlText(b.icon || fallbackIcon);
      }
      const { entry, frame, isPixel } = info;
      const imgW = entry.img.naturalWidth || entry.img.width || 1;
      const imgH = entry.img.naturalHeight || entry.img.height || 1;
      const fw = Math.max(1, Number(frame.w || 1));
      const fh = Math.max(1, Number(frame.h || 1));
      const scale = sizePx / Math.max(fw, fh);
      const dispW = (fw * scale).toFixed(2);
      const dispH = (fh * scale).toFixed(2);
      const bgW = (imgW * scale).toFixed(2);
      const bgH = (imgH * scale).toFixed(2);
      const bgX = (-Number(frame.x || 0) * scale).toFixed(2);
      const bgY = (-Number(frame.y || 0) * scale).toFixed(2);
      const cls = `biome-sprite${isPixel ? " pixelated" : ""}${extraClass ? " " + extraClass : ""}`;
      const safeUrl = String(entry.imgUrl || entry.img.src || "").replace(/"/g, "&quot;");
      return `<span class="${cls}" style="width:${dispW}px;height:${dispH}px;background-image:url(&quot;${safeUrl}&quot;);background-size:${bgW}px ${bgH}px;background-position:${bgX}px ${bgY}px;" aria-hidden="true"></span>`;
    }

    function formatBiomeInlineHtml(bOrId, sizePx = 18) {
      const biomes = state.biomes;
      const b = (typeof bOrId === "string")
        ? (Array.isArray(biomes) ? biomes.find(x => x && x.id === bOrId) : null)
        : bOrId;
      if (!b) return escapeHtmlText(typeof bOrId === "string" ? bOrId : "");
      return `${renderBiomeIconHtml(b, sizePx, "el-sprite-inline")} ${escapeHtmlText(b.name || b.id || "")}`;
    }

    function formatElementInlineHtml(elOrId, sizePx = 18) {
      const el = (typeof elOrId === "string") ? elementsById.get(elOrId) : elOrId;
      if (!el) return escapeHtmlText(typeof elOrId === "string" ? elOrId : "");
      return `${renderElementIconHtml(el, sizePx, "el-sprite-inline")} ${escapeHtmlText(el.name || el.id || "")}`;
    }

    function renderVisualIconHtml(visualId, sizePx = 20, extraClass = "", fallbackIcon = "", tint = "") {
      const vid = String(visualId || "").trim();
      if (!vid || !window.AssemblageVisuals) return escapeHtmlText(fallbackIcon);
      const effTint = String(tint || "").trim();
      const url = typeof window.AssemblageVisuals.getVisualDataUrl === "function"
        ? window.AssemblageVisuals.getVisualDataUrl(vid, effTint || undefined)
        : "";
      if (url) {
        const cls = `vis-sprite${extraClass ? " " + extraClass : ""}`;
        return `<img class="${cls}" src="${url}" data-vis-id="${escapeHtmlText(vid)}" data-vis-tint="${escapeHtmlText(effTint)}" style="width:${sizePx}px;height:${sizePx}px;" alt="" aria-hidden="true">`;
      }
      if (typeof window.AssemblageVisuals.hasVisual === "function" && window.AssemblageVisuals.hasVisual(vid)) {
        if (typeof window.AssemblageVisuals.ensureVisual === "function") {
          Promise.resolve(window.AssemblageVisuals.ensureVisual(vid)).then((ok) => {
            if (!ok) return;
            if (typeof requestAnimationFrame === "function") requestAnimationFrame(hydratePendingSpriteIcons);
            else hydratePendingSpriteIcons();
          });
        }
        const cls = `vis-sprite-pending${extraClass ? " " + extraClass : ""}`;
        return `<span class="${cls}" data-vis-id="${escapeHtmlText(vid)}" data-vis-size="${sizePx}" data-vis-tint="${escapeHtmlText(effTint)}" data-vis-cls="${escapeHtmlText(extraClass)}" aria-hidden="true">${escapeHtmlText(fallbackIcon)}</span>`;
      }
      return escapeHtmlText(fallbackIcon);
    }

    function hydratePendingSpriteIcons() {
      if (typeof document === "undefined") return;
      if (!window.AssemblageVisuals || typeof window.AssemblageVisuals.getVisualDataUrl !== "function") return;
      const pendingVis = document.querySelectorAll(".vis-sprite-pending[data-vis-id]");
      if (pendingVis.length) {
        pendingVis.forEach((node) => {
          const vid = node.getAttribute("data-vis-id") || "";
          const tint = node.getAttribute("data-vis-tint") || "";
          const sizePx = Math.max(10, Number(node.getAttribute("data-vis-size") || 18));
          const extraCls = node.getAttribute("data-vis-cls") || "";
          const url = window.AssemblageVisuals.getVisualDataUrl(vid, tint || undefined);
          if (!url) return;
          const img = document.createElement("img");
          img.className = `vis-sprite${extraCls ? " " + extraCls : ""}`;
          img.src = url;
          img.setAttribute("data-vis-id", vid);
          if (tint) img.setAttribute("data-vis-tint", tint);
          img.style.width = `${sizePx}px`;
          img.style.height = `${sizePx}px`;
          img.alt = "";
          img.setAttribute("aria-hidden", "true");
          node.replaceWith(img);
        });
      }
      const liveVis = document.querySelectorAll("img.vis-sprite[data-vis-id]");
      if (liveVis.length) {
        liveVis.forEach((img) => {
          const vid = img.getAttribute("data-vis-id") || "";
          const tint = img.getAttribute("data-vis-tint") || "";
          if (!vid) return;
          const url = window.AssemblageVisuals.getVisualDataUrl(vid, tint || undefined);
          if (url && img.src !== url) img.src = url;
        });
      }
      const pendingEls = document.querySelectorAll(".el-sprite-pending[data-el-id]");
      if (pendingEls.length && !isElementsSheetPending()) {
        const tpl = document.createElement("template");
        pendingEls.forEach((node) => {
          const eid = node.getAttribute("data-el-id") || "";
          const el = elementsById.get(eid);
          const sizePx = Math.max(10, Number(node.getAttribute("data-el-size") || 18));
          const extraCls = node.getAttribute("data-el-cls") || "";
          if (el && getElementSpriteInfo(el)) {
            tpl.innerHTML = renderElementIconHtml(el, sizePx, extraCls);
            if (tpl.content.firstChild) {
              node.replaceWith(tpl.content.firstChild);
              return;
            }
          }
          node.classList.remove("el-sprite-pending");
        });
      }
      const pendingBiomes = document.querySelectorAll(".biome-sprite-pending[data-biome-id]");
      if (pendingBiomes.length && !isBiomesSheetPending()) {
        const tpl = document.createElement("template");
        const biomes = Array.isArray(state.biomes) ? state.biomes : [];
        pendingBiomes.forEach((node) => {
          const bid = node.getAttribute("data-biome-id") || "";
          const b = biomes.find((x) => x && x.id === bid);
          const sizePx = Math.max(10, Number(node.getAttribute("data-biome-size") || 18));
          const extraCls = node.getAttribute("data-biome-cls") || "";
          if (b && getBiomeSpriteInfo(b)) {
            tpl.innerHTML = renderBiomeIconHtml(b, sizePx, extraCls);
            if (tpl.content.firstChild) {
              node.replaceWith(tpl.content.firstChild);
              return;
            }
          }
          node.classList.remove("biome-sprite-pending");
        });
      }
      const pendingShipMenu = document.querySelectorAll(".ship-menu-sprite-pending[data-ship-menu-id]");
      if (pendingShipMenu.length && !isShipMenuSheetPending()) {
        const tpl = document.createElement("template");
        pendingShipMenu.forEach((node) => {
          const fid = node.getAttribute("data-ship-menu-id") || "";
          const sizePx = Math.max(12, Number(node.getAttribute("data-ship-menu-size") || 68));
          const extraCls = node.getAttribute("data-ship-menu-cls") || "";
          if (fid && getShipMenuSpriteInfo(fid)) {
            tpl.innerHTML = renderShipMenuIconHtml(fid, sizePx, extraCls);
            if (tpl.content.firstChild) {
              node.replaceWith(tpl.content.firstChild);
              return;
            }
          }
          node.classList.remove("ship-menu-sprite-pending");
        });
      }
    }

    if (window.AssemblageVisuals && typeof window.AssemblageVisuals.onPackLoaded === "function") {
      window.AssemblageVisuals.onPackLoaded(() => {
        hydratePendingSpriteIcons();
        if (state.uiOpen && typeof api.renderShipUI === "function") {
          api.renderShipUI();
        }
        if (typeof api.requestPausedRedraw === "function") {
          api.requestPausedRedraw();
        }
      });
    }
    if (window.AssemblageVisuals && typeof window.AssemblageVisuals.onSpriteSheetLoaded === "function") {
      window.AssemblageVisuals.onSpriteSheetLoaded((sheetId) => {
        if (sheetId) {
          const prefix = `${sheetId}|`;
          for (const k of Array.from(spriteFrameDataUrlCache.keys())) {
            if (k.startsWith(prefix)) spriteFrameDataUrlCache.delete(k);
          }
        } else {
          spriteFrameDataUrlCache.clear();
        }
        hydratePendingSpriteIcons();
        if (state.uiOpen && typeof api.renderShipUI === "function") {
          api.renderShipUI();
        }
        if (typeof api.requestPausedRedraw === "function") {
          api.requestPausedRedraw();
        }
      });
    }
    hydratePendingSpriteIcons();

    function normalizeMatchText(str) {
      return String(str || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/['’`]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    }

    function stripEmojiVariation(em) {
      return String(em || "").replace(/\uFE0F/g, "").trim();
    }

    const BIOME_SHORT_ALIASES = {
      plaine_astrale: ["plaine", "plaines", "astrale", "astrales"],
      caldeira_magma: ["volcan", "caldeira", "magma"],
      toundra_glaciaire: ["glace", "toundra", "glaciaire", "givre"],
      jungle_fongique: ["jungle", "fongique", "champi"],
      desert_ionique: ["desert", "ionique"],
      marais: ["marais"],
      cratere_helldive: ["helldive", "cratere"],
      jurassik_decale: ["jurassik", "jurassic", "decale"],
      astropark: ["astropark", "parc", "tycoon"],
      archipel_corallien: ["archipel", "lunaire", "lune", "corallien", "corail"],
      dump: ["dump", "decharge", "bric-broc", "bric broc", "bricbroc"],
      epave_glitch: ["epave", "glitch", "glitchee"],
      donjon_folklore: ["mine", "la mine", "robots mineurs", "donjon", "folklore", "3 choix", "3choix", "conseil"],
      monde_integre: ["planete", "monde integre", "integre"],
    };

    const CONTEXT_VISUAL_RULES = [
      { emoji: "🛸", keywords: ["vaisseau", "navette", "cockpit", "atterrir", "decollage", "decoller", "cabine", "atelier"], visualId: "vaisseau_base" },
      { emoji: "👽", keywords: ["parametre", "parametres", "bouton", "joystick"], visualId: "tete_alien_parametres" },
      { emoji: "👽", keywords: ["alien", "explorateur", "avatar"], visualId: "alien_explorateur" },
      { emoji: "🐙", keywords: ["talisman"], visualId: "talisman_polypode_visuel" },
      { emoji: "🐙", keywords: ["polypode", "emissaire", "poulpe"], visualId: "emissaire_polypode_visuel" },
      { emoji: "🍄", keywords: ["eclaireur", "fongique", "pnj"], visualId: "eclaireur_fongique_visuel" },
      { emoji: "⚡", keywords: ["technicien", "ionique", "pnj"], visualId: "technicien_ionique_visuel" },
      { emoji: "🦖", keywords: ["savant", "dino", "emissaire", "observatoire", "pacte"], visualId: "savant_dino_visuel" },
      { emoji: "🦕", keywords: ["savant", "dino", "emissaire", "observatoire", "pacte"], visualId: "savant_dino_visuel" },
      { emoji: "🫧", keywords: ["puyo", "puyos", "heraut", "blob"], visualId: "heraut_puyo_visuel" },
      { emoji: "👑", keywords: ["puyo", "puyos", "roi", "reine"], visualId: "conseil_puyos_visuel" },
      { emoji: "🛡️", keywords: ["bouclier", "dino", "defense", "protection"], visualId: "bouclier_dino_visuel" },
      { emoji: "☄", keywords: ["asteroide", "menace", "comete"], visualId: "asteroide_menace" },
      { emoji: "🥋", keywords: ["jclcn", "martial", "karate", "kung", "kick", "technique", "dojo", "ceinture"], visualId: "jclcn_skin" },
      { emoji: "🔭", keywords: ["observatoire"], visualId: "observatoire_dino_visuel" },
      { emoji: "🔭", keywords: ["telescope", "jurassique"], visualId: "telescope_dino_visuel" },
      { emoji: "🌟", keywords: ["coeur", "stellaire"], visualId: "coeur_stellaire_visuel" },
      { emoji: "📻", keywords: ["radio", "spatiale"], visualId: "radio_spatiale_visuel" },
      { emoji: "🌀", keywords: ["portail", "minigd", "mini-jeu", "mini jeu", "faille"], visualId: "portail_minigd_visuel" },
      { emoji: "📡", keywords: ["p2p", "coop", "reseau", "balise"], visualId: "relais_p2p_visuel" },
      { emoji: "🌿", keywords: ["tentacule", "liane", "plante"], visualId: "plante_tentacule" },
      { emoji: "💎", keywords: ["cristal astral", "sanctuaire"], visualId: "cristal_astral" },
      { emoji: "🛰", keywords: ["sonde", "eclaireuse"], visualId: "sonde_eclaireuse" },
    ];

    const STANDALONE_VISUAL_BY_EMOJI = {
      "🛸": "vaisseau_base",
      "👽": "alien_explorateur",
      "🐙": "emissaire_polypode_visuel",
      "🦕": "savant_dino_visuel",
      "🥋": "jclcn_skin",
      "🛡": "bouclier_dino_visuel",
      "🫧": "heraut_puyo_visuel",
      "🔭": "telescope_dino_visuel",
      "📻": "radio_spatiale_visuel",
      "🌟": "coeur_stellaire_visuel",
      "🌐": "sextant_croise_visuel",
      "📡": "relais_p2p_visuel",
      "🛰": "sonde_eclaireuse",
      "🌀": "portail_minigd_visuel",
    };

    const EMOJI_TOKEN_RE = /(?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2300}-\u{23FF}]\uFE0F?)/gu;

    function resolveEmojiReplacementHtml(rawEmoji, beforeText, afterText, sizePx, opts = null) {
      const emKey = stripEmojiVariation(rawEmoji);
      if (!emKey) return null;
      const beforeNorm = normalizeMatchText(beforeText.slice(-36));
      const afterNorm = normalizeMatchText(afterText.slice(0, 44));
      const extraCtx = opts && opts.contextText ? normalizeMatchText(opts.contextText) : "";
      const ctxNorm = `${beforeNorm} ${afterNorm} ${extraCtx}`.trim();
      const prefer = opts && opts.prefer ? String(opts.prefer) : "";

      const elems = Array.isArray(state.elementsList) ? state.elementsList : [];
      const biomes = Array.isArray(state.biomes) ? state.biomes : [];
      const elemPending = isElementsSheetPending();
      const biomePending = isBiomesSheetPending();

      // 1. Correspondance contextuelle exacte avec un élément (nom présent près de l'emoji)
      let bestEl = null;
      let bestElScore = 0;
      for (const el of elems) {
        if (!el || !el.id) continue;
        const elEm = stripEmojiVariation(el.icon || "");
        if (elEm !== emKey) continue;
        const hasSkin = Boolean(getElementSpriteInfo(el) || elemPending || (el.visualId && window.AssemblageVisuals && window.AssemblageVisuals.hasVisual(el.visualId)));
        if (!hasSkin) continue;
        const nm = normalizeMatchText(el.name || "");
        if (!nm) continue;
        if (afterNorm.startsWith(nm) || ctxNorm.includes(nm)) {
          const score = nm.length + (afterNorm.startsWith(nm) ? 20 : 0);
          if (score > bestElScore) {
            bestElScore = score;
            bestEl = el;
          }
        } else {
          // Nom raccourci (ex: "Relais d'Onde" pour "Relais d'Onde N+1")
          const shortNm = nm.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+n\+\d+\b/g, "").trim();
          if (shortNm.length >= 5 && (afterNorm.startsWith(shortNm) || ctxNorm.includes(shortNm))) {
            const score = shortNm.length + (afterNorm.startsWith(shortNm) ? 10 : 0);
            if (score > bestElScore) {
              bestElScore = score;
              bestEl = el;
            }
          }
        }
      }
      if (bestEl) {
        if (getElementSpriteInfo(bestEl) || elemPending) return renderElementIconHtml(bestEl, sizePx, "el-sprite-inline");
        if (bestEl.visualId) return renderVisualIconHtml(bestEl.visualId, sizePx, "el-sprite-inline", rawEmoji);
      }

      // 2. Correspondance contextuelle avec un biome
      let bestBiome = null;
      let bestBiomeScore = 0;
      for (const b of biomes) {
        if (!b || !b.id) continue;
        const bEm = stripEmojiVariation(b.icon || "");
        if (bEm !== emKey) continue;
        if (!getBiomeSpriteInfo(b) && !biomePending) continue;
        const bNm = normalizeMatchText(b.name || "");
        const aliases = BIOME_SHORT_ALIASES[b.id] || [];
        if (bNm && (afterNorm.startsWith(bNm) || ctxNorm.includes(bNm))) {
          const score = bNm.length + 20;
          if (score > bestBiomeScore) { bestBiomeScore = score; bestBiome = b; }
        }
        for (const al of aliases) {
          if (afterNorm.startsWith(al) || ctxNorm.includes(al)) {
            const score = al.length + (afterNorm.startsWith(al) ? 10 : 0);
            if (score > bestBiomeScore) { bestBiomeScore = score; bestBiome = b; }
          }
        }
      }
      if (bestBiome) {
        return renderBiomeIconHtml(bestBiome, sizePx, "el-sprite-inline", rawEmoji);
      }

      // 3. Correspondance contextuelle avec un visuel vectoriel (PNJ, vaisseau, JCLCN, etc.)
      if (window.AssemblageVisuals && typeof window.AssemblageVisuals.hasVisual === "function") {
        for (const rule of CONTEXT_VISUAL_RULES) {
          if (stripEmojiVariation(rule.emoji) !== emKey) continue;
          if (!window.AssemblageVisuals.hasVisual(rule.visualId)) continue;
          if (rule.keywords.some((kw) => ctxNorm.includes(kw))) {
            return renderVisualIconHtml(rule.visualId, sizePx, "el-sprite-inline", rawEmoji);
          }
        }
      }

      // 4. Fallback direct par emoji seul
      // Cas particulier : 🛸 seul désigne presque toujours le Vaisseau dans les textes UI
      if (emKey === "🛸" && prefer !== "biome" && window.AssemblageVisuals && window.AssemblageVisuals.hasVisual("vaisseau_base")) {
        return renderVisualIconHtml("vaisseau_base", sizePx, "el-sprite-inline", rawEmoji);
      }

      const tryElementDirect = () => {
        for (const el of elems) {
          if (!el || stripEmojiVariation(el.icon || "") !== emKey) continue;
          if (getElementSpriteInfo(el) || elemPending) return renderElementIconHtml(el, sizePx, "el-sprite-inline");
        }
        return null;
      };

      const tryBiomeDirect = () => {
        for (const b of biomes) {
          if (!b || stripEmojiVariation(b.icon || "") !== emKey) continue;
          if (getBiomeSpriteInfo(b) || biomePending) return renderBiomeIconHtml(b, sizePx, "el-sprite-inline", rawEmoji);
        }
        return null;
      };

      if (prefer === "element") {
        const eHit = tryElementDirect();
        if (eHit) return eHit;
        const bHit = tryBiomeDirect();
        if (bHit) return bHit;
      } else {
        const bHit = tryBiomeDirect();
        if (bHit) return bHit;
        const eHit = tryElementDirect();
        if (eHit) return eHit;
      }

      const standaloneVisId = STANDALONE_VISUAL_BY_EMOJI[emKey];
      if (standaloneVisId && window.AssemblageVisuals && typeof window.AssemblageVisuals.hasVisual === "function" && window.AssemblageVisuals.hasVisual(standaloneVisId)) {
        return renderVisualIconHtml(standaloneVisId, sizePx, "el-sprite-inline", rawEmoji);
      }

      return null;
    }

    const spriteFrameDataUrlCache = new Map();

    function resolveIconSkin(spec) {
      if (!spec) return null;
      const s = typeof spec === "string" ? { emoji: spec } : spec;
      const vis = window.AssemblageVisuals;
      const hasVis = (vid) => Boolean(vid && vis && typeof vis.hasVisual === "function" && vis.hasVisual(vid));

      // 1. Explicit visualId
      const expVis = String(s.visualId || "").trim();
      if (expVis && hasVis(expVis)) {
        return { kind: "visual", visualId: expVis, tint: String(s.tint || "").trim() };
      }

      // 2. Explicit elementId
      const expElId = String(s.elementId || "").trim();
      if (expElId) {
        const el = elementsById.get(expElId);
        if (el) {
          const info = getElementSpriteInfo(el);
          if (info) return { kind: "sprite", info };
          if (el.visualId && hasVis(el.visualId)) {
            return { kind: "visual", visualId: el.visualId, tint: String(s.tint || el.tint || "").trim() };
          }
        }
      }

      // 3. Explicit biomeId
      const expBiomeId = String(s.biomeId || "").trim();
      if (expBiomeId) {
        const info = getBiomeSpriteInfo(expBiomeId);
        if (info) return { kind: "sprite", info };
      }

      // 4. Contextual & direct resolution by emoji + contextText
      const emKey = stripEmojiVariation(s.emoji || "");
      if (!emKey) return null;
      const ctxNorm = normalizeMatchText(s.contextText || "");
      const prefer = String(s.prefer || "");
      const elems = Array.isArray(state.elementsList) ? state.elementsList : [];
      const biomes = Array.isArray(state.biomes) ? state.biomes : [];

      if (ctxNorm) {
        // 4a. Contextual element match
        let bestEl = null;
        let bestElScore = 0;
        for (const el of elems) {
          if (!el || !el.id) continue;
          if (stripEmojiVariation(el.icon || "") !== emKey) continue;
          const info = getElementSpriteInfo(el);
          const hasV = Boolean(el.visualId && hasVis(el.visualId));
          if (!info && !hasV) continue;
          const nm = normalizeMatchText(el.name || "");
          if (!nm) continue;
          if (ctxNorm.includes(nm)) {
            const score = nm.length + 20;
            if (score > bestElScore) { bestElScore = score; bestEl = el; }
          } else {
            const shortNm = nm.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s+n\+\d+\b/g, "").trim();
            if (shortNm.length >= 5 && ctxNorm.includes(shortNm)) {
              const score = shortNm.length + 10;
              if (score > bestElScore) { bestElScore = score; bestEl = el; }
            }
          }
        }
        if (bestEl) {
          const info = getElementSpriteInfo(bestEl);
          if (info) return { kind: "sprite", info };
          if (bestEl.visualId && hasVis(bestEl.visualId)) {
            return { kind: "visual", visualId: bestEl.visualId, tint: String(s.tint || bestEl.tint || "").trim() };
          }
        }

        // 4b. Contextual biome match
        let bestBiome = null;
        let bestBiomeScore = 0;
        for (const b of biomes) {
          if (!b || !b.id) continue;
          if (stripEmojiVariation(b.icon || "") !== emKey) continue;
          if (!getBiomeSpriteInfo(b)) continue;
          const bNm = normalizeMatchText(b.name || "");
          const aliases = BIOME_SHORT_ALIASES[b.id] || [];
          if (bNm && ctxNorm.includes(bNm)) {
            const score = bNm.length + 20;
            if (score > bestBiomeScore) { bestBiomeScore = score; bestBiome = b; }
          }
          for (const al of aliases) {
            if (ctxNorm.includes(al)) {
              const score = al.length + 10;
              if (score > bestBiomeScore) { bestBiomeScore = score; bestBiome = b; }
            }
          }
        }
        if (bestBiome) {
          const info = getBiomeSpriteInfo(bestBiome);
          if (info) return { kind: "sprite", info };
        }

        // 4c. Contextual vector visual rule
        if (vis && typeof vis.hasVisual === "function") {
          for (const rule of CONTEXT_VISUAL_RULES) {
            if (stripEmojiVariation(rule.emoji) !== emKey) continue;
            if (!vis.hasVisual(rule.visualId)) continue;
            if (rule.keywords.some((kw) => ctxNorm.includes(kw))) {
              return { kind: "visual", visualId: rule.visualId, tint: String(s.tint || "").trim() };
            }
          }
        }
      }

      // 4d. Direct fallback by emoji alone
      if (emKey === "🛸" && prefer !== "biome" && hasVis("vaisseau_base")) {
        return { kind: "visual", visualId: "vaisseau_base", tint: String(s.tint || "").trim() };
      }

      const tryElementDirect = () => {
        for (const el of elems) {
          if (!el || stripEmojiVariation(el.icon || "") !== emKey) continue;
          const info = getElementSpriteInfo(el);
          if (info) return { kind: "sprite", info };
        }
        return null;
      };
      const tryBiomeDirect = () => {
        for (const b of biomes) {
          if (!b || stripEmojiVariation(b.icon || "") !== emKey) continue;
          const info = getBiomeSpriteInfo(b);
          if (info) return { kind: "sprite", info };
        }
        return null;
      };

      if (prefer === "element") {
        const eHit = tryElementDirect();
        if (eHit) return eHit;
        const bHit = tryBiomeDirect();
        if (bHit) return bHit;
      } else {
        const bHit = tryBiomeDirect();
        if (bHit) return bHit;
        const eHit = tryElementDirect();
        if (eHit) return eHit;
      }

      const standaloneVisId = STANDALONE_VISUAL_BY_EMOJI[emKey];
      if (standaloneVisId && hasVis(standaloneVisId)) {
        return { kind: "visual", visualId: standaloneVisId, tint: String(s.tint || "").trim() };
      }

      return null;
    }

    function drawIconOnCanvas(ctx, spec, x, y, sizePx = 16) {
      if (!ctx) return false;
      const skin = resolveIconSkin(spec);
      if (!skin) return false;
      const sz = Math.max(4, Number(sizePx) || 16);

      if (skin.kind === "sprite" && skin.info && skin.info.entry && skin.info.entry.img && skin.info.frame) {
        const { entry, frame, isPixel } = skin.info;
        const fw = Math.max(1, Number(frame.w || 1));
        const fh = Math.max(1, Number(frame.h || 1));
        const scale = sz / Math.max(fw, fh);
        const dw = fw * scale;
        const dh = fh * scale;
        ctx.save();
        if (isPixel) ctx.imageSmoothingEnabled = false;
        ctx.drawImage(
          entry.img,
          Number(frame.x || 0),
          Number(frame.y || 0),
          fw,
          fh,
          x - dw * 0.5,
          y - dh * 0.5,
          dw,
          dh
        );
        ctx.restore();
        return true;
      }

      if (skin.kind === "visual" && window.AssemblageVisuals) {
        const vis = window.AssemblageVisuals;
        const iconCanvas = typeof vis.getVisualIconCanvas === "function"
          ? vis.getVisualIconCanvas(skin.visualId, skin.tint || undefined)
          : null;
        if (iconCanvas) {
          ctx.save();
          ctx.drawImage(iconCanvas, x - sz * 0.5, y - sz * 0.5, sz, sz);
          ctx.restore();
          return true;
        }
        if (typeof vis.ensureVisual === "function") {
          vis.ensureVisual(skin.visualId);
        }
        return false;
      }

      return false;
    }

    function getIconDataUrl(spec) {
      const skin = resolveIconSkin(spec);
      if (!skin) return "";
      if (skin.kind === "visual" && window.AssemblageVisuals) {
        const url = typeof window.AssemblageVisuals.getVisualDataUrl === "function"
          ? window.AssemblageVisuals.getVisualDataUrl(skin.visualId, skin.tint || undefined)
          : "";
        if (!url && typeof window.AssemblageVisuals.ensureVisual === "function") {
          window.AssemblageVisuals.ensureVisual(skin.visualId);
        }
        return url || "";
      }
      if (skin.kind === "sprite" && skin.info && skin.info.entry && skin.info.entry.img && skin.info.frame) {
        const { sheetId, frameId, entry, frame, isPixel } = skin.info;
        const key = `${sheetId}|${frameId}`;
        if (spriteFrameDataUrlCache.has(key)) return spriteFrameDataUrlCache.get(key);
        if (typeof document === "undefined") return "";
        try {
          const outSize = 64;
          const out = document.createElement("canvas");
          out.width = outSize;
          out.height = outSize;
          const oc = out.getContext("2d");
          if (!oc) return "";
          const fw = Math.max(1, Number(frame.w || 1));
          const fh = Math.max(1, Number(frame.h || 1));
          const scale = outSize / Math.max(fw, fh);
          const dw = fw * scale;
          const dh = fh * scale;
          if (isPixel) oc.imageSmoothingEnabled = false;
          oc.drawImage(
            entry.img,
            Number(frame.x || 0),
            Number(frame.y || 0),
            fw,
            fh,
            (outSize - dw) * 0.5,
            (outSize - dh) * 0.5,
            dw,
            dh
          );
          const url = out.toDataURL("image/png");
          if (spriteFrameDataUrlCache.size >= 128) {
            const oldest = spriteFrameDataUrlCache.keys().next().value;
            if (oldest !== undefined) spriteFrameDataUrlCache.delete(oldest);
          }
          spriteFrameDataUrlCache.set(key, url);
          return url;
        } catch (_e) {
          return "";
        }
      }
      return "";
    }

    function replaceEmojisInPlainSegment(seg, sizePx, opts = null) {
      if (!seg) return "";
      if (!/[\u2300-\u27BF\u{1F300}-\u{1FAFF}]/u.test(seg)) {
        return escapeHtmlText(seg);
      }
      let out = "";
      let last = 0;
      EMOJI_TOKEN_RE.lastIndex = 0;
      let m;
      while ((m = EMOJI_TOKEN_RE.exec(seg)) !== null) {
        if (m.index > last) out += escapeHtmlText(seg.slice(last, m.index));
        const rawEm = m[0];
        const before = seg.slice(0, m.index);
        const after = seg.slice(m.index + rawEm.length);
        const repl = resolveEmojiReplacementHtml(rawEm, before, after, sizePx, opts);
        out += repl !== null ? repl : escapeHtmlText(rawEm);
        last = m.index + rawEm.length;
      }
      if (last < seg.length) out += escapeHtmlText(seg.slice(last));
      return out;
    }

    function formatRichElementTextHtml(text, sizePx = 18, opts = null) {
      const biomes = state.biomes;
      const raw = String(text ?? "");
      if (!raw) return "";
      const re = /\{\{(el|el_icon|biome|biome_icon|visual):([^}]+)\}\}/g;
      let out = "";
      let last = 0;
      let m;
      while ((m = re.exec(raw)) !== null) {
        if (m.index > last) out += replaceEmojisInPlainSegment(raw.slice(last, m.index), sizePx, opts);
        const kind = m[1];
        const targetRaw = String(m[2] || "").trim();
        if (kind === "visual") {
          const parts = targetRaw.split("|");
          const vid = String(parts[0] || "").trim();
          const tint = String(parts[1] || "").trim();
          out += renderVisualIconHtml(vid, sizePx, "el-sprite-inline", "", tint);
        } else if (kind === "biome_icon") {
          const b = Array.isArray(biomes) ? biomes.find(x => x && x.id === targetRaw) : null;
          out += b ? renderBiomeIconHtml(b, sizePx, "el-sprite-inline") : escapeHtmlText(targetRaw);
        } else if (kind === "biome") {
          out += formatBiomeInlineHtml(targetRaw, sizePx);
        } else if (kind === "el_icon") {
          const el = elementsById.get(targetRaw);
          out += el ? renderElementIconHtml(el, sizePx, "el-sprite-inline") : escapeHtmlText(targetRaw);
        } else {
          const el = elementsById.get(targetRaw);
          out += formatElementInlineHtml(el || targetRaw, sizePx);
        }
        last = m.index + m[0].length;
      }
      if (last < raw.length) out += replaceEmojisInPlainSegment(raw.slice(last), sizePx, opts);
      return out;
    }

    const ENRICH_SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEXTAREA", "INPUT", "OPTION", "TITLE", "CODE", "PRE", "SVG"]);
    function enrichDomEmojis(rootEl, sizePx = 18, opts = null) {
      if (!rootEl || typeof document === "undefined") return;
      const walker = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT);
      const targets = [];
      let cur;
      while ((cur = walker.nextNode()) !== null) {
        const val = cur.nodeValue;
        if (!val || !/[\u2300-\u27BF\u{1F300}-\u{1FAFF}]/u.test(val)) continue;
        const p = cur.parentElement;
        if (!p) continue;
        if (ENRICH_SKIP_TAGS.has(p.tagName)) continue;
        if (p.namespaceURI && p.namespaceURI !== "http://www.w3.org/1999/xhtml") continue;
        if (p.classList && (p.classList.contains("vis-sprite-pending") || p.classList.contains("no-emoji-skin"))) continue;
        targets.push(cur);
      }
      if (!targets.length) return;
      const tpl = document.createElement("template");
      for (const textNode of targets) {
        const val = textNode.nodeValue || "";
        const html = formatRichElementTextHtml(val, sizePx, opts);
        if (!html || (!html.includes("<span ") && !html.includes("<img "))) continue;
        tpl.innerHTML = html;
        if (textNode.parentNode) {
          textNode.parentNode.replaceChild(tpl.content.cloneNode(true), textNode);
        }
      }
    }

    function refreshWorldAndUiAfterElementsChange({ pruneState = false, refreshChunks = true } = {}) {
      rebuildElementsIndex();
      const activeBiomeId = state.activeBiomeId;
      if (typeof api.getSpawnableElementsForBiome === "function") {
        state.activeLevel1Elements = api.getSpawnableElementsForBiome(activeBiomeId);
      } else if (typeof api.getLevel1ElementsForBiome === "function") {
        state.activeLevel1Elements = api.getLevel1ElementsForBiome(activeBiomeId);
      }
      let statePruned = false;
      if (pruneState) {
        const extensionsData = data.extensionsData;
        const protectedExtIds = new Set();
        const enabledKeys = new Set();
        const curExts = Array.isArray(extensionsData?.extensions) ? extensionsData.extensions : [];
        for (const ed of curExts) {
          if (!ed || ed.enabled === false) continue;
          const k = (typeof api.getExtKey === "function") ? api.getExtKey(ed) : String(ed.id || ed.filename || "");
          if (k) enabledKeys.add(k);
          if (ed.filename) enabledKeys.add(String(ed.filename));
        }
        for (const [extKey, idSet] of knownExtensionElementIdsByExt.entries()) {
          if (enabledKeys.has(extKey)) {
            for (const eid of idSet) protectedExtIds.add(eid);
          }
        }
        for (const id of Array.from(inventory.keys())) {
          if (!elementsById.has(id) && !protectedExtIds.has(id)) {
            inventory.delete(id);
            statePruned = true;
          }
        }
        for (const id of Array.from(discovered.values())) {
          if (!elementsById.has(id) && !protectedExtIds.has(id)) {
            discovered.delete(id);
            statePruned = true;
          }
        }
        for (const pair of Array.from(failedRecipes.values())) {
          const sep = pair.indexOf("|");
          if (sep <= 0 || sep >= pair.length - 1) {
            failedRecipes.delete(pair);
            statePruned = true;
            continue;
          }
          const a = pair.slice(0, sep);
          const b = pair.slice(sep + 1);
          const missingA = !elementsById.has(a) && !protectedExtIds.has(a);
          const missingB = !elementsById.has(b) && !protectedExtIds.has(b);
          if (missingA || missingB || findRecipeResult(a, b)) {
            failedRecipes.delete(pair);
            statePruned = true;
          }
        }
        if (state.slotA && !elementsById.has(state.slotA)) state.slotA = "";
        if (state.slotB && !elementsById.has(state.slotB)) state.slotB = "";
        if (state.inspectedId && !elementsById.has(state.inspectedId)) state.inspectedId = "";
        if (statePruned && typeof api.saveCurrentSlot === "function") api.saveCurrentSlot(true);
      }
      if (refreshChunks && chunks && alien && typeof api.updateChunks === "function") {
        chunks.clear();
        state.lastCenterKey = "";
        api.updateChunks(alien.x, alien.y);
      }
      if (state.uiOpen && typeof api.renderShipUI === "function") {
        api.renderShipUI();
      }
      return statePruned;
    }

    window.AssemblageBiomes = {
      getActiveSpriteSheetId: getActiveBiomesSpriteSheetId,
      getSpriteInfo: (bOrId) => getBiomeSpriteInfo(bOrId),
      renderIconHtml: (bOrId, sizePx = 32, extraClass = "") => {
        const biomes = state.biomes;
        const b = (typeof bOrId === "string")
          ? (Array.isArray(biomes) ? biomes.find(x => x && x.id === bOrId) : null)
          : bOrId;
        return renderBiomeIconHtml(b, sizePx, extraClass);
      },
      formatInlineHtml: (bOrId, sizePx = 18) => formatBiomeInlineHtml(bOrId, sizePx),
    };

    window.AssemblageElements = {
      getActiveSpriteSheetId: getActiveElementsSpriteSheetId,
      getSpriteInfo: (elOrId) => getElementSpriteInfo(elOrId),
      renderIconHtml: (elOrId, sizePx = 24, extraClass = "") => {
        const el = (typeof elOrId === "string") ? elementsById.get(elOrId) : elOrId;
        return renderElementIconHtml(el, sizePx, extraClass);
      },
      renderVisualIconHtml: (visualId, sizePx = 20, extraClass = "", fallbackIcon = "", tint = "") =>
        renderVisualIconHtml(visualId, sizePx, extraClass, fallbackIcon, tint),
      formatInlineHtml: (elOrId, sizePx = 18) => formatElementInlineHtml(elOrId, sizePx),
      formatRichTextHtml: (text, sizePx = 18, opts = null) => formatRichElementTextHtml(text, sizePx, opts),
      enrichDom: (rootEl, sizePx = 18, opts = null) => enrichDomEmojis(rootEl, sizePx, opts),
      resolveIconSkin: (spec) => resolveIconSkin(spec),
      drawIconOnCanvas: (ctx, spec, x, y, sizePx = 16) => drawIconOnCanvas(ctx, spec, x, y, sizePx),
      getIconDataUrl: (spec) => getIconDataUrl(spec),
    };

    rebuildElementsIndex();

    return {
      elementMatchesIngredient,
      findRecipeResult,
      sanitizeExtensionElement,
      rebuildElementsIndex,
      getActiveElementsSpriteSheetId,
      isPixelSpriteSheet,
      ensureElementsSpriteSheetLoaded,
      getElementSpriteInfo,
      escapeHtmlText,
      renderElementIconHtml,
      getActiveBiomesSpriteSheetId,
      ensureBiomesSpriteSheetLoaded,
      getBiomeSpriteInfo,
      renderBiomeIconHtml,
      getActiveShipMenuSpriteSheetId,
      ensureShipMenuSpriteSheetLoaded,
      preloadActiveSpriteSheets,
      getShipMenuSpriteInfo,
      renderShipMenuIconHtml,
      renderVisualIconHtml,
      hydratePendingSpriteIcons,
      clearSpriteFrameDataUrlCache: () => spriteFrameDataUrlCache.clear(),
      formatBiomeInlineHtml,
      formatElementInlineHtml,
      formatRichElementTextHtml,
      enrichDomEmojis,
      refreshWorldAndUiAfterElementsChange,
    };
  };
})();
