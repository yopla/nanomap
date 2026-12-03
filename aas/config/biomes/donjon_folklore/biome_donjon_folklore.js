// Orchestrateur du biome « La mine » (Les robots mineurs × 3 Choix — L'Extérieur)
// (config/biomes/donjon_folklore/biome_donjon_folklore.js)
(function () {
  const GENERATOR_ID = "donjon_folklore/biome_donjon_folklore";
  const DF = (window.DonjonFolkloreBiome = window.DonjonFolkloreBiome || {});
  const P25D_KEY = "donjon_folklore_25d";
  const BUBBLE_TOOL_TOGGLE_ID = "donjon_folklore_tool_toggle";
  const BUBBLE_BUILD_ID = "donjon_folklore_build";

  let state = DF.grid.createInitialState(202641);
  let latestEnv = null;
  let ui = null;
  let tableLoaded = false;
  let cardsLoaded = false;
  let actorScriptRequested = false;
  let hydratedSeed = null;
  let pointerPainting = false;
  let keyboardAttached = false;
  let p25dAttached = false;
  let alienBubblesAttached = false;
  let arrivalIntroBubbles = true;
  let alienDigCooldown = 0;
  let unloaded = false;
  let lootTracker = null;
  let lastAlienX = null;
  let lastAlienY = null;
  let lastDigCount = 0;
  let lastConversionCount = 0;
  let lastRoomTiles = 0;
  let lastCreaturesCount = 0;

  function computeTotalRoomTiles() {
    let sum = 0;
    const rc = state && state.roomCounts;
    if (rc && typeof rc === "object") {
      for (const k of Object.keys(rc)) sum += Number(rc[k] || 0);
    }
    return sum;
  }

  function syncActivitySnapshots() {
    lastDigCount = Number((state && state.digCount) || 0);
    lastConversionCount = Number((state && state.conversionCount) || 0);
    lastRoomTiles = computeTotalRoomTiles();
    lastCreaturesCount = Array.isArray(state && state.creatures) ? state.creatures.length : 0;
  }

  function resolveDropPos(wx, wy, env) {
    const e = env || latestEnv;
    const al = e && e.alien;
    const ax = al ? Number(al.x) || 0 : 0;
    const ay = al ? Number(al.y) || 0 : 0;
    if (Number.isFinite(Number(wx)) && Number.isFinite(Number(wy)) && Math.hypot(wx - ax, wy - ay) <= 300) {
      return { x: Number(wx), y: Number(wy) };
    }
    return { x: ax, y: ay };
  }

  function ensureLootTracker(env) {
    const e = env || latestEnv;
    if (!lootTracker && e && typeof e.createActivityLootTracker === "function") {
      lootTracker = e.createActivityLootTracker({
        source: "donjon_folklore",
        sourceId: GENERATOR_ID,
        biomeId: "donjon_folklore",
        timeRate: 2.0,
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
            color: "#fbbf24",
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
    syncActivitySnapshots();
  }

  const BIOME_STATE_KEY = "donjon_folklore";
  let saveDebounceTimer = null;
  let baselineGridCacheSeed = null;
  let baselineGridCache = null;

  function storageKey(seed) {
    return `assemblage_donjon_folklore_v1_${seed || 202641}`;
  }

  function getBaselineGrid(seed) {
    const s = seed || 202641;
    if (baselineGridCacheSeed !== s || !baselineGridCache) {
      baselineGridCacheSeed = s;
      baselineGridCache = DF.grid.createInitialState(s).grid;
    }
    return baselineGridCache;
  }

  function buildStatePayload() {
    const baseGrid = getBaselineGrid(state.seed);
    const tileDelta = [];
    for (let i = 0; i < state.grid.length; i++) {
      const t = state.grid[i];
      const b = baseGrid[i];
      if (!t) continue;
      const m = t.markedDig ? 1 : 0;
      const r = t.room || "";
      if (!b || t.type !== b.type || t.hp !== b.hp || m !== (b.markedDig ? 1 : 0) || r !== (b.room || "")) {
        tileDelta.push([i, t.type, t.hp, m, r]);
      }
    }
    return {
      gold: Math.floor(state.gold),
      totalGoldEarned: Math.floor(state.totalGoldEarned),
      stock: Object.assign({}, state.stock),
      discovered: Array.from(state.discoveredIds),
      autoRecipes: Object.assign({}, state.autoRecipes),
      unlockedBeings: Array.from(state.unlockedBeings),
      digCount: state.digCount,
      conversionCount: state.conversionCount,
      kingdom: Object.assign({}, state.kingdom),
      cardTurn: state.cardTurn,
      cardsAnswered: state.cardsAnswered,
      digsSinceLastCard: state.digsSinceLastCard,
      nextCardDigThreshold: state.nextCardDigThreshold,
      pendingCardCount: state.pendingCardCount || 0,
      cardAskedIds: Array.isArray(state.cardAskedIds) ? state.cardAskedIds.slice() : [],
      cardUnlockedIds: Array.isArray(state.cardUnlockedIds) ? state.cardUnlockedIds.slice() : [],
      cardBlockedIds: Array.isArray(state.cardBlockedIds) ? state.cardBlockedIds.slice() : [],
      cardPriorityQueue: Array.isArray(state.cardPriorityQueue) ? state.cardPriorityQueue.slice() : [],
      creatures: state.creatures.map((c) => ({
        uid: c.uid,
        kind: c.kind || "folklore_robot",
        beingId: c.beingId,
        actorId: c.actorId || c.beingId,
        x: Math.round(c.x),
        y: Math.round(c.y),
        level: c.level,
        xp: c.xp,
      })),
      tileDelta,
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
    }, 1200);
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
      if (Number.isFinite(Number(data.gold))) state.gold = Math.max(0, Number(data.gold));
      if (Number.isFinite(Number(data.totalGoldEarned))) state.totalGoldEarned = Math.max(0, Number(data.totalGoldEarned));
      if (data.stock && typeof data.stock === "object") state.stock = Object.assign({}, data.stock);
      if (Array.isArray(data.discovered)) state.discoveredIds = new Set(data.discovered);
      if (data.autoRecipes && typeof data.autoRecipes === "object") state.autoRecipes = Object.assign({}, data.autoRecipes);
      if (Array.isArray(data.unlockedBeings)) state.unlockedBeings = new Set(data.unlockedBeings);
      if (Number.isFinite(Number(data.digCount))) state.digCount = Number(data.digCount);
      if (Number.isFinite(Number(data.conversionCount))) state.conversionCount = Number(data.conversionCount);

      if (data.kingdom && typeof data.kingdom === "object") {
        for (const k of ["peuple", "tresor", "armee", "savoir"]) {
          if (Number.isFinite(Number(data.kingdom[k]))) {
            state.kingdom[k] = Math.max(0, Math.min(100, Number(data.kingdom[k])));
          }
        }
      }
      if (Number.isFinite(Number(data.cardTurn))) state.cardTurn = Math.max(1, Number(data.cardTurn));
      if (Number.isFinite(Number(data.cardsAnswered))) state.cardsAnswered = Math.max(0, Number(data.cardsAnswered));
      if (Number.isFinite(Number(data.digsSinceLastCard))) state.digsSinceLastCard = Math.max(0, Number(data.digsSinceLastCard));
      if (Number.isFinite(Number(data.nextCardDigThreshold))) state.nextCardDigThreshold = Math.max(2, Number(data.nextCardDigThreshold));
      if (Number.isFinite(Number(data.pendingCardCount))) state.pendingCardCount = Math.max(0, Math.min(5, Number(data.pendingCardCount)));
      if (Array.isArray(data.cardAskedIds)) state.cardAskedIds = data.cardAskedIds.slice();
      if (Array.isArray(data.cardUnlockedIds)) state.cardUnlockedIds = data.cardUnlockedIds.slice();
      if (Array.isArray(data.cardBlockedIds)) state.cardBlockedIds = data.cardBlockedIds.slice();
      if (Array.isArray(data.cardPriorityQueue)) state.cardPriorityQueue = data.cardPriorityQueue.slice();

      if (Array.isArray(data.tileDelta)) {
        state.digQueue = [];
        for (const entry of data.tileDelta) {
          if (!Array.isArray(entry) || entry.length < 5) continue;
          const idx = Number(entry[0]) | 0;
          const tile = state.grid[idx];
          if (!tile) continue;
          if (entry[1]) tile.type = String(entry[1]);
          if (Number.isFinite(Number(entry[2]))) tile.hp = Number(entry[2]);
          tile.markedDig = Boolean(entry[3]);
          tile.room = String(entry[4] || "");
          if (tile.markedDig && DF.grid.isDiggableTile(tile)) {
            state.digQueue.push(DF.grid.tileKey(tile.gx, tile.gy));
          }
        }
        DF.grid.recomputeRoomCounts(state);
      } else if (Array.isArray(data.tiles) && data.tiles.length === state.grid.length) {
        state.digQueue = [];
        for (let i = 0; i < state.grid.length; i++) {
          const saved = data.tiles[i];
          const tile = state.grid[i];
          if (!saved || !tile) continue;
          if (saved.t) tile.type = String(saved.t);
          if (Number.isFinite(Number(saved.hp))) tile.hp = Number(saved.hp);
          tile.room = String(saved.r || "");
          tile.markedDig = Boolean(saved.m);
          if (tile.markedDig && DF.grid.isDiggableTile(tile)) {
            state.digQueue.push(DF.grid.tileKey(tile.gx, tile.gy));
          }
        }
        DF.grid.recomputeRoomCounts(state);
      }

      if (Array.isArray(data.creatures) && data.creatures.length > 0) {
        state.creatures = [];
        for (const sc of data.creatures) {
          const aid = sc.actorId || sc.beingId;
          const spec = DF.creatures.getActorSpec(sc.beingId) || { id: aid, name: aid, icon: "🤖", speed: 120, digPower: 1.2, workPower: 1.2 };
          const inst = {
            uid: String(sc.uid || `cr_${state.nextCreatureSeq++}`),
            kind: sc.kind || (window.DonjonFolkloreActors && window.DonjonFolkloreActors.getRobotById(sc.beingId) ? "robot" : "folklore_robot"),
            beingId: spec.id,
            actorId: aid,
            name: spec.name,
            icon: spec.icon,
            origin: spec.origin || "Acteur du jeu",
            flag: spec.flag || spec.icon || "🤖",
            roleLabel: spec.roleLabel || "Mineur",
            homeRoom: spec.homeRoom || "",
            speed: spec.speed || 120,
            digPower: spec.digPower || 1.2,
            workPower: spec.workPower || 1.2,
            actorDef: null,
            actorState: null,
            x: Number(sc.x) || 0,
            y: Number(sc.y) || 84,
            vx: 0,
            vy: 0,
            facing: 1,
            animPhase: Math.random() * 6,
            level: Math.max(1, Number(sc.level) || 1),
            xp: Number(sc.xp) || 0,
            hunger: 85,
            energy: 85,
            mood: 88,
            state: "idle",
            task: null,
            thinkTimer: 0.3,
            carryIcon: "",
            statusLabel: "En patrouille",
          };
          state.creatures.push(inst);
        }
      }
      syncActivitySnapshots();
      if (migratedFromLegacy && latestEnv && typeof latestEnv.setBiomeState === "function") {
        commitSaveState();
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function notify(msg) {
    if (latestEnv && typeof latestEnv.showToast === "function") {
      latestEnv.showToast(msg, { duration: 2600 });
    }
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    const paused = Boolean(state.cardOpen || state.buildMenuOpen);
    if (paused) {
      pointerPainting = false;
      if (e && typeof e.stopAlienMovement === "function") {
        e.stopAlienMovement();
      }
    }
    if (!e || typeof e.setGamePaused !== "function") return;
    e.setGamePaused("la_mine_card", paused);
  }

  function syncAlienBubbleAutoShow(suppressed) {
    const svc = latestEnv && typeof latestEnv.getService === "function" ? latestEnv.getService("alien_bubbles") : null;
    if (svc && typeof svc.setAutoShowSuppressed === "function") {
      svc.setAutoShowSuppressed(Boolean(suppressed));
    }
  }

  function setToolMode(mode) {
    state.toolMode = mode;
    if (mode !== "move" && state.inspectedTarget) {
      state.inspectedTarget = null;
      if (ui) ui.renderInspect(state);
    }
    if (mode === "dig" || mode === "room") {
      syncAlienBubbleAutoShow(false);
    }
    if (DF.data) DF.data.playSound("click");
    if (mode === "dig") notify("⛏️ Mode Creuser");
    else if (mode === "move") notify("👁️ Mode Observer");
    if (ui) ui.syncHud(state);
  }

  function openBuildMenu() {
    if (state.cardOpen) return;
    pointerPainting = false;
    state.inspectedTarget = null;
    state.buildMenuOpen = true;
    ensureUI();
    if (DF.data) DF.data.playSound("click");
    if (ui) {
      ui.renderInspect(state);
      ui.renderBuildMenu(state);
      ui.syncHud(state);
    }
    syncPauseState(latestEnv);
  }

  function closeBuildMenu() {
    if (!state.buildMenuOpen) return;
    state.buildMenuOpen = false;
    if (DF.data) DF.data.playSound("click");
    if (ui) {
      ui.renderBuildMenu(state);
      ui.syncHud(state);
    }
    syncPauseState(latestEnv);
  }

  function ensureUI() {
    if (!ui && DF.ui && typeof document !== "undefined") {
      ui = DF.ui.createUI({
        setToolMode,
        selectRoom: (roomId) => {
          arrivalIntroBubbles = false;
          state.selectedRoomId = roomId;
          state.toolMode = "room";
          state.buildMenuOpen = false;
          if (state.inspectedTarget) {
            state.inspectedTarget = null;
            ui.renderInspect(state);
          }
          syncAlienBubbleAutoShow(false);
          DF.data.playSound("click");
          ui.renderBuildMenu(state);
          ui.syncHud(state);
          syncPauseState(latestEnv);
          const rDef = DF.data ? DF.data.getRoomById(roomId) : null;
          if (rDef) notify(`🏗️ ${rDef.icon} ${rDef.name} — cliquez sur le sol pour construire`);
        },
        closeBuildMenu,
        demolishRoomTile: (gx, gy) => {
          if (DF.grid.demolishRoomTile(state, gx, gy)) {
            state.inspectedTarget = null;
            ui.renderInspect(state);
            ui.syncHud(state);
            saveState();
          }
        },
        closeInspect: () => {
          state.inspectedTarget = null;
          ui.renderInspect(state);
        },
        openPendingCard: () => {
          openPendingCard(latestEnv);
        },
      });
      ui.ensureDom();
    }
    return ui;
  }

  function queueCardNotification(_env) {
    state.pendingCardPop = false;
    state.digsSinceLastCard = 0;
    state.nextCardDigThreshold = 3;
    state.cardIdleTimer = 0;
    const prevCount = Number(state.pendingCardCount || 0);
    const nextCount = Math.min(5, prevCount + 1);
    state.pendingCardCount = nextCount;
    if (!state.pendingCard && DF.cards && typeof DF.cards.prepareNextCard === "function") {
      state.pendingCard = DF.cards.prepareNextCard(state);
    }
    if (nextCount > prevCount && DF.data) {
      DF.data.playSound("notif");
    }
    if (ui) ui.syncHud(state);
  }

  function openPendingCard(env) {
    if (!DF.cards || state.cardOpen || !(state.pendingCardCount > 0)) return false;
    const e = env || latestEnv;
    if (e && typeof e.isAnyUIOpen === "function" && e.isAnyUIOpen()) return false;
    pointerPainting = false;
    state.buildMenuOpen = false;
    state.inspectedTarget = null;
    if (ui) {
      ui.renderBuildMenu(state);
      ui.renderInspect(state);
    }
    return DF.cards.openCardModal(state, {
      onStateChanged: () => {
        syncPauseState(e);
        if (ui) ui.syncHud(state);
      },
      onResolved: () => {
        saveState();
        syncPauseState(e);
        if (ui) ui.syncHud(state);
      },
    });
  }

  function applyWorldToolAt(wx, wy, forceMarkOnly = false) {
    const { gx, gy } = DF.grid.worldToTile(wx, wy);
    const tile = DF.grid.getTile(state, gx, gy);
    if (!tile) return false;

    if (state.toolMode === "dig") {
      if (DF.grid.isDiggableTile(tile)) {
        const changed = DF.grid.toggleDigMark(state, gx, gy, forceMarkOnly ? true : null);
        if (changed) {
          DF.data.playSound("dig");
          const tr = ensureLootTracker(latestEnv);
          if (tr) tr.touch();
        }
        return true;
      }
      return false;
    }

    if (state.toolMode === "room") {
      if (tile.type === "floor" && tile.room !== state.selectedRoomId) {
        const res = DF.grid.paintRoomTile(state, gx, gy, state.selectedRoomId);
        if (!res.ok) {
          if (!forceMarkOnly) {
            DF.data.playSound("error");
            notify(`❌ ${res.reason}`);
          }
          return true;
        }
        if (res.newlyUnlocked && res.newlyUnlocked.length > 0) {
          const names = res.newlyUnlocked.map((b) => `${b.flag} ${b.name}`).join(", ");
          notify(`✨ Secteur équipé ! Lutin-robot attiré : ${names}`);
        }
        lastRoomTiles = computeTotalRoomTiles();
        const tr = ensureLootTracker(latestEnv);
        if (tr) {
          const c = DF.grid.tileToWorldCenter(gx, gy);
          tr.recordAction((res.newlyUnlocked && res.newlyUnlocked.length > 0) ? 45 : 15, resolveDropPos(c.x, c.y, latestEnv));
        }
        if (ui) ui.syncHud(state);
        return true;
      }
      return tile.type === "floor";
    }
    return false;
  }

  function onPointerDown(wx, wy, _sx, _sy, _touchId, env) {
    ensureReady(env);
    const tr = ensureLootTracker(env);
    if (tr) tr.touch();
    if (state.cardOpen || state.buildMenuOpen) return true;

    // Laisser le menu classique (Boussole & Quête) s'ouvrir au clic sur l'alien
    const alien = env && env.alien;
    if (alien && Math.hypot(wx - alien.x, wy - alien.y) <= 44) {
      return false;
    }

    if (state.toolMode === "move") {
      for (let i = state.creatures.length - 1; i >= 0; i--) {
        const cr = state.creatures[i];
        if (Math.hypot(wx - cr.x, wy - cr.y) <= 34) {
          state.inspectedTarget = { kind: "creature", uid: cr.uid };
          ensureUI();
          ui.renderInspect(state);
          return true;
        }
      }
      const { gx, gy } = DF.grid.worldToTile(wx, wy);
      const t = DF.grid.getTile(state, gx, gy);
      if (t && t.room) {
        state.inspectedTarget = { kind: "room", gx, gy };
        ensureUI();
        ui.renderInspect(state);
        return true;
      }
      if (state.inspectedTarget) {
        state.inspectedTarget = null;
        if (ui) ui.renderInspect(state);
      }
      return false;
    }

    const { gx, gy } = DF.grid.worldToTile(wx, wy);
    const tile = DF.grid.getTile(state, gx, gy);
    if (state.toolMode === "dig" && DF.grid.isDiggableTile(tile)) {
      arrivalIntroBubbles = false;
      pointerPainting = true;
      applyWorldToolAt(wx, wy, false);
      return true;
    }
    if (state.toolMode === "room" && tile && tile.type === "floor") {
      arrivalIntroBubbles = false;
      pointerPainting = true;
      applyWorldToolAt(wx, wy, false);
      return true;
    }
    return false;
  }

  function onPointerMove(wx, wy, _sx, _sy, env) {
    ensureReady(env);
    if (state.cardOpen || state.buildMenuOpen) return true;
    state.hoverTile = DF.grid.worldToTile(wx, wy);
    if (pointerPainting) {
      applyWorldToolAt(wx, wy, true);
      return true;
    }
    return false;
  }

  function onPointerUp() {
    pointerPainting = false;
    return false;
  }

  function onKeyDown(e) {
    if (state.cardOpen) {
      if (e.key === "Escape" && DF.cards) {
        if (typeof DF.cards.isAdvisorOpen === "function" && DF.cards.isAdvisorOpen()) {
          DF.cards.closeAdvisor();
        } else if (typeof DF.cards.deferCardModal === "function") {
          DF.cards.deferCardModal(state);
        }
      }
      return;
    }
    if (state.buildMenuOpen) {
      if (e.key === "Escape") closeBuildMenu();
      return;
    }
    if (e.key === "1") {
      arrivalIntroBubbles = false;
      setToolMode("dig");
    } else if (e.key === "2") {
      arrivalIntroBubbles = false;
      openBuildMenu();
    } else if (e.key === "3") {
      arrivalIntroBubbles = false;
      setToolMode("move");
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
      const b = DF.grid.getVisibleTileBounds(latestEnv);
      for (let gy = b.minGy; gy <= b.maxGy; gy++) {
        for (let gx = b.minGx; gx <= b.maxGx; gx++) {
          const tile = DF.grid.getTile(state, gx, gy);
          if (!tile || DF.grid.isWalkableTile(tile)) continue;
          const c = DF.grid.tileToWorldCenter(gx, gy);
          push(c.y, (ctx, projectPoint) => DF.grid.drawWallBlock25D(ctx, tile, c.x, c.y, projectPoint, state), c.x);
        }
      }
      for (const cr of state.creatures) {
        push(cr.y, (ctx, projectPoint, eased, timeSec) => DF.creatures.drawCreature25D(ctx, cr, projectPoint, eased, timeSec, latestEnv), cr.x);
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
    const canShow = () => !unloaded && !state.cardOpen && !state.buildMenuOpen;
    svc.register({
      id: BUBBLE_TOOL_TOGGLE_ID,
      icon: "⛏️",
      color: () => (state.toolMode === "dig" ? "#fbbf24" : "#94a3b8"),
      order: 21,
      isVisible: canShow,
      autoShow: () => canShow() && (arrivalIntroBubbles || state.toolMode === "dig"),
      badge: () => (state.toolMode === "dig" ? "✓" : null),
      onClick: () => {
        arrivalIntroBubbles = false;
        setToolMode("dig");
      },
    });
    svc.register({
      id: BUBBLE_BUILD_ID,
      icon: "🏗️",
      color: () => (state.toolMode === "room" ? "#fbbf24" : "#38bdf8"),
      order: 22,
      isVisible: canShow,
      autoShow: () => canShow() && (arrivalIntroBubbles || state.toolMode === "room"),
      badge: () => (state.toolMode === "room" ? "✓" : null),
      onClick: () => {
        arrivalIntroBubbles = false;
        openBuildMenu();
      },
    });
    if (typeof svc.onAlienDismiss === "function") {
      svc.onAlienDismiss("donjon_folklore", () => {
        arrivalIntroBubbles = false;
        pointerPainting = false;
        if (state.toolMode === "dig" || state.toolMode === "room") {
          setToolMode("move");
        }
      });
    }
  }

  function detachAlienBubbles() {
    if (!alienBubblesAttached) return;
    const svc = latestEnv && typeof latestEnv.getService === "function" ? latestEnv.getService("alien_bubbles") : null;
    if (svc && typeof svc.unregister === "function") {
      svc.unregister(BUBBLE_TOOL_TOGGLE_ID);
      svc.unregister(BUBBLE_BUILD_ID);
    }
    if (svc && typeof svc.offAlienDismiss === "function") {
      svc.offAlienDismiss("donjon_folklore");
    }
    alienBubblesAttached = false;
  }

  function ensureReady(env) {
    latestEnv = env;
    const seed = (env && env.worldSeed) || 202641;
    state.seed = seed;
    const assetBase = env && typeof env.getAssetBase === "function" ? env.getAssetBase() : "";
    if (!tableLoaded) {
      tableLoaded = true;
      DF.data.loadElementsTable(assetBase);
    }
    if (!cardsLoaded && DF.cards && typeof DF.cards.loadQuestionsData === "function") {
      cardsLoaded = true;
      Promise.resolve(DF.cards.loadQuestionsData(assetBase)).then(() => {
        if (state.pendingCardCount > 0 && !state.pendingCard && typeof DF.cards.prepareNextCard === "function") {
          state.pendingCard = DF.cards.prepareNextCard(state);
          if (ui) ui.syncHud(state);
        }
      }).catch(() => {});
    }
    if (!actorScriptRequested && env && typeof env.ensureActorScriptLoaded === "function") {
      actorScriptRequested = true;
      Promise.resolve(env.ensureActorScriptLoaded("donjon_folklore_etres.js")).catch(() => {});
    }
    hydrateState(seed);
    DF.creatures.ensureInitialCreatures(state);
  }

  function update(dt, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    ensureUI();
    attachListeners();
    attach25D();
    attachAlienBubbles(env);

    if (state.cardOpen || state.buildMenuOpen) {
      if (ui) ui.syncHud(state);
      return;
    }

    // L'alien aide à forer les blocs marqués adjacents
    alienDigCooldown = Math.max(0, alienDigCooldown - dt);
    if (env && env.alien && alienDigCooldown <= 0) {
      const ap = DF.grid.worldToTile(env.alien.x, env.alien.y);
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (const [dx, dy] of dirs) {
        const nt = DF.grid.getTile(state, ap.gx + dx, ap.gy + dy);
        if (nt && nt.markedDig && DF.grid.isDiggableTile(nt)) {
          DF.grid.damageTile(state, nt.gx, nt.gy, 22 * dt, env);
          break;
        }
      }
    }

    DF.creatures.update(state, dt, env);

    // Notification non-bloquante de carte 3 Choix pendant qu'on creuse (ou après ~35s de jeu continu)
    state.cardIdleTimer = (state.cardIdleTimer || 0) + dt;
    if (state.pendingCardPop || state.cardIdleTimer >= 35.0) {
      queueCardNotification(env);
    }

    const tr = ensureLootTracker(env);
    if (tr) {
      const al = env && env.alien;
      const ax = al ? Number(al.x) || 0 : 0;
      const ay = al ? Number(al.y) || 0 : 0;
      const moved = lastAlienX !== null && Math.hypot(ax - lastAlienX, ay - lastAlienY) > 2;
      lastAlienX = ax;
      lastAlienY = ay;

      const curDig = Number(state.digCount || 0);
      if (curDig > lastDigCount) {
        const delta = curDig - lastDigCount;
        lastDigCount = curDig;
        tr.recordAction(Math.min(45, delta * 14), resolveDropPos(ax, ay, env));
      } else {
        lastDigCount = curDig;
      }

      const curConv = Number(state.conversionCount || 0);
      if (curConv > lastConversionCount) {
        const delta = curConv - lastConversionCount;
        lastConversionCount = curConv;
        tr.recordAction(Math.min(45, delta * 22), resolveDropPos(ax, ay, env));
      } else {
        lastConversionCount = curConv;
      }

      const curRoomTiles = computeTotalRoomTiles();
      if (curRoomTiles > lastRoomTiles) {
        const delta = curRoomTiles - lastRoomTiles;
        lastRoomTiles = curRoomTiles;
        tr.recordAction(Math.min(40, delta * 14), resolveDropPos(ax, ay, env));
      } else {
        lastRoomTiles = curRoomTiles;
      }

      const curCreatures = Array.isArray(state.creatures) ? state.creatures.length : 0;
      if (curCreatures > lastCreaturesCount) {
        lastCreaturesCount = curCreatures;
        tr.recordAction(30, resolveDropPos(ax, ay, env));
      } else {
        lastCreaturesCount = curCreatures;
      }

      tr.tick(dt, {
        paused: Boolean(state.cardOpen),
        moved,
        x: ax,
        y: ay,
      });
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.y -= 22 * dt;
      pop.life -= dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    if (timeSec - state.lastSaveAt > 6.0) {
      state.lastSaveAt = timeSec;
      saveState();
    }

    if (ui) ui.syncHud(state);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    DF.grid.drawDungeonFloors(ctx, timeSec, state, env);
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    DF.grid.drawDungeonWallsAndOverlay(ctx, timeSec, state, env);

    const is25D = Boolean(window.Assemblage25DActive);
    if (!is25D) {
      const sorted = state.creatures.slice().sort((a, b) => a.y - b.y);
      for (const cr of sorted) {
        const sel = Boolean(state.inspectedTarget && state.inspectedTarget.kind === "creature" && state.inspectedTarget.uid === cr.uid);
        DF.creatures.drawCreature(ctx, cr, timeSec, sel, env);
      }
    }

    for (const pt of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    for (const pop of state.popups) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "rgba(10, 8, 18, 0.92)";
      ctx.lineWidth = 3;
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
      ctx.restore();
    }
  }

  function getCompassTarget() {
    const portalCenter = DF.grid.tileToWorldCenter(DF.grid.HALF_GRID, DF.grid.HALF_GRID + 6);
    return { x: portalCenter.x, y: portalCenter.y, label: "⚙️ Puits de Surface", color: "#f59e0b" };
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
    state = DF.grid.createInitialState(state.seed || 202641);
    hydratedSeed = null;
    arrivalIntroBubbles = true;
    unloaded = Boolean(opts && opts.inactive);
    resetLootSnapshots();
    syncPauseState();
  }

  function onUnload() {
    unloaded = true;
    if (DF.cards) DF.cards.closeCardModal(state);
    saveState(true);
    resetLootSnapshots();
    if (DF.loading && typeof DF.loading.hide === "function") DF.loading.hide();
    detachListeners();
    detach25D();
    detachAlienBubbles();
    state.cardOpen = false;
    state.buildMenuOpen = false;
    state.inspectedTarget = null;
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("la_mine_card", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    if (DF.cards) DF.cards.destroy();
    if (typeof document !== "undefined") {
      document.querySelectorAll("#df-hud-top, #df-hud-bottom, #df-build-overlay, #df-inspect-card, #df-card-overlay, #df-advisor-overlay").forEach((el) => {
        if (el && el.parentNode) el.parentNode.removeChild(el);
      });
    }
    reset({ preserveState: true, inactive: true });
  }

  function onBack(_env) {
    if (state.cardOpen) {
      if (DF.cards) {
        if (typeof DF.cards.isAdvisorOpen === "function" && DF.cards.isAdvisorOpen()) {
          DF.cards.closeAdvisor();
        } else if (typeof DF.cards.deferCardModal === "function") {
          DF.cards.deferCardModal(state);
        }
      }
      return true;
    }
    if (state.buildMenuOpen) {
      closeBuildMenu();
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "L'Abri Souterrain (Survie × 3 Choix)",
    description: "Creusez la roche pour bâtir un abri post-apocalyptique en 12 modules (dortoirs, serres, protection, labo science & magie) tout en tranchant les dilemmes moraux du Conseil.",
    handlesAlienTap: () => false,
    isSpaceshipHidden: () => false,
    getCompassTarget,
    sampleElev: (wx, wy) => DF.grid.sampleElev(wx, wy, state),
    sampleBiome: (wx, wy) => DF.grid.sampleBiome(wx, wy, state),
    sampleDetail: (wx, wy) => DF.grid.sampleDetail(wx, wy, state),
    sampleGroundColor: (wx, wy) => DF.grid.sampleGroundColor(wx, wy, state),
    isWalkable: (wx, wy) => DF.grid.isWalkableTile(DF.grid.getTile(state, DF.grid.worldToTile(wx, wy).gx, DF.grid.worldToTile(wx, wy).gy)),
    resolveTerrainConstraint: (alien, prevX, prevY) => DF.grid.resolveTerrainConstraint(alien, prevX, prevY, state),
    generateChunk: (cx, cy) => DF.grid.generateChunk(cx, cy),
    drawChunk: DF.grid.drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay: () => {},
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onBack,
    getCreatures: () => [],
    damageCreature: () => ({ hit: false, killed: false }),
    deflectProjectilesAt: () => 0,
    reset,
    onUnload,
    flushState: () => saveState(true),
    showLoading: (biomeObj, statusText) => (DF.loading ? DF.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (DF.loading) DF.loading.update(statusText); },
    hideLoading: () => { if (DF.loading) DF.loading.hide(); },
    waitLoadingFrame: () => (DF.loading ? DF.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_donjon_folklore"] = generatorObj;
})();
