// Orchestrateur du biome Archipel des Épaves : terrain Archipel Lunaire + 2 Épaves lançant chacune un jeu Point & Click
// (config/biomes/crash_pnc/biome_crash_pnc.js)
(function () {
  const GENERATOR_ID = "crash_pnc/biome_crash_pnc";
  const C = window.CrashPncBiome;
  const SM = C.stateMod;

  const state = SM.createInitialState();
  let mode = "archipel"; // "archipel" | "pnc"
  let activeWreckId = null; // "wreck_glitch" | "wreck_selenite"
  let exitCooldown = 0;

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
  let p25dAttached = false;
  let enterBtnEl = null;
  let enterBtnWreckId = null;
  let wreckSitesCacheKey = "";
  let wreckSitesCache = null;

  const P25D_KEY = "crash_pnc_wrecks";

  function getArchipelGen() {
    return (window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators["biome_archipel"]) || null;
  }

  function getFlagSafe(env, key) {
    const e = env || latestEnv;
    if (e && typeof e.getFlag === "function") {
      try {
        return Boolean(e.getFlag(key, false));
      } catch (_err) {}
    }
    return false;
  }

  function isWreck1Solved(env) {
    return Boolean(state.solved || getFlagSafe(env, "enigme_pnc_1_ok"));
  }

  function isWreck2Solved(env) {
    const p2 = C.pnc2 && typeof C.pnc2.getState === "function" ? C.pnc2.getState() : null;
    return Boolean((p2 && p2.solved) || getFlagSafe(env, "enigme_pnc_2_ok"));
  }

  function markWreckSolved(wreckId, env) {
    const e = env || latestEnv;
    const isSecond = wreckId === "wreck_selenite";
    if (e && typeof e.setFlag === "function") {
      try {
        e.setFlag(isSecond ? "enigme_pnc_2_ok" : "enigme_pnc_1_ok", true, true);
        e.setFlag("enigme_pnc_ok", true, true);
      } catch (_err) {}
    }
    if (e && typeof e.emitHostEvent === "function") {
      try {
        e.emitHostEvent("campaign:pivot_boite_noire", {
          source: "epave_glitch",
          wreckId,
        });
      } catch (_err) {}
    }
  }

  // --- Placement déterministe des 2 épaves sur 2 îles atteignables de l'archipel ---
  function computeExitPointNear(wx, wy, archGen, env) {
    const offsets = [
      [0, 92],
      [-92, 0],
      [92, 0],
      [0, -92],
      [-72, 72],
      [72, 72],
      [-72, -72],
      [72, -72],
      [0, 125],
      [-125, 0],
    ];
    for (const [ox, oy] of offsets) {
      const ex = wx + ox;
      const ey = wy + oy;
      if (!archGen || typeof archGen.isWalkable !== "function" || archGen.isWalkable(ex, ey, env)) {
        return { x: ex, y: ey };
      }
    }
    return { x: wx, y: wy + 70 };
  }

  function computeWreckSites(env) {
    const baseEnv = (env && env.worldSeed !== undefined)
      ? env
      : (latestEnv && latestEnv.worldSeed !== undefined ? latestEnv : (env || {}));
    const seed = Math.floor(Number(baseEnv.worldSeed ?? 202619));
    const scale = Number(baseEnv.biomeScale ?? 1.0);
    const e = Object.assign({}, baseEnv, { worldSeed: seed, biomeScale: scale });
    const cacheKey = `${seed}|${scale.toFixed(3)}`;
    if (wreckSitesCache && wreckSitesCacheKey === cacheKey) {
      return wreckSitesCache;
    }

    const archGen = getArchipelGen();
    let w1 = { x: 420, y: -120 };
    let w2 = { x: -1180, y: 680 };

    if (
      archGen &&
      typeof archGen.getReachableIslandCells === "function" &&
      typeof archGen.getIslandForCell === "function" &&
      typeof archGen.pickValidPointOnIsland === "function" &&
      typeof archGen.hexDistance === "function"
    ) {
      const candidates = [];
      const reachable = archGen.getReachableIslandCells(e, 7);
      for (const key of reachable) {
        const parts = key.split(",");
        const gx = Number(parts[0]);
        const gy = Number(parts[1]);
        if (gx === 0 && gy === 0) continue;
        const isl = archGen.getIslandForCell(gx, gy, e);
        if (!isl || !isl.exists) continue;
        const pt = archGen.pickValidPointOnIsland(isl, e, seed + 77);
        if (!pt) continue;
        const dOrigin = Math.hypot(pt.x, pt.y);
        if (dOrigin < 260) continue;
        candidates.push({
          key,
          gx,
          gy,
          x: pt.x,
          y: pt.y,
          dist: dOrigin,
          angle: Math.atan2(pt.y, pt.x),
          hex: archGen.hexDistance(gx, gy),
        });
      }
      candidates.sort((a, b) => (a.hex - b.hex) || (a.dist - b.dist));

      // Épave 1 : île proche/moyenne atteignable (distance hex 1-2)
      const nearPool = candidates.filter((c) => c.hex >= 1 && c.hex <= 2);
      const pick1 = nearPool[0] || candidates[0];
      if (pick1) {
        w1 = { x: pick1.x, y: pick1.y, key: pick1.key, angle: pick1.angle };
      }

      // Épave 2 : autre île atteignable bien séparée (distance >= 1250 px, écart angulaire >= 110°)
      const farPool = candidates.filter((c) => {
        if (pick1 && c.key === pick1.key) return false;
        const d12 = Math.hypot(c.x - w1.x, c.y - w1.y);
        if (d12 < 1250) return false;
        if (pick1) {
          let da = Math.abs(c.angle - pick1.angle);
          if (da > Math.PI) da = Math.PI * 2 - da;
          if (da < (110 * Math.PI) / 180) return false;
        }
        return c.hex >= 2;
      });
      const fallbackPool = candidates.filter((c) => (!pick1 || c.key !== pick1.key) && Math.hypot(c.x - w1.x, c.y - w1.y) >= 900);
      const pick2 = farPool[0] || fallbackPool[0] || candidates[candidates.length - 1];
      if (pick2 && (!pick1 || pick2.key !== pick1.key)) {
        w2 = { x: pick2.x, y: pick2.y, key: pick2.key, angle: pick2.angle };
      }
    }

    const exit1 = computeExitPointNear(w1.x, w1.y, archGen, e);
    const exit2 = computeExitPointNear(w2.x, w2.y, archGen, e);

    wreckSitesCacheKey = cacheKey;
    wreckSitesCache = [
      {
        id: "wreck_glitch",
        emoji: "🛸",
        title: "Épave Glitch",
        shortTitle: "Épave Glitch",
        description: "Carcasse fumante du premier vaisseau (Point & Click — Réacteur & Cockpit).",
        color: "#ff5c8a",
        x: w1.x,
        y: w1.y,
        exitX: exit1.x,
        exitY: exit1.y,
      },
      {
        id: "wreck_selenite",
        emoji: "🛰️",
        title: "Sonde Sélène",
        shortTitle: "Sonde Sélène",
        description: "Sonde cryogénique prismatique (Point & Click — Labo Cryo & Coupole).",
        color: "#fbbf24",
        x: w2.x,
        y: w2.y,
        exitX: exit2.x,
        exitY: exit2.y,
      },
    ];
    return wreckSitesCache;
  }

  function getWreckTargets(env) {
    const sites = computeWreckSites(env);
    return sites.map((w) => ({
      ...w,
      solved: w.id === "wreck_glitch" ? isWreck1Solved(env) : isWreck2Solved(env),
    }));
  }

  // --- Bouton DOM d'entrée à proximité d'une épave ---
  function removeEnterButton() {
    if (enterBtnEl && enterBtnEl.parentNode) {
      enterBtnEl.parentNode.removeChild(enterBtnEl);
    }
    enterBtnEl = null;
    enterBtnWreckId = null;
  }

  function syncEnterButton(nearbyWreck, env) {
    if (typeof document === "undefined" || !document.body) return;
    if (mode !== "archipel" || !nearbyWreck || exitCooldown > 0 || isExternalModalOpen()) {
      removeEnterButton();
      return;
    }
    if (!enterBtnEl) {
      const btn = document.createElement("button");
      btn.id = "crash-pnc-enter-btn";
      btn.type = "button";
      btn.style.cssText = [
        "position:fixed",
        "left:50%",
        "bottom:28px",
        "transform:translateX(-50%)",
        "z-index:48",
        "display:inline-flex",
        "align-items:center",
        "gap:8px",
        "padding:11px 20px",
        "border-radius:999px",
        "border:2px solid #9cc6ff",
        "background:rgba(14, 18, 36, 0.94)",
        "color:#f0f7ff",
        "font:800 14.5px system-ui, -apple-system, sans-serif",
        "box-shadow:0 8px 28px rgba(0, 0, 0, 0.55), 0 0 18px rgba(156, 198, 255, 0.28)",
        "cursor:pointer",
      ].join(";");
      btn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (enterBtnWreckId) {
          enterWreckPnc(enterBtnWreckId, latestEnv || env);
        }
      });
      document.body.appendChild(btn);
      enterBtnEl = btn;
    }
    enterBtnWreckId = nearbyWreck.id;
    enterBtnEl.style.borderColor = nearbyWreck.solved ? "#4ade80" : nearbyWreck.color;
    enterBtnEl.textContent = nearbyWreck.solved
      ? `${nearbyWreck.emoji} Rejouer : ${nearbyWreck.shortTitle}`
      : `${nearbyWreck.emoji} Explorer : ${nearbyWreck.shortTitle}`;
  }

  function enterWreckPnc(wreckId, env) {
    const e = env || latestEnv;
    const sites = getWreckTargets(e);
    const wreck = sites.find((w) => w.id === wreckId) || sites[0];
    if (!wreck) return;
    removeEnterButton();
    if (e && typeof e.stopAlienMovement === "function") {
      e.stopAlienMovement();
    }
    mode = "pnc";
    activeWreckId = wreck.id;
    pointerDownInfo = null;
    pinchState = null;
    manualCameraHold = false;
    autoSolve = null;
    if (wreck.id === "wreck_selenite" && C.pnc2 && typeof C.pnc2.onEnter === "function") {
      C.pnc2.onEnter(e);
    }
    if (C.audio) C.audio.play("transition");
  }

  function exitPncToArchipel(env) {
    const e = env || latestEnv;
    const leavingWreckId = activeWreckId;
    detachCanvasListeners();
    if (C.pnc2 && typeof C.pnc2.onLeave === "function") {
      C.pnc2.onLeave();
    }
    if (hiddenHintEl) {
      hiddenHintEl.style.display = prevHintDisplay;
      hiddenHintEl = null;
      prevHintDisplay = "";
    }
    mode = "archipel";
    activeWreckId = null;
    exitCooldown = 0.7;
    pointerDownInfo = null;
    pinchState = null;
    manualCameraHold = false;
    autoSolve = null;

    const sites = getWreckTargets(e);
    const wreck = sites.find((w) => w.id === leavingWreckId) || sites[0];
    if (wreck && e && typeof e.teleportAlien === "function") {
      e.teleportAlien(wreck.exitX, wreck.exitY);
    }
    if (C.audio) C.audio.play("transition");
  }

  // --- Dessin 2D / 2.5D des 2 épaves sur l'archipel ---
  function drawWreckSite(ctx, w, timeSec, env) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8 + (w.id === "wreck_selenite" ? 2.1 : 0));
    const al = env && env.alien;
    const dist = al ? Math.hypot(al.x - w.x, al.y - w.y) : Infinity;
    const isNear = dist <= 135;

    ctx.save();
    ctx.translate(w.x, w.y);

    // Aura au sol + anneau d'interaction
    ctx.fillStyle = w.solved
      ? `rgba(74, 222, 128, ${(0.12 + pulse * 0.08).toFixed(3)})`
      : (w.id === "wreck_glitch"
        ? `rgba(255, 92, 138, ${(0.14 + pulse * 0.08).toFixed(3)})`
        : `rgba(251, 191, 36, ${(0.14 + pulse * 0.08).toFixed(3)})`);
    ctx.beginPath();
    ctx.ellipse(0, 8, 72, 46, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isNear ? "#ffffff" : (w.solved ? "#4ade80" : w.color);
    ctx.lineWidth = isNear ? 2.8 : 1.8;
    ctx.setLineDash(isNear ? [] : [8, 6]);
    ctx.beginPath();
    ctx.ellipse(0, 8, 64 + pulse * 4, 40 + pulse * 3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (w.id === "wreck_glitch") {
      // Carcasse crashée magenta / cyan
      ctx.rotate(-0.18);
      ctx.fillStyle = "#261c38";
      ctx.strokeStyle = w.solved ? "#4ade80" : "#ff5c8a";
      ctx.lineWidth = 2.6;
      roundRectPath(ctx, -46, -24, 92, 44, 18);
      ctx.fill();
      ctx.stroke();
      // Verrière
      ctx.fillStyle = w.solved ? "rgba(74, 222, 128, 0.5)" : "rgba(56, 242, 230, 0.45)";
      ctx.beginPath();
      ctx.ellipse(16, -8, 18, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      // Panache fumée si non résolu
      if (!w.solved) {
        const sY = -28 - ((timeSec * 24) % 20);
        ctx.fillStyle = "rgba(255, 92, 138, 0.32)";
        ctx.beginPath();
        ctx.arc(-18, sY, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.rotate(0.18);
    } else {
      // Sonde Sélène dorée / indigo
      ctx.rotate(0.14);
      // Panneaux solaires
      ctx.fillStyle = "#1e3a5f";
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 2;
      roundRectPath(ctx, -58, -14, 116, 24, 6);
      ctx.fill();
      ctx.stroke();
      // Corps sphérique / coupole dorée
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = w.solved ? "#4ade80" : "#fbbf24";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(0, -4, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = w.solved ? "rgba(74, 222, 128, 0.55)" : "rgba(129, 140, 248, 0.58)";
      ctx.beginPath();
      ctx.arc(0, -8, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(-0.14);
    }

    // Badge emoji + nom
    ctx.font = "800 13px system-ui, -apple-system, sans-serif";
    const label = w.solved ? `${w.emoji} ${w.shortTitle} ✓` : `${w.emoji} ${w.shortTitle}`;
    const tw = Math.max(96, ctx.measureText(label).width + 20);
    ctx.fillStyle = "rgba(12, 16, 32, 0.90)";
    roundRectPath(ctx, -tw * 0.5, -64, tw, 24, 12);
    ctx.fill();
    ctx.strokeStyle = w.solved ? "#4ade80" : w.color;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 0, -52);

    ctx.restore();
  }

  function attach25D() {
    if (p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (!p25d || typeof p25d.registerSource !== "function") return;
    p25dAttached = true;
    p25d.registerSource(P25D_KEY, (push) => {
      if (mode !== "archipel") return;
      const env = latestEnv || {};
      const timeSec = Number(env.timeSec) || 0;
      const sites = getWreckTargets(env);
      for (const w of sites) {
        push(w.y, (ctx, projectPoint) => {
          const pt = projectPoint(w.x, w.y, 12);
          ctx.save();
          ctx.translate(pt.x, pt.y);
          ctx.scale(pt.scale, pt.scale);
          ctx.translate(-w.x, -w.y);
          drawWreckSite(ctx, w, timeSec, env);
          ctx.restore();
        }, w.x);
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

  // --- PnC 1 (Épave Glitch) ---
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
    markWreckSolved("wreck_glitch", e);
    if (e && typeof e.showToast === "function") {
      e.showToast("🛸 Boîte Noire de l'Épave Glitch décodée !", { duration: 4200 });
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
        if (hs) walkToAndInteract(hs);
        break;
      }
      case "use_fuse": {
        const hs = SM.getHotspotsForScene(state).find((h) => h.id === "fuse_box");
        if (hs) walkToAndInteract(hs);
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
        setDialogue("MÉMOIRE", "Code du Noyau projeté : ▲ Cyan · ● Ambre · ◆ Émeraude.", "#38f2e6");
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
      case "go_cockpit":
        startSceneTransition("cockpit", 420, 510);
        break;
      case "dance":
        state.alien.pose = "dance";
        state.alien.poseTimer = 2.6;
        C.scenes.spawnConfettiBurst(state, state.alien.x, state.alien.y - 40, 26);
        if (C.audio) C.audio.play("victory");
        setDialogue("ALIEN", "Youpi ! L'épave est réparée et plus aucun glitch à l'horizon !", "#4ade80");
        break;
      case "open_ship":
        exitPncToArchipel(e);
        break;
      case "replay":
        resetPnc1Only();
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
    C.scenes.addRipple(state, tx, ty, "#ffb703");
  }

  const AUTO_SOLVE_PNC1_STEPS = [
    { type: "hotspot", scene: "crater", id: "debris_panel", pause: 0.24 },
    { type: "hotspot", scene: "crater", id: "hull_crack", pause: 0.05 },
    { type: "hotspot", scene: "engine", id: "steam_valve", pause: 0.26 },
    { type: "hotspot", scene: "engine", id: "exit_cockpit", pause: 0.05 },
    { type: "hotspot", scene: "cockpit", id: "black_box", pause: 0.24 },
    { type: "hotspot", scene: "cockpit", id: "exit_engine_top", pause: 0.05 },
    { type: "hotspot", scene: "engine", id: "fuse_box", pause: 0.28 },
    { type: "hotspot", scene: "engine", id: "exit_cockpit", pause: 0.05 },
    { type: "dial", scene: "cockpit", id: "dial_0", dialIdx: 0, pause: 0.14 },
    { type: "dial", scene: "cockpit", id: "dial_1", dialIdx: 1, pause: 0.14 },
    { type: "dial", scene: "cockpit", id: "dial_2", dialIdx: 2, pause: 0.14 },
    { type: "hotspot", scene: "cockpit", id: "sync_btn", pause: 0.1 },
  ];

  function startAutoSolvePnc1() {
    if (autoSolve && autoSolve.active) return;
    const prevRewardGranted = Boolean(state.rewardGranted);
    resetPnc1Only();
    state.rewardGranted = prevRewardGranted;
    state.introTimer = 0;
    state.alien.pose = "idle";
    state.alien.poseTimer = 0;
    autoSolve = { active: true, stepIdx: 0, waitTimer: 0.14, dispatched: false };
    setDialogue("AUTO-RÉSOLUTION", "Résolution rapide de l'Épave Glitch depuis le début…", "#38f2e6");
    if (C.audio) C.audio.play("scan");
  }

  function updateAutoSolvePnc1(dt, env) {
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

    const step = AUTO_SOLVE_PNC1_STEPS[autoSolve.stepIdx];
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

    if (step.type === "dial") {
      if (!autoSolve.dispatched) {
        const bounds = SM.SCENES[state.scene].walkBounds;
        a.targetX = Math.max(bounds.minX, Math.min(bounds.maxX, hs.approachX));
        a.targetY = Math.max(bounds.minY, Math.min(bounds.maxY, hs.approachY));
        a.pendingAction = null;
        state.bubblesOpen = false;
        manualCameraHold = false;
        C.scenes.addRipple(state, a.targetX, a.targetY, "#38f2e6");
        autoSolve.dispatched = true;
        return;
      }
      if (state.dials[step.dialIdx] !== SM.TARGET_CODE[step.dialIdx]) {
        triggerHotspotAction(step.id, env);
        autoSolve.waitTimer = step.pause || 0.14;
      } else {
        autoSolve.stepIdx += 1;
        autoSolve.dispatched = false;
        autoSolve.waitTimer = 0.06;
      }
    }
  }

  function updatePnc1(dt, timeSec, env) {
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
        state.pointerNormX = ((sx / Math.max(1, rect.width)) - 0.5) * 2;
        state.pointerNormY = ((sy / Math.max(1, rect.height)) - 0.5) * 2;

        const tf = SM.computeStageTransform(
          latestEnv.viewW || rect.width,
          latestEnv.viewH || rect.height,
          state.camera
        );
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
        state.smoke = [];
        state.sparks = [];
        state.steam = [];
        state.ripples = [];
        if (tr.hasCustomEntry) {
          restoreSceneCamera(tr.nextScene, tr.spawnX, tr.spawnY);
        } else {
          restoreSceneCamera(tr.nextScene);
        }
        manualCameraHold = false;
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

    const actInfo = SM.getDramaturgyAct(state);
    if (actInfo.act !== state.lastActSeen) {
      state.lastActSeen = actInfo.act;
      state.hasNewBubbleBadge = true;
      if (env && typeof env.showToast === "function" && actInfo.act > 0 && actInfo.act < 3) {
        env.showToast(`💭 Nouvelles bulles d'action (${actInfo.roman}) !`, { duration: 2600 });
      }
    }

    const targetGlitch = actInfo.act === 0 ? 1.0 : (actInfo.act === 1 ? 0.68 : (actInfo.act === 2 ? 0.34 : 0.0));
    state.glitchIntensity += (targetGlitch - state.glitchIntensity) * Math.min(1, dt * 3.5);

    if (state.radarPulse > 0) state.radarPulse = Math.max(0, state.radarPulse - dt);
    if (state.codeHoloTimer > 0) state.codeHoloTimer = Math.max(0, state.codeHoloTimer - dt);
    if (state.stepSfxCooldown > 0) state.stepSfxCooldown = Math.max(0, state.stepSfxCooldown - dt);

    const targetB = state.bubblesOpen ? 1 : 0;
    state.bubblesAnim += (targetB - state.bubblesAnim) * Math.min(1, dt * 14);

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

    updateAutoSolvePnc1(dt, env);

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
    ctx.strokeStyle = "rgba(56, 242, 230, 0.7)";
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = "#e8f8ff";
    ctx.font = isMobile ? "800 13.5px system-ui, -apple-system, sans-serif" : "800 14.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("← Retour", retourX + retourW * 0.5, topY + btnH * 0.5 + 1, retourW - 12);

    ctx.fillStyle = isAutoSolving
      ? "rgba(22, 62, 56, 0.94)"
      : (state.hoveredHudId === "hud_autosolve" ? "rgba(38, 48, 82, 0.95)" : "rgba(16, 20, 38, 0.88)");
    roundRectPath(ctx, autoX, topY, autoW, btnH, 12);
    ctx.fill();
    ctx.strokeStyle = isAutoSolving ? "rgba(74, 222, 128, 0.9)" : "rgba(255, 183, 3, 0.78)";
    ctx.stroke();
    ctx.fillStyle = isAutoSolving ? "#bbf7d0" : "#fef3c7";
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

  function drawOverlayPnc1(ctx, viewW, viewH, timeSec, _env) {
    const tf = SM.computeStageTransform(viewW, viewH, state.camera);
    C.scenes.drawScene(ctx, state, timeSec, viewW, viewH, tf);

    ctx.save();
    ctx.translate(tf.offsetX, tf.offsetY);
    ctx.scale(tf.scale, tf.scale);
    C.alienRenderer.drawAlienInScene(ctx, state, timeSec);
    C.alienRenderer.drawAlienBubbles(ctx, state, timeSec);
    ctx.restore();

    C.scenes.drawGlitchPostFX(ctx, state, timeSec, viewW, viewH);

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

    drawHud(ctx, viewW, viewH, timeSec);
  }

  function handleHudClick(hudId, env) {
    if (hudId === "hud_biomes") {
      exitPncToArchipel(env);
      return true;
    }
    if (hudId === "hud_autosolve") {
      startAutoSolvePnc1();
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

  function handleTapPnc1(sx, sy, env) {
    for (const hr of state.hudRects) {
      if (sx >= hr.x && sx <= hr.x + hr.w && sy >= hr.y && sy <= hr.y + hr.h) {
        handleHudClick(hr.id, env);
        return true;
      }
    }
    if (autoSolve && autoSolve.active) {
      return true;
    }

    const tf = SM.computeStageTransform(
      (env && env.viewW) || getViewSize().w,
      (env && env.viewH) || getViewSize().h,
      state.camera
    );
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
        if (hs.kind === "dial" || hs.id === "sync_btn") {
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
    C.scenes.addRipple(state, tx, ty, "#38f2e6");
    if (C.audio) C.audio.play("click");
    return true;
  }

  // --- Wire callbacks du 2e PnC ---
  if (C.pnc2) {
    C.pnc2.setExitCallback((env) => exitPncToArchipel(env));
    C.pnc2.setSolvedCallback((env) => markWreckSolved("wreck_selenite", env));
  }

  // --- Dispatch unifié (Archipel <-> PnC 1 / PnC 2) ---
  function update(dt, timeSec, env) {
    latestEnv = env;
    if (mode === "pnc") {
      if (activeWreckId === "wreck_selenite" && C.pnc2) {
        C.pnc2.update(dt, timeSec, env);
      } else {
        updatePnc1(dt, timeSec, env);
      }
      return;
    }

    if (exitCooldown > 0) exitCooldown = Math.max(0, exitCooldown - dt);
    attach25D();
    const archGen = getArchipelGen();
    if (archGen && typeof archGen.update === "function") {
      archGen.update(dt, timeSec, env);
    }

    const al = env && env.alien;
    let nearby = null;
    if (al) {
      const sites = getWreckTargets(env);
      let bestD = 125;
      for (const w of sites) {
        const d = Math.hypot(al.x - w.x, al.y - w.y);
        if (d <= bestD) {
          bestD = d;
          nearby = w;
        }
      }
    }
    syncEnterButton(nearby, env);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    latestEnv = env || latestEnv;
    const archGen = getArchipelGen();
    if (archGen && typeof archGen.drawWorldBefore === "function") {
      archGen.drawWorldBefore(ctx, timeSec, env);
    }
    if (mode !== "archipel") return;
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if ((p25d && typeof p25d.isActive === "function" && p25d.isActive()) || (typeof window !== "undefined" && window.Assemblage25DActive)) {
      return;
    }
    const alienY = env && env.alien ? Number(env.alien.y) || 0 : 0;
    const sites = getWreckTargets(env);
    for (const w of sites) {
      if (w.y < alienY) drawWreckSite(ctx, w, timeSec, env);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    latestEnv = env || latestEnv;
    if (mode !== "archipel") return;
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if ((p25d && typeof p25d.isActive === "function" && p25d.isActive()) || (typeof window !== "undefined" && window.Assemblage25DActive)) {
      return;
    }
    const alienY = env && env.alien ? Number(env.alien.y) || 0 : 0;
    const sites = getWreckTargets(env);
    for (const w of sites) {
      if (w.y >= alienY) drawWreckSite(ctx, w, timeSec, env);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    latestEnv = env || latestEnv;
    if (mode === "pnc") {
      if (activeWreckId === "wreck_selenite" && C.pnc2) {
        C.pnc2.drawOverlay(ctx, viewW, viewH, timeSec, env);
      } else {
        drawOverlayPnc1(ctx, viewW, viewH, timeSec, env);
      }
      return;
    }

    const archGen = getArchipelGen();
    if (archGen && typeof archGen.drawOverlay === "function") {
      archGen.drawOverlay(ctx, viewW, viewH, timeSec, env);
    }
  }

  function onPointerDown(wx, wy, sx, sy, touchId, env) {
    latestEnv = env;
    if (mode === "pnc") {
      if (activeWreckId === "wreck_selenite" && C.pnc2) {
        return C.pnc2.onPointerDown(wx, wy, sx, sy, touchId, env);
      }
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

    // Mode archipel : clic direct sur une épave proche lance son PnC
    if (exitCooldown <= 0 && !isExternalModalOpen() && env && env.alien) {
      const sites = getWreckTargets(env);
      for (const w of sites) {
        if (Math.hypot(wx - w.x, wy - w.y) <= 78 && Math.hypot(env.alien.x - w.x, env.alien.y - w.y) <= 220) {
          enterWreckPnc(w.id, env);
          return true;
        }
      }
    }
    return false;
  }

  function onPointerMove(wx, wy, sx, sy, env, touchId) {
    latestEnv = env;
    if (mode !== "pnc") return false;
    if (activeWreckId === "wreck_selenite" && C.pnc2) {
      return C.pnc2.onPointerMove(wx, wy, sx, sy, env, touchId);
    }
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

  function onPointerUp(env, touchId) {
    latestEnv = env;
    if (mode !== "pnc") return false;
    if (activeWreckId === "wreck_selenite" && C.pnc2) {
      return C.pnc2.onPointerUp(env, touchId);
    }
    if (!pointerDownInfo) return true;
    const info = pointerDownInfo;
    pointerDownInfo = null;
    if (isExternalModalOpen() || pinchState || performance.now() < suppressNextTapUntil) {
      return true;
    }
    const tapLimit = info.isTouch ? 14 : 8;
    if (info.movedPx <= tapLimit) {
      handleTapPnc1(info.lastSx, info.lastSy, env);
    }
    return true;
  }

  function onBack(env) {
    if (mode === "pnc") {
      exitPncToArchipel(env || latestEnv);
      return true;
    }
    return false;
  }

  function resetPnc1Only() {
    const fresh = SM.createInitialState();
    Object.assign(state, fresh);
    manualCameraHold = false;
    autoSolve = null;
  }

  function reset() {
    resetPnc1Only();
    if (C.pnc2 && typeof C.pnc2.reset === "function") C.pnc2.reset();
    mode = "archipel";
    activeWreckId = null;
    exitCooldown = 0;
    wreckSitesCacheKey = "";
    wreckSitesCache = null;
    removeEnterButton();
    const archGen = getArchipelGen();
    if (archGen && typeof archGen.reset === "function") archGen.reset();
  }

  function onUnload() {
    if (C.loading && typeof C.loading.hide === "function") C.loading.hide();
    detachCanvasListeners();
    if (C.pnc2 && typeof C.pnc2.onLeave === "function") C.pnc2.onLeave();
    detach25D();
    removeEnterButton();
    if (hiddenHintEl) {
      hiddenHintEl.style.display = prevHintDisplay;
      hiddenHintEl = null;
      prevHintDisplay = "";
    }
    const archGen = getArchipelGen();
    if (archGen && typeof archGen.onUnload === "function") archGen.onUnload();
    reset();
  }

  const delegateTerrain = (fnName, fallback) => (...args) => {
    const archGen = getArchipelGen();
    if (archGen && typeof archGen[fnName] === "function") {
      return archGen[fnName](...args);
    }
    return fallback(...args);
  };

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Archipel des Épaves",
    description: "Archipel lunaire abritant deux épaves à explorer en Point & Click.",
    nativeActorIds: [],
    isSpaceshipHidden: () => mode === "pnc",
    getCompassTarget: () => null,
    sampleElev: delegateTerrain("sampleElev", () => 0.25),
    sampleBiome: delegateTerrain("sampleBiome", () => 0.5),
    sampleDetail: delegateTerrain("sampleDetail", () => 0.5),
    sampleGroundColor: delegateTerrain("sampleGroundColor", () => "#121b33"),
    sampleIslandHeight: delegateTerrain("sampleIslandHeight", () => 0.25),
    pointOnBridge: delegateTerrain("pointOnBridge", () => false),
    LAND_THRESHOLD: 0.04,
    isWalkable: delegateTerrain("isWalkable", () => true),
    isAnchorValid: delegateTerrain("isAnchorValid", () => true),
    findNearestValidAnchorPos: delegateTerrain("findNearestValidAnchorPos", (wx, wy) => ({ x: wx, y: wy })),
    resolveTerrainConstraint: delegateTerrain("resolveTerrainConstraint", () => {}),
    generateChunk: delegateTerrain("generateChunk", (cx, cy, env) => {
      const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
      const TILE_COUNT = (env && env.TILE_COUNT) || 8;
      return {
        cx,
        cy,
        ox: cx * CHUNK_SIZE,
        oy: cy * CHUNK_SIZE,
        generator: GENERATOR_ID,
        theme: "archipel",
        accent: [156, 198, 255],
        tiles: new Array(TILE_COUNT * TILE_COUNT).fill("#121b33"),
        craters: [],
        decor: [],
        colliders: [],
        pickups: [],
      };
    }),
    drawChunk: delegateTerrain("drawChunk", () => {}),
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onBack,
    reset,
    onUnload,
    showLoadingDuringTransit: true,
    showLoading: (biomeObj, statusText, opts) => (C.loading ? C.loading.show(biomeObj, statusText, opts) : Promise.resolve()),
    updateLoading: (statusText, pct) => { if (C.loading) C.loading.update(statusText, pct); },
    setLoadingProgress: (pct, statusText) => { if (C.loading) C.loading.setProgress(pct, statusText); },
    hideLoading: (opts) => { if (C.loading) C.loading.hide(opts); },
    waitLoadingFrame: () => (C.loading ? C.loading.waitFrame() : Promise.resolve()),
    getWreckTargets,
    enterWreckPnc,
    exitPncToArchipel,
    _getState: () => ({
      mode,
      activeWreckId,
      solvedWreck1: isWreck1Solved(latestEnv),
      solvedWreck2: isWreck2Solved(latestEnv),
      solved: isWreck1Solved(latestEnv) || isWreck2Solved(latestEnv),
      wrecks: getWreckTargets(latestEnv),
      pnc1: state,
      pnc2: C.pnc2 && typeof C.pnc2.getState === "function" ? C.pnc2.getState() : null,
    }),
    _triggerHotspot: (id) => (
      activeWreckId === "wreck_selenite" && C.pnc2
        ? C.pnc2._triggerHotspot(id)
        : triggerHotspotAction(id, latestEnv)
    ),
    _triggerBubble: (id) => (
      activeWreckId === "wreck_selenite" && C.pnc2
        ? C.pnc2._triggerBubble(id)
        : triggerAlienBubbleAction(id, latestEnv)
    ),
    _goScene: (sc) => (
      activeWreckId === "wreck_selenite" && C.pnc2
        ? C.pnc2._goScene(sc)
        : startSceneTransition(sc)
    ),
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_crash_pnc"] = generatorObj;
})();
