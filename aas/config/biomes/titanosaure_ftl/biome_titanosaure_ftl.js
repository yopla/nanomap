// Orchestrateur du biome Titanosaure FTL (config/biomes/titanosaure_ftl/biome_titanosaure_ftl.html)
(function () {
  const GENERATOR_ID = "titanosaure_ftl/biome_titanosaure_ftl";
  const TF = (window.TitanosaureFTLBiome = window.TitanosaureFTLBiome || {});
  const D = TF.data;
  const S = TF.ship;
  const C = TF.combat;
  const P25D_KEY = "titanosaure_ftl_25d";

  let state = S.createInitialState(202653);
  let latestEnv = null;
  let ui = null;
  let keyboardAttached = false;
  let p25dAttached = false;
  let actorScriptRequested = false;
  let hydratedSeed = null;
  let unloaded = false;
  let hiddenHintEl = null;
  let prevHintDisplay = "";

  const BIOME_STATE_KEY = "titanosaure_ftl";
  let saveDebounceTimer = null;

  function storageKey(seed) {
    return `assemblage_titanosaure_ftl_v1_${seed || 202653}`;
  }

  function buildStatePayload() {
    return {
      hull: state.hull,
      maxHull: state.maxHull,
      reactorMax: state.reactorMax,
      scrap: state.scrap,
      fuel: state.fuel,
      missiles: state.missiles,
      drones: state.drones,
      sectorIndex: state.sectorIndex,
      stormX: state.stormX,
      beaconsVisited: state.beaconsVisited,
      kills: state.kills,
      systems: JSON.parse(JSON.stringify(state.systems)),
      weapons: JSON.parse(JSON.stringify(state.weapons)),
      droneSchematics: JSON.parse(JSON.stringify(state.droneSchematics)),
      sectorMap: JSON.parse(JSON.stringify(state.sectorMap)),
      crew: state.crew.map((c) => ({
        speciesId: c.speciesId,
        roomId: c.roomId,
        hp: c.hp,
      })),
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
    }, 800);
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
      if (Number.isFinite(Number(data.hull)) && Number(data.hull) > 0) state.hull = Number(data.hull);
      if (Number.isFinite(Number(data.maxHull))) state.maxHull = Number(data.maxHull);
      if (Number.isFinite(Number(data.reactorMax))) state.reactorMax = Number(data.reactorMax);
      if (Number.isFinite(Number(data.scrap))) state.scrap = Number(data.scrap);
      if (Number.isFinite(Number(data.fuel))) state.fuel = Number(data.fuel);
      if (Number.isFinite(Number(data.missiles))) state.missiles = Number(data.missiles);
      if (Number.isFinite(Number(data.drones))) state.drones = Number(data.drones);
      if (Number.isFinite(Number(data.sectorIndex))) state.sectorIndex = Number(data.sectorIndex);
      if (Number.isFinite(Number(data.stormX))) state.stormX = Number(data.stormX);
      if (Number.isFinite(Number(data.beaconsVisited))) state.beaconsVisited = Number(data.beaconsVisited);
      if (Number.isFinite(Number(data.kills))) state.kills = Number(data.kills);
      if (data.systems && typeof data.systems === "object") {
        for (const sid of Object.keys(state.systems)) {
          if (data.systems[sid]) Object.assign(state.systems[sid], data.systems[sid]);
        }
      }
      if (Array.isArray(data.weapons) && data.weapons.length > 0) state.weapons = JSON.parse(JSON.stringify(data.weapons));
      if (Array.isArray(data.droneSchematics)) state.droneSchematics = JSON.parse(JSON.stringify(data.droneSchematics));
      if (data.sectorMap && Array.isArray(data.sectorMap.nodes)) state.sectorMap = JSON.parse(JSON.stringify(data.sectorMap));
      if (Array.isArray(data.crew) && data.crew.length > 0) {
        state.crew = data.crew.map((sc) => {
          const inst = S.createCrewInstance(state, sc.speciesId, sc.roomId || "reactor");
          if (Number.isFinite(Number(sc.hp)) && Number(sc.hp) > 0) inst.hp = Math.min(inst.maxHp, Number(sc.hp));
          return inst;
        });
      }
      S.enforcePowerBudget(state);
      if (migratedFromLegacy && latestEnv && typeof latestEnv.setBiomeState === "function") {
        commitSaveState();
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    if (!e || typeof e.setGamePaused !== "function") return;
    e.setGamePaused("titanosaure_modal", Boolean(state.modalOpen));
  }

  function hideEngineHint() {
    if (typeof document === "undefined" || hiddenHintEl) return;
    const h = document.getElementById("hint");
    if (h) {
      hiddenHintEl = h;
      prevHintDisplay = h.style.display || "";
      h.style.display = "none";
    }
  }

  function restoreEngineHint() {
    if (hiddenHintEl) {
      hiddenHintEl.style.display = prevHintDisplay;
      hiddenHintEl = null;
      prevHintDisplay = "";
    }
  }

  function ensureUI() {
    if (!ui && TF.ui && typeof document !== "undefined") {
      ui = TF.ui.createUI({
        togglePause: () => {
          state.tacticalPaused = !state.tacticalPaused;
          D.playSound("click");
          if (ui) ui.sync(state, true);
        },
        openModal: (kind) => {
          state.modalOpen = kind;
          syncPauseState();
          if (ui) ui.sync(state, true);
        },
        closeModal: () => {
          if (state.modalOpen === "event" || state.modalOpen === "gameover") return;
          state.modalOpen = null;
          syncPauseState();
          if (ui) ui.sync(state, true);
        },
        openShip: () => {
          if (latestEnv && typeof latestEnv.openShipUI === "function") {
            latestEnv.openShipUI();
          }
        },
        quitToBiome: () => {
          saveState();
          state.modalOpen = null;
          syncPauseState();
          if (latestEnv && typeof latestEnv.returnToPreviousBiome === "function") {
            latestEnv.returnToPreviousBiome();
          } else if (latestEnv && typeof latestEnv.openShipUI === "function") {
            latestEnv.openShipUI("biomes");
          }
        },
        selectCrew: (uid) => {
          state.selectedCrewUid = state.selectedCrewUid === uid ? null : uid;
          D.playSound("click");
          if (ui) ui.sync(state, true);
        },
        sendCrewToRoom: (roomId) => {
          const sel = state.crew.find((c) => c.uid === state.selectedCrewUid);
          const targetRoom = D.ROOM_BY_ID[roomId];
          if (sel && targetRoom) {
            sel.targetRoomId = targetRoom.id;
            sel.path = S.findRoomPath(sel.roomId, targetRoom.id);
            D.playSound("click");
            S.addPopup(state, targetRoom.cx, targetRoom.cy - 18, `→ ${targetRoom.name}`, "#4ade80");
            if (ui) ui.sync(state, true);
          }
        },
        cancelSelection: () => {
          state.aimingSlot = -1;
          state.selectedCrewUid = null;
          D.playSound("click");
          if (ui) ui.sync(state, true);
        },
        targetEnemyRoom: (roomId) => {
          C.targetEnemyRoom(state, roomId);
          if (ui) ui.sync(state, true);
        },
        adjustPower: (sysId, delta) => {
          S.adjustSystemPower(state, sysId, delta);
          if (ui) ui.sync(state, true);
        },
        armWeapon: (idx) => {
          C.armWeapon(state, idx);
          if (ui) ui.sync(state, true);
        },
        toggleAutoFire: (idx) => {
          if (state.weapons[idx]) {
            state.weapons[idx].autoFire = !state.weapons[idx].autoFire;
            D.playSound("click");
            if (ui) ui.sync(state, true);
          }
        },
        launchDrone: (droneId) => {
          C.launchDrone(state, droneId);
          if (ui) ui.sync(state, true);
        },
        setAllDoors: (open) => {
          for (const d of D.DOORS) {
            if (state.doors[d.id]) {
              state.doors[d.id].open = d.airlock ? false : Boolean(open);
            }
          }
          D.playSound("click");
        },
        jumpToNode: (nodeId) => {
          C.jumpToNode(state, nodeId, latestEnv);
          syncPauseState();
          if (ui) ui.sync(state, true);
        },
        resolveEventChoice: (idx) => {
          C.resolveEventChoice(state, idx, latestEnv);
          syncPauseState();
          if (ui) ui.sync(state, true);
        },
        buyShop: (action, val) => {
          C.buyShopItem(state, action, val);
          if (ui) ui.sync(state, true);
        },
        buyUpgrade: (kind) => {
          C.buyUpgrade(state, kind);
          if (ui) ui.sync(state, true);
        },
        resetRun: () => {
          reset();
          if (ui) ui.sync(state, true);
        },
      });
      ui.ensureDom();
    }
    return ui;
  }

  function onPointerDown(wx, wy, _sx, _sy, touchId, env) {
    latestEnv = env;
    if (state.modalOpen) return true;

    const isTouch = touchId != null || (typeof window !== "undefined" && window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    const enemyPad = isTouch ? 10 : 0;
    const doorRadius = isTouch ? 24 : 18;
    const crewRadius = isTouch ? 28 : 22;
    const alienRadius = isTouch ? 40 : 34;

    // 1. Viser ou cliquer sur une salle ennemie en combat
    if (state.combat) {
      const c = state.combat;
      for (const er of c.rooms) {
        const rx = c.enemyX + er.rx - er.w * 0.5 - enemyPad;
        const ry = c.enemyY + er.ry - er.h * 0.5 - enemyPad;
        if (wx >= rx && wx <= rx + er.w + enemyPad * 2 && wy >= ry && wy <= ry + er.h + enemyPad * 2) {
          C.targetEnemyRoom(state, er.id);
          if (ui) ui.sync(state, true);
          return true;
        }
      }
    }

    // 2. Cliquer sur une porte ou sas de la citadelle du Titanosaure
    for (const d of D.DOORS) {
      if (Math.hypot(wx - d.x, wy - d.y) <= doorRadius) {
        const ds = state.doors[d.id];
        if (ds) {
          ds.open = !ds.open;
          D.playSound("click");
          return true;
        }
      }
    }

    // 3. Cliquer sur un petit dinosaure allié pour le sélectionner
    for (let i = state.crew.length - 1; i >= 0; i--) {
      const cr = state.crew[i];
      if (Math.hypot(wx - cr.x, wy - cr.y) <= crewRadius) {
        state.selectedCrewUid = state.selectedCrewUid === cr.uid ? null : cr.uid;
        D.playSound("click");
        if (ui) ui.sync(state, true);
        return true;
      }
    }

    // 4. Si un petit dinosaure est sélectionné et on clique dans une salle -> l'y envoyer
    if (state.selectedCrewUid) {
      const sel = state.crew.find((c) => c.uid === state.selectedCrewUid);
      const targetRoom = S.getRoomAt(wx, wy);
      if (sel && targetRoom) {
        sel.targetRoomId = targetRoom.id;
        sel.path = S.findRoomPath(sel.roomId, targetRoom.id);
        D.playSound("click");
        S.addPopup(state, targetRoom.cx, targetRoom.cy - 18, `→ ${targetRoom.name}`, "#4ade80");
        if (ui) ui.sync(state, true);
        return true;
      }
    }

    // 5. Cliquer sur l'Alien -> ouvrir le panneau Commandement / Améliorations
    const alien = env && env.alien;
    if (alien && Math.hypot(wx - alien.x, wy - alien.y) <= alienRadius) {
      state.modalOpen = "upgrade";
      syncPauseState(env);
      if (ui) ui.sync(state, true);
      return true;
    }

    // 6. En pause tactique, empêcher le déplacement immédiat de l'alien
    if (state.tacticalPaused) return true;
    return false;
  }

  function onKeyDown(e) {
    if (e.key === "Escape") {
      if (state.modalOpen && state.modalOpen !== "event" && state.modalOpen !== "gameover") {
        state.modalOpen = null;
        syncPauseState();
      } else if (state.aimingSlot >= 0) {
        state.aimingSlot = -1;
      } else if (state.selectedCrewUid) {
        state.selectedCrewUid = null;
      }
      if (ui) ui.sync(state, true);
      return;
    }
    if (state.modalOpen) return;
    if (e.key === " ") {
      e.preventDefault();
      state.tacticalPaused = !state.tacticalPaused;
      D.playSound("click");
      if (ui) ui.sync(state, true);
    } else if (e.key === "1" || e.key === "2" || e.key === "3") {
      C.armWeapon(state, Number(e.key) - 1);
      if (ui) ui.sync(state, true);
    } else if (e.key === "m" || e.key === "M") {
      state.modalOpen = "map";
      syncPauseState();
      if (ui) ui.sync(state, true);
    } else if (e.key === "u" || e.key === "U") {
      state.modalOpen = "upgrade";
      syncPauseState();
      if (ui) ui.sync(state, true);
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
    const mod = window.AssemblageActors && window.AssemblageActors["titanosaure_ftl_dinos"];
    if (!p25d || typeof p25d.registerSource !== "function" || !mod) return;
    p25dAttached = true;
    p25d.registerSource(P25D_KEY, (push) => {
      for (const cr of state.crew) {
        push(cr.y, (ctx, projectPoint, eased, timeSec) => mod.drawCrewDino25D(ctx, cr, projectPoint, eased, timeSec, { selected: cr.uid === state.selectedCrewUid }), cr.x);
      }
      for (const b of state.boarders) {
        push(b.y, (ctx, projectPoint, eased, timeSec) => mod.drawCrewDino25D(ctx, b, projectPoint, eased, timeSec), b.x);
      }
    });
  }

  function detach25D() {
    if (!p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (p25d && typeof p25d.unregisterSource === "function") p25d.unregisterSource(P25D_KEY);
    p25dAttached = false;
  }

  function ensureReady(env) {
    latestEnv = env;
    const seed = (env && env.worldSeed) || 202653;
    state.seed = seed;
    if (!actorScriptRequested && env && typeof env.ensureActorScriptLoaded === "function") {
      actorScriptRequested = true;
      Promise.resolve(env.ensureActorScriptLoaded("titanosaure_ftl_dinos.js")).catch(() => {});
    }
    hydrateState(seed);
  }

  function update(dt, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    ensureUI();
    hideEngineHint();
    attachListeners();
    attach25D();

    if (!state.tacticalPaused && !state.modalOpen) {
      S.updateShipSystems(state, dt, timeSec, env);
      C.updateCombat(state, dt, timeSec, env);
    }
    if (timeSec - state.lastSaveAt > 5.0) {
      state.lastSaveAt = timeSec;
      saveState();
    }
    if (ui) ui.sync(state, false);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    ensureReady(env);
    ctx.save();
    if (state.shakeTimer > 0) {
      const s = state.shakeIntensity * (state.shakeTimer / 0.25);
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    S.drawWorldBefore(ctx, timeSec, state, env);
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    ensureReady(env);
    S.drawWorldAfter(ctx, timeSec, state, env);
  }

  function drawOverlay(ctx, viewW, viewH) {
    if (state.jumpFlash > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(186, 230, 253, ${state.jumpFlash * 0.55})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
    if (state.tacticalPaused) {
      ctx.save();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, viewW - 6, viewH - 6);
      ctx.restore();
    }
  }

  function getCompassTarget() {
    if (state.combat) {
      return { x: state.combat.enemyX, y: state.combat.enemyY, label: `${state.combat.icon} ${state.combat.name}`, color: "#f87171" };
    }
    return { x: 210, y: 0, label: "🧠 Pilotage (Carte FTL)", color: "#38bdf8" };
  }

  function reset(opts) {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    const seed = (latestEnv && latestEnv.worldSeed) || 202653;
    const preserve = Boolean(opts && (opts.fromSaveLoad || opts.preserveState));
    if (!preserve) {
      if (latestEnv && typeof latestEnv.clearBiomeState === "function") {
        latestEnv.clearBiomeState(BIOME_STATE_KEY);
      }
      if (typeof localStorage !== "undefined") {
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    }
    state = S.createInitialState(seed);
    hydratedSeed = (preserve || (opts && opts.fromNewGame)) ? null : seed;
    unloaded = Boolean(opts && opts.inactive);
    syncPauseState();
    if (!preserve && !(opts && opts.fromNewGame) && !(opts && opts.inactive) && latestEnv && typeof latestEnv.teleportAlien === "function") {
      latestEnv.teleportAlien(0, 0);
    }
  }

  function onUnload() {
    unloaded = true;
    saveState(true);
    restoreEngineHint();
    if (TF.loading && typeof TF.loading.hide === "function") TF.loading.hide();
    detachListeners();
    detach25D();
    state.modalOpen = false;
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("titanosaure_modal", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    reset({ preserveState: true, inactive: true });
  }

  function onBack(_env) {
    if (state.modalOpen && state.modalOpen !== "event" && state.modalOpen !== "gameover") {
      state.modalOpen = null;
      syncPauseState();
      if (ui) ui.sync(state, true);
      return true;
    }
    if (state.aimingSlot >= 0) {
      state.aimingSlot = -1;
      if (ui) ui.sync(state, true);
      return true;
    }
    if (state.selectedCrewUid) {
      state.selectedCrewUid = null;
      if (ui) ui.sync(state, true);
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Titanosaure FTL",
    description: "Jeu dérivé de Faster Than Light sur le dos d'un énorme dinosaure avec l'alien et votre équipage de petits dinosaures.",
    handlesAlienTap: () => true,
    isSpaceshipHidden: () => true,
    getCompassTarget,
    sampleElev: () => 0.25,
    sampleBiome: () => 0.5,
    sampleDetail: () => 0,
    sampleGroundColor: () => "#1c382c",
    isWalkable: (wx, wy) => S.isWalkable(wx, wy),
    resolveTerrainConstraint: (alien, prevX, prevY) => S.resolveTerrainConstraint(alien, prevX, prevY, state),
    generateChunk: () => ({ colliders: [], pickups: [], decals: [] }),
    drawChunk: () => {},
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
    showLoading: (biomeObj, statusText) => (TF.loading ? TF.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (TF.loading) TF.loading.update(statusText); },
    hideLoading: () => { if (TF.loading) TF.loading.hide(); },
    waitLoadingFrame: () => (TF.loading ? TF.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_titanosaure_ftl"] = generatorObj;
})();
