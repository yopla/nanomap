// Orchestrateur du biome 3 Choix (config/biomes/3choix/biome_3choix.js)
(function () {
  const GENERATOR_ID = "3choix/biome_3choix";
  const MINIGD_PATH = "3choix/3choix.html";
  const T = window.TroisChoixBiome;

  const state = T.map.createInitialState();
  let latestEnv = null;
  let fallbackOverlay = null;
  let fallbackMsgHandler = null;
  let fallbackKeyHandler = null;
  let fallbackActivityInterval = null;
  let fallbackTracker = null;

  function closeFallbackOverlay() {
    if (fallbackActivityInterval) {
      clearInterval(fallbackActivityInterval);
      fallbackActivityInterval = null;
    }
    fallbackTracker = null;
    if (fallbackMsgHandler && typeof window !== "undefined") {
      window.removeEventListener("message", fallbackMsgHandler);
      fallbackMsgHandler = null;
    }
    if (fallbackKeyHandler && typeof window !== "undefined") {
      window.removeEventListener("keydown", fallbackKeyHandler, true);
      fallbackKeyHandler = null;
    }
    if (fallbackOverlay && fallbackOverlay.parentElement) {
      fallbackOverlay.parentElement.removeChild(fallbackOverlay);
    }
    fallbackOverlay = null;
    if (latestEnv && typeof latestEnv.setGamePaused === "function") {
      latestEnv.setGamePaused("3choix_play", false);
    }
  }

  function openIframeOverlay(env, editorMode) {
    if (typeof document === "undefined" || fallbackOverlay) return;
    const e = env || latestEnv;
    if (e && typeof e.setGamePaused === "function") {
      e.setGamePaused("3choix_play", true);
    }

    const assetBase = (e && e.ASSEMBLAGE_ASSET_BASE) || window.ASSEMBLAGE_ASSET_BASE || "";
    const qs = editorMode ? `mode=editor&_ts=${Date.now()}` : `_ts=${Date.now()}`;
    const iframeSrc = `${assetBase}extensions/minigd/${MINIGD_PATH}?${qs}`;

    fallbackOverlay = document.createElement("div");
    fallbackOverlay.id = "troischoix-iframe-overlay";
    fallbackOverlay.style.cssText = "position:fixed;inset:0;z-index:980;background:#0d1021;";

    const iframe = document.createElement("iframe");
    iframe.src = iframeSrc;
    iframe.allow = "autoplay";
    iframe.style.cssText = "width:100%;height:100%;border:0;display:block;";
    fallbackOverlay.appendChild(iframe);
    document.body.appendChild(fallbackOverlay);

    if (!editorMode && e && typeof e.createActivityLootTracker === "function") {
      fallbackTracker = e.createActivityLootTracker({
        source: "3choix",
        sourceId: MINIGD_PATH,
        biomeId: "3choix",
        timeRate: 1.8,
        minIntervalSec: 16,
        idleTimeoutSec: 30,
        dropOnMap: false,
        immediate: true,
        onGrant: (entries) => {
          try {
            if (iframe && iframe.contentWindow && entries && entries.length) {
              iframe.contentWindow.postMessage({ type: "minigd_loot_granted", entries }, "*");
            }
          } catch (_e) {}
        },
      });
      if (fallbackTracker) fallbackTracker.touch();
      fallbackActivityInterval = setInterval(() => {
        if (!fallbackTracker || typeof document !== "undefined" && document.hidden) return;
        fallbackTracker.tick(1.0, { paused: false });
      }, 1000);
    }

    fallbackMsgHandler = (ev) => {
      if (!ev || (iframe.contentWindow && ev.source !== iframe.contentWindow)) return;
      const d = ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "minigd_ready") {
        try {
          iframe.contentWindow.postMessage({ type: "minigd_config", params: {}, texts: {}, meta: { id: "3choix" } }, "*");
          iframe.contentWindow.postMessage({ type: "minigd_start" }, "*");
          if (editorMode) {
            iframe.contentWindow.postMessage({ type: "minigd_action", action: "open_editor" }, "*");
          }
          iframe.contentWindow.focus();
        } catch (_e) {}
      } else if (d.type === "minigd_activity") {
        if (!editorMode && fallbackTracker) {
          const w = Math.min(60, Math.max(1, Number(d.weight) || 18));
          fallbackTracker.recordAction(w);
        }
      } else if (d.type === "minigd_exit" || d.type === "spawn_minigame_result") {
        if (!editorMode && (d.type === "spawn_minigame_result" || d.won !== undefined || d.score !== undefined) && e && typeof e.recordMiniGDResult === "function") {
          e.recordMiniGDResult(MINIGD_PATH, {
            won: Boolean(d.won),
            score: Number.isFinite(Number(d.score)) ? Number(d.score) : 0,
            stats: d.stats || {},
          });
        }
        closeFallbackOverlay();
      }
    };
    window.addEventListener("message", fallbackMsgHandler);

    fallbackKeyHandler = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeFallbackOverlay();
      }
    };
    window.addEventListener("keydown", fallbackKeyHandler, true);
  }

  async function launchTroisChoix(env, editorMode) {
    if (state.launchPending || fallbackOverlay) return;
    state.launchPending = true;
    state.padCooldown = 2.2;

    try {
      if (editorMode) {
        openIframeOverlay(env, true);
        return;
      }

      let api = window.AssemblageMiniGD;
      if (!api || typeof api.launch !== "function") {
        for (let i = 0; i < 5; i++) {
          await new Promise((r) => setTimeout(r, 50));
          api = window.AssemblageMiniGD;
          if (api && typeof api.launch === "function") break;
        }
      }

      if (api && typeof api.launch === "function") {
        await api.launch(MINIGD_PATH, {
          showSummaryOnStart: false,
          displayMode: "fullframe",
        });
      } else {
        openIframeOverlay(env, false);
      }
    } finally {
      state.launchPending = false;
    }
  }

  function isShipOverlayOpen() {
    if (typeof document === "undefined") return false;
    const shipEl = document.getElementById("ship-overlay");
    return Boolean(shipEl && shipEl.classList.contains("open"));
  }

  function update(dt, _timeSec, env) {
    latestEnv = env;
    if (state.unloaded) return;
    if (state.padCooldown > 0) {
      state.padCooldown = Math.max(0, state.padCooldown - dt);
    }

    if (!state.hasAutoLaunched && !state.launchPending && !isShipOverlayOpen()) {
      state.hasAutoLaunched = true;
      launchTroisChoix(env, false);
      return;
    }

    const alien = env && env.alien;
    if (alien && state.padCooldown <= 0 && !state.launchPending && !fallbackOverlay && !isShipOverlayOpen()) {
      if (Math.hypot(alien.x - T.map.PLAY_POS.x, alien.y - T.map.PLAY_POS.y) <= T.map.PLAY_POS.r) {
        launchTroisChoix(env, false);
      } else if (Math.hypot(alien.x - T.map.EDIT_POS.x, alien.y - T.map.EDIT_POS.y) <= T.map.EDIT_POS.r) {
        launchTroisChoix(env, true);
      }
    }
  }

  function onPointerDown(wx, wy, _sx, _sy, _touchId, env) {
    latestEnv = env;
    if (Math.hypot(wx - T.map.PLAY_POS.x, wy - T.map.PLAY_POS.y) <= T.map.PLAY_POS.r + 18) {
      launchTroisChoix(env, false);
      return true;
    }
    if (Math.hypot(wx - T.map.EDIT_POS.x, wy - T.map.EDIT_POS.y) <= T.map.EDIT_POS.r + 18) {
      launchTroisChoix(env, true);
      return true;
    }
    return false;
  }

  function reset() {
    Object.assign(state, T.map.createInitialState());
    state.unloaded = false;
  }

  function onUnload() {
    if (T.loading && typeof T.loading.hide === "function") T.loading.hide();
    closeFallbackOverlay();
    reset();
    state.unloaded = true;
  }

  function getCompassTarget() {
    return {
      x: T.map.PLAY_POS.x,
      y: T.map.PLAY_POS.y,
      label: "☢️ Sas — 3 Choix",
      color: "#f59e0b",
    };
  }

  function onBack(_env) {
    if (fallbackOverlay) {
      closeFallbackOverlay();
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "3 Choix — Le Conseil de l'Abri",
    description: "Survie post-apocalyptique et dilemmes moraux : 4 jauges (Survivants, Ressources, Protection, Science & Magie), 50 dilemmes à 3 choix et 5 conseillers.",
    nativeActorIds: [],
    getCompassTarget,
    sampleElev: (wx, wy) => T.map.sampleElev(wx, wy, state),
    sampleBiome: (wx, wy) => T.map.sampleBiome(wx, wy, state),
    sampleDetail: (wx, wy) => T.map.sampleDetail(wx, wy, state),
    sampleGroundColor: (wx, wy) => T.map.sampleGroundColor(wx, wy, state),
    isWalkable: () => true,
    generateChunk: (cx, cy, env) => T.map.generateChunk(cx, cy, env, state),
    drawChunk: T.map.drawChunk,
    drawWorldBefore: (ctx, timeSec, env) => {
      latestEnv = env;
      T.map.drawWorldGround(ctx, timeSec, state);
    },
    drawWorldAfter: (ctx, timeSec, env) => {
      latestEnv = env;
      T.map.drawWorldProps(ctx, timeSec, state);
    },
    update,
    drawOverlay: () => {},
    onPointerDown,
    onPointerMove: () => false,
    onPointerUp: () => false,
    onBack,
    reset,
    onUnload,
    showLoading: (biomeObj, statusText) => (T.loading ? T.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (T.loading) T.loading.update(statusText); },
    hideLoading: () => { if (T.loading) T.loading.hide(); },
    waitLoadingFrame: () => (T.loading ? T.loading.waitFrame() : Promise.resolve()),
    _launchGame: () => launchTroisChoix(latestEnv, false),
    _launchEditor: () => launchTroisChoix(latestEnv, true),
    _getState: () => state,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_3choix"] = generatorObj;
})();
