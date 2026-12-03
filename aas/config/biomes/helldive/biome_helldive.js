// Orchestrateur du biome Cratère (config/biomes/helldive/biome_helldive.html)
(function () {
  const GENERATOR_ID = "helldive/biome_helldive";
  const H = window.HelldiveBiome;

  const state = H.map.createInitialState();
  let latestEnv = null;
  let ui = null;
  let keyboardAttached = false;
  let mouseAttached = false;
  let p25dAttached = false;
  let alienBubbleAttached = false;
  let pendingArrivalBubble = true;
  let unloaded = false;

  const P25D_KEY = "helldive_biome_25d";
  const ashParticles = [];
  for (let i = 0; i < 42; i++) {
    ashParticles.push({
      x: Math.random(),
      y: Math.random(),
      vx: -0.02 - Math.random() * 0.03,
      vy: 0.03 + Math.random() * 0.04,
      r: 1.2 + Math.random() * 2.2,
      a: 0.25 + Math.random() * 0.45,
    });
  }

  function ensureUI() {
    if (!ui && H.ui && typeof document !== "undefined") {
      ui = H.ui.createUI({
        openTelescope,
        closeModals,
        regenerateMissions,
        validateSelectedMission,
        selectDropZone,
        deployMission,
        openMinimap,
        closeMinimap,
        toggleManualPause,
        openCompassChoices,
        quitMissionToHub,
        setTrainingMode,
        respawnTrainingRocks,
        selectHubWeaponById,
        toggleHubStratagemById,
        selectActiveWeapon,
        selectPauseWeapon: (idx) => selectActiveWeapon(idx, { fromPauseBubble: true }),
        cycleActiveWeapon,
        reloadWeapon: (opts) => {
          const fromPauseBubble = Boolean(opts && opts.fromPauseBubble);
          if (state.manualPaused && !fromPauseBubble) return;
          H.combat.startReload(state);
          if (fromPauseBubble && state.manualPaused) {
            state.manualPaused = false;
            syncPauseState();
            return;
          }
          if (ui) ui.sync(state, latestEnv, true);
        },
        reloadPauseWeapon: () => {
          H.combat.startReload(state);
          if (state.manualPaused) {
            state.manualPaused = false;
            syncPauseState();
            return;
          }
          if (ui) ui.sync(state, latestEnv, true);
        },
        selectStratagemSlot,
        inputStratagemDigit,
        quickReadyStratagem,
        cancelStratagemInput,
      });
      ui.ensureDom();
    }
    return ui;
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    const paused = Boolean(state.manualPaused || state.telescopeOpen || state.loadoutOpen || state.minimapOpen || state.debriefOpen);
    if (ui) ui.sync(state, e, true);
    if (e && typeof e.setGamePaused === "function") {
      e.setGamePaused("helldive_modal", paused);
    }
  }

  function toggleManualPause() {
    if (state.mode !== "mission" && state.mode !== "training") return;
    if (state.minimapOpen || state.debriefOpen || state.telescopeOpen || state.loadoutOpen) return;
    state.manualPaused = !state.manualPaused;
    if (state.manualPaused && state.combat) {
      state.combat.isFiring = false;
    }
    H.playSound("beep");
    syncPauseState();
  }

  function openTelescope() {
    if (state.mode !== "hub" && state.mode !== "training") return;
    ensureUI();
    const nextSeed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    state.missionBatch = H.data.generateMissionBatch(nextSeed);
    state.selectedMissionId = state.missionBatch[0] ? state.missionBatch[0].id : "";
    state.loadoutOpen = false;
    state.minimapOpen = false;
    state.telescopeOpen = true;
    if (ui) ui.renderTelescope(state);
    H.playSound("beep");
    syncPauseState();
  }

  function closeModals() {
    state.telescopeOpen = false;
    state.loadoutOpen = false;
    state.minimapOpen = false;
    state.debriefOpen = false;
    state.manualPaused = false;
    syncPauseState();
  }

  function regenerateMissions() {
    const nextSeed = (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0;
    state.missionBatch = H.data.generateMissionBatch(nextSeed);
    state.selectedMissionId = state.missionBatch[0] ? state.missionBatch[0].id : "";
    if (ui) ui.renderTelescope(state);
    H.playSound("beacon");
  }

  function validateSelectedMission() {
    const chosen = state.missionBatch.find((m) => m.id === state.selectedMissionId) || state.missionBatch[0];
    if (!chosen) return;
    state.mission = chosen;
    const rockDens = latestEnv ? Number(latestEnv.rockDensity ?? 1.0) : 1.0;
    state.world = H.map.generateMissionWorld(chosen, rockDens);
    state.dropZone = null;
    state.world.dropZone = null;
    state.telescopeOpen = false;
    state.loadoutOpen = true;
    state.loadoutDescOpen = false;
    ensureUI();
    if (ui) ui.renderLoadout(state);
    H.playSound("objective");
    syncPauseState();
  }

  function selectDropZone(wx, wy) {
    if (!state.world) return false;
    if (!H.map.isValidDropZone(state.world, wx, wy)) {
      H.playSound("alarm");
      return false;
    }
    const dz = { x: Math.round(wx), y: Math.round(wy) };
    state.dropZone = dz;
    state.world.dropZone = dz;
    H.playSound("objective");
    if (ui) ui.renderLoadout(state);
    return true;
  }

  function deployMission() {
    if (!state.mission) return;
    if (state.loadoutOpen && !state.dropZone) {
      H.playSound("alarm");
      if (ui && typeof ui.promptDropZone === "function") ui.promptDropZone();
      return;
    }
    const chosenDrop = state.dropZone
      ? { x: state.dropZone.x, y: state.dropZone.y }
      : { x: 0, y: 0 };
    const rockDens = latestEnv ? Number(latestEnv.rockDensity ?? 1.0) : 1.0;
    state.world = H.map.generateMissionWorld(state.mission, rockDens);
    state.dropZone = chosenDrop;
    state.world.dropZone = chosenDrop;
    state.mode = "mission";
    state.hubDropoff = null;
    state.loadoutOpen = false;
    state.telescopeOpen = false;
    state.minimapOpen = false;
    state.debriefOpen = false;
    state.manualPaused = false;
    state.armedStratagemIdx = -1;
    state.stratagemReadyIdx = -1;
    state.stratagemBuffer = [];
    state.extractionCode = [];
    state.extractionKeypad = [];
    state.highlightedStepId = "";
    if (Array.isArray(state.trainingRocks)) state.trainingRocks.length = 0;
    if (Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue.length = 0;
    state.trainingDestroyed = 0;

    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod && typeof actorMod.reset === "function") actorMod.reset();

    H.map.spawnMissionMonsters(state);
    H.combat.initMissionCombatState(state, latestEnv);
    syncPauseState();
    if (latestEnv && typeof latestEnv.teleportAlien === "function") {
      latestEnv.teleportAlien(chosenDrop.x, chosenDrop.y);
    }
    H.combat.snapCompanionToAlien(state, latestEnv);
    if (latestEnv && typeof latestEnv.showToast === "function") {
      latestEnv.showToast(`☄️ Déploiement : ${state.mission.codename} !`);
    }
  }

  function openMinimap() {
    ensureUI();
    state.minimapOpen = true;
    if (ui) ui.renderMinimap(state, latestEnv);
    H.playSound("beep");
    syncPauseState();
  }

  function closeMinimap() {
    state.minimapOpen = false;
    state.manualPaused = false;
    syncPauseState();
  }

  function openCompassChoices() {
    closeMinimap();
    const boussole = latestEnv && typeof latestEnv.getService === "function"
      ? latestEnv.getService("boussole_bis")
      : null;
    if (boussole && typeof boussole.openPicker === "function") {
      boussole.openPicker();
    } else if (latestEnv && typeof latestEnv.showToast === "function") {
      latestEnv.showToast("🧭 Extension Boussole non active dans cette partie.");
    }
  }

  function clearCombatArrays() {
    state.monsters.length = 0;
    state.turrets.length = 0;
    state.shieldDomes.length = 0;
    state.fireZones.length = 0;
    state.beacons.length = 0;
    state.orbitalEffects.length = 0;
    state.playerProjectiles.length = 0;
    state.laserBeams.length = 0;
    state.combat = null;
    state.shuttle = null;
    state.hubDropoff = null;
    state.armedStratagemIdx = -1;
    state.stratagemReadyIdx = -1;
    state.stratagemBuffer = [];
    state.extractionCode = [];
    state.extractionKeypad = [];
    state.highlightedStepId = "";
  }

  function setTrainingMode(enabled) {
    if (state.mode === "mission") return;
    const on = Boolean(enabled);
    if (on) {
      state.mode = "training";
      state.trainingDestroyed = 0;
      H.combat.initTrainingCombatState(state, latestEnv);
      H.map.spawnTrainingRocks(state, latestEnv);
      H.playSound("objective");
    } else {
      state.mode = "hub";
      if (Array.isArray(state.trainingRocks)) state.trainingRocks.length = 0;
      if (Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue.length = 0;
      state.trainingDestroyed = 0;
      clearCombatArrays();
      H.playSound("beep");
    }
    if (ui && state.minimapOpen) {
      ui.renderMinimap(state, latestEnv);
    }
    syncPauseState();
    if (ui) ui.sync(state, latestEnv, true);
  }

  function respawnTrainingRocks() {
    if (state.mode !== "training") return;
    H.map.spawnTrainingRocks(state, latestEnv);
    H.playSound("beacon");
    if (ui && state.minimapOpen) {
      ui.renderMinimap(state, latestEnv);
    }
    if (ui) ui.sync(state, latestEnv, true);
  }

  function selectHubWeaponById(weaponId) {
    if (state.mode === "mission") return;
    if (!H.data.WEAPONS.some((w) => w.id === weaponId)) return;
    if (!Array.isArray(state.selectedWeaponIds) || state.selectedWeaponIds.length === 0) {
      state.selectedWeaponIds = [weaponId];
      state.activeWeaponIdx = 0;
    } else {
      const existingIdx = state.selectedWeaponIds.indexOf(weaponId);
      if (existingIdx >= 0) {
        state.activeWeaponIdx = existingIdx;
      } else if (state.selectedWeaponIds.length < 2) {
        state.selectedWeaponIds.push(weaponId);
        state.activeWeaponIdx = state.selectedWeaponIds.length - 1;
      } else {
        const slotIdx = Math.max(0, Math.min(1, Number(state.activeWeaponIdx) || 0));
        state.selectedWeaponIds[slotIdx] = weaponId;
        state.activeWeaponIdx = slotIdx;
      }
    }
    state.selectedWeaponId = weaponId;
    if (state.mode === "training" && state.combat) {
      const idx = state.activeWeaponIdx;
      const wp = H.combat.getWeaponById(weaponId);
      if (!Array.isArray(state.combat.weaponStates)) state.combat.weaponStates = [];
      state.combat.weaponStates[idx] = { id: wp.id, ammo: wp.magSize, heat: 0, overheated: false };
      state.combat.ammo = wp.magSize;
      state.combat.heat = 0;
      state.combat.overheated = false;
      state.combat.reloading = false;
      state.combat.reloadTimer = 0;
      state.combat.fireCd = 0;
    }
    H.playSound("beep");
    if (ui && state.minimapOpen) ui.renderMinimap(state, latestEnv);
    if (ui) ui.sync(state, latestEnv, true);
  }

  function toggleHubStratagemById(stratId) {
    if (state.mode === "mission") return;
    if (!H.data.STRATAGEMS.some((s) => s.id === stratId)) return;
    if (!Array.isArray(state.selectedStratagemIds)) state.selectedStratagemIds = [];
    const idx = state.selectedStratagemIds.indexOf(stratId);
    if (idx >= 0) {
      if (state.selectedStratagemIds.length > 1) {
        state.selectedStratagemIds.splice(idx, 1);
      }
    } else {
      if (state.selectedStratagemIds.length >= 4) state.selectedStratagemIds.shift();
      state.selectedStratagemIds.push(stratId);
    }
    if (state.mode === "training" && state.combat) {
      state.combat.stratCooldowns = state.selectedStratagemIds.map(() => 0);
      state.armedStratagemIdx = -1;
      state.stratagemReadyIdx = -1;
      state.stratagemBuffer = [];
    }
    H.playSound("beep");
    if (ui && state.minimapOpen) ui.renderMinimap(state, latestEnv);
    if (ui) ui.sync(state, latestEnv, true);
  }

  function quitMissionToHub() {
    state.mode = "hub";
    state.minimapOpen = false;
    state.debriefOpen = false;
    state.telescopeOpen = false;
    state.loadoutOpen = false;
    state.manualPaused = false;
    if (Array.isArray(state.trainingRocks)) state.trainingRocks.length = 0;
    if (Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue.length = 0;
    state.trainingDestroyed = 0;
    clearCombatArrays();
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod && typeof actorMod.reset === "function") actorMod.reset();
    syncPauseState();
    if (latestEnv && typeof latestEnv.teleportAlien === "function") {
      latestEnv.teleportAlien(115, 70);
    }
    H.combat.snapCompanionToAlien(state, latestEnv);
    if (latestEnv && typeof latestEnv.showToast === "function") {
      latestEnv.showToast("🌋 Retour au Cratère d'Origine");
    }
  }

  function returnToHubAfterVictory(env) {
    const e = env || latestEnv;
    const rewards = Array.isArray(state.stats && state.stats.rewards) ? state.stats.rewards : [];
    state.mode = "hub";
    state.minimapOpen = false;
    state.debriefOpen = false;
    state.telescopeOpen = false;
    state.loadoutOpen = false;
    state.manualPaused = false;
    if (Array.isArray(state.trainingRocks)) state.trainingRocks.length = 0;
    if (Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue.length = 0;
    state.trainingDestroyed = 0;
    clearCombatArrays();
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod && typeof actorMod.reset === "function") actorMod.reset();
    syncPauseState(e);
    H.combat.startHubDropoff(state, e, 115, 70);
    if (e && typeof e.showToast === "function") {
      const rwText = rewards.length > 0
        ? ` — ${rewards.map((r) => `${r.icon} ${r.name}`).join(" • ")}`
        : "";
      e.showToast(`🏆 Extraction réussie !${rwText}`);
    }
  }

  function selectActiveWeapon(idx, opts) {
    const fromPauseBubble = Boolean(opts && opts.fromPauseBubble);
    if (state.manualPaused && !fromPauseBubble) return;
    const alreadyActive = Number(state.activeWeaponIdx) === Number(idx);
    if (!alreadyActive) {
      if (!H.combat.switchWeapon(state, idx, latestEnv)) return;
    } else if (fromPauseBubble) {
      H.playSound("beep");
    }
    if (fromPauseBubble && state.manualPaused) {
      state.manualPaused = false;
      syncPauseState();
      return;
    }
    if (ui && state.minimapOpen) ui.renderMinimap(state, latestEnv);
    if (ui) ui.sync(state, latestEnv, true);
  }

  function cycleActiveWeapon() {
    const ids = Array.isArray(state.selectedWeaponIds) && state.selectedWeaponIds.length > 0
      ? state.selectedWeaponIds
      : [state.selectedWeaponId || H.data.WEAPONS[0].id];
    if (ids.length <= 1) return;
    const cur = Math.max(0, Math.min(ids.length - 1, Number(state.activeWeaponIdx) || 0));
    const nextIdx = (cur + 1) % ids.length;
    selectActiveWeapon(nextIdx);
  }

  function generateExtractionSequence() {
    const digits = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
    const keypad = digits.slice();
    for (let i = keypad.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = keypad[i];
      keypad[i] = keypad[j];
      keypad[j] = tmp;
    }
    const code = [];
    for (let i = 0; i < 5; i++) {
      code.push(digits[Math.floor(Math.random() * digits.length)]);
    }
    state.extractionCode = code;
    state.extractionKeypad = keypad;
  }

  function selectStratagemSlot(slotIdx) {
    if ((state.mode !== "mission" && state.mode !== "training") || !state.combat) return;
    if (state.minimapOpen || state.debriefOpen || state.telescopeOpen || state.loadoutOpen) return;
    if (slotIdx === 99) {
      if (state.mode !== "mission") return;
      const alien = latestEnv && latestEnv.alien ? latestEnv.alien : { x: 0, y: 0 };
      const allDone = Boolean(state.world && state.world.objectives.every((o) => o.completed));
      const nearPad = Boolean(
        state.world &&
        state.world.extraction &&
        Math.hypot(alien.x - state.world.extraction.x, alien.y - state.world.extraction.y) <= state.world.extraction.r + 35
      );
      if (!allDone || !nearPad || (state.shuttle && state.shuttle.active)) {
        H.playSound("alarm");
        return;
      }
    } else if ((state.combat.stratCooldowns[slotIdx] || 0) > 0) {
      H.playSound("alarm");
      return;
    }
    if (state.stratagemReadyIdx === slotIdx) {
      state.stratagemReadyIdx = -1;
      H.playSound("beep");
      if (ui) ui.sync(state, latestEnv, true);
      return;
    }
    if (state.armedStratagemIdx === slotIdx) {
      state.armedStratagemIdx = -1;
      state.stratagemBuffer = [];
      state.extractionCode = [];
      state.extractionKeypad = [];
      H.playSound("beep");
      if (ui) ui.sync(state, latestEnv, true);
      return;
    }
    if (slotIdx === 99) {
      state.armedStratagemIdx = 99;
      state.stratagemBuffer = [];
      state.stratagemReadyIdx = -1;
      generateExtractionSequence();
      H.playSound("beep");
    } else {
      state.armedStratagemIdx = -1;
      state.stratagemBuffer = [];
      state.extractionCode = [];
      state.extractionKeypad = [];
      state.stratagemReadyIdx = slotIdx;
      H.playSound("objective");
    }
    if (ui) ui.sync(state, latestEnv, true);
  }

  function inputStratagemDigit(digit) {
    if (state.armedStratagemIdx !== 99) return;
    const code = Array.isArray(state.extractionCode) ? state.extractionCode : [];
    if (code.length === 0) return;
    const expected = code[state.stratagemBuffer.length];
    if (String(digit) === String(expected)) {
      state.stratagemBuffer.push(String(digit));
      H.playSound("beep");
      if (state.stratagemBuffer.length >= code.length) {
        completeStratagemCode();
        return;
      }
    } else {
      state.stratagemBuffer = [];
      H.playSound("alarm");
    }
    if (ui) ui.sync(state, latestEnv, true);
  }

  function completeStratagemCode() {
    const slot = state.armedStratagemIdx;
    state.armedStratagemIdx = -1;
    state.stratagemBuffer = [];
    state.extractionCode = [];
    state.extractionKeypad = [];
    if (slot === 99) {
      H.combat.throwStratagemBeacon(state, 99, undefined, undefined, latestEnv);
      if (state.manualPaused && latestEnv && typeof latestEnv.setGamePaused === "function") {
        latestEnv.setGamePaused("helldive_redraw", false);
      }
    } else {
      state.stratagemReadyIdx = slot;
      H.playSound("objective");
      if (latestEnv && latestEnv.showToast) {
        latestEnv.showToast("🎯 Balise armée : touchez la cible pour lancer !");
      }
    }
    if (ui) ui.sync(state, latestEnv, true);
  }

  function quickReadyStratagem() {
    if (state.armedStratagemIdx < 0 || state.armedStratagemIdx === 99) return;
    completeStratagemCode();
  }

  function cancelStratagemInput() {
    state.armedStratagemIdx = -1;
    state.stratagemBuffer = [];
    state.extractionCode = [];
    state.extractionKeypad = [];
    state.stratagemReadyIdx = -1;
    if (ui) ui.sync(state, latestEnv, true);
  }

  function onKeyDown(e) {
    if (latestEnv && typeof latestEnv.isPausedExternally === "function" && latestEnv.isPausedExternally("helldive_modal")) {
      return;
    }
    if (state.mode === "hub") {
      if (e.key === "e" || e.key === "E") {
        const alien = latestEnv && latestEnv.alien;
        if (alien && Math.hypot(alien.x - H.map.TELESCOPE_POS.x, alien.y - H.map.TELESCOPE_POS.y) <= 95) {
          openTelescope();
        }
      } else if (e.key === "m" || e.key === "M" || e.key === "Tab") {
        e.preventDefault();
        if (state.minimapOpen) closeMinimap();
        else openMinimap();
      } else if (e.key === "Escape" && (state.telescopeOpen || state.loadoutOpen || state.minimapOpen)) {
        closeModals();
      }
      return;
    }

    if (state.mode !== "mission" && state.mode !== "training") return;
    if (e.key === "Escape") {
      if (state.minimapOpen) closeMinimap();
      else if (state.telescopeOpen || state.loadoutOpen) closeModals();
      else if (state.armedStratagemIdx >= 0 || state.stratagemReadyIdx >= 0) cancelStratagemInput();
      else if (state.manualPaused) toggleManualPause();
      return;
    }
    if ((e.key === "p" || e.key === "P") && !state.minimapOpen && !state.debriefOpen && !state.telescopeOpen && !state.loadoutOpen) {
      e.preventDefault();
      toggleManualPause();
      return;
    }
    if (e.key === "m" || e.key === "M" || e.key === "Tab") {
      e.preventDefault();
      if (state.minimapOpen) closeMinimap();
      else openMinimap();
      return;
    }
    if (state.minimapOpen || state.debriefOpen || state.telescopeOpen || state.loadoutOpen) return;

    if (state.armedStratagemIdx === 99) {
      if (e.key >= "1" && e.key <= "9") {
        e.preventDefault();
        inputStratagemDigit(e.key);
        return;
      }
    } else if (state.armedStratagemIdx >= 0 && e.key === "Enter") {
      e.preventDefault();
      quickReadyStratagem();
      return;
    }

    if (e.key >= "1" && e.key <= "4") {
      selectStratagemSlot(Number(e.key) - 1);
      return;
    } else if (e.key === "5" && state.mode === "mission") {
      selectStratagemSlot(99);
      return;
    }

    if (state.manualPaused) return;

    if (state.mode === "training" && (e.key === "e" || e.key === "E")) {
      const alien = latestEnv && latestEnv.alien;
      if (alien && Math.hypot(alien.x - H.map.TELESCOPE_POS.x, alien.y - H.map.TELESCOPE_POS.y) <= 95) {
        openTelescope();
        return;
      }
    }

    if (e.key === "r" || e.key === "R") {
      H.combat.startReload(state);
    } else if (e.key === " " || e.key === "f" || e.key === "F") {
      if (state.combat) state.combat.isFiring = true;
    }
  }

  function onKeyUp(e) {
    if ((e.key === " " || e.key === "f" || e.key === "F") && state.combat) {
      state.combat.isFiring = false;
    }
  }

  function onMouseDown(e) {
    if (latestEnv && typeof latestEnv.isPausedExternally === "function" && latestEnv.isPausedExternally("helldive_modal")) {
      return;
    }
    if ((state.mode !== "mission" && state.mode !== "training") || !state.combat || state.manualPaused || state.minimapOpen || state.debriefOpen || state.telescopeOpen || state.loadoutOpen) return;
    if (e.button === 2 && latestEnv && typeof latestEnv.screenToWorld === "function" && latestEnv.canvas) {
      const rect = latestEnv.canvas.getBoundingClientRect();
      const w = latestEnv.screenToWorld(e.clientX - rect.left, e.clientY - rect.top);
      const alien = latestEnv.alien || { x: 0, y: 0 };
      state.combat.aimAngle = Math.atan2(w.y - alien.y, w.x - alien.x);
      state.combat.isFiring = true;
    }
  }

  function onMouseUp(e) {
    if (e.button === 2 && state.combat) {
      state.combat.isFiring = false;
    }
  }

  function onPausedCanvasPointerDown(e) {
    if (!state.manualPaused) return;
    if (state.mode !== "mission" && state.mode !== "training") return;
    if (state.minimapOpen || state.debriefOpen || state.telescopeOpen || state.loadoutOpen) return;
    if (latestEnv && typeof latestEnv.isPausedExternally === "function" && latestEnv.isPausedExternally("helldive_modal")) {
      return;
    }
    if (!latestEnv || !latestEnv.canvas || typeof latestEnv.screenToWorld !== "function") return;
    if (e.target !== latestEnv.canvas) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    const rect = latestEnv.canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const w = latestEnv.screenToWorld(sx, sy);
    if (state.combat && state.stratagemReadyIdx >= 0) {
      e.preventDefault();
      e.stopPropagation();
      H.combat.throwStratagemBeacon(state, state.stratagemReadyIdx, w.x, w.y, latestEnv);
      if (ui) ui.sync(state, latestEnv, true);
      if (typeof latestEnv.setGamePaused === "function") {
        latestEnv.setGamePaused("helldive_redraw", false);
      }
      return;
    }
    const alien = latestEnv.alien;
    if (alien && Math.hypot(w.x - alien.x, w.y - alien.y) <= 42) {
      e.preventDefault();
      e.stopPropagation();
      openMinimap();
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    toggleManualPause();
  }

  function attachListeners() {
    if (typeof window === "undefined") return;
    if (!keyboardAttached) {
      keyboardAttached = true;
      window.addEventListener("keydown", onKeyDown);
      window.addEventListener("keyup", onKeyUp);
    }
    if (!mouseAttached) {
      mouseAttached = true;
      window.addEventListener("mousedown", onMouseDown);
      window.addEventListener("mouseup", onMouseUp);
      window.addEventListener("pointerdown", onPausedCanvasPointerDown);
    }
  }

  function detachListeners() {
    if (typeof window === "undefined") return;
    if (keyboardAttached) {
      keyboardAttached = false;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    }
    if (mouseAttached) {
      mouseAttached = false;
      window.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mouseup", onMouseUp);
      window.removeEventListener("pointerdown", onPausedCanvasPointerDown);
    }
  }

  function attachAlienBubble(env) {
    if (alienBubbleAttached) return;
    const svc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
    if (!svc || typeof svc.register !== "function") return;
    alienBubbleAttached = true;
    svc.register({
      id: "helldive_tactical",
      icon: "🗺️",
      color: "#ffb703",
      order: 30,
      isVisible: () => !unloaded && state.mode !== "mission",
      onClick: () => openMinimap(),
    });
  }

  function detachAlienBubble() {
    if (!alienBubbleAttached) return;
    const svc = latestEnv && typeof latestEnv.getService === "function" ? latestEnv.getService("alien_bubbles") : null;
    if (svc && typeof svc.unregister === "function") {
      svc.unregister("helldive_tactical");
    }
    alienBubbleAttached = false;
  }

  function attach25D() {
    if (p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (!p25d || typeof p25d.registerSource !== "function") return;
    p25dAttached = true;
    p25d.registerSource(P25D_KEY, (push) => {
      const env = latestEnv || {};
      if (state.companion && !state.companion.hidden) {
        push(state.companion.y, (ctx, projectPoint, eased, timeSec) => {
          H.combat.drawCompanion25D(ctx, projectPoint, eased, timeSec, state, env);
        }, state.companion.x);
      }
      if (state.mode === "hub" || state.mode === "training") {
        push(H.map.TELESCOPE_POS.y, (ctx, projectPoint) => {
          const pt = projectPoint(H.map.TELESCOPE_POS.x, H.map.TELESCOPE_POS.y, 12);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.scale(pt.scale, pt.scale);
          ctx.translate(-H.map.TELESCOPE_POS.x, -H.map.TELESCOPE_POS.y);
          H.map.drawHubProps(ctx, env.timeSec || 0, state, env);
          ctx.restore();
        }, H.map.TELESCOPE_POS.x);
        if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
          for (const rk of state.trainingRocks) {
            push(rk.y, (ctx, projectPoint, _eased, timeSec) => {
              const pt = projectPoint(rk.x, rk.y, rk.r * 0.45);
              ctx.save();
              ctx.translate(pt.x, pt.y);
              ctx.scale(pt.scale, pt.scale);
              ctx.translate(-rk.x, -rk.y);
              H.map.drawSingleTrainingRock(ctx, rk, timeSec);
              ctx.restore();
            }, rk.x);
          }
        }
        return;
      }
      if (state.mode === "mission") {
        for (const m of state.monsters) {
          const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
          if (actorMod) {
            push(m.y, (ctx, projectPoint, eased, timeSec) => actorMod.draw25D(ctx, m, projectPoint, eased, timeSec, env), m.x);
          }
        }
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

  function reset() {
    const fresh = H.map.createInitialState();
    Object.assign(state, fresh);
    pendingArrivalBubble = true;
    unloaded = false;
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod && typeof actorMod.reset === "function") actorMod.reset();
    syncPauseState();
  }

  function onUnload() {
    unloaded = true;
    if (H.loading && typeof H.loading.hide === "function") H.loading.hide();
    detachListeners();
    detach25D();
    detachAlienBubble();
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("helldive_modal", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    reset();
    unloaded = true;
  }

  function onPointerDown(wx, wy, sx, sy, _touchId, env) {
    latestEnv = env;
    attachAlienBubble(env);
    const alien = env && env.alien;
    if (state.mode === "hub" || state.mode === "training") {
      if (state.mode === "training" && state.combat && state.stratagemReadyIdx >= 0) {
        H.combat.throwStratagemBeacon(state, state.stratagemReadyIdx, wx, wy, env);
        if (ui) ui.sync(state, env, true);
        return true;
      }
      if (Math.hypot(wx - H.map.TELESCOPE_POS.x, wy - H.map.TELESCOPE_POS.y) <= 52) {
        openTelescope();
        return true;
      }
      return false;
    }

    if (state.mode === "mission" && state.combat) {
      if (state.stratagemReadyIdx >= 0) {
        H.combat.throwStratagemBeacon(state, state.stratagemReadyIdx, wx, wy, env);
        if (ui) ui.sync(state, env, true);
        return true;
      }
      if (alien && Math.hypot(wx - alien.x, wy - alien.y) <= 36) {
        openMinimap();
        return true;
      }
    }
    return false;
  }

  function onPointerMove(wx, wy, _sx, _sy, env) {
    latestEnv = env;
    if (state.mode === "hub" || state.mode === "training") {
      state.hoveredTelescope = Math.hypot(wx - H.map.TELESCOPE_POS.x, wy - H.map.TELESCOPE_POS.y) <= 52;
    }
    return false;
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    if (unloaded) return;
    ensureUI();
    attachListeners();
    attach25D();
    attachAlienBubble(env);

    if (
      pendingArrivalBubble &&
      state.mode === "hub" &&
      !state.minimapOpen &&
      !state.telescopeOpen &&
      !state.loadoutOpen &&
      !state.debriefOpen
    ) {
      const bubbleSvc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
      if (bubbleSvc && typeof bubbleSvc.open === "function") {
        if (bubbleSvc.open({ onlyId: "helldive_tactical" })) {
          pendingArrivalBubble = false;
        }
      }
    }

    const wind = 0.8;
    for (const ap of ashParticles) {
      ap.x = (ap.x + ap.vx * wind * dt + 1) % 1;
      ap.y = (ap.y + ap.vy * dt + 1) % 1;
    }

    if (state.manualPaused || (env && typeof env.isPausedExternally === "function" && env.isPausedExternally("helldive_modal"))) {
      if (state.combat) state.combat.isFiring = false;
      return;
    }

    H.combat.updateCompanion(state, dt, timeSec, env);

    if ((state.mode === "mission" || state.mode === "training") && state.combat) {
      H.combat.updateMission(state, dt, timeSec, env);
      if (state.mode === "mission" && state.combat.phase === "victory") {
        returnToHubAfterVictory(env);
      } else if (state.mode === "mission" && state.combat.phase === "defeat" && !state.debriefOpen) {
        state.debriefOpen = true;
        if (ui) ui.showDebrief(state);
        syncPauseState(env);
      }
    }
    if (state.mode === "hub" && state.hubDropoff && state.hubDropoff.active) {
      H.combat.updateHubDropoff(state, dt, timeSec, env);
    }

    if (ui) ui.sync(state, env);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    latestEnv = env;
    const is25D = typeof window !== "undefined" && Boolean(window.Assemblage25DActive);
    const alienY = env && env.alien ? Number(env.alien.y) || 0 : 0;
    if (state.mode === "hub" || state.mode === "training") {
      H.map.drawHubProps(ctx, timeSec, state, env);
      if (state.mode === "training") {
        H.map.drawFireZones(ctx, state);
        if (is25D) {
          H.map.drawStratagemDeployables(ctx, state);
          H.combat.drawCombatWorld(ctx, timeSec, state, env);
        }
      }
    } else if (state.mode === "mission") {
      H.map.drawMissionGround(ctx, timeSec, state);
    }
    if (!is25D && state.companion && !state.companion.hidden && state.companion.y < alienY) {
      H.combat.drawCompanion(ctx, timeSec, state, env);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    latestEnv = env;
    const is25D = typeof window !== "undefined" && Boolean(window.Assemblage25DActive);
    const alienY = env && env.alien ? Number(env.alien.y) || 0 : 0;
    if (!is25D && state.companion && !state.companion.hidden && state.companion.y >= alienY) {
      H.combat.drawCompanion(ctx, timeSec, state, env);
    }
    if (state.mode === "training") {
      H.map.drawTrainingRocks(ctx, timeSec, state);
      H.map.drawStratagemDeployables(ctx, state);
      H.combat.drawCombatWorld(ctx, timeSec, state, env);
    } else if (state.mode === "mission") {
      H.map.drawMissionPropsAndStructures(ctx, timeSec, state);
      H.combat.drawCombatWorld(ctx, timeSec, state, env);
    }
    if (state.mode === "hub" && state.hubDropoff && state.hubDropoff.active) {
      H.combat.drawHubDropoff(ctx, timeSec, state, env);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    latestEnv = env;
    const wInt = env && env.biome && env.biome.weatherIntensity !== undefined ? Number(env.biome.weatherIntensity) : 0.8;
    if (wInt > 0.05) {
      ctx.save();
      ctx.fillStyle = "rgba(255, 160, 80, 0.55)";
      for (const ap of ashParticles) {
        ctx.globalAlpha = ap.a * H.clamp(wInt, 0.2, 1);
        ctx.beginPath();
        ctx.arc(ap.x * viewW, ap.y * viewH, ap.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
    if (state.mode === "mission" || state.mode === "training") {
      H.combat.drawCombatOverlay(ctx, viewW, viewH, timeSec, state, env);
    }
  }

  function getCreatures() {
    if (state.mode !== "mission") return [];
    return state.monsters.map((m, idx) => ({
      kind: m.actorId,
      actorId: m.actorId,
      ref: m,
      idx,
      x: m.x,
      y: m.y,
      r: m.radius,
      hp: m.hp,
      maxHp: m.maxHp,
      hostile: true,
    }));
  }

  function damageCreature(creature, dmg, knockX = 0, knockY = 0, _opts = null) {
    if (!creature || !creature.ref || state.mode !== "mission") return { hit: false, killed: false };
    const idx = state.monsters.indexOf(creature.ref);
    if (idx < 0) return { hit: false, killed: false };
    return H.combat.damageMonster(state, creature.ref, idx, dmg, knockX, knockY, null, latestEnv);
  }

  function onProjectileHit(wx, wy, radius, env, opts = null) {
    if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
      const dmg = Number(opts && opts.damage) > 0 ? Number(opts.damage) : 20;
      for (let i = state.trainingRocks.length - 1; i >= 0; i--) {
        const rk = state.trainingRocks[i];
        if (Math.hypot(wx - rk.x, wy - rk.y) <= rk.r + radius) {
          if (!(opts && opts.remote)) {
            H.combat.damageTrainingRock(state, rk, i, dmg, opts, env);
          }
          return true;
        }
      }
      return false;
    }
    if (state.mode !== "mission") return false;
    const dmg = Number(opts && opts.damage) > 0 ? Number(opts.damage) : 20;
    for (let i = state.monsters.length - 1; i >= 0; i--) {
      const m = state.monsters[i];
      if (Math.hypot(wx - m.x, wy - m.y) <= m.radius + radius) {
        if (!(opts && opts.remote)) {
          H.combat.damageMonster(state, m, i, dmg, 0, 0, opts, env);
        }
        return true;
      }
    }
    return false;
  }

  function deflectProjectilesAt(wx, wy, radius) {
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (actorMod && typeof actorMod.deflectProjectilesAt === "function") {
      return actorMod.deflectProjectilesAt(wx, wy, radius);
    }
    return 0;
  }

  function getCompassTarget() {
    if (state.mode !== "mission" || !state.world) return null;
    const w = state.world;
    const resolveObjTarget = (obj, idx) => {
      let x = obj.x;
      let y = obj.y;
      if (obj.type === "kill_boss" && !obj.completed && Array.isArray(state.monsters)) {
        const boss = state.monsters.find((m) => m.linkedObjectiveId === obj.id);
        if (boss) { x = boss.x; y = boss.y; }
      }
      return {
        x,
        y,
        label: `${obj.icon || "🎯"} #${idx + 1}`,
        color: obj.completed ? "#80ed99" : "#ffb703",
      };
    };

    if (state.highlightedStepId === "__extraction__") {
      return { x: w.extraction.x, y: w.extraction.y, label: "🦅 Ptérodactyle", color: "#38e0d1" };
    }
    if (state.highlightedStepId) {
      const idx = w.objectives.findIndex((o) => o.id === state.highlightedStepId);
      if (idx >= 0) return resolveObjTarget(w.objectives[idx], idx);
    }
    // Fallback: first incomplete objective, or extraction once all done
    const firstPending = w.objectives.findIndex((o) => !o.completed);
    if (firstPending >= 0) return resolveObjTarget(w.objectives[firstPending], firstPending);
    return { x: w.extraction.x, y: w.extraction.y, label: "🦅 Ptérodactyle", color: "#38e0d1" };
  }

  function onBack(_env) {
    if (state.mode === "hub") {
      if (state.telescopeOpen || state.loadoutOpen || state.minimapOpen) {
        closeModals();
        return true;
      }
      return false;
    }
    if (state.mode !== "mission" && state.mode !== "training") return false;
    if (state.minimapOpen) { closeMinimap(); return true; }
    if (state.telescopeOpen || state.loadoutOpen) { closeModals(); return true; }
    if (state.armedStratagemIdx >= 0 || state.stratagemReadyIdx >= 0) { cancelStratagemInput(); return true; }
    if (state.manualPaused) { toggleManualPause(); return true; }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Cratère (Sauvetage Dinos, Feu & Roche)",
    description: "Cratère volcanique de la fin des dinosaures : télescope de missions de sauvetage (dinosaures, nids, œufs), entités de feu et de roche, stratagèmes et évacuation par ptérodactyle géant.",
    nativeActorIds: [
      "hd_eclaireur", "hd_traqueur", "hd_cracheur", "hd_chargeur",
      "hd_scarabee", "hd_mortier", "hd_sentinelle", "hd_titan",
    ],
    paramsSchema: H.PARAMS_SCHEMA,
    supportsMultiTouch: true,
    handlesAlienTap: () => state.mode === "mission" || state.stratagemReadyIdx >= 0,
    isSpaceshipHidden: () => state.mode === "mission",
    getCompassTarget,
    sampleElev: (wx, wy) => H.map.sampleElev(wx, wy, state),
    sampleBiome: (wx, wy) => H.map.sampleBiome(wx, wy, state),
    sampleDetail: (wx, wy) => H.map.sampleDetail(wx, wy, state),
    sampleGroundColor: (wx, wy) => H.map.sampleGroundColor(wx, wy, state),
    isWalkable: (wx, wy) => H.map.isWalkable(wx, wy, state),
    resolveTerrainConstraint: (alien, prevX, prevY) => H.map.resolveTerrainConstraint(alien, prevX, prevY, state),
    generateChunk: (cx, cy, env) => H.map.generateChunk(cx, cy, env, state),
    drawChunk: H.map.drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp: () => false,
    onBack,
    onProjectileHit,
    getCreatures,
    damageCreature,
    deflectProjectilesAt,
    reset,
    onUnload,
    showLoading: (biomeObj, statusText) => (H.loading ? H.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (H.loading) H.loading.update(statusText); },
    hideLoading: () => { if (H.loading) H.loading.hide(); },
    waitLoadingFrame: () => (H.loading ? H.loading.waitFrame() : Promise.resolve()),
    // Exposed for automated verification & debugging
    _getState: () => state,
    _openTelescope: openTelescope,
    _regenerateMissions: regenerateMissions,
    _validateSelectedMission: validateSelectedMission,
    _deployMission: deployMission,
    _openMinimap: openMinimap,
    _quitMissionToHub: quitMissionToHub,
    _returnToHubAfterVictory: returnToHubAfterVictory,
    _setTrainingMode: setTrainingMode,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_helldive"] = generatorObj;
})();
