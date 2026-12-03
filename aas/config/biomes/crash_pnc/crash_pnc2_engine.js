// Moteur interactif de la 2e épave Point & Click : Sonde Sélène (config/biomes/crash_pnc/crash_pnc2_engine.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});
  const SM = C.pnc2StateMod;

  const state = SM.createInitialState();
  let latestEnv = null;
  let boundCanvas = null;
  let moveHandler = null;
  let wheelHandler = null;
  let touchStartHandler = null;
  let touchMoveHandler = null;
  let touchEndHandler = null;
  let pinchState = null;
  let pointerDownInfo = null;
  let manualCameraHold = false;
  let suppressNextTapUntil = 0;
  let autoSolve = null;
  let hiddenHintEl = null;
  let prevHintDisplay = "";
  let exitCallback = null;
  let solvedCallback = null;

  function getViewSize() {
    if (latestEnv && latestEnv.viewW && latestEnv.viewH) {
      return { w: latestEnv.viewW, h: latestEnv.viewH };
    }
    if (boundCanvas) {
      const rect = boundCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) return { w: rect.width, h: rect.height };
    }
    return { w: SM.STAGE_W, h: SM.STAGE_H };
  }

  function clientToView(clientX, clientY) {
    if (!boundCanvas) return { x: clientX, y: clientY };
    const rect = boundCanvas.getBoundingClientRect();
    const { w: vw, h: vh } = getViewSize();
    return {
      x: ((clientX - rect.left) / Math.max(1, rect.width)) * vw,
      y: ((clientY - rect.top) / Math.max(1, rect.height)) * vh,
    };
  }

  function saveCurrentSceneCamera() {
    if (!state.sceneCameras) state.sceneCameras = {};
    state.sceneCameras[state.scene] = {
      zoom: Number(state.camera.zoom) || 1,
      panX: Number(state.camera.panX) || 0,
      panY: Number(state.camera.panY) || 0,
    };
  }

  function restoreSceneCamera(sceneId, entryFocusX, entryFocusY) {
    const saved = state.sceneCameras && state.sceneCameras[sceneId];
    const fallbackZoom = SM.DEFAULT_ZOOM || 2.0;
    const zoom = saved ? (Number(saved.zoom) || fallbackZoom) : fallbackZoom;
    state.camera.zoom = zoom;
    if (Number.isFinite(entryFocusX) && Number.isFinite(entryFocusY)) {
      state.camera.panX = entryFocusX - SM.STAGE_W * 0.5;
      state.camera.panY = (entryFocusY - 45) - SM.STAGE_H * 0.5;
    } else if (saved) {
      state.camera.panX = Number(saved.panX) || 0;
      state.camera.panY = Number(saved.panY) || 0;
    } else {
      const def = SM.createDefaultSceneCamera(sceneId);
      state.camera.panX = def.panX;
      state.camera.panY = def.panY;
    }
    const { w: vw, h: vh } = getViewSize();
    SM.clampCamera(state.camera, vw, vh);
  }

  function zoomAtScreenPoint(newZoom, sx, sy) {
    const { w: vw, h: vh } = getViewSize();
    const tfBefore = SM.computeStageTransform(vw, vh, state.camera);
    const anchor = tfBefore.toStage(sx, sy);
    const clampedZoom = Math.max(SM.MIN_ZOOM, Math.min(SM.MAX_ZOOM, newZoom));
    const newScale = tfBefore.baseScale * clampedZoom;
    state.camera.zoom = clampedZoom;
    state.camera.panX = anchor.x - SM.STAGE_W * 0.5 - (sx - vw * 0.5) / newScale;
    state.camera.panY = anchor.y - SM.STAGE_H * 0.5 - (sy - vh * 0.5) / newScale;
    SM.clampCamera(state.camera, vw, vh);
  }

  function detachCanvasListeners() {
    if (!boundCanvas) return;
    if (moveHandler) boundCanvas.removeEventListener("pointermove", moveHandler);
    if (wheelHandler) boundCanvas.removeEventListener("wheel", wheelHandler);
    if (touchStartHandler) boundCanvas.removeEventListener("touchstart", touchStartHandler);
    if (touchMoveHandler) boundCanvas.removeEventListener("touchmove", touchMoveHandler);
    if (touchEndHandler) {
      boundCanvas.removeEventListener("touchend", touchEndHandler);
      boundCanvas.removeEventListener("touchcancel", touchEndHandler);
    }
    boundCanvas.style.cursor = "";
    boundCanvas = null;
    moveHandler = null;
    wheelHandler = null;
    touchStartHandler = null;
    touchMoveHandler = null;
    touchEndHandler = null;
    pinchState = null;
    pointerDownInfo = null;
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function isExternalModalOpen() {
    if (typeof document === "undefined") return false;
    for (const id of ["ship-overlay", "settings-overlay", "fs-pause-overlay"]) {
      const el = document.getElementById(id);
      if (el && el.classList.contains("open")) return true;
    }
    return false;
  }

  function setDialogue(speaker, text, accent) {
    state.dialogue = {
      speaker: speaker || "ALIEN",
      text: String(text || ""),
      shownChars: 0,
      timer: 9.5,
      accent: accent || "#fbbf24",
    };
  }

  function startSceneTransition(nextScene, spawnX, spawnY) {
    if (!SM.SCENES[nextScene] || state.transition.active) return;
    const sc = SM.SCENES[nextScene];
    state.bubblesOpen = false;
    state.hoveredHotspotId = null;
    state.hoveredBubbleId = null;
    state.alien.pendingAction = null;
    const hasCustomEntry = spawnX !== undefined || spawnY !== undefined;
    state.transition = {
      active: true,
      phase: "out",
      t: 0,
      nextScene,
      spawnX: spawnX !== undefined ? spawnX : sc.defaultSpawn.x,
      spawnY: spawnY !== undefined ? spawnY : sc.defaultSpawn.y,
      hasCustomEntry,
    };
    if (C.audio) C.audio.play("transition");
  }

  function checkVictoryCondition(env) {
    if (state.solved || !state.vaultUnlocked) return false;
    const match = state.chimes.every((v, idx) => v === SM.TARGET_CODE[idx]);
    if (!match) return false;

    state.solved = true;
    state.bubblesOpen = true;
    state.hasNewBubbleBadge = true;
    state.alien.pose = "dance";
    state.alien.poseTimer = 3.2;
    C.pnc2Scenes.spawnConfettiBurst(state, state.alien.x, state.alien.y - 45, 42);
    if (C.audio) C.audio.play("victory");

    const e = env || latestEnv;
    if (!state.rewardGranted && e && typeof e.grantMissionReward === "function") {
      state.rewardGranted = true;
      try { e.grantMissionReward(2); } catch (_err) {}
    }
    if (e && typeof e.showToast === "function") {
      e.showToast("🛰️ Boîte Noire Sélène décodée !", { duration: 4200 });
    }
    if (typeof solvedCallback === "function") {
      try { solvedCallback(e); } catch (_err) {}
    }
    setDialogue(
      "ORION-4",
      "Accord céleste validé ! Le journal de la Boîte Noire Sélène est transmis au vaisseau !",
      "#4ade80"
    );
    return true;
  }

  function exitToArchipel(env) {
    const e = env || latestEnv;
    if (typeof exitCallback === "function") {
      exitCallback(e);
    } else if (e && typeof e.openShipUI === "function") {
      e.openShipUI();
    }
  }

  function triggerHotspotAction(hotspotId, env) {
    const e = env || latestEnv;
    switch (hotspotId) {
      case "distress_dish": {
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.0;
        if (C.audio) C.audio.play("glitch");
        setDialogue(
          "PARABOLE",
          state.solved
            ? "Télémétrie synchronisée : la Sonde Sélène diffuse en clair."
            : "« Sonde Sélène en veille cryo… Un prisme optique manque dans le labo. »",
          state.solved ? "#4ade80" : "#818cf8"
        );
        break;
      }
      case "solar_mirror": {
        state.alien.pose = "tool";
        state.alien.poseTimer = 1.1;
        if (!state.hasLens) {
          state.hasLens = true;
          if (C.audio) C.audio.play("pickup");
          if (e && typeof e.showToast === "function") {
            e.showToast("🔍 Lentille Prisme récupérée !", { duration: 2800 });
          }
          setDialogue(
            "ALIEN",
            "Super ! Une Lentille Prisme intacte ! Elle irait parfaitement sur l'émetteur du Labo Cryo.",
            "#fbbf24"
          );
        } else {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "Le voile solaire est déjà dépouillé.", "#94a3b8");
        }
        break;
      }
      case "breach_lab":
        startSceneTransition("lab", 220, 588);
        break;
      case "dome_hatch":
        startSceneTransition("bridge", 300, 530);
        break;
      case "laser_emitter": {
        if (state.lensPlaced) {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "Le faisceau prismatique dégèle la capsule et éclaire la fresque !", "#fbbf24");
        } else if (state.hasLens) {
          state.lensPlaced = true;
          state.patternSeen = true;
          state.alien.pose = "tool";
          state.alien.poseTimer = 1.3;
          if (C.audio) C.audio.play("fuse");
          if (e && typeof e.showToast === "function") {
            e.showToast("✨ Faisceau actif ! Capsule dégelée & fresque révélée !", { duration: 3000 });
          }
          setDialogue(
            "ALIEN",
            "Lumière ! La glace fond sur la capsule et la fresque affiche : ☀ Corail · ☾ Indigo · ✦ Or !",
            "#fbbf24"
          );
        } else {
          if (C.audio) C.audio.play("glitch");
          setDialogue("ALIEN", "Il manque la Lentille Prisme (cherchez vers le voile solaire dehors).", "#818cf8");
        }
        break;
      }
      case "cryo_capsule": {
        if (!state.lensPlaced) {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "C'est pris dans la glace ! Il faut focaliser le faisceau optique dessus.", "#38f2e6");
        } else if (!state.hasKey) {
          state.hasKey = true;
          state.alien.pose = "pickup";
          state.alien.poseTimer = 1.1;
          if (C.audio) C.audio.play("pickup");
          if (e && typeof e.showToast === "function") {
            e.showToast("🔑 Clé Harmonique récupérée !", { duration: 2800 });
          }
          setDialogue("ALIEN", "Une Clé Harmonique ! Parfaite pour ouvrir la Boîte Noire dans la Coupole.", "#4ade80");
        } else {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "La capsule est vide maintenant.", "#94a3b8");
        }
        break;
      }
      case "star_mural": {
        if (state.lensPlaced) {
          state.patternSeen = true;
          state.codeHoloTimer = 4.5;
          if (C.audio) C.audio.play("dial");
          setDialogue("FRESQUE", "Séquence céleste illuminée : ☀ Corail · ☾ Indigo · ✦ Or.", "#fbbf24");
        } else {
          if (C.audio) C.audio.play("click");
          setDialogue("FRESQUE", "Trop sombre pour lire les symboles. Activez l'émetteur optique d'abord.", "#94a3b8");
        }
        break;
      }
      case "exit_hull":
        startSceneTransition("hull", 780, 560);
        break;
      case "exit_bridge":
        startSceneTransition("bridge", 950, 530);
        break;
      case "vault_box": {
        if (state.vaultUnlocked) {
          if (C.audio) C.audio.play("click");
          setDialogue("BOÎTE NOIRE", "Déverrouillée ! Réglez les 3 résonateurs sur ☀ · ☾ · ✦.", "#4ade80");
        } else if (state.hasKey) {
          state.vaultUnlocked = true;
          state.alien.pose = "tool";
          state.alien.poseTimer = 1.2;
          if (C.audio) C.audio.play("fuse");
          if (e && typeof e.showToast === "function") {
            e.showToast("🔓 Boîte Noire Sélène déverrouillée !", { duration: 2800 });
          }
          setDialogue("ALIEN", "Clic ! Le boîtier s'ouvre. Il ne reste plus qu'à accorder les 3 résonateurs.", "#4ade80");
        } else {
          if (C.audio) C.audio.play("glitch");
          setDialogue("BOÎTE NOIRE", "Verrouillée ! Récupérez la Clé Harmonique dans le Labo Cryo.", "#fb7185");
        }
        break;
      }
      case "orion_holo": {
        state.orionTalkCount += 1;
        state.alien.pose = "scan";
        state.alien.poseTimer = 0.9;
        if (C.audio) C.audio.play("scan");
        if (state.solved) {
          setDialogue("ORION-4", "Le signal sélène est restauré ! Bonne traversée de l'archipel.", "#4ade80");
        } else if (!state.lensPlaced) {
          setDialogue("ORION-4", "Récupérez la Lentille Prisme sur le voile solaire et placez-la dans le Labo Cryo.", "#818cf8");
        } else if (!state.vaultUnlocked) {
          setDialogue("ORION-4", "Prenez la Clé Harmonique dans la capsule dégelée pour ouvrir ma Boîte Noire ici.", "#38f2e6");
        } else {
          state.codeHoloTimer = 4.5;
          setDialogue("ORION-4", "Accordez les 3 résonateurs : ☀ Corail · ☾ Indigo · ✦ Or, puis cliquez DÉCODER.", "#fbbf24");
        }
        break;
      }
      case "chime_0":
      case "chime_1":
      case "chime_2": {
        const idx = Number(hotspotId.split("_")[1]);
        if (!state.vaultUnlocked) {
          if (C.audio) C.audio.play("glitch");
          setDialogue("ALIEN", "Les résonateurs sont bloqués tant que la Boîte Noire est verrouillée.", "#fb7185");
          break;
        }
        if (state.solved) break;
        state.chimes[idx] = (state.chimes[idx] + 1) % SM.GLYPHS.length;
        if (C.audio) C.audio.play("dial");
        const g = SM.GLYPHS[state.chimes[idx]];
        setDialogue("RÉSONATEUR", `Note ${idx + 1} accordée sur ${g.symbol} (${g.name}).`, g.color);
        break;
      }
      case "decode_btn": {
        if (!state.vaultUnlocked) {
          if (C.audio) C.audio.play("glitch");
          setDialogue("ORION-4", "Déverrouillez d'abord la Boîte Noire avec la Clé Harmonique !", "#fb7185");
        } else if (!checkVictoryCondition(e)) {
          if (C.audio) C.audio.play("glitch");
          setDialogue("ORION-4", "Fausse note ! La fresque du Labo Cryo indique : ☀ · ☾ · ✦.", "#fb7185");
        }
        break;
      }
      case "exit_hull_top":
        startSceneTransition("hull", 965, 535);
        break;
      case "exit_lab_top":
        startSceneTransition("lab", 1020, 565);
        break;
      default:
        break;
    }
  }

  function triggerAlienBubbleAction(bubbleId, env) {
    const e = env || latestEnv;
    state.bubblesOpen = false;
    state.hasNewBubbleBadge = false;
    switch (bubbleId) {
      case "scan":
        state.radarPulse = 1.6;
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.1;
        if (C.audio) C.audio.play("scan");
        setDialogue("RADAR", SM.getDramaturgyAct(state).objective, "#38f2e6");
        break;
      case "observe":
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.0;
        if (C.audio) C.audio.play("click");
        setDialogue("ALIEN", "Un prisme doré brille sur le voile solaire cassé juste à droite.", "#818cf8");
        break;
      case "use_lens":
        triggerHotspotAction("laser_emitter", e);
        break;
      case "search_clue":
        if (C.audio) C.audio.play("click");
        setDialogue("PISTE", SM.getDramaturgyAct(state).objective, "#fbbf24");
        break;
      case "call_orion":
        triggerHotspotAction("orion_holo", e);
        break;
      case "recall_code":
        state.codeHoloTimer = 5.0;
        if (C.audio) C.audio.play("dial");
        setDialogue("MÉMOIRE", "Accord stellaire : ☀ Corail · ☾ Indigo · ✦ Or.", "#fbbf24");
        break;
      case "unlock_vault":
        triggerHotspotAction("vault_box", e);
        break;
      case "auto_tune": {
        const wrongIdx = state.chimes.findIndex((v, i) => v !== SM.TARGET_CODE[i]);
        if (wrongIdx !== -1 && state.vaultUnlocked) {
          state.chimes[wrongIdx] = SM.TARGET_CODE[wrongIdx];
          if (C.audio) C.audio.play("dial");
          checkVictoryCondition(e);
        }
        break;
      }
      case "go_bridge":
        startSceneTransition("bridge", 420, 515);
        break;
      case "dance":
        state.alien.pose = "dance";
        state.alien.poseTimer = 2.6;
        C.pnc2Scenes.spawnConfettiBurst(state, state.alien.x, state.alien.y - 40, 26);
        if (C.audio) C.audio.play("victory");
        setDialogue("ALIEN", "La Boîte Noire Sélène est décryptée !", "#4ade80");
        break;
      case "open_ship":
        exitToArchipel(e);
        break;
      case "replay":
        reset();
        if (C.audio) C.audio.play("transition");
        break;
      default:
        break;
    }
  }

  function walkToAndInteract(hs) {
    const bounds = SM.SCENES[state.scene].walkBounds;
    const tx = Math.max(bounds.minX, Math.min(bounds.maxX, hs.approachX));
    const ty = Math.max(bounds.minY, Math.min(bounds.maxY, hs.approachY));
    state.alien.targetX = tx;
    state.alien.targetY = ty;
    state.alien.pendingAction = hs.id;
    state.bubblesOpen = false;
    manualCameraHold = false;
    C.pnc2Scenes.addRipple(state, tx, ty, "#fbbf24");
  }

  const AUTO_SOLVE_PNC2_STEPS = [
    { type: "hotspot", scene: "hull", id: "solar_mirror", pause: 0.24 },
    { type: "hotspot", scene: "hull", id: "breach_lab", pause: 0.05 },
    { type: "hotspot", scene: "lab", id: "laser_emitter", pause: 0.26 },
    { type: "hotspot", scene: "lab", id: "cryo_capsule", pause: 0.24 },
    { type: "hotspot", scene: "lab", id: "exit_bridge", pause: 0.05 },
    { type: "hotspot", scene: "bridge", id: "vault_box", pause: 0.24 },
    { type: "chime", scene: "bridge", id: "chime_0", chimeIdx: 0, pause: 0.14 },
    { type: "chime", scene: "bridge", id: "chime_1", chimeIdx: 1, pause: 0.14 },
    { type: "chime", scene: "bridge", id: "chime_2", chimeIdx: 2, pause: 0.14 },
    { type: "hotspot", scene: "bridge", id: "decode_btn", pause: 0.1 },
  ];

  function startAutoSolve() {
    if (autoSolve && autoSolve.active) return;
    const prevRewardGranted = Boolean(state.rewardGranted);
    reset();
    state.rewardGranted = prevRewardGranted;
    state.introTimer = 0;
    state.alien.pose = "idle";
    state.alien.poseTimer = 0;
    autoSolve = { active: true, stepIdx: 0, waitTimer: 0.14, dispatched: false };
    setDialogue("AUTO-RÉSOLUTION", "Résolution rapide de la Sonde Sélène depuis le début…", "#fbbf24");
    if (C.audio) C.audio.play("scan");
  }

  function updateAutoSolve(dt, env) {
    if (!autoSolve || !autoSolve.active) return;
    if (state.solved) {
      autoSolve = null;
      return;
    }
    if (state.transition.active) return;
    const a = state.alien;
    if (a.pendingAction) return;
    if (Math.hypot(a.targetX - a.x, a.targetY - a.y) > 4) return;

    if (autoSolve.waitTimer > 0) {
      autoSolve.waitTimer = Math.max(0, autoSolve.waitTimer - dt);
      return;
    }

    const step = AUTO_SOLVE_PNC2_STEPS[autoSolve.stepIdx];
    if (!step) {
      autoSolve = null;
      return;
    }

    if (state.scene !== step.scene) {
      startSceneTransition(step.scene);
      return;
    }

    const hs = SM.getHotspotsForScene(state).find((h) => h.id === step.id);
    if (!hs) {
      autoSolve.stepIdx += 1;
      autoSolve.dispatched = false;
      return;
    }

    if (step.type === "hotspot") {
      if (!autoSolve.dispatched) {
        walkToAndInteract(hs);
        autoSolve.dispatched = true;
      } else {
        autoSolve.stepIdx += 1;
        autoSolve.dispatched = false;
        autoSolve.waitTimer = step.pause || 0.2;
      }
      return;
    }

    if (step.type === "chime") {
      if (!autoSolve.dispatched) {
        const bounds = SM.SCENES[state.scene].walkBounds;
        a.targetX = Math.max(bounds.minX, Math.min(bounds.maxX, hs.approachX));
        a.targetY = Math.max(bounds.minY, Math.min(bounds.maxY, hs.approachY));
        a.pendingAction = null;
        state.bubblesOpen = false;
        manualCameraHold = false;
        C.pnc2Scenes.addRipple(state, a.targetX, a.targetY, "#fbbf24");
        autoSolve.dispatched = true;
        return;
      }
      if (state.chimes[step.chimeIdx] !== SM.TARGET_CODE[step.chimeIdx]) {
        triggerHotspotAction(step.id, env);
        autoSolve.waitTimer = step.pause || 0.14;
      } else {
        autoSolve.stepIdx += 1;
        autoSolve.dispatched = false;
        autoSolve.waitTimer = 0.06;
      }
    }
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    if (env && typeof env.stopAlienMovement === "function") {
      env.stopAlienMovement();
    }
    if (typeof document !== "undefined" && !hiddenHintEl) {
      const el = document.getElementById("hint");
      if (el) {
        hiddenHintEl = el;
        prevHintDisplay = el.style.display || "";
        el.style.display = "none";
      }
    }

    if (env && env.canvas && boundCanvas !== env.canvas) {
      detachCanvasListeners();
      boundCanvas = env.canvas;
      moveHandler = (ev) => {
        if (isExternalModalOpen() || !latestEnv || !latestEnv.canvas) {
          state.hoveredHotspotId = null;
          state.hoveredBubbleId = null;
          state.hoveredAlien = false;
          state.hoveredHudId = null;
          return;
        }
        const rect = latestEnv.canvas.getBoundingClientRect();
        const sx = ev.clientX - rect.left;
        const sy = ev.clientY - rect.top;
        const tf = SM.computeStageTransform(latestEnv.viewW || rect.width, latestEnv.viewH || rect.height, state.camera);
        const stPt = tf.toStage(sx, sy);

        let hudHit = null;
        for (const hr of state.hudRects) {
          if (sx >= hr.x && sx <= hr.x + hr.w && sy >= hr.y && sy <= hr.y + hr.h) {
            hudHit = hr.id;
            break;
          }
        }
        state.hoveredHudId = hudHit;
        if (hudHit) {
          state.hoveredBubbleId = null;
          state.hoveredHotspotId = null;
          state.hoveredAlien = false;
          latestEnv.canvas.style.cursor = "pointer";
          return;
        }

        const bubbleHit = state.bubblesOpen
          ? C.alienRenderer.hitTestAlienBubbles(stPt.x, stPt.y, state, latestEnv.timeSec || 0)
          : null;
        state.hoveredBubbleId = bubbleHit ? bubbleHit.id : null;
        const alienHit = !bubbleHit && C.alienRenderer.hitTestAlien(stPt.x, stPt.y, state);
        state.hoveredAlien = Boolean(alienHit);

        let hsHit = null;
        if (!bubbleHit && !alienHit) {
          const hotspots = SM.getHotspotsForScene(state);
          for (let i = hotspots.length - 1; i >= 0; i--) {
            const hs = hotspots[i];
            if (stPt.x >= hs.x && stPt.x <= hs.x + hs.w && stPt.y >= hs.y && stPt.y <= hs.y + hs.h) {
              hsHit = hs.id;
              break;
            }
          }
        }
        state.hoveredHotspotId = hsHit;
        latestEnv.canvas.style.cursor = (bubbleHit || alienHit || hsHit) ? "pointer" : (state.camera.zoom > 1.02 ? "grab" : "default");
      };

      wheelHandler = (ev) => {
        if (isExternalModalOpen()) return;
        ev.preventDefault();
        const pt = clientToView(ev.clientX, ev.clientY);
        const factor = ev.ctrlKey ? Math.exp(-ev.deltaY * 0.01) : (ev.deltaY < 0 ? 1.12 : (1 / 1.12));
        zoomAtScreenPoint(state.camera.zoom * factor, pt.x, pt.y);
      };

      touchStartHandler = (ev) => {
        if (isExternalModalOpen()) return;
        if (ev.touches && ev.touches.length === 2) {
          const p0 = clientToView(ev.touches[0].clientX, ev.touches[0].clientY);
          const p1 = clientToView(ev.touches[1].clientX, ev.touches[1].clientY);
          const midX = (p0.x + p1.x) * 0.5;
          const midY = (p0.y + p1.y) * 0.5;
          const dist = Math.max(12, Math.hypot(p1.x - p0.x, p1.y - p0.y));
          const { w: vw, h: vh } = getViewSize();
          const anchor = SM.computeStageTransform(vw, vh, state.camera).toStage(midX, midY);
          pinchState = { startDist: dist, startZoom: state.camera.zoom, anchorStageX: anchor.x, anchorStageY: anchor.y };
          pointerDownInfo = null;
          suppressNextTapUntil = performance.now() + 260;
        }
      };

      touchMoveHandler = (ev) => {
        if (isExternalModalOpen() || !pinchState || !ev.touches || ev.touches.length < 2) return;
        ev.preventDefault();
        const p0 = clientToView(ev.touches[0].clientX, ev.touches[0].clientY);
        const p1 = clientToView(ev.touches[1].clientX, ev.touches[1].clientY);
        const midX = (p0.x + p1.x) * 0.5;
        const midY = (p0.y + p1.y) * 0.5;
        const dist = Math.max(12, Math.hypot(p1.x - p0.x, p1.y - p0.y));
        const { w: vw, h: vh } = getViewSize();
        const targetZoom = Math.max(SM.MIN_ZOOM, Math.min(SM.MAX_ZOOM, pinchState.startZoom * (dist / pinchState.startDist)));
        const newScale = Math.min(vw / SM.STAGE_W, vh / SM.STAGE_H) * targetZoom;
        state.camera.zoom = targetZoom;
        state.camera.panX = pinchState.anchorStageX - SM.STAGE_W * 0.5 - (midX - vw * 0.5) / newScale;
        state.camera.panY = pinchState.anchorStageY - SM.STAGE_H * 0.5 - (midY - vh * 0.5) / newScale;
        SM.clampCamera(state.camera, vw, vh);
        suppressNextTapUntil = performance.now() + 260;
      };

      touchEndHandler = (ev) => {
        if (!ev.touches || ev.touches.length < 2) {
          if (pinchState) {
            pinchState = null;
            pointerDownInfo = null;
            suppressNextTapUntil = performance.now() + 260;
          }
        }
      };

      boundCanvas.addEventListener("pointermove", moveHandler);
      boundCanvas.addEventListener("wheel", wheelHandler, { passive: false });
      boundCanvas.addEventListener("touchstart", touchStartHandler, { passive: true });
      boundCanvas.addEventListener("touchmove", touchMoveHandler, { passive: false });
      boundCanvas.addEventListener("touchend", touchEndHandler, { passive: true });
      boundCanvas.addEventListener("touchcancel", touchEndHandler, { passive: true });
    }

    const isAutoSolving = Boolean(autoSolve && autoSolve.active);

    if (state.transition.active) {
      const tr = state.transition;
      tr.t += dt * (isAutoSolving ? 1.65 : 1.0);
      if (tr.phase === "out" && tr.t >= 0.16) {
        saveCurrentSceneCamera();
        state.scene = tr.nextScene;
        state.visitedScenes[tr.nextScene] = true;
        state.alien.x = tr.spawnX;
        state.alien.y = tr.spawnY;
        state.alien.targetX = tr.spawnX;
        state.alien.targetY = tr.spawnY;
        state.alien.walkCycle = 0;
        state.flakes = [];
        state.sparks = [];
        state.ripples = [];
        restoreSceneCamera(tr.nextScene, tr.hasCustomEntry ? tr.spawnX : undefined, tr.hasCustomEntry ? tr.spawnY : undefined);
        manualCameraHold = false;
        tr.phase = "in";
        tr.t = 0;
      } else if (tr.phase === "in" && tr.t >= 0.18) {
        tr.active = false;
        tr.phase = "idle";
      }
    }

    const actInfo = SM.getDramaturgyAct(state);
    if (actInfo.act !== state.lastActSeen) {
      state.lastActSeen = actInfo.act;
      state.hasNewBubbleBadge = true;
    }

    if (state.radarPulse > 0) state.radarPulse = Math.max(0, state.radarPulse - dt);
    if (state.codeHoloTimer > 0) state.codeHoloTimer = Math.max(0, state.codeHoloTimer - dt);
    if (state.stepSfxCooldown > 0) state.stepSfxCooldown = Math.max(0, state.stepSfxCooldown - dt);
    state.bubblesAnim += ((state.bubblesOpen ? 1 : 0) - state.bubblesAnim) * Math.min(1, dt * 14);

    const a = state.alien;
    a.blinkTimer -= dt;
    if (a.blinkTimer <= 0) a.blinkTimer = 2.6 + Math.random() * 2.5;
    if (a.poseTimer > 0) {
      a.poseTimer -= dt;
      if (a.poseTimer <= 0) a.pose = "idle";
    }

    const dx = a.targetX - a.x;
    const dy = a.targetY - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 4 && !state.transition.active) {
      const speed = isAutoSolving ? 820 : 290;
      const step = Math.min(dist, speed * dt);
      a.x += (dx / dist) * step;
      a.y += (dy / dist) * step;
      if (Math.abs(dx) > 2) a.facing = dx >= 0 ? 1 : -1;
      a.walkCycle += dt * (isAutoSolving ? 22 : 12);
      if (state.stepSfxCooldown <= 0) {
        state.stepSfxCooldown = isAutoSolving ? 0.15 : 0.24;
        if (C.audio) C.audio.play("step");
      }
    } else {
      a.walkCycle *= Math.max(0, 1 - dt * 10);
      if (a.pendingAction && !state.transition.active) {
        const actId = a.pendingAction;
        a.pendingAction = null;
        triggerHotspotAction(actId, env);
      }
    }

    updateAutoSolve(dt, env);

    if (!manualCameraHold && !pinchState && !state.transition.active && state.camera && state.camera.zoom > 1.01) {
      const { w: vw, h: vh } = getViewSize();
      const targetPanX = a.x - SM.STAGE_W * 0.5;
      const targetPanY = (a.y - 55) - SM.STAGE_H * 0.5;
      const followRate = isAutoSolving ? 6.5 : 2.2;
      const followLerp = 1 - Math.exp(-followRate * Math.min(0.1, Math.max(0, dt)));
      state.camera.panX += (targetPanX - state.camera.panX) * followLerp;
      state.camera.panY += (targetPanY - state.camera.panY) * followLerp;
      SM.clampCamera(state.camera, vw, vh);
    }

    if (state.dialogue && state.dialogue.text) {
      if (state.dialogue.shownChars < state.dialogue.text.length) {
        state.dialogue.shownChars = Math.min(state.dialogue.text.length, state.dialogue.shownChars + dt * 62);
      }
      if (state.dialogue.timer > 0) state.dialogue.timer -= dt;
    }

    C.pnc2Scenes.updateParticles(state, dt, timeSec);
  }

  function wrapCanvasLines(ctx, text, maxW) {
    const clean = String(text || "");
    if (!clean || maxW <= 20) return clean ? [clean] : [];
    const words = clean.split(/\s+/);
    const lines = [];
    let current = "";
    for (const w of words) {
      if (!w) continue;
      const test = current ? `${current} ${w}` : w;
      if (ctx.measureText(test).width <= maxW) {
        current = test;
      } else {
        if (current) lines.push(current);
        current = w;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawHud(ctx, viewW, viewH) {
    state.hudRects = [];
    const isMobile = viewW < 620;
    const compact = viewW < 820;

    const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
      ? window.AssemblageRuntime.getSettingsSafeZone()
      : { left: 12, top: 12, clearLeft: 66, clearTop: 66 };
    const leftPad = isMobile ? 10 : 14;
    const retourW = isMobile ? 96 : (compact ? 104 : 118);
    const btnH = 42;
    const topY = Math.max(12, safe.top);
    const retourX = viewW - retourW - leftPad;
    const autoX = Math.max(leftPad, safe.clearLeft);
    const maxAutoW = Math.max(106, retourX - autoX - 10);
    const autoW = Math.min(isMobile ? 132 : (compact ? 142 : 158), maxAutoW);
    const isAutoSolving = Boolean(autoSolve && autoSolve.active);

    state.hudRects.push({ id: "hud_biomes", x: retourX, y: topY, w: retourW, h: btnH });
    state.hudRects.push({ id: "hud_autosolve", x: autoX, y: topY, w: autoW, h: btnH });

    ctx.save();
    ctx.fillStyle = state.hoveredHudId === "hud_biomes" ? "rgba(38, 48, 82, 0.95)" : "rgba(16, 20, 38, 0.88)";
    roundRectPath(ctx, retourX, topY, retourW, btnH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(251, 191, 36, 0.78)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#fef3c7";
    ctx.font = isMobile ? "800 13.5px system-ui, -apple-system, sans-serif" : "800 14.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("← Retour", retourX + retourW * 0.5, topY + btnH * 0.5 + 1, retourW - 12);

    ctx.fillStyle = isAutoSolving
      ? "rgba(22, 62, 56, 0.94)"
      : (state.hoveredHudId === "hud_autosolve" ? "rgba(38, 48, 82, 0.95)" : "rgba(16, 20, 38, 0.88)");
    roundRectPath(ctx, autoX, topY, autoW, btnH, 12);
    ctx.fill();
    ctx.strokeStyle = isAutoSolving ? "rgba(74, 222, 128, 0.9)" : "rgba(129, 140, 248, 0.78)";
    ctx.stroke();
    ctx.fillStyle = isAutoSolving ? "#bbf7d0" : "#e0e7ff";
    ctx.font = isMobile ? "800 12.5px system-ui, -apple-system, sans-serif" : "800 13.5px system-ui, -apple-system, sans-serif";
    ctx.fillText(
      isAutoSolving ? "⚡ Résolution…" : "⚡ Auto-résolution",
      autoX + autoW * 0.5,
      topY + btnH * 0.5 + 1,
      autoW - 14
    );

    const rightLimit = viewW - 70;
    const botPad = isMobile ? 12 : 14;
    const invW = isMobile ? Math.min(196, Math.max(132, rightLimit - leftPad)) : (compact ? 148 : 234);
    const invH = isMobile ? 46 : 48;
    const invY = viewH - invH - botPad;

    ctx.fillStyle = "rgba(14, 12, 28, 0.88)";
    roundRectPath(ctx, leftPad, invY, invW, invH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const items = [
      { id: "inv_lens", icon: "🔍", label: "Prisme", owned: state.hasLens },
      { id: "inv_key", icon: "🔑", label: "Clé", owned: state.hasKey },
      { id: "inv_code", icon: "🎵", label: "Code", owned: state.patternSeen },
    ];
    const slotW = (invW - 12) / 3;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const sx = leftPad + 6 + i * slotW;
      const sy = invY + 5;
      state.hudRects.push({ id: it.id, x: sx, y: sy, w: slotW - 2, h: invH - 10 });
      ctx.fillStyle = it.owned ? "rgba(251, 191, 36, 0.16)" : "rgba(255, 255, 255, 0.04)";
      roundRectPath(ctx, sx, sy, slotW - 3, invH - 10, 8);
      ctx.fill();
      ctx.strokeStyle = it.owned ? "#fbbf24" : "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.globalAlpha = it.owned ? 1 : 0.32;
      ctx.font = compact ? "16px system-ui, sans-serif" : "14.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(compact ? it.icon : `${it.icon} ${it.label}`, sx + (slotW - 3) * 0.5, sy + (invH - 10) * 0.5 + 1, slotW - 8);
      ctx.globalAlpha = 1;
    }

    const dlgX = isMobile ? leftPad : (leftPad + invW + 10);
    const dlgW = isMobile ? Math.max(160, viewW - leftPad * 2) : Math.max(160, rightLimit - dlgX);
    if (state.dialogue && state.dialogue.text && dlgW > 120) {
      const textFont = isMobile
        ? "600 14.5px system-ui, -apple-system, sans-serif"
        : (compact ? "600 14.5px system-ui, -apple-system, sans-serif" : "600 15.5px system-ui, -apple-system, sans-serif");
      const lineH = isMobile ? 20 : 22;
      const padX = isMobile ? 14 : 16;
      const maxTextW = Math.max(80, dlgW - padX * 2);
      ctx.font = textFont;
      const fullLines = wrapCanvasLines(ctx, state.dialogue.text, maxTextW);
      const shown = state.dialogue.text.slice(0, Math.floor(state.dialogue.shownChars));
      const shownLines = wrapCanvasLines(ctx, shown, maxTextW);
      const lineCount = Math.max(1, fullLines.length);
      const dlgH = Math.max(isMobile ? 64 : 68, 30 + lineCount * lineH + 14);
      const dlgY = isMobile ? (invY - dlgH - 8) : (viewH - dlgH - botPad);

      ctx.fillStyle = "rgba(14, 11, 28, 0.92)";
      roundRectPath(ctx, dlgX, dlgY, dlgW, dlgH, 14);
      ctx.fill();
      ctx.strokeStyle = state.dialogue.accent || "#fbbf24";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.fillStyle = state.dialogue.accent || "#fbbf24";
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(state.dialogue.speaker || "ALIEN", dlgX + padX, dlgY + 9, maxTextW);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = textFont;
      for (let i = 0; i < shownLines.length; i++) {
        ctx.fillText(shownLines[i], dlgX + padX, dlgY + 28 + i * lineH, maxTextW);
      }
    }
    ctx.restore();
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, _env) {
    const tf = SM.computeStageTransform(viewW, viewH, state.camera);
    C.pnc2Scenes.drawScene(ctx, state, timeSec, viewW, viewH, tf);

    ctx.save();
    ctx.translate(tf.offsetX, tf.offsetY);
    ctx.scale(tf.scale, tf.scale);
    C.alienRenderer.drawAlienInScene(ctx, state, timeSec);
    C.alienRenderer.drawAlienBubbles(ctx, state, timeSec);
    ctx.restore();

    C.pnc2Scenes.drawPostFX(ctx, state, timeSec, viewW, viewH);

    if (!isExternalModalOpen() && (state.hoveredHotspotId || state.hoveredAlien) && !state.bubblesOpen) {
      let tipTitle = "";
      let tipSub = "";
      let tipX = state.alien.x;
      let tipY = state.alien.y - 95;
      if (state.hoveredAlien) {
        tipTitle = "👽 Alien";
        tipSub = state.hasNewBubbleBadge ? "Nouvelles bulles d'action !" : "Cliquer pour les bulles";
      } else {
        const hs = SM.getHotspotsForScene(state).find((h) => h.id === state.hoveredHotspotId);
        if (hs) {
          tipTitle = hs.label;
          tipSub = hs.hint;
          tipX = hs.x + hs.w * 0.5;
          tipY = Math.max(92, hs.y - 16);
        }
      }
      if (tipTitle) {
        const pt = tf.toScreen(tipX, tipY);
        ctx.save();
        ctx.font = "800 15px system-ui, -apple-system, sans-serif";
        const w1 = ctx.measureText(tipTitle).width;
        ctx.font = "600 13.5px system-ui, -apple-system, sans-serif";
        const w2 = ctx.measureText(tipSub).width;
        const boxW = Math.min(viewW - 28, Math.max(w1, w2) + 28);
        const boxH = 52;
        const bx = Math.max(14, Math.min(viewW - boxW - 14, pt.x - boxW * 0.5));
        const by = Math.max(72, pt.y - boxH);

        ctx.fillStyle = "rgba(13, 10, 26, 0.92)";
        roundRectPath(ctx, bx, by, boxW, boxH, 12);
        ctx.fill();
        ctx.strokeStyle = state.hoveredAlien ? "#fbbf24" : "#818cf8";
        ctx.lineWidth = 1.6;
        ctx.stroke();

        ctx.fillStyle = "#f8fafc";
        ctx.font = "800 15px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(tipTitle, bx + boxW * 0.5, by + 19, boxW - 16);
        ctx.fillStyle = "#a8c0d8";
        ctx.font = "600 13.5px system-ui, -apple-system, sans-serif";
        ctx.fillText(tipSub, bx + boxW * 0.5, by + 39, boxW - 16);
        ctx.restore();
      }
    }

    drawHud(ctx, viewW, viewH);
  }

  function handleHudClick(hudId, env) {
    if (hudId === "hud_biomes") {
      exitToArchipel(env);
      return true;
    }
    if (hudId === "hud_autosolve") {
      startAutoSolve();
      return true;
    }
    if (hudId === "inv_lens") {
      setDialogue("LENTILLE PRISME", state.hasLens ? "À insérer dans l'émetteur optique du Labo Cryo." : "Cherchez le voile solaire cassé sur la coque.", "#fbbf24");
      return true;
    }
    if (hudId === "inv_key") {
      setDialogue("CLÉ HARMONIQUE", state.hasKey ? "Ouvre la Boîte Noire Sélène dans la Coupole." : "Dans la capsule cryogénique du Labo.", "#4ade80");
      return true;
    }
    if (hudId === "inv_code") {
      if (state.patternSeen) {
        state.codeHoloTimer = 5.0;
        setDialogue("ACCORD STELLAIRE", "Séquence : ☀ Corail · ☾ Indigo · ✦ Or.", "#fbbf24");
      } else {
        setDialogue("ACCORD INCONNU", "Illuminez la fresque du Labo Cryo avec le faisceau.", "#94a3b8");
      }
      return true;
    }
    return false;
  }

  function handleTap(sx, sy, env) {
    for (const hr of state.hudRects) {
      if (sx >= hr.x && sx <= hr.x + hr.w && sy >= hr.y && sy <= hr.y + hr.h) {
        handleHudClick(hr.id, env);
        return true;
      }
    }
    if (autoSolve && autoSolve.active) {
      return true;
    }
    const tf = SM.computeStageTransform((env && env.viewW) || getViewSize().w, (env && env.viewH) || getViewSize().h, state.camera);
    const pt = tf.toStage(sx, sy);

    if (state.bubblesOpen) {
      const bubbleHit = C.alienRenderer.hitTestAlienBubbles(pt.x, pt.y, state, (env && env.timeSec) || 0);
      if (bubbleHit) {
        triggerAlienBubbleAction(bubbleHit.id, env);
        return true;
      }
    }

    if (C.alienRenderer.hitTestAlien(pt.x, pt.y, state)) {
      state.bubblesOpen = !state.bubblesOpen;
      state.hasNewBubbleBadge = false;
      if (state.bubblesOpen && C.audio) C.audio.play("bubblePop");
      else if (C.audio) C.audio.play("click");
      return true;
    }

    const hotspots = SM.getHotspotsForScene(state);
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const hs = hotspots[i];
      if (pt.x >= hs.x && pt.x <= hs.x + hs.w && pt.y >= hs.y && pt.y <= hs.y + hs.h) {
        state.bubblesOpen = false;
        if (hs.kind === "dial" || hs.id === "decode_btn") {
          triggerHotspotAction(hs.id, env);
        } else {
          walkToAndInteract(hs);
        }
        return true;
      }
    }

    state.bubblesOpen = false;
    const bounds = SM.SCENES[state.scene].walkBounds;
    const tx = Math.max(bounds.minX, Math.min(bounds.maxX, pt.x));
    const ty = Math.max(bounds.minY, Math.min(bounds.maxY, pt.y));
    state.alien.targetX = tx;
    state.alien.targetY = ty;
    state.alien.pendingAction = null;
    manualCameraHold = false;
    C.pnc2Scenes.addRipple(state, tx, ty, "#fbbf24");
    if (C.audio) C.audio.play("click");
    return true;
  }

  function onPointerDown(_wx, _wy, sx, sy, touchId, env) {
    latestEnv = env;
    if (isExternalModalOpen() || pinchState) return true;
    const isTouch = touchId !== null && touchId !== undefined && touchId !== "mouse";
    pointerDownInfo = { startSx: sx, startSy: sy, lastSx: sx, lastSy: sy, movedPx: 0, isTouch };
    return true;
  }

  function onPointerMove(_wx, _wy, sx, sy, env) {
    latestEnv = env;
    if (!pointerDownInfo || isExternalModalOpen() || pinchState) return true;
    const dx = sx - pointerDownInfo.lastSx;
    const dy = sy - pointerDownInfo.lastSy;
    pointerDownInfo.movedPx += Math.hypot(dx, dy);
    pointerDownInfo.lastSx = sx;
    pointerDownInfo.lastSy = sy;
    const dragThreshold = pointerDownInfo.isTouch ? 10 : 6;
    if (pointerDownInfo.movedPx > dragThreshold && state.camera.zoom > 1.01) {
      const vw = (env && env.viewW) || getViewSize().w;
      const vh = (env && env.viewH) || getViewSize().h;
      const tf = SM.computeStageTransform(vw, vh, state.camera);
      state.camera.panX -= dx / tf.scale;
      state.camera.panY -= dy / tf.scale;
      SM.clampCamera(state.camera, vw, vh);
      manualCameraHold = true;
    }
    return true;
  }

  function onPointerUp(env) {
    latestEnv = env;
    if (!pointerDownInfo) return true;
    const info = pointerDownInfo;
    pointerDownInfo = null;
    if (isExternalModalOpen() || pinchState || performance.now() < suppressNextTapUntil) return true;
    const tapLimit = info.isTouch ? 14 : 8;
    if (info.movedPx <= tapLimit) handleTap(info.lastSx, info.lastSy, env);
    return true;
  }

  function reset() {
    const fresh = SM.createInitialState();
    Object.assign(state, fresh);
    manualCameraHold = false;
    autoSolve = null;
  }

  function onLeave() {
    autoSolve = null;
    detachCanvasListeners();
    if (hiddenHintEl) {
      hiddenHintEl.style.display = prevHintDisplay;
      hiddenHintEl = null;
      prevHintDisplay = "";
    }
  }

  function onEnter(env) {
    latestEnv = env || latestEnv;
    pointerDownInfo = null;
    pinchState = null;
    manualCameraHold = false;
    autoSolve = null;
  }

  C.pnc2 = {
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    reset,
    onEnter,
    onLeave,
    getState: () => state,
    setExitCallback: (fn) => { exitCallback = typeof fn === "function" ? fn : null; },
    setSolvedCallback: (fn) => { solvedCallback = typeof fn === "function" ? fn : null; },
    _triggerHotspot: (id) => triggerHotspotAction(id, latestEnv),
    _triggerBubble: (id) => triggerAlienBubbleAction(id, latestEnv),
    _goScene: (sc) => startSceneTransition(sc),
  };
})();
