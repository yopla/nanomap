// Orchestrateur du biome fusionné Lave Volcanique (config/biomes/dinodumb/biome_dinodumb.js)
(function () {
  const GENERATOR_ID = "dinodumb/biome_dinodumb";
  const MINIGD_PATH = "dinodumb/dinodumb.html";
  const BIG_ROCKS_RENDER_KEY = "__dinodumb__:big_rocks";
  const D = window.DinoDumbBiome;

  const state = D.map.createInitialState();
  const apocalypseFx = (D.apocalypse && typeof D.apocalypse.create === "function")
    ? D.apocalypse.create()
    : null;
  let latestEnv = null;
  let fallbackOverlay = null;
  let fallbackMsgHandler = null;
  let fallbackKeyHandler = null;
  let fallbackFinishCallback = null;
  let p25dRegistered = false;
  let depth2dRegistered = false;

  function closeFallbackOverlay(resultPayload = null) {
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
      latestEnv.setGamePaused("dinodumb_play", false);
    }
    const cb = fallbackFinishCallback;
    fallbackFinishCallback = null;
    if (typeof cb === "function") {
      try {
        cb(resultPayload || { won: false, score: 0, stats: {}, cancelled: true });
      } catch (_e) {}
    }
  }

  function openFallbackIframe(env, launchParams, onResult) {
    if (typeof document === "undefined" || fallbackOverlay) return;
    const e = env || latestEnv;
    if (e && typeof e.setGamePaused === "function") {
      e.setGamePaused("dinodumb_play", true);
    }

    let resultDelivered = false;
    fallbackFinishCallback = (res) => {
      if (resultDelivered) return;
      resultDelivered = true;
      if (typeof onResult === "function") onResult(res);
    };

    const assetBase = (e && e.ASSEMBLAGE_ASSET_BASE) || window.ASSEMBLAGE_ASSET_BASE || "";
    const iframeSrc = `${assetBase}extensions/minigd/${MINIGD_PATH}?_ts=${Date.now()}`;

    fallbackOverlay = document.createElement("div");
    fallbackOverlay.id = "dinodumb-fallback-overlay";
    fallbackOverlay.style.cssText = "position:fixed;inset:0;z-index:980;background:#1c1211;touch-action:none;overscroll-behavior:none;";

    const iframe = document.createElement("iframe");
    iframe.src = iframeSrc;
    iframe.allow = "autoplay";
    iframe.style.cssText = "width:100%;height:100%;border:0;display:block;pointer-events:auto;touch-action:none;";
    fallbackOverlay.appendChild(iframe);
    document.body.appendChild(fallbackOverlay);

    fallbackMsgHandler = (ev) => {
      if (!ev || (iframe.contentWindow && ev.source !== iframe.contentWindow)) return;
      const d = ev.data;
      if (!d || typeof d !== "object") return;
      if (d.type === "minigd_ready") {
        try {
          iframe.contentWindow.postMessage({
            type: "minigd_config",
            params: Object.assign({}, launchParams || {}),
            texts: {},
            meta: { id: "dinodumb" },
          }, "*");
          iframe.contentWindow.postMessage({ type: "minigd_start" }, "*");
          iframe.contentWindow.focus();
        } catch (_e) {}
      } else if (d.type === "minigd_exit" || d.type === "spawn_minigame_result") {
        const resPayload = {
          won: Boolean(d.won),
          score: Number.isFinite(Number(d.score)) ? Number(d.score) : 0,
          stats: d.stats || {},
          cancelled: d.type === "minigd_exit" && d.won === undefined,
        };
        if ((d.type === "spawn_minigame_result" || d.won !== undefined || d.score !== undefined) && e && typeof e.recordMiniGDResult === "function") {
          e.recordMiniGDResult(MINIGD_PATH, {
            won: resPayload.won,
            score: resPayload.score,
            stats: resPayload.stats,
          });
        }
        closeFallbackOverlay(resPayload);
      }
    };
    window.addEventListener("message", fallbackMsgHandler);

    fallbackKeyHandler = (ev) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeFallbackOverlay({ won: false, score: 0, stats: {}, cancelled: true });
      }
    };
    window.addEventListener("keydown", fallbackKeyHandler, true);
  }

  function resolveElementMeta(elementId, env) {
    const map = env && env.elementsById;
    if (!map || !elementId) return null;
    if (typeof map.get === "function") return map.get(elementId) || null;
    return map[elementId] || null;
  }

  async function launchLootRescue(p, _ch, env, collectNow, discardNow) {
    if (state.launchPending || fallbackOverlay || !p || p.collected) return;
    const e = env || latestEnv;
    const chainCount = 1 + Math.floor(Math.random() * 5);
    const el = resolveElementMeta(p.elementId, e);
    const lootName = String((el && el.name) || p.elementId || "Loot").trim();
    const lootIcon = String((el && el.icon) || p.icon || "🔥").trim() || "🔥";

    if (e && typeof e.stopAlienMovement === "function") {
      e.stopAlienMovement();
    }
    state.launchPending = true;
    state.rescuesAttempted += 1;

    const biomeAudio = window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (biomeAudio && typeof biomeAudio.setTensionMode === "function") {
      try { biomeAudio.setTensionMode("volcano_minigame", true, { chainCount }); } catch (_e) {}
    }

    const launchParams = {
      rescueMode: true,
      rescueChainCount: chainCount,
      rescueLootName: lootName,
      rescueLootIcon: lootIcon,
      lives: 1,
    };

    let handled = false;
    const handleResult = (res) => {
      if (handled) return;
      handled = true;
      state.launchPending = false;
      if (biomeAudio && typeof biomeAudio.setTensionMode === "function") {
        try { biomeAudio.setTensionMode("volcano_minigame", false, { won: Boolean(res && res.won) }); } catch (_e) {}
      }
      if (state.unloaded) return;

      const rawSurvived = res && res.stats && res.stats.survived !== undefined
        ? Number(res.stats.survived)
        : Number(res && res.score);
      const succeeded = Math.max(
        0,
        Math.min(
          chainCount,
          Number.isFinite(rawSurvived) ? Math.floor(rawSurvived) : (res && res.won ? chainCount : 0)
        )
      );

      if (succeeded > 0) {
        if (res && res.won) {
          state.rescuesWon += 1;
        } else {
          state.rescuesFailed += 1;
        }
        if (e && typeof e.spawnElementDrops === "function") {
          if (typeof discardNow === "function") {
            discardNow();
          } else if (p) {
            p.collected = true;
          }
          e.spawnElementDrops(p.elementId, succeeded, p.x, p.y, {
            source: "dinodumb_rescue",
            silent: true,
            emitCollected: true,
          });
        } else if (typeof collectNow === "function") {
          collectNow({ toastPrefix: `🦕 Sauvé (${succeeded}/${chainCount}) !` });
        }
        if (e && typeof e.showToast === "function") {
          const msg = (res && res.won)
            ? `🦕 Sauvetage parfait (${succeeded}/${chainCount}) ! ×${succeeded} ${lootIcon} ${lootName} apparaissent !`
            : `🦕 ${succeeded}/${chainCount} micro-jeux réussis ! ×${succeeded} ${lootIcon} ${lootName} sauvés !`;
          e.showToast(msg);
        }
      } else {
        state.rescuesFailed += 1;
        if (typeof discardNow === "function") {
          discardNow();
        } else if (p) {
          p.collected = true;
        }
        if (e && typeof e.showToast === "function") {
          e.showToast(`💥 Sauvetage raté (0/${chainCount}) ! ${lootIcon} ${lootName} a disparu… tant pis !`);
        }
      }
    };

    let api = window.AssemblageMiniGD;
    if (!api || typeof api.launch !== "function") {
      for (let i = 0; i < 3; i++) {
        await new Promise((r) => setTimeout(r, 40));
        api = window.AssemblageMiniGD;
        if (api && typeof api.launch === "function") break;
      }
    }

    if (api && typeof api.launch === "function") {
      try {
        await api.launch(MINIGD_PATH, {
          showSummaryOnStart: false,
          displayMode: "fullframe",
          fastTransition: true,
          params: launchParams,
          onResult: handleResult,
        });
      } catch (_err) {
        handleResult({ won: false, score: 0, stats: {}, cancelled: true });
      }
    } else {
      openFallbackIframe(e, launchParams, handleResult);
    }
  }

  function onBeforeCollectPickup(p, ch, env, collectNow, discardNow) {
    latestEnv = env || latestEnv;
    if (!p || p.collected) return false;
    if (state.launchPending || fallbackOverlay) return true;
    launchLootRescue(p, ch, latestEnv, collectNow, discardNow);
    return true;
  }

  function ensureBigRocksRenderSources() {
    if (typeof window === "undefined") return;
    const collectVisibleBigRocks = (cb) => {
      const env = latestEnv;
      if (!env || (env.generator !== GENERATOR_ID && env.generator !== "biome_dinodumb") || !env.chunks) return;
      const cam = env.cam;
      const zoom = Math.max(0.2, Number(env.currentZoom) || 1);
      const viewW = Number(env.viewW) || 1280;
      const viewH = Number(env.viewH) || 720;
      const visRadius = (Math.hypot(viewW, viewH) * 0.5) / zoom + 260;

      for (const ch of env.chunks.values()) {
        if (!ch || !Array.isArray(ch.bigRocks) || ch.bigRocks.length === 0) continue;
        for (const rock of ch.bigRocks) {
          if (cam && Math.hypot(rock.cx - cam.x, rock.cy - cam.y) > visRadius) continue;
          cb(rock);
        }
      }
    };

    if (!p25dRegistered) {
      const collector25d = (pushBillboard) => {
        collectVisibleBigRocks((rock) => {
          pushBillboard(rock.cy, (ctx, projectPoint) => {
            D.map.drawBigRock25D(ctx, rock, projectPoint);
          }, rock.cx);
        });
      };
      const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
      if (p25d && typeof p25d.registerSource === "function") {
        p25d.registerSource(BIG_ROCKS_RENDER_KEY, collector25d);
      } else {
        window.Assemblage25DBillboardSources = window.Assemblage25DBillboardSources || new Map();
        window.Assemblage25DBillboardSources.set(BIG_ROCKS_RENDER_KEY, collector25d);
      }
      p25dRegistered = true;
    }

    if (!depth2dRegistered) {
      const collector2d = (push2D) => {
        collectVisibleBigRocks((rock) => {
          push2D(rock.cy, (ctx) => {
            D.map.drawBigRock2D(ctx, rock);
          }, rock.cx);
        });
      };
      const depth2d = window.AssemblageRuntime && window.AssemblageRuntime.depth2d;
      if (depth2d && typeof depth2d.registerSource === "function") {
        depth2d.registerSource(BIG_ROCKS_RENDER_KEY, collector2d);
      } else {
        window.Assemblage2DDepthSources = window.Assemblage2DDepthSources || new Map();
        window.Assemblage2DDepthSources.set(BIG_ROCKS_RENDER_KEY, collector2d);
      }
      depth2dRegistered = true;
    }
  }

  function detachBigRocksRenderSources() {
    if (typeof window === "undefined") return;
    if (p25dRegistered) {
      const p25d = window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
      if (p25d && typeof p25d.unregisterSource === "function") {
        p25d.unregisterSource(BIG_ROCKS_RENDER_KEY);
      } else if (window.Assemblage25DBillboardSources) {
        window.Assemblage25DBillboardSources.delete(BIG_ROCKS_RENDER_KEY);
      }
      p25dRegistered = false;
    }
    if (depth2dRegistered) {
      const depth2d = window.AssemblageRuntime && window.AssemblageRuntime.depth2d;
      if (depth2d && typeof depth2d.unregisterSource === "function") {
        depth2d.unregisterSource(BIG_ROCKS_RENDER_KEY);
      } else if (window.Assemblage2DDepthSources) {
        window.Assemblage2DDepthSources.delete(BIG_ROCKS_RENDER_KEY);
      }
      depth2dRegistered = false;
    }
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    ensureBigRocksRenderSources();
    if (apocalypseFx && !state.launchPending && !fallbackOverlay && typeof apocalypseFx.update === "function") {
      apocalypseFx.update(dt, timeSec, env);
    }
  }

  function drawWorldBefore(ctx, timeSec, env) {
    latestEnv = env || latestEnv;
    if (apocalypseFx && typeof apocalypseFx.drawWorldBefore === "function") {
      apocalypseFx.drawWorldBefore(ctx, timeSec, latestEnv);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    latestEnv = env || latestEnv;
    if (!latestEnv || !ctx) return;
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    const is25d = Boolean((p25d && typeof p25d.isActive === "function" && p25d.isActive()) || (typeof window !== "undefined" && window.Assemblage25DActive));
    if (latestEnv.chunks && !is25d && !depth2dRegistered) {
      D.map.drawWorldBigRocksFallback(ctx, latestEnv);
    }
    if (apocalypseFx && typeof apocalypseFx.drawWorldAfter === "function") {
      apocalypseFx.drawWorldAfter(ctx, timeSec, latestEnv);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    latestEnv = env || latestEnv;
    if (apocalypseFx && typeof apocalypseFx.drawOverlay === "function") {
      apocalypseFx.drawOverlay(ctx, viewW, viewH, timeSec, latestEnv);
    }
  }

  function reset() {
    const fresh = D.map.createInitialState();
    Object.assign(state, fresh);
    state.unloaded = false;
    if (D.map && typeof D.map.clearCache === "function") D.map.clearCache();
    if (apocalypseFx && typeof apocalypseFx.reset === "function") apocalypseFx.reset();
  }

  function onUnload() {
    state.unloaded = true;
    const biomeAudio = window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (biomeAudio && typeof biomeAudio.setTensionMode === "function") {
      try { biomeAudio.setTensionMode("volcano_minigame", false); } catch (_e) {}
    }
    if (D.loading && typeof D.loading.hide === "function") D.loading.hide();
    detachBigRocksRenderSources();
    closeFallbackOverlay({ won: false, score: 0, stats: {}, cancelled: true });
    reset();
    state.unloaded = true;
  }

  function onBack(_env) {
    if (fallbackOverlay) {
      closeFallbackOverlay({ won: false, score: 0, stats: {}, cancelled: true });
      return true;
    }
    return false;
  }

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Lave Volcanique",
    description: "Lave Volcanique fusionnée avec Dino Ways to Die : chaque loot déclenche 1 à 5 micro-jeux et fait apparaître autant d'éléments que de micro-jeux réussis.",
    nativeActorIds: [],
    sampleElev: (wx, wy, env) => D.map.sampleElev(wx, wy, state, env),
    sampleBiome: (wx, wy, env) => D.map.sampleBiome(wx, wy, state, env),
    sampleDetail: (wx, wy, env) => D.map.sampleDetail(wx, wy, state, env),
    sampleGroundColor: (wx, wy, env) => D.map.sampleGroundColor(wx, wy, state, env),
    isWalkable: (wx, wy, env) => D.map.isWalkable(wx, wy, state, env),
    resolveTerrainConstraint: (alien, prevX, prevY, env) => D.map.resolveTerrainConstraint(alien, prevX, prevY, state, env),
    generateChunk: (cx, cy, env) => D.map.generateChunk(cx, cy, env, state),
    drawChunk: (ctx, ch, env) => {
      latestEnv = env || latestEnv;
      ensureBigRocksRenderSources();
      D.map.drawChunk(ctx, ch, env);
    },
    drawWorldBefore,
    drawWorldAfter,
    onBeforeCollectPickup,
    update,
    drawOverlay,
    onPointerDown: () => false,
    onPointerMove: () => false,
    onPointerUp: () => false,
    onBack,
    reset,
    onUnload,
    showLoading: (biomeObj, statusText) => (D.loading ? D.loading.show(biomeObj, statusText) : Promise.resolve()),
    updateLoading: (statusText) => { if (D.loading) D.loading.update(statusText); },
    hideLoading: () => { if (D.loading) D.loading.hide(); },
    waitLoadingFrame: () => (D.loading ? D.loading.waitFrame() : Promise.resolve()),
    _getState: () => state,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_dinodumb"] = generatorObj;
})();
