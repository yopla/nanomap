// Orchestrateur du biome AstroPark (config/biomes/astropark/biome_astropark.html)
(function () {
  const GENERATOR_ID = "astropark/biome_astropark";
  const A = window.AstroParkBiome;

  const state = A.map.createInitialState();
  let latestEnv = null;
  let ui = null;
  let keyboardAttached = false;
  let p25dAttached = false;
  let alienBubblesAttached = false;
  let pendingArrivalBubbles = true;
  let techLoaded = false;
  let hydratedSeed = null;
  let unloaded = false;
  let lootTracker = null;
  let lastAlienX = null;
  let lastAlienY = null;
  let lastTotalVisits = 0;

  function computeTotalVisits() {
    let sum = 0;
    for (const p of state.placements) {
      sum += Number(p.visits || 0);
    }
    return sum;
  }

  function resolveDropPos(wx, wy, env) {
    const e = env || latestEnv;
    const al = e && e.alien;
    const ax = al ? Number(al.x) || 0 : 0;
    const ay = al ? Number(al.y) || 0 : 0;
    if (Number.isFinite(Number(wx)) && Number.isFinite(Number(wy)) && Math.hypot(wx - ax, wy - ay) <= 320) {
      return { x: Number(wx), y: Number(wy) };
    }
    return { x: ax, y: ay };
  }

  function ensureLootTracker(env) {
    const e = env || latestEnv;
    if (!lootTracker && e && typeof e.createActivityLootTracker === "function") {
      lootTracker = e.createActivityLootTracker({
        source: "astropark",
        sourceId: GENERATOR_ID,
        biomeId: "astropark",
        timeRate: 2.2,
        minIntervalSec: 20,
        idleTimeoutSec: 35,
        dropOnMap: true,
        onGrant: (entries, meta) => {
          if (!entries || !entries.length) return;
          const pos = resolveDropPos(meta && meta.x, meta && meta.y, latestEnv);
          const first = entries[0];
          state.popups.push({
            x: pos.x,
            y: pos.y - 42,
            text: `🎁 ${first.icon || "✨"} Loot !`,
            color: "#7cf5c4",
            life: 1.5,
            maxLife: 1.5,
          });
        },
      });
    }
    return lootTracker;
  }

  function resetLootSnapshots() {
    lootTracker = null;
    lastAlienX = null;
    lastAlienY = null;
    lastTotalVisits = computeTotalVisits();
  }

  const P25D_KEY = "astropark_biome_25d";
  const BUBBLE_BUILD_ID = "astropark_build";
  const BUBBLE_MAP_ID = "astropark_map";

  const BIOME_STATE_KEY = "astropark";
  const ASTROPARK_GAMES_STATE_KEY = "astropark_games";
  const ASTROPARK_GAMES_LS_KEY = "assemblage_astropark_games_v1";
  let saveDebounceTimer = null;

  function loadSavedGames(env) {
    const e = env || latestEnv;
    let list = null;
    if (e && typeof e.getBiomeState === "function") {
      const st = e.getBiomeState(ASTROPARK_GAMES_STATE_KEY);
      if (st && Array.isArray(st.games)) {
        list = st.games.slice();
      }
    }
    if (!list) {
      try {
        if (typeof localStorage !== "undefined") {
          const raw = localStorage.getItem(ASTROPARK_GAMES_LS_KEY);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed)) list = parsed;
            else if (parsed && Array.isArray(parsed.games)) list = parsed.games;
          }
        }
      } catch (_e) {}
    }
    state.savedGames = Array.isArray(list) ? list : [];
    if (A.tech && typeof A.tech.registerMiniGameStructure === "function") {
      for (const g of state.savedGames) {
        A.tech.registerMiniGameStructure(g);
      }
    }
    return state.savedGames;
  }

  function persistSavedGames(env) {
    const e = env || latestEnv;
    const clean = Array.isArray(state.savedGames) ? state.savedGames.slice() : [];
    if (e && typeof e.setBiomeState === "function") {
      e.setBiomeState(ASTROPARK_GAMES_STATE_KEY, { games: clean });
    }
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(ASTROPARK_GAMES_LS_KEY, JSON.stringify({ games: clean }));
      }
    } catch (_e) {}
  }

  function launchSavedGame(gameKeyOrStructId) {
    const rawKey = String(gameKeyOrStructId || "").trim();
    const key = rawKey.startsWith("minigd:") ? rawKey.slice("minigd:".length) : rawKey;
    const list = loadSavedGames(latestEnv);
    let entry = list.find((g) => g && (g.gameKey === key || g.minigamePath === key));
    if (!entry && A.tech && typeof A.tech.getStructureById === "function") {
      const def = A.tech.getStructureById(rawKey.startsWith("minigd:") ? rawKey : `minigd:${key}`);
      if (def && def.isMiniGame) entry = def;
    }
    if (!entry || !entry.minigamePath) return;
    const minigdSvc = (latestEnv && typeof latestEnv.getService === "function" && latestEnv.getService("minigd"))
      || (typeof window !== "undefined" ? window.AssemblageMiniGD : null);
    if (!minigdSvc || typeof minigdSvc.launch !== "function") {
      notify("🕹️ Lanceur MiniGD indisponible.", "error");
      return;
    }
    A.tech.playSound("click");
    state.inspectedTarget = null;
    if (ui) ui.renderInspect(state);
    closeModal();
    minigdSvc.launch(entry.minigamePath, {
      showSummaryOnStart: Boolean(entry.showSummaryOnStart),
      displayMode: entry.displayMode || "",
    });
  }

  function removeSavedGame(gameKey) {
    const key = String(gameKey || "").trim();
    const list = loadSavedGames(latestEnv);
    const idx = list.findIndex((g) => g && (g.gameKey === key || g.minigamePath === key));
    if (idx < 0) return;
    const removed = list[idx];
    list.splice(idx, 1);
    state.savedGames = list;
    persistSavedGames(latestEnv);
    A.tech.playSound("demolish");
    notify(`🗑️ ${removed.icon || "🕹️"} ${removed.name || "Jeu"} retiré du menu jeux.`, "info");
    if (ui && state.modalOpen) {
      ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
    }
  }

  function storageKey(seed) {
    return `assemblage_astropark_v1_${seed || 202629}`;
  }

  function buildStatePayload() {
    return {
      credits: Math.floor(state.credits),
      totalEarned: Math.floor(state.totalEarned),
      happiness: Math.round(state.happiness),
      placements: state.placements.map((p) => {
        const out = {
          id: p.id,
          structId: p.structId,
          x: Math.round(Number(p.x) || 0),
          y: Math.round(Number(p.y) || 0),
          visits: p.visits || 0,
          totalEarned: p.totalEarned || 0,
        };
        const def = A.tech ? A.tech.getStructureById(p.structId) : null;
        if (def && def.isMiniGame) {
          out.customGame = {
            gameKey: def.gameKey,
            minigamePath: def.minigamePath,
            name: def.name,
            icon: def.icon,
            showSummaryOnStart: Boolean(def.showSummaryOnStart),
            displayMode: def.displayMode || "",
            skin: def.skin || null,
          };
        }
        return out;
      }),
      builtIds: Array.from(state.tech.builtIds),
      builtCounts: Object.assign({}, state.tech.builtCounts),
      nextPlacementSeq: state.nextPlacementSeq,
    };
  }

  function commitSaveState() {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    if (hydratedSeed !== state.seed) return;
    try {
      const payload = buildStatePayload();
      if (latestEnv && typeof latestEnv.setBiomeState === "function") {
        latestEnv.setBiomeState(BIOME_STATE_KEY, payload);
      } else if (typeof localStorage !== "undefined") {
        localStorage.setItem(storageKey(state.seed), JSON.stringify(payload));
      }
    } catch (_e) {}
  }

  function saveState(forceImmediate = false) {
    if (forceImmediate) {
      commitSaveState();
      return;
    }
    if (saveDebounceTimer) return;
    saveDebounceTimer = setTimeout(() => {
      saveDebounceTimer = null;
      commitSaveState();
    }, 1000);
  }

  function hydrateState(seed) {
    if (hydratedSeed === seed) return;
    hydratedSeed = seed;
    try {
      let data = (latestEnv && typeof latestEnv.getBiomeState === "function")
        ? latestEnv.getBiomeState(BIOME_STATE_KEY)
        : null;
      let migratedFromLegacy = false;
      if (!data && typeof localStorage !== "undefined") {
        const raw = localStorage.getItem(storageKey(seed));
        if (raw) {
          data = JSON.parse(raw);
          migratedFromLegacy = true;
        }
      }
      if (!data || typeof data !== "object") return;
      if (Number.isFinite(Number(data.credits))) state.credits = Math.max(0, Number(data.credits));
      if (Number.isFinite(Number(data.totalEarned))) state.totalEarned = Math.max(0, Number(data.totalEarned));
      if (Number.isFinite(Number(data.happiness))) state.happiness = A.map.clamp(Number(data.happiness), 10, 100);
      if (Number.isFinite(Number(data.nextPlacementSeq))) state.nextPlacementSeq = Math.max(1, Number(data.nextPlacementSeq));

      state.tech.builtIds = new Set(Array.isArray(data.builtIds) ? data.builtIds : []);
      state.tech.builtCounts = (data.builtCounts && typeof data.builtCounts === "object") ? Object.assign({}, data.builtCounts) : {};
      A.tech.recomputeUnlocks(state.tech, false);

      const loadedPlacements = [];
      if (Array.isArray(data.placements)) {
        for (const it of data.placements) {
          if (it && it.customGame && A.tech && typeof A.tech.registerMiniGameStructure === "function") {
            A.tech.registerMiniGameStructure(it.customGame);
          }
          const def = A.tech.getStructureById(it.structId);
          if (!def) continue;
          loadedPlacements.push({
            id: String(it.id || `ap_${state.nextPlacementSeq++}`),
            structId: def.id,
            name: def.name,
            icon: def.icon,
            radius: def.radius,
            x: Number(it.x) || 0,
            y: Number(it.y) || 0,
            visits: Number(it.visits) || 0,
            totalEarned: Number(it.totalEarned) || 0,
            activeVisitors: 0,
            synergyBonus: 0,
          });
        }
      }
      state.placements = loadedPlacements;
      recomputeAllSynergies();
      lastTotalVisits = computeTotalVisits();
      if (migratedFromLegacy && latestEnv && typeof latestEnv.setBiomeState === "function") {
        commitSaveState();
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function recomputeAllSynergies() {
    for (const p of state.placements) {
      const syn = A.map.computeSynergyAt(p.x, p.y, state.placements, p.id);
      p.synergyBonus = syn.bonus;
    }
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    if (!e || typeof e.setGamePaused !== "function") return;
    e.setGamePaused("astropark_modal", Boolean(state.modalOpen || state.minimapOpen));
  }

  function spawnBuildConfetti(wx, wy, color) {
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      state.particles.push({
        x: wx,
        y: wy,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3 + Math.random() * 4,
        color: i % 2 === 0 ? (color || "#ffb703") : "#7cf5c4",
        life: 0.7 + Math.random() * 0.45,
        maxLife: 1.15,
      });
    }
  }

  function notify(msg, kind = "info") {
    if (latestEnv && typeof latestEnv.showToast === "function") {
      latestEnv.showToast(msg, { duration: kind === "unlock" ? 4200 : 2800 });
    }
    if (kind === "error") A.tech.playSound("error");
  }

  function openModal(tab = "build") {
    ensureUI();
    loadSavedGames(latestEnv);
    const tr = ensureLootTracker(latestEnv);
    if (tr) tr.touch();
    state.inspectedTarget = null;
    state.minimapOpen = false;
    state.modalOpen = true;
    state.modalTab = tab;
    A.tech.playSound("click");
    syncPauseState();
    ui.renderMinimap(state, latestEnv);
    ui.renderInspect(state);
    ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
    ui.syncHud(state, latestEnv);
  }

  function closeModal() {
    state.modalOpen = false;
    syncPauseState();
    if (ui) {
      ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
      ui.syncHud(state, latestEnv);
    }
  }

  function openMinimapManage() {
    ensureUI();
    const tr = ensureLootTracker(latestEnv);
    if (tr) tr.touch();
    state.inspectedTarget = null;
    state.modalOpen = false;
    state.minimapOpen = true;
    state.minimapMode = "manage";
    state.minimapStructId = null;
    state.minimapMoveId = null;
    syncPauseState();
    ui.renderModal(state, 0);
    ui.renderInspect(state);
    ui.renderMinimap(state, latestEnv);
    ui.syncHud(state, latestEnv);
  }

  function closeMinimap() {
    state.minimapOpen = false;
    state.minimapMode = "manage";
    state.minimapStructId = null;
    state.minimapMoveId = null;
    syncPauseState();
    if (ui) {
      ui.renderMinimap(state, latestEnv);
      ui.syncHud(state, latestEnv);
    }
  }

  function selectStructureForPlacement(structId) {
    const def = A.tech.getStructureById(structId);
    if (!def) return;
    if (!def.isMiniGame && !state.tech.unlockedIds.has(def.id)) {
      notify("🔒 Structure verrouillée dans l'arbre technologique.", "error");
      return;
    }
    if (state.credits < def.cost) {
      notify(`🪙 Il faut ${def.cost} crédits pour ${def.name}.`, "error");
      return;
    }
    ensureUI();
    state.modalOpen = false;
    state.minimapOpen = true;
    state.minimapMode = "place";
    state.minimapStructId = def.id;
    state.minimapMoveId = null;
    A.tech.playSound("click");
    syncPauseState();
    ui.renderModal(state, 0);
    ui.renderMinimap(state, latestEnv);
    ui.syncHud(state, latestEnv);
  }

  function confirmBuildStructure(structId, wx, wy) {
    const def = A.tech.getStructureById(structId);
    if (!def) return;
    if (state.credits < def.cost) {
      notify(`🪙 Crédits insuffisants (${def.cost} requis).`, "error");
      return;
    }
    const check = A.map.validatePlacement(wx, wy, def, state, null);
    if (!check.valid) {
      notify(`❌ ${check.reason}`, "error");
      return;
    }

    state.credits -= def.cost;
    const placement = {
      id: `ap_${state.nextPlacementSeq++}`,
      structId: def.id,
      name: def.name,
      icon: def.icon,
      radius: def.radius,
      x: Math.round(wx),
      y: Math.round(wy),
      visits: 0,
      totalEarned: 0,
      activeVisitors: 0,
      synergyBonus: check.synergyBonus || 0,
    };
    state.placements.push(placement);
    recomputeAllSynergies();
    spawnBuildConfetti(placement.x, placement.y, def.color);
    A.tech.playSound("build");

    const { newlyUnlocked } = A.tech.recordStructureBuilt(state.tech, def.id);
    if (newlyUnlocked.length > 0) {
      A.tech.playSound("unlock");
      const names = newlyUnlocked.map((s) => `${s.icon} ${s.name}`).join(", ");
      state.unlockBanner = {
        text: `🔓 Débloqué : ${names}`,
        timer: 5.5,
      };
      notify(`🔓 ${names}`, "unlock");
    } else {
      notify(`🏗️ ${def.icon} ${def.name} construit !`, "info");
    }

    saveState();
    closeMinimap();
    const tr = ensureLootTracker(latestEnv);
    if (tr) {
      const pos = resolveDropPos(placement.x, placement.y, latestEnv);
      tr.recordAction(newlyUnlocked.length > 0 ? 80 : 45, pos);
    }
  }

  function startMoveStructure(placementId) {
    const p = state.placements.find((it) => it.id === placementId);
    if (!p) return;
    ensureUI();
    state.inspectedTarget = null;
    state.modalOpen = false;
    state.minimapOpen = true;
    state.minimapMode = "move";
    state.minimapStructId = p.structId;
    state.minimapMoveId = p.id;
    syncPauseState();
    ui.renderInspect(state);
    ui.renderModal(state, 0);
    ui.renderMinimap(state, latestEnv);
    ui.syncHud(state, latestEnv);
  }

  function confirmMoveStructure(placementId, wx, wy) {
    const p = state.placements.find((it) => it.id === placementId);
    if (!p) return;
    const def = A.tech.getStructureById(p.structId);
    const check = A.map.validatePlacement(wx, wy, def, state, p.id);
    if (!check.valid) {
      notify(`❌ ${check.reason}`, "error");
      return;
    }
    p.x = Math.round(wx);
    p.y = Math.round(wy);
    recomputeAllSynergies();
    A.tech.playSound("build");
    notify(`✋ ${p.icon} ${p.name} repositionné !`, "info");
    saveState();
    closeMinimap();
    const tr = ensureLootTracker(latestEnv);
    if (tr) {
      const pos = resolveDropPos(p.x, p.y, latestEnv);
      tr.recordAction(14, pos);
    }
  }

  function demolishStructure(placementId) {
    const idx = state.placements.findIndex((it) => it.id === placementId);
    if (idx < 0) return;
    const removed = state.placements[idx];
    const def = A.tech.getStructureById(removed.structId);
    const refund = Math.round((def ? def.cost : 40) * 0.6);
    state.placements.splice(idx, 1);
    state.credits += refund;
    recomputeAllSynergies();
    A.tech.playSound("demolish");
    notify(`🗑️ ${removed.icon} ${removed.name} démoli (+${refund} 🪙)`, "info");
    saveState();
    if (ui) ui.syncHud(state, latestEnv);
  }

  function ensureUI() {
    if (!ui && A.ui && typeof document !== "undefined") {
      ui = A.ui.createUI({
        openModal,
        closeModal,
        setModalTab: (tab) => {
          loadSavedGames(latestEnv);
          state.modalTab = tab;
          A.tech.playSound("click");
          ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
        },
        setModalCategory: (cat) => {
          state.modalCategory = cat;
          ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
        },
        launchSavedGame,
        removeSavedGame,
        selectStructureForPlacement,
        openMinimapManage,
        closeMinimap,
        confirmBuildStructure,
        startMoveStructure,
        confirmMoveStructure,
        demolishStructure,
        notify,
      });
      ui.ensureDom();
    }
    return ui;
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      if (state.minimapOpen) {
        closeMinimap();
      } else if (state.modalOpen) {
        closeModal();
      } else if (state.inspectedTarget) {
        state.inspectedTarget = null;
        if (ui) ui.renderInspect(state);
      }
    }
  }

  function attachListeners() {
    if (typeof window === "undefined" || keyboardAttached) return;
    keyboardAttached = true;
    window.addEventListener("keydown", onKeyDown);
  }

  function detachListeners() {
    if (typeof window === "undefined" || !keyboardAttached) return;
    keyboardAttached = false;
    window.removeEventListener("keydown", onKeyDown);
  }

  function attach25D() {
    if (p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (!p25d || typeof p25d.registerSource !== "function") return;
    p25dAttached = true;
    p25d.registerSource(P25D_KEY, (push) => {
      for (const p of state.placements) {
        push(p.y, (ctx, projectPoint, _eased, timeSec) => A.map.drawStructure25D(ctx, p, projectPoint, timeSec), p.x);
      }
      for (const v of state.visitors) {
        push(v.y, (ctx, projectPoint, eased, timeSec) => A.visitors.drawVisitor25D(ctx, v, projectPoint, eased, timeSec, latestEnv), v.x);
      }
    });
  }

  function detach25D() {
    if (!p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (p25d && typeof p25d.unregisterSource === "function") {
      p25d.unregisterSource(P25D_KEY);
    }
    p25dAttached = false;
  }

  function attachAlienBubbles(env) {
    if (alienBubblesAttached) return;
    const svc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
    if (!svc || typeof svc.register !== "function") return;
    alienBubblesAttached = true;
    svc.register({
      id: BUBBLE_BUILD_ID,
      icon: "🏗️",
      color: "#ffd23f",
      order: 25,
      isVisible: () => !unloaded && !state.modalOpen && !state.minimapOpen,
      badge: () => {
        const n = state.tech && state.tech.newlyUnlockedIds ? state.tech.newlyUnlockedIds.size : 0;
        return n > 0 ? `+${n}` : null;
      },
      onClick: () => openModal("build"),
    });
    svc.register({
      id: BUBBLE_MAP_ID,
      icon: "🗺️",
      color: "#38f2d4",
      order: 26,
      isVisible: () => !unloaded && !state.modalOpen && !state.minimapOpen,
      onClick: () => openMinimapManage(),
    });
  }

  function detachAlienBubbles() {
    if (!alienBubblesAttached) return;
    const svc = latestEnv && typeof latestEnv.getService === "function" ? latestEnv.getService("alien_bubbles") : null;
    if (svc && typeof svc.unregister === "function") {
      svc.unregister(BUBBLE_BUILD_ID);
      svc.unregister(BUBBLE_MAP_ID);
    }
    alienBubblesAttached = false;
  }

  function ensureReady(env) {
    latestEnv = env;
    const seed = (env && env.worldSeed) || 202629;
    state.seed = seed;
    loadSavedGames(env);
    if (!techLoaded) {
      techLoaded = true;
      const assetBase = env && typeof env.getAssetBase === "function" ? env.getAssetBase() : "";
      if (A.map && typeof A.map.ensureSprites === "function") {
        A.map.ensureSprites(assetBase).then((ok) => {
          if (ok && ui && state.modalOpen) ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
        });
      }
      A.tech.loadTechTable(assetBase).then(() => {
        hydrateState(seed);
        A.tech.recomputeUnlocks(state.tech, false);
        if (ui && state.modalOpen) ui.renderModal(state, latestEnv ? latestEnv.timeSec : 0);
      });
    } else {
      hydrateState(seed);
    }
  }

  function onPointerDown(wx, wy, _sx, _sy, _touchId, env) {
    ensureReady(env);
    const tr = ensureLootTracker(env);
    if (tr) tr.touch();
    if (state.modalOpen || state.minimapOpen) return true;

    for (let i = state.placements.length - 1; i >= 0; i--) {
      const p = state.placements[i];
      if (Math.hypot(wx - p.x, wy - p.y) <= (p.radius || 48) + 12) {
        state.inspectedTarget = { kind: "structure", id: p.id };
        ensureUI();
        ui.renderInspect(state);
        return true;
      }
    }

    for (let i = state.visitors.length - 1; i >= 0; i--) {
      const v = state.visitors[i];
      if (Math.hypot(wx - v.x, wy - v.y) <= 32) {
        state.inspectedTarget = { kind: "visitor", uid: v.uid };
        ensureUI();
        ui.renderInspect(state);
        return true;
      }
    }

    if (state.inspectedTarget) {
      state.inspectedTarget = null;
      if (ui) ui.renderInspect(state);
    }
    return false;
  }

  function update(dt, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    ensureUI();
    attachListeners();
    attach25D();
    attachAlienBubbles(env);

    if (
      pendingArrivalBubbles &&
      !state.modalOpen &&
      !state.minimapOpen
    ) {
      const bubbleSvc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
      if (bubbleSvc && typeof bubbleSvc.open === "function") {
        if (bubbleSvc.open({ onlyIds: [BUBBLE_BUILD_ID, BUBBLE_MAP_ID] })) {
          pendingArrivalBubbles = false;
        }
      }
    }

    if (state.unlockBanner && state.unlockBanner.timer > 0) {
      state.unlockBanner.timer -= dt;
      if (state.unlockBanner.timer <= 0) state.unlockBanner = null;
    }

    // Revenu passif civique (Settlers / SimCity) toutes les 8s
    state.passiveTimer += dt;
    if (state.passiveTimer >= 8.0) {
      state.passiveTimer -= 8.0;
      let passiveSum = 0;
      for (const p of state.placements) {
        const def = A.tech.getStructureById(p.structId);
        if (def && def.passiveIncome > 0) {
          const val = Math.round(def.passiveIncome * (1 + Number(p.synergyBonus || 0)));
          passiveSum += val;
          p.totalEarned = (p.totalEarned || 0) + val;
          state.popups.push({
            x: p.x,
            y: p.y - (p.radius || 46) - 10,
            text: `+${val} 🪙 (taxe)`,
            color: "#7cf5c4",
            life: 1.4,
            maxLife: 1.4,
          });
        }
      }
      if (passiveSum > 0) {
        state.credits += passiveSum;
        state.totalEarned += passiveSum;
        const tr = ensureLootTracker(env);
        if (tr) {
          const pos = resolveDropPos(null, null, env);
          tr.recordAction(12, pos);
        }
      }
    }

    A.visitors.update(state, dt, timeSec, env);

    const tr = ensureLootTracker(env);
    if (tr) {
      const al = env && env.alien;
      const ax = al ? Number(al.x) || 0 : 0;
      const ay = al ? Number(al.y) || 0 : 0;
      const moved = lastAlienX !== null && Math.hypot(ax - lastAlienX, ay - lastAlienY) > 2;
      lastAlienX = ax;
      lastAlienY = ay;

      const totalVisits = computeTotalVisits();
      if (totalVisits > lastTotalVisits) {
        const delta = totalVisits - lastTotalVisits;
        lastTotalVisits = totalVisits;
        const lastP = state.placements[state.placements.length - 1];
        const pos = resolveDropPos(lastP ? lastP.x : ax, lastP ? lastP.y : ay, env);
        tr.recordAction(Math.min(45, delta * 10), pos);
      } else {
        lastTotalVisits = totalVisits;
      }

      if (state.placements.length > 0 || moved) {
        tr.tick(dt, {
          paused: Boolean(state.modalOpen || state.minimapOpen),
          moved,
          x: ax,
          y: ay,
        });
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.94;
      pt.vy *= 0.94;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 24 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    if (timeSec - state.lastSaveAt > 6.0) {
      state.lastSaveAt = timeSec;
      saveState();
    }

    if (ui) {
      ui.syncHud(state, env);
      if (state.minimapOpen) ui.tickMinimap();
    }
  }

  function drawWorldBefore(ctx, timeSec, env) {
    ensureReady(env);
    A.map.drawWorldGround(ctx, timeSec, state);
  }

  function drawWorldAfter(ctx, timeSec, env) {
    ensureReady(env);
    const is25D = Boolean(window.Assemblage25DActive);
    if (!is25D) {
      const items = [];
      for (const p of state.placements) items.push({ kind: "s", y: p.y, ref: p });
      for (const v of state.visitors) items.push({ kind: "v", y: v.y, ref: v });
      items.sort((a, b) => a.y - b.y);
      for (const it of items) {
        if (it.kind === "s") {
          const p = it.ref;
          const def = A.tech.getStructureById(p.structId);
          A.map.drawStructure(ctx, def, p.x, p.y, p.radius, timeSec, {
            selected: Boolean(state.inspectedTarget && state.inspectedTarget.kind === "structure" && state.inspectedTarget.id === p.id),
            visits: p.visits || 0,
            synergyBonus: p.synergyBonus || 0,
          });
        } else {
          A.visitors.drawVisitor(ctx, it.ref, timeSec, env);
        }
      }
    }

    // Effets d'ambiance sci-fi cartoon (étincelles cosmiques)
    if (A.map && typeof A.map.drawAmbientEffects === "function") {
      A.map.drawAmbientEffects(ctx, timeSec, env);
    }

    // Particules et popups flottants
    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.strokeStyle = "#14182b";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 13.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#14182b";
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function drawOverlay(ctx, viewW, _viewH, _timeSec, _env) {
    if (state.unlockBanner && state.unlockBanner.timer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, state.unlockBanner.timer);
      const isNarrow = viewW < 480;
      const bw = Math.min(540, viewW - 24);
      const safeClearTop = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
        ? window.AssemblageRuntime.getSettingsSafeZone().clearTop
        : 66;
      const by = Math.max(isNarrow ? 66 : 74, safeClearTop);
      const bh = isNarrow ? 36 : 40;
      ctx.fillStyle = "rgba(12, 24, 34, 0.94)";
      ctx.strokeStyle = "#ffb703";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(viewW * 0.5 - bw * 0.5, by, bw, bh, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fde68a";
      ctx.font = `900 ${isNarrow ? 12 : 13.5}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(state.unlockBanner.text, viewW * 0.5, by + bh * 0.5, bw - 20);
      ctx.restore();
    }
  }

  function getCompassTarget(env) {
    const alien = (env && env.alien) || { x: 0, y: 0 };
    if (state.placements.length > 0 && Math.hypot(alien.x, alien.y) < 350) {
      const last = state.placements[state.placements.length - 1];
      return { x: last.x, y: last.y, label: `${last.icon} ${last.name}`, color: "#ffb703" };
    }
    return { x: 0, y: 212, label: "🎡 Entrée AstroPark", color: "#38e0d1" };
  }

  function reset(opts) {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    const preserve = Boolean(opts && (opts.fromSaveLoad || opts.preserveState));
    if (!preserve) {
      if (latestEnv && typeof latestEnv.clearBiomeState === "function") {
        latestEnv.clearBiomeState(BIOME_STATE_KEY);
      }
      if (typeof localStorage !== "undefined") {
        try { localStorage.removeItem(storageKey(state.seed)); } catch (_e) {}
      }
    }
    const fresh = A.map.createInitialState();
    Object.assign(state, fresh);
    hydratedSeed = null;
    pendingArrivalBubbles = true;
    unloaded = Boolean(opts && opts.inactive);
    resetLootSnapshots();
    syncPauseState();
  }

  function onUnload() {
    unloaded = true;
    saveState(true);
    resetLootSnapshots();
    if (A.loading && typeof A.loading.hide === "function") A.loading.hide();
    detachListeners();
    detach25D();
    detachAlienBubbles();
    state.modalOpen = false;
    state.minimapOpen = false;
    state.inspectedTarget = null;
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("astropark_modal", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    if (typeof document !== "undefined") {
      document.querySelectorAll("#ap-hud, #ap-dock, #ap-modal-overlay, #ap-minimap-overlay, #ap-inspect-card").forEach((el) => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
    }
    A.visitors.resetRequestedScripts();
    reset({ preserveState: true, inactive: true });
  }

  function onBack(_env) {
    if (state.minimapOpen) {
      closeMinimap();
      return true;
    }
    if (state.modalOpen) {
      closeModal();
      return true;
    }
    if (state.inspectedTarget) {
      state.inspectedTarget = null;
      if (ui) ui.renderInspect(state);
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "AstroPark (Parc & Arbre Tech)",
    description: "Une clairière stellaire où les voyageurs de toute la galaxie viennent rire, rêver et s'émerveiller sous les grandes roues dorées et les lanternes cosmiques.",
    handlesAlienTap: () => false,
    isSpaceshipHidden: () => false,
    getCompassTarget,
    sampleElev: (wx, wy) => A.map.sampleElev(wx, wy, state),
    sampleBiome: (wx, wy) => A.map.sampleBiome(wx, wy, state),
    sampleDetail: (wx, wy) => A.map.sampleDetail(wx, wy, state),
    sampleGroundColor: (wx, wy) => A.map.sampleGroundColor(wx, wy, state),
    isWalkable: (wx, wy) => A.map.isWalkable(wx, wy, state),
    resolveTerrainConstraint: (alien, prevX, prevY) => A.map.resolveTerrainConstraint(alien, prevX, prevY, state),
    generateChunk: (cx, cy, env) => A.map.generateChunk(cx, cy, env, state),
    drawChunk: A.map.drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove: () => false,
    onPointerUp: () => false,
    onBack,
    getCreatures: () => [],
    damageCreature: () => ({ hit: false, killed: false }),
    deflectProjectilesAt: () => 0,
    reset,
    onUnload,
    flushState: () => saveState(true),
    showLoading: (biomeObj, statusText) => (A.loading ? A.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (A.loading) A.loading.update(statusText); },
    hideLoading: () => { if (A.loading) A.loading.hide(); },
    waitLoadingFrame: () => (A.loading ? A.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
    _openModal: openModal,
    _selectStructure: selectStructureForPlacement,
    _confirmBuild: confirmBuildStructure,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_astropark"] = generatorObj;
})();
