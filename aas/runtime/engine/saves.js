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
    function storageSet(k, v) {
      try { window.localStorage.setItem(k, v); return true; } catch { return false; }
    }
    function storageRemove(k) {
      try { window.localStorage.removeItem(k); return true; } catch { return false; }
    }

    function buildSavePayload(slotId) {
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
      return {
        meta: {
          save_version: SAVE_VERSION,
          game_version: getGameVersion(),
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
          collected_chunks: chunksLru,
          ship_position: {
            x: Math.round(Number(world.ship?.x || 0) * 10) / 10,
            y: Math.round(Number(world.ship?.y || 0) * 10) / 10,
          },
          ship_positions_by_biome: Object.assign({}, state.shipPosByBiome || {}),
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
        ? savePayload.progress.unlocked_biomes.map(String).filter(id => biomeMap.has(id))
        : [];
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
      if (removedInv.length > 0 || removedDisc.length > 0 || biomeMissing) status = "partial";
      else if (migrated) status = "migrated";
      return { status, data: savePayload, warnings, errors, needsResave: migrated || status === "partial" || hashChanged };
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
      const ok = storageSet(SAVE_KEY_PREFIX + sid, JSON.stringify(payload));
      if (ok) {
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
      } else if (!silent) {
        api.showToast("❌ Stockage local indisponible ou plein.");
        showSaveFeedback("", "❌ Stockage local indisponible ou plein.", false, true);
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

    function applySaveObject(parsed, slotId, silentIfValid = false, rawStr = "") {
      const val = validateAndPrepareSave(parsed);
      if (val.status === "invalid") {
        if (!silentIfValid) api.showToast(`❌ Invalide : ${val.errors.join("; ")}`);
        return false;
      }
      if (val.needsResave && rawStr) storageSet(SAVE_KEY_PREFIX + slotId + "_bak", rawStr);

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
        try { nextGen.reset(); } catch (_e) {}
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
      collectedChunks.clear();
      collectedChunkOrder.length = 0;
      pinnedChunks.clear();
      const prevGen = api.getActiveBiomeGenerator();
      if (prevGen && typeof prevGen.onUnload === "function") {
        try { prevGen.onUnload(); } catch (_e) {}
      }
      if (typeof api.clearAllChunkActors === "function") api.clearAllChunkActors();
      randomizeBiomeSeeds();
      const biomes = state.biomes;
      const startBiome = biomes.find((b) => b && !b.locked) || biomes[0];
      api.applyActiveBiomeParams(startBiome?.id || "plaine_astrale");
      const nextGen = api.getActiveBiomeGenerator();
      if (nextGen && typeof nextGen.reset === "function") {
        try { nextGen.reset(); } catch (_e) {}
      }
      chunks.clear();
      state.lastCenterKey = "";
      state.shipPosByBiome = {};
      if (world.ship) {
        world.ship.x = 0;
        world.ship.y = 0;
      }
      alien.x = 115;
      alien.y = 70;
      alien.vx = 0;
      alien.vy = 0;
      alien.facing = Math.PI * 0.25;
      alien.distance = 0;
      cam.x = alien.x;
      cam.y = alien.y;
      api.setUseJoystick(false, true);
      if (typeof api.resetSettingsBtnPosition === "function") api.resetSettingsBtnPosition();
      state.hintDismissed = false;
      hintEl.style.opacity = "1";
      state.shipContactLocked = false;
      api.updateChunks(alien.x, alien.y);
      saveCurrentSlot(true, slotId);
      api.renderShipUI();
      if (state.shipViewMode === "saves") renderSavesView();
      api.syncUnlockedExtensions(false);
      const questSvc = world.hostServicesMap && world.hostServicesMap.get("quests");
      if (questSvc && typeof questSvc.evaluateAutoStarts === "function") {
        questSvc.evaluateAutoStarts(true);
        if (typeof questSvc.refreshJournalUi === "function") questSvc.refreshJournalUi();
      }
      api.showToast(`✨ Nouvelle partie démarrée (${slotId}) !`);
    }

    function deleteSlot(slotId) {
      storageRemove(SAVE_KEY_PREFIX + slotId);
      storageRemove(SAVE_KEY_PREFIX + slotId + "_bak");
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
        api.showToast("❌ Impossible d'exporter le fichier de sauvegarde.");
        showSaveFeedback("", "❌ Impossible d'exporter le fichier de sauvegarde.", false, true);
      }
    }

    function importSaveFromFile(file) {
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const rawStr = String(reader.result || "");
        let parsed = null;
        try {
          parsed = JSON.parse(rawStr);
        } catch {
          api.showToast("❌ Fichier JSON invalide.");
          showSaveFeedback("", "❌ Le fichier sélectionné n'est pas un JSON valide.", false, true);
          return;
        }
        const val = validateAndPrepareSave(parsed);
        if (val.status === "invalid") {
          const errMsg = val.errors.join("; ") || "format non reconnu";
          api.showToast(`❌ Sauvegarde invalide : ${errMsg}`);
          showSaveFeedback("", `❌ Sauvegarde invalide : ${errMsg}`, false, true);
          return;
        }
        const sid = state.currentSlotId || "slot_1";
        const wasExisting = Boolean(storageGet(SAVE_KEY_PREFIX + sid));
        if (wasExisting) {
          const slotLabel = defaultSlotName(sid);
          if (!window.confirm(`Charger « ${file.name} » dans « ${slotLabel} » ? La sauvegarde actuelle de cet emplacement sera remplacée.`)) {
            return;
          }
        }
        const ok = applySaveObject(parsed, sid, true, rawStr);
        if (ok) {
          saveCurrentSlot(true, sid);
          const msg = val.status === "partial"
            ? `⚠️ Fichier « ${file.name} » chargé dans ${sid} (${val.warnings.length} ajustement(s)).`
            : `✅ Fichier « ${file.name} » chargé dans ${sid}.`;
          api.showToast(`⬆ ${file.name} chargé (${sid}) !`);
          showSaveFeedback(sid, msg, wasExisting, false);
        }
      };
      reader.onerror = () => {
        api.showToast("❌ Erreur lors de la lecture du fichier.");
        showSaveFeedback("", "❌ Erreur lors de la lecture du fichier.", false, true);
      };
      reader.readAsText(file);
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
      formatPlayTime,
      renderSavesView,
    };
  };
})();
