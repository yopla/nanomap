// Orchestrateur du biome Point & Click Épave (config/biomes/crash_pnc/biome_crash_pnc.js)
(function () {
  const GENERATOR_ID = "crash_pnc/biome_crash_pnc";
  const C = window.CrashPncBiome;
  const SM = C.stateMod;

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
  let suppressNextTapUntil = 0;
  let hiddenHintEl = null;
  let prevHintDisplay = "";

  function getViewSize() {
    if (latestEnv && latestEnv.viewW && latestEnv.viewH) {
      return { w: latestEnv.viewW, h: latestEnv.viewH };
    }
    if (boundCanvas) {
      const rect = boundCanvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return { w: rect.width, h: rect.height };
      }
    }
    return { w: SM.STAGE_W, h: SM.STAGE_H };
  }

  function clientToView(clientX, clientY) {
    if (!boundCanvas) return { x: clientX, y: clientY };
    const rect = boundCanvas.getBoundingClientRect();
    const { w: vw, h: vh } = getViewSize();
    const sx = ((clientX - rect.left) / Math.max(1, rect.width)) * vw;
    const sy = ((clientY - rect.top) / Math.max(1, rect.height)) * vh;
    return { x: sx, y: sy };
  }

  function resetCamera() {
    state.camera.zoom = 1;
    state.camera.panX = 0;
    state.camera.panY = 0;
    if (state.sceneCameras && state.scene) {
      state.sceneCameras[state.scene] = { zoom: 1, panX: 0, panY: 0 };
    }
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
      const def = SM.createDefaultSceneCamera ? SM.createDefaultSceneCamera(sceneId) : { panX: 0, panY: 0 };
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
    const ids = ["ship-overlay", "settings-overlay", "fs-pause-overlay"];
    for (const id of ids) {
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
      accent: accent || "#38f2e6",
    };
  }

  function startSceneTransition(nextScene, spawnX, spawnY) {
    if (!SM.SCENES[nextScene]) return;
    if (state.transition.active) return;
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
    if (state.solved || !state.fuseInserted) return false;
    const match = state.dials.every((v, idx) => v === SM.TARGET_CODE[idx]);
    if (!match) return false;

    state.solved = true;
    state.bubblesOpen = true;
    state.hasNewBubbleBadge = true;
    state.alien.pose = "dance";
    state.alien.poseTimer = 3.2;
    state.smoke = [];
    state.sparks = [];
    state.steam = [];
    C.scenes.spawnConfettiBurst(state, state.alien.x, state.alien.y - 45, 42);
    if (C.audio) C.audio.play("victory");

    const e = env || latestEnv;
    if (!state.rewardGranted && e && typeof e.grantMissionReward === "function") {
      state.rewardGranted = true;
      try {
        e.grantMissionReward(2);
      } catch (_err) {}
    }
    if (e && typeof e.showToast === "function") {
      e.showToast("🛸 Vaisseau stabilisé ! Signal rétabli !", { duration: 4200 });
    }
    setDialogue(
      "NOVA-9",
      "Harmonie 100% ! Le noyau est stable, les fumées retombent et le vaisseau répond à nouveau !",
      "#4ade80"
    );
    return true;
  }

  function triggerHotspotAction(hotspotId, env) {
    const e = env || latestEnv;
    switch (hotspotId) {
      // --- TABLEAU 1 : CRATÈRE ---
      case "beacon": {
        state.beaconChecked = true;
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.0;
        if (C.audio) C.audio.play("glitch");
        if (state.solved) {
          setDialogue("BALISE", "Signal de détresse coupé : balise verte, tout est stabilisé !", "#4ade80");
        } else {
          setDialogue(
            "BALISE",
            "BZZT… « Signal brouillé par le Réacteur. » Une trappe de débris fume juste à droite.",
            "#ff5c8a"
          );
        }
        break;
      }
      case "debris_panel": {
        state.alien.pose = "tool";
        state.alien.poseTimer = 1.2;
        if (!state.hasWrench) {
          state.hasWrench = true;
          if (C.audio) C.audio.play("pickup");
          if (e && typeof e.showToast === "function") {
            e.showToast("🔧 Clé magnétique récupérée !", { duration: 2800 });
          }
          setDialogue(
            "ALIEN",
            "Génial ! Une Clé magnétique coincée sous la trappe. Parfait pour la plomberie du Réacteur !",
            "#ffb703"
          );
        } else {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "Plus rien sous cette plaque, juste des câbles roussis.", "#94a3b8");
        }
        break;
      }
      case "hull_crack":
        startSceneTransition("engine", 220, 588);
        break;
      case "canopy_entry":
        startSceneTransition("cockpit", 295, 530);
        break;

      // --- TABLEAU 2 : BRÈCHE RÉACTEUR ---
      case "steam_valve": {
        if (state.valvePurged) {
          if (C.audio) C.audio.play("click");
          setDialogue("ALIEN", "La pression est retombée, l'accès au boîtier de fusibles est libre.", "#4ade80");
        } else if (state.hasWrench) {
          state.valvePurged = true;
          state.alien.pose = "tool";
          state.alien.poseTimer = 1.3;
          state.steam = [];
          if (C.audio) {
            C.audio.play("wrench");
            C.audio.play("steam");
          }
          if (e && typeof e.showToast === "function") {
            e.showToast("💨 Vapeur purgée ! Le boîtier est accessible.", { duration: 2800 });
          }
          setDialogue(
            "ALIEN",
            "Et voilà ! Un bon coup de Clé magnétique et la vapeur s'est dissipée. Maintenant, ce boîtier…",
            "#ffb703"
          );
        } else {
          if (C.audio) C.audio.play("steam");
          setDialogue(
            "ALIEN",
            "Aïe, c'est brûlant et grippé ! Il me faudrait une Clé magnétique (dans les débris du Cratère).",
            "#ff5c8a"
          );
        }
        break;
      }
      case "fuse_box": {
        if (!state.valvePurged) {
          if (C.audio) C.audio.play("steam");
          setDialogue(
            "ALIEN",
            "Impossible d'approcher, ce jet de vapeur brûlante bloque tout ! Je dois fermer la valve à gauche.",
            "#ff5c8a"
          );
        } else if (state.fuseInserted) {
          if (C.audio) C.audio.play("click");
          setDialogue(
            "ALIEN",
            "Le Fusible à plasma alimente le Noyau. Retenez le code là-haut : ▲ Cyan · ● Ambre · ◆ Émeraude !",
            "#38f2e6"
          );
        } else if (state.hasFuse) {
          state.fuseInserted = true;
          state.codeSeen = true;
          state.alien.pose = "scan";
          state.alien.poseTimer = 1.5;
          if (C.audio) C.audio.play("fuse");
          if (e && typeof e.showToast === "function") {
            e.showToast("⚡ Noyau rallumé ! Code révélé : ▲ ● ◆", { duration: 3400 });
          }
          setDialogue(
            "SYSTÈME",
            "Fusible enclenché ! Le Noyau projette la séquence harmonique : ▲ Cyan · ● Ambre · ◆ Émeraude.",
            "#38f2e6"
          );
        } else {
          if (C.audio) C.audio.play("glitch");
          setDialogue(
            "ALIEN",
            "Le fusible principal a fondu ! Peut-être qu'un fusible de secours dort dans le Cockpit…",
            "#ffb703"
          );
        }
        break;
      }
      case "glitch_core": {
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.2;
        if (state.fuseInserted) {
          state.codeSeen = true;
          state.codeHoloTimer = 4.5;
          if (C.audio) C.audio.play("scan");
          setDialogue(
            "NOYAU",
            "Fréquence stable à mémoriser pour le Cockpit : ▲ (Cyan) · ● (Ambre) · ◆ (Émeraude).",
            "#38f2e6"
          );
        } else {
          if (C.audio) C.audio.play("glitch");
          setDialogue(
            "NOYAU",
            "ERR://NOYAU — Alimentation instable ! Réparez le boîtier de fusibles juste en dessous.",
            "#ff5c8a"
          );
        }
        break;
      }
      case "exit_crater":
        startSceneTransition("crater", 785, 560);
        break;
      case "exit_cockpit":
        startSceneTransition("cockpit", 930, 520);
        break;

      // --- TABLEAU 3 : COCKPIT ---
      case "black_box": {
        state.alien.pose = "tool";
        state.alien.poseTimer = 1.1;
        if (!state.hasFuse) {
          state.hasFuse = true;
          if (C.audio) C.audio.play("pickup");
          if (e && typeof e.showToast === "function") {
            e.showToast("⚡ Fusible à plasma trouvé !", { duration: 2800 });
          }
          setDialogue(
            "BOÎTE NOIRE",
            "« Impact causé par une vague glitch. Fusible de secours intact. » Je prends ce Fusible à plasma !",
            "#38f2e6"
          );
        } else {
          if (C.audio) C.audio.play("click");
          setDialogue(
            "BOÎTE NOIRE",
            "Journal : « Anomalie temporelle à l'atterrissage. Priorité : Réacteur puis console. »",
            "#94a3b8"
          );
        }
        break;
      }
      case "nova_holo": {
        state.novaTalkCount += 1;
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.0;
        const act = SM.getDramaturgyAct(state).act;
        if (C.audio) C.audio.play(act >= 2 ? "scan" : "glitch");
        if (act === 0) {
          setDialogue(
            "NOVA-9",
            "B-BZZT… Commandant ! L-l'épave f-fume ! Fouillez le cratère et la trappe du réacteur…",
            "#ff5c8a"
          );
        } else if (act === 1) {
          const tip = !state.valvePurged
            ? "La vapeur bloque le boîtier du Réacteur. Utilisez la Clé sur la valve !"
            : (!state.hasFuse
              ? "Ouvrez la boîte noire sous le siège ici pour récupérer le Fusible à plasma !"
              : "Descendez au Réacteur poser le Fusible dans le boîtier !");
          setDialogue("NOVA-9", `KRRR… ${tip}`, "#ffb703");
        } else if (act === 2) {
          setDialogue(
            "NOVA-9",
            "Le Noyau répond ! Alignez les 3 cadrans sur ▲ Cyan · ● Ambre · ◆ Émeraude puis SYNCHRONISER.",
            "#38f2e6"
          );
        } else {
          setDialogue(
            "NOVA-9",
            "Tous les systèmes sont nominaux, Commandant ! Prêt à reprendre les étoiles quand vous voulez.",
            "#4ade80"
          );
        }
        break;
      }
      case "dial_0":
      case "dial_1":
      case "dial_2": {
        const idx = Number(hotspotId.split("_")[1]);
        if (!state.fuseInserted) {
          if (C.audio) C.audio.play("glitch");
          setDialogue(
            "SYSTÈME",
            "Console hors tension ! Allez d'abord insérer le Fusible à plasma dans le Réacteur.",
            "#ff5c8a"
          );
        } else if (state.solved) {
          if (C.audio) C.audio.play("click");
          setDialogue("SYSTÈME", "Fréquence verrouillée à 100%.", "#4ade80");
        } else {
          state.dials[idx] = (state.dials[idx] + 1) % 3;
          if (C.audio) C.audio.play("dial");
          const g = SM.GLYPHS[state.dials[idx]];
          setDialogue(
            "CONSOLE",
            `Cadran ${idx + 1} réglé sur ${g.symbol} (${g.name}).`,
            g.color
          );
          checkVictoryCondition(e);
        }
        break;
      }
      case "sync_btn": {
        if (!state.fuseInserted) {
          if (C.audio) C.audio.play("glitch");
          setDialogue("CONSOLE", "Énergie insuffisante. Réparez le Réacteur d'abord !", "#ff5c8a");
        } else if (state.solved) {
          if (C.audio) C.audio.play("victory");
          setDialogue("NOVA-9", "Tout est déjà parfaitement synchronisé !", "#4ade80");
        } else if (!checkVictoryCondition(e)) {
          if (C.audio) C.audio.play("glitch");
          setDialogue(
            "CONSOLE",
            "Désaccord harmonique ! Le code du Noyau est : ▲ Cyan · ● Ambre · ◆ Émeraude.",
            "#ffb703"
          );
        }
        break;
      }
      case "exit_crater_top":
        startSceneTransition("crater", 980, 535);
        break;
      case "exit_engine_top":
        startSceneTransition("engine", 1015, 565);
        break;
      default:
        break;
    }
  }

  function triggerAlienBubbleAction(bubbleId, env) {
    const e = env || latestEnv;
    state.bubblesOpen = false;
    state.hasNewBubbleBadge = false;
    if (C.audio) C.audio.play("bubbleAction");

    switch (bubbleId) {
      case "breathe": {
        state.alien.pose = "cough";
        state.alien.poseTimer = 1.3;
        C.scenes.addRipple(state, state.alien.x, state.alien.y - 30, "#ff7aa2");
        setDialogue(
          "ALIEN",
          "Pfiou ! Quelle secousse… Vérifions la trappe de débris et les accès au vaisseau !",
          "#ff7aa2"
        );
        break;
      }
      case "scan": {
        state.radarPulse = 4.2;
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.4;
        if (C.audio) C.audio.play("scan");
        setDialogue(
          "SCANNER",
          "Ondes d'antennes actives ! Tous les points interactifs du tableau sont surlignés.",
          "#38f2e6"
        );
        break;
      }
      case "observe": {
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.0;
        if (state.scene === "crater") {
          setDialogue(
            "ALIEN",
            "Une plaque de coque brille au pied de l'épave, et on peut entrer par la brèche ou la verrière.",
            "#c084fc"
          );
        } else if (state.scene === "engine") {
          setDialogue(
            "ALIEN",
            "Le Noyau glitch au plafond ! Une valve bloque le boîtier à coups de vapeur brûlante.",
            "#c084fc"
          );
        } else {
          setDialogue(
            "ALIEN",
            "L'IA NOVA-9 clignote là-haut et une boîte noire dépasse sous le siège du pilote.",
            "#c084fc"
          );
        }
        break;
      }
      case "use_wrench": {
        const hs = SM.getHotspotsForScene(state).find((h) => h.id === "steam_valve");
        if (hs) {
          walkToAndInteract(hs);
        }
        break;
      }
      case "use_fuse": {
        const hs = SM.getHotspotsForScene(state).find((h) => h.id === "fuse_box");
        if (hs) {
          walkToAndInteract(hs);
        }
        break;
      }
      case "check_bag": {
        state.alien.pose = "tool";
        state.alien.poseTimer = 1.4;
        const tools = [];
        if (state.hasWrench) tools.push("Clé magnétique (pour la valve du Réacteur)");
        if (state.hasFuse) tools.push("Fusible à plasma (pour le boîtier du Réacteur)");
        setDialogue("ALIEN", `Inventaire : ${tools.join(" + ")}.`, "#ffb703");
        break;
      }
      case "search_clue": {
        const actObj = SM.getDramaturgyAct(state).objective;
        setDialogue("PISTE", actObj, "#ffb703");
        break;
      }
      case "call_nova": {
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.2;
        if (C.audio) C.audio.play("scan");
        const act = SM.getDramaturgyAct(state).act;
        if (act === 1) {
          setDialogue("NOVA-9 (RADIO)", `BZZT… ${SM.getDramaturgyAct(state).objective}`, "#c084fc");
        } else if (act === 2) {
          setDialogue(
            "NOVA-9 (RADIO)",
            "Réglez les 3 cadrans du Cockpit sur ▲ Cyan · ● Ambre · ◆ Émeraude !",
            "#38f2e6"
          );
        } else {
          setDialogue("NOVA-9 (RADIO)", "Signal limpide, Commandant !", "#4ade80");
        }
        break;
      }
      case "recall_code": {
        state.codeHoloTimer = 6.0;
        state.alien.pose = "scan";
        state.alien.poseTimer = 1.3;
        if (C.audio) C.audio.play("scan");
        setDialogue(
          "MÉMOIRE",
          "Code du Noyau projeté : ▲ Cyan · ● Ambre · ◆ Émeraude.",
          "#38f2e6"
        );
        break;
      }
      case "auto_align": {
        if (!state.fuseInserted || state.solved) break;
        const wrongIdx = state.dials.findIndex((v, idx) => v !== SM.TARGET_CODE[idx]);
        if (wrongIdx >= 0) {
          state.dials[wrongIdx] = SM.TARGET_CODE[wrongIdx];
          state.alien.pose = "scan";
          state.alien.poseTimer = 1.1;
          if (C.audio) C.audio.play("dial");
          const g = SM.GLYPHS[state.dials[wrongIdx]];
          setDialogue(
            "RÉSONANCE",
            `Antennes calibrées ! Cadran ${wrongIdx + 1} aligné sur ${g.symbol} (${g.name}).`,
            g.color
          );
          checkVictoryCondition(e);
        }
        break;
      }
      case "go_cockpit": {
        startSceneTransition("cockpit", 420, 510);
        break;
      }
      case "dance": {
        state.alien.pose = "dance";
        state.alien.poseTimer = 2.6;
        C.scenes.spawnConfettiBurst(state, state.alien.x, state.alien.y - 40, 26);
        if (C.audio) C.audio.play("victory");
        setDialogue("ALIEN", "Youpi ! L'épave est réparée et plus aucun glitch à l'horizon !", "#4ade80");
        break;
      }
      case "open_ship": {
        if (e && typeof e.openShipUI === "function") {
          e.openShipUI();
        }
        break;
      }
      case "replay": {
        reset();
        if (C.audio) C.audio.play("transition");
        break;
      }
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
    C.scenes.addRipple(state, tx, ty, "#ffb703");
  }

  function update(dt, timeSec, env) {
    latestEnv = env;

    // Stop underlying top-down engine movement
    if (env && typeof env.stopAlienMovement === "function") {
      env.stopAlienMovement();
    }

    // Hide #hint bar while Point & Click biome is active
    if (typeof document !== "undefined" && !hiddenHintEl) {
      const el = document.getElementById("hint");
      if (el) {
        hiddenHintEl = el;
        prevHintDisplay = el.style.display || "";
        el.style.display = "none";
      }
    }

    // Attach pointermove, wheel & pinch-to-zoom touch listeners once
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
        state.pointerNormX = ((sx / Math.max(1, rect.width)) - 0.5) * 2;
        state.pointerNormY = ((sy / Math.max(1, rect.height)) - 0.5) * 2;

        const tf = SM.computeStageTransform(
          latestEnv.viewW || rect.width,
          latestEnv.viewH || rect.height,
          state.camera
        );
        const stPt = tf.toStage(sx, sy);

        // Check HUD rects first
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
        latestEnv.canvas.style.cursor = (bubbleHit || alienHit || hsHit)
          ? "pointer"
          : (state.camera.zoom > 1.02 ? "grab" : "default");
      };

      wheelHandler = (ev) => {
        if (isExternalModalOpen()) return;
        ev.preventDefault();
        const pt = clientToView(ev.clientX, ev.clientY);
        const factor = ev.ctrlKey
          ? Math.exp(-ev.deltaY * 0.01)
          : (ev.deltaY < 0 ? 1.12 : (1 / 1.12));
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
          const tf = SM.computeStageTransform(vw, vh, state.camera);
          const anchor = tf.toStage(midX, midY);
          pinchState = {
            startDist: dist,
            startZoom: state.camera.zoom,
            anchorStageX: anchor.x,
            anchorStageY: anchor.y,
          };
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
        const targetZoom = Math.max(
          SM.MIN_ZOOM,
          Math.min(SM.MAX_ZOOM, pinchState.startZoom * (dist / pinchState.startDist))
        );
        const baseScale = Math.min(vw / SM.STAGE_W, vh / SM.STAGE_H);
        const newScale = baseScale * targetZoom;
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

    // Scene transition state machine
    if (state.transition.active) {
      const tr = state.transition;
      tr.t += dt;
      if (tr.phase === "out" && tr.t >= 0.16) {
        saveCurrentSceneCamera();
        state.scene = tr.nextScene;
        state.visitedScenes[tr.nextScene] = true;
        state.alien.x = tr.spawnX;
        state.alien.y = tr.spawnY;
        state.alien.targetX = tr.spawnX;
        state.alien.targetY = tr.spawnY;
        state.alien.walkCycle = 0;
        state.smoke = [];
        state.sparks = [];
        state.steam = [];
        state.ripples = [];
        if (tr.hasCustomEntry) {
          restoreSceneCamera(tr.nextScene, tr.spawnX, tr.spawnY);
        } else {
          restoreSceneCamera(tr.nextScene);
        }
        tr.phase = "in";
        tr.t = 0;
        const scMeta = SM.SCENES[tr.nextScene];
        if (tr.nextScene === "engine" && !state.valvePurged) {
          setDialogue(
            scMeta.title.toUpperCase(),
            "Contre-plongée sur le Réacteur ! Le Noyau glitch au plafond et une valve crache de la vapeur.",
            "#ff5c8a"
          );
        } else if (tr.nextScene === "cockpit" && !state.hasFuse) {
          setDialogue(
            scMeta.title.toUpperCase(),
            "Vue en plongée du Cockpit. NOVA-9 scintille et une boîte noire dépasse sous le siège.",
            "#38f2e6"
          );
        }
      } else if (tr.phase === "in" && tr.t >= 0.18) {
        tr.active = false;
        tr.phase = "idle";
      }
    }

    // Detect dramaturgy act progression -> highlight evolved bubbles
    const actInfo = SM.getDramaturgyAct(state);
    if (actInfo.act !== state.lastActSeen) {
      state.lastActSeen = actInfo.act;
      state.hasNewBubbleBadge = true;
      if (env && typeof env.showToast === "function" && actInfo.act > 0 && actInfo.act < 3) {
        env.showToast(`💭 Nouvelles bulles d'action (${actInfo.roman}) !`, { duration: 2600 });
      }
    }

    // Smooth glitch intensity toward act target
    const targetGlitch = actInfo.act === 0 ? 1.0 : (actInfo.act === 1 ? 0.68 : (actInfo.act === 2 ? 0.34 : 0.0));
    state.glitchIntensity += (targetGlitch - state.glitchIntensity) * Math.min(1, dt * 3.5);

    // Timers
    if (state.radarPulse > 0) state.radarPulse = Math.max(0, state.radarPulse - dt);
    if (state.codeHoloTimer > 0) state.codeHoloTimer = Math.max(0, state.codeHoloTimer - dt);
    if (state.stepSfxCooldown > 0) state.stepSfxCooldown = Math.max(0, state.stepSfxCooldown - dt);

    // Bubble spring animation
    const targetB = state.bubblesOpen ? 1 : 0;
    state.bubblesAnim += (targetB - state.bubblesAnim) * Math.min(1, dt * 14);

    // Alien walking & pose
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
      const speed = 290;
      const step = Math.min(dist, speed * dt);
      a.x += (dx / dist) * step;
      a.y += (dy / dist) * step;
      if (Math.abs(dx) > 2) a.facing = dx >= 0 ? 1 : -1;
      a.walkCycle += dt * 12;
      if (state.stepSfxCooldown <= 0) {
        state.stepSfxCooldown = 0.24;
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

    // Typewriter dialogue
    if (state.dialogue && state.dialogue.text) {
      if (state.dialogue.shownChars < state.dialogue.text.length) {
        state.dialogue.shownChars = Math.min(
          state.dialogue.text.length,
          state.dialogue.shownChars + dt * 62
        );
      }
      if (state.dialogue.timer > 0) {
        state.dialogue.timer -= dt;
      }
    }

    C.scenes.updateParticles(state, dt, timeSec);
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, _env) {
    const tf = SM.computeStageTransform(viewW, viewH, state.camera);

    // 1. Render active camera tableau
    C.scenes.drawScene(ctx, state, timeSec, viewW, viewH, tf);

    // 2. Render alien & evolving mini-bubbles inside stage space
    ctx.save();
    ctx.translate(tf.offsetX, tf.offsetY);
    ctx.scale(tf.scale, tf.scale);
    C.alienRenderer.drawAlienInScene(ctx, state, timeSec);
    C.alienRenderer.drawAlienBubbles(ctx, state, timeSec);
    ctx.restore();

    // 3. Glitch scanlines / transition post-FX
    C.scenes.drawGlitchPostFX(ctx, state, timeSec, viewW, viewH);

    // 4. Hover tooltip pill in stage space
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
        ctx.strokeStyle = state.hoveredAlien ? "#ffb703" : "#38f2e6";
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

    // 5. Screen-space HUD (avoiding #settings-btn at top-left & #fullscreen-btn at bottom-right)
    drawHud(ctx, viewW, viewH, timeSec);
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
        if (ctx.measureText(w).width <= maxW) {
          current = w;
        } else {
          let chunk = "";
          for (const ch of w) {
            if (ctx.measureText(chunk + ch).width <= maxW) {
              chunk += ch;
            } else {
              if (chunk) lines.push(chunk);
              chunk = ch;
            }
          }
          current = chunk;
        }
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function drawHud(ctx, viewW, viewH, _timeSec) {
    state.hudRects = [];
    const isMobile = viewW < 620;
    const compact = viewW < 820;
    const actInfo = SM.getDramaturgyAct(state);

    // Top-right action buttons: Reset & Biomes
    const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
      ? window.AssemblageRuntime.getSettingsSafeZone()
      : { left: 12, top: 12, clearLeft: 66, clearTop: 66 };
    const leftPad = isMobile ? 10 : 14;
    const effLeftPad = Math.max(leftPad, safe.left);
    const biomesW = isMobile ? 98 : (compact ? 104 : 124);
    const resetW = 42;
    const btnH = 42;
    const topY = Math.max(12, safe.top);
    const biomesX = viewW - biomesW - leftPad;
    const resetX = biomesX - resetW - 8;

    state.hudRects.push({ id: "hud_biomes", x: biomesX, y: topY, w: biomesW, h: btnH });
    state.hudRects.push({ id: "hud_reset", x: resetX, y: topY, w: resetW, h: btnH });

    ctx.save();
    // Biomes button
    ctx.fillStyle = state.hoveredHudId === "hud_biomes" ? "rgba(38, 48, 82, 0.95)" : "rgba(16, 20, 38, 0.88)";
    roundRectPath(ctx, biomesX, topY, biomesW, btnH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(56, 242, 230, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#e8f8ff";
    ctx.font = isMobile ? "800 13.5px system-ui, -apple-system, sans-serif" : "800 14.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🛸 Biomes", biomesX + biomesW * 0.5, topY + btnH * 0.5 + 1, biomesW - 10);

    // Reset button
    ctx.fillStyle = state.hoveredHudId === "hud_reset" ? "rgba(58, 28, 52, 0.95)" : "rgba(16, 20, 38, 0.88)";
    roundRectPath(ctx, resetX, topY, resetW, btnH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 92, 138, 0.65)";
    ctx.stroke();
    ctx.fillStyle = "#ffd6e7";
    ctx.font = "17px system-ui, sans-serif";
    ctx.fillText("🔄", resetX + resetW * 0.5, topY + btnH * 0.5 + 1);

    // Zoom reset pill (shown only when zoomed in)
    if (state.camera && state.camera.zoom > 1.03) {
      const zoomLabel = `🔍 ${state.camera.zoom.toFixed(1)}×`;
      const zoomW = isMobile ? 76 : 82;
      const zoomH = 30;
      const zoomX = viewW - zoomW - leftPad;
      const zoomY = isMobile ? (topY + btnH + 10 + 38 + 6) : (topY + btnH + 8);
      state.hudRects.push({ id: "hud_zoom_reset", x: zoomX, y: zoomY, w: zoomW, h: zoomH });
      ctx.fillStyle = state.hoveredHudId === "hud_zoom_reset" ? "rgba(38, 48, 82, 0.95)" : "rgba(16, 20, 38, 0.88)";
      roundRectPath(ctx, zoomX, zoomY, zoomW, zoomH, zoomH * 0.5);
      ctx.fill();
      ctx.strokeStyle = "rgba(56, 242, 230, 0.72)";
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.fillStyle = "#e8f8ff";
      ctx.font = "800 13px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(zoomLabel, zoomX + zoomW * 0.5, zoomY + zoomH * 0.5 + 0.5, zoomW - 10);
    }

    // 3 Camera-Viewpoint Tabs (on mobile: full-width 2nd row below #settings-btn; on desktop: inline from safe.clearLeft)
    const sceneList = [SM.SCENES.crater, SM.SCENES.engine, SM.SCENES.cockpit];
    const tabGap = 6;
    const tabsY = isMobile ? Math.max(topY + btnH + 10, safe.clearTop) : topY;
    const tabsStartX = isMobile ? effLeftPad : Math.max(68, safe.clearLeft);
    const availW = isMobile
      ? Math.max(180, viewW - effLeftPad * 2)
      : Math.max(150, resetX - tabsStartX - 8);
    const maxTabW = compact ? Math.floor((availW - tabGap * 2) / 3) : 162;
    const tabW = Math.min(maxTabW, Math.floor((availW - tabGap * 2) / 3));
    const tabH = isMobile ? 38 : (compact ? 42 : 48);
    let curX = tabsStartX;

    for (const sc of sceneList) {
      const active = state.scene === sc.id;
      const hudId = `hud_scene_${sc.id}`;
      state.hudRects.push({ id: hudId, x: curX, y: tabsY, w: tabW, h: tabH });

      ctx.fillStyle = active
        ? "rgba(38, 22, 62, 0.95)"
        : (state.hoveredHudId === hudId ? "rgba(26, 22, 46, 0.92)" : "rgba(14, 12, 28, 0.82)");
      roundRectPath(ctx, curX, tabsY, tabW, tabH, 12);
      ctx.fill();
      ctx.strokeStyle = active ? "#38f2e6" : "rgba(148, 163, 184, 0.32)";
      ctx.lineWidth = active ? 2 : 1.2;
      ctx.stroke();

      ctx.fillStyle = active ? "#ffffff" : "#cbd5e1";
      ctx.font = isMobile ? "800 13px system-ui, sans-serif" : (compact ? "800 13.5px system-ui, sans-serif" : "800 14.5px system-ui, sans-serif");
      ctx.textAlign = "center";
      ctx.fillText(sc.shortTitle, curX + tabW * 0.5, tabsY + (compact ? tabH * 0.5 + 0.5 : 17), tabW - 10);

      if (!compact) {
        ctx.fillStyle = active ? "#38f2e6" : "#a8c0d8";
        ctx.font = "600 12px system-ui, sans-serif";
        ctx.fillText(sc.camLabel, curX + tabW * 0.5, tabsY + 34, tabW - 10);
      }

      curX += tabW + tabGap;
    }

    // Act Progress Pill (next to tabs if room, otherwise right below tabs)
    const actText = `${actInfo.roman} · ${actInfo.title}`;
    ctx.font = isMobile ? "800 13px system-ui, sans-serif" : "800 14px system-ui, sans-serif";
    const maxActW = Math.min(290, viewW - effLeftPad * 2);
    const actPillW = Math.min(maxActW, ctx.measureText(actText).width + 26);
    const fitsInline = !isMobile && (curX + actPillW + 8 <= resetX);
    const actX = fitsInline ? curX + 4 : (isMobile ? effLeftPad : tabsStartX);
    const actY = fitsInline ? topY + 6 : tabsY + tabH + 6;
    const actH = isMobile ? 28 : 30;

    ctx.fillStyle = "rgba(14, 12, 28, 0.84)";
    roundRectPath(ctx, actX, actY, actPillW, actH, actH * 0.5);
    ctx.fill();
    ctx.strokeStyle = actInfo.color;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = actInfo.color;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(actText, actX + actPillW * 0.5, actY + actH * 0.5 + 0.5, actPillW - 14);

    // Bottom Bar: Inventory strip + Dialogue Box (clear of #fullscreen-btn on bottom-right)
    const rightLimit = viewW - 70;
    const botPad = isMobile ? 12 : 14;
    const invW = isMobile ? Math.min(196, Math.max(132, rightLimit - leftPad)) : (compact ? 148 : 234);
    const invH = isMobile ? 46 : 48;

    // Inventory bar
    const invY = viewH - invH - botPad;
    ctx.fillStyle = "rgba(14, 12, 28, 0.88)";
    roundRectPath(ctx, leftPad, invY, invW, invH, 12);
    ctx.fill();
    ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
    ctx.lineWidth = 1.4;
    ctx.stroke();

    const items = [
      { id: "inv_wrench", icon: "🔧", label: "Clé", owned: state.hasWrench },
      { id: "inv_fuse", icon: "⚡", label: "Fusible", owned: state.hasFuse },
      { id: "inv_code", icon: "🧠", label: "Code", owned: state.codeSeen },
    ];
    const slotW = (invW - 12) / 3;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const sx = leftPad + 6 + i * slotW;
      const sy = invY + 5;
      state.hudRects.push({ id: it.id, x: sx, y: sy, w: slotW - 2, h: invH - 10 });
      ctx.fillStyle = it.owned ? "rgba(56, 242, 230, 0.16)" : "rgba(255, 255, 255, 0.04)";
      roundRectPath(ctx, sx, sy, slotW - 3, invH - 10, 8);
      ctx.fill();
      ctx.strokeStyle = it.owned ? "#38f2e6" : "rgba(148, 163, 184, 0.18)";
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.globalAlpha = it.owned ? 1 : 0.32;
      ctx.font = compact ? "16px system-ui, sans-serif" : "14.5px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(compact ? it.icon : `${it.icon} ${it.label}`, sx + (slotW - 3) * 0.5, sy + (invH - 10) * 0.5 + 1, slotW - 8);
      ctx.globalAlpha = 1;
    }

    // Dialogue box (stacked full-width above inventory on mobile; side-by-side on tablet/desktop)
    const dlgX = isMobile ? leftPad : (leftPad + invW + 10);
    const dlgW = isMobile ? Math.max(160, viewW - leftPad * 2) : Math.max(160, rightLimit - dlgX);

    // Dialogue box rendering with responsive multi-line wrap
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
      ctx.strokeStyle = state.dialogue.accent || "#38f2e6";
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const speaker = state.dialogue.speaker || "ALIEN";
      ctx.fillStyle = state.dialogue.accent || "#38f2e6";
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "top";
      ctx.fillText(speaker, dlgX + padX, dlgY + 9, maxTextW);

      ctx.fillStyle = "#f1f5f9";
      ctx.font = textFont;
      for (let i = 0; i < shownLines.length; i++) {
        ctx.fillText(shownLines[i], dlgX + padX, dlgY + 28 + i * lineH, maxTextW);
      }
    }

    ctx.restore();
  }

  function handleHudClick(hudId, env) {
    if (hudId === "hud_biomes") {
      if (env && typeof env.openShipUI === "function") env.openShipUI();
      return true;
    }
    if (hudId === "hud_reset") {
      reset();
      if (C.audio) C.audio.play("transition");
      return true;
    }
    if (hudId === "hud_zoom_reset") {
      resetCamera();
      if (C.audio) C.audio.play("click");
      return true;
    }
    if (hudId.startsWith("hud_scene_")) {
      const target = hudId.replace("hud_scene_", "");
      if (target !== state.scene) {
        startSceneTransition(target);
      }
      return true;
    }
    if (hudId === "inv_wrench") {
      if (state.hasWrench) {
        setDialogue("CLÉ MAGNÉTIQUE", "Utile pour débloquer la valve de vapeur dans le Réacteur.", "#ffb703");
      } else {
        setDialogue("CLÉ MANQUANTE", "Fouillez la trappe de débris dans le Cratère.", "#94a3b8");
      }
      return true;
    }
    if (hudId === "inv_fuse") {
      if (state.hasFuse) {
        setDialogue("FUSIBLE À PLASMA", "À insérer dans le boîtier du Réacteur une fois la vapeur purgée.", "#38f2e6");
      } else {
        setDialogue("FUSIBLE MANQUANT", "Vérifiez la boîte noire sous le siège du Cockpit.", "#94a3b8");
      }
      return true;
    }
    if (hudId === "inv_code") {
      if (state.codeSeen) {
        state.codeHoloTimer = 5.0;
        setDialogue("CODE NOYAU", "Séquence harmonique : ▲ Cyan · ● Ambre · ◆ Émeraude.", "#38f2e6");
      } else {
        setDialogue("CODE INCONNU", "Alimentez d'abord le Noyau du Réacteur pour révéler sa fréquence.", "#94a3b8");
      }
      return true;
    }
    return false;
  }

  function handleTap(sx, sy, env) {
    // 1. HUD buttons
    for (const hr of state.hudRects) {
      if (sx >= hr.x && sx <= hr.x + hr.w && sy >= hr.y && sy <= hr.y + hr.h) {
        handleHudClick(hr.id, env);
        return true;
      }
    }

    const tf = SM.computeStageTransform(
      (env && env.viewW) || getViewSize().w,
      (env && env.viewH) || getViewSize().h,
      state.camera
    );
    const pt = tf.toStage(sx, sy);

    // 2. Alien mini-bubbles
    if (state.bubblesOpen) {
      const bubbleHit = C.alienRenderer.hitTestAlienBubbles(pt.x, pt.y, state, (env && env.timeSec) || 0);
      if (bubbleHit) {
        triggerAlienBubbleAction(bubbleHit.id, env);
        return true;
      }
    }

    // 3. Click on Alien -> toggle evolving mini-bubbles
    if (C.alienRenderer.hitTestAlien(pt.x, pt.y, state)) {
      state.bubblesOpen = !state.bubblesOpen;
      state.hasNewBubbleBadge = false;
      if (state.bubblesOpen && C.audio) C.audio.play("bubblePop");
      else if (C.audio) C.audio.play("click");
      return true;
    }

    // 4. Click on scene hotspot
    const hotspots = SM.getHotspotsForScene(state);
    for (let i = hotspots.length - 1; i >= 0; i--) {
      const hs = hotspots[i];
      if (pt.x >= hs.x && pt.x <= hs.x + hs.w && pt.y >= hs.y && pt.y <= hs.y + hs.h) {
        state.bubblesOpen = false;
        // Dials & sync button react immediately so adjusting the puzzle feels snappy
        if (hs.kind === "dial" || hs.id === "sync_btn") {
          triggerHotspotAction(hs.id, env);
        } else {
          walkToAndInteract(hs);
        }
        return true;
      }
    }

    // 5. Click on walkable floor -> move alien there & close bubbles
    state.bubblesOpen = false;
    const bounds = SM.SCENES[state.scene].walkBounds;
    const tx = Math.max(bounds.minX, Math.min(bounds.maxX, pt.x));
    const ty = Math.max(bounds.minY, Math.min(bounds.maxY, pt.y));
    state.alien.targetX = tx;
    state.alien.targetY = ty;
    state.alien.pendingAction = null;
    C.scenes.addRipple(state, tx, ty, "#38f2e6");
    if (C.audio) C.audio.play("click");
    return true;
  }

  function onPointerDown(_wx, _wy, sx, sy, touchId, env) {
    latestEnv = env;
    if (isExternalModalOpen() || pinchState) return true;
    const isTouch = touchId !== null && touchId !== undefined && touchId !== "mouse";
    pointerDownInfo = {
      startSx: sx,
      startSy: sy,
      lastSx: sx,
      lastSy: sy,
      movedPx: 0,
      isTouch,
    };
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
    }
    return true;
  }

  function onPointerUp(env) {
    latestEnv = env;
    if (!pointerDownInfo) return true;
    const info = pointerDownInfo;
    pointerDownInfo = null;
    if (isExternalModalOpen() || pinchState || performance.now() < suppressNextTapUntil) {
      return true;
    }
    const tapLimit = info.isTouch ? 14 : 8;
    if (info.movedPx <= tapLimit) {
      handleTap(info.lastSx, info.lastSy, env);
    }
    return true;
  }

  function reset() {
    const fresh = SM.createInitialState();
    Object.assign(state, fresh);
  }

  function onUnload() {
    if (C.loading && typeof C.loading.hide === "function") C.loading.hide();
    detachCanvasListeners();
    if (hiddenHintEl) {
      hiddenHintEl.style.display = prevHintDisplay;
      hiddenHintEl = null;
      prevHintDisplay = "";
    }
    reset();
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Épave",
    description: "Aventure point & click en 3 tableaux autour du vaisseau crashé fumant et glitché.",
    nativeActorIds: [],
    isSpaceshipHidden: () => true,
    getCompassTarget: () => null,
    sampleElev: () => 0.25,
    sampleBiome: () => 0.5,
    sampleDetail: () => 0.5,
    sampleGroundColor: () => "#171421",
    isWalkable: () => true,
    generateChunk: (cx, cy, env) => {
      const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
      const TILE_COUNT = (env && env.TILE_COUNT) || 8;
      const subCount = TILE_COUNT * 2;
      return {
        cx,
        cy,
        ox: cx * CHUNK_SIZE,
        oy: cy * CHUNK_SIZE,
        generator: GENERATOR_ID,
        theme: "crash_pnc",
        accent: [255, 92, 138],
        subCount,
        subSize: CHUNK_SIZE / subCount,
        tiles: new Array(subCount * subCount).fill("#130f1e"),
        craters: [],
        decor: [],
        colliders: [],
        pickups: [],
      };
    },
    drawChunk: () => {},
    drawWorldBefore: () => {},
    drawWorldAfter: () => {},
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    reset,
    onUnload,
    showLoading: (biomeObj, statusText) => (C.loading ? C.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (C.loading) C.loading.update(statusText); },
    hideLoading: () => { if (C.loading) C.loading.hide(); },
    waitLoadingFrame: () => (C.loading ? C.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
    _triggerHotspot: (id) => triggerHotspotAction(id, latestEnv),
    _triggerBubble: (id) => triggerAlienBubbleAction(id, latestEnv),
    _goScene: (sc) => startSceneTransition(sc),
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_crash_pnc"] = generatorObj;
})();
