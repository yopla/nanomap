// Gestionnaire de sauvegardes multi-slots (localStorage, validation, migration, import/export & UI).
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createSavesManager = function createSavesManager(app) {
    const { consts, dom, data, state, world, api } = app;
    const {
      SAVE_VERSION = 1,
      SAVE_KEY_PREFIX,
      SAVE_LAST_KEY,
      LAST_SCENARIO_KEY,
      BOOT_SCENARIO_ID,
      DEFAULT_SLOTS = ["slot_1", "slot_2", "slot_3"],
      ID_ALIASES = {},
      pairKey,
    } = consts;
    const { hintEl, savesInfoEl, savesFeedbackEl, savesListEl } = dom;
    const {
      inventory,
      discovered,
      crafted,
      unlockedRecipes,
      failedRecipes,
      extensionStates,
      unlockedBiomes,
      lockedBiomes,
      campaignFlags,
      campaignStats,
      minigdResults,
      biomeStates,
      discoveredAnchorsByBiome,
      collectedChunks,
      collectedChunkOrder,
      pinnedChunks,
      chunks,
      elementsById,
      alien,
      cam,
    } = world;

    let savesFeedbackTimer = null;
    let lastQuotaWarnMs = 0;
    const LEGACY_BIOME_KEY_RE = /^assemblage_(donjon_folklore|astropark|titanosaure_ftl|jurassik_tactics|dinopok)_v1_(\d+)$/;
    const BACKUP_KEY_RE = /^assemblage_save_v1_.*_bak$/;

    function getGameVersion() {
      const el = document.getElementById("version-badge");
      const txt = el ? el.textContent.trim() : "";
      return txt.replace(/^v/i, "") || "0.1.0";
    }

    function mapToPlainObj(m) {
      const out = {};
      for (const [k, v] of m.entries()) out[k] = v;
      return out;
    }

    function computeContentHash() {
      const elementsList = state.elementsList;
      const biomes = state.biomes;
      const elementsData = data.elementsData;
      const elIds = elementsList.map(e => String(e?.id || "")).sort();
      const bParts = biomes.map(b => `${b?.id || ""}:${Number(b?.worldSeed ?? 4242) | 0}`).sort();
      const raw = `v${Number(elementsData?.version || 1)}|el:${elIds.join(",")}|b:${bParts.join(",")}`;
      let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
      for (let i = 0; i < raw.length; i++) {
        const ch = raw.charCodeAt(i);
        h1 = Math.imul(h1 ^ ch, 2654435761);
        h2 = Math.imul(h2 ^ ch, 1597334677);
      }
      h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
      h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
      return ((h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0"));
    }

    function defaultSlotName(slotId) {
      return slotId.startsWith("slot_") ? `Partie ${slotId.slice(5)}` : `Partie ${slotId}`;
    }

    function storageGet(k) {
      try { return window.localStorage.getItem(k); } catch { return null; }
    }
    function storageRemove(k) {
      try { window.localStorage.removeItem(k); return true; } catch { return false; }
    }
    function isQuotaError(err) {
      if (!err) return false;
      const name = String(err.name || "");
      const code = Number(err.code || 0);
      return name === "QuotaExceededError" || name === "NS_ERROR_DOM_QUOTA_REACHED" || code === 22 || code === 1014;
    }
    function collectReferencedBiomeSeeds() {
      const seeds = new Set();
      try {
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (!k || !k.startsWith("assemblage_save_v1_") || k.endsWith("_bak")) continue;
          const raw = window.localStorage.getItem(k);
          if (!raw) continue;
          try {
            const parsed = JSON.parse(raw);
            const bs = parsed && parsed.world && parsed.world.biome_seeds;
            if (bs && typeof bs === "object") {
              for (const val of Object.values(bs)) {
                const n = Math.floor(Number(val));
                if (Number.isFinite(n) && n > 0) seeds.add(String(n));
              }
            }
          } catch {}
        }
      } catch {}
      if (Array.isArray(state.biomes)) {
        for (const b of state.biomes) {
          const n = Math.floor(Number(b?.worldSeed));
          if (Number.isFinite(n) && n > 0) seeds.add(String(n));
        }
      }
      return seeds;
    }
    function purgeOrphanedLegacyBiomeKeys(purgeAll = false) {
      let removed = 0;
      try {
        const keepSeeds = purgeAll ? null : collectReferencedBiomeSeeds();
        const toDelete = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (!k) continue;
          const m = LEGACY_BIOME_KEY_RE.exec(k);
          if (m && (purgeAll || !keepSeeds.has(m[2]))) {
            toDelete.push(k);
          }
        }
        for (const k of toDelete) {
          window.localStorage.removeItem(k);
          removed++;
        }
      } catch {}
      return removed;
    }
    function purgeAllBackupKeys() {
      let removed = 0;
      try {
        const toDelete = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && BACKUP_KEY_RE.test(k)) toDelete.push(k);
        }
        for (const k of toDelete) {
          window.localStorage.removeItem(k);
          removed++;
        }
      } catch {}
      return removed;
    }
    function storageSetDetailed(k, v, allowRecovery = true) {
      try {
        window.localStorage.setItem(k, v);
        return { ok: true, quotaExceeded: false };
      } catch (err) {
        const quotaExceeded = isQuotaError(err);
        if (quotaExceeded && allowRecovery) {
          const freed = purgeAllBackupKeys() + purgeOrphanedLegacyBiomeKeys(true);
          if (freed > 0) {
            try {
              window.localStorage.setItem(k, v);
              return { ok: true, quotaExceeded: false, recovered: true };
            } catch (err2) {
              return { ok: false, quotaExceeded: isQuotaError(err2) || quotaExceeded };
            }
          }
        }
        return { ok: false, quotaExceeded };
      }
    }
    function storageSet(k, v) {
      return storageSetDetailed(k, v, true).ok;
    }

    function buildSavePayload(slotId) {
      const activeGen = (typeof api.getActiveBiomeGenerator === "function") ? api.getActiveBiomeGenerator() : null;
      if (activeGen && typeof activeGen.flushState === "function") {
        try { activeGen.flushState(); } catch (_e) {}
      }
      const nowIso = new Date().toISOString();
      const snap = state.p2pSoloSnapshot;
      const biomes = state.biomes;
      const elementsData = data.elementsData;
      const elementsList = state.elementsList;
      const activeBiomeId = state.activeBiomeId;
      const biomeSeeds = {};
      if (snap && snap.biomeSeeds) {
        Object.assign(biomeSeeds, snap.biomeSeeds);
      } else {
        for (const b of biomes) {
          if (b && b.id) biomeSeeds[b.id] = Number(b.worldSeed ?? 4242) | 0;
        }
      }
      const invObj = {};
      const saveInvMap = inventory;
      const saveDiscSet = discovered;
      const saveCraftedSet = crafted;
      const saveRecipesSet = unlockedRecipes;
      const saveFailedSet = failedRecipes;
      for (const [id, qty] of saveInvMap.entries()) {
        if (qty > 0) invObj[id] = qty;
      }
      const chunksLru = (snap && Array.isArray(snap.collectedChunks)) ? snap.collectedChunks : api.exportCollectedChunksLRU();
      const saveBiomeId = (snap && snap.activeBiomeId) ? snap.activeBiomeId : activeBiomeId;
      const savePosX = (snap && Number.isFinite(snap.playerX)) ? snap.playerX : alien.x;
      const savePosY = (snap && Number.isFinite(snap.playerY)) ? snap.playerY : alien.y;
      const roundedShipByBiome = {};
      if (state.shipPosByBiome && typeof state.shipPosByBiome === "object") {
        for (const [bid, pos] of Object.entries(state.shipPosByBiome)) {
          if (pos && Number.isFinite(Number(pos.x)) && Number.isFinite(Number(pos.y))) {
            roundedShipByBiome[bid] = {
              x: Math.round(Number(pos.x) * 10) / 10,
              y: Math.round(Number(pos.y) * 10) / 10,
            };
          }
        }
      }
      const biomeStatesObj = biomeStates ? mapToPlainObj(biomeStates) : {};
      return {
        meta: {
          save_version: SAVE_VERSION,
          game_version: getGameVersion(),
          scenario_id: String(BOOT_SCENARIO_ID || "base"),
          elements_db_version: Number(elementsData?.version || 1),
          content_hash: computeContentHash(),
          slot_id: slotId,
          slot_name: defaultSlotName(slotId),
          created_at: state.currentSlotCreatedAt || nowIso,
          updated_at: nowIso,
          play_time_sec: Math.max(0, Math.round(state.playTimeSec)),
          summary: {
            biome_id: saveBiomeId,
            discovered_count: saveDiscSet.size,
            total_count: elementsList.length,
            collected_chunks_count: chunksLru.length,
            extensions_count: Array.from(extensionStates.values()).filter(s => s && s.unlocked).length,
          },
        },
        player: {
          position: { x: Math.round(savePosX * 10) / 10, y: Math.round(savePosY * 10) / 10 },
          facing_angle: Math.round(alien.facing * 1000) / 1000,
          distance_traveled: Math.round(Math.max(0, alien.distance) * 10) / 10,
          hint_dismissed: state.hintDismissed,
        },
        world: {
          active_biome_id: saveBiomeId,
          biome_seeds: biomeSeeds,
          biome_states: biomeStatesObj,
          collected_chunks: chunksLru,
          ship_position: {
            x: Math.round(Number(world.ship?.x || 0) * 10) / 10,
            y: Math.round(Number(world.ship?.y || 0) * 10) / 10,
          },
          ship_positions_by_biome: roundedShipByBiome,
        },
        progress: {
          inventory: invObj,
          discovered: Array.from(saveDiscSet).sort(),
          crafted: saveCraftedSet ? Array.from(saveCraftedSet).sort() : [],
          unlocked_recipes: saveRecipesSet ? Array.from(saveRecipesSet).sort() : [],
          failed_recipes: Array.from(saveFailedSet).sort(),
          extensions: api.exportExtensionStatesObj(),
          unlocked_biomes: Array.from(unlockedBiomes).sort(),
          locked_biomes: Array.from(lockedBiomes).sort(),
          flags: mapToPlainObj(campaignFlags),
          stats: mapToPlainObj(campaignStats),
          minigd: mapToPlainObj(minigdResults),
          actor_kills: mapToPlainObj(world.actorKillsById),
          discovered_anchors: api.exportDiscoveredAnchorsObj(),
        },
      };
    }

    function validateAndPrepareSave(rawData) {
      const warnings = [];
      const errors = [];
      if (!rawData || typeof rawData !== "object" || !rawData.meta || !rawData.player || !rawData.world || !rawData.progress) {
        errors.push("Structure de sauvegarde incomplète ou corrompue.");
        return { status: "invalid", data: null, warnings, errors, needsResave: false };
      }
      const savePayload = JSON.parse(JSON.stringify(rawData));
      const saveVer = Number(savePayload.meta.save_version || 0);
      let migrated = false;
      if (saveVer <= 0) {
        errors.push(`Version de sauvegarde invalide (${saveVer}).`);
        return { status: "invalid", data: null, warnings, errors, needsResave: false };
      }
      if (saveVer > SAVE_VERSION) {
        errors.push(`Sauvegarde d'une version plus récente (v${saveVer} > v${SAVE_VERSION}).`);
        return { status: "invalid", data: null, warnings, errors, needsResave: false };
      }
      if (saveVer < SAVE_VERSION) {
        savePayload.meta.save_version = SAVE_VERSION;
        migrated = true;
        warnings.push(`Format migré de v${saveVer} vers v${SAVE_VERSION}.`);
      }

      const biomes = state.biomes;
      const maxCollectedChunks = state.maxCollectedChunks;
      const currentScenarioId = String(BOOT_SCENARIO_ID || "base");
      const savedScenarioId = String(savePayload.meta.scenario_id || "").trim();
      let scenarioMismatch = false;
      if (savedScenarioId && savedScenarioId !== currentScenarioId) {
        scenarioMismatch = true;
        warnings.push(`Sauvegarde issue du scénario « ${savedScenarioId} » (scénario actif : « ${currentScenarioId} »).`);
      }
      savePayload.meta.scenario_id = currentScenarioId;
      const hashChanged = Boolean(savePayload.meta.content_hash && savePayload.meta.content_hash !== computeContentHash());
      const biomeMap = new Map();
      for (const b of biomes) if (b && b.id) biomeMap.set(b.id, b);
      const firstBiomeId = biomes[0]?.id || "plaine_astrale";
      const origBiomeId = String(savePayload.world.active_biome_id || firstBiomeId);
      let biomeMissing = false;
      if (!biomeMap.has(origBiomeId)) {
        biomeMissing = true;
        warnings.push(`Biome « ${origBiomeId} » disparu : retour sur « ${firstBiomeId} ».`);
        savePayload.world.active_biome_id = firstBiomeId;
        savePayload.player.position = { x: 115, y: 70 };
      }

      const savedSeeds = (savePayload.world.biome_seeds && typeof savePayload.world.biome_seeds === "object") ? savePayload.world.biome_seeds : {};
      const cleanSeeds = {};
      for (const [bid, b] of biomeMap.entries()) {
        if (bid in savedSeeds && Number.isFinite(Number(savedSeeds[bid]))) {
          cleanSeeds[bid] = Math.floor(Number(savedSeeds[bid]));
        } else {
          cleanSeeds[bid] = Math.floor(Number(b.worldSeed ?? 4242));
        }
      }
      savePayload.world.biome_seeds = cleanSeeds;

      const cleanChunks = [];
      if (Array.isArray(savePayload.world.collected_chunks) && maxCollectedChunks > 0) {
        for (const entry of savePayload.world.collected_chunks) {
          if (!Array.isArray(entry) || entry.length !== 4) continue;
          const bid = String(entry[0] || "");
          if (!biomeMap.has(bid)) continue;
          const mask = (Number(entry[3]) | 0) & 0x7FFFFFFF;
          if (mask > 0) cleanChunks.push([bid, Number(entry[1]) | 0, Number(entry[2]) | 0, mask]);
        }
      }
      savePayload.world.collected_chunks = cleanChunks.slice(-maxCollectedChunks);

      const cleanInv = {};
      const removedInv = [];
      if (savePayload.progress.inventory && typeof savePayload.progress.inventory === "object") {
        for (const [rawId, rawQty] of Object.entries(savePayload.progress.inventory)) {
          const id = ID_ALIASES[rawId] || rawId;
          const qty = Math.floor(Number(rawQty) || 0);
          if (qty <= 0) continue;
          if (elementsById.has(id)) cleanInv[id] = (cleanInv[id] || 0) + qty;
          else removedInv.push(id);
        }
      }
      const cleanDiscSet = new Set();
      const removedDisc = [];
      if (Array.isArray(savePayload.progress.discovered)) {
        for (const rawId of savePayload.progress.discovered) {
          const id = ID_ALIASES[rawId] || String(rawId);
          if (elementsById.has(id)) cleanDiscSet.add(id);
          else if (!removedDisc.includes(id)) removedDisc.push(id);
        }
      }
      for (const id of Object.keys(cleanInv)) cleanDiscSet.add(id);
      if (removedInv.length > 0) warnings.push(`${removedInv.length} élément(s) obsolète(s) retiré(s) de l'inventaire.`);
      if (removedDisc.length > 0) warnings.push(`${removedDisc.length} découverte(s) obsolète(s) retirée(s).`);

      savePayload.progress.inventory = cleanInv;
      savePayload.progress.discovered = Array.from(cleanDiscSet).sort();
      const cleanCraftedSet = new Set();
      if (Array.isArray(savePayload.progress.crafted)) {
        for (const rawId of savePayload.progress.crafted) {
          const id = ID_ALIASES[rawId] || String(rawId);
          if (elementsById.has(id)) cleanCraftedSet.add(id);
        }
      } else {
        // Migration d'une sauvegarde antérieure : considère les éléments craftables déjà découverts comme craftés
        for (const id of cleanDiscSet) {
          const el = elementsById.get(id);
          if (el && Number(el.level) >= 2 && Array.isArray(el.recipe) && el.recipe.length >= 2) {
            cleanCraftedSet.add(id);
          }
        }
      }
      const cleanRecipesSet = new Set();
      if (Array.isArray(savePayload.progress.unlocked_recipes)) {
        for (const rawId of savePayload.progress.unlocked_recipes) {
          const id = ID_ALIASES[rawId] || String(rawId);
          if (elementsById.has(id) && !cleanCraftedSet.has(id)) cleanRecipesSet.add(id);
        }
      }
      savePayload.progress.crafted = Array.from(cleanCraftedSet).sort();
      savePayload.progress.unlocked_recipes = Array.from(cleanRecipesSet).sort();
      const cleanFailedSet = new Set();
      if (Array.isArray(savePayload.progress.failed_recipes)) {
        for (const rawPair of savePayload.progress.failed_recipes) {
          const s = String(rawPair || "").trim();
          const sep = s.indexOf("|");
          if (sep <= 0 || sep >= s.length - 1) continue;
          const rawA = s.slice(0, sep);
          const rawB = s.slice(sep + 1);
          const a = ID_ALIASES[rawA] || rawA;
          const b = ID_ALIASES[rawB] || rawB;
          if (!elementsById.has(a) || !elementsById.has(b)) continue;
          if (api.findRecipeResult(a, b)) continue;
          cleanFailedSet.add(pairKey(a, b));
        }
      }
      savePayload.progress.failed_recipes = Array.from(cleanFailedSet).sort();
      const cleanExts = {};
      if (savePayload.progress.extensions && typeof savePayload.progress.extensions === "object") {
        for (const [fname, st] of Object.entries(savePayload.progress.extensions)) {
          if (!fname || !st || typeof st !== "object") continue;
          cleanExts[String(fname)] = {
            unlocked: Boolean(st.unlocked),
            enabled: st.enabled === undefined ? true : Boolean(st.enabled),
            unlocked_at: String(st.unlocked_at || ""),
            condition_sig: String(st.condition_sig || ""),
            deactivate_sig: String(st.deactivate_sig || ""),
            permanently_disabled: Boolean(st.permanently_disabled),
            manually_locked: Boolean(st.manually_locked),
            state: (st.state && typeof st.state === "object") ? st.state : {},
          };
        }
      }
      savePayload.progress.extensions = cleanExts;
      savePayload.progress.unlocked_biomes = Array.isArray(savePayload.progress.unlocked_biomes)
        ? Array.from(new Set(savePayload.progress.unlocked_biomes.map(String).filter(id => biomeMap.has(id)))).sort()
        : [];
      savePayload.progress.locked_biomes = Array.isArray(savePayload.progress.locked_biomes)
        ? Array.from(new Set(savePayload.progress.locked_biomes.map(String).filter(id => biomeMap.has(id)))).sort()
        : [];
      const cleanDiscAnchors = {};
      if (savePayload.progress.discovered_anchors && typeof savePayload.progress.discovered_anchors === "object" && !Array.isArray(savePayload.progress.discovered_anchors)) {
        for (const [bid, list] of Object.entries(savePayload.progress.discovered_anchors)) {
          if (!biomeMap.has(bid) || !Array.isArray(list)) continue;
          const cleanIds = Array.from(new Set(list.map(x => String(x || "").trim()).filter(Boolean))).sort();
          if (cleanIds.length > 0) cleanDiscAnchors[bid] = cleanIds;
        }
      }
      savePayload.progress.discovered_anchors = cleanDiscAnchors;
      const cleanShipByBiome = {};
      if (savePayload.world.ship_positions_by_biome && typeof savePayload.world.ship_positions_by_biome === "object" && !Array.isArray(savePayload.world.ship_positions_by_biome)) {
        for (const [bid, pos] of Object.entries(savePayload.world.ship_positions_by_biome)) {
          if (!biomeMap.has(bid) || !pos || typeof pos !== "object") continue;
          const sx = Number(pos.x);
          const sy = Number(pos.y);
          if (Number.isFinite(sx) && Number.isFinite(sy)) {
            cleanShipByBiome[bid] = { x: Math.round(sx * 10) / 10, y: Math.round(sy * 10) / 10 };
          }
        }
      }
      savePayload.world.ship_positions_by_biome = cleanShipByBiome;
      const cleanBiomeStates = {};
      if (savePayload.world.biome_states && typeof savePayload.world.biome_states === "object" && !Array.isArray(savePayload.world.biome_states)) {
        for (const [bKey, bVal] of Object.entries(savePayload.world.biome_states)) {
          const k = String(bKey || "").trim();
          if (k && bVal && typeof bVal === "object" && !Array.isArray(bVal)) {
            cleanBiomeStates[k] = bVal;
          }
        }
      }
      savePayload.world.biome_states = cleanBiomeStates;
      savePayload.progress.flags = (savePayload.progress.flags && typeof savePayload.progress.flags === "object" && !Array.isArray(savePayload.progress.flags)) ? savePayload.progress.flags : {};
      savePayload.progress.stats = (savePayload.progress.stats && typeof savePayload.progress.stats === "object" && !Array.isArray(savePayload.progress.stats)) ? savePayload.progress.stats : {};
      savePayload.progress.minigd = (savePayload.progress.minigd && typeof savePayload.progress.minigd === "object" && !Array.isArray(savePayload.progress.minigd)) ? savePayload.progress.minigd : {};
      savePayload.progress.actor_kills = (savePayload.progress.actor_kills && typeof savePayload.progress.actor_kills === "object" && !Array.isArray(savePayload.progress.actor_kills)) ? savePayload.progress.actor_kills : {};

      const px = Number(savePayload.player.position?.x);
      const py = Number(savePayload.player.position?.y);
      savePayload.player.position = (Number.isFinite(px) && Number.isFinite(py)) ? { x: px, y: py } : { x: 115, y: 70 };
      savePayload.player.facing_angle = Number.isFinite(Number(savePayload.player.facing_angle)) ? Number(savePayload.player.facing_angle) : Math.PI * 0.25;
      savePayload.player.distance_traveled = Number.isFinite(Number(savePayload.player.distance_traveled)) ? Math.max(0, Number(savePayload.player.distance_traveled)) : 0;
      savePayload.player.hint_dismissed = Boolean(savePayload.player.hint_dismissed);

      let status = "valid";
      if (removedInv.length > 0 || removedDisc.length > 0 || biomeMissing || scenarioMismatch) status = "partial";
      else if (migrated) status = "migrated";
      return { status, data: savePayload, warnings, errors, needsResave: migrated || status === "partial" || hashChanged, scenarioMismatch };
    }

    function showSaveFeedback(slotId, msg, isOverwrite = false, isError = false) {
      if (savesFeedbackEl) {
        savesFeedbackEl.textContent = msg;
        savesFeedbackEl.classList.remove("overwrite", "error", "show");
        if (isError) savesFeedbackEl.classList.add("error");
        else if (isOverwrite) savesFeedbackEl.classList.add("overwrite");
        if (msg) {
          savesFeedbackEl.classList.add("show");
          savesFeedbackEl.style.opacity = "1";
        }
        clearTimeout(savesFeedbackTimer);
        savesFeedbackTimer = setTimeout(() => {
          if (!savesFeedbackEl) return;
          savesFeedbackEl.style.opacity = "0";
          setTimeout(() => {
            if (savesFeedbackEl && savesFeedbackEl.style.opacity === "0") {
              savesFeedbackEl.classList.remove("show");
            }
          }, 420);
        }, 3000);
      }
      if (slotId && savesListEl) {
        const card = savesListEl.querySelector(`.save-card[data-slot-id="${slotId}"]`);
        if (card) {
          card.classList.remove("flash-overwrite", "flash-new");
          void card.offsetWidth;
          card.classList.add(isOverwrite ? "flash-overwrite" : "flash-new");
        }
      }
    }

    function saveCurrentSlot(silent = false, targetSlotId = "") {
      if (!state.bootSaveLoaded) return;
      const sid = targetSlotId || state.currentSlotId || "slot_1";
      const wasExisting = Boolean(storageGet(SAVE_KEY_PREFIX + sid));
      state.currentSlotId = sid;
      const payload = buildSavePayload(sid);
      state.currentSlotCreatedAt = payload.meta.created_at;
      const slotLabel = payload.meta.slot_name || defaultSlotName(sid);
      const res = storageSetDetailed(SAVE_KEY_PREFIX + sid, JSON.stringify(payload), true);
      if (res.ok) {
        // Une fois la sauvegarde écrite proprement, supprime l'ancien backup _bak pour ne pas doubler le localStorage.
        storageRemove(SAVE_KEY_PREFIX + sid + "_bak");
        storageSet(SAVE_LAST_KEY, sid);
        if (!state.isSwitchingScenario) storageSet(LAST_SCENARIO_KEY, BOOT_SCENARIO_ID);
        state.autosaveDirty = false;
        state.autosaveTimer = 0;
        state.lastSavedPosX = alien.x;
        state.lastSavedPosY = alien.y;
        if (state.shipViewMode === "saves") renderSavesView();
        if (!silent) {
          if (wasExisting) {
            api.showToast(`💾 Sauvegarde « ${slotLabel} » écrasée !`);
            showSaveFeedback(sid, `✅ Sauvegarde « ${slotLabel} » écrasée avec la partie en cours.`, true, false);
          } else {
            api.showToast(`💾 Partie sauvegardée dans « ${slotLabel} » !`);
            showSaveFeedback(sid, `✅ Partie sauvegardée dans « ${slotLabel} ».`, false, false);
          }
        }
      } else {
        const msg = res.quotaExceeded
          ? "⚠️ Stockage local plein : sauvegarde impossible ! Exportez ou supprimez un slot."
          : "❌ Stockage local indisponible ou bloqué.";
        if (!silent) {
          api.showToast(msg);
          showSaveFeedback("", msg, false, true);
        } else {
          const nowMs = Date.now();
          if ((nowMs - lastQuotaWarnMs) >= 30000) {
            lastQuotaWarnMs = nowMs;
            api.showToast(msg);
          }
        }
      }
    }

    function syncIntegratorSeedFromBiomes() {
      const targetId = String(data.gameConfig?.biomeIntegrator?.biomeId || "monde_integre");
      const intBiome = (Array.isArray(state.biomes) ? state.biomes : []).find(
        (b) => b && (b.isIntegrator === true || b.id === targetId || String(b.generator || "").toLowerCase().includes("biome_integrator"))
      );
      if (intBiome && Number.isFinite(Number(intBiome.worldSeed)) && Number(intBiome.worldSeed) > 0) {
        if (data.gameConfig && typeof data.gameConfig.biomeIntegrator === "object" && data.gameConfig.biomeIntegrator !== null) {
          data.gameConfig.biomeIntegrator.seed = Math.floor(Number(intBiome.worldSeed));
        }
      }
      if (window.AssemblageBiomeIntegrator && typeof window.AssemblageBiomeIntegrator.invalidateCache === "function") {
        window.AssemblageBiomeIntegrator.invalidateCache();
      }
    }

    function applySlotBiomeSeeds(seedsObj) {
      if (!seedsObj || typeof seedsObj !== "object") return;
      const nextSeeds = {};
      for (const b of state.biomes) {
        if (b.id in seedsObj && Number.isFinite(Number(seedsObj[b.id]))) {
          const s = Math.floor(Number(seedsObj[b.id]));
          b.worldSeed = s;
          nextSeeds[b.id] = s;
        }
      }
      state.slotBiomeSeeds = nextSeeds;
      syncIntegratorSeedFromBiomes();
    }

    function randomizeBiomeSeeds() {
      const nextSeeds = {};
      for (const b of state.biomes) {
        const s = 1 + Math.floor(Math.random() * 999999);
        b.worldSeed = s;
        nextSeeds[b.id] = s;
      }
      state.slotBiomeSeeds = nextSeeds;
      syncIntegratorSeedFromBiomes();
    }

    function resetAllLoadedBiomeGenerators(opts = {}) {
      const gens = (typeof window !== "undefined" && window.AssemblageBiomeGenerators) || null;
      if (!gens || typeof gens !== "object") return;
      const seen = new Set();
      const resetOpts = Object.assign({ inactive: true }, opts);
      for (const gen of Object.values(gens)) {
        if (!gen || seen.has(gen)) continue;
        seen.add(gen);
        if (typeof gen.reset === "function") {
          try { gen.reset(resetOpts); } catch (_e) {}
        }
      }
    }

    function applySaveObject(parsed, slotId, silentIfValid = false, rawStr = "") {
      const val = validateAndPrepareSave(parsed);
      if (val.status === "invalid") {
        if (!silentIfValid) api.showToast(`❌ Invalide : ${val.errors.join("; ")}`);
        return false;
      }
      if ((val.status === "partial" || val.status === "migrated") && rawStr) {
        storageSetDetailed(SAVE_KEY_PREFIX + slotId + "_bak", rawStr, false);
      }

      const d = val.data;
      const activeSlotId = slotId || "slot_1";
      state.currentSlotId = activeSlotId;
      state.currentSlotCreatedAt = String(d.meta.created_at || "");
      state.playTimeSec = Number(d.meta.play_time_sec || 0);
      inventory.clear();
      for (const [id, qty] of Object.entries(d.progress.inventory)) inventory.set(id, qty);
      discovered.clear();
      for (const id of d.progress.discovered) discovered.add(id);
      if (crafted) {
        crafted.clear();
        if (Array.isArray(d.progress.crafted)) {
          for (const id of d.progress.crafted) crafted.add(id);
        }
      }
      if (unlockedRecipes) {
        unlockedRecipes.clear();
        if (Array.isArray(d.progress.unlocked_recipes)) {
          for (const id of d.progress.unlocked_recipes) unlockedRecipes.add(id);
        }
      }
      failedRecipes.clear();
      if (Array.isArray(d.progress.failed_recipes)) {
        for (const k of d.progress.failed_recipes) failedRecipes.add(String(k));
      }
      api.deactivateAllExtensions();
      api.importExtensionStatesObj(d.progress.extensions || {});
      unlockedBiomes.clear();
      if (Array.isArray(d.progress.unlocked_biomes)) {
        for (const bid of d.progress.unlocked_biomes) unlockedBiomes.add(String(bid));
      }
      lockedBiomes.clear();
      if (Array.isArray(d.progress.locked_biomes)) {
        for (const bid of d.progress.locked_biomes) lockedBiomes.add(String(bid));
      }
      campaignFlags.clear();
      if (d.progress.flags && typeof d.progress.flags === "object") {
        for (const [k, v] of Object.entries(d.progress.flags)) campaignFlags.set(String(k), v);
      }
      campaignStats.clear();
      if (d.progress.stats && typeof d.progress.stats === "object") {
        for (const [k, v] of Object.entries(d.progress.stats)) {
          const n = Number(v);
          if (Number.isFinite(n)) campaignStats.set(String(k), n);
        }
      }
      minigdResults.clear();
      if (d.progress.minigd && typeof d.progress.minigd === "object") {
        for (const [k, v] of Object.entries(d.progress.minigd)) {
          if (v && typeof v === "object") minigdResults.set(String(k), Object.assign({}, v));
        }
      }
      const actorKillsById = world.actorKillsById;
      actorKillsById.clear();
      if (d.progress.actor_kills && typeof d.progress.actor_kills === "object") {
        for (const [k, v] of Object.entries(d.progress.actor_kills)) {
          const n = Math.max(0, Math.floor(Number(v) || 0));
          if (n > 0) actorKillsById.set(String(k), n);
        }
      }
      api.importDiscoveredAnchorsObj(d.progress.discovered_anchors || {});

      const prevGen = api.getActiveBiomeGenerator();
      if (prevGen && typeof prevGen.onUnload === "function") {
        try { prevGen.onUnload(); } catch (_e) {}
      }
      if (biomeStates) {
        biomeStates.clear();
        if (d.world.biome_states && typeof d.world.biome_states === "object") {
          for (const [bKey, bVal] of Object.entries(d.world.biome_states)) {
            if (bKey && bVal && typeof bVal === "object") {
              try { biomeStates.set(String(bKey), JSON.parse(JSON.stringify(bVal))); } catch (_e) {}
            }
          }
        }
      }
      resetAllLoadedBiomeGenerators({ fromSaveLoad: true });
      if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
      applySlotBiomeSeeds(d.world.biome_seeds);
      const savedShipByBiome = {};
      if (d.world.ship_positions_by_biome && typeof d.world.ship_positions_by_biome === "object") {
        for (const [bid, pos] of Object.entries(d.world.ship_positions_by_biome)) {
          if (pos && Number.isFinite(Number(pos.x)) && Number.isFinite(Number(pos.y))) {
            savedShipByBiome[bid] = { x: Number(pos.x), y: Number(pos.y) };
          }
        }
      }
      state.shipPosByBiome = savedShipByBiome;
      if (world.ship) {
        const sp = savedShipByBiome[d.world.active_biome_id] || d.world.ship_position;
        world.ship.x = (sp && Number.isFinite(Number(sp.x))) ? Number(sp.x) : 0;
        world.ship.y = (sp && Number.isFinite(Number(sp.y))) ? Number(sp.y) : 0;
        state.shipPosByBiome[d.world.active_biome_id] = { x: world.ship.x, y: world.ship.y };
      }
      api.applyActiveBiomeParams(d.world.active_biome_id);
      const nextGen = api.getActiveBiomeGenerator();
      if (nextGen && typeof nextGen.reset === "function") {
        try { nextGen.reset({ fromSaveLoad: true }); } catch (_e) {}
      }
      api.importCollectedChunksLRU(d.world.collected_chunks);
      pinnedChunks.clear();
      chunks.clear();
      state.lastCenterKey = "";
      alien.x = d.player.position.x;
      alien.y = d.player.position.y;
      alien.vx = 0;
      alien.vy = 0;
      alien.facing = d.player.facing_angle;
      alien.distance = d.player.distance_traveled;
      cam.x = alien.x;
      cam.y = alien.y;
      state.hintDismissed = Boolean(d.player.hint_dismissed);
      if (d.player.hint_dismissed) hintEl.style.opacity = "0";
      else hintEl.style.opacity = "1";
      api.updateChunks(alien.x, alien.y);

      storageSet(SAVE_LAST_KEY, activeSlotId);
      storageSet(LAST_SCENARIO_KEY, BOOT_SCENARIO_ID);
      state.autosaveDirty = false;
      state.autosaveTimer = 0;
      state.lastSavedPosX = alien.x;
      state.lastSavedPosY = alien.y;
      if (val.needsResave) saveCurrentSlot(true, activeSlotId);
      api.renderShipUI();
      if (state.shipViewMode === "saves") renderSavesView();
      api.syncUnlockedExtensions(true);
      const questSvc = world.hostServicesMap && world.hostServicesMap.get("quests");
      if (questSvc && typeof questSvc.refreshJournalUi === "function") questSvc.refreshJournalUi();

      if (val.status === "partial") api.showToast(`⚠️ Partie chargée avec ${val.warnings.length} ajustement(s)`);
      else if (val.status === "migrated") api.showToast(`🔄 Sauvegarde migrée (${activeSlotId}) !`);
      else if (!silentIfValid) api.showToast(`📂 Partie chargée (${activeSlotId}) !`);
      return true;
    }

    function loadSlot(slotId, silentIfValid = false) {
      const rawStr = storageGet(SAVE_KEY_PREFIX + slotId);
      if (!rawStr) {
        if (!silentIfValid) api.showToast(`❌ Emplacement ${slotId} vide.`);
        return false;
      }
      let parsed = null;
      try { parsed = JSON.parse(rawStr); } catch {
        if (!silentIfValid) api.showToast("❌ Sauvegarde corrompue (JSON invalide).");
        return false;
      }
      return applySaveObject(parsed, slotId, silentIfValid, rawStr);
    }

    function startNewGame(slotId) {
      if (typeof api.resetRuntimeForNewGame === "function") {
        api.resetRuntimeForNewGame();
      }
      state.currentSlotId = slotId;
      state.currentSlotCreatedAt = "";
      state.playTimeSec = 0;
      inventory.clear();
      discovered.clear();
      if (crafted) crafted.clear();
      if (unlockedRecipes) unlockedRecipes.clear();
      failedRecipes.clear();
      api.deactivateAllExtensions();
      extensionStates.clear();
      unlockedBiomes.clear();
      lockedBiomes.clear();
      campaignFlags.clear();
      campaignStats.clear();
      minigdResults.clear();
      world.actorKillsById.clear();
      discoveredAnchorsByBiome.clear();
      if (biomeStates) biomeStates.clear();
      collectedChunks.clear();
      collectedChunkOrder.length = 0;
      pinnedChunks.clear();
      const prevGen = api.getActiveBiomeGenerator();
      if (prevGen && typeof prevGen.onUnload === "function") {
        try { prevGen.onUnload(); } catch (_e) {}
      }
      if (biomeStates) biomeStates.clear();
      resetAllLoadedBiomeGenerators({ fromNewGame: true });
      if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
      randomizeBiomeSeeds();
      purgeOrphanedLegacyBiomeKeys(false);
      state.shipPosByBiome = {};
      if (world.ship) {
        world.ship.x = 0;
        world.ship.y = 0;
      }
      const biomes = state.biomes;
      const startBiome = biomes.find((b) => b && !b.locked) || biomes[0];
      api.applyActiveBiomeParams(startBiome?.id || "plaine_astrale");
      const nextGen = api.getActiveBiomeGenerator();
      if (nextGen && typeof nextGen.reset === "function") {
        try { nextGen.reset({ fromNewGame: true }); } catch (_e) {}
      }
      chunks.clear();
      state.lastCenterKey = "";
      alien.x = 115;
      alien.y = 70;
      alien.vx = 0;
      alien.vy = 0;
      alien.facing = Math.PI * 0.25;
      alien.distance = 0;
      state.targetWorldX = alien.x;
      state.targetWorldY = alien.y;
      state.hasTarget = false;
      cam.x = alien.x;
      cam.y = alien.y;
      api.resetZoomToAlien();
      api.setUseJoystick(false, true);
      if (typeof api.resetSettingsBtnPosition === "function") api.resetSettingsBtnPosition();
      state.hintDismissed = false;
      hintEl.style.opacity = "1";
      state.shipContactLocked = false;
      state.lastSavedPosX = alien.x;
      state.lastSavedPosY = alien.y;
      state.autosaveDirty = false;
      state.autosaveTimer = 0;
      api.updateChunks(alien.x, alien.y);
      if (typeof api.syncBiomeDefaultParallax25D === "function") api.syncBiomeDefaultParallax25D();
      if (typeof api.syncBiomeAudioImmediate === "function") api.syncBiomeAudioImmediate();
      saveCurrentSlot(true, slotId);
      purgeOrphanedLegacyBiomeKeys(false);
      api.renderShipUI();
      if (state.shipViewMode === "saves") renderSavesView();
      if (typeof api.requestPausedRedraw === "function") api.requestPausedRedraw();

      const finishNewGameQuests = () => {
        const questSvc = world.hostServicesMap && world.hostServicesMap.get("quests");
        if (questSvc && typeof questSvc.evaluateAutoStarts === "function") {
          questSvc.evaluateAutoStarts(true);
          if (typeof questSvc.refreshJournalUi === "function") questSvc.refreshJournalUi();
        }
        saveCurrentSlot(true, slotId);
        if (typeof api.requestPausedRedraw === "function") api.requestPausedRedraw();
      };
      const extSyncPromise = api.syncUnlockedExtensions(false);
      if (extSyncPromise && typeof extSyncPromise.then === "function") {
        extSyncPromise.then(finishNewGameQuests, finishNewGameQuests);
      } else {
        finishNewGameQuests();
      }
      api.showToast(`✨ Nouvelle partie démarrée (${slotId}) !`);
    }

    function deleteSlot(slotId) {
      storageRemove(SAVE_KEY_PREFIX + slotId);
      storageRemove(SAVE_KEY_PREFIX + slotId + "_bak");
      purgeOrphanedLegacyBiomeKeys(false);
      renderSavesView();
      api.showToast(`🗑 Sauvegarde supprimée (${slotId})`);
    }

    function exportSaveToFile() {
      const sid = state.currentSlotId || "slot_1";
      const payload = buildSavePayload(sid);
      const jsonStr = JSON.stringify(payload, null, 2);
      const datePart = new Date().toISOString().slice(0, 10);
      const filename = `assemblage_${sid}_${datePart}.json`;
      try {
        const blob = new Blob([jsonStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        api.showToast(`⬇ Sauvegarde exportée (${filename})`);
        showSaveFeedback(sid, `✅ Fichier « ${filename} » téléchargé.`, false, false);
      } catch {
        api.showToast("📋 Téléchargement bloqué : utilisez le transfert texte.");
        openTextTransferModal("export");
      }
    }

    function importSaveFromRawText(rawStr, sourceLabel = "texte collé", skipConfirm = false) {
      const text = String(rawStr || "").trim();
      if (!text) {
        api.showToast("❌ Texte de sauvegarde vide.");
        showSaveFeedback("", "❌ Texte de sauvegarde vide.", false, true);
        return { ok: false, error: "Texte vide." };
      }
      let parsed = null;
      try {
        parsed = JSON.parse(text);
      } catch {
        api.showToast("❌ JSON invalide.");
        showSaveFeedback("", "❌ Le contenu fourni n'est pas un JSON valide.", false, true);
        return { ok: false, error: "JSON invalide." };
      }
      const val = validateAndPrepareSave(parsed);
      if (val.status === "invalid") {
        const errMsg = val.errors.join("; ") || "format non reconnu";
        api.showToast(`❌ Sauvegarde invalide : ${errMsg}`);
        showSaveFeedback("", `❌ Sauvegarde invalide : ${errMsg}`, false, true);
        return { ok: false, error: errMsg };
      }
      const sid = state.currentSlotId || "slot_1";
      const wasExisting = Boolean(storageGet(SAVE_KEY_PREFIX + sid));
      if (!skipConfirm && (wasExisting || val.scenarioMismatch)) {
        const slotLabel = defaultSlotName(sid);
        const extra = val.scenarioMismatch
          ? `\n⚠️ Attention : cette sauvegarde provient d'un autre scénario (« ${parsed?.meta?.scenario_id || "?"} »).`
          : "";
        try {
          if (!window.confirm(`Charger « ${sourceLabel} » dans « ${slotLabel} » ? La sauvegarde actuelle de cet emplacement sera remplacée.${extra}`)) {
            return { ok: false, cancelled: true };
          }
        } catch (_e) {}
      }
      const ok = applySaveObject(parsed, sid, true, text);
      if (ok) {
        saveCurrentSlot(true, sid);
        const msg = val.status === "partial"
          ? `⚠️ « ${sourceLabel} » chargé dans ${sid} (${val.warnings.length} ajustement(s)).`
          : `✅ « ${sourceLabel} » chargé dans ${sid}.`;
        api.showToast(`⬆ Sauvegarde chargée (${sid}) !`);
        showSaveFeedback(sid, msg, wasExisting, false);
        return { ok: true, warnings: val.warnings };
      }
      return { ok: false, error: "Échec du chargement." };
    }

    function importSaveFromFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        importSaveFromRawText(String(reader.result || ""), file.name || "fichier", false);
      };
      reader.onerror = () => {
        api.showToast("❌ Erreur lors de la lecture du fichier.");
        showSaveFeedback("", "❌ Erreur lors de la lecture du fichier.", false, true);
      };
      reader.readAsText(file);
    }

    let textTransferOverlayEl = null;
    function openTextTransferModal(initialMode = "export") {
      if (textTransferOverlayEl) {
        textTransferOverlayEl.remove();
        textTransferOverlayEl = null;
      }
      const sid = state.currentSlotId || "slot_1";
      const slotLabel = defaultSlotName(sid);
      const exportStr = JSON.stringify(buildSavePayload(sid));
      let mode = initialMode === "import" ? "import" : "export";
      let pendingForceImport = false;

      const overlay = document.createElement("div");
      overlay.id = "save-text-modal-overlay";
      overlay.style.cssText = "position:fixed;inset:0;z-index:1200;background:rgba(8,10,20,0.82);display:flex;align-items:center;justify-content:center;padding:14px;backdrop-filter:blur(4px);";
      const card = document.createElement("div");
      card.style.cssText = "width:min(560px,96vw);max-height:88vh;display:flex;flex-direction:column;gap:10px;background:#1a1c34;border:2px solid rgba(94,242,214,0.5);border-radius:16px;padding:14px;color:#eefcff;box-shadow:0 20px 48px rgba(0,0,0,0.65);font-family:system-ui,-apple-system,sans-serif;";

      const head = document.createElement("div");
      head.style.cssText = "display:flex;align-items:center;justify-content:space-between;gap:8px;";
      const title = document.createElement("div");
      title.style.cssText = "font-weight:800;font-size:15px;color:#5ef2d6;";
      title.textContent = `📋 Transfert texte (${slotLabel})`;
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "save-btn";
      closeBtn.textContent = "✕ Fermer";
      closeBtn.addEventListener("click", () => {
        overlay.remove();
        textTransferOverlayEl = null;
      });
      head.append(title, closeBtn);

      const tabs = document.createElement("div");
      tabs.style.cssText = "display:flex;gap:8px;";
      const tabExport = document.createElement("button");
      tabExport.type = "button";
      tabExport.className = "save-btn";
      tabExport.style.flex = "1";
      tabExport.textContent = "📋 Copier (Exporter)";
      const tabImport = document.createElement("button");
      tabImport.type = "button";
      tabImport.className = "save-btn";
      tabImport.style.flex = "1";
      tabImport.textContent = "📥 Coller (Importer)";
      tabs.append(tabExport, tabImport);

      const info = document.createElement("div");
      info.style.cssText = "font-size:12.5px;color:#b8d7e8;line-height:1.35;";

      const ta = document.createElement("textarea");
      ta.rows = 8;
      ta.spellcheck = false;
      ta.style.cssText = "width:100%;box-sizing:border-box;resize:vertical;min-height:140px;max-height:42vh;padding:10px;border-radius:10px;border:1px solid rgba(107,232,255,0.35);background:#0d1021;color:#dff9ff;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.35;";

      const status = document.createElement("div");
      status.style.cssText = "font-size:12.5px;min-height:18px;color:#ffd859;";

      const actions = document.createElement("div");
      actions.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;";
      const primaryBtn = document.createElement("button");
      primaryBtn.type = "button";
      primaryBtn.className = "save-btn primary";
      actions.appendChild(primaryBtn);

      function syncMode() {
        pendingForceImport = false;
        status.textContent = "";
        tabExport.classList.toggle("primary", mode === "export");
        tabImport.classList.toggle("primary", mode === "import");
        if (mode === "export") {
          const kb = (exportStr.length / 1024).toFixed(1);
          info.textContent = `Copiez ce texte (${kb} Ko) pour sauvegarder ou transférer votre partie sur un autre appareil.`;
          ta.readOnly = true;
          ta.value = exportStr;
          primaryBtn.textContent = "📋 Copier dans le presse-papiers";
        } else {
          info.textContent = `Collez ici le texte JSON d'une sauvegarde pour le charger dans « ${slotLabel} ».`;
          ta.readOnly = false;
          ta.value = "";
          ta.placeholder = '{"meta": ...}';
          primaryBtn.textContent = "📥 Charger cette sauvegarde";
        }
      }

      tabExport.addEventListener("click", () => { mode = "export"; syncMode(); });
      tabImport.addEventListener("click", () => { mode = "import"; syncMode(); });

      primaryBtn.addEventListener("click", async () => {
        if (mode === "export") {
          let copied = false;
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            try {
              await navigator.clipboard.writeText(exportStr);
              copied = true;
            } catch (_e) {}
          }
          if (!copied) {
            try {
              ta.focus();
              ta.select();
              ta.setSelectionRange(0, exportStr.length);
              copied = Boolean(document.execCommand && document.execCommand("copy"));
            } catch (_e) {}
          }
          if (copied) {
            status.style.color = "#5ef2d6";
            status.textContent = "✅ Sauvegarde copiée dans le presse-papiers !";
            api.showToast("📋 Sauvegarde copiée !");
          } else {
            ta.focus();
            ta.select();
            status.style.color = "#ffd859";
            status.textContent = "ℹ️ Texte sélectionné : utilisez « Copier » sur votre appareil.";
          }
          return;
        }
        const raw = ta.value.trim();
        if (!raw) {
          status.style.color = "#ff6b6b";
          status.textContent = "❌ Collez d'abord le texte JSON de la sauvegarde.";
          return;
        }
        let parsed = null;
        try { parsed = JSON.parse(raw); } catch {
          status.style.color = "#ff6b6b";
          status.textContent = "❌ Le texte collé n'est pas un JSON valide.";
          return;
        }
        const val = validateAndPrepareSave(parsed);
        if (val.status === "invalid") {
          status.style.color = "#ff6b6b";
          status.textContent = `❌ Sauvegarde invalide : ${val.errors.join("; ")}`;
          return;
        }
        const wasExisting = Boolean(storageGet(SAVE_KEY_PREFIX + sid));
        if (!pendingForceImport && (wasExisting || val.scenarioMismatch)) {
          pendingForceImport = true;
          status.style.color = "#ffd859";
          status.textContent = val.scenarioMismatch
            ? `⚠️ Scénario différent (« ${parsed?.meta?.scenario_id || "?"} ») et remplacement de « ${slotLabel} ». Cliquez à nouveau pour confirmer.`
            : `⚠️ « ${slotLabel} » va être écrasé. Cliquez à nouveau pour confirmer.`;
          primaryBtn.textContent = "⚠️ Confirmer l'import";
          return;
        }
        const res = importSaveFromRawText(raw, "texte collé", true);
        if (res.ok) {
          overlay.remove();
          textTransferOverlayEl = null;
        } else {
          status.style.color = "#ff6b6b";
          status.textContent = `❌ ${res.error || "Échec de l'import."}`;
        }
      });

      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) {
          overlay.remove();
          textTransferOverlayEl = null;
        }
      });

      card.append(head, tabs, info, ta, status, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      textTransferOverlayEl = overlay;
      syncMode();
    }

    function formatPlayTime(sec) {
      const s = Math.max(0, Math.floor(sec));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      if (h > 0) return `${h}h${String(m).padStart(2, "0")}m`;
      if (m > 0) return `${m}m${String(r).padStart(2, "0")}s`;
      return `${r}s`;
    }

    function renderSavesView() {
      if (!savesListEl) return;
      const maxCollectedChunks = state.maxCollectedChunks;
      const currentSlotId = state.currentSlotId;
      const biomes = state.biomes;
      const elementsList = state.elementsList;
      const capTxt = maxCollectedChunks <= 0 ? "Repousse immédiate (0 chunk)" : `Repousse au-delà de ${maxCollectedChunks} chunks`;
      savesInfoEl.textContent = `Slot actif : ${currentSlotId}  •  ${capTxt}`;
      savesListEl.innerHTML = "";

      for (const sid of DEFAULT_SLOTS) {
        const rawStr = storageGet(SAVE_KEY_PREFIX + sid);
        const isActive = sid === currentSlotId;
        const card = document.createElement("div");
        card.className = "save-card" + (isActive ? " active" : "");
        card.dataset.slotId = sid;

        let status = "empty";
        let meta = null;
        let warnings = [];
        let errors = [];

        if (rawStr) {
          try {
            const parsed = JSON.parse(rawStr);
            const val = validateAndPrepareSave(parsed);
            status = val.status;
            meta = parsed.meta || {};
            warnings = val.warnings;
            errors = val.errors;
          } catch {
            status = "invalid";
            errors = ["JSON corrompu."];
          }
        }
        if (status === "partial") card.classList.add("partial");
        if (status === "invalid") card.classList.add("invalid");

        const badge = status === "valid" ? "✅ Valide"
          : status === "migrated" ? "🔄 Migrable"
          : status === "partial" ? "⚠️ Partielle (MAJ)"
          : status === "invalid" ? "❌ Invalide" : "🆕 Vide";

        const metaDiv = document.createElement("div");
        metaDiv.className = "save-meta";
        const titleDiv = document.createElement("div");
        titleDiv.className = "save-title";
        titleDiv.textContent = `${meta?.slot_name || defaultSlotName(sid)}${isActive ? "  ★ ACTIF" : ""}  —  ${badge}`;
        metaDiv.appendChild(titleDiv);

        const subDiv = document.createElement("div");
        subDiv.className = status === "invalid" ? "save-err" : "save-sub";
        if (status === "empty") {
          subDiv.textContent = "Emplacement libre — démarrez une nouvelle partie ou sauvegardez ici.";
        } else if (status === "invalid") {
          subDiv.textContent = `Erreur : ${errors.join("; ")}`;
        } else {
          const sum = meta?.summary || {};
          const bObj = biomes.find(b => b.id === sum.biome_id);
          const bHtml = bObj ? api.formatBiomeInlineHtml(bObj, 16) : api.escapeHtmlText(sum.biome_id || "");
          const dt = String(meta?.updated_at || "").replace("T", " ").slice(0, 19);
          const extCount = Number(sum.extensions_count || 0);
          const extPart = extCount > 0 ? `  •  🧩 ${extCount} ext.` : "";
          subDiv.innerHTML = `${bHtml}${api.escapeHtmlText(`  •  Découverts : ${sum.discovered_count || 0}/${elementsList.length}${extPart}  •  Chunks : ${sum.collected_chunks_count || 0}  •  Temps : ${formatPlayTime(meta?.play_time_sec || 0)}  •  ${dt}`)}`;
        }
        metaDiv.appendChild(subDiv);

        if (warnings.length > 0 && status !== "invalid") {
          const wDiv = document.createElement("div");
          wDiv.className = "save-warn";
          wDiv.textContent = "⚠️ " + warnings.join(" | ");
          metaDiv.appendChild(wDiv);
        }
        card.appendChild(metaDiv);

        const actions = document.createElement("div");
        actions.className = "save-actions";
        if (status !== "empty" && status !== "invalid") {
          const btnLoad = document.createElement("button");
          btnLoad.type = "button";
          btnLoad.className = "save-btn";
          btnLoad.textContent = "📂 Charger";
          btnLoad.addEventListener("click", () => loadSlot(sid, false));
          actions.appendChild(btnLoad);
        }
        const btnSave = document.createElement("button");
        btnSave.type = "button";
        btnSave.className = "save-btn primary";
        btnSave.textContent = status === "empty" ? "💾 Sauver" : "💾 Écraser";
        btnSave.title = status === "empty"
          ? "Enregistrer la partie en cours dans cet emplacement"
          : "Écraser cette sauvegarde avec la partie en cours";
        btnSave.addEventListener("click", () => saveCurrentSlot(false, sid));
        actions.appendChild(btnSave);

        if (status === "empty") {
          const btnNew = document.createElement("button");
          btnNew.type = "button";
          btnNew.className = "save-btn new-game";
          btnNew.textContent = "✨ Nouvelle";
          btnNew.title = "Réinitialise la partie en cours à zéro et démarre une nouvelle partie sur cet emplacement";
          btnNew.addEventListener("click", () => startNewGame(sid));
          actions.appendChild(btnNew);
        }

        if (status !== "empty") {
          const btnDel = document.createElement("button");
          btnDel.type = "button";
          btnDel.className = "save-btn danger";
          btnDel.textContent = "🗑";
          btnDel.title = "Supprime uniquement le fichier de sauvegarde (sans réinitialiser la partie en cours)";
          btnDel.addEventListener("click", () => {
            if (window.confirm(`Supprimer définitivement « ${meta?.slot_name || defaultSlotName(sid)} » ?`)) {
              deleteSlot(sid);
            }
          });
          actions.appendChild(btnDel);
        }

        card.appendChild(actions);
        savesListEl.appendChild(card);
      }
    }

    return {
      getGameVersion,
      mapToPlainObj,
      computeContentHash,
      defaultSlotName,
      storageGet,
      storageSet,
      storageRemove,
      buildSavePayload,
      validateAndPrepareSave,
      showSaveFeedback,
      saveCurrentSlot,
      syncIntegratorSeedFromBiomes,
      applySlotBiomeSeeds,
      randomizeBiomeSeeds,
      applySaveObject,
      loadSlot,
      startNewGame,
      deleteSlot,
      exportSaveToFile,
      importSaveFromFile,
      importSaveFromRawText,
      openTextTransferModal,
      purgeOrphanedLegacyBiomeKeys,
      formatPlayTime,
      renderSavesView,
    };
  };
})();
