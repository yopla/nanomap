// Orchestrateur du biome Jurassik Tactics (HoMM × XCOM sur grille scrollable 20x20 avec les 20 dinosaures)
(function () {
  const GENERATOR_ID = "jurassik_tactics/biome_jurassik_tactics";
  const JT = (window.JurassikTacticsBiome = window.JurassikTacticsBiome || {});
  const D = JT.data;
  const M = JT.map;
  const C = JT.combat;
  const R = JT.render;

  let state = M.createInitialCampaignState(202667);
  let latestEnv = null;
  let ui = null;
  let hydratedSeed = null;
  let unloaded = false;

  // Interactions & scroll de carte 20x20
  let pointerDownInfo = null;
  let pointerClient = { x: 0, y: 0 };
  let keysHeld = new Set();
  let boundCanvas = null;
  let mouseMoveHandler = null;
  let wheelHandler = null;
  let touchStartHandler = null;
  let touchMoveHandler = null;
  let touchEndHandler = null;
  let pinchState = null;
  let suppressNextTapUntil = 0;
  let keyDownHandler = null;
  let keyUpHandler = null;
  let hiddenHintEl = null;
  let prevHintDisplay = "";
  let uiSyncAccum = 0;
  let lootTracker = null;

  function ensureLootTracker(env) {
    const e = env || latestEnv;
    if (!lootTracker && e && typeof e.createActivityLootTracker === "function") {
      lootTracker = e.createActivityLootTracker({
        source: "jurassik_tactics",
        sourceId: GENERATOR_ID,
        biomeId: "jurassik_tactics",
        timeRate: 2.0,
        minIntervalSec: 18,
        idleTimeoutSec: 30,
        dropOnMap: false,
        immediate: true,
        onGrant: (entries, meta) => {
          if (!state || !state.vfx || !Array.isArray(state.vfx.popups) || !entries || !entries.length) return;
          const u = (meta && meta.unit) || C.getActiveUnit(state) || state.units.find((x) => x.alive && x.faction === "ally");
          const gx = u ? u.gx : Math.floor(M.GRID_W * 0.5);
          const gy = u ? u.gy : Math.floor(M.GRID_H * 0.5);
          const first = entries[0];
          state.vfx.popups.push({
            x: (gx + 0.5) * M.BASE_TILE_SIZE,
            y: (gy + 0.1) * M.BASE_TILE_SIZE,
            text: `🎁 ${first.icon || "✨"} ${first.name || "Loot"}`,
            color: "#73fad1",
            life: 1.5,
            maxLife: 1.5,
          });
        },
      });
    }
    return lootTracker;
  }

  function bindActivityCallback() {
    state._onActivityAction = (weight, kind, unit) => {
      const tr = ensureLootTracker(latestEnv);
      if (tr) tr.recordAction(weight, { kind, unit });
    };
  }

  function isTouchViewport() {
    if (typeof window === "undefined") return false;
    return (
      (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) ||
      window.innerWidth <= 820 ||
      "ontouchstart" in window
    );
  }

  function clearPendingTarget() {
    state.pendingTarget = null;
    if (isTouchViewport()) {
      state.hoverTile = null;
      state.hoverPath = [];
      state.preview = null;
    }
  }

  const BIOME_STATE_KEY = "jurassik_tactics";
  let saveDebounceTimer = null;

  function storageKey(seed) {
    return `assemblage_jurassik_tactics_v1_${seed || 202667}`;
  }

  function buildStatePayload() {
    return {
      battleIndex: state.battleIndex,
      battlesWon: state.battlesWon,
      gold: state.gold,
      crystals: state.crystals,
      hero: JSON.parse(JSON.stringify(state.hero)),
      roster: JSON.parse(JSON.stringify(state.roster)),
      nextRosterSeq: state.nextRosterSeq,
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
      if (Number.isFinite(Number(data.gold))) state.gold = Math.max(0, Number(data.gold));
      if (Number.isFinite(Number(data.crystals))) state.crystals = Math.max(0, Number(data.crystals));
      if (Number.isFinite(Number(data.battlesWon))) state.battlesWon = Math.max(0, Number(data.battlesWon));
      if (Number.isFinite(Number(data.nextRosterSeq))) state.nextRosterSeq = Math.max(5, Number(data.nextRosterSeq));
      if (data.hero && typeof data.hero === "object") Object.assign(state.hero, JSON.parse(JSON.stringify(data.hero)));
      if (Array.isArray(data.roster) && data.roster.length > 0) state.roster = JSON.parse(JSON.stringify(data.roster));
      const bIdx = Number.isFinite(Number(data.battleIndex)) ? Math.max(0, Number(data.battleIndex)) : 0;
      M.startBattle(state, bIdx);
      if (migratedFromLegacy && latestEnv && typeof latestEnv.setBiomeState === "function") {
        commitSaveState();
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    if (!e || typeof e.setGamePaused !== "function") return;
    e.setGamePaused("jt_modal", Boolean(state.modalOpen));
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

  function updateHoverFromClient(clientX, clientY) {
    const canvas = (latestEnv && latestEnv.canvas) || boundCanvas;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = clientX - rect.left;
    const sy = clientY - rect.top;
    pointerClient = { x: clientX, y: clientY };
    const viewW = (latestEnv && latestEnv.viewW) || rect.width || window.innerWidth;
    const viewH = (latestEnv && latestEnv.viewH) || rect.height || window.innerHeight;
    const hit = R.screenToMap(state, sx, sy, viewW, viewH);

    if (!M.inBounds(hit.gx, hit.gy)) {
      state.hoverTile = null;
      state.hoverPath = [];
      state.preview = null;
      return;
    }

    state.hoverTile = { gx: hit.gx, gy: hit.gy };
    const active = C.getActiveUnit(state);
    if (state.phase !== "player_input" || !active || active.faction !== "ally") {
      state.hoverPath = [];
      state.preview = null;
      return;
    }

    if (state.selectedActionId === "move") {
      const k = M.tileKey(hit.gx, hit.gy);
      state.hoverPath = state.reachable && state.reachable.has(k)
        ? M.reconstructPath(state.reachable, active.gx, active.gy, hit.gx, hit.gy)
        : [];
      const uAt = M.getUnitAt(state.units, hit.gx, hit.gy);
      if (uAt && uAt.faction === "enemy") {
        // Aperçu tactique rapide de l'attaque de base au survol d'un ennemi
        state.preview = C.previewAction(state, active, "basic", hit.gx, hit.gy);
      } else {
        state.preview = null;
      }
    } else {
      state.hoverPath = [];
      state.preview = C.previewAction(state, active, state.selectedActionId, hit.gx, hit.gy);
    }
  }

  function executeConfirmedTarget() {
    if (!state.pendingTarget || state.phase !== "player_input") return false;
    const active = C.getActiveUnit(state);
    if (!active || active.faction !== "ally") return false;
    const { gx, gy, actionId } = state.pendingTarget;
    clearPendingTarget();

    if (String(actionId || "").startsWith("spell:")) {
      const spellId = actionId.slice(6);
      if (C.castHeroSpell(state, spellId, gx, gy, latestEnv)) {
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
        return true;
      }
      return false;
    }

    if (C.executeAbility(state, active, actionId, gx, gy, latestEnv)) {
      if (ui) ui.sync(state, latestEnv, pointerClient, true);
      return true;
    }
    if (ui) ui.sync(state, latestEnv, pointerClient, true);
    return false;
  }

  function handleTileClick(gx, gy, isTouchInput) {
    if (!M.inBounds(gx, gy)) return;
    if (state.phase !== "player_input") return;
    const active = C.getActiveUnit(state);
    if (!active || active.faction !== "ally") return;

    const useTouchPreview = Boolean(isTouchInput || isTouchViewport());

    // 1. Sort du Héros Alien sélectionné
    if (String(state.selectedActionId || "").startsWith("spell:")) {
      const spellId = state.selectedActionId.slice(6);
      const actKey = state.selectedActionId;
      if (useTouchPreview) {
        const prev = C.previewAction(state, active, actKey, gx, gy);
        if (
          state.pendingTarget &&
          state.pendingTarget.gx === gx &&
          state.pendingTarget.gy === gy &&
          state.pendingTarget.actionId === actKey &&
          prev.valid
        ) {
          executeConfirmedTarget();
          return;
        }
        state.hoverTile = { gx, gy };
        state.preview = prev;
        if (prev.valid) {
          state.pendingTarget = { gx, gy, actionId: actKey };
          D.playSound("click");
        } else {
          state.pendingTarget = null;
        }
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
        return;
      }
      if (C.castHeroSpell(state, spellId, gx, gy, latestEnv)) {
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
      }
      return;
    }

    // 2. Pouvoir ou Attaque sélectionné
    if (state.selectedActionId !== "move") {
      const actKey = state.selectedActionId;
      if (useTouchPreview) {
        const prev = C.previewAction(state, active, actKey, gx, gy);
        if (
          state.pendingTarget &&
          state.pendingTarget.gx === gx &&
          state.pendingTarget.gy === gy &&
          state.pendingTarget.actionId === actKey &&
          prev.valid
        ) {
          executeConfirmedTarget();
          return;
        }
        if (prev.valid) {
          state.hoverTile = { gx, gy };
          state.preview = prev;
          state.pendingTarget = { gx, gy, actionId: actKey };
          D.playSound("click");
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
          return;
        }
        // Si on touche une case vide hors cible en mode attaque, revenir au mode déplacement
        if (!M.getUnitAt(state.units, gx, gy)) {
          state.selectedActionId = "move";
          clearPendingTarget();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        } else {
          state.hoverTile = { gx, gy };
          state.preview = prev;
          state.pendingTarget = null;
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        }
        return;
      }
      if (C.executeAbility(state, active, actKey, gx, gy, latestEnv)) {
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
        return;
      }
      // Si on clique sur une case vide hors cible en mode attaque, revenir au mode déplacement
      if (!M.getUnitAt(state.units, gx, gy)) {
        state.selectedActionId = "move";
        state.preview = null;
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
      }
      return;
    }

    // 3. Mode déplacement : si clic direct sur un ennemi à portée -> aperçu tactile ou attaque de base
    const target = M.getUnitAt(state.units, gx, gy);
    if (target && target.faction === "enemy") {
      const p = C.previewAction(state, active, "basic", gx, gy);
      if (useTouchPreview) {
        if (
          state.pendingTarget &&
          state.pendingTarget.gx === gx &&
          state.pendingTarget.gy === gy &&
          state.pendingTarget.actionId === "basic" &&
          p.valid
        ) {
          executeConfirmedTarget();
          return;
        }
        state.hoverTile = { gx, gy };
        state.preview = p;
        if (p.valid) {
          state.pendingTarget = { gx, gy, actionId: "basic" };
          D.playSound("click");
        } else {
          state.pendingTarget = null;
        }
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
        return;
      }
      if (p.valid) {
        C.executeAbility(state, active, "basic", gx, gy, latestEnv);
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
        return;
      }
    }

    // 4. Déplacement sur une case atteignable
    clearPendingTarget();
    const k = M.tileKey(gx, gy);
    if (state.reachable && state.reachable.has(k)) {
      const path = M.reconstructPath(state.reachable, active.gx, active.gy, gx, gy);
      if (path.length > 0) {
        C.executeMove(state, active, path, latestEnv);
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
      }
    } else if (useTouchPreview) {
      if (ui) ui.sync(state, latestEnv, pointerClient, true);
    }
  }

  function ensureUI() {
    if (!ui && JT.ui && typeof document !== "undefined") {
      ui = JT.ui.createUI({
        openModal: (kind) => {
          state.modalOpen = kind;
          syncPauseState();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        closeModal: () => {
          if (state.modalOpen === "victory" || state.modalOpen === "defeat") return;
          state.modalOpen = null;
          syncPauseState();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        openShip: () => {
          if (latestEnv && typeof latestEnv.openShipUI === "function") latestEnv.openShipUI();
        },
        centerActive: () => {
          const active = C.getActiveUnit(state);
          if (active) R.focusTile(state, active.gx, active.gy, false);
        },
        focusUnit: (uid) => {
          const u = state.units.find((x) => x.uid === uid && x.alive);
          if (u) R.focusTile(state, u.gx, u.gy, false);
        },
        zoomBy: (delta) => {
          state.targetZoom = Math.max(0.55, Math.min(1.75, state.targetZoom + delta));
        },
        selectAction: (actId) => {
          const active = C.getActiveUnit(state);
          if (!active || active.faction !== "ally" || state.phase !== "player_input") return;
          clearPendingTarget();
          const act = C.findActionDef(active, actId);
          // Pouvoir personnel gratuit (ex. Buff 0 PA ou self-buff sans cible) -> exécuter au clic ou prévisualiser
          if (act && act.targetMode === "self" && act.aoeRadius === 0) {
            C.executeAbility(state, active, actId, active.gx, active.gy, latestEnv);
            if (ui) ui.sync(state, latestEnv, pointerClient, true);
            return;
          }
          state.selectedActionId = state.selectedActionId === actId ? "move" : actId;
          D.playSound("click");
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        selectSpell: (spellId) => {
          clearPendingTarget();
          state.selectedActionId = `spell:${spellId}`;
          state.selectedSpellId = spellId;
          state.modalOpen = null;
          syncPauseState();
          D.playSound("click");
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        confirmPendingTarget: () => {
          executeConfirmedTarget();
        },
        cancelPendingTarget: () => {
          clearPendingTarget();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        triggerOverwatch: () => {
          const active = C.getActiveUnit(state);
          if (active && state.phase === "player_input") {
            clearPendingTarget();
            C.executeOverwatch(state, active, latestEnv);
            if (ui) ui.sync(state, latestEnv, pointerClient, true);
          }
        },
        triggerWait: () => {
          const active = C.getActiveUnit(state);
          if (active && state.phase === "player_input") {
            clearPendingTarget();
            C.executeWait(state, active, latestEnv);
            if (ui) ui.sync(state, latestEnv, pointerClient, true);
          }
        },
        triggerDefend: () => {
          const active = C.getActiveUnit(state);
          if (active && state.phase === "player_input") {
            clearPendingTarget();
            C.executeDefend(state, active, latestEnv);
            if (ui) ui.sync(state, latestEnv, pointerClient, true);
          }
        },
        triggerEndTurn: () => {
          const active = C.getActiveUnit(state);
          if (active && state.phase === "player_input") {
            clearPendingTarget();
            C.endUnitTurn(state, active, latestEnv);
            if (ui) ui.sync(state, latestEnv, pointerClient, true);
          }
        },
        recruit: (speciesId) => {
          const res = C.recruitOrReinforce(state, speciesId);
          if (res && res.ok && typeof state._onActivityAction === "function") {
            state._onActivityAction(25, "citadel");
          }
          if (latestEnv && typeof latestEnv.showToast === "function") latestEnv.showToast(res.msg);
          saveState();
        },
        dismiss: (uid) => {
          C.dismissStack(state, uid);
          saveState();
        },
        upgradeHero: (statKey) => {
          const ok = C.upgradeHeroStat(state, statKey);
          if (ok && typeof state._onActivityAction === "function") {
            state._onActivityAction(25, "citadel");
          }
          saveState();
        },
        nextBattle: () => {
          clearPendingTarget();
          M.startBattle(state, state.battleIndex + 1);
          syncPauseState();
          saveState();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        retryBattle: () => {
          clearPendingTarget();
          M.startBattle(state, state.battleIndex);
          syncPauseState();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
        resetCampaign: () => {
          clearPendingTarget();
          reset();
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
        },
      });
    }
    return ui;
  }

  function attachListeners(env) {
    if (typeof window === "undefined") return;
    const canvas = env && env.canvas;
    if (canvas && boundCanvas !== canvas) {
      if (boundCanvas && mouseMoveHandler) boundCanvas.removeEventListener("mousemove", mouseMoveHandler);
      if (boundCanvas && wheelHandler) boundCanvas.removeEventListener("wheel", wheelHandler);
      if (boundCanvas && touchStartHandler) boundCanvas.removeEventListener("touchstart", touchStartHandler);
      if (boundCanvas && touchMoveHandler) boundCanvas.removeEventListener("touchmove", touchMoveHandler);
      if (boundCanvas && touchEndHandler) {
        boundCanvas.removeEventListener("touchend", touchEndHandler);
        boundCanvas.removeEventListener("touchcancel", touchEndHandler);
      }
      boundCanvas = canvas;
      mouseMoveHandler = (e) => {
        if (state.modalOpen) return;
        updateHoverFromClient(e.clientX, e.clientY);
      };
      wheelHandler = (e) => {
        if (state.modalOpen) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.1 : -0.1;
        state.targetZoom = Math.max(0.55, Math.min(1.75, state.targetZoom + delta));
      };
      touchStartHandler = (e) => {
        if (state.modalOpen) return;
        if (e.touches && e.touches.length === 2) {
          const t0 = e.touches[0];
          const t1 = e.touches[1];
          pinchState = {
            startDist: Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY)),
            startZoom: state.targetZoom,
            lastMidX: (t0.clientX + t1.clientX) * 0.5,
            lastMidY: (t0.clientY + t1.clientY) * 0.5,
          };
          pointerDownInfo = null;
          suppressNextTapUntil = performance.now() + 260;
        }
      };
      touchMoveHandler = (e) => {
        if (state.modalOpen || !pinchState || !e.touches || e.touches.length < 2) return;
        e.preventDefault();
        const t0 = e.touches[0];
        const t1 = e.touches[1];
        const dist = Math.max(10, Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY));
        const scale = dist / pinchState.startDist;
        state.targetZoom = Math.max(0.55, Math.min(1.75, pinchState.startZoom * scale));
        state.zoom = state.targetZoom;
        const midX = (t0.clientX + t1.clientX) * 0.5;
        const midY = (t0.clientY + t1.clientY) * 0.5;
        const dx = midX - pinchState.lastMidX;
        const dy = midY - pinchState.lastMidY;
        pinchState.lastMidX = midX;
        pinchState.lastMidY = midY;
        state.targetCamX -= dx / state.zoom;
        state.targetCamY -= dy / state.zoom;
        state.camX = state.targetCamX;
        state.camY = state.targetCamY;
        suppressNextTapUntil = performance.now() + 260;
      };
      touchEndHandler = (e) => {
        if (!e.touches || e.touches.length < 2) {
          if (pinchState) {
            pinchState = null;
            suppressNextTapUntil = performance.now() + 260;
          }
        }
      };
      canvas.addEventListener("mousemove", mouseMoveHandler);
      canvas.addEventListener("wheel", wheelHandler, { passive: false });
      canvas.addEventListener("touchstart", touchStartHandler, { passive: true });
      canvas.addEventListener("touchmove", touchMoveHandler, { passive: false });
      canvas.addEventListener("touchend", touchEndHandler, { passive: true });
      canvas.addEventListener("touchcancel", touchEndHandler, { passive: true });
    }

    if (!keyDownHandler) {
      keyDownHandler = (e) => {
        const tr = ensureLootTracker(latestEnv);
        if (tr) tr.touch();
        const k = String(e.key || "").toLowerCase();
        keysHeld.add(k);
        if (k === "escape") {
          if (state.modalOpen && state.modalOpen !== "victory" && state.modalOpen !== "defeat") {
            state.modalOpen = null;
            syncPauseState();
          } else if (state.pendingTarget) {
            clearPendingTarget();
          } else if (state.selectedActionId !== "move") {
            state.selectedActionId = "move";
            state.preview = null;
          }
          if (ui) ui.sync(state, latestEnv, pointerClient, true);
          return;
        }
        if (state.modalOpen) return;
        const active = C.getActiveUnit(state);
        if (k === "g") {
          state.modalOpen = "grimoire";
          syncPauseState();
        } else if (k === "c" || k === " ") {
          if (k === " ") e.preventDefault();
          if (active) R.focusTile(state, active.gx, active.gy, false);
        } else if (state.phase === "player_input" && active && active.faction === "ally") {
          if (k === "a") state.selectedActionId = "basic";
          else if (k === "1" && active.abilities[0]) state.selectedActionId = active.abilities[0].id;
          else if (k === "2" && active.abilities[1]) state.selectedActionId = active.abilities[1].id;
          else if (k === "3" && active.abilities[2]) state.selectedActionId = active.abilities[2].id;
          else if (k === "o") C.executeOverwatch(state, active, latestEnv);
          else if (k === "w") C.executeWait(state, active, latestEnv);
          else if (k === "d") C.executeDefend(state, active, latestEnv);
          else if (k === "e") C.endUnitTurn(state, active, latestEnv);
        }
        if (ui) ui.sync(state, latestEnv, pointerClient, true);
      };
      keyUpHandler = (e) => {
        keysHeld.delete(String(e.key || "").toLowerCase());
      };
      window.addEventListener("keydown", keyDownHandler);
      window.addEventListener("keyup", keyUpHandler);
    }
  }

  function detachListeners() {
    if (boundCanvas && mouseMoveHandler) boundCanvas.removeEventListener("mousemove", mouseMoveHandler);
    if (boundCanvas && wheelHandler) boundCanvas.removeEventListener("wheel", wheelHandler);
    if (boundCanvas && touchStartHandler) boundCanvas.removeEventListener("touchstart", touchStartHandler);
    if (boundCanvas && touchMoveHandler) boundCanvas.removeEventListener("touchmove", touchMoveHandler);
    if (boundCanvas && touchEndHandler) {
      boundCanvas.removeEventListener("touchend", touchEndHandler);
      boundCanvas.removeEventListener("touchcancel", touchEndHandler);
    }
    if (typeof window !== "undefined") {
      if (keyDownHandler) window.removeEventListener("keydown", keyDownHandler);
      if (keyUpHandler) window.removeEventListener("keyup", keyUpHandler);
    }
    boundCanvas = null;
    mouseMoveHandler = null;
    wheelHandler = null;
    touchStartHandler = null;
    touchMoveHandler = null;
    touchEndHandler = null;
    pinchState = null;
    keyDownHandler = null;
    keyUpHandler = null;
    keysHeld.clear();
  }

  function onPointerDown(wx, wy, sx, sy, touchId, env) {
    latestEnv = env;
    const tr = ensureLootTracker(env);
    if (tr) tr.touch();
    if (state.modalOpen || pinchState) return true;
    const isTouch = touchId !== null && touchId !== undefined && touchId !== "mouse";
    pointerDownInfo = {
      startSx: sx,
      startSy: sy,
      lastSx: sx,
      lastSy: sy,
      movedPx: 0,
      isTouch,
    };
    void wx;
    void wy;
    return true;
  }

  function onPointerMove(_wx, _wy, sx, sy, env) {
    latestEnv = env;
    if (!pointerDownInfo || state.modalOpen || pinchState) return true;
    const dx = sx - pointerDownInfo.lastSx;
    const dy = sy - pointerDownInfo.lastSy;
    pointerDownInfo.movedPx += Math.hypot(dx, dy);
    pointerDownInfo.lastSx = sx;
    pointerDownInfo.lastSy = sy;
    const dragThreshold = pointerDownInfo.isTouch ? 11 : 7;
    if (pointerDownInfo.movedPx > dragThreshold) {
      state.targetCamX -= dx / state.zoom;
      state.targetCamY -= dy / state.zoom;
      state.camX = state.targetCamX;
      state.camY = state.targetCamY;
    }
    return true;
  }

  function onPointerUp(env) {
    latestEnv = env;
    if (!pointerDownInfo) return true;
    const info = pointerDownInfo;
    pointerDownInfo = null;
    if (pinchState || performance.now() < suppressNextTapUntil) return true;
    const tapLimit = info.isTouch ? 13 : 8;
    if (!state.modalOpen && info.movedPx <= tapLimit) {
      const viewW = (env && env.viewW) || window.innerWidth;
      const viewH = (env && env.viewH) || window.innerHeight;
      const hit = R.screenToMap(state, info.lastSx, info.lastSy, viewW, viewH);
      handleTileClick(hit.gx, hit.gy, info.isTouch);
    }
    return true;
  }

  function ensureReady(env) {
    latestEnv = env;
    const seed = (env && env.worldSeed) || 202667;
    state.seed = seed;
    hydrateState(seed);
    bindActivityCallback();
    ensureLootTracker(env);
    if (!state._mobileZoomApplied && typeof window !== "undefined") {
      state._mobileZoomApplied = true;
      const vw = (env && env.viewW) || window.innerWidth;
      if (vw <= 540) {
        state.zoom = 0.76;
        state.targetZoom = 0.76;
      } else if (vw <= 820) {
        state.zoom = 0.86;
        state.targetZoom = 0.86;
      }
    }
  }

  function update(dt, timeSec, env) {
    if (unloaded) return;
    ensureReady(env);
    hideEngineHint();
    ensureUI();
    attachListeners(env);

    // Scroll clavier fluide sur la carte 20x20 (ZQSD / WASD / Flèches)
    if (!state.modalOpen) {
      const panSpeed = 480 / Math.max(0.5, state.zoom);
      let vx = 0;
      let vy = 0;
      if (keysHeld.has("arrowleft") || keysHeld.has("a") && false) { /* 'a' réservé attaque, flèches/q/z/s/d */ }
      if (keysHeld.has("arrowleft") || keysHeld.has("q")) vx -= 1;
      if (keysHeld.has("arrowright")) vx += 1;
      if (keysHeld.has("arrowup") || keysHeld.has("z")) vy -= 1;
      if (keysHeld.has("arrowdown") || keysHeld.has("s")) vy += 1;
      if (vx !== 0 || vy !== 0) {
        const len = Math.hypot(vx, vy);
        state.targetCamX += (vx / len) * panSpeed * dt;
        state.targetCamY += (vy / len) * panSpeed * dt;
      }
    }

    const viewW = (env && env.viewW) || 1280;
    const viewH = (env && env.viewH) || 720;
    R.updateCamera(state, dt, viewW, viewH);

    if (!state.modalOpen) {
      if (state.moveAnim) C.stepMoveAnimation(state, dt);
      C.stepEnemyAI(state, dt, env);
      C.updateVfx(state, dt);
      const tr = ensureLootTracker(env);
      if (tr) tr.tick(dt, { paused: false });
    }

    uiSyncAccum += dt;
    if (ui && uiSyncAccum >= 0.1) {
      uiSyncAccum = 0;
      ui.sync(state, env, pointerClient, false);
    }

    if (timeSec - state.lastSaveAt > 6.0) {
      state.lastSaveAt = timeSec;
      saveState();
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    ensureReady(env);
    R.drawBattlefield(ctx, viewW, viewH, timeSec, state);
  }

  function reset(opts) {
    if (saveDebounceTimer) {
      clearTimeout(saveDebounceTimer);
      saveDebounceTimer = null;
    }
    const seed = (latestEnv && latestEnv.worldSeed) || 202667;
    const preserve = Boolean(opts && (opts.fromSaveLoad || opts.preserveState));
    if (!preserve) {
      if (latestEnv && typeof latestEnv.clearBiomeState === "function") {
        latestEnv.clearBiomeState(BIOME_STATE_KEY);
      }
      if (typeof localStorage !== "undefined") {
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    }
    state = M.createInitialCampaignState(seed);
    lootTracker = null;
    hydratedSeed = (preserve || (opts && opts.fromNewGame)) ? null : seed;
    unloaded = Boolean(opts && opts.inactive);
    syncPauseState();
  }

  function onUnload() {
    unloaded = true;
    lootTracker = null;
    saveState(true);
    if (JT.loading && typeof JT.loading.hide === "function") JT.loading.hide();
    detachListeners();
    restoreEngineHint();
    state.modalOpen = false;
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("jt_modal", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    reset({ preserveState: true, inactive: true });
  }

  function onBack(_env) {
    if (state.modalOpen && state.modalOpen !== "victory" && state.modalOpen !== "defeat") {
      state.modalOpen = null;
      syncPauseState();
      if (ui) ui.sync(state, latestEnv, pointerClient, true);
      return true;
    }
    if (state.pendingTarget) {
      clearPendingTarget();
      if (ui) ui.sync(state, latestEnv, pointerClient, true);
      return true;
    }
    if (state.selectedActionId !== "move") {
      state.selectedActionId = "move";
      state.preview = null;
      if (ui) ui.sync(state, latestEnv, pointerClient, true);
      return true;
    }
    return false;
  }

  const nativeIds = D.DINO_SPECIES.map((s) => s.id);

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Jurassik Tactics",
    description: "Tactical au tour par tour dérivé de Heroes of Might & Magic et inspiré par XCOM sur carte scrollable 20×20 avec les dinosaures et leurs pouvoirs.",
    nativeActorIds: nativeIds,
    handlesAlienTap: () => true,
    isSpaceshipHidden: () => true,
    getCompassTarget: () => null,
    sampleElev: () => 0.25,
    sampleBiome: () => 0.5,
    sampleDetail: () => 0,
    sampleGroundColor: () => "#1f2e24",
    isWalkable: () => true,
    resolveTerrainConstraint: () => {},
    generateChunk: () => ({ colliders: [], pickups: [], decals: [] }),
    drawChunk: () => {},
    drawWorldBefore: () => {},
    drawWorldAfter: () => {},
    update,
    drawOverlay,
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
    showLoading: (biomeObj, statusText) => (JT.loading ? JT.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (JT.loading) JT.loading.update(statusText); },
    hideLoading: () => { if (JT.loading) JT.loading.hide(); },
    waitLoadingFrame: () => (JT.loading ? JT.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
    _startBattle: (idx) => M.startBattle(state, idx),
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_jurassik_tactics"] = generatorObj;
})();
