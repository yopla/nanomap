// Module H2 : Combat de Traits RTC sur le SOL 3D (1 à 4 joueurs)
// - Arène rendue en texture dynamique directement sur le mur SOL (y = 0.008)
// - Caméra plongeante centrée sur le sol, orientée pour que le camp du joueur soit toujours en bas
// - Lobby intégré (choix de camp sur les 4 côtés, mode Chrono/PV, gestion d'hôte Firebase + RTC)
// - Dessin tactile/souris par raycast sur le plan du sol + prévisualisation locale fluide
(function () {
  if (window.H2TraitBattle) return;

  const QUAD_SLOT_ID = "trait_battle_sol";
  const ARENA_Y = 0.008;
  const SNAPSHOT_INTERVAL_SEC = 1 / 20;
  const DRAW_SEND_INTERVAL_SEC = 1 / 24;
  const QUAD_UV = new Float32Array([
    0, 0,
    1, 0,
    1, 1,
    0, 0,
    1, 1,
    0, 1
  ]);

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function norm3(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function lerp3(a, b, t) {
    return [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t
    ];
  }

  function smootherstep(t) {
    const x = clamp(t, 0, 1);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }

  function createTraitBattle(deps) {
    const d = deps || {};
    const renderer = d.renderer || null;
    const camera = d.camera || null;
    const canvas = d.canvas || null;
    const walls = Array.isArray(d.walls) ? d.walls : [];
    const config = d.config || {};
    const firemoji = d.firemoji || null;
    const showToast = typeof d.showToast === "function" ? d.showToast : () => {};

    const fmCfg = (config.firemoji360 && typeof config.firemoji360 === "object") ? config.firemoji360 : {};
    const tbCfg = (fmCfg.traitBattle && typeof fmCfg.traitBattle === "object") ? fmCfg.traitBattle : {};
    const roomId = String(tbCfg.roomId || "hybride_sol");
    const defaultMode = tbCfg.defaultMode === "hp" ? "hp" : "points";
    const roundDurationSec = clamp(tbCfg.roundDurationSec ?? 60, 15, 300);
    const initialHp = Math.round(clamp(tbCfg.initialHp ?? 100, 20, 500));
    const damagePerHit = Math.round(clamp(tbCfg.damagePerHit ?? 10, 5, 100));

    const engineApi = window.H2TraitBattleEngine || null;
    const rtcApi = window.H2TraitBattleRtc || null;
    const SEATS = engineApi ? engineApi.SEATS : [];

    // Bornes exactes du mur SOL (fallback géométrie canonique H2)
    function computeSolBounds() {
      const sol = walls.find((w) => w && w.name === "SOL");
      if (sol && Array.isArray(sol.quadPoints) && sol.quadPoints.length >= 4) {
        const qp = sol.quadPoints;
        let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (let i = 0; i < 4; i++) {
          const p = qp[i];
          if (p[0] < minX) minX = p[0];
          if (p[0] > maxX) maxX = p[0];
          if (p[2] < minZ) minZ = p[2];
          if (p[2] > maxZ) maxZ = p[2];
        }
        return { minX, maxX, minZ, maxZ, cx: (minX + maxX) * 0.5, cz: (minZ + maxZ) * 0.5, width: maxX - minX, depth: maxZ - minZ };
      }
      return { minX: -1.2, maxX: 1.2, minZ: -1.312, maxZ: 1.056, cx: 0, cz: -0.128, width: 2.4, depth: 2.368 };
    }

    const solBounds = computeSolBounds();
    const solQuadPos = new Float32Array([
      solBounds.minX, ARENA_Y, solBounds.minZ,
      solBounds.maxX, ARENA_Y, solBounds.minZ,
      solBounds.maxX, ARENA_Y, solBounds.maxZ,
      solBounds.minX, ARENA_Y, solBounds.minZ,
      solBounds.maxX, ARENA_Y, solBounds.maxZ,
      solBounds.minX, ARENA_Y, solBounds.maxZ
    ]);

    const isMobile = typeof navigator !== "undefined" && /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || "");
    const texSize = isMobile ? 512 : 768;
    const arenaCanvas = (typeof document !== "undefined" && typeof document.createElement === "function")
      ? document.createElement("canvas")
      : null;
    if (arenaCanvas) {
      arenaCanvas.width = texSize;
      arenaCanvas.height = texSize;
      arenaCanvas._h2Version = 0;
    }
    const arenaCtx = arenaCanvas && typeof arenaCanvas.getContext === "function" ? arenaCanvas.getContext("2d") : null;

    let open = false;
    let engine = null;
    let rtc = null;
    let roomState = null;
    let localSeat = 0;
    let hostArenaScreen = false;
    let autoRestartLeft = 0;
    let wasLocalHost = false;
    let lastHostUid = "";
    let uiSyncAccum = 0;
    let lastHudInfoHtml = "";
    let snapshotAccum = 0;
    let lastDrawSentAt = 0;
    let audioCtx = null;

    // Prévisualisation locale du trait pendant le dessin (pour latence 0 côté client)
    let activeStroke = null; // { id, ptrId, pts, lastSentIdx, isHost }
    const particles = [];
    const ripples = [];

    // Transition caméra douce
    const camTrans = {
      active: false,
      elapsed: 0,
      duration: 0.65,
      fromEye: [0, 0.6, 0],
      fromDir: [0, 0, -1],
      fromUp: [0, 1, 0],
      fromFov: 60,
      toEye: [0, 1.32, 0],
      toDir: [0, -1, 0],
      toUp: [0, 0, -1],
      toFov: 100
    };
    let savedCamState = null;
    let currentCamUp = [0, 0, -1];
    let targetCamUp = [0, 0, -1];

    // DOM UI
    let lobbyEl = null;
    let hudEl = null;
    let hudInfoEl = null;
    let hudPlayBtn = null;
    let endEl = null;
    let countdownEl = null;
    let escHandler = null;
    let ptrBound = false;

    function playTone(freq, dur, type, vol) {
      try {
        if (fmCfg.audioEnabled === false) return;
        const AC = typeof window !== "undefined" && (window.AudioContext || window.webkitAudioContext);
        if (!AC) return;
        if (!audioCtx) audioCtx = new AC();
        if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type || "triangle";
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.65), now + dur);
        gain.gain.setValueAtTime(vol || 0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      } catch (_) {}
    }

    function spawnParticles(nx, ny, color, count) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 0.08 + Math.random() * 0.28;
        particles.push({
          x: nx,
          y: ny,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          maxLife: 0.32 + Math.random() * 0.28,
          r: 2 + Math.random() * 4,
          color
        });
      }
      if (particles.length > 140) particles.splice(0, particles.length - 140);
    }

    function spawnRipple(nx, ny, color) {
      ripples.push({ x: nx, y: ny, r: 0.01, maxR: 0.14, life: 0, maxLife: 0.45, color });
      if (ripples.length > 16) ripples.shift();
    }

    function handleEngineEvents(evs) {
      if (!Array.isArray(evs) || evs.length === 0) return;
      for (let i = 0; i < evs.length; i++) {
        const ev = evs[i];
        if (!ev) continue;
        if (ev.kind === "launch") {
          playTone(310 + ev.seat * 48, 0.09, "sine", 0.045);
        } else if (ev.kind === "clash") {
          spawnParticles(ev.x, ev.y, "#ffffff", 8);
          playTone(620, 0.08, "triangle", 0.05);
        } else if (ev.kind === "hit") {
          const col = (SEATS[ev.attackerSeat] && SEATS[ev.attackerSeat].color) || "#facc15";
          spawnParticles(ev.x, ev.y, col, 14);
          spawnRipple(ev.x, ev.y, col);
          playTone(480, 0.18, "sawtooth", 0.05);
        } else if (ev.kind === "self") {
          spawnParticles(ev.x, ev.y, "#ef4444", 12);
          spawnRipple(ev.x, ev.y, "#ef4444");
          playTone(170, 0.22, "sawtooth", 0.06);
        } else if (ev.kind === "elim") {
          spawnParticles(ev.x, ev.y, "#f43f5e", 24);
          playTone(120, 0.45, "sawtooth", 0.08);
        } else if (ev.kind === "go") {
          playTone(660, 0.18, "triangle", 0.07);
        } else if (ev.kind === "round_end") {
          playTone(523, 0.35, "triangle", 0.07);
          if (hostArenaScreen && (!rtc || rtc.isHost() || rtc.isOffline())) {
            autoRestartLeft = 5.0;
          }
          if (rtc && rtc.isHost()) {
            rtc.updateRoomConfig({ phase: "ended" });
          }
          syncUiState();
        }
      }
      // Si hôte, diffuse les événements instantanés aux clients
      if (rtc && rtc.isHost() && !rtc.isOffline()) {
        rtc.broadcastToPeers({ type: "events", events: evs });
      }
    }

    function getTargetCameraPose(seatIdx) {
      const seat = SEATS[seatIdx] || SEATS[0];
      const up = seat ? seat.up.slice() : [0, 0, -1];
      const eyeY = 1.32;
      const halfW = solBounds.width * 0.56;
      const halfD = solBounds.depth * 0.56;
      let aspect = 1.0;
      if (canvas && typeof canvas.getBoundingClientRect === "function") {
        const r = canvas.getBoundingClientRect();
        if (r && r.width > 0 && r.height > 0) aspect = r.width / r.height;
      }
      const needHalfH = Math.max(halfD, halfW / Math.max(0.45, aspect));
      const fovRad = 2 * Math.atan(needHalfH / eyeY);
      const fovDeg = clamp((fovRad * 180) / Math.PI, 82, 128);
      return {
        eye: [solBounds.cx, eyeY, solBounds.cz],
        dir: [0, -1, 0],
        up,
        fov: fovDeg
      };
    }

    function applyCameraOverride() {
      if (!camera || !open) return;
      const tPos = getTargetCameraPose(localSeat);
      if (camTrans.active) {
        const u = smootherstep(camTrans.elapsed / camTrans.duration);
        const eye = lerp3(camTrans.fromEye, tPos.eye, u);
        const dir = norm3(lerp3(camTrans.fromDir, tPos.dir, u));
        const up = norm3(lerp3(camTrans.fromUp, tPos.up, u));
        const fov = camTrans.fromFov + (tPos.fov - camTrans.fromFov) * u;
        camera._poseOverride = { position: eye, direction: dir, up };
        camera.fov = fov;
        camera.targetFov = fov;
        currentCamUp = up;
      } else {
        currentCamUp = norm3(lerp3(currentCamUp, tPos.up, 0.14));
        camera._poseOverride = { position: tPos.eye, direction: tPos.dir, up: currentCamUp };
        camera.fov = tPos.fov;
        camera.targetFov = tPos.fov;
      }
      targetCamUp = tPos.up.slice();
    }

    function raycastSolNormalized(clientX, clientY) {
      if (!canvas || !camera) return null;
      const G = window.H2CreatureGeom;
      if (!G || typeof G.rayFromClient !== "function") return null;
      const ray = G.rayFromClient(clientX, clientY, canvas, camera);
      if (!ray || !ray.origin || !ray.dir) return null;
      const dy = ray.dir[1];
      if (Math.abs(dy) < 1e-5) return null;
      const t = (ARENA_Y - ray.origin[1]) / dy;
      if (t <= 0) return null;
      const wx = ray.origin[0] + ray.dir[0] * t;
      const wz = ray.origin[2] + ray.dir[2] * t;
      const u = (wx - solBounds.minX) / Math.max(1e-4, solBounds.width);
      const v = (wz - solBounds.minZ) / Math.max(1e-4, solBounds.depth);
      if (u < -0.12 || u > 1.12 || v < -0.12 || v > 1.12) return null;
      return { x: clamp(u, 0, 1), y: clamp(v, 0, 1) };
    }

    function sendPeerMessageToHostOrEngine(msg) {
      if (!rtc || rtc.isHost() || rtc.isOffline()) {
        applyPlayerInput(localSeat, msg);
        return;
      }
      rtc.sendToHost(msg);
    }

    function applyPlayerInput(seatId, msg) {
      if (!engine || !msg) return;
      if (msg.type === "draw_start") {
        engine.beginStroke(seatId, msg.x, msg.y, msg.strokeId);
      } else if (msg.type === "draw_pts") {
        if (Array.isArray(msg.pts)) {
          for (let i = 0; i < msg.pts.length; i += 2) {
            engine.appendStrokePoint(msg.strokeId, msg.pts[i], msg.pts[i + 1]);
          }
        }
      } else if (msg.type === "draw_end") {
        engine.finishStroke(msg.strokeId);
      }
    }

    function handlePeerMessage(fromUid, msg) {
      if (!msg || !engine) return;
      if (rtc && rtc.isHost()) {
        // Retrouve le siège du joueur émetteur
        const st = roomState;
        const seatIdx = st && Array.isArray(st.seats)
          ? st.seats.findIndex((s) => s && s.uid === fromUid)
          : -1;
        if (seatIdx >= 0) {
          applyPlayerInput(seatIdx, msg);
        }
      } else {
        if (msg.type === "snap" && msg.snap) {
          engine.importSnapshot(msg.snap);
          syncUiState();
        } else if (msg.type === "events" && Array.isArray(msg.events)) {
          handleEngineEvents(msg.events);
        }
      }
    }

    function enterHostArenaScreen() {
      if (!engine) return;
      if (rtc && !rtc.isHost() && !rtc.isOffline()) {
        showToast("Seul l'hôte peut activer l'Écran Arène");
        return;
      }
      hostArenaScreen = true;
      autoRestartLeft = 0;
      localSeat = -1;
      if (rtc && typeof rtc.releaseLocalSeat === "function") {
        rtc.releaseLocalSeat();
      }
      engine.setConfig({ fillBots: true });
      syncEngineSeatsFromRoom();
      engine.fillEmptySeatsWithBots();
      engine.startRound({ skipCountdown: true, fillBots: true });
      if (rtc && rtc.isHost() && !rtc.isOffline()) {
        rtc.updateRoomConfig({ phase: "playing", mode: engine.getState().mode, round: engine.getState().round });
        rtc.broadcastToPeers({ type: "snap", snap: engine.exportSnapshot() });
      }
      syncUiState();
    }

    function exitHostArenaScreenToPlay() {
      if (!engine) return;
      hostArenaScreen = false;
      autoRestartLeft = 0;
      engine.setConfig({ fillBots: false });
      if (rtc && !rtc.isOffline()) {
        rtc.claimSeat(0).then((ok) => {
          if (!ok) {
            // Tente le premier côté libre
            const st = roomState && Array.isArray(roomState.seats) ? roomState.seats : [];
            const free = st.findIndex((s) => !s || !s.uid);
            if (free >= 0) return rtc.claimSeat(free);
          }
          return ok;
        }).finally(() => {
          syncEngineSeatsFromRoom();
          syncUiState();
        });
      } else {
        localSeat = 0;
        const prof = (firemoji && typeof firemoji.getLocalPlayerProfile === "function")
          ? firemoji.getLocalPlayerProfile()
          : { name: "Joueur", emoji: "🦖" };
        engine.setSeatOccupant(0, { isBot: false, uid: "local", name: prof.name, emoji: prof.emoji });
        syncEngineSeatsFromRoom();
        syncUiState();
      }
    }

    function syncEngineSeatsFromRoom() {
      if (!engine || !roomState || !Array.isArray(roomState.seats)) return;
      const st = engine.getState();
      const inPlay = st.phase === "playing" || st.phase === "countdown";
      let changed = false;
      let humanCount = 0;
      const keepBots = hostArenaScreen || Boolean(st.fillBots);
      for (let i = 0; i < 4; i++) {
        const rs = roomState.seats[i];
        const prev = st.seats[i];
        if (rs && rs.uid) {
          humanCount++;
          const isNew = !prev || !prev.active || prev.uid !== rs.uid || prev.isBot;
          if (isNew) {
            changed = true;
            if (inPlay && rtc && rs.uid !== rtc.getLocalUid()) {
              showToast("⚔️ " + (rs.name || "Joueur") + " rejoint côté " + ((SEATS[i] && SEATS[i].label) || "") + " !");
            }
          }
          engine.setSeatOccupant(i, {
            isBot: false,
            uid: rs.uid,
            name: rs.name,
            emoji: rs.emoji
          });
        } else if (keepBots) {
          if (prev && prev.active && !prev.isBot) changed = true;
          if (!prev || !prev.active || !prev.isBot) {
            engine.setSeatOccupant(i, null);
          }
        } else if (!inPlay || !prev.isBot) {
          if (prev && prev.active) changed = true;
          engine.setSeatOccupant(i, null);
        }
      }
      if (keepBots) {
        engine.fillEmptySeatsWithBots();
        changed = true;
      } else if (humanCount >= 2 && engine.getState().soloBotSeat >= 0) {
        engine.clearBots();
        changed = true;
      } else if (!inPlay) {
        engine.ensureSoloBotIfNeeded();
      }
      if (changed && rtc && rtc.isHost() && !rtc.isOffline()) {
        rtc.broadcastToPeers({ type: "snap", snap: engine.exportSnapshot() });
      }
    }

    function handleRoomStateChange(next) {
      const prevHostUid = lastHostUid;
      const prevWasHost = wasLocalHost;
      roomState = next;
      if (next) {
        localSeat = (typeof next.localSeat === "number" && next.localSeat >= 0) ? next.localSeat : -1;
        if (next.offlineFallback && localSeat < 0) localSeat = 0;
        const curHostUid = (next.host && next.host.uid) ? String(next.host.uid) : "";
        if (curHostUid) lastHostUid = curHostUid;
        wasLocalHost = Boolean(next.isLocalHost);
        if (next.isLocalHost && !prevWasHost && prevHostUid && prevHostUid !== next.localUid && !next.offlineFallback) {
          showToast("👑 Tu reprends l'hôte de la partie !");
        }
      }
      if (rtc && rtc.isHost() && engine) {
        syncEngineSeatsFromRoom();
      }
      syncUiState();
    }

    function handlePointerDown(e) {
      if (!open || !engine || localSeat < 0) return;
      const st = engine.getState();
      if (st.phase !== "playing") return;
      if (e.target && e.target !== canvas) return;
      const seatInfo = st.seats[localSeat];
      if (!seatInfo || !seatInfo.active || (st.mode === "hp" && !seatInfo.alive)) return;
      const pt = raycastSolNormalized(e.clientX, e.clientY);
      if (!pt) return;
      e.preventDefault();
      e.stopPropagation();

      const clamped = engineApi.clampStartToSeatZone(localSeat, pt.x, pt.y);
      const strokeId = "s" + localSeat + "_" + Date.now().toString(36) + "_" + Math.floor(Math.random() * 999);
      const isHost = !rtc || rtc.isHost() || rtc.isOffline();
      activeStroke = {
        id: strokeId,
        ptrId: e.pointerId,
        pts: [{ x: clamped.x, y: clamped.y }],
        pendingFlat: [],
        lastSentMs: performance.now(),
        isHost
      };
      sendPeerMessageToHostOrEngine({ type: "draw_start", strokeId, x: clamped.x, y: clamped.y });
      if (canvas && typeof canvas.setPointerCapture === "function") {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
    }

    function handlePointerMove(e) {
      if (!activeStroke || e.pointerId !== activeStroke.ptrId) return;
      const pt = raycastSolNormalized(e.clientX, e.clientY);
      if (!pt) return;
      e.preventDefault();
      const last = activeStroke.pts[activeStroke.pts.length - 1];
      if (Math.hypot(pt.x - last.x, pt.y - last.y) < 0.008) return;
      if (activeStroke.pts.length >= 40) return;
      activeStroke.pts.push({ x: pt.x, y: pt.y });
      activeStroke.pendingFlat.push(Math.round(pt.x * 1000) / 1000, Math.round(pt.y * 1000) / 1000);
      const now = performance.now();
      if (activeStroke.isHost || now - activeStroke.lastSentMs >= DRAW_SEND_INTERVAL_SEC * 1000) {
        sendPeerMessageToHostOrEngine({
          type: "draw_pts",
          strokeId: activeStroke.id,
          pts: activeStroke.pendingFlat
        });
        activeStroke.pendingFlat = [];
        activeStroke.lastSentMs = now;
      }
    }

    function handlePointerUp(e) {
      if (!activeStroke || (e && e.pointerId !== undefined && e.pointerId !== activeStroke.ptrId)) return;
      if (activeStroke.pendingFlat.length > 0) {
        sendPeerMessageToHostOrEngine({
          type: "draw_pts",
          strokeId: activeStroke.id,
          pts: activeStroke.pendingFlat
        });
      }
      sendPeerMessageToHostOrEngine({ type: "draw_end", strokeId: activeStroke.id });
      if (canvas && typeof canvas.releasePointerCapture === "function" && e && e.pointerId !== undefined) {
        try { canvas.releasePointerCapture(e.pointerId); } catch (_) {}
      }
      activeStroke = null;
    }

    function bindCanvasPointers() {
      if (ptrBound || !canvas) return;
      canvas.addEventListener("pointerdown", handlePointerDown, { passive: false });
      window.addEventListener("pointermove", handlePointerMove, { passive: false });
      window.addEventListener("pointerup", handlePointerUp, { passive: false });
      window.addEventListener("pointercancel", handlePointerUp, { passive: false });
      ptrBound = true;
    }

    function unbindCanvasPointers() {
      if (!ptrBound || !canvas) return;
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      ptrBound = false;
    }

    function drawSeatEdgeBanner(ctx, S, seat, info, mode, initialHpVal, isLocal) {
      const col = seat.color;
      const thick = seat.id === localSeat ? 14 : 10;
      ctx.save();
      // Flash radial d'impact façon cs7L.as
      if (info && info.damageFlash > 0.02) {
        const a = clamp(info.damageFlash * 0.72, 0, 0.75);
        let grad = null;
        if (seat.id === 0) grad = ctx.createLinearGradient(0, S, 0, S - S * 0.28);
        else if (seat.id === 1) grad = ctx.createLinearGradient(0, 0, 0, S * 0.28);
        else if (seat.id === 2) grad = ctx.createLinearGradient(0, 0, S * 0.28, 0);
        else grad = ctx.createLinearGradient(S, 0, S - S * 0.28, 0);
        grad.addColorStop(0, "rgba(255,60,80," + a.toFixed(2) + ")");
        grad.addColorStop(1, "rgba(255,60,80,0)");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, S, S);
      }

      if (!info || !info.active) {
        ctx.strokeStyle = "rgba(255,255,255,0.16)";
        ctx.lineWidth = 4;
        ctx.setLineDash([12, 10]);
      } else {
        ctx.strokeStyle = (mode === "hp" && !info.alive) ? "rgba(148,163,184,0.35)" : col;
        ctx.lineWidth = thick;
        ctx.setLineDash([]);
      }
      ctx.beginPath();
      if (seat.id === 0) { ctx.moveTo(0, S - thick * 0.5); ctx.lineTo(S, S - thick * 0.5); }
      else if (seat.id === 1) { ctx.moveTo(0, thick * 0.5); ctx.lineTo(S, thick * 0.5); }
      else if (seat.id === 2) { ctx.moveTo(thick * 0.5, 0); ctx.lineTo(thick * 0.5, S); }
      else { ctx.moveTo(S - thick * 0.5, 0); ctx.lineTo(S - thick * 0.5, S); }
      ctx.stroke();
      ctx.setLineDash([]);

      // Barre de PV intégrée le long du bord
      if (info && info.active && mode === "hp" && info.alive) {
        const frac = clamp(info.hp / Math.max(1, initialHpVal), 0, 1);
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 6;
        ctx.beginPath();
        const pad = 40;
        const barLen = (S - pad * 2) * frac;
        const off = (S - barLen) * 0.5;
        if (seat.id === 0) { ctx.moveTo(off, S - 16); ctx.lineTo(off + barLen, S - 16); }
        else if (seat.id === 1) { ctx.moveTo(off, 16); ctx.lineTo(off + barLen, 16); }
        else if (seat.id === 2) { ctx.moveTo(16, off); ctx.lineTo(16, off + barLen); }
        else { ctx.moveTo(S - 16, off); ctx.lineTo(S - 16, off + barLen); }
        ctx.stroke();
      }

      // Étiquette du côté orientée pour être lisible depuis ce côté
      if (info && info.active) {
        ctx.translate(
          seat.id === 2 ? 40 : (seat.id === 3 ? S - 40 : S * 0.5),
          seat.id === 1 ? 40 : (seat.id === 0 ? S - 40 : S * 0.5)
        );
        if (seat.id === 1) ctx.rotate(Math.PI);
        else if (seat.id === 2) ctx.rotate(-Math.PI * 0.5);
        else if (seat.id === 3) ctx.rotate(Math.PI * 0.5);
        ctx.font = "800 22px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const tag = (isLocal ? "TOI · " : "") + (info.emoji ? info.emoji + " " : "") + info.name + (mode === "hp" ? (" · " + info.hp + " PV") : (" · " + info.score));
        ctx.fillStyle = "rgba(9,12,28,0.72)";
        const tw = ctx.measureText(tag).width + 20;
        ctx.fillRect(-tw * 0.5, -15, tw, 30);
        ctx.fillStyle = (mode === "hp" && !info.alive) ? "#94a3b8" : col;
        ctx.fillText(tag, 0, 1);
      }
      ctx.restore();
    }

    function renderArenaCanvas(dt) {
      if (!arenaCanvas || !arenaCtx || !renderer || typeof renderer.setDynamicTexturedQuad !== "function") return;
      if (!open || !engine) {
        renderer.setDynamicTexturedQuad(QUAD_SLOT_ID, null, null, 0, null, 0, "scene");
        return;
      }

      const ctx = arenaCtx;
      const S = texSize;
      const st = engine.getState();

      // Fond arène lisible sur le sol
      ctx.clearRect(0, 0, S, S);
      ctx.fillStyle = "rgba(10, 14, 30, 0.88)";
      ctx.fillRect(0, 0, S, S);

      // Grille subtile
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1.5;
      const stepG = S / 8;
      ctx.beginPath();
      for (let i = 1; i < 8; i++) {
        ctx.moveTo(i * stepG, 0); ctx.lineTo(i * stepG, S);
        ctx.moveTo(0, i * stepG); ctx.lineTo(S, i * stepG);
      }
      ctx.stroke();

      // Zone de lancement du joueur local légèrement teintée
      const lSeat = SEATS[localSeat] || SEATS[0];
      const bandPx = S * (engineApi ? engineApi.LAUNCH_BAND : 0.48);
      if (st.phase === "playing" && localSeat >= 0 && lSeat) {
        ctx.save();
        ctx.fillStyle = lSeat.color;
        ctx.globalAlpha = 0.08;
        if (localSeat === 0) ctx.fillRect(0, S - bandPx, S, bandPx);
        else if (localSeat === 1) ctx.fillRect(0, 0, S, bandPx);
        else if (localSeat === 2) ctx.fillRect(0, 0, bandPx, S);
        else ctx.fillRect(S - bandPx, 0, bandPx, S);
        ctx.restore();
      }

      // Lignes médianes en pointillés
      ctx.strokeStyle = "rgba(248, 250, 252, 0.16)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 10]);
      ctx.beginPath();
      ctx.moveTo(0, S * 0.5); ctx.lineTo(S, S * 0.5);
      ctx.moveTo(S * 0.5, 0); ctx.lineTo(S * 0.5, S);
      ctx.stroke();
      ctx.setLineDash([]);

      // 4 bords / camps
      for (let i = 0; i < 4; i++) {
        drawSeatEdgeBanner(ctx, S, SEATS[i], st.seats[i], st.mode, st.initialHp, i === localSeat);
      }

      // Rendu des traits calligraphiques (hJFx.as) + tête d'attaque (cs7L.as)
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let si = 0; si < st.strokes.length; si++) {
        const str = st.strokes[si];
        const pts = str.pts;
        if (!pts || pts.length < 2) continue;
        const meta = SEATS[str.ownerSeat] || SEATS[0];
        const col = str.isHit ? "#fef08a" : (str.isBotGhost ? "#e879f9" : meta.color);

        // Halo
        ctx.save();
        ctx.globalAlpha = str.isHit ? 0.25 : 0.26;
        ctx.strokeStyle = col;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          const w = (4 + (p0.p || 0.5) * 14) * (S / 768);
          ctx.lineWidth = w * 1.9;
          ctx.beginPath();
          ctx.moveTo(p0.x * S, p0.y * S);
          ctx.lineTo(p1.x * S, p1.y * S);
          ctx.stroke();
        }
        ctx.restore();

        // Trait principal
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = str.isHit ? 0.72 : 0.96;
        for (let i = 0; i < pts.length - 1; i++) {
          const p0 = pts[i];
          const p1 = pts[i + 1];
          ctx.lineWidth = Math.max(2, (2.2 + (p0.p || 0.5) * 9.5) * (S / 768));
          ctx.beginPath();
          ctx.moveTo(p0.x * S, p0.y * S);
          ctx.lineTo(p1.x * S, p1.y * S);
          ctx.stroke();
        }
        // Tête d'attaque brillante (cs7L.as)
        if (str.isAttack && !str.isHit) {
          const head = pts[pts.length - 1];
          const r = Math.min(11, Math.max(5, pts.length * 0.45)) * (S / 768);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = col;
          ctx.lineWidth = 3 * (S / 768);
          ctx.beginPath();
          ctx.arc(head.x * S, head.y * S, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }

      // Prévisualisation locale immédiate côté client
      if (activeStroke && !activeStroke.isHost && activeStroke.pts.length >= 2) {
        const col = (SEATS[localSeat] && SEATS[localSeat].color) || "#38bdf8";
        ctx.save();
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = 6 * (S / 768);
        ctx.beginPath();
        ctx.moveTo(activeStroke.pts[0].x * S, activeStroke.pts[0].y * S);
        for (let i = 1; i < activeStroke.pts.length; i++) {
          ctx.lineTo(activeStroke.pts[i].x * S, activeStroke.pts[i].y * S);
        }
        ctx.stroke();
        ctx.restore();
      }

      // Ondes d'impact
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.life += dt;
        if (rp.life >= rp.maxLife) {
          ripples.splice(i, 1);
          continue;
        }
        const k = rp.life / rp.maxLife;
        ctx.save();
        ctx.strokeStyle = rp.color;
        ctx.globalAlpha = (1 - k) * 0.85;
        ctx.lineWidth = 4 * (1 - k) + 1;
        ctx.beginPath();
        ctx.arc(rp.x * S, rp.y * S, (0.015 + k * rp.maxR) * S, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Étincelles de collision
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        pt.life += dt;
        if (pt.life >= pt.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.94;
        pt.vy *= 0.94;
        const a = 1 - pt.life / pt.maxLife;
        ctx.save();
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(pt.x * S, pt.y * S, pt.r * a * (S / 768), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      arenaCanvas._h2Version = (arenaCanvas._h2Version || 0) + 1;
      renderer.setDynamicTexturedQuad(QUAD_SLOT_ID, solQuadPos, QUAD_UV, 6, arenaCanvas, 0.96, "scene");
    }

    function injectStyles() {
      if (typeof document === "undefined" || !document.head) return;
      if (document.getElementById("h2-trait-battle-styles")) return;
      const st = document.createElement("style");
      st.id = "h2-trait-battle-styles";
      st.textContent = [
        ".h2-tb-overlay{position:fixed;inset:0;z-index:2910;display:none;align-items:center;justify-content:center;padding:16px;pointer-events:auto;background:rgba(6,10,24,0.45);}",
        ".h2-tb-overlay.open{display:flex;}",
        ".h2-tb-card{position:relative;isolation:isolate;width:min(420px,94vw);padding:20px 18px 16px;color:var(--h2p-ink,#f6eed9);font-family:system-ui,-apple-system,sans-serif;text-align:center;display:flex;flex-direction:column;gap:10px;filter:var(--h2p-shadow,drop-shadow(0 6px 0 rgba(7,9,22,0.78)) drop-shadow(0 16px 28px rgba(4,6,16,0.52)));}",
        ".h2-tb-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
        ".h2-tb-title{font-size:19px;font-weight:800;color:var(--h2p-accent,#f6de78);margin:0;}",
        ".h2-tb-meta{font-size:12.5px;font-weight:700;color:var(--h2p-muted,#c9bfdf);display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;}",
        ".h2-tb-status{font-size:11.5px;color:#fde68a;background:rgba(15,23,42,0.45);padding:5px 10px;border-radius:8px;margin:0;}",
        ".h2-tb-arena-map{display:grid;grid-template-columns:1fr 1.25fr 1fr;grid-template-rows:auto auto auto;gap:6px;align-items:center;margin:4px 0;}",
        ".h2-tb-seat{appearance:none;border:2px solid rgba(255,255,255,0.22);background:rgba(15,23,42,0.55);color:#f8fafc;border-radius:10px;padding:8px 6px;font:700 12px system-ui,-apple-system,sans-serif;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;transition:transform 0.12s ease,border-color 0.12s ease;}",
        ".h2-tb-seat:hover{transform:translateY(-1px);}",
        ".h2-tb-seat.is-mine{background:rgba(30,41,59,0.92);box-shadow:0 0 0 2px #f6de78;}",
        ".h2-tb-seat.is-taken{opacity:0.78;}",
        ".h2-tb-seat-north{grid-column:2;grid-row:1;border-color:#fb7185;}",
        ".h2-tb-seat-west{grid-column:1;grid-row:2;border-color:#4ade80;}",
        ".h2-tb-seat-center{grid-column:2;grid-row:2;font-size:11px;color:#cbd5e1;padding:12px 4px;border:1px dashed rgba(255,255,255,0.25);border-radius:8px;}",
        ".h2-tb-seat-east{grid-column:3;grid-row:2;border-color:#facc15;}",
        ".h2-tb-seat-south{grid-column:2;grid-row:3;border-color:#38bdf8;}",
        ".h2-tb-seat small{font-size:10.5px;opacity:0.85;max-width:110px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}",
        ".h2-tb-modes{display:flex;gap:8px;justify-content:center;}",
        ".h2-tb-btn{position:relative;isolation:isolate;appearance:none;background:transparent;border:none;padding:10px 14px;font:800 13px system-ui,-apple-system,sans-serif;color:var(--h2p-ink,#f6eed9);cursor:pointer;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.72)));transition:transform 0.12s ease;}",
        ".h2-tb-btn::before{content:'';position:absolute;inset:0;z-index:-1;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
        ".h2-tb-btn:hover{transform:translateY(-1px);}",
        ".h2-tb-btn.is-active{color:var(--h2p-accent-ink,#1e1938);}",
        ".h2-tb-btn.is-active::before{background-color:var(--h2p-accent,#f6de78);}",
        ".h2-tb-btn-primary{color:#1e1938;}",
        ".h2-tb-btn-primary::before{background-color:#f6de78;}",
        ".h2-tb-actions{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-top:2px;}",
        "#h2-tb-hud{position:fixed;top:10px;left:50%;transform:translateX(-50%);z-index:2905;display:none;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;max-width:96vw;padding:7px 12px;border-radius:14px;background:rgba(12,16,36,0.82);border:1.5px solid rgba(246,222,120,0.45);color:#f8fafc;font:700 12px system-ui,-apple-system,sans-serif;pointer-events:auto;}",
        "#h2-tb-hud.open{display:flex;}",
        ".h2-tb-pill{display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;background:rgba(30,41,59,0.85);font-weight:800;}",
        ".h2-tb-hud-exit{appearance:none;border:none;background:rgba(244,63,94,0.85);color:#fff;font:800 12px system-ui,-apple-system,sans-serif;border-radius:999px;padding:4px 10px;cursor:pointer;}",
        "#h2-tb-countdown{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:2920;display:none;font:900 72px system-ui,-apple-system,sans-serif;color:#fef08a;text-shadow:0 6px 24px rgba(0,0,0,0.85);pointer-events:none;}",
        "#h2-tb-countdown.open{display:block;}"
      ].join("\n");
      document.head.appendChild(st);
    }

    function ensureUiElements() {
      if (typeof document === "undefined" || !document.body) return;
      injectStyles();
      if (!lobbyEl) {
        lobbyEl = document.createElement("div");
        lobbyEl.id = "h2-tb-lobby";
        lobbyEl.className = "h2-tb-overlay";
        lobbyEl.innerHTML = [
          '<div class="h2-tb-card">',
          '  <h2 class="h2-tb-title">⚔️ Combat de traits · Sol RTC</h2>',
          '  <div class="h2-tb-meta" id="h2-tb-meta"></div>',
          '  <p class="h2-tb-status" id="h2-tb-status" style="display:none;"></p>',
          '  <div class="h2-tb-arena-map">',
          '    <button type="button" class="h2-tb-seat h2-tb-seat-north" data-seat="1"><span>Nord</span><small></small></button>',
          '    <button type="button" class="h2-tb-seat h2-tb-seat-west" data-seat="2"><span>Ouest</span><small></small></button>',
          '    <div class="h2-tb-seat-center">Choisis ton côté<br/>du sol</div>',
          '    <button type="button" class="h2-tb-seat h2-tb-seat-east" data-seat="3"><span>Est</span><small></small></button>',
          '    <button type="button" class="h2-tb-seat h2-tb-seat-south" data-seat="0"><span>Sud</span><small></small></button>',
          '  </div>',
          '  <div class="h2-tb-modes">',
          '    <button type="button" class="h2-tb-btn" data-mode="points">⏱️ Chrono ' + roundDurationSec + 's</button>',
          '    <button type="button" class="h2-tb-btn" data-mode="hp">❤️ Survie ' + initialHp + ' PV</button>',
          '  </div>',
          '  <div class="h2-tb-actions">',
          '    <button type="button" class="h2-tb-btn h2-tb-btn-primary" id="h2-tb-start-btn">Lancer la partie</button>',
          '    <button type="button" class="h2-tb-btn" id="h2-tb-arena-screen-btn">📺 Écran Arène</button>',
          '    <button type="button" class="h2-tb-btn" id="h2-tb-close-btn">Quitter</button>',
          '  </div>',
          '</div>'
        ].join("");
        document.body.appendChild(lobbyEl);
        lobbyEl.addEventListener("pointerdown", (e) => e.stopPropagation());

        lobbyEl.querySelectorAll("[data-seat]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const idx = Number(btn.getAttribute("data-seat"));
            if (rtc) {
              rtc.claimSeat(idx).then((ok) => {
                if (!ok) showToast("Ce côté est déjà occupé");
              });
            } else {
              localSeat = idx;
              syncUiState();
            }
          });
        });
        lobbyEl.querySelectorAll("[data-mode]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const mode = btn.getAttribute("data-mode");
            if (rtc && !rtc.isHost() && !rtc.isOffline()) {
              showToast("Seul l'hôte peut changer le mode");
              return;
            }
            if (engine) engine.setConfig({ mode });
            if (rtc) rtc.updateRoomConfig({ mode });
            syncUiState();
          });
        });
        const startBtn = lobbyEl.querySelector("#h2-tb-start-btn");
        if (startBtn) {
          startBtn.addEventListener("click", () => {
            if (!engine) return;
            if (rtc && !rtc.isHost() && !rtc.isOffline()) {
              showToast("En attente du lancement par l'hôte…");
              return;
            }
            syncEngineSeatsFromRoom();
            engine.startRound();
            if (rtc) rtc.updateRoomConfig({ phase: "countdown", mode: engine.getState().mode, round: engine.getState().round });
            syncUiState();
          });
        }
        const arenaScreenBtn = lobbyEl.querySelector("#h2-tb-arena-screen-btn");
        if (arenaScreenBtn) {
          arenaScreenBtn.addEventListener("click", () => enterHostArenaScreen());
        }
        const closeBtn = lobbyEl.querySelector("#h2-tb-close-btn");
        if (closeBtn) closeBtn.addEventListener("click", () => close());
      }

      if (!hudEl) {
        hudEl = document.createElement("div");
        hudEl.id = "h2-tb-hud";
        hudEl.innerHTML = [
          '<div id="h2-tb-hud-info" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;"></div>',
          '<button type="button" class="h2-tb-btn" id="h2-tb-hud-play-btn" style="padding:4px 10px;font-size:12px;display:none;">🎮 Jouer</button>',
          '<button type="button" class="h2-tb-hud-exit" id="h2-tb-hud-exit-btn">Quitter</button>'
        ].join("");
        document.body.appendChild(hudEl);
        hudEl.addEventListener("pointerdown", (e) => e.stopPropagation());
        hudInfoEl = hudEl.querySelector("#h2-tb-hud-info");
        hudPlayBtn = hudEl.querySelector("#h2-tb-hud-play-btn");
        if (hudPlayBtn) hudPlayBtn.addEventListener("click", () => exitHostArenaScreenToPlay());
        const hudExitBtn = hudEl.querySelector("#h2-tb-hud-exit-btn");
        if (hudExitBtn) hudExitBtn.addEventListener("click", () => close());
      }

      if (!endEl) {
        endEl = document.createElement("div");
        endEl.id = "h2-tb-end";
        endEl.className = "h2-tb-overlay";
        endEl.innerHTML = [
          '<div class="h2-tb-card">',
          '  <h2 class="h2-tb-title" id="h2-tb-end-title">Fin de manche</h2>',
          '  <div id="h2-tb-end-scores" style="display:flex;flex-direction:column;gap:5px;font-size:13.5px;font-weight:700;"></div>',
          '  <p class="h2-tb-status" id="h2-tb-end-auto" style="display:none;"></p>',
          '  <div class="h2-tb-actions">',
          '    <button type="button" class="h2-tb-btn h2-tb-btn-primary" id="h2-tb-replay-btn">Rejouer</button>',
          '    <button type="button" class="h2-tb-btn" id="h2-tb-lobby-btn">Lobby</button>',
          '    <button type="button" class="h2-tb-btn" id="h2-tb-end-exit-btn">Quitter</button>',
          '  </div>',
          '</div>'
        ].join("");
        document.body.appendChild(endEl);
        endEl.addEventListener("pointerdown", (e) => e.stopPropagation());
        endEl.querySelector("#h2-tb-replay-btn").addEventListener("click", () => {
          if (!engine || (rtc && !rtc.isHost() && !rtc.isOffline())) {
            showToast("En attente de l'hôte…");
            return;
          }
          syncEngineSeatsFromRoom();
          engine.startRound();
          if (rtc) rtc.updateRoomConfig({ phase: "countdown", round: engine.getState().round });
          syncUiState();
        });
        endEl.querySelector("#h2-tb-lobby-btn").addEventListener("click", () => {
          if (engine) engine.returnToLobby();
          if (rtc && rtc.isHost()) rtc.updateRoomConfig({ phase: "lobby" });
          syncUiState();
        });
        endEl.querySelector("#h2-tb-end-exit-btn").addEventListener("click", () => close());
      }

      if (!countdownEl) {
        countdownEl = document.createElement("div");
        countdownEl.id = "h2-tb-countdown";
        document.body.appendChild(countdownEl);
      }
    }

    function syncUiState() {
      if (!open || !engine) {
        if (lobbyEl) lobbyEl.classList.remove("open");
        if (hudEl) hudEl.classList.remove("open");
        if (endEl) endEl.classList.remove("open");
        if (countdownEl) countdownEl.classList.remove("open");
        return;
      }

      const st = engine.getState();
      const rs = roomState;
      const isHost = !rtc || rtc.isHost() || rtc.isOffline();
      const isOffline = !rtc || rtc.isOffline();
      const peerCount = rs && rs.peerStates ? Object.values(rs.peerStates).filter((v) => v === "open").length : 0;
      const remoteInPlay = Boolean(rs && rs.config && (rs.config.phase === "playing" || rs.config.phase === "countdown"));
      const joiningInProgress = !isHost && st.phase === "lobby" && remoteInPlay;

      if (lobbyEl) {
        lobbyEl.classList.toggle("open", st.phase === "lobby" && !joiningInProgress);
        const metaEl = lobbyEl.querySelector("#h2-tb-meta");
        if (metaEl) {
          const hostBadge = isHost ? "👑 Tu es l'hôte" : ("👑 Hôte : " + ((rs && rs.host && rs.host.name) || "…"));
          const rtcBadge = (rtc && rtc.isOffline()) ? "🟡 Local/Solo" : ("🟢 RTC " + peerCount + " lien(s)");
          metaEl.textContent = hostBadge + "  ·  " + rtcBadge;
        }
        const statusEl = lobbyEl.querySelector("#h2-tb-status");
        if (statusEl) {
          const msg = rs && rs.statusMessage ? rs.statusMessage : "";
          statusEl.textContent = msg;
          statusEl.style.display = msg ? "block" : "none";
        }
        lobbyEl.querySelectorAll("[data-seat]").forEach((btn) => {
          const idx = Number(btn.getAttribute("data-seat"));
          const sInfo = st.seats[idx];
          const sm = btn.querySelector("small");
          btn.classList.toggle("is-mine", idx === localSeat);
          btn.classList.toggle("is-taken", Boolean(sInfo && sInfo.active && idx !== localSeat));
          if (sm) {
            if (idx === localSeat) sm.textContent = "Toi" + (sInfo && sInfo.name ? (" (" + sInfo.name + ")") : "");
            else if (sInfo && sInfo.active) sm.textContent = (sInfo.emoji ? sInfo.emoji + " " : "") + sInfo.name;
            else sm.textContent = "Libre";
          }
        });
        lobbyEl.querySelectorAll("[data-mode]").forEach((btn) => {
          const m = btn.getAttribute("data-mode");
          btn.classList.toggle("is-active", st.mode === m);
          btn.disabled = !isHost;
        });
        const arenaScreenBtn = lobbyEl.querySelector("#h2-tb-arena-screen-btn");
        if (arenaScreenBtn) {
          arenaScreenBtn.style.display = isHost ? "" : "none";
          arenaScreenBtn.disabled = !isHost;
        }
        const startBtn = lobbyEl.querySelector("#h2-tb-start-btn");
        if (startBtn) {
          startBtn.disabled = !isHost;
          const humans = st.seats.filter((s) => s.active && !s.isBot).length;
          startBtn.textContent = isHost
            ? (humans <= 1 ? "Lancer (vs Fantôme)" : ("Lancer (" + humans + " joueurs)"))
            : "En attente de l'hôte…";
        }
      }

      if (countdownEl) {
        const showCd = st.phase === "countdown";
        countdownEl.classList.toggle("open", showCd);
        if (showCd) countdownEl.textContent = String(Math.max(1, Math.ceil(st.countdownLeft)));
      }

      if (hudEl) {
        const showHud = st.phase === "playing" || st.phase === "countdown" || joiningInProgress;
        hudEl.classList.toggle("open", showHud);
        if (showHud) {
          const parts = [];
          if (joiningInProgress) {
            parts.push('<span class="h2-tb-pill">⚡ Connexion à la partie en cours…</span>');
          } else {
            if (st.mode === "points") {
              parts.push('<span class="h2-tb-pill">⏱️ ' + Math.ceil(st.timeLeft) + 's</span>');
            } else {
              parts.push('<span class="h2-tb-pill">❤️ Survie</span>');
            }
            if (hostArenaScreen) {
              const humans = st.seats.filter((s) => s.active && !s.isBot).length;
              parts.push('<span class="h2-tb-pill" style="border:1.5px solid #a78bfa;color:#ede9fe;">📺 Écran Arène · ' + humans + '/4 humains</span>');
            } else if (!isOffline && localSeat < 0) {
              parts.push('<span class="h2-tb-pill" style="border:1.5px solid #f59e0b;color:#fde68a;">👀 Table complète (4/4)</span>');
            }
            for (let i = 0; i < 4; i++) {
              const s = st.seats[i];
              if (!s.active) continue;
              const col = (SEATS[i] && SEATS[i].color) || "#fff";
              const val = st.mode === "hp" ? (s.hp + " PV") : (s.score + " pt");
              parts.push('<span class="h2-tb-pill" style="border:1.5px solid ' + col + ';color:' + (s.alive ? "#fff" : "#94a3b8") + ';">' + (i === localSeat ? "★ " : "") + s.name + ' : ' + val + '</span>');
            }
          }
          const nextHtml = parts.join("");
          if (hudInfoEl && nextHtml !== lastHudInfoHtml) {
            lastHudInfoHtml = nextHtml;
            hudInfoEl.innerHTML = nextHtml;
          }
          if (hudPlayBtn) {
            hudPlayBtn.style.display = (hostArenaScreen && isHost) ? "" : "none";
          }
        }
      }

      if (endEl) {
        endEl.classList.toggle("open", st.phase === "ended");
        if (st.phase === "ended") {
          const titleEl = endEl.querySelector("#h2-tb-end-title");
          if (titleEl) {
            if (st.isDraw || st.winnerSeat < 0) titleEl.textContent = "⚔️ Égalité !";
            else if (st.winnerSeat === localSeat) titleEl.textContent = "🏆 Victoire !";
            else titleEl.textContent = "🏁 " + ((st.seats[st.winnerSeat] && st.seats[st.winnerSeat].name) || "Adversaire") + " gagne !";
          }
          const listEl = endEl.querySelector("#h2-tb-end-scores");
          if (listEl) {
            const active = st.seats.filter((s) => s.active);
            active.sort((a, b) => (st.mode === "hp" ? b.hp - a.hp : b.score - a.score));
            listEl.innerHTML = active.map((s) => {
              const col = (SEATS[s.id] && SEATS[s.id].color) || "#fff";
              const metric = st.mode === "hp" ? (s.hp + " PV") : (s.score + " pt");
              return '<div style="color:' + col + ';">' + (s.emoji ? s.emoji + " " : "") + s.name + ' — ' + metric + '</div>';
            }).join("");
          }
          const autoEl = endEl.querySelector("#h2-tb-end-auto");
          if (autoEl) {
            if (hostArenaScreen && isHost && autoRestartLeft > 0) {
              autoEl.textContent = "Prochaine manche dans " + Math.max(1, Math.ceil(autoRestartLeft)) + "s…";
              autoEl.style.display = "block";
            } else {
              autoEl.style.display = "none";
            }
          }
          const replayBtn = endEl.querySelector("#h2-tb-replay-btn");
          if (replayBtn) replayBtn.disabled = !isHost;
        }
      }
    }

    function openLobby() {
      if (open) return true;
      if (!engineApi) {
        showToast("Moteur Combat de traits indisponible");
        return false;
      }
      ensureUiElements();
      open = true;
      activeStroke = null;
      particles.length = 0;
      ripples.length = 0;
      snapshotAccum = 0;
      uiSyncAccum = 0;
      lastHudInfoHtml = "";
      wasLocalHost = false;
      lastHostUid = "";

      if (camera) {
        const eff = typeof camera.getEffectivePose === "function"
          ? camera.getEffectivePose()
          : { position: [0, 0.6, 0], direction: [0, 0, -1], up: [0, 1, 0] };
        savedCamState = {
          poseOverride: camera._poseOverride || null,
          fov: Number(camera.fov) || 60,
          targetFov: Number(camera.targetFov) || 60
        };
        const tPos = getTargetCameraPose(localSeat);
        camTrans.active = true;
        camTrans.elapsed = 0;
        camTrans.fromEye = eff.position.slice(0, 3);
        camTrans.fromDir = eff.direction.slice(0, 3);
        camTrans.fromUp = eff.up.slice(0, 3);
        camTrans.fromFov = Number(camera.fov) || 60;
        camTrans.toEye = tPos.eye;
        camTrans.toDir = tPos.dir;
        camTrans.toUp = tPos.up;
        camTrans.toFov = tPos.fov;
        currentCamUp = eff.up.slice(0, 3);
      }

      if (firemoji && typeof firemoji.setPortalSuspended === "function") {
        firemoji.setPortalSuspended(true);
      }

      engine = engineApi.createEngine({
        mode: defaultMode,
        roundDurationSec,
        initialHp,
        damagePerHit
      });

      const prof = (firemoji && typeof firemoji.getLocalPlayerProfile === "function")
        ? firemoji.getLocalPlayerProfile()
        : { name: "Joueur", emoji: "🦖" };
      if (rtcApi) {
        localSeat = -1;
        rtc = rtcApi.createRtcClient({
          roomId,
          getFiremojiApi: () => firemoji,
          onRoomStateChange: handleRoomStateChange,
          onPeerMessage: handlePeerMessage,
          onPeerOpen: (uid) => {
            if (rtc && rtc.isHost() && engine) {
              rtc.sendToPeer(uid, { type: "snap", snap: engine.exportSnapshot() });
            }
          }
        });
        rtc.join();
      } else {
        localSeat = 0;
        engine.setSeatOccupant(0, { isBot: false, uid: "local", name: prof.name, emoji: prof.emoji });
        engine.ensureSoloBotIfNeeded();
      }

      bindCanvasPointers();
      escHandler = (e) => {
        if (e.key === "Escape") close();
      };
      window.addEventListener("keydown", escHandler, true);
      syncUiState();
      return true;
    }

    function close() {
      if (!open) return;
      open = false;
      hostArenaScreen = false;
      autoRestartLeft = 0;
      wasLocalHost = false;
      lastHostUid = "";
      uiSyncAccum = 0;
      lastHudInfoHtml = "";
      activeStroke = null;
      unbindCanvasPointers();
      if (escHandler) {
        window.removeEventListener("keydown", escHandler, true);
        escHandler = null;
      }
      if (rtc) {
        if (engine && rtc.isHost() && !rtc.isOffline()) {
          const curSt = engine.getState();
          if (curSt.phase === "playing" || curSt.phase === "countdown") {
            rtc.broadcastToPeers({ type: "snap", snap: engine.exportSnapshot() });
          }
        }
        rtc.leave();
        rtc = null;
      }
      engine = null;
      roomState = null;
      particles.length = 0;
      ripples.length = 0;
      camTrans.active = false;
      if (renderer && typeof renderer.setDynamicTexturedQuad === "function") {
        renderer.setDynamicTexturedQuad(QUAD_SLOT_ID, null, null, 0, null, 0, "scene");
      }
      if (camera) {
        camera._poseOverride = null;
        if (savedCamState) {
          camera.fov = savedCamState.fov;
          camera.targetFov = savedCamState.targetFov;
        }
      }
      savedCamState = null;
      if (firemoji && typeof firemoji.setPortalSuspended === "function") {
        firemoji.setPortalSuspended(false);
      }
      syncUiState();
    }

    function step(dt) {
      if (!open || !engine) return;
      const safeDt = clamp(dt, 0, 0.08);
      if (camTrans.active) {
        camTrans.elapsed += safeDt;
        if (camTrans.elapsed >= camTrans.duration) camTrans.active = false;
      }
      applyCameraOverride();

      const isHost = !rtc || rtc.isHost() || rtc.isOffline();
      if (isHost) {
        const evs = engine.step(safeDt);
        if (evs.length > 0) handleEngineEvents(evs);
        const st = engine.getState();
        if (hostArenaScreen && st.phase === "ended") {
          autoRestartLeft = Math.max(0, autoRestartLeft - safeDt);
          if (autoRestartLeft <= 0) {
            syncEngineSeatsFromRoom();
            engine.fillEmptySeatsWithBots();
            engine.startRound({ skipCountdown: true, fillBots: true });
            if (rtc && rtc.isHost() && !rtc.isOffline()) {
              rtc.updateRoomConfig({ phase: "playing", mode: engine.getState().mode, round: engine.getState().round });
              rtc.broadcastToPeers({ type: "snap", snap: engine.exportSnapshot() });
            }
          }
          syncUiState();
        }
        if (rtc && !rtc.isOffline()) {
          snapshotAccum += safeDt;
          if (snapshotAccum >= SNAPSHOT_INTERVAL_SEC) {
            snapshotAccum = 0;
            rtc.broadcastToPeers({ type: "snap", snap: engine.exportSnapshot() });
          }
        }
        if (st.phase === "playing" || st.phase === "countdown") {
          uiSyncAccum += safeDt;
          if (uiSyncAccum >= 0.2) {
            uiSyncAccum = 0;
            syncUiState();
          }
        }
      }

      renderArenaCanvas(safeDt);
    }

    return {
      openLobby,
      close,
      step,
      isOpen: () => open,
      capturesCanvasPointer: () => open,
      destroy: () => close()
    };
  }

  window.H2TraitBattle = { createTraitBattle };
})();
