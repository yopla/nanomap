// Orchestrateur du biome Dino Capture (config/biomes/dinopok/biome_dinopok.html)
(function () {
  const GENERATOR_ID = "dinopok/biome_dinopok";
  const D = window.DinopokBiome;

  const state = D.map.createInitialState();
  let latestEnv = null;
  let ui = null;
  let keyboardAttached = false;
  let p25dAttached = false;
  let alienBubbleAttached = false;
  let pendingArrivalBubble = true;
  let starterEventUnsub = null;

  const P25D_KEY = "dinopok_biome_25d";
  const DINO_COMPASS_POI_ID = "dinopok_nearest_dino";
  const BOSS_COMPASS_POI_ID = "dinopok_active_boss";
  const STARTER_FLAG_KEY = "dinopok_starter_available";
  const ALIEN_BUBBLE_ID = "dinopok_menu";
  const BIOME_STATE_KEY = "dinopok";
  let hydratedSeed = null;
  let saveDebounceTimer = null;
  let lastSavedSig = "";
  let dinoPoiAutoSelected = false;
  let fallbackDinoCompassAngle = null;
  let lootTracker = null;
  let lastAlienX = null;
  let lastAlienY = null;
  let lastCapturesCount = 0;
  let wasCombatActive = false;

  function storageKey(seed) {
    return `assemblage_dinopok_v1_${seed || 202607}`;
  }

  function serializeMember(m) {
    if (!m || !m.speciesId) return null;
    const level = Math.max(1, Math.floor(Number(m.level) || 1));
    const maxHp = Math.max(1, Math.round(Number(m.maxHp) || 40));
    return {
      uid: Math.max(1, Math.floor(Number(m.uid) || 1)),
      speciesId: String(m.speciesId),
      level,
      xp: Math.max(0, Math.floor(Number(m.xp) || 0)),
      hp: Math.max(0, Math.min(maxHp, Math.round(Number(m.hp) || 0))),
      maxHp,
      selectedMoveIdx: Math.max(0, Math.min(2, Math.floor(Number(m.selectedMoveIdx) || 0))),
    };
  }

  function deserializeMember(raw, mod) {
    if (!raw || typeof raw !== "object" || !raw.speciesId) return null;
    const sid = String(raw.speciesId);
    const sp = mod && mod.DINO_BY_ID ? mod.DINO_BY_ID[sid] : null;
    if (mod && mod.DINO_BY_ID && !sp) return null;
    const level = Math.max(1, Math.floor(Number(raw.level) || 1));
    const computedMaxHp = sp ? Math.round(sp.hp * (1 + (level - 1) * 0.14)) : Math.max(1, Math.round(Number(raw.maxHp) || 40));
    const maxHp = Math.max(1, Math.round(Number(raw.maxHp) || computedMaxHp));
    const hp = Math.max(0, Math.min(maxHp, Math.round(Number(raw.hp ?? maxHp))));
    return {
      uid: Math.max(1, Math.floor(Number(raw.uid) || state.nextUid++)),
      speciesId: sid,
      level,
      xp: Math.max(0, Math.floor(Number(raw.xp) || 0)),
      xpNext: level * 45,
      hp,
      maxHp,
      deployed: false,
      selectedMoveIdx: Math.max(0, Math.min(2, Math.floor(Number(raw.selectedMoveIdx) || 0))),
      cooldowns: [0, 0, 0],
      buffPower: 1,
      buffSpeed: 1,
      buffTimer: 0,
      shieldHp: 0,
    };
  }

  function computeStateSig() {
    const teamSig = state.team.map((m) => `${m.uid}:${m.speciesId}:${m.level}:${m.xp}:${Math.round(m.hp)}`).join(",");
    const boxSig = state.box.map((m) => `${m.uid}:${m.speciesId}:${m.level}`).join(",");
    const st = state.stats || {};
    return `${state.started ? 1 : 0}|${teamSig}|${boxSig}|${state.seenIds.size}|${state.capturedIds.size}|${st.wins || 0}|${st.captures || 0}|${st.koCount || 0}|${st.bossWins || 0}`;
  }

  function buildStatePayload() {
    if (D.combat && typeof D.combat.syncTeamFromDeployed === "function") {
      D.combat.syncTeamFromDeployed(state);
    }
    const st = state.stats || {};
    return {
      started: Boolean(state.started),
      team: state.team.map(serializeMember).filter(Boolean),
      box: state.box.map(serializeMember).filter(Boolean),
      seenIds: Array.from(state.seenIds),
      capturedIds: Array.from(state.capturedIds),
      nextUid: Math.max(1, Math.floor(Number(state.nextUid) || 1)),
      stats: {
        wins: Math.max(0, Math.floor(Number(st.wins) || 0)),
        captures: Math.max(0, Math.floor(Number(st.captures) || 0)),
        koCount: Math.max(0, Math.floor(Number(st.koCount) || 0)),
        bossWins: Math.max(0, Math.floor(Number(st.bossWins) || 0)),
      },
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
      lastSavedSig = computeStateSig();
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
      if (!data || typeof data !== "object") {
        lastSavedSig = computeStateSig();
        return;
      }
      const mod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
      let maxUid = Math.max(1, Math.floor(Number(data.nextUid) || 1));

      state.team.length = 0;
      if (Array.isArray(data.team)) {
        for (const rawM of data.team) {
          const m = deserializeMember(rawM, mod);
          if (m) {
            state.team.push(m);
            if (m.uid >= maxUid) maxUid = m.uid + 1;
          }
        }
      }
      state.box.length = 0;
      if (Array.isArray(data.box)) {
        for (const rawM of data.box) {
          const m = deserializeMember(rawM, mod);
          if (m) {
            state.box.push(m);
            if (m.uid >= maxUid) maxUid = m.uid + 1;
          }
        }
      }
      state.nextUid = maxUid;
      state.seenIds = new Set(Array.isArray(data.seenIds) ? data.seenIds.map(String) : []);
      state.capturedIds = new Set(Array.isArray(data.capturedIds) ? data.capturedIds.map(String) : []);
      for (const m of state.team) {
        state.seenIds.add(m.speciesId);
        state.capturedIds.add(m.speciesId);
      }
      for (const m of state.box) {
        state.seenIds.add(m.speciesId);
        state.capturedIds.add(m.speciesId);
      }
      state.started = Boolean(data.started || state.team.length > 0);
      if (data.stats && typeof data.stats === "object") {
        state.stats = {
          wins: Math.max(0, Math.floor(Number(data.stats.wins) || 0)),
          captures: Math.max(0, Math.floor(Number(data.stats.captures) || 0)),
          koCount: Math.max(0, Math.floor(Number(data.stats.koCount) || 0)),
          bossWins: Math.max(0, Math.floor(Number(data.stats.bossWins) || 0)),
        };
      }
      lastCapturesCount = state.stats.captures || 0;
      if (state.started) pendingArrivalBubble = false;
      lastSavedSig = computeStateSig();
      if (migratedFromLegacy && latestEnv && typeof latestEnv.setBiomeState === "function") {
        latestEnv.setBiomeState(BIOME_STATE_KEY, buildStatePayload());
        try { localStorage.removeItem(storageKey(seed)); } catch (_e) {}
      }
    } catch (_e) {}
  }

  function ensureLootTracker(env) {
    const e = env || latestEnv;
    if (!lootTracker && e && typeof e.createActivityLootTracker === "function") {
      lootTracker = e.createActivityLootTracker({
        source: "jurassik_decale",
        sourceId: GENERATOR_ID,
        biomeId: "jurassik_decale",
        timeRate: 2.0,
        minIntervalSec: 22,
        idleTimeoutSec: 28,
        dropOnMap: true,
      });
    }
    return lootTracker;
  }

  function resetLootSnapshots() {
    lootTracker = null;
    lastAlienX = null;
    lastAlienY = null;
    lastCapturesCount = (state && state.stats && Number(state.stats.captures)) || 0;
    wasCombatActive = Boolean(state && state.combat && state.combat.active);
  }
  const ambientSpores = [];
  for (let i = 0; i < 36; i++) {
    ambientSpores.push({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.025,
      vy: -0.015 - Math.random() * 0.02,
      r: 1.4 + Math.random() * 2.2,
      a: 0.25 + Math.random() * 0.45,
    });
  }

  function syncPauseState(env) {
    const e = env || latestEnv;
    if (!e || typeof e.setGamePaused !== "function") return;
    e.setGamePaused("dinopok_starter", Boolean(state.starterOpen));
    e.setGamePaused("dinopok_pause", Boolean(state.pauseTarget));
    e.setGamePaused("dinopok_bubbles", Boolean(state.bubbleTarget));
    e.setGamePaused("dinopok_modal", Boolean(state.dinodexOpen));
  }

  function hasExternalSavantNpc(env) {
    const e = env || latestEnv;
    if (typeof document !== "undefined" && document.getElementById("dialogue-ancre-btn-npc_savant_dino")) {
      if (e && typeof e.getResolvedAnchor === "function") {
        return Boolean(e.getResolvedAnchor("ancre_savant_dino"));
      }
      return true;
    }
    return false;
  }

  function syncStarterFlag(env) {
    const e = env || latestEnv;
    if (!e || typeof e.setFlag !== "function") return;
    const avail = Boolean(!state.unloaded && !state.started);
    if (typeof e.getFlag !== "function" || Boolean(e.getFlag(STARTER_FLAG_KEY, false)) !== avail) {
      e.setFlag(STARTER_FLAG_KEY, avail, false);
    }
  }

  function openStarterModal(env) {
    if (state.started || state.defeatTransition) return;
    ensureUI();
    state.dinodexOpen = false;
    state.pauseTarget = null;
    state.bubbleTarget = null;
    state.starterOpen = true;
    D.playSound("pause");
    syncPauseState(env);
    if (ui) {
      ui.setFallbackSavantPromptVisible(false);
      ui.renderStarterModal(state, (env || latestEnv) ? (env || latestEnv).timeSec : 0);
    }
  }

  function closeStarterModal(env) {
    if (!state.starterOpen) return;
    state.starterOpen = false;
    D.playSound("resume");
    syncPauseState(env);
    if (ui) {
      ui.renderStarterModal(state, (env || latestEnv) ? (env || latestEnv).timeSec : 0);
    }
  }

  function attachAlienBubble(env) {
    if (alienBubbleAttached) return;
    const svc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
    if (!svc || typeof svc.register !== "function") return;
    alienBubbleAttached = true;
    svc.register({
      id: ALIEN_BUBBLE_ID,
      icon: "🦖",
      color: "#4ade80",
      order: 30,
      isVisible: () => !state.unloaded && !state.defeatTransition,
      onClick: () => openPauseFor({ kind: "alien" }),
    });
  }

  function detachAlienBubble() {
    if (!alienBubbleAttached) return;
    const svc = latestEnv && typeof latestEnv.getService === "function" ? latestEnv.getService("alien_bubbles") : null;
    if (svc && typeof svc.unregister === "function") {
      svc.unregister(ALIEN_BUBBLE_ID);
    }
    alienBubbleAttached = false;
  }

  function attachStarterEventListener(env) {
    if (starterEventUnsub) return;
    if (!env || typeof env.onHostEvent !== "function") return;
    starterEventUnsub = env.onHostEvent("dinopok:open_starter", () => {
      if (!state.unloaded && !state.started) {
        openStarterModal(latestEnv);
      }
    });
  }

  function detachStarterEventListener() {
    if (typeof starterEventUnsub === "function") {
      try { starterEventUnsub(); } catch (_) {}
    }
    starterEventUnsub = null;
  }

  function findHitTarget(wx, wy, _env) {
    for (let i = state.deployedDinos.length - 1; i >= 0; i--) {
      const d = state.deployedDinos[i];
      if (Math.hypot(wx - d.x, wy - d.y) <= (d.radius || 22) + 18) {
        return { kind: "ally", uid: d.uid };
      }
    }
    for (let i = state.wildDinos.length - 1; i >= 0; i--) {
      const w = state.wildDinos[i];
      if (w.defeated) continue;
      if (Math.hypot(wx - w.x, wy - w.y) <= (w.radius || 22) + 18) {
        return { kind: "wild", uid: w.uid };
      }
    }
    return null;
  }

  function openBubblesFor(uid) {
    if (!state.started || state.defeatTransition) return;
    ensureUI();
    state.dinodexOpen = false;
    state.pauseTarget = null;
    state.bubbleTarget = { uid };
    D.playSound("pause");
    syncPauseState();
    if (ui) {
      ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
      ui.renderDinoBubbles(state, latestEnv);
    }
  }

  function closeBubbles() {
    if (!state.bubbleTarget) return;
    state.bubbleTarget = null;
    D.playSound("resume");
    syncPauseState();
    if (ui) ui.renderDinoBubbles(state, latestEnv);
  }

  function openPauseFor(target) {
    if (state.defeatTransition) return;
    if (!state.started && (!target || target.kind !== "alien")) return;
    ensureUI();
    state.dinodexOpen = false;
    state.bubbleTarget = null;
    state.pauseTarget = target;
    D.playSound("pause");
    syncPauseState();
    if (ui) {
      ui.renderDinoBubbles(state, latestEnv);
      ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
    }
  }

  function resume() {
    state.pauseTarget = null;
    state.bubbleTarget = null;
    D.playSound("resume");
    syncPauseState();
    if (ui) {
      ui.renderDinoBubbles(state, latestEnv);
      ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
    }
  }

  function ensureUI() {
    if (!ui && D.ui && typeof document !== "undefined") {
      ui = D.ui.createUI({
        pickStarter: (speciesId) => {
          D.combat.pickStarter(state, speciesId, latestEnv);
          syncStarterFlag(latestEnv);
          syncPauseState();
          if (ui) {
            ui.setFallbackSavantPromptVisible(false);
            ui.renderStarterModal(state, latestEnv ? latestEnv.timeSec : 0);
            ui.sync(state, latestEnv);
          }
        },
        openStarterModal: () => openStarterModal(latestEnv),
        closeStarterModal: () => closeStarterModal(latestEnv),
        openPauseFor,
        openBubblesFor,
        closeBubbles,
        resume,
        handlePauseBackdropClick: (clientX, clientY) => {
          if (latestEnv && latestEnv.canvas && typeof latestEnv.screenToWorld === "function") {
            const rect = latestEnv.canvas.getBoundingClientRect();
            const w = latestEnv.screenToWorld(clientX - rect.left, clientY - rect.top);
            const hit = findHitTarget(w.x, w.y, latestEnv);
            if (hit) {
              if (hit.kind === "ally") openBubblesFor(hit.uid);
              else openPauseFor(hit);
              return;
            }
          }
          resume();
        },
        handleBubblesBackdropClick: (clientX, clientY) => {
          if (latestEnv && latestEnv.canvas && typeof latestEnv.screenToWorld === "function") {
            const rect = latestEnv.canvas.getBoundingClientRect();
            const w = latestEnv.screenToWorld(clientX - rect.left, clientY - rect.top);
            const hit = findHitTarget(w.x, w.y, latestEnv);
            if (hit) {
              if (hit.kind === "ally") {
                if (state.bubbleTarget && state.bubbleTarget.uid === hit.uid) {
                  resume();
                } else {
                  openBubblesFor(hit.uid);
                }
              } else {
                openPauseFor(hit);
              }
              return;
            }
          }
          resume();
        },
        deployDino: (uid) => {
          D.combat.deployDino(state, uid, latestEnv);
          const tr = ensureLootTracker(latestEnv);
          if (tr) tr.recordAction(18);
          if (ui) ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
        },
        recallToAlien: (uid) => {
          D.combat.recallDino(state, uid, latestEnv);
          if (state.pauseTarget && state.pauseTarget.kind === "ally") {
            state.pauseTarget = { kind: "alien" };
          }
          if (ui) ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
        },
        selectMove: (uid, idx) => {
          D.combat.setDinoMove(state, uid, idx, latestEnv);
          const tr = ensureLootTracker(latestEnv);
          if (tr) tr.recordAction(18);
          resume();
        },
        throwCapsule: (wildUid) => {
          D.combat.throwCaptureCapsule(state, wildUid, latestEnv);
          const tr = ensureLootTracker(latestEnv);
          if (tr) tr.recordAction(22);
          resume();
        },
        engageWild: (wildUid) => {
          const w = state.wildDinos.find((x) => x.uid === wildUid);
          if (w) D.combat.startEncounter(state, w, latestEnv);
          resume();
        },
        fleeCombat: () => {
          D.combat.fleeCombat(state, latestEnv);
          syncPauseState();
          if (ui) ui.renderPauseModal(state, latestEnv ? latestEnv.timeSec : 0);
        },
        openDinodex: () => {
          state.dinodexOpen = true;
          syncPauseState();
          if (ui) ui.renderDinodex(state, latestEnv ? latestEnv.timeSec : 0);
        },
        closeDinodex: () => {
          state.dinodexOpen = false;
          syncPauseState();
          if (ui) ui.renderDinodex(state, latestEnv ? latestEnv.timeSec : 0);
        },
        swapFromBox: (boxUid) => {
          const bIdx = state.box.findIndex((b) => b.uid === boxUid);
          if (bIdx < 0) return;
          state.team.push(state.box.splice(bIdx, 1)[0]);
          if (ui) ui.renderDinodex(state, latestEnv ? latestEnv.timeSec : 0);
        },
        acceptRecruit: () => {
          D.combat.recruitPromptAccept(state, latestEnv);
          const tr = ensureLootTracker(latestEnv);
          if (tr) tr.recordAction(18);
          if (ui) ui.sync(state, latestEnv);
        },
        dismissRecruit: () => {
          state.recruitPrompt = null;
          if (ui) ui.sync(state, latestEnv);
        },
      });
      ui.ensureDom();
    }
    return ui;
  }

  function onKeyDown(e) {
    if (state.defeatTransition) return;
    if (e.key === "Escape") {
      if (state.starterOpen) {
        closeStarterModal();
      } else if (state.dinodexOpen) {
        state.dinodexOpen = false;
        syncPauseState();
        if (ui) ui.renderDinodex(state, 0);
      } else if (state.pauseTarget || state.bubbleTarget) {
        resume();
      }
      return;
    }
    if (!state.started) return;
    if (e.key === " ") {
      e.preventDefault();
      if (state.pauseTarget || state.bubbleTarget) {
        resume();
      } else if (state.deployedDinos.length > 0) {
        openBubblesFor(state.deployedDinos[0].uid);
      } else {
        openPauseFor({ kind: "alien" });
      }
      return;
    }
    const activeAllyUid = (state.pauseTarget && state.pauseTarget.kind === "ally")
      ? state.pauseTarget.uid
      : (state.bubbleTarget ? state.bubbleTarget.uid : null);
    if (activeAllyUid !== null) {
      if (e.key === "1" || e.key === "2" || e.key === "3") {
        D.combat.setDinoMove(state, activeAllyUid, Number(e.key) - 1, latestEnv);
        resume();
      } else if (e.key === "?" && state.bubbleTarget) {
        openPauseFor({ kind: "ally", uid: activeAllyUid });
      } else if ((e.key === "r" || e.key === "R") && state.pauseTarget && state.pauseTarget.kind === "ally") {
        D.combat.recallDino(state, activeAllyUid, latestEnv);
        state.pauseTarget = { kind: "alien" };
        if (ui) ui.renderPauseModal(state, 0);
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

  function is25DActive() {
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    return Boolean((p25d && p25d.isActive()) || window.Assemblage25DActive);
  }

  function attach25D() {
    if (p25dAttached || typeof window === "undefined") return;
    const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    if (!p25d || typeof p25d.registerSource !== "function" || !actorsMod) return;
    p25dAttached = true;
    p25d.registerSource(P25D_KEY, (push) => {
      const e = latestEnv || {};
      const cam = e.cam || { x: 0, y: 0 };
      const zoom = Math.max(0.35, Number(e.currentZoom || 1));
      const padX = ((e.viewW || 1200) * 0.65) / zoom + 240;
      const padY = ((e.viewH || 800) * 0.95) / zoom + 260;
      const minX = cam.x - padX;
      const maxX = cam.x + padX;
      const minY = cam.y - padY;
      const maxY = cam.y + padY;

      if (state.world) {
        for (const pr of state.world.props) {
          if (pr.x < minX || pr.x > maxX || pr.y < minY || pr.y > maxY) continue;
          push(pr.y, (ctx, projectPoint, eased, timeSec) => D.map.drawProp25D(ctx, pr, projectPoint, eased, timeSec), pr.x);
        }
        for (const blk of state.world.blocks) {
          if (blk.x + blk.w < minX || blk.x > maxX || blk.y + blk.h < minY || blk.y > maxY) continue;
          push(blk.y + blk.h * 0.85, (ctx, projectPoint, eased) => D.map.drawBlock25D(ctx, blk, projectPoint, eased), blk.x + blk.w * 0.5);
        }
      }

      for (const w of state.wildDinos) {
        if (w.x < minX || w.x > maxX || w.y < minY || w.y > maxY) continue;
        push(w.y, (ctx, projectPoint, eased, timeSec) => actorsMod.drawDino25D(ctx, w, projectPoint, eased, timeSec), w.x);
      }
      for (const d of state.deployedDinos) {
        if (d.x < minX || d.x > maxX || d.y < minY || d.y > maxY) continue;
        push(d.y, (ctx, projectPoint, eased, timeSec) => actorsMod.drawDino25D(ctx, d, projectPoint, eased, timeSec), d.x);
      }
      if (D.map && D.map.SAVANT_POS && !hasExternalSavantNpc(e)) {
        const sp = D.map.SAVANT_POS;
        if (sp.x >= minX && sp.x <= maxX && sp.y >= minY && sp.y <= maxY) {
          push(sp.y, (ctx, projectPoint, _eased, timeSec) => D.map.drawFallbackSavant25D(ctx, state, projectPoint, timeSec), sp.x);
        }
      }
      if (D.combat && typeof D.combat.collect25DEffects === "function") {
        D.combat.collect25DEffects(push, state);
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

  function isShipOverlayOpen() {
    if (typeof document === "undefined") return false;
    const shipEl = document.getElementById("ship-overlay");
    return Boolean(shipEl && shipEl.classList.contains("open"));
  }

  function ensureWorldReady(env) {
    if (env) latestEnv = env;
    if (state.unloaded) return;
    if (!state.world) {
      const seed = (env && env.worldSeed) || 202607;
      state.seed = seed;
      const rockDens = env ? Number(env.rockDensity ?? 1.0) : 1.0;
      state.world = D.map.generateWorld(seed, rockDens);
      D.map.spawnInitialWildDinos(state);
    }
    hydrateState(state.seed);
    syncStarterFlag(env);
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
    const fresh = D.map.createInitialState();
    Object.assign(state, fresh);
    hydratedSeed = null;
    lastSavedSig = "";
    pendingArrivalBubble = true;
    state.unloaded = Boolean(opts && opts.inactive);
    resetLootSnapshots();
    syncPauseState();
  }

  function onUnload() {
    saveState(true);
    if (D.loading && typeof D.loading.hide === "function") D.loading.hide();
    clearDinoCompassBis(latestEnv);
    detachAlienBubble();
    detachStarterEventListener();
    detachListeners();
    detach25D();
    if (latestEnv && typeof latestEnv.setFlag === "function") {
      latestEnv.setFlag(STARTER_FLAG_KEY, false, false);
    }
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("dinopok_starter", false);
      latestEnv.setGamePaused("dinopok_pause", false);
      latestEnv.setGamePaused("dinopok_bubbles", false);
      latestEnv.setGamePaused("dinopok_modal", false);
    }
    if (ui) {
      ui.destroy();
      ui = null;
    }
    reset({ preserveState: true });
    state.unloaded = true;
  }

  function onPointerDown(wx, wy, _sx, _sy, _touchId, env) {
    latestEnv = env;
    if (state.defeatTransition || state.starterOpen) return true;
    if (D.map && D.map.SAVANT_POS && !hasExternalSavantNpc(env)) {
      const sp = D.map.SAVANT_POS;
      if (Math.hypot(wx - sp.x, wy - sp.y) <= (sp.r || 34) + 18) {
        if (!state.started) openStarterModal(env);
        else openPauseFor({ kind: "alien" });
        return true;
      }
    }
    if (!state.started) return false;
    const hit = findHitTarget(wx, wy, env);
    if (hit) {
      if (hit.kind === "ally") {
        openBubblesFor(hit.uid);
      } else {
        openPauseFor(hit);
      }
      return true;
    }
    return false;
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    if (state.unloaded) return;
    ensureUI();
    attachListeners();
    attachAlienBubble(env);
    attachStarterEventListener(env);
    attach25D();
    ensureWorldReady(env);

    if (
      pendingArrivalBubble &&
      !state.starterOpen &&
      !state.pauseTarget &&
      !state.bubbleTarget &&
      !state.dinodexOpen &&
      !state.defeatTransition
    ) {
      const bubbleSvc = env && typeof env.getService === "function" ? env.getService("alien_bubbles") : null;
      if (bubbleSvc && typeof bubbleSvc.open === "function") {
        if (bubbleSvc.open({ onlyId: ALIEN_BUBBLE_ID })) {
          pendingArrivalBubble = false;
        }
      }
    }

    // Bouton de proximité du PNJ Savant Dino fallback (uniquement hors scénario ayant npc_savant_dino)
    if (ui && typeof ui.setFallbackSavantPromptVisible === "function") {
      const alien = env && env.alien;
      const showFallbackPrompt = Boolean(
        D.map && D.map.SAVANT_POS && !hasExternalSavantNpc(env)
        && !state.started && !state.starterOpen && !state.pauseTarget && !state.dinodexOpen
        && !state.defeatTransition && !isShipOverlayOpen()
        && alien && Math.hypot(alien.x - D.map.SAVANT_POS.x, alien.y - D.map.SAVANT_POS.y) <= 115
      );
      ui.setFallbackSavantPromptVisible(showFallbackPrompt);
    }

    for (const sp of ambientSpores) {
      sp.x = (sp.x + sp.vx * dt + 1) % 1;
      sp.y = (sp.y + sp.vy * dt + 1) % 1;
    }

    D.combat.update(state, dt, timeSec, env);
    syncDinoCompassBis(dt, env);

    const tr = ensureLootTracker(env);
    if (tr && state.started && !state.starterOpen && !state.dinodexOpen && !state.defeatTransition) {
      const al = env && env.alien;
      const ax = al ? Number(al.x) || 0 : 0;
      const ay = al ? Number(al.y) || 0 : 0;
      const moved = lastAlienX !== null && Math.hypot(ax - lastAlienX, ay - lastAlienY) > 2;
      lastAlienX = ax;
      lastAlienY = ay;

      const curCaptures = (state.stats && Number(state.stats.captures)) || 0;
      if (curCaptures > lastCapturesCount) {
        const delta = curCaptures - lastCapturesCount;
        lastCapturesCount = curCaptures;
        tr.recordAction(delta * 45, { x: ax, y: ay });
      } else {
        lastCapturesCount = curCaptures;
      }

      const combatActive = Boolean(state.combat && state.combat.active);
      if (combatActive && !wasCombatActive) {
        tr.recordAction(20, { x: ax, y: ay });
      }
      wasCombatActive = combatActive;

      const isPaused = Boolean(state.pauseTarget || state.bubbleTarget);
      tr.tick(dt, { paused: isPaused, moved, x: ax, y: ay });
    }

    if (hydratedSeed === state.seed) {
      const curSig = computeStateSig();
      if (curSig !== lastSavedSig) {
        lastSavedSig = curSig;
        saveState(false);
      }
    }

    if (ui) ui.sync(state, env);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    latestEnv = env;
    ensureWorldReady(env);
    if (state.shakeTimer > 0) {
      const s = state.shakeIntensity * D.clamp(state.shakeTimer / 0.25, 0, 1);
      ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    }
    D.map.drawWorldGround(ctx, timeSec, state);
    if (is25DActive() && D.combat && typeof D.combat.drawCombatGround === "function") {
      D.combat.drawCombatGround(ctx, timeSec, state);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    latestEnv = env;
    if (is25DActive()) return;
    D.map.drawWorldProps(ctx, timeSec, state);
    if (D.map && D.map.SAVANT_POS && !hasExternalSavantNpc(env)) {
      const sp = D.map.SAVANT_POS;
      D.map.drawFallbackSavantAt(ctx, sp.x, sp.y + Math.sin(timeSec * 2.6) * 2.5, 1, timeSec, !state.started);
    }
    D.combat.drawCombatWorld(ctx, timeSec, state);
  }

  function drawOverlay(ctx, viewW, viewH, _timeSec, env) {
    latestEnv = env;
    const wInt = env && env.biome && env.biome.weatherIntensity !== undefined ? Number(env.biome.weatherIntensity) : 0.75;
    if (wInt > 0.05) {
      ctx.save();
      ctx.fillStyle = "rgba(134, 239, 172, 0.55)";
      for (const sp of ambientSpores) {
        ctx.globalAlpha = sp.a * D.clamp(wInt, 0.2, 1);
        ctx.beginPath();
        ctx.arc(sp.x * viewW, sp.y * viewH, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Flash lumineux spectaculaire à la défaite d'un Boss
    if ((state.bossFlashTimer || 0) > 0) {
      const ft = D.clamp(state.bossFlashTimer / 0.9, 0, 1);
      ctx.save();
      const grad = ctx.createRadialGradient(
        viewW * 0.5, viewH * 0.5, 20,
        viewW * 0.5, viewH * 0.5, Math.max(viewW, viewH) * 0.75
      );
      grad.addColorStop(0, `rgba(255, 255, 255, ${(ft * 0.62).toFixed(3)})`);
      grad.addColorStop(0.55, `rgba(253, 224, 71, ${(ft * 0.34).toFixed(3)})`);
      grad.addColorStop(1, `rgba(239, 68, 68, ${(ft * 0.18).toFixed(3)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }

    // Bannière d'événement Boss (Boss vaincu / Nouveau Boss apparu)
    if ((state.bossBannerTimer || 0) > 0 && state.bossBannerText) {
      const a = D.clamp(Math.min(state.bossBannerTimer, 1), 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(24, 10, 18, 0.92)";
      ctx.strokeStyle = state.bossBannerColor || "#fde047";
      ctx.lineWidth = 2.6;
      const bw = Math.min(540, viewW - 32);
      const safeTop = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
        ? window.AssemblageRuntime.getSettingsSafeZone().clearTop
        : 66;
      const by = Math.max(64, safeTop) + ((state.combat && state.combat.active && state.combat.bannerTimer > 0) ? 44 : 0);
      ctx.beginPath();
      ctx.roundRect(viewW * 0.5 - bw * 0.5, by, bw, 42, 14);
      ctx.fill();
      ctx.stroke();
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(state.bossBannerText, viewW * 0.5, by + 26);
      ctx.restore();
    }

    // Bannière de rencontre ou pause visuelle légère
    if (state.combat && state.combat.active && state.combat.bannerTimer > 0) {
      const a = D.clamp(state.combat.bannerTimer, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.fillStyle = "rgba(12, 18, 20, 0.85)";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      const bw = Math.min(440, viewW - 40);
      const safeTop = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
        ? window.AssemblageRuntime.getSettingsSafeZone().clearTop
        : 66;
      const by = Math.max(64, safeTop);
      ctx.beginPath();
      ctx.roundRect(viewW * 0.5 - bw * 0.5, by, bw, 36, 12);
      ctx.fill();
      ctx.stroke();
      ctx.font = "bold 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(state.combat.bannerText, viewW * 0.5, by + 23);
      ctx.restore();
    }

    drawFallbackDinoCompassBis(ctx, viewW, viewH, env);
  }

  function getCreatures() {
    return state.wildDinos
      .filter((w) => !w.defeated)
      .map((w, idx) => ({
        kind: w.actorId,
        actorId: w.actorId,
        ref: w,
        idx,
        x: w.x,
        y: w.y,
        r: w.radius,
        hp: w.hp,
        maxHp: w.maxHp,
        hostile: true,
      }));
  }

  function damageCreature(creature, dmg, knockX = 0, knockY = 0) {
    if (!creature || !creature.ref || creature.ref.defeated) return { hit: false, killed: false };
    const before = creature.ref.hp;
    D.combat.applyDamage(state, creature.ref, dmg, "psy", knockX, knockY, latestEnv);
    return { hit: true, killed: before > 0 && creature.ref.hp <= 0 };
  }

  function onProjectileHit(wx, wy, radius, env, opts = null) {
    const dmg = Number(opts && opts.damage) > 0 ? Number(opts.damage) : 18;
    for (let i = state.wildDinos.length - 1; i >= 0; i--) {
      const w = state.wildDinos[i];
      if (w.defeated) continue;
      if (Math.hypot(wx - w.x, wy - w.y) <= w.radius + radius) {
        D.combat.applyDamage(state, w, dmg, "electro", 0, 0, env);
        return true;
      }
    }
    return false;
  }

  function getBoussoleBisService(env) {
    const e = env || latestEnv;
    return e && typeof e.getService === "function" ? e.getService("boussole_bis") : null;
  }

  function findNearestWildDino(env) {
    if (!state.wildDinos.length) return null;
    const e = env || latestEnv;
    const alien = (e && e.alien) || { x: 0, y: 0 };
    let best = null;
    let bestD = Infinity;
    for (const w of state.wildDinos) {
      if (w.defeated || w.isBoss) continue;
      const d = Math.hypot(w.x - alien.x, w.y - alien.y);
      if (d < bestD) { bestD = d; best = w; }
    }
    if (!best) {
      for (const w of state.wildDinos) {
        if (w.defeated) continue;
        const d = Math.hypot(w.x - alien.x, w.y - alien.y);
        if (d < bestD) { bestD = d; best = w; }
      }
    }
    if (!best) return null;
    const mod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    const sp = mod && mod.DINO_BY_ID[best.speciesId];
    return { wild: best, sp, distPx: bestD };
  }

  function findActiveBoss(env) {
    if (!state.wildDinos.length) return null;
    const boss = state.wildDinos.find((w) => w.isBoss && !w.defeated);
    if (!boss) return null;
    const e = env || latestEnv;
    const alien = (e && e.alien) || { x: 0, y: 0 };
    const mod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    const sp = mod && mod.DINO_BY_ID[boss.speciesId];
    return { boss, sp, distPx: Math.hypot(boss.x - alien.x, boss.y - alien.y) };
  }

  function syncDinoCompassBis(dt, env) {
    const nearest = findNearestWildDino(env);
    const e = env || latestEnv;
    const alien = (e && e.alien) || { x: 0, y: 0 };

    if (nearest) {
      const targetAng = Math.atan2(nearest.wild.y - alien.y, nearest.wild.x - alien.x);
      if (fallbackDinoCompassAngle === null) {
        fallbackDinoCompassAngle = targetAng;
      } else {
        let diff = ((targetAng - fallbackDinoCompassAngle + Math.PI) % (Math.PI * 2));
        if (diff < 0) diff += Math.PI * 2;
        diff -= Math.PI;
        fallbackDinoCompassAngle += diff * D.clamp((dt || 0.016) * 10, 0, 1);
      }
    } else {
      fallbackDinoCompassAngle = null;
    }

    const boussole = getBoussoleBisService(e);
    if (!boussole) return;
    const bid = String((e && e.biomeId) || "jurassik_decale").trim();

    if (nearest && typeof boussole.registerPoi === "function") {
      const sp = nearest.sp;
      boussole.registerPoi({
        id: DINO_COMPASS_POI_ID,
        biomeId: bid,
        emoji: sp ? sp.icon : "🦖",
        title: sp ? `${sp.name} (dino proche)` : "Dino le plus proche",
        description: "Dinosaure sauvage le plus proche.",
        x: nearest.wild.x,
        y: nearest.wild.y,
        discovered: true,
        channel: "biome_dino",
        channelLabel: "Dino le plus proche",
        channelIcon: "🦖",
        channelColor: state.capturedIds.has(nearest.wild.speciesId) ? "#4ade80" : "#38e0ff",
      });
      const supportsChannels = typeof boussole.supportsCompassChannels === "function" && boussole.supportsCompassChannels();
      if (!supportsChannels && !dinoPoiAutoSelected && typeof boussole.getSelectedIds === "function" && typeof boussole.setSelectedIds === "function") {
        const cur = boussole.getSelectedIds();
        if (!cur.includes(DINO_COMPASS_POI_ID)) {
          boussole.setSelectedIds([...cur, DINO_COMPASS_POI_ID], { markFlag: false });
        }
        dinoPoiAutoSelected = true;
      }
    } else if (!nearest && typeof boussole.unregisterPoi === "function") {
      boussole.unregisterPoi(DINO_COMPASS_POI_ID);
    }

    const activeBoss = findActiveBoss(e);
    if (activeBoss && typeof boussole.registerPoi === "function") {
      const bsp = activeBoss.sp;
      boussole.registerPoi({
        id: BOSS_COMPASS_POI_ID,
        biomeId: bid,
        emoji: bsp ? bsp.icon : "👑",
        title: bsp ? `BOSS : ${bsp.name}` : "Boss errant",
        description: "Grand Boss errant (incapturable, à vaincre au combat).",
        x: activeBoss.boss.x,
        y: activeBoss.boss.y,
        discovered: true,
        channel: "biome_boss",
        channelLabel: "Boss errant",
        channelIcon: "👑",
        channelColor: "#ef4444",
      });
    } else if (!activeBoss && typeof boussole.unregisterPoi === "function") {
      boussole.unregisterPoi(BOSS_COMPASS_POI_ID);
    }
  }

  function clearDinoCompassBis(env) {
    const e = env || latestEnv;
    const boussole = getBoussoleBisService(e);
    const bid = String((e && e.biomeId) || "jurassik_decale").trim();
    if (boussole) {
      if (typeof boussole.unregisterPoi === "function") {
        boussole.unregisterPoi(DINO_COMPASS_POI_ID);
        boussole.unregisterPoi(BOSS_COMPASS_POI_ID);
      }
      if (typeof boussole.clearAnchors === "function") {
        boussole.clearAnchors([DINO_COMPASS_POI_ID, BOSS_COMPASS_POI_ID], { biomeId: bid });
      }
    }
    dinoPoiAutoSelected = false;
    fallbackDinoCompassAngle = null;
  }

  function drawFallbackDinoCompassBis(ctx, viewW, viewH, env) {
    // Si l'extension boussole_bis est active, elle dessine déjà la flèche secondaire
    if (getBoussoleBisService(env)) return;
    if (!state.started || state.starterOpen || state.pauseTarget || state.bubbleTarget || state.dinodexOpen || state.defeatTransition || isShipOverlayOpen()) return;
    if (state.combat && state.combat.active) return;

    const nearest = findNearestWildDino(env);
    if (!nearest) return;

    const e = env || latestEnv;
    const alien = (e && e.alien) || { x: 0, y: 0 };
    const camAngle = (e && e.cam && e.cam.angle) || 0;
    const isNarrowPortrait = viewH > viewW && viewW <= 500;
    const r = isNarrowPortrait ? 30 : 34;
    const cx = viewW - (isNarrowPortrait ? 46 : 58);
    const cy = isNarrowPortrait ? 52 : 56;

    const baseAng = fallbackDinoCompassAngle !== null
      ? fallbackDinoCompassAngle
      : Math.atan2(nearest.wild.y - alien.y, nearest.wild.x - alien.x);
    const screenAngle = baseAng + camAngle;
    const dx = Math.cos(screenAngle);
    const dy = Math.sin(screenAngle);
    const px = -dy;
    const py = dx;

    const color = state.capturedIds.has(nearest.wild.speciesId) ? "#4ade80" : "#38e0ff";
    const emoji = nearest.sp ? nearest.sp.icon : "🦖";
    const distM = Math.round(nearest.distPx / 18);
    const tipReach = r + 2;
    const baseBack = r * 0.48;
    const headBack = tipReach - 11;

    ctx.save();
    // Ombre portée
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.moveTo(cx + 1.5 - dx * baseBack - px * 2.2, cy + 2.5 - dy * baseBack - py * 2.2);
    ctx.lineTo(cx + 1.5 + dx * headBack - px * 2.2, cy + 2.5 + dy * headBack - py * 2.2);
    ctx.lineTo(cx + 1.5 + dx * headBack - px * 6.4, cy + 2.5 + dy * headBack - py * 6.4);
    ctx.lineTo(cx + 1.5 + dx * tipReach, cy + 2.5 + dy * tipReach);
    ctx.lineTo(cx + 1.5 + dx * headBack + px * 6.4, cy + 2.5 + dy * headBack + py * 6.4);
    ctx.lineTo(cx + 1.5 + dx * headBack + px * 2.2, cy + 2.5 + dy * headBack + py * 2.2);
    ctx.lineTo(cx + 1.5 - dx * baseBack + px * 2.2, cy + 2.5 - dy * baseBack + py * 2.2);
    ctx.closePath();
    ctx.fill();

    // Flèche boussole
    ctx.fillStyle = color;
    ctx.strokeStyle = "rgba(10, 16, 28, 0.78)";
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(cx - dx * baseBack - px * 2.0, cy - dy * baseBack - py * 2.0);
    ctx.lineTo(cx + dx * headBack - px * 2.0, cy + dy * headBack - py * 2.0);
    ctx.lineTo(cx + dx * headBack - px * 6.2, cy + dy * headBack - py * 6.2);
    ctx.lineTo(cx + dx * tipReach, cy + dy * tipReach);
    ctx.lineTo(cx + dx * headBack + px * 6.2, cy + dy * headBack + py * 6.2);
    ctx.lineTo(cx + dx * headBack + px * 2.0, cy + dy * headBack + py * 2.0);
    ctx.lineTo(cx - dx * baseBack + px * 2.0, cy - dy * baseBack + py * 2.0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Pastille emoji à la pointe
    let bx = cx + dx * (tipReach + 8.5);
    let by = cy + dy * (tipReach + 8.5);
    if (dy > 0.72) {
      const side = dx >= 0 ? 1 : -1;
      bx = cx + dx * (tipReach - 5) + px * (10 * side);
      by = cy + dy * (tipReach - 5) + py * (10 * side);
    }
    ctx.fillStyle = "rgba(10, 16, 28, 0.9)";
    ctx.beginPath();
    ctx.arc(bx, by, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.font = "10.5px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.fillText(emoji, bx, by + 0.5);

    // Distance sous la boussole du vaisseau
    const txt = `${emoji} ${distM} m`;
    const yOff = cy + r + 22;
    ctx.font = "600 11.5px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.textBaseline = "top";
    ctx.fillStyle = "rgba(0, 0, 0, 0.72)";
    ctx.fillText(txt, cx + 1, yOff + 1);
    ctx.fillStyle = color;
    ctx.fillText(txt, cx, yOff);
    ctx.restore();
  }

  // La boussole principale indique toujours le vaisseau (null => comportement vaisseau par défaut)
  function getCompassTarget() {
    return null;
  }

  const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
  const nativeIds = actorsMod ? (actorsMod.ALL_SPECIES || actorsMod.DINO_SPECIES).map((s) => s.id) : [];

  function onBack(_env) {
    if (state.defeatTransition) return true;
    if (state.starterOpen) {
      closeStarterModal();
      return true;
    }
    if (state.dinodexOpen) {
      state.dinodexOpen = false;
      syncPauseState();
      if (ui) ui.renderDinodex(state, 0);
      return true;
    }
    if (state.pauseTarget || state.bubbleTarget) {
      resume();
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Dino Capture (Dinopok Temps Réel)",
    description: "Biome inspiré de Pokémon avec 20 dinosaures décalés, choix de 3 starters, carte à trous et blocs, combats en temps réel et pause tactique sur l'alien ou les dinos.",
    defaultParallax25D: true,
    nativeActorIds: nativeIds,
    paramsSchema: D.PARAMS_SCHEMA,
    handlesAlienTap: () => false,
    isSpaceshipHidden: () => Boolean(state.combat && state.combat.active),
    getCompassTarget,
    sampleElev: (wx, wy) => D.map.sampleElev(wx, wy, state),
    sampleBiome: (wx, wy) => D.map.sampleBiome(wx, wy, state),
    sampleDetail: (wx, wy) => D.map.sampleDetail(wx, wy, state),
    sampleGroundColor: (wx, wy) => D.map.sampleGroundColor(wx, wy, state),
    isWalkable: (wx, wy) => D.map.isWalkable(wx, wy, state),
    resolveTerrainConstraint: (alien, prevX, prevY) => D.map.resolveTerrainConstraint(alien, prevX, prevY, state),
    generateChunk: (cx, cy, env) => D.map.generateChunk(cx, cy, env, state),
    drawChunk: D.map.drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove: () => false,
    onPointerUp: () => false,
    onBack,
    onProjectileHit,
    getCreatures,
    damageCreature,
    deflectProjectilesAt: () => 0,
    reset,
    onUnload,
    flushState: () => saveState(true),
    showLoading: (biomeObj, statusText) => (D.loading ? D.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (D.loading) D.loading.update(statusText); },
    hideLoading: () => { if (D.loading) D.loading.hide(); },
    waitLoadingFrame: () => (D.loading ? D.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
    _pickStarter: (sid) => {
      D.combat.pickStarter(state, sid, latestEnv);
      syncStarterFlag(latestEnv);
      syncPauseState();
      if (ui) ui.renderStarterModal(state, 0);
    },
    _openStarterModal: () => openStarterModal(latestEnv),
    _openPauseFor: openPauseFor,
    _resume: resume,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_dinopok"] = generatorObj;
})();
