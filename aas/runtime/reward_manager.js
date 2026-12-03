// Gestionnaire de récompenses progressives (niveaux d'assemblage n(x), recettes en alpha/grisé avant assemblage, mobs & mini-jeux).
(function () {
  const RT = (window.AssemblageRuntime = window.AssemblageRuntime || {});

  const DEFAULT_REWARDS_CONFIG = {
    version: 1,
    enabled: true,
    progression: {
      minCraftLevel: 2,
      recipeOnlyBeforeCraft: true,
      advanceOnLevelComplete: true,
      selectionMode: "smart_level",
      whenAllLevelsComplete: "max_level",
    },
    mobs: {
      enabled: true,
      defaultChance: 0.5,
      defaultCount: 1,
      useActorLootChance: true,
      allowSpecificActorBonusLoot: true,
      overrides: {},
    },
    minigames: {
      enabled: true,
      defaultWinChance: 1.0,
      defaultWinCount: 1,
      defaultFirstWinBonus: 1,
      rewardOnDefeat: false,
      defeatChance: 0.0,
      minScoreForReward: 0,
      overrides: {},
    },
    biomes: {
      enabled: true,
      defaultMissionCount: 2,
      overrides: {},
    },
  };

  function clamp(val, lo, hi) {
    return Math.max(lo, Math.min(hi, val));
  }

  RT.createRewardManager = function createRewardManager(deps) {
    const getRewardsData = deps.getRewardsData || (() => ({}));
    const getElementsList = deps.getElementsList || (() => []);
    const getElementsById = deps.getElementsById || (() => new Map());
    const getInventory = deps.getInventory || (() => new Map());
    const getDiscovered = deps.getDiscovered || (() => new Set());
    const getCrafted = deps.getCrafted || (() => new Set());
    const getUnlockedRecipes = deps.getUnlockedRecipes || (() => new Set());
    const getActiveBiomeId = deps.getActiveBiomeId || (() => "");
    const getActorArchetype = deps.getActorArchetype || (() => null);
    const getMiniGDManifest = deps.getMiniGDManifest || (() => ({ games: [] }));
    const addItem = deps.addItem || (() => false);
    const formatElementInlineHtml = deps.formatElementInlineHtml || ((el) => (el ? `${el.icon || ""} ${el.name || el.id}` : ""));
    const escapeHtmlText = deps.escapeHtmlText || ((s) => String(s ?? ""));
    const showToast = deps.showToast || (() => {});
    const emitHostEvent = deps.emitHostEvent || (() => {});
    const markAutosaveDirty = deps.markAutosaveDirty || (() => {});
    const renderShipUI = deps.renderShipUI || (() => {});
    const syncUnlockedExtensions = deps.syncUnlockedExtensions || (() => {});
    const worldEntities = deps.worldEntities || null;
    const getAlien = deps.getAlien || (() => null);
    const getCam = deps.getCam || (() => ({ angle: 0 }));
    const getElementSpriteInfo = deps.getElementSpriteInfo || (() => null);
    const hostAudio = deps.hostAudio || null;

    const pendingDropCountsByElId = new Map();
    const dropIconCanvasCache = new Map();
    let cachedRecipeBadgeCanvas = null;

    if (typeof window !== "undefined" && window.AssemblageVisuals) {
      if (typeof window.AssemblageVisuals.onSpriteSheetLoaded === "function") {
        window.AssemblageVisuals.onSpriteSheetLoaded(() => dropIconCanvasCache.clear());
      }
      if (typeof window.AssemblageVisuals.onPackLoaded === "function") {
        window.AssemblageVisuals.onPackLoaded(() => dropIconCanvasCache.clear());
      }
    }

    function getCachedRecipeBadgeCanvas() {
      if (cachedRecipeBadgeCanvas) return cachedRecipeBadgeCanvas;
      if (typeof document === "undefined") return null;
      const dpr = 2;
      const size = 18 * dpr;
      const cv = document.createElement("canvas");
      cv.width = size;
      cv.height = size;
      const c = cv.getContext("2d");
      if (!c) return null;
      const cx = size * 0.5;
      const cy = size * 0.5;
      c.fillStyle = "rgba(18, 24, 38, 0.92)";
      c.strokeStyle = "#cbd5e1";
      c.lineWidth = 1.2 * dpr;
      c.beginPath();
      c.arc(cx, cy, 7.5 * dpr, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.font = `${9.5 * dpr}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillStyle = "#ffffff";
      c.fillText("📜", cx, cy + 0.5 * dpr);
      cachedRecipeBadgeCanvas = cv;
      return cv;
    }

    function applyGrayscaleContrast(cv) {
      const c = cv.getContext("2d", { willReadFrequently: true });
      if (!c) return false;
      try {
        const imgData = c.getImageData(0, 0, cv.width, cv.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] === 0) continue;
          const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
          let v = (lum - 128) * 1.06 + 128;
          if (v < 0) v = 0;
          else if (v > 255) v = 255;
          d[i] = v;
          d[i + 1] = v;
          d[i + 2] = v;
        }
        c.putImageData(imgData, 0, 0);
        return true;
      } catch (_e) {
        return false;
      }
    }

    function getCachedDropIconCanvas(el, isRecipe, sprInfo) {
      if (typeof document === "undefined") return null;
      const hasSpr = Boolean(sprInfo && window.AssemblageVisuals);
      if (!hasSpr && !el.icon) return null;
      const key = hasSpr
        ? `s:${sprInfo.sheetId}:${sprInfo.frameId}:${isRecipe ? 1 : 0}`
        : `e:${el.id}:${el.icon}:${isRecipe ? 1 : 0}`;
      const existing = dropIconCanvasCache.get(key);
      if (existing) return existing;

      const dpr = 2;
      const logicalSize = 36;
      const pxSize = logicalSize * dpr;
      const cv = document.createElement("canvas");
      cv.width = pxSize;
      cv.height = pxSize;
      const c = cv.getContext("2d", { willReadFrequently: isRecipe });
      if (!c) return null;

      const cx = pxSize * 0.5;
      const cy = pxSize * 0.5;
      if (hasSpr) {
        const fw = Math.max(1, Number(sprInfo.frame.w || 1));
        const fh = Math.max(1, Number(sprInfo.frame.h || 1));
        const sc = (25 * dpr) / Math.max(fw, fh);
        window.AssemblageVisuals.drawSpriteSheet(c, sprInfo.sheetId, cx, cy, {
          frameId: sprInfo.frameId,
          scale: sc,
          rot: 0,
          pixelated: sprInfo.isPixel,
        });
      } else {
        c.font = `${18 * dpr}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = isRecipe ? "#d8e0ec" : "#ffffff";
        c.fillText(el.icon, cx, cy + dpr);
      }

      if (isRecipe && !applyGrayscaleContrast(cv) && "filter" in c) {
        // Fallback uniquement si getImageData échoue (ex. canvas tainted) : exécuté une seule fois hors-écran.
        const fb = document.createElement("canvas");
        fb.width = pxSize;
        fb.height = pxSize;
        const fc = fb.getContext("2d");
        if (fc) {
          fc.filter = "grayscale(100%) contrast(1.06)";
          fc.drawImage(cv, 0, 0);
          if (dropIconCanvasCache.size > 160) dropIconCanvasCache.clear();
          dropIconCanvasCache.set(key, fb);
          return fb;
        }
      }

      if (dropIconCanvasCache.size > 160) dropIconCanvasCache.clear();
      dropIconCanvasCache.set(key, cv);
      return cv;
    }

    function trackPendingDrop(elId, delta) {
      const k = String(elId || "");
      if (!k) return;
      const next = (pendingDropCountsByElId.get(k) || 0) + delta;
      if (next <= 0) pendingDropCountsByElId.delete(k);
      else pendingDropCountsByElId.set(k, next);
    }
    function isPendingDrop(elId) {
      return (pendingDropCountsByElId.get(String(elId || "")) || 0) > 0;
    }

    function getConfig() {
      const raw = getRewardsData();
      const r = (raw && typeof raw === "object") ? raw : {};
      const prog = (r.progression && typeof r.progression === "object") ? r.progression : {};
      const mobs = (r.mobs && typeof r.mobs === "object") ? r.mobs : {};
      const mg = (r.minigames && typeof r.minigames === "object") ? r.minigames : {};
      const biomes = (r.biomes && typeof r.biomes === "object") ? r.biomes : {};

      const selMode = String(prog.selectionMode || DEFAULT_REWARDS_CONFIG.progression.selectionMode);
      const doneMode = String(prog.whenAllLevelsComplete || DEFAULT_REWARDS_CONFIG.progression.whenAllLevelsComplete);
      return {
        version: Number(r.version || 1),
        enabled: r.enabled !== false,
        progression: {
          minCraftLevel: clamp(Math.floor(Number(prog.minCraftLevel ?? 2)) || 2, 2, 20),
          recipeOnlyBeforeCraft: prog.recipeOnlyBeforeCraft !== false,
          advanceOnLevelComplete: prog.advanceOnLevelComplete !== false,
          selectionMode: ["smart_level", "prioritize_new_recipes", "uniform_level"].includes(selMode) ? selMode : "smart_level",
          whenAllLevelsComplete: ["max_level", "any_crafted", "none"].includes(doneMode) ? doneMode : "max_level",
        },
        mobs: {
          enabled: mobs.enabled !== false,
          defaultChance: clamp(Number(mobs.defaultChance ?? 0.5), 0, 1),
          defaultCount: clamp(Math.floor(Number(mobs.defaultCount ?? 1)) || 1, 1, 20),
          useActorLootChance: mobs.useActorLootChance !== false,
          allowSpecificActorBonusLoot: mobs.allowSpecificActorBonusLoot !== false,
          overrides: (mobs.overrides && typeof mobs.overrides === "object") ? mobs.overrides : {},
        },
        minigames: {
          enabled: mg.enabled !== false,
          defaultWinChance: clamp(Number(mg.defaultWinChance ?? 1.0), 0, 1),
          defaultWinCount: clamp(Math.floor(Number(mg.defaultWinCount ?? 1)) || 1, 1, 20),
          defaultFirstWinBonus: clamp(Math.floor(Number(mg.defaultFirstWinBonus ?? 1)) || 0, 0, 20),
          rewardOnDefeat: Boolean(mg.rewardOnDefeat),
          defeatChance: clamp(Number(mg.defeatChance ?? 0.0), 0, 1),
          minScoreForReward: Math.max(0, Math.floor(Number(mg.minScoreForReward ?? 0)) || 0),
          overrides: (mg.overrides && typeof mg.overrides === "object") ? mg.overrides : {},
        },
        biomes: {
          enabled: biomes.enabled !== false,
          defaultMissionCount: clamp(Math.floor(Number(biomes.defaultMissionCount ?? 2)) || 2, 1, 20),
          overrides: (biomes.overrides && typeof biomes.overrides === "object") ? biomes.overrides : {},
        },
      };
    }

    function isCraftableElement(el, cfg = null) {
      if (!el || !el.id) return false;
      const c = cfg || getConfig();
      const lvl = Math.max(1, Number(el.level) || 1);
      return lvl >= c.progression.minCraftLevel && Array.isArray(el.recipe) && el.recipe.length >= 2;
    }

    function getCraftLevelsMap() {
      const cfg = getConfig();
      const map = new Map();
      for (const el of getElementsList()) {
        if (!isCraftableElement(el, cfg)) continue;
        const lvl = Math.floor(Number(el.level) || 2);
        if (!map.has(lvl)) map.set(lvl, []);
        map.get(lvl).push(el);
      }
      const sorted = new Map();
      const keys = Array.from(map.keys()).sort((a, b) => a - b);
      for (const k of keys) sorted.set(k, map.get(k));
      return sorted;
    }

    function getLevelProgress(lvl, levelsMap = null) {
      const map = levelsMap || getCraftLevelsMap();
      const list = map.get(lvl) || [];
      const crafted = getCrafted();
      const unlockedRecipes = getUnlockedRecipes();
      let craftedCount = 0;
      let unlockedRecipeCount = 0;
      for (const el of list) {
        if (crafted.has(el.id)) craftedCount++;
        else if (unlockedRecipes.has(el.id)) unlockedRecipeCount++;
      }
      return {
        level: lvl,
        total: list.length,
        craftedCount,
        unlockedRecipeCount,
        remainingToCraft: Math.max(0, list.length - craftedCount),
        complete: list.length > 0 && craftedCount >= list.length,
      };
    }

    function getCurrentCraftLevel(levelsMap = null) {
      const cfg = getConfig();
      const map = levelsMap || getCraftLevelsMap();
      const levels = Array.from(map.keys());
      if (levels.length === 0) return null;

      if (cfg.progression.advanceOnLevelComplete) {
        for (const lvl of levels) {
          const prog = getLevelProgress(lvl, map);
          if (!prog.complete) return lvl;
        }
      } else {
        return levels[0];
      }

      const doneMode = cfg.progression.whenAllLevelsComplete;
      if (doneMode === "none") return null;
      return levels[levels.length - 1];
    }

    function getProgressSummary() {
      const cfg = getConfig();
      const map = getCraftLevelsMap();
      const levelKeys = Array.from(map.keys());
      const levels = levelKeys.map((lvl) => getLevelProgress(lvl, map));
      const allComplete = levels.length > 0 && levels.every((l) => l.complete);
      const currentLevel = getCurrentCraftLevel(map);
      const curInfo = currentLevel !== null ? levels.find((l) => l.level === currentLevel) : null;
      return {
        enabled: cfg.enabled,
        currentLevel,
        levels,
        allComplete,
        currentTotal: curInfo ? curInfo.total : 0,
        currentCrafted: curInfo ? curInfo.craftedCount : 0,
        currentRecipes: curInfo ? curInfo.unlockedRecipeCount : 0,
      };
    }

    function pickCandidatePool(targetLevel, levelOffset = 0) {
      const cfg = getConfig();
      const map = getCraftLevelsMap();
      const levels = Array.from(map.keys());
      if (levels.length === 0) return [];

      const allComplete = levels.every((lvl) => getLevelProgress(lvl, map).complete);
      if (allComplete && cfg.progression.whenAllLevelsComplete === "any_crafted") {
        const crafted = getCrafted();
        const allCrafted = [];
        for (const list of map.values()) {
          for (const el of list) {
            if (crafted.has(el.id)) allCrafted.push(el);
          }
        }
        if (allCrafted.length > 0) return allCrafted;
      }

      if (targetLevel === null || targetLevel === undefined) return [];
      let idx = levels.indexOf(targetLevel);
      if (idx < 0) idx = 0;
      const off = Math.floor(Number(levelOffset) || 0);
      const clampedIdx = clamp(idx + off, 0, levels.length - 1);
      return map.get(levels[clampedIdx]) || [];
    }

    function pickElementForLevel(targetLevel, selectionMode, levelOffset = 0) {
      const cfg = getConfig();
      const pool = pickCandidatePool(targetLevel, levelOffset);
      if (pool.length === 0) return null;

      const crafted = getCrafted();
      const unlockedRecipes = getUnlockedRecipes();
      const mode = selectionMode || cfg.progression.selectionMode;

      let candidates = pool;
      if (mode === "prioritize_new_recipes") {
        const fresh = pool.filter((el) => !crafted.has(el.id) && !unlockedRecipes.has(el.id) && !isPendingDrop(el.id));
        if (fresh.length > 0) candidates = fresh;
        else {
          const freshAny = pool.filter((el) => !crafted.has(el.id) && !unlockedRecipes.has(el.id));
          if (freshAny.length > 0) candidates = freshAny;
          else {
            const alreadyCrafted = pool.filter((el) => crafted.has(el.id));
            if (alreadyCrafted.length > 0) candidates = alreadyCrafted;
          }
        }
      } else if (mode === "smart_level" && cfg.progression.recipeOnlyBeforeCraft) {
        const useful = pool.filter((el) => (!unlockedRecipes.has(el.id) && !isPendingDrop(el.id)) || crafted.has(el.id));
        if (useful.length > 0) candidates = useful;
      }

      return candidates[Math.floor(Math.random() * candidates.length)] || null;
    }

    function previewRewardEntry(el, opts = {}) {
      if (!el || !el.id) return null;
      const cfg = getConfig();
      const crafted = getCrafted();
      const unlockedRecipes = getUnlockedRecipes();
      const qty = Math.max(1, Math.floor(Number(opts.qty || 1)));
      const forceItem = Boolean(opts.forceItem);
      const craftable = !forceItem && isCraftableElement(el, cfg);
      if (cfg.progression.recipeOnlyBeforeCraft && craftable && !crafted.has(el.id)) {
        const isNewRecipe = !unlockedRecipes.has(el.id);
        return {
          kind: isNewRecipe ? "recipe" : "recipe_known",
          element: el,
          id: el.id,
          name: el.name || el.id,
          icon: el.icon || "📜",
          level: Math.floor(Number(el.level) || 2),
          qty: 0,
          isNewRecipe,
          isRecipe: true,
        };
      }
      return {
        kind: "item",
        element: el,
        id: el.id,
        name: el.name || el.id,
        icon: el.icon || "✨",
        level: Math.floor(Number(el.level) || 1),
        qty,
        isNewRecipe: false,
        isRecipe: false,
      };
    }

    function finalizeSingleGrant(el, opts = {}) {
      const res = opts.forceItem
        ? (() => {
            const qty = Math.max(1, Math.floor(Number(opts.qty || 1)));
            const isNew = Boolean(addItem(el.id, qty));
            return {
              kind: "item",
              element: el,
              id: el.id,
              name: el.name || el.id,
              icon: el.icon || "✨",
              level: Math.floor(Number(el.level) || 1),
              qty,
              isNew,
              isNewRecipe: false,
            };
          })()
        : grantSingleElementReward(el, opts);
      if (!res) return null;
      markAutosaveDirty();
      renderShipUI();
      syncUnlockedExtensions(false);
      if (opts.emitCollected && res.kind === "item") {
        emitHostEvent("element:collected", {
          id: res.id,
          isNew: Boolean(res.isNew),
          biomeId: String(opts.biomeId || getActiveBiomeId() || ""),
          x: opts.x,
          y: opts.y,
        });
      }
      emitHostEvent("reward:granted", {
        source: String(opts.source || "unknown"),
        sourceId: String(opts.sourceId || ""),
        biomeId: String(opts.biomeId || getActiveBiomeId() || ""),
        entries: [{
          id: res.id,
          kind: res.kind,
          level: res.level,
          qty: res.qty,
          isNewRecipe: res.isNewRecipe,
        }],
      });
      if (!opts.silent) {
        const toastHtml = formatRewardToast([res]);
        if (toastHtml) showToast(toastHtml, { html: true });
      }
      return res;
    }

    function spawnRewardDrop(el, dropOpts = {}) {
      if (!el || !el.id || !worldEntities || typeof worldEntities.spawn !== "function") {
        return null;
      }
      const preview = previewRewardEntry(el, dropOpts);
      if (!preview) return null;

      const alien = getAlien();
      const hasCoords = Number.isFinite(Number(dropOpts.x)) && Number.isFinite(Number(dropOpts.y));
      const originX = hasCoords ? Number(dropOpts.x) : (alien ? Number(alien.x) || 0 : 0);
      const originY = hasCoords ? Number(dropOpts.y) : (alien ? Number(alien.y) || 0 : 0);
      const dropIndex = Math.max(0, Math.floor(Number(dropOpts.dropIndex || 0)));
      const dropTotal = Math.max(1, Math.floor(Number(dropOpts.dropTotal || 1)));
      const baseAngle = Number.isFinite(Number(dropOpts.baseAngle))
        ? Number(dropOpts.baseAngle)
        : (Math.random() * Math.PI * 2);
      const angle = baseAngle + (dropIndex * ((Math.PI * 2) / Math.max(1, dropTotal))) + (Math.random() - 0.5) * 0.45;
      const distMin = hasCoords ? 36 : 58;
      const distMax = hasCoords ? 64 : 88;
      const throwDist = distMin + Math.random() * (distMax - distMin);
      const landX = originX + Math.cos(angle) * throwDist;
      const landY = originY + Math.sin(angle) * throwDist;
      const biomeId = String(dropOpts.biomeId || getActiveBiomeId() || "");
      const isRecipe = Boolean(preview.isRecipe);
      const elColor = String(el.color || "#73fad1");
      const phase = Math.random() * Math.PI * 2;
      const dropDur = 0.54;
      const pickupUnlockAt = 0.46;
      const magnetRadius = 96;
      const collectRadius = 26;

      trackPendingDrop(el.id, 1);

      if (hostAudio && typeof hostAudio.playTone === "function" && dropIndex === 0) {
        try { hostAudio.playTone(isRecipe ? 520 : 620, 0.08, "triangle", 0.08); } catch (_e) {}
      }

      const burstParticles = [];
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
        const spd = 45 + Math.random() * 65;
        burstParticles.push({
          dx: 0,
          dy: 0,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 2.2 + Math.random() * 2.0,
        });
      }

      let grantedDone = false;
      function doCollect(self, silentOverride = false) {
        if (grantedDone) return;
        grantedDone = true;
        trackPendingDrop(el.id, -1);
        finalizeSingleGrant(el, {
          qty: dropOpts.qty || 1,
          forceItem: Boolean(dropOpts.forceItem),
          emitCollected: Boolean(dropOpts.emitCollected),
          x: self.x,
          y: self.y,
          source: dropOpts.source || "drop",
          sourceId: dropOpts.sourceId || "",
          biomeId,
          silent: silentOverride || Boolean(dropOpts.silent),
        });
        if (!silentOverride && hostAudio && typeof hostAudio.playTone === "function") {
          try { hostAudio.playTone(isRecipe ? 740 : 880, 0.11, "sine", 0.11); } catch (_e) {}
        }
        self._collecting = true;
        self._collectT = 0;
        if (silentOverride) {
          self.dead = true;
        }
      }

      worldEntities.spawn({
        kind: "reward_drop",
        elementId: el.id,
        name: el.name || el.id,
        icon: el.icon || "✨",
        x: originX,
        y: originY,
        z: 6,
        radius: 17,
        scale: 1,
        solid: false,
        damageable: false,
        billboard25d: true,
        _age: 0,
        _collecting: false,
        _collectT: 0,
        _biomeId: biomeId,
        update(dt, _t, self) {
          const curBiome = String(getActiveBiomeId() || "");
          if (self._biomeId && curBiome && self._biomeId !== curBiome) {
            doCollect(self, false);
            self.dead = true;
            return;
          }
          if (self._collecting) {
            self._collectT += dt;
            for (const pt of burstParticles) {
              pt.dx += pt.vx * dt;
              pt.dy += pt.vy * dt;
              pt.vx *= Math.exp(-5 * dt);
              pt.vy *= Math.exp(-5 * dt);
            }
            if (self._collectT >= 0.28) {
              self.dead = true;
            }
            return;
          }

          self._age += dt;
          if (self._age < dropDur) {
            const u = clamp(self._age / dropDur, 0, 1);
            // Ease-out horizontal travel
            const horiz = 1 - Math.pow(1 - u, 2.2);
            self.x = originX + (landX - originX) * horiz;
            self.y = originY + (landY - originY) * horiz;
            // Two-hop parabolic bounce height
            if (u < 0.72) {
              const p1 = u / 0.72;
              self.z = Math.sin(p1 * Math.PI) * 40;
            } else {
              const p2 = (u - 0.72) / 0.28;
              self.z = Math.sin(p2 * Math.PI) * 11;
            }
          } else {
            self.z = 5 + Math.sin(self._age * 3.8 + phase) * 3.5;
          }

          if (self._age >= pickupUnlockAt) {
            const al = getAlien();
            if (al) {
              const dx = (Number(al.x) || 0) - self.x;
              const dy = (Number(al.y) || 0) - self.y;
              const dist = Math.hypot(dx, dy);
              if (dist <= collectRadius) {
                doCollect(self, false);
                return;
              }
              if (dist <= magnetRadius && dist > 0.001) {
                const pull = (1 - dist / magnetRadius) * 420 + 140;
                const step = Math.min(dist, pull * dt);
                self.x += (dx / dist) * step;
                self.y += (dy / dist) * step;
              }
            }
          }
        },
        draw(drawCtx, timeSec, self) {
          drawCtx.save();
          if (self._collecting) {
            const p = clamp(self._collectT / 0.28, 0, 1);
            const alpha = 1 - p;
            drawCtx.globalAlpha = alpha * 0.85;
            drawCtx.strokeStyle = isRecipe ? "#d5dfed" : elColor;
            drawCtx.lineWidth = 2.5 * (1 - p * 0.5);
            drawCtx.beginPath();
            drawCtx.arc(self.x, self.y, 14 + p * 26, 0, Math.PI * 2);
            drawCtx.stroke();
            drawCtx.fillStyle = isRecipe ? "#eef4fc" : elColor;
            for (const pt of burstParticles) {
              drawCtx.globalAlpha = alpha;
              drawCtx.beginPath();
              drawCtx.arc(self.x + pt.dx, self.y + pt.dy, pt.r * (1 - p * 0.5), 0, Math.PI * 2);
              drawCtx.fill();
            }
            drawCtx.restore();
            return;
          }

          const lift = Math.max(0, Number(self.z) || 0);
          const py = self.y - lift;
          const pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 4.5 + phase);
          const shadowScale = clamp(1 - lift / 72, 0.45, 1);

          // Ombre au sol
          drawCtx.globalAlpha = 0.34 * shadowScale;
          drawCtx.fillStyle = "#060911";
          drawCtx.beginPath();
          drawCtx.ellipse(self.x, self.y + 10, 14 * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
          drawCtx.fill();

          // Halo pulsant
          drawCtx.globalAlpha = (isRecipe ? 0.20 : 0.22) + pulse * 0.14;
          drawCtx.fillStyle = isRecipe ? "#cbd5e1" : elColor;
          drawCtx.beginPath();
          drawCtx.arc(self.x, py, 22 + pulse * 3, 0, Math.PI * 2);
          drawCtx.fill();

          // Pastille
          drawCtx.globalAlpha = isRecipe ? 0.86 : 0.92;
          drawCtx.fillStyle = isRecipe ? "#1c2230" : "#141c30";
          drawCtx.beginPath();
          drawCtx.arc(self.x, py, 16, 0, Math.PI * 2);
          drawCtx.fill();

          drawCtx.strokeStyle = isRecipe ? "#c2cedf" : elColor;
          drawCtx.lineWidth = 2.2;
          if (isRecipe && typeof drawCtx.setLineDash === "function") {
            drawCtx.setLineDash([4, 3]);
          }
          drawCtx.beginPath();
          drawCtx.arc(self.x, py, 16.5, 0, Math.PI * 2);
          drawCtx.stroke();
          if (isRecipe && typeof drawCtx.setLineDash === "function") {
            drawCtx.setLineDash([]);
          }

          // Icône / Sprite (pré-rendu hors-écran en niveaux de gris pour les recettes : évite ctx.filter & fillText par frame sur mobile)
          const camObj = getCam();
          const camAngle = camObj ? Number(camObj.angle || 0) : 0;
          const sprInfo = getElementSpriteInfo(el);
          const iconCv = getCachedDropIconCanvas(el, isRecipe, sprInfo);
          drawCtx.globalAlpha = isRecipe ? 0.84 : 1;
          if (iconCv) {
            const halfIcon = 18;
            const prevSmooth = drawCtx.imageSmoothingEnabled;
            if (sprInfo && sprInfo.isPixel) drawCtx.imageSmoothingEnabled = false;
            if (camAngle) {
              drawCtx.save();
              drawCtx.translate(self.x, py);
              drawCtx.rotate(-camAngle);
              drawCtx.drawImage(iconCv, -halfIcon, -halfIcon, 36, 36);
              drawCtx.restore();
            } else {
              drawCtx.drawImage(iconCv, self.x - halfIcon, py - halfIcon, 36, 36);
            }
            if (sprInfo && sprInfo.isPixel) drawCtx.imageSmoothingEnabled = prevSmooth;
          }

          // Petit badge 📜 pré-rendu en coin pour signaler une recette à ramasser
          if (isRecipe) {
            const badgeCv = getCachedRecipeBadgeCanvas();
            if (badgeCv) {
              drawCtx.globalAlpha = 1;
              drawCtx.drawImage(badgeCv, self.x + 12 - 9, py - 12 - 9, 18, 18);
            }
          }

          drawCtx.restore();
        },
      }, "__reward_drops__");

      return preview;
    }

    function grantSingleElementReward(el, opts = {}) {
      if (!el || !el.id) return null;
      const cfg = getConfig();
      const crafted = getCrafted();
      const unlockedRecipes = getUnlockedRecipes();
      const qty = Math.max(1, Math.floor(Number(opts.qty || 1)));
      const craftable = isCraftableElement(el, cfg);

      if (cfg.progression.recipeOnlyBeforeCraft && craftable && !crafted.has(el.id)) {
        const isNewRecipe = !unlockedRecipes.has(el.id);
        unlockedRecipes.add(el.id);
        return {
          kind: isNewRecipe ? "recipe" : "recipe_known",
          element: el,
          id: el.id,
          name: el.name || el.id,
          icon: el.icon || "📜",
          level: Math.floor(Number(el.level) || 2),
          qty: 0,
          isNewRecipe,
        };
      }

      addItem(el.id, qty);
      return {
        kind: "item",
        element: el,
        id: el.id,
        name: el.name || el.id,
        icon: el.icon || "✨",
        level: Math.floor(Number(el.level) || 1),
        qty,
        isNewRecipe: false,
      };
    }

    function formatRewardToast(entries) {
      if (!Array.isArray(entries) || entries.length === 0) return "";
      const newRecipes = [];
      const items = [];
      const knownRecipes = [];
      const byItemKey = new Map();

      for (const e of entries) {
        if (!e || !e.element) continue;
        if (e.kind === "recipe") {
          if (!newRecipes.some((x) => x.id === e.id)) newRecipes.push(e);
        } else if (e.kind === "recipe_known") {
          if (!knownRecipes.some((x) => x.id === e.id)) knownRecipes.push(e);
        } else if (e.kind === "item") {
          const prev = byItemKey.get(e.id);
          if (prev) prev.qty += e.qty;
          else {
            const copy = Object.assign({}, e);
            byItemKey.set(e.id, copy);
            items.push(copy);
          }
        }
      }

      const parts = [];
      if (newRecipes.length > 0) {
        const lvlLabel = newRecipes[0].level ? ` (Niv. ${newRecipes[0].level})` : "";
        const listHtml = newRecipes.map((r) => formatElementInlineHtml(r.element, 18)).join(" • ");
        parts.push(`📜 Recette${newRecipes.length > 1 ? "s" : ""}${lvlLabel} : ${listHtml}`);
      }
      if (items.length > 0) {
        const listHtml = items.map((it) => `+${it.qty} ${formatElementInlineHtml(it.element, 18)}`).join(" • ");
        parts.push(`🎁 Butin : ${listHtml}`);
      }
      if (parts.length === 0 && knownRecipes.length > 0) {
        const r = knownRecipes[0];
        parts.push(`📜 Recette connue : ${formatElementInlineHtml(r.element, 18)} — assemblez-le au vaisseau !`);
      }
      return parts.join("  |  ");
    }

    function grantCraftLevelReward(opts = {}) {
      const cfg = getConfig();
      if (!cfg.enabled) return [];

      const count = Math.max(1, Math.floor(Number(opts.count || 1)));
      const mode = String(opts.mode || "craft_level");
      const fixedId = String(opts.fixedElementId || "").trim();
      const levelOffset = Math.floor(Number(opts.levelOffset || 0));
      const elementsById = getElementsById();
      const shouldDrop = opts.dropOnMap !== false && !opts.immediate && Boolean(worldEntities && typeof worldEntities.spawn === "function");
      const baseAngle = Number.isFinite(Number(opts.baseAngle)) ? Number(opts.baseAngle) : (Math.random() * Math.PI * 2);
      const dropTotal = Math.max(count, Math.floor(Number(opts.dropTotal || count)));
      const dropOffset = Math.max(0, Math.floor(Number(opts.dropOffset || 0)));
      const granted = [];

      if (mode === "fixed" && fixedId && elementsById.has(fixedId)) {
        const el = elementsById.get(fixedId);
        if (shouldDrop) {
          const dropRes = spawnRewardDrop(el, {
            qty: count,
            x: opts.x,
            y: opts.y,
            dropIndex: dropOffset,
            dropTotal,
            baseAngle,
            source: opts.source || "unknown",
            sourceId: opts.sourceId || "",
            biomeId: opts.biomeId || getActiveBiomeId() || "",
            silent: Boolean(opts.silent),
          });
          if (dropRes) granted.push(dropRes);
        } else {
          const res = grantSingleElementReward(el, { qty: count });
          if (res) granted.push(res);
        }
      } else {
        const curLvl = getCurrentCraftLevel();
        if (curLvl === null) return [];
        for (let i = 0; i < count; i++) {
          const el = pickElementForLevel(curLvl, cfg.progression.selectionMode, levelOffset);
          if (!el) continue;
          if (shouldDrop) {
            const dropRes = spawnRewardDrop(el, {
              qty: 1,
              x: opts.x,
              y: opts.y,
              dropIndex: dropOffset + i,
              dropTotal,
              baseAngle,
              source: opts.source || "unknown",
              sourceId: opts.sourceId || "",
              biomeId: opts.biomeId || getActiveBiomeId() || "",
              silent: Boolean(opts.silent),
            });
            if (dropRes) granted.push(dropRes);
          } else {
            const res = grantSingleElementReward(el, { qty: 1 });
            if (res) granted.push(res);
          }
        }
      }

      if (!shouldDrop && granted.length > 0) {
        markAutosaveDirty();
        renderShipUI();
        syncUnlockedExtensions(false);
        emitHostEvent("reward:granted", {
          source: String(opts.source || "unknown"),
          sourceId: String(opts.sourceId || ""),
          biomeId: String(opts.biomeId || getActiveBiomeId() || ""),
          entries: granted.map((g) => ({
            id: g.id,
            kind: g.kind,
            level: g.level,
            qty: g.qty,
            isNewRecipe: g.isNewRecipe,
          })),
        });
        if (!opts.silent) {
          const toastHtml = formatRewardToast(granted);
          if (toastHtml) showToast(toastHtml, { html: true });
        }
      }
      return granted;
    }

    function getBiomeConfig(biomeId, cfg = null) {
      const c = cfg || getConfig();
      const bid = String(biomeId || getActiveBiomeId() || "").trim();
      const ov = (bid && c.biomes.overrides[bid] && typeof c.biomes.overrides[bid] === "object")
        ? c.biomes.overrides[bid]
        : {};
      return {
        enabled: ov.enabled !== undefined ? Boolean(ov.enabled) : true,
        mobChanceMultiplier: clamp(Number(ov.mobChanceMultiplier ?? 1.0), 0, 3),
        missionCount: clamp(Math.floor(Number(ov.missionCount ?? c.biomes.defaultMissionCount)) || c.biomes.defaultMissionCount, 1, 20),
      };
    }

    function grantMobReward(actorId, effActor = null, opts = {}) {
      const cfg = getConfig();
      if (!cfg.enabled || !cfg.mobs.enabled) return [];

      const aid = String(actorId || "").trim();
      const biomeId = String(opts.biomeId || getActiveBiomeId() || "").trim();
      const biomeCfg = getBiomeConfig(biomeId, cfg);
      if (!biomeCfg.enabled) return [];

      const arch = effActor || (aid ? getActorArchetype(aid) : null);
      const ov = (aid && cfg.mobs.overrides[aid] && typeof cfg.mobs.overrides[aid] === "object")
        ? cfg.mobs.overrides[aid]
        : {};
      if (ov.enabled === false) return [];

      let baseChance = cfg.mobs.defaultChance;
      if (cfg.mobs.useActorLootChance && arch && arch.lootChance !== undefined) {
        baseChance = Number(arch.lootChance);
      }
      if (ov.chance !== undefined) baseChance = Number(ov.chance);
      const chance = clamp(baseChance * biomeCfg.mobChanceMultiplier, 0, 1);

      const count = clamp(Math.floor(Number(ov.count ?? cfg.mobs.defaultCount)) || 1, 1, 20);
      const mode = String(ov.mode || "craft_level");
      const fixedElementId = String(ov.fixedElementId || "").trim();
      const levelOffset = Math.floor(Number(ov.levelOffset || 0));

      const shouldDrop = opts.dropOnMap !== false && !opts.immediate && Boolean(worldEntities && typeof worldEntities.spawn === "function");
      const baseAngle = Math.random() * Math.PI * 2;
      const rollMain = Math.random() <= chance;

      let bonusEl = null;
      if (cfg.mobs.allowSpecificActorBonusLoot && arch && mode !== "fixed") {
        const lootRef = String(arch.lootElementId || "").trim();
        const elementsById = getElementsById();
        if (lootRef && !lootRef.startsWith("#") && elementsById.has(lootRef)) {
          const spChance = clamp(Number(arch.lootChance ?? 0.5), 0, 1);
          if (Math.random() <= spChance) {
            bonusEl = elementsById.get(lootRef) || null;
          }
        }
      }

      const totalDrops = (rollMain ? count : 0) + (bonusEl ? 1 : 0);
      const allGranted = [];
      if (rollMain) {
        const res = grantCraftLevelReward({
          count,
          mode,
          fixedElementId,
          levelOffset,
          source: "mob",
          sourceId: aid,
          biomeId,
          x: opts.x,
          y: opts.y,
          baseAngle,
          dropOffset: 0,
          dropTotal: Math.max(1, totalDrops),
          dropOnMap: opts.dropOnMap,
          immediate: opts.immediate,
          silent: Boolean(opts.silent),
        });
        allGranted.push(...res);
      }

      // Préserve les loots spécifiques nommés sur un acteur (utile pour les quêtes de scénarios)
      if (bonusEl) {
        if (shouldDrop) {
          const dropBonus = spawnRewardDrop(bonusEl, {
            qty: 1,
            forceItem: true,
            x: opts.x,
            y: opts.y,
            dropIndex: allGranted.length,
            dropTotal: Math.max(1, totalDrops),
            baseAngle,
            source: "mob_bonus",
            sourceId: aid,
            biomeId,
            silent: Boolean(opts.silent),
          });
          if (dropBonus) allGranted.push(dropBonus);
        } else {
          addItem(bonusEl.id, 1);
          if (!opts.silent && allGranted.length === 0) {
            showToast(`✨ Butin : +1 ${formatElementInlineHtml(bonusEl, 18)}`, { html: true });
          }
          markAutosaveDirty();
          renderShipUI();
          syncUnlockedExtensions(false);
        }
      }

      return allGranted;
    }

    function resolveMiniGDDef(targetKey, basePath = "") {
      const man = getMiniGDManifest();
      const games = Array.isArray(man?.games) ? man.games : [];
      const k = String(targetKey || "").trim();
      const bp = String(basePath || "").trim();
      return games.find((g) => g && (g.path === k || g.path === bp || g.id === k || g.id === bp)) || null;
    }

    function grantMiniGameReward(targetKey, result = {}) {
      const cfg = getConfig();
      if (!cfg.enabled || !cfg.minigames.enabled) return [];

      const rawKey = String(targetKey || "").trim();
      const basePath = String(result.basePath || rawKey.split("#")[0] || "").trim();
      const def = resolveMiniGDDef(rawKey, basePath);
      const ovs = cfg.minigames.overrides;
      const ov = (ovs[rawKey] && typeof ovs[rawKey] === "object") ? ovs[rawKey]
        : ((basePath && ovs[basePath] && typeof ovs[basePath] === "object") ? ovs[basePath]
          : ((def && def.id && ovs[def.id] && typeof ovs[def.id] === "object") ? ovs[def.id] : {}));

      if (ov.enabled === false) return [];

      const won = Boolean(result.won);
      const score = Number(result.score || 0);
      const isFirstWin = Boolean(result.isFirstWin);
      const defMinScore = Number(def?.rewards?.minScoreForReward ?? cfg.minigames.minScoreForReward);
      const minScore = Math.max(0, Number(ov.minScoreForReward ?? defMinScore) || 0);
      const mode = String(ov.mode || "craft_level");
      const fixedElementId = String(ov.fixedElementId || "").trim();
      const levelOffset = Math.floor(Number(ov.levelOffset || 0));

      if (won) {
        if (minScore > 0 && score < minScore) return [];
        const winChance = clamp(Number(ov.winChance ?? cfg.minigames.defaultWinChance), 0, 1);
        if (Math.random() > winChance) return [];
        const winCount = clamp(Math.floor(Number(ov.winCount ?? cfg.minigames.defaultWinCount)) || 1, 1, 20);
        const firstBonus = isFirstWin ? clamp(Math.floor(Number(ov.firstWinBonus ?? cfg.minigames.defaultFirstWinBonus)) || 0, 0, 20) : 0;
        return grantCraftLevelReward({
          count: winCount + firstBonus,
          mode,
          fixedElementId,
          levelOffset,
          source: "minigame",
          sourceId: basePath || rawKey,
          biomeId: String(result.biomeId || getActiveBiomeId() || ""),
        });
      }

      const rewardOnDefeat = ov.rewardOnDefeat !== undefined ? Boolean(ov.rewardOnDefeat) : cfg.minigames.rewardOnDefeat;
      if (!rewardOnDefeat) return [];
      const defeatChance = clamp(Number(ov.defeatChance ?? cfg.minigames.defeatChance), 0, 1);
      if (Math.random() > defeatChance) return [];
      return grantCraftLevelReward({
        count: 1,
        mode,
        fixedElementId,
        levelOffset,
        source: "minigame_defeat",
        sourceId: basePath || rawKey,
        biomeId: String(result.biomeId || getActiveBiomeId() || ""),
      });
    }

    function grantBiomeMissionReward(biomeId, requestedCount = null, opts = {}) {
      const cfg = getConfig();
      if (!cfg.enabled || !cfg.biomes.enabled) return [];
      const bid = String(biomeId || getActiveBiomeId() || "").trim();
      const biomeCfg = getBiomeConfig(bid, cfg);
      if (!biomeCfg.enabled) return [];

      const count = clamp(Math.floor(Number(
        (requestedCount !== null && requestedCount !== undefined) ? requestedCount : biomeCfg.missionCount
      )) || biomeCfg.missionCount, 1, 20);

      const entries = grantCraftLevelReward({
        count,
        mode: "craft_level",
        source: "biome_mission",
        sourceId: bid,
        biomeId: bid,
        dropOnMap: opts.dropOnMap,
        immediate: Boolean(opts.immediate),
        x: opts.x,
        y: opts.y,
        silent: Boolean(opts.silent),
      });
      return entries.map((g) => ({
        id: g.id,
        name: g.name,
        icon: g.icon,
        kind: g.kind,
        level: g.level,
      }));
    }

    function pickBaseElementForLoot() {
      const cfg = getConfig();
      const elementsList = getElementsList();
      const elementsById = getElementsById();
      if (!Array.isArray(elementsList) || elementsList.length === 0) return null;

      const basePool = elementsList.filter((el) => el && el.id && !isCraftableElement(el, cfg));
      if (basePool.length === 0) return null;

      const crafted = getCrafted();
      const unlockedRecipes = getUnlockedRecipes();
      const neededIds = new Set();
      for (const id of unlockedRecipes) {
        if (crafted.has(id)) continue;
        const targetEl = elementsById.get(id);
        if (!targetEl || !Array.isArray(targetEl.recipe)) continue;
        for (const ingId of targetEl.recipe) {
          const ingEl = elementsById.get(String(ingId || ""));
          if (ingEl && !isCraftableElement(ingEl, cfg)) {
            neededIds.add(ingEl.id);
          }
        }
      }

      if (neededIds.size > 0) {
        const neededPool = basePool.filter((el) => neededIds.has(el.id));
        if (neededPool.length > 0 && Math.random() < 0.72) {
          return neededPool[Math.floor(Math.random() * neededPool.length)];
        }
      }

      return basePool[Math.floor(Math.random() * basePool.length)] || null;
    }

    function grantActivityLoot(opts = {}) {
      const cfg = getConfig();
      if (!cfg.enabled) return [];

      const count = clamp(Math.floor(Number(opts.count ?? 1)) || 1, 1, 10);
      const biomeId = String(opts.biomeId || getActiveBiomeId() || "").trim();
      const source = String(opts.source || "activity");
      const sourceId = String(opts.sourceId || biomeId || "");
      const immediate = Boolean(opts.immediate);
      const dropOnMap = opts.dropOnMap !== false && !immediate;
      const shouldDrop = dropOnMap && Boolean(worldEntities && typeof worldEntities.spawn === "function");
      const silent = Boolean(opts.silent);
      const baseElementChance = clamp(Number(opts.baseElementChance ?? 0.4), 0, 1);
      const baseAngle = Number.isFinite(Number(opts.baseAngle)) ? Number(opts.baseAngle) : (Math.random() * Math.PI * 2);

      const granted = [];
      const curCraftLvl = getCurrentCraftLevel();

      for (let i = 0; i < count; i++) {
        const wantBase = curCraftLvl === null || Math.random() < baseElementChance;
        if (wantBase) {
          const baseEl = pickBaseElementForLoot();
          if (baseEl) {
            const entry = shouldDrop
              ? spawnRewardDrop(baseEl, {
                  qty: 1,
                  forceItem: true,
                  emitCollected: true,
                  x: opts.x,
                  y: opts.y,
                  dropIndex: i,
                  dropTotal: count,
                  baseAngle,
                  source,
                  sourceId,
                  biomeId,
                  silent,
                })
              : finalizeSingleGrant(baseEl, {
                  qty: 1,
                  forceItem: true,
                  emitCollected: true,
                  x: opts.x,
                  y: opts.y,
                  source,
                  sourceId,
                  biomeId,
                  silent,
                });
            if (entry) {
              granted.push(entry);
              continue;
            }
          }
        }

        const res = grantCraftLevelReward({
          count: 1,
          mode: "craft_level",
          source,
          sourceId,
          biomeId,
          x: opts.x,
          y: opts.y,
          baseAngle,
          dropOffset: i,
          dropTotal: count,
          dropOnMap,
          immediate,
          silent,
        });
        if (Array.isArray(res) && res.length > 0) {
          granted.push(...res);
        }
      }

      return granted.map((g) => ({
        id: g.id,
        name: g.name,
        icon: g.icon,
        kind: g.kind,
        level: g.level,
        qty: g.qty,
        isNewRecipe: Boolean(g.isNewRecipe),
      }));
    }

    function createActivityLootTracker(opts = {}) {
      const source = String(opts.source || "activity");
      const sourceId = String(opts.sourceId || "");
      const defaultBiomeId = String(opts.biomeId || getActiveBiomeId() || "");
      const threshold = Math.max(10, Number(opts.threshold ?? 100) || 100);
      const timeRate = Math.max(0, Number(opts.timeRate ?? 2.0) || 0);
      const minIntervalSec = Math.max(1, Number(opts.minIntervalSec ?? 20) || 20);
      const idleTimeoutSec = Math.max(2, Number(opts.idleTimeoutSec ?? 30) || 30);
      const dropOnMap = opts.dropOnMap !== false;
      const immediate = Boolean(opts.immediate);
      const maxTriggers = Math.max(0, Math.floor(Number(opts.maxTriggers ?? 0) || 0));
      const baseElementChance = clamp(Number(opts.baseElementChance ?? 0.4), 0, 1);
      const onGrant = typeof opts.onGrant === "function" ? opts.onGrant : null;

      let progress = 0;
      let cooldown = 0;
      let idleSec = 0;
      let activeSec = 0;
      let triggers = 0;
      let hasActivity = false;

      function touch() {
        idleSec = 0;
        hasActivity = true;
      }

      function tryTrigger(triggerOpts = {}) {
        if (progress < threshold || cooldown > 0) return [];
        if (maxTriggers > 0 && triggers >= maxTriggers) return [];

        progress = Math.min(threshold * 0.5, Math.max(0, progress - threshold));
        cooldown = minIntervalSec;
        triggers += 1;

        const entries = grantActivityLoot({
          count: Math.max(1, Math.floor(Number(triggerOpts.count ?? 1) || 1)),
          biomeId: String(triggerOpts.biomeId || defaultBiomeId || getActiveBiomeId() || ""),
          source,
          sourceId,
          x: triggerOpts.x !== undefined ? triggerOpts.x : opts.x,
          y: triggerOpts.y !== undefined ? triggerOpts.y : opts.y,
          dropOnMap: triggerOpts.dropOnMap !== undefined ? triggerOpts.dropOnMap : dropOnMap,
          immediate: triggerOpts.immediate !== undefined ? triggerOpts.immediate : immediate,
          silent: Boolean(triggerOpts.silent !== undefined ? triggerOpts.silent : opts.silent),
          baseElementChance,
        });

        if (onGrant && entries.length > 0) {
          try { onGrant(entries, triggerOpts); } catch (_e) {}
        }
        return entries;
      }

      function recordAction(weight = 20, actionOpts = {}) {
        touch();
        progress += Math.max(0, Number(weight) || 0);
        return tryTrigger(actionOpts);
      }

      function tick(dt, tickOpts = {}) {
        const step = clamp(Number(dt) || 0, 0, 0.5);
        if (step <= 0) return [];
        cooldown = Math.max(0, cooldown - step);
        if (tickOpts.paused) return [];

        if (tickOpts.moved || tickOpts.activeInput) {
          touch();
        }
        idleSec += step;
        if (hasActivity && idleSec <= idleTimeoutSec) {
          activeSec += step;
          progress += step * timeRate;
        }
        return tryTrigger(tickOpts);
      }

      function reset() {
        progress = 0;
        cooldown = 0;
        idleSec = 0;
        activeSec = 0;
        triggers = 0;
        hasActivity = false;
      }

      function getState() {
        return {
          progress,
          threshold,
          cooldown,
          idleSec,
          activeSec,
          triggers,
          hasActivity,
        };
      }

      return {
        touch,
        recordAction,
        tick,
        tryTrigger,
        reset,
        getState,
      };
    }

    function onElementCrafted(elementId, opts = {}) {
      const el = getElementsById().get(String(elementId || ""));
      if (!el) return { levelCompleted: null, nextLevel: getCurrentCraftLevel() };
      const cfg = getConfig();
      if (!isCraftableElement(el, cfg)) {
        return { levelCompleted: null, nextLevel: getCurrentCraftLevel() };
      }
      const lvl = Math.floor(Number(el.level) || 2);
      const map = getCraftLevelsMap();
      const prog = getLevelProgress(lvl, map);
      const wasAlreadyComplete = Boolean(opts.wasAlreadyCrafted);
      if (!wasAlreadyComplete && prog.complete && cfg.progression.advanceOnLevelComplete) {
        const nextLevel = getCurrentCraftLevel(map);
        emitHostEvent("reward:level_up", { completedLevel: lvl, nextLevel });
        if (!opts.silent) {
          if (nextLevel !== null && nextLevel > lvl) {
            showToast(`🎉 Niveau ${lvl} complété ! Les récompenses passent au Niveau ${nextLevel} !`);
          } else {
            showToast(`🏆 Niveau ${lvl} complété ! Toutes les recettes assemblables sont débloquées !`);
          }
        }
        return { levelCompleted: lvl, nextLevel };
      }
      return { levelCompleted: null, nextLevel: getCurrentCraftLevel(map) };
    }

    return {
      getConfig,
      isCraftableElement,
      getCraftLevelsMap,
      getLevelProgress,
      getCurrentCraftLevel,
      getProgressSummary,
      grantCraftLevelReward,
      grantMobReward,
      grantMiniGameReward,
      grantBiomeMissionReward,
      grantActivityLoot,
      createActivityLootTracker,
      spawnRewardDrop,
      onElementCrafted,
      clearVisualCaches: () => { dropIconCanvasCache.clear(); },
    };
  };
})();
