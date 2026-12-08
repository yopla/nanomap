// Point d'entrée Runtime Web H2 Studio — L'Hybride.
(function () {
  function showToast(msg) {
    const el = document.getElementById("h2-toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("open");
    clearTimeout(el._hideTimer);
    el._hideTimer = setTimeout(() => {
      el.classList.remove("open");
    }, 2400);
  }

  async function resolveConfig() {
    if (window.__H2_CONFIG__ && typeof window.__H2_CONFIG__ === "object") {
      return window.__H2_CONFIG__;
    }
    try {
      const resp = await fetch("config/scene_config.json");
      if (resp.ok) return await resp.json();
    } catch (_) {}
    return { room: {}, camera: {}, export: { engine: "webgl2", showFps: false }, interactions: [] };
  }

  function needsEmbeddedAssetFallback() {
    try {
      const proto = String(window.location && window.location.protocol || "").toLowerCase();
      return proto === "file:" || proto === "blob:" || proto === "data:";
    } catch (_) {
      return false;
    }
  }

  function ensureEmbeddedAssetsLoaded() {
    if (!needsEmbeddedAssetFallback()) return Promise.resolve();
    if (window.__H2_WALL_TEXTURES__ || window.__H2_SKY_TEXTURE__ || window.__H2_7MURS_PACKS__) {
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "assets/walls_data.js";
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.body.appendChild(s);
    });
  }

  function loadWallTextures(renderer, config) {
    const embedded = window.__H2_WALL_TEXTURES__ || {};
    const manifestWalls = (window.__H2_ASSETS_MANIFEST__ && window.__H2_ASSETS_MANIFEST__.wallPaths) || {};
    const style = config.room ? config.room.gabaritStyle : "";
    const ext = (style === "WIRE_GREEN" || style === "GAB2") ? "png" : "jpg";
    const defaultWallImages = new Array(window.H2Room.WALL_NAMES.length);
    window.H2Room.WALL_NAMES.forEach((wallName, idx) => {
      const src = embedded[wallName] || manifestWalls[wallName] || ("assets/walls/" + wallName + "." + ext);
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        defaultWallImages[idx] = img;
        renderer.setWallTextureSource(idx, img);
      };
      img.src = src;
    });
    function applyDefaultTextures() {
      for (let i = 0; i < defaultWallImages.length; i++) {
        if (defaultWallImages[i]) {
          renderer.setWallTextureSource(i, defaultWallImages[i]);
        }
      }
    }
    applyDefaultTextures.getDefaultWallImages = () => defaultWallImages;
    return applyDefaultTextures;
  }

  function loadSkyTexture(onLoaded) {
    const manifestSky = (window.__H2_ASSETS_MANIFEST__ && window.__H2_ASSETS_MANIFEST__.skyPath) || "";
    const src = window.__H2_SKY_TEXTURE__ || manifestSky || "assets/sky_360.webp";
    let defaultSkyImage = null;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      defaultSkyImage = img;
      if (typeof onLoaded === "function") onLoaded(img);
    };
    img.src = src;
    return function getDefaultSkyImage() {
      return defaultSkyImage;
    };
  }

  function replaceCanvas(oldCanvas) {
    if (!oldCanvas || !oldCanvas.parentNode) return oldCanvas;
    const fresh = oldCanvas.cloneNode(false);
    oldCanvas.parentNode.replaceChild(fresh, oldCanvas);
    return fresh;
  }

  async function createRendererWithFallback(canvas, walls, config) {
    const backends = window.H2Backends || {};
    const exportCfg = config.export || {};
    const requestedId = String(exportCfg.engine || "webgl2");
    const factory = backends[requestedId];
    const skyCfg = Object.assign({}, config.skySphere || {}, {
      center: config.camera && Array.isArray(config.camera.position)
        ? config.camera.position
        : [0.0, 0.6, 0.0]
    });

    if (typeof factory === "function") {
      try {
        const renderer = await factory(canvas, walls, config.room, skyCfg);
        return { renderer, canvas, fallbackFrom: null };
      } catch (err) {
        if (requestedId !== "webgl2" && typeof backends.webgl2 === "function") {
          console.warn("[H2Studio] Echec backend '" + requestedId + "', repli vers WebGL 2:", err);
          const freshCanvas = replaceCanvas(canvas);
          const fallbackRenderer = await backends.webgl2(freshCanvas, walls, config.room, skyCfg);
          return { renderer: fallbackRenderer, canvas: freshCanvas, fallbackFrom: requestedId };
        }
        throw err;
      }
    }

    if (typeof backends.webgl2 === "function") {
      const fallbackRenderer = await backends.webgl2(canvas, walls, config.room, skyCfg);
      return { renderer: fallbackRenderer, canvas, fallbackFrom: requestedId !== "webgl2" ? requestedId : null };
    }

    throw new Error("Aucun backend de rendu disponible.");
  }

  async function boot() {
    const initialCanvas = document.getElementById("h2-canvas");
    if (!initialCanvas) return;

    const config = await resolveConfig();
    if (config.title) document.title = config.title;
    await ensureEmbeddedAssetsLoaded();

    const walls = window.H2Room.buildWalls(config.room);
    const exportCfg = config.export || {};
    const showFpsDefault = exportCfg.showFps === true;

    const { renderer, canvas, fallbackFrom } = await createRendererWithFallback(initialCanvas, walls, config);
    if (renderer && renderer.state) {
      if (typeof renderer.state.skyBaseYawDeg !== "number") {
        renderer.state.skyBaseYawDeg = config.skySphere && typeof config.skySphere.yawDeg === "number"
          ? config.skySphere.yawDeg
          : 0.0;
      }
      renderer.setSkySeamJarBack = function (enabled) {
        const on = Boolean(enabled);
        renderer.state.skySeamJarBack = on;
        const baseYaw = typeof renderer.state.skyBaseYawDeg === "number" ? renderer.state.skyBaseYawDeg : 0.0;
        const offDeg = (on && window.H2Room && typeof window.H2Room.getSkySeamJarBackYawDeg === "function")
          ? window.H2Room.getSkySeamJarBackYawDeg(renderer.state.skyCenter, config.room)
          : 0.0;
        renderer.state.skyYawDeg = baseYaw + offDeg;
      };
      renderer.setSkySeamJarBack(Boolean(config.skySphere && config.skySphere.seamJarBack));
    }
    const engineLabel = fallbackFrom === "webgpu"
      ? "WebGPU → " + renderer.engineLabel
      : renderer.engineLabel;

    const fpsApi = window.initH2Fps(showFpsDefault, engineLabel);
    if (fallbackFrom) {
      showToast(fallbackFrom.toUpperCase() + " indisponible ici — repli vers " + renderer.engineLabel);
    }

    let settingsApi = null;
    const camera = window.createH2Camera(canvas, config.camera, () => {
      if (settingsApi) settingsApi.syncUi();
    });

    const fullscreenApi = window.initH2Fullscreen(showToast);
    settingsApi = window.initH2Settings(camera, renderer, fpsApi, showToast, fullscreenApi);

    const activeWallSources = new Array(window.H2Room.WALL_NAMES.length).fill(null);
    let activeSkySource = null;
    if (typeof renderer.setWallTextureSource === "function") {
      const origSetWallTex = renderer.setWallTextureSource;
      renderer.setWallTextureSource = function (wallIdx, src) {
        if (wallIdx >= 0 && wallIdx < activeWallSources.length && src) {
          activeWallSources[wallIdx] = src;
        }
        return origSetWallTex(wallIdx, src);
      };
    }
    if (typeof renderer.setSkyTextureSource === "function") {
      const origSetSkyTex = renderer.setSkyTextureSource;
      renderer.setSkyTextureSource = function (src) {
        if (src) activeSkySource = src;
        return origSetSkyTex(src);
      };
    }

    const applyDefaultTextures = loadWallTextures(renderer, config);
    const getDefaultWallImages = () => (typeof applyDefaultTextures.getDefaultWallImages === "function"
      ? applyDefaultTextures.getDefaultWallImages()
      : null);
    let baseSkySource = null;
    const brumeApi = typeof window.createH2Brume === "function"
      ? window.createH2Brume(renderer, config.spinWarp360 || config.brume360)
      : null;
    let brumePatchApi = null;
    function applyActiveSkyTexture() {
      const useCloud = Boolean(brumeApi && brumeApi.params && brumeApi.params.useCloudBw);
      const activeSource = useCloud ? brumeApi.getCloudBwCanvas() : baseSkySource;
      if (useCloud && renderer && renderer.state) {
        const sa = typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0;
        renderer.state.showSkySphere = sa > 0.001;
      }
      if (activeSource && typeof renderer.setSkyTextureSource === "function") {
        renderer.setSkyTextureSource(activeSource);
      }
      if (activeSource && brumePatchApi) {
        brumePatchApi.setSourceImage(activeSource, true);
      }
    }
    brumePatchApi = typeof window.createH2BrumePatch === "function"
      ? window.createH2BrumePatch(renderer, {
          initialCfg: config.brumePatch360,
          onRestoreHdSky: applyActiveSkyTexture
        })
      : null;
    const rippleApi = typeof window.createH2Ripple === "function"
      ? window.createH2Ripple(renderer, config.ripple360)
      : null;
    const colliderApi = typeof window.createH2Collider === "function"
      ? window.createH2Collider(renderer, walls, {
          getActiveWallSources: () => activeWallSources,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          showToast
        })
      : null;
    const skyRadiusVal = config.skySphere && typeof config.skySphere.radius === "number"
      ? config.skySphere.radius
      : 7.0;
    const bebeteApi = typeof window.createH2Bebete === "function"
      ? window.createH2Bebete(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal }, config.bebete || config.bebeteScene || {}))
      : null;
    const kaniApi = typeof window.createH2Kani === "function"
      ? window.createH2Kani(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal }, config.kani || {}))
      : null;
    const sauteurApi = typeof window.createH2Sauteur === "function"
      ? window.createH2Sauteur(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal }, config.sauteur || {}))
      : null;
    const poulpeApi = typeof window.createH2Poulpe === "function"
      ? window.createH2Poulpe(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal }, config.poulpe || {}))
      : null;
    const isUserMode = Boolean(config && config.export && config.export.userMode);
    const typoApi = typeof window.createH2Typo === "function"
      ? window.createH2Typo(renderer, config.room, Object.assign({}, config.typo || {}, { userMode: isUserMode }))
      : null;
    const getDefaultSkyImage = loadSkyTexture((img) => {
      baseSkySource = img;
      if (!brumeApi || !brumeApi.params || !brumeApi.params.useCloudBw) {
        applyActiveSkyTexture();
      } else if (brumePatchApi) {
        brumePatchApi.setSourceImage(brumeApi.getCloudBwCanvas(), false);
      }
    });
    function applyDefaultSkyTexture() {
      const defImg = getDefaultSkyImage();
      if (defImg) {
        baseSkySource = defImg;
        applyActiveSkyTexture();
      }
    }
    function setBaseSkySource(src) {
      if (src) baseSkySource = src;
    }
    if (brumeApi && brumeApi.params && brumeApi.params.useCloudBw) {
      applyActiveSkyTexture();
    }
    const videoPlayerApi = typeof window.initH2VideoPlayer === "function"
      ? window.initH2VideoPlayer({
          renderer,
          brume: brumeApi,
          setBaseSkySource,
          applyActiveSkyTexture,
          showToast
        })
      : null;
    const actionApi = typeof window.initH2Action === "function"
      ? window.initH2Action({
          canvas,
          camera,
          ripple: rippleApi,
          typo: typoApi,
          bebete: bebeteApi,
          config,
          renderer,
          videoPlayer: videoPlayerApi,
          fps: fpsApi,
          applyDefaultTextures,
          interactionCfg: config.interaction,
          onActionChange() {
            if (settingsApi) settingsApi.syncUi();
          },
          onDragStart(x, y) {
            if (colliderApi && colliderApi.isEditActive()) {
              colliderApi.onPointerDown(x, y, canvas, camera);
              return;
            }
            if (brumeApi) brumeApi.onPointerDown(x, y, canvas, camera);
            if (brumePatchApi) brumePatchApi.onPointerDown(x, y, canvas, camera);
            if (rippleApi) rippleApi.onPointerDown(x, y, canvas, camera);
            if (bebeteApi) bebeteApi.onPointerDown(x, y, canvas, camera);
            if (kaniApi) kaniApi.onPointerDown(x, y, canvas, camera);
            if (sauteurApi) sauteurApi.onPointerDown(x, y, canvas, camera);
            if (poulpeApi) poulpeApi.onPointerDown(x, y, canvas, camera);
            const goActive = actionApi && typeof actionApi.isGoModeActive === "function"
              ? actionApi.isGoModeActive()
              : Boolean(rippleApi && rippleApi.params && rippleApi.params.enabled);
            if (isUserMode && goActive && typoApi && typeof typoApi.onUserGoClick === "function") {
              typoApi.onUserGoClick(x, y, canvas, camera, walls);
            }
          },
          onDragMove(x, y) {
            if (colliderApi && colliderApi.isEditActive()) {
              colliderApi.onPointerMove(x, y, canvas, camera);
              return;
            }
            if (brumeApi) brumeApi.onPointerMove(x, y, canvas, camera);
            if (brumePatchApi) brumePatchApi.onPointerMove(x, y, canvas, camera);
            if (rippleApi) rippleApi.onPointerMove(x, y, canvas, camera);
            if (bebeteApi) bebeteApi.onPointerMove(x, y, canvas, camera);
            if (kaniApi) kaniApi.onPointerMove(x, y, canvas, camera);
            if (sauteurApi) sauteurApi.onPointerMove(x, y, canvas, camera);
            if (poulpeApi) poulpeApi.onPointerMove(x, y, canvas, camera);
          },
          onDragEnd() {
            if (colliderApi) colliderApi.onPointerUp();
            if (brumeApi) brumeApi.onPointerUp();
            if (brumePatchApi) brumePatchApi.onPointerUp();
            if (rippleApi) rippleApi.onPointerUp();
            if (bebeteApi) bebeteApi.onPointerUp();
            if (kaniApi) kaniApi.onPointerUp();
            if (sauteurApi) sauteurApi.onPointerUp();
            if (poulpeApi) poulpeApi.onPointerUp();
          },
          showToast
        })
      : null;
    if (actionApi) {
      camera.isInputBlocked = () => false;
      camera.isActionMode = () => actionApi.isActionActive();
      camera.isCameraLocked = () => actionApi.isLongPressDragging();
      if (settingsApi && typeof settingsApi.bindAction === "function") {
        settingsApi.bindAction(actionApi);
      }
    }
    const sevenMursApi = typeof window.initH2SevenMurs === "function"
      ? window.initH2SevenMurs({
          renderer,
          settings: settingsApi,
          defaultPackId: config.room && config.room.overlayPack ? config.room.overlayPack : "wire_green",
          showToast
        })
      : null;
    const libraryApi = typeof window.initH2Library === "function"
      ? window.initH2Library({
          config,
          renderer,
          brume: brumeApi,
          brumePatch: brumePatchApi,
          ripple: rippleApi,
          collider: colliderApi,
          bebete: bebeteApi,
          kani: kaniApi,
          sauteur: sauteurApi,
          poulpe: poulpeApi,
          typo: typoApi,
          settings: settingsApi,
          sevenMurs: sevenMursApi,
          videoPlayer: videoPlayerApi,
          applyDefaultTextures,
          applyDefaultSkyTexture,
          getDefaultSkyImage,
          getDefaultWallImages,
          setBaseSkySource,
          applyActiveSkyTexture,
          showToast
        })
      : null;

    const montageApi = typeof window.initH2Montage === "function"
      ? window.initH2Montage({
          renderer,
          library: libraryApi,
          videoPlayer: videoPlayerApi,
          brume: brumeApi,
          brumePatch: brumePatchApi,
          ripple: rippleApi,
          bebete: bebeteApi,
          kani: kaniApi,
          sauteur: sauteurApi,
          poulpe: poulpeApi,
          typo: typoApi,
          setBaseSkySource,
          applyActiveSkyTexture,
          showToast
        })
      : null;

    const upackExportApi = typeof window.initH2UpackExport === "function"
      ? window.initH2UpackExport({
          renderer,
          camera,
          montage: montageApi,
          library: libraryApi,
          videoPlayer: videoPlayerApi,
          applyActiveSkyTexture,
          stepFixed,
          setManualStep,
          showToast
        })
      : null;

    const viewPreviewApi = typeof window.initH2ViewPreview === "function"
      ? window.initH2ViewPreview({
          renderer,
          camera,
          upackExport: upackExportApi,
          showToast
        })
      : null;

    const backNavigationApi = typeof window.initH2BackNavigation === "function"
      ? window.initH2BackNavigation({
          camera,
          settings: settingsApi,
          library: libraryApi,
          montage: montageApi,
          action: actionApi,
          fullscreen: fullscreenApi,
          upackExport: upackExportApi,
          showToast
        })
      : null;

    if (typeof window.initH2TouchMenuGuard === "function") {
      window.initH2TouchMenuGuard([
        document.querySelector(".settings-body"),
        document.querySelector(".library-body"),
        document.getElementById("montage-scroll"),
        document.getElementById("quit-confirm-card")
      ]);
    }

    const interactions = [];
    let manualStepMode = false;

    function setManualStep(enabled) {
      manualStepMode = Boolean(enabled);
    }

    function stepFixed(dt) {
      const safeDt = Math.min(0.1, Math.max(0.0005, dt));
      camera.update(safeDt);
      if (colliderApi) colliderApi.step(safeDt);
      const skyVisible = Boolean(
        renderer && renderer.state &&
        renderer.state.skyAlpha > 0.001 &&
        !(typeof renderer.state.wallAlpha === "number" && renderer.state.wallAlpha >= 0.995)
      );
      if (skyVisible) {
        if (brumeApi) brumeApi.step(safeDt);
        if (brumePatchApi) brumePatchApi.step(safeDt);
        if (rippleApi) rippleApi.step(safeDt);
      }
      if (bebeteApi) bebeteApi.step(safeDt);
      if (kaniApi) kaniApi.step(safeDt);
      if (sauteurApi) sauteurApi.step(safeDt);
      if (poulpeApi) poulpeApi.step(safeDt);
      if (typoApi) typoApi.step(safeDt);
      if (montageApi) montageApi.step(safeDt);
      if (videoPlayerApi) videoPlayerApi.tick();
      if (montageApi && typeof montageApi.postTick === "function") montageApi.postTick();
      for (let i = 0; i < interactions.length; i++) {
        if (typeof interactions[i].update === "function") {
          interactions[i].update(safeDt, window.H2Studio);
        }
      }
      renderer.render(camera);
    }

    window.H2Studio = {
      config,
      walls,
      camera,
      renderer,
      engineId: renderer.engineId,
      engineLabel,
      fps: fpsApi,
      settings: settingsApi,
      sevenMurs: sevenMursApi,
      library: libraryApi,
      montage: montageApi,
      videoPlayer: videoPlayerApi,
      upackExport: upackExportApi,
      viewPreview: viewPreviewApi,
      spinWarp: brumeApi,
      brume: brumeApi,
      brumePatch: brumePatchApi,
      ripple: rippleApi,
      collider: colliderApi,
      bebete: bebeteApi,
      kani: kaniApi,
      sauteur: sauteurApi,
      poulpe: poulpeApi,
      typo: typoApi,
      action: actionApi,
      fullscreen: fullscreenApi,
      backNavigation: backNavigationApi,
      showToast,
      setManualStep,
      stepFixed,
      registerInteraction(mod) {
        if (!mod || typeof mod !== "object") return;
        interactions.push(mod);
        if (typeof mod.init === "function") mod.init(window.H2Studio);
        if (typeof mod.draw === "function") renderer.registerOverlayDrawer(mod.draw);
      }
    };

    if (backNavigationApi && typeof backNavigationApi.init === "function") {
      backNavigationApi.init();
    }
    if (backNavigationApi && viewPreviewApi && typeof backNavigationApi.registerHandler === "function") {
      backNavigationApi.registerHandler("view-preview", () => {
        if (viewPreviewApi.isOpen()) {
          viewPreviewApi.close();
          return true;
        }
        return false;
      }, 40);
    }

    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min(0.1, Math.max(0.001, (now - lastTime) / 1000.0));
      lastTime = now;
      if (!manualStepMode) {
        stepFixed(dt);
      }
      if (!manualStepMode && viewPreviewApi && typeof viewPreviewApi.tick === "function") {
        viewPreviewApi.tick(now);
      }
      if (actionApi && typeof actionApi.tick === "function") {
        actionApi.tick();
      }
      fpsApi.tick(now);
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    boot().catch((err) => {
      console.error("[H2Studio] Erreur au démarrage:", err);
      const msg = err && err.message ? err.message : String(err);
      showToast("Erreur démarrage : " + msg);
      const badge = document.getElementById("h2-fps-badge");
      if (badge) badge.textContent = "ERR: " + msg;
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
