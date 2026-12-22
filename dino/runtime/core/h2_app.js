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
      const resp = await fetch("config/scene_config.json", { cache: "no-store" });
      if (resp.ok) return await resp.json();
    } catch (_) {}
    return { room: {}, camera: {}, export: { engine: "webgl2", showFps: false }, interactions: [] };
  }

  function getExportVersion(config) {
    try {
      const v = (config && config.export && typeof config.export.version === "string"
        ? config.export.version
        : (window.__H2_CONFIG__ && window.__H2_CONFIG__.export && typeof window.__H2_CONFIG__.export.version === "string"
          ? window.__H2_CONFIG__.export.version
          : ""));
      return v.trim();
    } catch (_) {
      return "";
    }
  }

  function withExportVersion(url, config) {
    const clean = typeof url === "string" ? url.trim() : "";
    if (!clean) return "";
    if (/^(data:|blob:|https?:\/\/|\/\/)/i.test(clean) || /[?&]v=/.test(clean)) {
      return clean;
    }
    const ver = getExportVersion(config);
    if (!ver) return clean;
    return clean + (clean.indexOf("?") >= 0 ? "&" : "?") + "v=" + encodeURIComponent(ver);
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
    const hasManifest = Boolean(window.__H2_ASSETS_MANIFEST__ && typeof window.__H2_ASSETS_MANIFEST__.wallPaths === "object");
    const manifestWalls = (window.__H2_ASSETS_MANIFEST__ && window.__H2_ASSETS_MANIFEST__.wallPaths) || {};
    const style = config.room ? config.room.gabaritStyle : "";
    const ext = (style === "WIRE_GREEN" || style === "GAB2") ? "png" : "jpg";
    const defaultWallImages = new Array(window.H2Room.WALL_NAMES.length);
    window.H2Room.WALL_NAMES.forEach((wallName, idx) => {
      const src = embedded[wallName] || manifestWalls[wallName] || (hasManifest ? "" : ("assets/walls/" + wallName + "." + ext));
      if (!src) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        defaultWallImages[idx] = img;
        if (!renderer._fmBakedWallsActive && (!config.room || (!config.room.upackImageUrl && config.room.upackFromSky !== true))) {
          renderer.setWallTextureSource(idx, img);
        }
      };
      img.src = withExportVersion(src, config);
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

  function loadSkyTexture(onLoaded, config) {
    const hasManifestSky = Boolean(
      window.__H2_ASSETS_MANIFEST__ &&
      Object.prototype.hasOwnProperty.call(window.__H2_ASSETS_MANIFEST__, "skyPath")
    );
    const manifestSky = (window.__H2_ASSETS_MANIFEST__ && window.__H2_ASSETS_MANIFEST__.skyPath) || "";
    const src = window.__H2_SKY_TEXTURE__ || manifestSky || (hasManifestSky ? "" : "assets/sky_360.webp");
    if (!src) {
      return function getDefaultSkyImage() {
        return null;
      };
    }
    let defaultSkyImage = null;
    const img = new Image();
    img.decoding = "async";
    let retried = false;
    img.onload = () => {
      defaultSkyImage = img;
      if (typeof onLoaded === "function") onLoaded(img);
    };
    img.onerror = () => {
      if (!retried && src !== "assets/sky_360.webp" && !src.startsWith("data:")) {
        retried = true;
        img.src = withExportVersion("assets/sky_360.webp", config);
      }
    };
    img.src = withExportVersion(src, config);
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
      renderer.state.ridgeMode = (window.H2Room && typeof window.H2Room.resolveRidgeMode === "function")
        ? window.H2Room.resolveRidgeMode(config.room)
        : "front";
      renderer.state.ridgeAverage = renderer.state.ridgeMode === "average";
      renderer.setRidgeMode = function (mode) {
        const preset = window.H2Room && typeof window.H2Room.getRidgePreset === "function"
          ? window.H2Room.getRidgePreset(mode)
          : { id: "front", label: "Calé FRONT (252, 1452)", peakX: 252.0, peakY: 1452.0 };
        renderer.state.ridgeMode = preset.id;
        renderer.state.ridgeAverage = preset.id === "average";
        config.room = Object.assign({}, config.room || {}, {
          ridgeMode: preset.id,
          ridgeAverage: preset.id === "average",
          peakX: preset.peakX,
          peakY: preset.peakY
        });
        const rebuilt = window.H2Room.buildWalls(config.room);
        walls.splice(0, walls.length, ...rebuilt);
        if (typeof renderer.updateWallGeometry === "function") {
          renderer.updateWallGeometry(walls);
        }
        return preset;
      };
      renderer.setRidgeAverage = function (enabled) {
        return renderer.setRidgeMode(enabled ? "average" : "front");
      };
    }
    const engineLabel = fallbackFrom === "webgpu"
      ? "WebGPU → " + renderer.engineLabel
      : renderer.engineLabel;

    const isUserMode = Boolean(config && config.export && config.export.userMode);
    if (typeof document !== "undefined" && document.body) {
      document.body.classList.toggle("h2-user-mode", isUserMode);
    }
    const fpsApi = window.initH2Fps(showFpsDefault, engineLabel);
    if (fallbackFrom && !isUserMode) {
      showToast(fallbackFrom.toUpperCase() + " indisponible ici — repli vers " + renderer.engineLabel);
    }
    let settingsApi = null;
    let initialCamCfg = config.camera && typeof config.camera === "object"
      ? Object.assign({}, config.camera)
      : {};
    if (isUserMode && config && config.scenario && config.scenario.id === "chorale_dinos_carol_georgien") {
      const pos = Array.isArray(initialCamCfg.position) ? initialCamCfg.position : [0.0, 0.6, 0.0];
      if (Math.abs(Number(pos[0]) || 0.0) < 0.01 && Math.abs(Number(pos[2]) || 0.0) < 0.01) {
        initialCamCfg.position = [0.0, 0.62, 1.12];
        initialCamCfg.pitchDeg = -6.0;
      }
    }
    const camera = window.createH2Camera(canvas, initialCamCfg, () => {
      if (settingsApi) settingsApi.syncUi();
    });
    if (camera && typeof camera.setRoomBounds === "function") {
      camera.setRoomBounds(config.room);
    }
    const isMobileClient = Boolean(camera && camera.isMobile);

    const fullscreenApi = window.initH2Fullscreen(showToast);
    const skyCoordsApi = typeof window.initH2SkyCoordsHud === "function"
      ? window.initH2SkyCoordsHud(camera, renderer, walls, canvas, false, showToast)
      : null;
    settingsApi = window.initH2Settings(camera, renderer, fpsApi, showToast, fullscreenApi, skyCoordsApi);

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
      ? window.createH2Brume(renderer, Object.assign({ userMode: isUserMode }, config.spinWarp360 || config.brume360 || {}))
      : null;
    let brumePatchApi = null;
    let jellySphereApiRef = null;
    let archiComplementApiRef = null;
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
      if (archiComplementApiRef && typeof archiComplementApiRef.notifyDecorChanged === "function") {
        archiComplementApiRef.notifyDecorChanged();
      }
      if (activeSource && brumePatchApi) {
        brumePatchApi.setSourceImage(activeSource, true);
      }
      if (activeSource && jellySphereApiRef && typeof jellySphereApiRef.recaptureTextures === "function") {
        jellySphereApiRef.recaptureTextures();
      }
    }
    brumePatchApi = typeof window.createH2BrumePatch === "function"
      ? window.createH2BrumePatch(renderer, {
          initialCfg: Object.assign({ userMode: isUserMode }, config.brumePatch360 || {}),
          onRestoreHdSky: applyActiveSkyTexture
        })
      : null;
    const rippleApi = typeof window.createH2Ripple === "function"
      ? window.createH2Ripple(renderer, Object.assign({ userMode: isUserMode }, config.ripple360 || {}))
      : null;
    const colliderApi = typeof window.createH2Collider === "function"
      ? window.createH2Collider(renderer, walls, {
          getActiveWallSources: () => activeWallSources,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          showToast
        })
      : null;
    if (colliderApi && config.collider && typeof colliderApi.importState === "function") {
      colliderApi.importState(config.collider);
    }
    const eatMapApi = typeof window.createH2EatMap === "function"
      ? window.createH2EatMap(renderer, walls, {
          getActiveWallSources: () => activeWallSources,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          showToast
        })
      : null;
    const skyRadiusVal = config.skySphere && typeof config.skySphere.radius === "number"
      ? config.skySphere.radius
      : 7.0;
    const bebeteApi = typeof window.createH2Bebete === "function"
      ? window.createH2Bebete(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.bebete || config.bebeteScene || {}))
      : null;
    const kaniApi = typeof window.createH2Kani === "function"
      ? window.createH2Kani(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.kani || {}))
      : null;
    const sauteurApi = typeof window.createH2Sauteur === "function"
      ? window.createH2Sauteur(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.sauteur || {}), eatMapApi)
      : null;
    const poulpeApi = typeof window.createH2Poulpe === "function"
      ? window.createH2Poulpe(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.poulpe || {}))
      : null;
    const cousinTentacleApi = typeof window.createH2CousinTentacle === "function"
      ? window.createH2CousinTentacle(renderer, walls, {
          config,
          canvas,
          camera,
          radius: skyRadiusVal,
          userMode: isUserMode,
          initialCfg: config.cousinTentacle || {},
          showToast
        })
      : null;
    if (window.H2CreatureGeom && typeof window.H2CreatureGeom.setGlobalStyle === "function") {
      if (config && typeof config.renderStyle === "string" && config.renderStyle) {
        window.H2CreatureGeom.setGlobalStyle(config.renderStyle, false);
      } else if (!isUserMode && typeof window.H2CreatureGeom.loadStoredStyle === "function") {
        window.H2CreatureGeom.loadStoredStyle();
      } else {
        window.H2CreatureGeom.setGlobalStyle("fill", false);
      }
    }
    const fishSchoolApi = typeof window.createH2FishSchool === "function"
      ? window.createH2FishSchool(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.fishSchool || {}))
      : null;
    const walkerApi = typeof window.createH2Walker === "function"
      ? window.createH2Walker(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.walker || {}))
      : null;
    const walkingSquareApi = typeof window.createH2WalkingSquare === "function"
      ? window.createH2WalkingSquare(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.walkingSquare || {}))
      : null;
    const firemoji360Api = typeof window.createH2Firemoji360 === "function"
      ? window.createH2Firemoji360(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode }, config.firemoji360 || {}))
      : null;
    if (firemoji360Api && typeof firemoji360Api.setCamera === "function") {
      firemoji360Api.setCamera(camera, canvas);
    }
    if (settingsApi && typeof settingsApi.bindFiremoji === "function") {
      settingsApi.bindFiremoji(firemoji360Api);
    }
    if (camera) {
      camera.isEyeLockedToCenter = () => Boolean(
        firemoji360Api &&
        typeof firemoji360Api.isEnabled === "function" &&
        firemoji360Api.isEnabled() &&
        (typeof firemoji360Api.isCameraEyeLocked !== "function" || firemoji360Api.isCameraEyeLocked())
      );
    }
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
      if ((pendingUpackBake || (config.room && config.room.upackFromSky === true)) && !(config.room && config.room.upackImageUrl)) {
        bakeSkyToUpackWalls(img);
      }
      if (firemoji360Api && typeof firemoji360Api.onSkyImageReady === "function") {
        firemoji360Api.onSkyImageReady(img);
      }
    }, config);
    let pendingUpackBake = Boolean(config.room && config.room.upackFromSky === true && !(config.room && config.room.upackImageUrl));
    let videoPlayerApiRef = null;
    let mushroomsApiRef = null;
    let upackLoadToken = 0;
    let skyUrlLoadToken = 0;
    function syncMushroomsTextureSilently() {
      if (mushroomsApiRef && mushroomsApiRef.isEnabled() && mushroomsApiRef.params && mushroomsApiRef.params.colorMode === "texture") {
        mushroomsApiRef.recaptureTextureColors(true);
      }
      if (archiComplementApiRef && typeof archiComplementApiRef.notifyDecorChanged === "function") {
        archiComplementApiRef.notifyDecorChanged();
      }
    }
    function loadSkyImageUrl(url) {
      skyUrlLoadToken++;
      const tok = skyUrlLoadToken;
      const cleanUrl = typeof url === "string" ? url.trim() : "";
      if (!cleanUrl) return false;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        if (tok !== skyUrlLoadToken) return;
        baseSkySource = img;
        applyActiveSkyTexture();
        if (config.room && config.room.upackFromSky === true && !(config.room && config.room.upackImageUrl)) {
          bakeSkyToUpackWalls(img);
        } else {
          syncMushroomsTextureSilently();
        }
        if (firemoji360Api && typeof firemoji360Api.onSkyImageReady === "function") {
          firemoji360Api.onSkyImageReady(img);
        }
      };
      img.src = withExportVersion(cleanUrl, config);
      return true;
    }
    let baseUpackWallCanvases = null;
    let decorSwitchApi = null;
    function applySlicedUpackWalls(img) {
      const wallCanvases = window.H2Room.sliceUpackImageToWalls(img);
      if (!Array.isArray(wallCanvases) || wallCanvases.length === 0) return false;
      baseUpackWallCanvases = wallCanvases;
      if (decorSwitchApi && typeof decorSwitchApi.isAltActive === "function" && decorSwitchApi.isAltActive()) {
        return true;
      }
      if (videoPlayerApiRef && typeof videoPlayerApiRef.clearChannelVideo === "function") {
        videoPlayerApiRef.clearChannelVideo("packed");
      }
      for (let i = 0; i < wallCanvases.length; i++) {
        if (wallCanvases[i] && typeof renderer.setWallTextureSource === "function") {
          renderer.setWallTextureSource(i, wallCanvases[i]);
        }
      }
      syncMushroomsTextureSilently();
      return true;
    }
    function loadUpackImageToWalls(url, previewUrl) {
      upackLoadToken++;
      const tok = upackLoadToken;
      const cleanUrl = typeof url === "string" ? url.trim() : "";
      const cleanPreview = typeof previewUrl === "string" ? previewUrl.trim() : "";
      if (!cleanUrl || !window.H2Room || typeof window.H2Room.sliceUpackImageToWalls !== "function") {
        return false;
      }
      let hdLoaded = false;
      if (cleanPreview && cleanPreview !== cleanUrl) {
        const lowImg = new Image();
        lowImg.decoding = "async";
        try { lowImg.fetchPriority = "high"; } catch (_) {}
        lowImg.onload = () => {
          if (tok !== upackLoadToken || hdLoaded) return;
          applySlicedUpackWalls(lowImg);
        };
        lowImg.src = withExportVersion(cleanPreview, config);
      }
      const img = new Image();
      img.decoding = "async";
      try { img.fetchPriority = "high"; } catch (_) {}
      img.onload = () => {
        if (tok !== upackLoadToken) return;
        hdLoaded = true;
        applySlicedUpackWalls(img);
      };
      img.src = withExportVersion(cleanUrl, config);
      return true;
    }
    if (config.skySphere && typeof config.skySphere.skyImageUrl === "string" && config.skySphere.skyImageUrl.trim()) {
      loadSkyImageUrl(config.skySphere.skyImageUrl);
    }
    if (config.room && typeof config.room.upackImageUrl === "string" && config.room.upackImageUrl.trim()) {
      loadUpackImageToWalls(config.room.upackImageUrl, config.room.upackPreviewUrl);
    }
    function bakeSkyToUpackWalls(imgOverride) {
      const srcImg = imgOverride || baseSkySource || getDefaultSkyImage();
      if (!srcImg || !window.H2Room || typeof window.H2Room.bakeEquirectToWalls !== "function") {
        pendingUpackBake = true;
        return false;
      }
      const eye = (config.camera && Array.isArray(config.camera.position)) ? config.camera.position : [0.0, 0.6, 0.0];
      const bakeMaxDim = Math.max(256, Math.min(2048, Math.round(Number(config.room && config.room.skyBakeMaxDim) || 1024)));
      const wallCanvases = window.H2Room.bakeEquirectToWalls(srcImg, walls, eye, {
        maxWallDim: bakeMaxDim,
        seamJarBack: Boolean(config.skySphere && config.skySphere.seamJarBack),
        roomCfg: config.room
      });
      if (!Array.isArray(wallCanvases) || wallCanvases.length === 0) {
        return false;
      }
      if (videoPlayerApiRef && typeof videoPlayerApiRef.clearChannelVideo === "function") {
        videoPlayerApiRef.clearChannelVideo("packed");
      }
      for (let i = 0; i < wallCanvases.length; i++) {
        if (wallCanvases[i] && typeof renderer.setWallTextureSource === "function") {
          renderer.setWallTextureSource(i, wallCanvases[i]);
        }
      }
      pendingUpackBake = false;
      syncMushroomsTextureSilently();
      return true;
    }
    if (firemoji360Api && typeof firemoji360Api.setWallBakeHooks === "function") {
      let fmBakedSrc = null;
      const hasCustomUpackOnly = () => Boolean(
        config.room &&
        typeof config.room.upackImageUrl === "string" &&
        config.room.upackImageUrl.trim() &&
        config.skySphere &&
        config.skySphere.visible === false
      );
      firemoji360Api.setWallBakeHooks({
        bakeSkyToWalls() {
          if (hasCustomUpackOnly()) return true;
          const curSrc = baseSkySource || getDefaultSkyImage();
          if (curSrc && fmBakedSrc === curSrc && renderer._fmBakedWallsActive) return true;
          const ok = bakeSkyToUpackWalls(curSrc);
          if (ok && curSrc) {
            fmBakedSrc = curSrc;
            renderer._fmBakedWallsActive = true;
          }
          return ok;
        },
        restoreDefaultWalls() {
          fmBakedSrc = null;
          renderer._fmBakedWallsActive = false;
          if (config.room && typeof config.room.upackImageUrl === "string" && config.room.upackImageUrl.trim()) {
            loadUpackImageToWalls(config.room.upackImageUrl);
          } else if (typeof applyDefaultTextures === "function") {
            applyDefaultTextures();
          }
        }
      });
    }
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
    videoPlayerApiRef = videoPlayerApi;
    let actionApiRef = null;
    let libraryApiRef = null;
    const paintApi = typeof window.createH2Paint === "function"
      ? window.createH2Paint(renderer, walls, {
          config,
          canvas,
          camera,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          getActiveWallSources: () => activeWallSources,
          setBaseSkySource,
          applyActiveSkyTexture,
          getLibrary: () => libraryApiRef,
          getAction: () => actionApiRef,
          userMode: isUserMode,
          initialCfg: config.paint || {},
          showToast
        })
      : null;
    const furApi = typeof window.createH2Fur === "function"
      ? window.createH2Fur(renderer, walls, {
          config,
          canvas,
          camera,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          getActiveWallSources: () => activeWallSources,
          getAction: () => actionApiRef,
          radius: skyRadiusVal,
          userMode: isUserMode,
          initialCfg: config.fur || {},
          showToast
        })
      : null;
    const mushroomsApi = typeof window.createH2Mushrooms === "function"
      ? window.createH2Mushrooms(renderer, walls, {
          config,
          canvas,
          camera,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          getActiveWallSources: () => activeWallSources,
          getAction: () => actionApiRef,
          radius: skyRadiusVal,
          userMode: isUserMode,
          initialCfg: config.mushrooms || {},
          showToast
        })
      : null;
    mushroomsApiRef = mushroomsApi;
    const visualsApi = typeof window.createH2Visuals === "function"
      ? window.createH2Visuals({
          renderer,
          walls,
          camera,
          config,
          showToast
        })
      : null;
    const mesh3dApi = typeof window.createH2Mesh3D === "function"
      ? window.createH2Mesh3D(renderer, {
          config,
          userMode: isUserMode,
          initialCfg: config.mesh3d || {},
          showToast
        })
      : null;
    const asset3dApi = typeof window.createH2Asset3D === "function"
      ? window.createH2Asset3D(renderer, {
          config,
          userMode: isUserMode,
          initialCfg: config.asset3d || {},
          showToast
        })
      : null;
    const meshWalkerApi = typeof window.createH2MeshWalker === "function"
      ? window.createH2MeshWalker(renderer, walls, {
          camera,
          config,
          userMode: isUserMode,
          initialCfg: config.meshWalker || {},
          mesh3d: mesh3dApi,
          asset3d: asset3dApi,
          showToast
        })
      : null;
    const dinoChoirApi = typeof window.createH2DinoChoir === "function"
      ? window.createH2DinoChoir(renderer, {
          camera,
          mesh3d: mesh3dApi,
      asset3d: asset3dApi,
      meshWalker: meshWalkerApi,
          config,
          userMode: isUserMode,
          initialCfg: config.dinoChoir || {},
          showToast
        })
      : null;
    if (camera && dinoChoirApi) {
      camera.resolveAltTarget = (clientX, clientY, canvasEl) => (
        dinoChoirApi.isEnabled() && typeof dinoChoirApi.getAltWalkTarget === "function"
          ? dinoChoirApi.getAltWalkTarget(clientX, clientY, canvasEl, camera)
          : null
      );
      camera.getDefaultAltPivot = () => (
        dinoChoirApi.isEnabled() && typeof dinoChoirApi.getDefaultOrbitPivot === "function"
          ? dinoChoirApi.getDefaultOrbitPivot()
          : null
      );
    }
    const physCutoutApi = typeof window.createH2PhysCutout === "function"
      ? window.createH2PhysCutout(renderer, walls, {
          config,
          canvas,
          camera,
          collider: colliderApi,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          getActiveWallSources: () => activeWallSources,
          userMode: isUserMode,
          initialCfg: config.physCutout || {},
          showToast
        })
      : null;
    const jellySphereApi = typeof window.createH2JellySphere === "function"
      ? window.createH2JellySphere(renderer, walls, {
          config,
          canvas,
          camera,
          getActiveSkySource: () => activeSkySource || baseSkySource,
          getActiveWallSources: () => activeWallSources,
          userMode: isUserMode,
          initialCfg: config.jellySphereRing || {},
          showToast
        })
      : null;
    jellySphereApiRef = jellySphereApi;
    const bulles360Api = typeof window.createH2Bulles360 === "function"
      ? window.createH2Bulles360(renderer, walls, colliderApi, Object.assign({ radius: skyRadiusVal, userMode: isUserMode, config }, config.bulles360 || {}))
      : null;
    const imageGraphApi = typeof window.createH2ImageGraph === "function"
      ? window.createH2ImageGraph(renderer, {
          config,
          setBaseSkySource,
          applyActiveSkyTexture,
          ripple: rippleApi,
          userMode: isUserMode,
          initialCfg: config.imageGraph || {},
          showToast
        })
      : null;
    const videoGraphApi = typeof window.createH2VideoGraph === "function"
      ? window.createH2VideoGraph(renderer, {
          config,
          setBaseSkySource,
          applyActiveSkyTexture,
          userMode: isUserMode,
          initialCfg: config.videoGraph || {},
          showToast
        })
      : null;
    const tuyau3dApi = typeof window.createH2Tuyau3D === "function"
      ? window.createH2Tuyau3D(renderer, {
          config,
          userMode: isUserMode,
          initialCfg: config.tuyau3d || {},
          showToast
        })
      : null;
    const oceanKrakenApi = typeof window.createH2OceanKraken === "function"
      ? window.createH2OceanKraken(renderer, {
          camera,
          config,
          userMode: isUserMode,
          initialCfg: config.oceanKraken || {},
          showToast
        })
      : null;
    const publicSimApi = typeof window.createH2PublicSim === "function"
      ? window.createH2PublicSim(renderer, walls, {
          config,
          camera,
          canvas,
          getPoulpe: () => poulpeApi,
          userMode: isUserMode,
          initialCfg: config.publicSim || {},
          showToast
        })
      : null;
    const camPlaneApi = typeof window.createH2CamPlane === "function"
      ? window.createH2CamPlane(renderer, {
          camera,
          config,
          userMode: isUserMode,
          initialCfg: config.camPlane || {},
          showToast
        })
      : null;
    const droneProjectorApi = typeof window.createH2DroneProjector === "function"
      ? window.createH2DroneProjector(renderer, walls, {
          canvas,
          camera,
          config,
          getActiveWallSources: () => activeWallSources,
          getLibrary: () => libraryApiRef,
          getAction: () => actionApiRef,
          userMode: isUserMode,
          initialCfg: config.droneProjector || {},
          showToast
        })
      : null;
    const cameraRigApi = typeof window.createH2CameraRig === "function"
      ? window.createH2CameraRig({
          camera,
          config,
          userMode: isUserMode,
          initialCfg: config.cameraRig || {},
          showToast
        })
      : null;
    const courseDinoApi = typeof window.createH2CourseTopDown === "function"
      ? window.createH2CourseTopDown(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.courseDino || {},
          getBackNavigation: () => backNavigationApi,
          showToast
        })
      : null;
    const stratPickApi = typeof window.createH2StratPick === "function"
      ? window.createH2StratPick(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.stratPick || {},
          getBackNavigation: () => backNavigationApi,
          showToast
        })
      : null;
    const totalMapApi = typeof window.createH2TotalMap === "function"
      ? window.createH2TotalMap(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.totalMap || {},
          getBackNavigation: () => backNavigationApi,
          showToast
        })
      : null;
    const handSimApi = typeof window.createH2HandSim === "function"
      ? window.createH2HandSim(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.handSim || {},
          getBackNavigation: () => backNavigationApi,
          showToast
        })
      : null;
    const snakeArenaApi = typeof window.createH2SnakeArena === "function"
      ? window.createH2SnakeArena(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.snakeArena || {},
          getBackNavigation: () => backNavigationApi,
          showToast
        })
      : null;
    if (window.H2Events && config && config.eventRouting && typeof window.H2Events.importState === "function") {
      window.H2Events.importState(config.eventRouting, { persist: false });
    }
    const archiComplementApi = typeof window.initH2ArchiComplement === "function"
      ? window.initH2ArchiComplement({
          renderer,
          walls,
          config,
          userMode: isUserMode,
          getDecorImage: () => activeSkySource || baseSkySource || getDefaultSkyImage(),
          getDecorWalls: () => activeWallSources,
          showToast,
          onStateChange: () => {
            if (libraryApiRef && typeof libraryApiRef.syncActiveBadges === "function") {
              libraryApiRef.syncActiveBadges();
            }
            if (settingsApi && typeof settingsApi.syncUi === "function") {
              settingsApi.syncUi();
            }
            if (firemoji360Api && typeof firemoji360Api.notifyReliefChanged === "function") {
              firemoji360Api.notifyReliefChanged();
            }
          }
        })
      : null;
    archiComplementApiRef = archiComplementApi;
    if (settingsApi && typeof settingsApi.bindArchiComplement === "function") {
      settingsApi.bindArchiComplement(archiComplementApi);
    }
    if (firemoji360Api && typeof firemoji360Api.setArchiComplement === "function") {
      firemoji360Api.setArchiComplement(archiComplementApi);
    }
    if (firemoji360Api && typeof firemoji360Api.setMeshProviders === "function") {
      firemoji360Api.setMeshProviders(mesh3dApi, asset3dApi);
    }
    const mouchePterodactyleApi = typeof window.createH2MouchePterodactyle === "function"
      ? window.createH2MouchePterodactyle(renderer, walls, {
          camera,
          canvas,
          config,
          userMode: isUserMode,
          initialCfg: config.mouchePterodactyle || {},
          archiComplement: archiComplementApi,
          showToast
        })
      : null;
    if (firemoji360Api && typeof firemoji360Api.setMouchePterodactyle === "function") {
      firemoji360Api.setMouchePterodactyle(mouchePterodactyleApi);
    }
    let choirPortalApi = null;
    let traitBattleApi = null;
    let shiftManipHeld = false;
    let shiftManipDragging = false;
    let shiftManipHudEl = null;

    function isShiftManipKey(ev) {
      return ev && (ev.key === "Shift" || ev.code === "ShiftLeft" || ev.code === "ShiftRight");
    }

    function isMiniGameOverlayOpen() {
      return Boolean(window.H2MiniGameHost && typeof window.H2MiniGameHost.isAnyActive === "function" && window.H2MiniGameHost.isAnyActive());
    }

    function isMiniGameSceneBackdropOpen() {
      return Boolean(window.H2MiniGameHost && typeof window.H2MiniGameHost.isSceneBackdropActive === "function" && window.H2MiniGameHost.isSceneBackdropActive());
    }

    function shouldIgnoreShiftKey(ev) {
      if (isUserMode || isMiniGameOverlayOpen() || (courseDinoApi && courseDinoApi.isDrivingActive()) || (stratPickApi && (stratPickApi.isPlayingActive() || stratPickApi.isWallEditActive())) || (totalMapApi && (totalMapApi.isPlayingActive() || totalMapApi.isNodeEditActive())) || (handSimApi && handSimApi.isPlayingActive()) || (snakeArenaApi && snakeArenaApi.isPlayingActive())) return true;
      const overlays = ["settings-overlay", "h2-catalog-modal"];
      for (let i = 0; i < overlays.length; i++) {
        const el = document.getElementById(overlays[i]);
        if (el && el.classList.contains("open")) return true;
      }
      const t = ev && ev.target;
      if (t && t.isContentEditable) return true;
      if (t && t.tagName) {
        const tag = String(t.tagName).toUpperCase();
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      }
      return false;
    }

    function hasShiftManipTarget() {
      return Boolean(!isUserMode && window.H2Registry && typeof window.H2Registry.hasShiftManipulable === "function" && window.H2Registry.hasShiftManipulable());
    }

    function isShiftManipActive() {
      return Boolean(!isUserMode && (shiftManipDragging || (shiftManipHeld && hasShiftManipTarget())));
    }

    function updateShiftManipHud(customLabel) {
      if (isUserMode || typeof document === "undefined") return;
      const show = shiftManipHeld && hasShiftManipTarget();
      if (!show) {
        if (shiftManipHudEl) shiftManipHudEl.style.display = "none";
        return;
      }
      if (!shiftManipHudEl) {
        shiftManipHudEl = document.createElement("div");
        shiftManipHudEl.id = "h2-shift-manip-hud";
        shiftManipHudEl.style.cssText = [
          "position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2550;",
          "pointer-events:none;background:rgba(10,16,28,0.88);backdrop-filter:blur(10px);",
          "border:1px solid rgba(111,232,180,0.45);border-radius:999px;padding:6px 14px;",
          "color:#d6fced;font:12px/1.25 system-ui,-apple-system,sans-serif;white-space:nowrap;",
          "box-shadow:0 8px 24px rgba(0,0,0,0.45);"
        ].join("");
        document.body.appendChild(shiftManipHudEl);
      }
      shiftManipHudEl.textContent = customLabel
        ? ("⇧ Édition 3D · " + customLabel)
        : "⇧ Édition Modules 3D · Clic G : déplacer · Anneau / Clic D / Molette : taille · Dbl-clic : créer · Suppr : effacer";
      shiftManipHudEl.style.display = "block";
    }

    const isSceneLongPressTarget = (x, y) => Boolean(window.H2MiniGameHost && typeof window.H2MiniGameHost.hitTestAny === "function" && window.H2MiniGameHost.hitTestAny(x, y, canvas, camera));
    const handleSceneLongPress = (x, y) => Boolean(window.H2MiniGameHost && typeof window.H2MiniGameHost.handleLongPress === "function" && window.H2MiniGameHost.handleLongPress(x, y, canvas, camera));
    const handleSceneShortTap = (x, y) => Boolean(
      (mouchePterodactyleApi && mouchePterodactyleApi.isEnabled() && typeof mouchePterodactyleApi.onShortTap === "function" && mouchePterodactyleApi.onShortTap(x, y)) ||
      (window.H2MiniGameHost && typeof window.H2MiniGameHost.handleShortTap === "function" && window.H2MiniGameHost.handleShortTap(x, y, canvas, camera))
    );

    function handleSceneDragStart(x, y) {
      if (cousinTentacleApi && cousinTentacleApi.isPlaceModeActive()) {
        cousinTentacleApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (droneProjectorApi && droneProjectorApi.isAimActive()) {
        droneProjectorApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (colliderApi && colliderApi.isEditActive()) {
        colliderApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (eatMapApi && eatMapApi.isEditActive()) {
        eatMapApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (paintApi && paintApi.isDrawActive()) {
        paintApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (furApi && furApi.isDrawActive()) {
        furApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (mushroomsApi && mushroomsApi.isDrawActive()) {
        mushroomsApi.onPointerDown(x, y, canvas, camera);
        return;
      }
      if (physCutoutApi && physCutoutApi.isDrawActive()) {
        physCutoutApi.onPointerDown(x, y);
        return;
      }
      if (physCutoutApi && physCutoutApi.isEnabled() && physCutoutApi.onPointerDown(x, y)) {
        return;
      }
      if (jellySphereApi && jellySphereApi.isDrawActive()) {
        jellySphereApi.onPointerDown(x, y);
        return;
      }
      if (jellySphereApi && jellySphereApi.isEnabled() && jellySphereApi.onPointerDown(x, y)) {
        return;
      }
      if (brumeApi) brumeApi.onPointerDown(x, y, canvas, camera);
      if (brumePatchApi) brumePatchApi.onPointerDown(x, y, canvas, camera);
      if (rippleApi) rippleApi.onPointerDown(x, y, canvas, camera);
      if (bebeteApi) bebeteApi.onPointerDown(x, y, canvas, camera);
      if (kaniApi) kaniApi.onPointerDown(x, y, canvas, camera);
      if (sauteurApi) sauteurApi.onPointerDown(x, y, canvas, camera);
      if (poulpeApi) poulpeApi.onPointerDown(x, y, canvas, camera);
      if (bulles360Api) bulles360Api.onPointerDown(x, y, canvas, camera);
      if (cousinTentacleApi) cousinTentacleApi.onPointerDown(x, y, canvas, camera);
      if (fishSchoolApi) fishSchoolApi.onPointerDown(x, y, canvas, camera);
      if (walkerApi) walkerApi.onPointerDown(x, y, canvas, camera);
      if (walkingSquareApi) walkingSquareApi.onPointerDown(x, y, canvas, camera);
      if (furApi && furApi.isEnabled()) furApi.onHoverMove(x, y, canvas, camera);
      if (mushroomsApi && mushroomsApi.isEnabled()) mushroomsApi.onHoverMove(x, y, canvas, camera);
      if (publicSimApi && publicSimApi.isEnabled() && publicSimApi.params.allow3DClick) {
        publicSimApi.onPointerDown3D(x, y, canvas, camera);
      }
      if (choirPortalApi && choirPortalApi.isTransitioning()) {
        return;
      }
      if (choirPortalApi && choirPortalApi.isInChoir()) {
        if (choirPortalApi.onPointerDown(x, y, canvas, camera)) {
          return;
        }
      }
      if (dinoChoirApi && dinoChoirApi.isEnabled()) {
        dinoChoirApi.onPointerDown(x, y, canvas, camera);
      }
      if (meshWalkerApi && meshWalkerApi.isEnabled()) {
        meshWalkerApi.onPointerDown(x, y, canvas, camera);
      }
      if (window.H2Registry) window.H2Registry.dispatchPointerUnmanaged("onPointerDown", x, y, canvas, camera);
      const goActive = actionApiRef && typeof actionApiRef.isGoModeActive === "function"
        ? actionApiRef.isGoModeActive()
        : Boolean(rippleApi && rippleApi.params && rippleApi.params.enabled);
      if (isUserMode && goActive && typoApi && (!typoApi.params || typoApi.params.userOneShotOnGo !== false) && typeof typoApi.onUserGoClick === "function") {
        typoApi.onUserGoClick(x, y, canvas, camera, walls);
      }
    }

    function handleSceneDragMove(x, y) {
      if (colliderApi && colliderApi.isEditActive()) {
        colliderApi.onPointerMove(x, y, canvas, camera);
        return;
      }
      if (eatMapApi && eatMapApi.isEditActive()) {
        eatMapApi.onPointerMove(x, y, canvas, camera);
        return;
      }
      if (paintApi && paintApi.isDrawActive()) {
        paintApi.onPointerMove(x, y, canvas, camera);
        return;
      }
      if (furApi && furApi.isDrawActive()) {
        furApi.onPointerMove(x, y, canvas, camera);
        return;
      }
      if (mushroomsApi && mushroomsApi.isDrawActive()) {
        mushroomsApi.onPointerMove(x, y, canvas, camera);
        return;
      }
      if (physCutoutApi && physCutoutApi.isDrawActive()) {
        physCutoutApi.onPointerMove(x, y);
        return;
      }
      if (physCutoutApi && physCutoutApi.isEnabled() && physCutoutApi.onPointerMove(x, y)) {
        return;
      }
      if (jellySphereApi && jellySphereApi.isDrawActive()) {
        jellySphereApi.onPointerMove(x, y);
        return;
      }
      if (jellySphereApi && jellySphereApi.isEnabled() && jellySphereApi.onPointerMove(x, y)) {
        return;
      }
      if (brumeApi) brumeApi.onPointerMove(x, y, canvas, camera);
      if (brumePatchApi) brumePatchApi.onPointerMove(x, y, canvas, camera);
      if (rippleApi) rippleApi.onPointerMove(x, y, canvas, camera);
      if (bebeteApi) bebeteApi.onPointerMove(x, y, canvas, camera);
      if (kaniApi) kaniApi.onPointerMove(x, y, canvas, camera);
      if (sauteurApi) sauteurApi.onPointerMove(x, y, canvas, camera);
      if (poulpeApi) poulpeApi.onPointerMove(x, y, canvas, camera);
      if (bulles360Api) bulles360Api.onPointerMove(x, y, canvas, camera);
      if (cousinTentacleApi) cousinTentacleApi.onPointerMove(x, y, canvas, camera);
      if (fishSchoolApi) fishSchoolApi.onPointerMove(x, y, canvas, camera);
      if (walkerApi) walkerApi.onPointerMove(x, y, canvas, camera);
      if (walkingSquareApi) walkingSquareApi.onPointerMove(x, y, canvas, camera);
      if (furApi && furApi.isEnabled()) furApi.onHoverMove(x, y, canvas, camera);
      if (mushroomsApi && mushroomsApi.isEnabled()) mushroomsApi.onHoverMove(x, y, canvas, camera);
      if (publicSimApi && publicSimApi.isEnabled() && publicSimApi.params.allow3DClick) {
        publicSimApi.onPointerMove3D(x, y, canvas, camera);
      }
      if (window.H2Registry) window.H2Registry.dispatchPointerUnmanaged("onPointerMove", x, y, canvas, camera);
    }

    function handleSceneDragEnd() {
      if (colliderApi) colliderApi.onPointerUp();
      if (eatMapApi) eatMapApi.onPointerUp();
      if (paintApi) paintApi.onPointerUp();
      if (furApi) furApi.onPointerUp();
      if (mushroomsApi) mushroomsApi.onPointerUp();
      if (physCutoutApi) physCutoutApi.onPointerUp();
      if (jellySphereApi) jellySphereApi.onPointerUp();
      if (brumeApi) brumeApi.onPointerUp();
      if (brumePatchApi) brumePatchApi.onPointerUp();
      if (rippleApi) rippleApi.onPointerUp();
      if (bebeteApi) bebeteApi.onPointerUp();
      if (kaniApi) kaniApi.onPointerUp();
      if (sauteurApi) sauteurApi.onPointerUp();
      if (poulpeApi) poulpeApi.onPointerUp();
      if (bulles360Api) bulles360Api.onPointerUp();
      if (cousinTentacleApi) cousinTentacleApi.onPointerUp();
      if (fishSchoolApi) fishSchoolApi.onPointerUp();
      if (walkerApi) walkerApi.onPointerUp();
      if (walkingSquareApi) walkingSquareApi.onPointerUp();
      if (publicSimApi) publicSimApi.onPointerUp3D();
      if (window.H2Registry) window.H2Registry.dispatchPointerUnmanaged("onPointerUp");
    }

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
          isShiftManipActive: () => isShiftManipActive(),
          isOverlayBlocked: () => isMiniGameOverlayOpen(),
          isLongPressTarget: isSceneLongPressTarget,
          onLongPress: handleSceneLongPress,
          onShortTap: handleSceneShortTap,
          isForcedAction: () => Boolean((colliderApi && colliderApi.isEditActive()) || (eatMapApi && eatMapApi.isEditActive()) || (paintApi && paintApi.isDrawActive()) || (furApi && furApi.isDrawActive()) || (mushroomsApi && mushroomsApi.isDrawActive()) || (physCutoutApi && physCutoutApi.isDrawActive()) || (jellySphereApi && jellySphereApi.isDrawActive()) || (droneProjectorApi && droneProjectorApi.isAimActive()) || (cousinTentacleApi && cousinTentacleApi.isPlaceModeActive()) || (firemoji360Api && typeof firemoji360Api.isDragSteerActive === "function" && firemoji360Api.isDragSteerActive())),
          onActionChange() {
            if (settingsApi) settingsApi.syncUi();
          },
          onDragStart: handleSceneDragStart,
          onDragMove: handleSceneDragMove,
          onDragEnd: handleSceneDragEnd,
          showToast
        })
      : null;
    actionApiRef = actionApi;
    if (actionApi) {
      camera.isInputBlocked = () => isShiftManipActive() || isMiniGameOverlayOpen() || Boolean(traitBattleApi && traitBattleApi.capturesCanvasPointer()) || Boolean(mouchePterodactyleApi && mouchePterodactyleApi.capturesCanvasPointer()) || Boolean(courseDinoApi && courseDinoApi.capturesCanvasPointer()) || Boolean(stratPickApi && stratPickApi.capturesCanvasPointer()) || Boolean(totalMapApi && totalMapApi.capturesCanvasPointer()) || Boolean(handSimApi && handSimApi.capturesCanvasPointer()) || Boolean(snakeArenaApi && snakeArenaApi.capturesCanvasPointer());
      camera.isWheelBlocked = (ev) => Boolean(isMiniGameOverlayOpen() || (!isUserMode && ((ev && ev.shiftKey) || shiftManipHeld) && hasShiftManipTarget()));
      camera.isActionMode = () => actionApi.isActionActive();
      camera.isCameraLocked = () => actionApi.isLongPressDragging();
      if (settingsApi && typeof settingsApi.bindAction === "function") {
        settingsApi.bindAction(actionApi);
      }
    }

    if (!isUserMode && typeof window !== "undefined") {
      window.addEventListener("keydown", (ev) => {
        if (isShiftManipKey(ev)) {
          if (shouldIgnoreShiftKey(ev)) return;
          if (!shiftManipHeld) {
            shiftManipHeld = true;
            if (camera && typeof camera.cancelDrag === "function") camera.cancelDrag();
            if (window.H2Registry && typeof window.H2Registry.dispatchShiftKey === "function") {
              window.H2Registry.dispatchShiftKey(true);
            }
            updateShiftManipHud();
          }
          return;
        }
        if ((ev.key === "Delete" || ev.key === "Backspace") && isShiftManipActive()) {
          if (shouldIgnoreShiftKey(ev)) return;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftDelete === "function") {
            if (window.H2Registry.dispatchShiftDelete()) {
              ev.preventDefault();
            }
          }
        }
      }, true);

      window.addEventListener("keyup", (ev) => {
        if (isShiftManipKey(ev) && shiftManipHeld) {
          shiftManipHeld = false;
          shiftManipDragging = false;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftKey === "function") {
            window.H2Registry.dispatchShiftKey(false);
          }
          if (canvas) canvas.style.cursor = "";
          updateShiftManipHud();
        }
      }, true);

      window.addEventListener("blur", () => {
        if (shiftManipHeld || shiftManipDragging) {
          shiftManipHeld = false;
          shiftManipDragging = false;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftKey === "function") {
            window.H2Registry.dispatchShiftKey(false);
          }
          if (canvas) canvas.style.cursor = "";
          updateShiftManipHud();
        }
      });

      if (canvas) {
        canvas.addEventListener("mousedown", (ev) => {
          if (shouldIgnoreShiftKey(ev)) return;
          if (ev.shiftKey && !shiftManipHeld && hasShiftManipTarget()) {
            shiftManipHeld = true;
            if (window.H2Registry && typeof window.H2Registry.dispatchShiftKey === "function") {
              window.H2Registry.dispatchShiftKey(true);
            }
          }
          if (!isShiftManipActive()) return;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftDown === "function") {
            if (window.H2Registry.dispatchShiftDown(ev.clientX, ev.clientY, ev.button, canvas, camera, ev)) {
              shiftManipDragging = true;
              ev.preventDefault();
              ev.stopPropagation();
            }
          }
        }, true);

        canvas.addEventListener("dblclick", (ev) => {
          if (shouldIgnoreShiftKey(ev)) return;
          if (!(ev.shiftKey || shiftManipHeld) || !hasShiftManipTarget()) return;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftDblClick === "function") {
            if (window.H2Registry.dispatchShiftDblClick(ev.clientX, ev.clientY, canvas, camera, ev)) {
              ev.preventDefault();
            }
          }
        });

        canvas.addEventListener("wheel", (ev) => {
          if (shouldIgnoreShiftKey(ev)) return;
          if (!(ev.shiftKey || shiftManipHeld) || !hasShiftManipTarget()) return;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftWheel === "function") {
            if (window.H2Registry.dispatchShiftWheel(ev.clientX, ev.clientY, ev.deltaY, canvas, camera, ev)) {
              ev.preventDefault();
            }
          }
        }, { passive: false });
      }

      window.addEventListener("mousemove", (ev) => {
        if (shiftManipDragging) {
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftMove === "function") {
            window.H2Registry.dispatchShiftMove(ev.clientX, ev.clientY, canvas, camera, ev);
          }
          return;
        }
        if (!shiftManipHeld && ev.shiftKey && canvas && ev.target === canvas && !shouldIgnoreShiftKey(ev) && hasShiftManipTarget()) {
          shiftManipHeld = true;
          if (camera && typeof camera.cancelDrag === "function") camera.cancelDrag();
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftKey === "function") {
            window.H2Registry.dispatchShiftKey(true);
          }
          updateShiftManipHud();
        }
        if (isShiftManipActive() && canvas && ev.target === canvas) {
          const hov = window.H2Registry && typeof window.H2Registry.dispatchShiftHover === "function"
            ? window.H2Registry.dispatchShiftHover(ev.clientX, ev.clientY, canvas, camera)
            : null;
          canvas.style.cursor = hov && hov.cursor ? hov.cursor : "";
          updateShiftManipHud(hov && hov.label ? hov.label : "");
          return;
        }
        if (canvas && ev.target === canvas && cousinTentacleApi && cousinTentacleApi.isEnabled()) {
          cousinTentacleApi.onHoverMove(ev.clientX, ev.clientY, canvas, camera);
        }
      });

      window.addEventListener("mouseup", () => {
        if (shiftManipDragging) {
          shiftManipDragging = false;
          if (window.H2Registry && typeof window.H2Registry.dispatchShiftUp === "function") {
            window.H2Registry.dispatchShiftUp();
          }
          if (canvas) canvas.style.cursor = "";
        }
      });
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
          eatMap: eatMapApi,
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
    libraryApiRef = libraryApi;

    const segmentAiApi = (!isUserMode && typeof window.initH2SegmentAI === "function")
      ? window.initH2SegmentAI({
          renderer,
          camera,
          canvas,
          collider: colliderApi,
          eatMap: eatMapApi,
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
          dinoChoir: dinoChoirApi,
          setBaseSkySource,
          applyActiveSkyTexture,
          showToast
        })
      : (typeof window.initH2MontagePlayer === "function"
          ? window.initH2MontagePlayer({
              config,
              renderer,
              videoPlayer: videoPlayerApi,
              brume: brumeApi,
              ripple: rippleApi,
              bebete: bebeteApi,
              kani: kaniApi,
              sauteur: sauteurApi,
              poulpe: poulpeApi,
              typo: typoApi,
              dinoChoir: dinoChoirApi,
              showToast
            })
          : null);

    choirPortalApi = (
      typeof window.H2ChoirPortal === "object" &&
      typeof window.H2ChoirPortal.createChoirPortal === "function" &&
      config.firemoji360 &&
      config.firemoji360.choirPortal &&
      config.firemoji360.choirPortal.enabled
    )
      ? window.H2ChoirPortal.createChoirPortal({
          renderer,
          camera,
          canvas,
          walls,
          config,
          firemoji: firemoji360Api,
          mouchePtero: mouchePterodactyleApi,
          archiComplement: archiComplementApi,
          existingMesh3d: mesh3dApi,
          existingDinoChoir: dinoChoirApi,
          existingMontage: montageApi,
          showToast,
          userMode: isUserMode
        })
      : null;

    traitBattleApi = (
      typeof window.H2TraitBattle === "object" &&
      typeof window.H2TraitBattle.createTraitBattle === "function" &&
      config.firemoji360 &&
      config.firemoji360.enabled &&
      config.firemoji360.traitBattle &&
      config.firemoji360.traitBattle.enabled
    )
      ? window.H2TraitBattle.createTraitBattle({
          renderer,
          camera,
          canvas,
          walls,
          config,
          firemoji: firemoji360Api,
          showToast
        })
      : null;

    decorSwitchApi = (
      config.firemoji360 &&
      config.firemoji360.decorSwitch &&
      config.firemoji360.decorSwitch.enabled &&
      (
        (Array.isArray(config.firemoji360.decorSwitch.worlds) && config.firemoji360.decorSwitch.worlds.length > 0) ||
        Boolean(config.firemoji360.decorSwitch.altImageUrl)
      )
    )
      ? (function initDecorSwitchController() {
          const dsCfg = config.firemoji360.decorSwitch;
          const transDur = Math.max(0.25, Math.min(6.0, Number(dsCfg.transitionDurationSec) || 1.6));
          const transSoft = Math.max(0.02, Math.min(0.8, Number(dsCfg.transitionSoftness) || 0.22));
          const worlds = [];
          const LUMA_TRANSITION_POOL = ["luma_b", "luma_a", "luma_noise", "luma_radial", "luma_h", "luma_v"];
          let lastLumaType = "";
          let activeLumaType = "luma_noise";
          let activeLumaInvert = false;

          if (Array.isArray(dsCfg.worlds) && dsCfg.worlds.length > 0) {
            for (let i = 0; i < dsCfg.worlds.length; i++) {
              const w = dsCfg.worlds[i];
              if (!w || typeof w !== "object") continue;
              const isBase = Boolean(w.isBase) || (!w.imageUrl && i === 0);
              worlds.push({
                id: String(w.id || (isBase ? "base" : ("world_" + i))),
                label: String(w.label || (isBase ? "Salle d'origine" : ("Monde " + i))),
                accent: String(w.accent || (isBase ? "#58b882" : "#c084fc")),
                isBase,
                imageUrl: isBase ? "" : String(w.imageUrl || "").trim(),
                layout: String(w.layout || "auto").toLowerCase(),
                seamJarBack: w.seamJarBack !== undefined ? Boolean(w.seamJarBack) : true,
                yawDeg: Number.isFinite(Number(w.yawDeg)) ? Number(w.yawDeg) : null
              });
            }
          } else if (dsCfg.altImageUrl) {
            worlds.push({ id: "base", label: "Salle d'origine", accent: "#58b882", isBase: true, imageUrl: "", layout: "upack", seamJarBack: true, yawDeg: null });
            worlds.push({
              id: "alt",
              label: String(dsCfg.altLabel || "Nouveau monde"),
              accent: "#c084fc",
              isBase: false,
              imageUrl: String(dsCfg.altImageUrl || "").trim(),
              layout: String(dsCfg.altLayout || "auto").toLowerCase(),
              seamJarBack: dsCfg.seamJarBack !== undefined ? Boolean(dsCfg.seamJarBack) : true,
              yawDeg: Number.isFinite(Number(dsCfg.yawDeg)) ? Number(dsCfg.yawDeg) : null
            });
          }

          const worldWalls = new Array(worlds.length).fill(null);
          const worldWallsLow = new Array(worlds.length).fill(null);
          const worldImages = new Array(worlds.length).fill(null);
          let baseWallsLowCache = null;
          let baseWallsLowSrc = null;
          const worldLoading = new Array(worlds.length).fill(false);
          const transWallMaxDim = isMobileClient ? 192 : 640;

          function downscaleWallList(list, maxDim) {
            if (!Array.isArray(list) || typeof document === "undefined") return list;
            const out = new Array(list.length);
            for (let i = 0; i < list.length; i++) {
              const src = list[i];
              if (!src) { out[i] = null; continue; }
              const sw = src.width || src.naturalWidth || 0;
              const sh = src.height || src.naturalHeight || 0;
              if (sw <= 0 || sh <= 0 || Math.max(sw, sh) <= maxDim) {
                src._h2Static = true;
                out[i] = src;
                continue;
              }
              const r = maxDim / Math.max(sw, sh);
              const tw = Math.max(32, Math.round(sw * r));
              const th = Math.max(32, Math.round(sh * r));
              const c = document.createElement("canvas");
              c.width = tw;
              c.height = th;
              c._h2Static = true;
              const ctx = c.getContext ? c.getContext("2d") : null;
              if (ctx && typeof ctx.drawImage === "function") {
                ctx.drawImage(src, 0, 0, tw, th);
              }
              out[i] = c;
            }
            return out;
          }

          function getLowWallsForWorld(idx) {
            const w = worlds[idx];
            if (!w) return null;
            if (w.isBase) {
              if (baseUpackWallCanvases && baseWallsLowSrc !== baseUpackWallCanvases) {
                baseWallsLowSrc = baseUpackWallCanvases;
                baseWallsLowCache = downscaleWallList(baseUpackWallCanvases, transWallMaxDim);
              }
              return baseWallsLowCache;
            }
            if (!worldWallsLow[idx] && worldWalls[idx]) {
              worldWallsLow[idx] = downscaleWallList(worldWalls[idx], transWallMaxDim);
            }
            return worldWallsLow[idx];
          }
          let pendingWorldIdx = -1;
          let activeIndex = 0;
          let transEngine = null;
          let transState = {
            active: false,
            elapsed: 0,
            lastRenderElapsed: -1,
            fromWalls: null,
            toWalls: null,
            targetIdx: 0
          };
          let modalEl = null;
          let modalOpen = false;
          let escListener = null;
          let loadingBadgeEl = null;

          function ensureLoadingBadge() {
            if (loadingBadgeEl || typeof document === "undefined" || !document.body) return loadingBadgeEl;
            injectModalStyles();
            loadingBadgeEl = document.createElement("div");
            loadingBadgeEl.id = "h2-decor-loading";
            loadingBadgeEl.setAttribute("role", "status");
            loadingBadgeEl.setAttribute("aria-live", "polite");
            loadingBadgeEl.innerHTML = '<div class="h2-ds-loading-pill"><span class="h2-ds-spinner"></span><span class="h2-ds-loading-text">Chargement…</span></div>';
            document.body.appendChild(loadingBadgeEl);
            return loadingBadgeEl;
          }

          function showLoadingBadge(label) {
            const el = ensureLoadingBadge();
            if (!el) return;
            const txt = el.querySelector(".h2-ds-loading-text");
            if (txt) txt.textContent = label ? ("Chargement · " + label + "…") : "Chargement…";
            if (el.classList) el.classList.add("open");
          }

          function hideLoadingBadge() {
            if (loadingBadgeEl && loadingBadgeEl.classList) {
              loadingBadgeEl.classList.remove("open");
            }
          }

          function runAfterPaint(fn) {
            if (typeof requestAnimationFrame === "function") {
              requestAnimationFrame(() => setTimeout(fn, 16));
            } else {
              setTimeout(fn, 16);
            }
          }

          function getWallsForWorld(idx) {
            const w = worlds[idx];
            if (!w) return null;
            return w.isBase ? baseUpackWallCanvases : worldWalls[idx];
          }

          function applyWallCanvases(list, skipMushrooms) {
            if (!Array.isArray(list) || typeof renderer.setWallTextureSource !== "function") return;
            for (let i = 0; i < list.length; i++) {
              if (list[i]) renderer.setWallTextureSource(i, list[i]);
            }
            if (!skipMushrooms) syncMushroomsTextureSilently();
          }

          function ensureTransEngine() {
            if (!transEngine && typeof window.createH2MontageTransitions === "function") {
              try { transEngine = window.createH2MontageTransitions(); } catch (_) { transEngine = null; }
            }
            return transEngine;
          }

          function buildWallsFromImg(img, worldSpec) {
            if (!img || !window.H2Room) return null;
            const layoutMode = worldSpec ? worldSpec.layout : "auto";
            const useUpack = layoutMode === "upack" || (layoutMode === "auto" && img.naturalHeight >= img.naturalWidth * 0.95);
            if (useUpack && typeof window.H2Room.sliceUpackImageToWalls === "function") {
              return window.H2Room.sliceUpackImageToWalls(img);
            }
            if (typeof window.H2Room.bakeEquirectToWalls === "function") {
              const eye = (config.camera && Array.isArray(config.camera.position)) ? config.camera.position : [0.0, 0.6, 0.0];
              const maxDim = Math.max(256, Math.min(1280, Math.round(Number(config.room && config.room.skyBakeMaxDim) || (isMobileClient ? 768 : 1024))));
              const bakeOpts = {
                maxWallDim: maxDim,
                seamJarBack: worldSpec ? (worldSpec.seamJarBack !== false) : true,
                roomCfg: config.room
              };
              if (worldSpec && typeof worldSpec.yawDeg === "number" && Number.isFinite(worldSpec.yawDeg)) {
                bakeOpts.yawOffsetRad = (worldSpec.yawDeg * Math.PI) / 180.0;
              }
              return window.H2Room.bakeEquirectToWalls(img, walls, eye, bakeOpts);
            }
            return null;
          }

          function prefetchWorldImage(idx) {
            const w = worlds[idx];
            if (!w || w.isBase || !w.imageUrl || worldWalls[idx] || worldImages[idx] || worldLoading[idx]) return;
            worldLoading[idx] = true;
            const img = new Image();
            img.decoding = "async";
            img.crossOrigin = "anonymous";
            img.onload = () => {
              worldLoading[idx] = false;
              worldImages[idx] = img;
              if (pendingWorldIdx === idx) {
                pendingWorldIdx = -1;
                showLoadingBadge(w.label);
                runAfterPaint(() => {
                  try {
                    worldWalls[idx] = buildWallsFromImg(img, w);
                  } catch (_) {
                    worldWalls[idx] = null;
                  }
                  hideLoadingBadge();
                  if (worldWalls[idx]) {
                    startWorldTransition(idx);
                  }
                });
              }
            };
            img.onerror = () => {
              worldLoading[idx] = false;
              if (pendingWorldIdx === idx) {
                pendingWorldIdx = -1;
                hideLoadingBadge();
              }
              if (typeof showToast === "function") showToast("Décor introuvable (" + w.imageUrl + ")");
            };
            img.src = withExportVersion(w.imageUrl, config);
          }

          function preload() {
            for (let i = 0; i < worlds.length; i++) {
              if (!worlds[i].isBase) prefetchWorldImage(i);
            }
          }

          function startWorldTransition(targetIdx) {
            const wTarget = worlds[targetIdx];
            if (!wTarget) return false;
            const fromWalls = getWallsForWorld(activeIndex) || baseUpackWallCanvases;
            const toWalls = getWallsForWorld(targetIdx);
            if (!Array.isArray(fromWalls) || !Array.isArray(toWalls)) {
              if (Array.isArray(toWalls)) {
                activeIndex = targetIdx;
                applyWallCanvases(toWalls);
                syncModalActiveButtons();
              }
              return false;
            }
            const eng = ensureTransEngine();
            if (!eng || typeof eng.renderPackedWalls !== "function") {
              activeIndex = targetIdx;
              applyWallCanvases(toWalls);
              syncModalActiveButtons();
              return true;
            }
            const pool = LUMA_TRANSITION_POOL.filter((t) => t !== lastLumaType);
            activeLumaType = pool[Math.floor(Math.random() * pool.length)] || "luma_noise";
            lastLumaType = activeLumaType;
            activeLumaInvert = Math.random() < 0.5;
            transState = {
              active: true,
              elapsed: 0,
              lastRenderElapsed: -1,
              wallCursor: 0,
              fromWalls: getLowWallsForWorld(activeIndex) || fromWalls,
              toWalls: toWalls,
              toWallsLow: getLowWallsForWorld(targetIdx) || toWalls,
              targetIdx
            };
            activeIndex = targetIdx;
            syncModalActiveButtons();
            if (typeof showToast === "function") {
              showToast("Transition nuages → " + wTarget.label);
            }
            return true;
          }

          function selectWorld(idxOrId) {
            let targetIdx = -1;
            if (typeof idxOrId === "number" && Number.isFinite(idxOrId)) {
              targetIdx = Math.floor(idxOrId);
            } else if (typeof idxOrId === "string") {
              targetIdx = worlds.findIndex((w) => w.id === idxOrId);
            }
            if (targetIdx < 0 || targetIdx >= worlds.length) return false;
            closeModal();
            if (transState.active) return false;
            if (targetIdx === activeIndex) return false;
            let targetWalls = getWallsForWorld(targetIdx);
            if (!targetWalls && worldImages[targetIdx]) {
              const targetWorld = worlds[targetIdx];
              showLoadingBadge(targetWorld ? targetWorld.label : "");
              runAfterPaint(() => {
                try {
                  worldWalls[targetIdx] = buildWallsFromImg(worldImages[targetIdx], targetWorld);
                } catch (_) {
                  worldWalls[targetIdx] = null;
                }
                hideLoadingBadge();
                if (getWallsForWorld(targetIdx)) {
                  startWorldTransition(targetIdx);
                }
              });
              return true;
            }
            if (!targetWalls) {
              pendingWorldIdx = targetIdx;
              showLoadingBadge(worlds[targetIdx].label);
              prefetchWorldImage(targetIdx);
              return false;
            }
            return startWorldTransition(targetIdx);
          }

          function toggle() {
            if (worlds.length < 2) return false;
            return selectWorld((activeIndex + 1) % worlds.length);
          }

          function injectModalStyles() {
            if (typeof document === "undefined" || !document.head) return;
            if (document.getElementById("h2-decor-switch-styles")) return;
            const st = document.createElement("style");
            st.id = "h2-decor-switch-styles";
            st.textContent = [
              "#h2-decor-switch-modal{position:fixed;inset:0;z-index:2850;display:none;align-items:center;justify-content:center;background:rgba(6,10,24,0.68);backdrop-filter:blur(6px);padding:16px;}",
              "@media (pointer: coarse){#h2-decor-switch-modal{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(6,10,24,0.84);}}",
              "#h2-decor-switch-modal.open{display:flex;}",
              ".h2-ds-card{position:relative;isolation:isolate;width:min(350px,92vw);background:transparent;border:none;border-radius:0;padding:24px 20px 20px;color:var(--h2p-ink,#f6eed9);font-family:system-ui,-apple-system,sans-serif;text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px;filter:var(--h2p-shadow,drop-shadow(0 6px 0 rgba(7,9,22,0.78)) drop-shadow(0 16px 28px rgba(4,6,16,0.52)));}",
              ".h2-ds-card::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-panel,polygon(2.2% 3.5%,31% 0.6%,68% 1.8%,97.6% 0.8%,99.4% 28%,98.2% 72%,99.1% 96.4%,64% 98.8%,29% 97.4%,1.6% 99%,0.5% 66%,1.4% 29%));}",
              ".h2-ds-card::after{content:'';position:absolute;top:-7px;left:50%;transform:translateX(-50%) rotate(2.5deg);width:48px;height:14px;background:var(--h2p-tape,rgba(235,214,173,0.68));clip-path:var(--h2p-cut-tape,polygon(4% 12%,18% 4%,52% 9%,85% 2%,96% 16%,94% 52%,99% 86%,80% 94%,44% 90%,12% 97%,2% 84%,5% 48%));pointer-events:none;z-index:2;}",
              ".h2-ds-title{font-size:19px;font-weight:800;letter-spacing:-0.01em;color:var(--h2p-accent,#f6de78);margin:0;}",
              ".h2-ds-sub{font-size:14px;font-weight:700;color:var(--h2p-muted,#c9bfdf);margin:0 0 2px;}",
              ".h2-ds-list{display:flex;flex-direction:column;gap:8px;width:100%;margin-top:4px;}",
              ".h2-ds-btn{position:relative;isolation:isolate;appearance:none;background:transparent;border:none;border-radius:0;padding:11px 14px;font:800 13.5px system-ui,-apple-system,sans-serif;color:var(--h2p-ink,#f6eed9);cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;filter:var(--h2p-shadow-sm,drop-shadow(0 3px 0 rgba(7,9,22,0.72)));transition:transform 0.14s cubic-bezier(0.22,1.32,0.36,1),color 0.14s ease;}",
              ".h2-ds-btn::before{content:'';position:absolute;inset:0;z-index:-1;pointer-events:none;background-color:var(--h2p-btn-bg,#3b336b);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));transition:background-color 0.14s ease;}",
              ".h2-ds-btn:hover{transform:translateY(-1px) rotate(-0.6deg);}",
              ".h2-ds-btn:hover::before{background-color:var(--h2p-btn-hover,#4b4182);}",
              ".h2-ds-btn.is-active{color:var(--h2p-accent-ink,#1e1938);}",
              ".h2-ds-btn.is-active::before{background-color:var(--h2p-accent,#f6de78);}",
              ".h2-ds-btn-left{display:flex;align-items:center;gap:10px;}",
              ".h2-ds-dot{width:13px;height:13px;border-radius:50%;border:2px solid rgba(15,10,30,0.45);flex-shrink:0;}",
              ".h2-ds-check{font-size:13px;font-weight:900;opacity:0;}",
              ".h2-ds-btn.is-active .h2-ds-check{opacity:1;}",
              ".h2-ds-btn-cancel{justify-content:center;color:var(--h2p-muted,#c9bfdf);margin-top:4px;}",
              "#h2-decor-loading{position:fixed;inset:0;z-index:2900;display:none;align-items:center;justify-content:center;pointer-events:none;padding:16px;}",
              "#h2-decor-loading.open{display:flex;}",
              ".h2-ds-loading-pill{position:relative;isolation:isolate;display:flex;align-items:center;gap:10px;padding:12px 20px;color:var(--h2p-ink,#f6eed9);font:800 14px system-ui,-apple-system,sans-serif;letter-spacing:0.01em;filter:var(--h2p-shadow-sm,drop-shadow(0 4px 0 rgba(7,9,22,0.78)));}",
              ".h2-ds-loading-pill::before{content:'';position:absolute;inset:0;z-index:-1;background-color:var(--h2p-bg,#2a244f);background-image:var(--h2p-grain,none);clip-path:var(--h2p-cut-btn,polygon(6% 4%,49% 0.5%,94% 5%,99.5% 47%,93% 95%,52% 99%,5% 93%,0.5% 49%));}",
              ".h2-ds-spinner{width:14px;height:14px;border-radius:50%;border:2.5px solid rgba(246,222,120,0.28);border-top-color:var(--h2p-accent,#f6de78);animation:h2-ds-spin 0.7s linear infinite;flex-shrink:0;}",
              "@keyframes h2-ds-spin{to{transform:rotate(360deg);}}"
            ].join("\n");
            document.head.appendChild(st);
          }

          function syncModalActiveButtons() {
            if (!modalEl) return;
            const btns = modalEl.querySelectorAll("[data-ds-world-idx]");
            for (let i = 0; i < btns.length; i++) {
              const idx = Number(btns[i].getAttribute("data-ds-world-idx"));
              if (btns[i].classList) btns[i].classList.toggle("is-active", idx === activeIndex);
            }
          }

          function ensureModal() {
            if (modalEl || typeof document === "undefined" || !document.body) return modalEl;
            injectModalStyles();
            modalEl = document.createElement("div");
            modalEl.id = "h2-decor-switch-modal";
            modalEl.setAttribute("role", "dialog");
            modalEl.setAttribute("aria-modal", "true");
            const btnsHtml = worlds.map((w, idx) => (
              '<button type="button" class="h2-ds-btn" data-ds-world-idx="' + idx + '">' +
              '  <span class="h2-ds-btn-left">' +
              '    <span class="h2-ds-dot" style="background:' + w.accent + ';"></span>' +
              '    <span>' + w.label.replace(/</g, "&lt;") + '</span>' +
              '  </span>' +
              '  <span class="h2-ds-check">✓</span>' +
              '</button>'
            )).join("");
            modalEl.innerHTML = [
              '<div class="h2-ds-card">',
              '  <div class="h2-ds-title">Décor</div>',
              '  <p class="h2-ds-sub">Choisis un monde</p>',
              '  <div class="h2-ds-list">' + btnsHtml + '</div>',
              '  <button type="button" class="h2-ds-btn h2-ds-btn-cancel" data-ds-action="cancel">Annuler</button>',
              '</div>'
            ].join("");
            const wBtns = modalEl.querySelectorAll("[data-ds-world-idx]");
            for (let i = 0; i < wBtns.length; i++) {
              wBtns[i].addEventListener("click", (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                selectWorld(Number(wBtns[i].getAttribute("data-ds-world-idx")));
              });
            }
            const cancelBtn = modalEl.querySelector('[data-ds-action="cancel"]');
            if (cancelBtn) {
              cancelBtn.addEventListener("click", (ev) => {
                if (ev && ev.stopPropagation) ev.stopPropagation();
                closeModal();
              });
            }
            modalEl.addEventListener("click", (ev) => {
              if (ev && ev.target === modalEl) closeModal();
            });
            document.body.appendChild(modalEl);
            syncModalActiveButtons();
            return modalEl;
          }

          function openModal() {
            if (transState.active) return false;
            ensureModal();
            syncModalActiveButtons();
            if (modalEl && modalEl.classList) modalEl.classList.add("open");
            modalOpen = true;
            preload();
            if (typeof window !== "undefined" && typeof window.addEventListener === "function" && !escListener) {
              escListener = (ev) => {
                if (ev && ev.key === "Escape" && modalOpen) {
                  ev.preventDefault();
                  closeModal();
                }
              };
              window.addEventListener("keydown", escListener, true);
            }
            return true;
          }

          function closeModal() {
            modalOpen = false;
            if (modalEl && modalEl.classList) modalEl.classList.remove("open");
            if (typeof window !== "undefined" && typeof window.removeEventListener === "function" && escListener) {
              window.removeEventListener("keydown", escListener, true);
              escListener = null;
            }
          }

          function step(dt) {
            if (!transState.active) return;
            transState.elapsed += Math.max(0.004, Number(dt) || 0.016);
            const rawP = Math.max(0, Math.min(1, transState.elapsed / transDur));
            if (rawP >= 1.0) {
              applyWallCanvases(transState.toWalls);
              transState.active = false;
              transState.fromWalls = null;
              transState.toWalls = null;
              transState.toWallsLow = null;
              return;
            }
            const minStep = isMobileClient ? 0.032 : 0.020;
            if (transState.lastRenderElapsed >= 0 && (transState.elapsed - transState.lastRenderElapsed) < minStep) {
              return;
            }
            transState.lastRenderElapsed = transState.elapsed;
            const eased = rawP * rawP * (3 - 2 * rawP);
            const eng = ensureTransEngine();
            if (!eng) {
              applyWallCanvases(transState.toWalls);
              transState.active = false;
              return;
            }
            const batchIndices = isMobileClient
              ? [transState.wallCursor % 7, (transState.wallCursor + 1) % 7]
              : [0, 1, 2, 3, 4, 5, 6];
            if (isMobileClient) transState.wallCursor = (transState.wallCursor + 2) % 7;
            const tOpts = {
              mode: "luma",
              progress: eased,
              softness: transSoft,
              strength: 0.75,
              invert: activeLumaInvert,
              maxWallDim: transWallMaxDim,
              wallIndices: batchIndices,
              sourceA: { wallCanvases: transState.fromWalls },
              sourceB: { wallCanvases: transState.toWallsLow || transState.toWalls },
              expectA: true,
              expectB: true
            };
            if (activeLumaType === "luma_b") {
              tOpts.maskFrom = 1;
            } else if (activeLumaType === "luma_a") {
              tOpts.maskFrom = 2;
            } else {
              const maskId = activeLumaType === "luma_radial"
                ? "grad_radial"
                : (activeLumaType === "luma_h"
                  ? "grad_h"
                  : (activeLumaType === "luma_v" ? "grad_v" : "grad_noise"));
              const maskSrc = typeof eng.getProceduralMask === "function" ? eng.getProceduralMask(maskId) : null;
              tOpts.maskFrom = 0;
              tOpts.maskDesc = maskSrc ? { flatSource: maskSrc } : null;
            }
            const out = eng.renderPackedWalls(tOpts);
            if (Array.isArray(out) && typeof renderer.setWallTextureSource === "function") {
              for (let bi = 0; bi < batchIndices.length; bi++) {
                const wi = batchIndices[bi];
                if (out[wi]) renderer.setWallTextureSource(wi, out[wi]);
              }
            }
          }

          // Ne pas pré-baker les décors au démarrage : évite le freeze/lag juste après le lancement.
          // Les images sont préchargées en réseau à l'ouverture de la modale, et bakées à la demande.

          return {
            openModal,
            closeModal,
            selectWorld,
            toggle,
            preload,
            step,
            isAltActive: () => activeIndex !== 0,
            getState: () => ({
              activeIndex,
              activeWorldId: worlds[activeIndex] ? worlds[activeIndex].id : "base",
              activeAlt: activeIndex !== 0,
              worldsCount: worlds.length,
              transitioning: transState.active,
              modalOpen
            })
          };
        })()
      : null;

    const upackExportApi = typeof window.initH2UpackExport === "function"
      ? window.initH2UpackExport({
          renderer,
          camera,
          montage: montageApi,
          library: libraryApi,
          typo: typoApi,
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
          walls,
          config,
          action: actionApi,
          upackExport: upackExportApi,
          isOverlayBlocked: () => isMiniGameOverlayOpen(),
          isLongPressTarget: isSceneLongPressTarget,
          onLongPress: handleSceneLongPress,
          onShortTap: handleSceneShortTap,
          onDragStart: handleSceneDragStart,
          onDragMove: handleSceneDragMove,
          onDragEnd: handleSceneDragEnd,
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

    function stepFixed(dt, montageDtOverride) {
      const safeDt = Math.min(0.1, Math.max(0.0005, dt));
      const montageDt = typeof montageDtOverride === "number"
        ? Math.min(0.5, Math.max(0.0005, montageDtOverride))
        : safeDt;
      if (cameraRigApi) cameraRigApi.step(safeDt);
      if (courseDinoApi) courseDinoApi.step(safeDt);
      if (stratPickApi) stratPickApi.step(safeDt);
      if (totalMapApi) totalMapApi.step(safeDt);
      if (handSimApi) handSimApi.step(safeDt);
      if (snakeArenaApi) snakeArenaApi.step(safeDt);
      camera.update(safeDt);
      if (colliderApi) colliderApi.step(safeDt);
      if (eatMapApi) eatMapApi.step(safeDt);
      if (paintApi) paintApi.step(safeDt);
      if (furApi) furApi.step(safeDt);
      if (mushroomsApi) mushroomsApi.step(safeDt);
      const skyVisible = Boolean(
        renderer && renderer.state &&
        renderer.state.skyAlpha > 0.001 &&
        !(typeof renderer.state.wallAlpha === "number" && renderer.state.wallAlpha >= 0.995)
      );
      if (skyVisible) {
        if (brumeApi) brumeApi.step(safeDt);
        if (brumePatchApi) brumePatchApi.step(safeDt);
      }
      const wallsVisible = Boolean(renderer && renderer.state && renderer.state.wallAlpha > 0.001);
      const rippleTarget = (rippleApi && rippleApi.params && rippleApi.params.target) || "skysphere";
      const rippleVisible = rippleTarget === "upack"
        ? wallsVisible
        : (rippleTarget === "both" ? (skyVisible || wallsVisible) : skyVisible);
      if (rippleApi && (rippleVisible || !rippleApi.params || !rippleApi.params.enabled)) {
        rippleApi.step(safeDt);
      }
      if (bebeteApi && (!montageApi || typeof montageApi.isDrivingBebete !== "function" || !montageApi.isDrivingBebete())) {
        bebeteApi.step(safeDt);
      }
      if (kaniApi) kaniApi.step(safeDt);
      if (sauteurApi) sauteurApi.step(safeDt);
      if (poulpeApi) poulpeApi.step(safeDt);
      if (cousinTentacleApi) cousinTentacleApi.step(safeDt);
      if (fishSchoolApi) fishSchoolApi.step(safeDt);
      if (walkerApi) walkerApi.step(safeDt);
      if (walkingSquareApi) walkingSquareApi.step(safeDt);
      if (firemoji360Api) firemoji360Api.step(safeDt);
      if (mouchePterodactyleApi) mouchePterodactyleApi.step(safeDt);
      if (typoApi) typoApi.step(safeDt);
      if (visualsApi) visualsApi.step(safeDt);
      if (mesh3dApi) mesh3dApi.step(safeDt);
      if (asset3dApi) asset3dApi.step(safeDt);
      if (meshWalkerApi) meshWalkerApi.step(safeDt);
      if (physCutoutApi) physCutoutApi.step(safeDt);
      if (jellySphereApi) jellySphereApi.step(safeDt);
      if (bulles360Api) bulles360Api.step(safeDt);
      if (imageGraphApi) imageGraphApi.step(safeDt);
      if (videoGraphApi) videoGraphApi.step(safeDt);
      if (tuyau3dApi) tuyau3dApi.step(safeDt);
      if (oceanKrakenApi) oceanKrakenApi.step(safeDt);
      if (publicSimApi) publicSimApi.step(safeDt);
      if (camPlaneApi) camPlaneApi.step(safeDt);
      if (droneProjectorApi) droneProjectorApi.step(safeDt);
      if (window.H2Registry) window.H2Registry.stepUnmanaged(safeDt);
      if (montageApi) montageApi.step(montageDt);
      if (dinoChoirApi) dinoChoirApi.step(safeDt);
      if (window.H2AutomationCtrl && (!montageApi || typeof montageApi.isPlaying !== "function" || !montageApi.isPlaying())) {
        window.H2AutomationCtrl.step(safeDt);
      }
      if (videoPlayerApi) videoPlayerApi.tick();
      if (montageApi && typeof montageApi.postTick === "function") montageApi.postTick();
      for (let i = 0; i < interactions.length; i++) {
        if (typeof interactions[i].update === "function") {
          interactions[i].update(safeDt, window.H2Studio);
        }
      }
      if (choirPortalApi) choirPortalApi.step(safeDt);
      if (decorSwitchApi) decorSwitchApi.step(safeDt);
      if (traitBattleApi) traitBattleApi.step(safeDt);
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
      skyCoords: window.H2SkyCoords || null,
      skyCoordsHud: skyCoordsApi,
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
      eatMap: eatMapApi,
      segmentAi: segmentAiApi,
      archiComplement: archiComplementApi,
      paint: paintApi,
      fur: furApi,
      mushrooms: mushroomsApi,
      bebete: bebeteApi,
      kani: kaniApi,
      sauteur: sauteurApi,
      poulpe: poulpeApi,
      cousinTentacle: cousinTentacleApi,
      fishSchool: fishSchoolApi,
      walker: walkerApi,
      walkingSquare: walkingSquareApi,
      firemoji360: firemoji360Api,
      mouchePterodactyle: mouchePterodactyleApi,
      choirPortal: choirPortalApi,
      decorSwitch: decorSwitchApi,
      traitBattle: traitBattleApi,
      typo: typoApi,
      visuals: visualsApi,
      visualsStudio: null,
      mesh3d: mesh3dApi,
      asset3d: asset3dApi,
      meshWalker: meshWalkerApi,
      dinoChoir: dinoChoirApi,
      audio: window.H2AudioEngine || null,
      bakeSkyToUpackWalls,
      loadUpackImageToWalls,
      physCutout: physCutoutApi,
      jellySphereRing: jellySphereApi,
      bulles360: bulles360Api,
      imageGraph: imageGraphApi,
      videoGraph: videoGraphApi,
      tuyau3d: tuyau3dApi,
      oceanKraken: oceanKrakenApi,
      publicSim: publicSimApi,
      camPlane: camPlaneApi,
      droneProjector: droneProjectorApi,
      cameraRig: cameraRigApi,
      courseDino: courseDinoApi,
      stratPick: stratPickApi,
      totalMap: totalMapApi,
      handSim: handSimApi,
      snakeArena: snakeArenaApi,
      events: window.H2Events || null,
      registry: window.H2Registry || null,
      miniGames: window.H2MiniGameHost || null,
      rack: null,
      scenario: null,
      action: actionApi,
      fullscreen: fullscreenApi,
      backNavigation: backNavigationApi,
      showToast,
      focusCameraOnModule(api, label) {
        if (!api || typeof api.getFocusPoint !== "function" || typeof camera.focusPoint !== "function") {
          return false;
        }
        const pt = api.getFocusPoint();
        if (!pt) {
          showToast((label || "Module") + " : aucun élément à viser");
          return false;
        }
        camera.focusPoint(pt);
        showToast("Caméra centrée sur " + (label || "la créature"));
        return true;
      },
      setManualStep,
      stepFixed,
      registerInteraction(mod) {
        if (!mod || typeof mod !== "object") return;
        interactions.push(mod);
        if (typeof mod.init === "function") mod.init(window.H2Studio);
        if (typeof mod.draw === "function") renderer.registerOverlayDrawer(mod.draw);
      }
    };

    if (window.H2Registry) {
      if (rippleApi) {
        window.H2Registry.register({
          id: "ripple",
          label: "Ripple 360°",
          desc: "Ondes sphériques 3D sans couture sur la SkySphere ou le uPack.",
          category: "surface",
          tags: ["360°", "fluide", "interactif"],
          scriptFile: "modules/surface/h2_ripple.js",
          configKey: "ripple360",
          kbEstimate: 9,
          legacyEnabledId: "ripple-enabled",
          api: rippleApi,
          schema: [
            {
              key: "target",
              label: "Surface cible",
              type: "select",
              options: [
                { value: "skysphere", label: "SkySphere 360°" },
                { value: "upack", label: "uPack (7 murs 3D)" },
                { value: "both", label: "SkySphere + uPack" }
              ]
            },
            { key: "strength", label: "Amplitude", type: "range", min: 0.05, max: 1.5, step: 0.05 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.2, max: 4.0, step: 0.1 },
            { key: "frequency", label: "Fréquence", type: "range", min: 6, max: 60, step: 1 },
            { key: "autoRipples", label: "Auto-ondes", type: "boolean" }
          ]
        });
      }
      if (brumeApi) {
        window.H2Registry.register({
          id: "brume",
          label: "Brume / SpinWarp",
          desc: "Champ de vecteurs fluide Navier-Stokes sur la SkySphere 360°.",
          category: "surface",
          tags: ["360°", "fluide", "interactif"],
          scriptFile: "modules/surface/h2_brume.js",
          configKey: "spinWarp360",
          kbEstimate: 14,
          legacyEnabledId: "brume-enabled",
          api: brumeApi,
          schema: [
            { key: "distortionScale", label: "Torsion", type: "range", min: 0.02, max: 0.5, step: 0.01 },
            { key: "forcePower", label: "Force", type: "range", min: 0.2, max: 4.0, step: 0.1 },
            { key: "autoTurbulence", label: "Turbulence", type: "boolean" }
          ]
        });
      }
      if (brumePatchApi) {
        window.H2Registry.register({
          id: "brumePatch",
          label: "BrumePatch RGBA",
          desc: "Advection directe de texture sur la SkySphere avec régénération.",
          category: "surface",
          tags: ["360°", "fluide", "dessin"],
          scriptFile: "modules/surface/h2_brume_patch.js",
          configKey: "brumePatch360",
          kbEstimate: 16,
          legacyEnabledId: "patch-enabled",
          api: brumePatchApi,
          schema: [
            { key: "opacity", label: "Opacité", type: "range", min: 0.1, max: 1.0, step: 0.05 },
            { key: "regenRate", label: "Régénération", type: "range", min: 0.0, max: 1.0, step: 0.05 }
          ]
        });
      }
      if (bebeteApi) {
        window.H2Registry.register({
          id: "bebete",
          label: "Bébêtes (Lézards / Geko)",
          desc: "Créatures marcheuses sur les 7 murs ou la SkySphere 360°.",
          category: "living",
          tags: ["créature", "style", "7murs", "360°"],
          scriptFile: "modules/creatures/h2_bebete.js",
          configKey: "bebete",
          kbEstimate: 22,
          supportsStyle: true,
          legacyEnabledId: "bebete-enabled",
          api: bebeteApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 10, step: 1 },
            { key: "calmMode", label: "Comportement calme", type: "boolean" },
            { key: "speed", label: "Vitesse", type: "range", min: 0.1, max: 2.5, step: 0.05 },
            { key: "size", label: "Taille", type: "range", min: 0.3, max: 3.0, step: 0.05 },
            { key: "color", label: "Couleur", type: "color" }
          ]
        });
      }
      if (kaniApi) {
        window.H2Registry.register({
          id: "kani",
          label: "Kani 8 pattes (IK)",
          desc: "Crabe à cinématique inverse qui s'ancre sur le Pass Collider.",
          category: "living",
          tags: ["créature", "physique", "style"],
          scriptFile: "modules/creatures/h2_kani.js",
          configKey: "kani",
          kbEstimate: 18,
          supportsStyle: true,
          legacyEnabledId: "kani-enabled",
          api: kaniApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 6, step: 1 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.1, max: 2.0, step: 0.05 },
            { key: "color", label: "Couleur", type: "color" }
          ]
        });
      }
      if (poulpeApi) {
        window.H2Registry.register({
          id: "poulpe",
          label: "Poulpe (8 tentacules)",
          desc: "Nage glissée à inertie avec tentacules ondulants.",
          category: "living",
          tags: ["créature", "fluide", "style"],
          scriptFile: "modules/creatures/h2_poulpe.js",
          configKey: "poulpe",
          kbEstimate: 16,
          supportsStyle: true,
          legacyEnabledId: "poulpe-enabled",
          api: poulpeApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 4, step: 1 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.1, max: 2.0, step: 0.05 },
            { key: "color", label: "Couleur", type: "color" }
          ]
        });
      }
      if (cousinTentacleApi) {
        window.H2Registry.register({
          id: "cousinTentacle",
          label: "Tentacules à Poils (Cousin)",
          desc: "Tentacules articulés à base fixe inspirés de CousinCreature (patch-319b), avec gerbe de poils IK et manipulation Shift en 3D.",
          category: "living",
          tags: ["créature", "physique", "interactif", "patch"],
          scriptFile: "modules/creatures/h2_cousin_tentacle.js",
          configKey: "cousinTentacle",
          kbEstimate: 22,
          supportsStyle: true,
          api: cousinTentacleApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "bodyStyle", label: "Style corps", type: "select", options: [{ value: "outline", label: "Contour" }, { value: "filled", label: "Contour + Fond" }, { value: "solid", label: "Plein" }] },
            { key: "hairAttach", label: "Attache poils", type: "select", options: [{ value: "tip", label: "Pointe" }, { value: "body", label: "Corps" }, { value: "full", label: "Tout" }] },
            { key: "clickMode", label: "Mode Clic", type: "select", options: [{ value: "retracter", label: "Rétracter" }, { value: "impulsion", label: "Impulsion" }, { value: "attirer", label: "Attirer poils" }] },
            { key: "hoverRetract", label: "Rétract. survol", type: "boolean" },
            { key: "globalScale", label: "Taille globale", type: "range", min: 0.25, max: 3.0, step: 0.05 },
            { key: "globalSpeed", label: "Vitesse globale", type: "range", min: 0.1, max: 3.0, step: 0.05 },
            { key: "hairGravity", label: "Gravité poils", type: "range", min: -1.5, max: 1.5, step: 0.05 },
            { key: "hairTurbulence", label: "Turbulence", type: "range", min: 0.0, max: 2.5, step: 0.05 },
            { key: "bodyColor", label: "Coul. Corps", type: "color" },
            { key: "hairColor", label: "Coul. Poils", type: "color" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Manager",
              closeLabel: "Fermer Manager"
            },
            {
              label: "+ Créer tentacule",
              onClick(api) {
                if (api && typeof api.addTentacle === "function") api.addTentacle({});
              }
            },
            {
              label: "🎯 Placer au clic",
              onClick(api) {
                if (api && typeof api.setPlaceMode === "function") {
                  api.setPlaceMode(!api.isPlaceModeActive());
                  showToast("Cliquez sur un mur pour poser le tentacule");
                }
              }
            },
            {
              label: "Tout effacer",
              onClick(api) {
                if (api && typeof api.clearAll === "function") api.clearAll();
              }
            }
          ]
        });
      }
      if (sauteurApi) {
        window.H2Registry.register({
          id: "sauteur",
          label: "Sauteurs",
          desc: "Petits personnages bondissants avec gravité et rebonds Collider.",
          category: "living",
          tags: ["créature", "physique", "style"],
          scriptFile: "modules/creatures/h2_sauteur.js",
          configKey: "sauteur",
          kbEstimate: 12,
          supportsStyle: true,
          legacyEnabledId: "sauteur-enabled",
          api: sauteurApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 40, step: 1 },
            { key: "jumpPower", label: "Saut", type: "range", min: 0.3, max: 2.2, step: 0.05 },
            { key: "eatEatMap", label: "Casser EatMap", type: "boolean" },
            { key: "color", label: "Couleur", type: "color" }
          ]
        });
      }
      if (fishSchoolApi) {
        window.H2Registry.register({
          id: "fishSchool",
          label: "Banc de Poissons & Requins",
          desc: "Boids Sardines + Requins prédateurs avec évitement du Pass Collider.",
          category: "living",
          tags: ["créature", "physique", "style"],
          scriptFile: "modules/creatures/h2_fish_school.js",
          configKey: "fishSchool",
          kbEstimate: 14,
          supportsStyle: true,
          api: fishSchoolApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "sardineCount", label: "Sardines", type: "range", min: 10, max: 320, step: 5 },
            { key: "sharkCount", label: "Requins", type: "range", min: 0, max: 8, step: 1 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.3, max: 2.5, step: 0.05 },
            { key: "size", label: "Taille", type: "range", min: 0.4, max: 2.5, step: 0.05 },
            { key: "cohesion", label: "Cohésion", type: "range", min: 0.1, max: 2.0, step: 0.05 },
            { key: "sharkAggro", label: "Agressivité", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "clickMode", label: "Mode Clic", type: "select", options: [{ value: "nourrir", label: "Attirer sardines" }, { value: "effrayer", label: "Effrayer tout" }, { value: "requin", label: "Guider requins" }, { value: "autonome", label: "Autonome" }] },
            { key: "avoidColliders", label: "Éviter Collider", type: "boolean" },
            { key: "respawnSardines", label: "Respawn sardines", type: "boolean" },
            { key: "sardineColor", label: "Coul. Sardines", type: "color" },
            { key: "sharkColor", label: "Coul. Requins", type: "color" }
          ],
          actions: [
            {
              label: "Réinitialiser le banc",
              onClick(api) {
                if (api && typeof api.resetSchool === "function") api.resetSchool();
                showToast("Banc de poissons réinitialisé");
              }
            }
          ]
        });
      }
      if (walkerApi) {
        window.H2Registry.register({
          id: "walker",
          label: "Walker (4 Pattes)",
          desc: "Capsule sombre à yeux blancs portée par des jambes articulées suivant le pointeur.",
          category: "living",
          tags: ["créature", "interactif", "style"],
          scriptFile: "modules/creatures/h2_walker.js",
          configKey: "walker",
          kbEstimate: 10,
          supportsStyle: true,
          api: walkerApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 8, step: 1 },
            { key: "legCount", label: "Pattes", type: "range", min: 2, max: 8, step: 1 },
            { key: "size", label: "Taille", type: "range", min: 0.3, max: 3.0, step: 0.05 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "clickMode", label: "Mode Clic", type: "select", options: [{ value: "suivre", label: "Suivre le clic" }, { value: "autonome", label: "Autonome" }] },
            { key: "color", label: "Couleur", type: "color" },
            { key: "eyeColor", label: "Coul. Yeux", type: "color" }
          ],
          actions: [
            {
              label: "🎯 Focus caméra",
              onClick(api) {
                window.H2Studio.focusCameraOnModule(api, "Walker");
              }
            }
          ]
        });
      }
      if (mouchePterodactyleApi) {
        window.H2Registry.register({
          id: "mouchePterodactyle",
          label: "Mouche-Ptérodactyle (Drone 3D)",
          desc: "Drone hybride mouche-ptérodactyle pilotable à 1 doigt sur mobile (5 modes dans le menu Alien), détails archi harmonisés sans filaire et Sprites 3D à tendance face caméra avec raccords caméra.",
          category: "living",
          tags: ["créature", "3d", "caméra", "interactif", "7murs"],
          scriptFile: "modules/creatures/h2_mouche_pterodactyle.js",
          configKey: "mouchePterodactyle",
          kbEstimate: 28,
          supportsStyle: true,
          api: mouchePterodactyleApi,
          schema: [
            {
              key: "flightMode",
              label: "Pilotage 1 doigt",
              type: "select",
              options: [
                { value: "fps_stick_alt", label: "🎮 Stick FPS Alt (Haut/Bas = Pitch & Altitude)" },
                { value: "glide_steer", label: "🪁 Vol plané continu" },
                { value: "look_tap_fly", label: "👆 Regard 360° + Tap-Vol" },
                { value: "auto_roam", label: "🌀 Balade auto curieuse" },
                { value: "center", label: "🎯 Caméra centrale fixe" }
              ]
            },
            {
              key: "viewMode",
              label: "Cadrage caméra",
              type: "select",
              options: [
                { value: "tps", label: "🦖 TPS (derrière la créature)" },
                { value: "tps_cine", label: "🎬 TPS Ciné élastique" },
                { value: "fpv", label: "👀 FPV (yeux du drone)" }
              ]
            },
            {
              key: "speedTier",
              label: "Palier vitesse",
              type: "select",
              options: [
                { value: "slow", label: "🐢 Doux" },
                { value: "normal", label: "⚡ Normal" },
                { value: "fast", label: "🚀 Vif" }
              ]
            },
            { key: "stickSensitivity", label: "Sensibilité stick", type: "range", min: 0.3, max: 3.0, step: 0.05 },
            { key: "stickCurve", label: "Progressivité centre→bord", type: "range", min: 1.0, max: 3.0, step: 0.05 },
            { key: "stickRadiusPx", label: "Rayon stick (px)", type: "range", min: 36, max: 150, step: 2 },
            { key: "invertPitch", label: "Pitch avion (inverser Y)", type: "boolean" },
            { key: "wallCushion", label: "Coussin anti-murs", type: "boolean" },
            { key: "autoArchiDetails", label: "Détails archi harmonisés (sans filaire)", type: "boolean" },
            { key: "showSprites", label: "Sprites 3D face-caméra cliquables", type: "boolean" },
            { key: "cameraTendency", label: "Tendance face caméra", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "transitionDuration", label: "Durée raccord caméra (s)", type: "range", min: 0.25, max: 2.0, step: 0.05 },
            { key: "creatureScale", label: "Taille créature", type: "range", min: 0.4, max: 2.2, step: 0.05 },
            {
              key: "miniGameId",
              label: "Mini-jeu Portail",
              type: "select",
              options: [
                { value: "accordCarillon", label: "🔔 Accord Carillon" },
                { value: "atterrissageDino", label: "🦖 Atterrissage Dino" },
                { value: "sautGravite", label: "🪐 Saut Gravité" },
                { value: "braises", label: "🔥 Braises" },
                { value: "constellationsDino", label: "✨ Constellations" }
              ]
            },
            { key: "bodyColor", label: "Coul. Corps", type: "color" },
            { key: "wingColor", label: "Coul. Ailes & Crête", type: "color" },
            { key: "eyeColor", label: "Coul. Yeux facettes", type: "color" },
            { key: "soundEnabled", label: "Accords sonores Sprites", type: "boolean" }
          ],
          actions: [
            {
              label: "🎯 Recentrer le vol",
              onClick(api) {
                if (api && typeof api.resetDronePose === "function") api.resetDronePose();
                showToast("Mouche-Ptérodactyle recentrée");
              }
            },
            {
              label: "✨ Tester raccord Portail",
              onClick(api) {
                if (api && typeof api.triggerSpriteById === "function") api.triggerSpriteById("totem_echo");
              }
            }
          ]
        });
      }
      if (firemoji360Api) {
        window.H2Registry.register({
          id: "firemoji360",
          label: "FireMoji 360° (BioGen)",
          desc: "Écosystème multijoueur procédural C·F·G·H sur la Sphère 360° (Firebase RTDB adscft, compensation perspective 360°, audio Gamelan & mode Hôte N&B).",
          category: "living",
          tags: ["créature", "360", "interactif", "physique"],
          scriptFile: "modules/creatures/h2_firemoji360.js",
          configKey: "firemoji360",
          kbEstimate: 36,
          supportsStyle: true,
          api: firemoji360Api,
          schema: [
            {
              key: "cameraMode",
              label: "Caméra",
              type: "select",
              options: [
                { value: "center", label: "🎯 Cam centrale" },
                { value: "free", label: "🕊️ Cam libre (7 Murs)" },
                { value: "drone", label: "🛸 Drone 100% auto" },
                { value: "drone_tps", label: "🦎 Drone TPS (derrière)" },
                { value: "drone_crea", label: "🎬 Drone 100% créa" },
                { value: "drone_look", label: "🛸👀 Drone regard libre" }
              ]
            },
            {
              key: "skinMode",
              label: "Skin créatures",
              type: "select",
              options: [
                { value: "biogen", label: "BioGen (C · F · G · H)" },
                { value: "lizard", label: "Lézards Dinoscopiques" }
              ]
            },
            {
              key: "support",
              label: "Support lézards",
              type: "select",
              options: [
                { value: "scene", label: "7 Murs (Scène)" },
                { value: "sky", label: "Sphère 360°" }
              ]
            },
            { key: "avoidColliders", label: "Éviter les colliders", type: "toggle" },
            { key: "avoidOthers", label: "Éviter les autres bébêtes", type: "toggle" },
            {
              key: "compensation",
              label: "Compensation 360°",
              type: "select",
              options: [
                { value: "simple", label: "Simple (R / 1.28 m)" },
                { value: "exact", label: "Exacte (R / d_mur)" },
                { value: "sans", label: "Sans compensation" }
              ]
            },
            { key: "autoFollowCamera", label: "Suivi caméra au clic", type: "toggle" },
            { key: "size", label: "Taille", type: "range", min: 0.35, max: 3.0, step: 0.05 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.25, max: 3.0, step: 0.05 },
            { key: "radius", label: "Rayon sphère (m)", type: "range", min: 3.0, max: 11.0, step: 0.1 },
            {
              key: "renderStyle",
              label: "Style rendu",
              type: "select",
              options: [
                { value: "inherit", label: "Global" },
                { value: "fill", label: "Plein" },
                { value: "cutout", label: "Papier découpé" },
                { value: "doodle", label: "Doodle Trait" }
              ]
            },
            {
              key: "swingScale",
              label: "gamme",
              type: "select",
              options: [
                { value: "pelog_selisir", label: "Selisir" },
                { value: "slendro", label: "Sléndro" },
                { value: "pelog_tembung", label: "Tembung" },
                { value: "pelog_bem", label: "Bem" },
                { value: "georgian_g", label: "Géorgienne" },
                { value: "off", label: "Off" }
              ]
            },
            { key: "localDemoBots", label: "Bots démo (hors-ligne)", type: "range", min: 0, max: 12, step: 1 },
            { key: "showHud", label: "HUD FireMoji", type: "toggle" },
            { key: "showNames", label: "Étiquettes noms", type: "toggle" },
            { key: "showEuBot", label: "Bot local EU", type: "toggle" },
            { key: "audioEnabled", label: "Audio Gamelan", type: "toggle" },
            { key: "firebaseEnabled", label: "Sync Firebase RTDB", type: "toggle" }
          ],
          actions: [
            {
              label: "🎯 Focus bestiole",
              onClick(api) {
                if (api && typeof api.focusCamera === "function") api.focusCamera();
                else window.H2Studio.focusCameraOnModule(api, "FireMoji 360°");
              }
            },
            {
              label: "🎲 Tirer bestiole",
              onClick(api) {
                if (api && typeof api.reroll === "function") api.reroll();
              }
            },
            {
              label: "🎵 Swing Gamelan",
              onClick(api) {
                if (api && typeof api.triggerSwing === "function") api.triggerSwing();
              }
            }
          ]
        });
      }
      if (walkingSquareApi) {
        window.H2Registry.register({
          id: "walkingSquare",
          label: "Walking Squares",
          desc: "Carrés semi-transparents qui marchent par déformation de leurs sommets sans glissement.",
          category: "living",
          tags: ["créature", "style"],
          scriptFile: "modules/creatures/h2_walking_square.js",
          configKey: "walkingSquare",
          kbEstimate: 10,
          supportsStyle: true,
          api: walkingSquareApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "count", label: "Nombre", type: "range", min: 1, max: 20, step: 1 },
            { key: "size", label: "Taille", type: "range", min: 0.3, max: 3.0, step: 0.05 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            { key: "colorMode", label: "Couleurs", type: "select", options: [{ value: "palette", label: "Palette variée" }, { value: "uniform", label: "Couleur unie" }] },
            { key: "color", label: "Couleur", type: "color" },
            { key: "borderColor", label: "Contour", type: "color" },
            { key: "clickMode", label: "Mode Clic", type: "select", options: [{ value: "autonome", label: "Autonome" }, { value: "diriger", label: "Diriger" }, { value: "impulsion", label: "Boost au clic" }] }
          ],
          actions: [
            {
              label: "🎯 Focus caméra",
              onClick(api) {
                window.H2Studio.focusCameraOnModule(api, "Walking Squares");
              }
            }
          ]
        });
      }
      if (typoApi) {
        window.H2Registry.register({
          id: "typo",
          label: "Dinoscopique (Typo)",
          desc: "Effet typographique animé projeté sur les murs de la salle.",
          category: "typo",
          tags: ["média", "7murs"],
          scriptFile: "modules/media/h2_typo.js",
          configKey: "typo",
          kbEstimate: 15,
          legacyEnabledId: "typo-enabled",
          api: typoApi,
          schema: [
            { key: "duration", label: "Durée", type: "range", min: 1.5, max: 20.0, step: 0.5 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.05, max: 1.0, step: 0.05 },
            { key: "color", label: "Couleur", type: "color" }
          ]
        });
      }
      if (paintApi) {
        window.H2Registry.register({
          id: "paint",
          label: "Dessin & Retouche 3D",
          desc: "Atelier main levée sur SkySphere 360° et 7 Murs (pinceau, floutage, tampon, doigt, sauvegarde textures).",
          category: "tools",
          tags: ["dessin", "360°", "7murs"],
          scriptFile: "modules/surface/h2_paint.js",
          configKey: "paint",
          kbEstimate: 26,
          api: paintApi,
          schema: [
            { key: "target", label: "Surface", type: "select", options: [{ value: "sky", label: "SkySphere 360°" }, { value: "walls", label: "7 Murs uPack" }] },
            { key: "tool", label: "Outil", type: "select", options: [{ value: "brush", label: "Pinceau" }, { value: "doodle", label: "Feutre Doodle" }, { value: "spray", label: "Aérographe" }, { value: "blur", label: "Floutage" }, { value: "smudge", label: "Doigt / Étaler" }, { value: "clone", label: "Tampon" }, { value: "eraser", label: "Gomme (Original)" }, { value: "eyedropper", label: "Pipette" }, { value: "hand", label: "Caméra" }] },
            { key: "size", label: "Taille", type: "range", min: 4, max: 160, step: 1 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.05, max: 1.0, step: 0.05 },
            { key: "hardness", label: "Dureté", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "strength", label: "Intensité Flou/Doigt", type: "range", min: 0.1, max: 1.0, step: 0.05 },
            { key: "color", label: "Couleur", type: "color" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir fenêtre Dessin",
              closeLabel: "Fermer fenêtre Dessin"
            },
            {
              label: "Télécharger texture",
              onClick(api) {
                if (api && typeof api.downloadTexture === "function") api.downloadTexture();
              }
            },
            {
              label: "Ajouter à la Librairie",
              onClick(api) {
                if (api && typeof api.saveToLibrary === "function") api.saveToLibrary();
              }
            },
            {
              label: "Sauver dans Projet",
              onClick(api) {
                if (api && typeof api.saveToProject === "function") api.saveToProject();
              }
            }
          ]
        });
      }
      if (furApi) {
        window.H2Registry.register({
          id: "fur",
          label: "Pelage & Poils 3D",
          desc: "Peinture de poils 3D interactifs sur 7 Murs et SkySphere 360° (classique, IK articulé, bouclé, plume, ruban, épine).",
          category: "surface",
          tags: ["dessin", "physique", "interactif", "3D"],
          scriptFile: "modules/surface/h2_fur.js",
          configKey: "fur",
          kbEstimate: 28,
          supportsStyle: true,
          api: furApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "hairType", label: "Type de poils", type: "select", options: [{ value: "classic", label: "Souple" }, { value: "ik", label: "Poil IK (articulé)" }, { value: "curly", label: "Bouclé" }, { value: "feather", label: "Plume" }, { value: "ribbon", label: "Ruban" }, { value: "spine", label: "Épine" }] },
            { key: "ikBehavior", label: "Comportement IK", type: "select", options: [{ value: "attract", label: "Curieux (attiré)" }, { value: "repel", label: "Fuyant (esquive)" }, { value: "crawl", label: "Rampant (cils)" }] },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "tool", label: "Outil", type: "select", options: [{ value: "paint", label: "Peindre" }, { value: "comb", label: "Peigner" }, { value: "erase", label: "Raser" }, { value: "hand", label: "Caméra" }] },
            { key: "brushRadius", label: "Rayon pinceau", type: "range", min: 0.04, max: 0.85, step: 0.02 },
            { key: "density", label: "Densité", type: "range", min: 1, max: 60, step: 1 },
            { key: "hairLength", label: "Longueur", type: "range", min: 0.04, max: 0.90, step: 0.02 },
            { key: "thickness", label: "Épaisseur", type: "range", min: 0.3, max: 3.0, step: 0.1 },
            { key: "colorMode", label: "Mode couleur", type: "select", options: [{ value: "texture", label: "Texture surface" }, { value: "custom", label: "Couleur unie" }, { value: "gradient", label: "Dégradé racine→pointe" }, { value: "rainbow", label: "Irisé" }] },
            { key: "customColor", label: "Couleur racine", type: "color" },
            { key: "tipColor", label: "Couleur pointe", type: "color" },
            { key: "windStrength", label: "Force du vent", type: "range", min: 0.0, max: 2.0, step: 0.05 },
            { key: "windSpeed", label: "Vitesse du vent", type: "range", min: 0.0, max: 8.0, step: 0.1 },
            { key: "gravityDroop", label: "Gravité", type: "range", min: -0.5, max: 1.5, step: 0.05 },
            { key: "curliness", label: "Bouclage", type: "range", min: 0.2, max: 2.5, step: 0.1 },
            { key: "rootFixed", label: "Racines fixes", type: "boolean" },
            { key: "cursorInteraction", label: "Interaction curseur", type: "boolean" },
            { key: "cursorRadius", label: "Rayon caresse", type: "range", min: 0.08, max: 1.5, step: 0.02 },
            { key: "cursorPushStrength", label: "Force caresse", type: "range", min: 0.0, max: 3.0, step: 0.05 },
            { key: "userCanPaint", label: "Peinture en Web User", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir fenêtre Pelage",
              closeLabel: "Fermer fenêtre Pelage"
            },
            {
              label: "Couvrir la surface",
              onClick(api) {
                if (api && typeof api.coverSurface === "function") api.coverSurface(900);
              }
            },
            {
              label: "Recapturer couleurs texture",
              onClick(api) {
                if (api && typeof api.recaptureTextureColors === "function") api.recaptureTextureColors();
              }
            },
            {
              label: "Tout raser",
              onClick(api) {
                if (api && typeof api.clearFur === "function") api.clearFur(true);
              }
            }
          ]
        });
      }
      if (mushroomsApi) {
        window.H2Registry.register({
          id: "mushrooms",
          label: "Champignons Biolum 3D",
          desc: "Peinture de champignons bioluminescents 3D d'après la texture (7 Murs et SkySphere 360°) avec option Shader Bioluminescent.",
          category: "surface",
          tags: ["dessin", "organique", "interactif", "3D", "texture"],
          scriptFile: "modules/surface/h2_mushrooms.js",
          configKey: "mushrooms",
          kbEstimate: 30,
          supportsStyle: true,
          api: mushroomsApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "scene", label: "7 Murs" }, { value: "sky", label: "SkySphere 360°" }] },
            { key: "species", label: "Espèce", type: "select", options: [{ value: "mycena", label: "Mycène" }, { value: "parasol", label: "Ombrelle" }, { value: "bell", label: "Clochette" }, { value: "shelf", label: "Polypore" }, { value: "coral", label: "Corail" }, { value: "cluster", label: "Bouquet" }] },
            { key: "biolumShader", label: "✨ Shader Bioluminescent", type: "boolean" },
            { key: "shaderIntensity", label: "Éclat Shader", type: "range", min: 0.2, max: 2.4, step: 0.05 },
            { key: "shaderBloom", label: "Bloom Halo", type: "range", min: 0.0, max: 2.0, step: 0.05 },
            { key: "shaderChroma", label: "Iridescence Shader", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "renderStyle", label: "Style rendu", type: "select", options: [{ value: "inherit", label: "Global" }, { value: "fill", label: "Plein" }, { value: "cutout", label: "Papier découpé" }, { value: "doodle", label: "Doodle Trait" }] },
            { key: "tool", label: "Outil", type: "select", options: [{ value: "paint", label: "Peindre" }, { value: "grow", label: "Pousser" }, { value: "erase", label: "Cueillir" }, { value: "hand", label: "Caméra" }] },
            { key: "brushRadius", label: "Rayon pinceau", type: "range", min: 0.04, max: 0.85, step: 0.02 },
            { key: "density", label: "Densité", type: "range", min: 1, max: 30, step: 1 },
            { key: "size", label: "Taille", type: "range", min: 0.04, max: 0.65, step: 0.01 },
            { key: "glowIntensity", label: "Intensité Glow", type: "range", min: 0.1, max: 2.5, step: 0.05 },
            { key: "pulseSpeed", label: "Vitesse pulsation", type: "range", min: 0.0, max: 5.0, step: 0.1 },
            { key: "sporeRate", label: "Taux de spores", type: "range", min: 0.0, max: 2.0, step: 0.05 },
            { key: "swayStrength", label: "Ondulation", type: "range", min: 0.0, max: 1.5, step: 0.05 },
            { key: "colorMode", label: "Mode couleur", type: "select", options: [{ value: "texture", label: "Texture (auto biolum)" }, { value: "custom", label: "Couleur unie" }, { value: "duo", label: "Duo Chapeau + Glow" }, { value: "spectral", label: "Spectral" }] },
            { key: "customColor", label: "Couleur chapeau", type: "color" },
            { key: "glowColor", label: "Couleur biolum", type: "color" },
            { key: "textureScaleMod", label: "Modulation texture", type: "boolean" },
            { key: "cursorInteraction", label: "Interaction curseur", type: "boolean" },
            { key: "cursorRadius", label: "Rayon caresse", type: "range", min: 0.08, max: 1.5, step: 0.02 },
            { key: "cursorPushStrength", label: "Force caresse", type: "range", min: 0.0, max: 3.0, step: 0.05 },
            { key: "userCanPaint", label: "Peinture en Web User", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir fenêtre Champignons",
              closeLabel: "Fermer fenêtre Champignons"
            },
            {
              label: "Couvrir la surface",
              onClick(api) {
                if (api && typeof api.coverSurface === "function") api.coverSurface(280);
              }
            },
            {
              label: "Onde bioluminescente",
              onClick(api) {
                if (api && typeof api.triggerBiolumWave === "function") api.triggerBiolumWave([0, 0.6, 0], 1.6);
              }
            },
            {
              label: "Recapturer couleurs texture",
              onClick(api) {
                if (api && typeof api.recaptureTextureColors === "function") api.recaptureTextureColors();
              }
            },
            {
              label: "Tout cueillir",
              onClick(api) {
                if (api && typeof api.clearMushrooms === "function") api.clearMushrooms(true);
              }
            }
          ]
        });
      }
      if (visualsApi) {
        window.H2Registry.register({
          id: "visuals",
          label: "Studio Visuels (Sprites & Vectoriel)",
          desc: "Spritesheets, dessins vectoriels multi-calques et animations keyframes projetés sur les 7 Murs ou la SkySphere 360°.",
          category: "tools",
          hiddenInCatalog: true,
          tags: ["média", "360°", "7murs"],
          scriptFile: "modules/media/h2_visuals.js",
          configKey: "visuals",
          kbEstimate: 18,
          api: visualsApi,
          schema: [
            { key: "globalSpeed", label: "Vitesse globale", type: "range", min: 0.1, max: 3.0, step: 0.05 },
            { key: "globalOpacity", label: "Opacité globale", type: "range", min: 0.05, max: 1.0, step: 0.05 }
          ],
          actions: [
            {
              label: "Ouvrir Studio Visuels (⌘J)",
              onClick() {
                if (window.H2Studio && window.H2Studio.visualsStudio) {
                  window.H2Studio.visualsStudio.open();
                }
              }
            }
          ]
        });
      }
      if (asset3dApi) {
        window.H2Registry.register({
          id: "asset3d",
          label: "Objet / Décor 3D (.glb / .obj)",
          desc: "Importe un scan RealityKit, un décor ou un objet 3D générique (.glb / .obj) avec sa texture source, sans réglages de chaises.",
          category: "tools",
          tags: ["3D", "décor", "7murs"],
          scriptFile: "modules/space3d/h2_asset3d.js",
          configKey: "asset3d",
          kbEstimate: 10,
          api: asset3dApi,
          schema: [
            { key: "scale", label: "Échelle", type: "range", min: 0.05, max: 20.0, step: 0.05 },
            { key: "posX", label: "Position X", type: "range", min: -10.0, max: 10.0, step: 0.05 },
            { key: "posY", label: "Hauteur Y", type: "range", min: -5.0, max: 5.0, step: 0.05 },
            { key: "posZ", label: "Position Z", type: "range", min: -10.0, max: 10.0, step: 0.05 },
            { key: "rotXDeg", label: "Rotation X", type: "range", min: -180, max: 180, step: 1 },
            { key: "rotYDeg", label: "Rotation Y", type: "range", min: -180, max: 180, step: 1 },
            { key: "rotZDeg", label: "Rotation Z", type: "range", min: -180, max: 180, step: 1 },
            { key: "brightness", label: "Luminosité", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "normalize", label: "Normaliser (0.55m)", type: "boolean" },
            { key: "replaceWalls", label: "Remplacer les 7 Murs", type: "boolean" },
            { key: "tintColor", label: "Teinte", type: "color" }
          ],
          actions: [
            {
              label: "Importer .glb / .obj",
              onClick(api) {
                if (api && typeof api.openFileDialog === "function") api.openFileDialog();
              }
            },
            {
              label: "Mode Décor (1:1)",
              onClick(api) {
                if (api && typeof api.applyDecorPreset === "function") api.applyDecorPreset();
              }
            },
            {
              label: "Mode Objet (Centré)",
              onClick(api) {
                if (api && typeof api.applyObjectPreset === "function") api.applyObjectPreset();
              }
            },
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau 3D",
              closeLabel: "Fermer Panneau 3D"
            }
          ]
        });
      }
      if (mesh3dApi) {
        window.H2Registry.register({
          id: "mesh3d",
          label: "Chaises / Arc 3D (.glb)",
          desc: "Installe un modèle 3D (chaise ou siège) en arc multi-instances avec ombres au sol et encrage cel-shading (compatible Chorale Dinos).",
          category: "tools",
          tags: ["3D", "chaises", "7murs"],
          scriptFile: "modules/space3d/h2_mesh3d.js",
          configKey: "mesh3d",
          kbEstimate: 22,
          api: mesh3dApi,
          schema: [
            { key: "scale", label: "Échelle", type: "range", min: 0.1, max: 5.0, step: 0.05 },
            { key: "posX", label: "Position X", type: "range", min: -5.0, max: 5.0, step: 0.05 },
            { key: "posY", label: "Hauteur Y", type: "range", min: -2.0, max: 4.0, step: 0.05 },
            { key: "posZ", label: "Position Z", type: "range", min: -5.0, max: 5.0, step: 0.05 },
            { key: "rotYDeg", label: "Rotation Y", type: "range", min: -180, max: 180, step: 1 },
            { key: "autoRotate", label: "Auto-rotation", type: "boolean" },
            { key: "rotSpeed", label: "Vitesse rot.", type: "range", min: -120, max: 120, step: 1 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "normalize", label: "Normaliser (0.55m)", type: "boolean" },
            { key: "replaceWalls", label: "Remplacer les 7 Murs", type: "boolean" },
            { key: "shadowEnabled", label: "Ombre au sol", type: "boolean" },
            { key: "tintColor", label: "Teinte", type: "color" },
            { key: "inkEnabled", label: "Encrage léger", type: "boolean" },
            { key: "inkWidth", label: "Épaisseur encrage", type: "range", min: 0.0005, max: 0.015, step: 0.0005 },
            { key: "inkColor", label: "Couleur encrage", type: "color" },
            { key: "instanceCount", label: "Chaises (instances)", type: "range", min: 1, max: 12, step: 1 },
            { key: "arcRadius", label: "Rayon arc (m)", type: "range", min: 0.3, max: 3.0, step: 0.02 },
            { key: "arcSpanDeg", label: "Ouverture arc (°)", type: "range", min: 0, max: 360, step: 2 },
            { key: "arcCenterDeg", label: "Centre arc (°)", type: "range", min: -180, max: 180, step: 2 },
            { key: "arcFaceCenter", label: "Face au centre", type: "boolean" }
          ],
          actions: [
            {
              label: "Importer modèle chaise (.glb / .obj)",
              onClick(api) {
                if (api && typeof api.openFileDialog === "function") api.openFileDialog();
              }
            },
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Chaises",
              closeLabel: "Fermer Panneau Chaises"
            }
          ]
        });
      }
      if (meshWalkerApi) {
        window.H2Registry.register({
          id: "meshWalker",
          label: "Marcheur sur Mesh",
          desc: "Poulpe marcheur 3D inspiré de camproj capable de marcher sur un mesh importé (Mesh 3D, Asset 3D ou import dédié .glb/.obj), seul ou combiné avec les 7 murs.",
          category: "living",
          tags: ["créature", "3D", "7murs", "interactif", "physique"],
          scriptFile: "modules/space3d/h2_mesh_walker.js",
          configKey: "meshWalker",
          kbEstimate: 18,
          api: meshWalkerApi,
          schema: [
            {
              key: "surfaceMode",
              label: "Surface",
              type: "select",
              options: [
                { value: "mesh_walls", label: "Mesh + 7 murs" },
                { value: "mesh", label: "Mesh seul" },
                { value: "walls", label: "7 murs seuls" }
              ]
            },
            {
              key: "meshSource",
              label: "Source mesh",
              type: "select",
              options: [
                { value: "auto", label: "Auto (Propre > Mesh3D/Asset3D)" },
                { value: "own", label: "Mesh propre" },
                { value: "mesh3d", label: "Mesh 3D" },
                { value: "asset3d", label: "Asset 3D" },
                { value: "all", label: "Tous les meshes" }
              ]
            },
            {
              key: "navMode",
              label: "Navigation",
              type: "select",
              options: [
                { value: "wander", label: "Déambulation 3D" },
                { value: "click", label: "Vers le clic" },
                { value: "orbit", label: "Tour du volume" }
              ]
            },
            {
              key: "gaitMode",
              label: "Allure tentacules",
              type: "select",
              options: [
                { value: "adaptive", label: "Adaptative" },
                { value: "sequential", label: "Circulaire" },
                { value: "ripple", label: "Onde bilatérale" },
                { value: "alternating", label: "Paires alternées" }
              ]
            },
            { key: "tentacleCount", label: "Tentacules", type: "range", min: 4, max: 12, step: 1 },
            { key: "scale", label: "Échelle marcheur", type: "range", min: 0.15, max: 2.0, step: 0.05 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.1, max: 2.5, step: 0.05 },
            { key: "hoverHeight", label: "Lévitation (m)", type: "range", min: 0.08, max: 0.8, step: 0.02 },
            { key: "tentacleReach", label: "Portée pattes", type: "range", min: 0.15, max: 0.9, step: 0.02 },
            { key: "cameraFacingOnly", label: "Faces caméra seul.", type: "boolean" },
            { key: "showOwnMesh", label: "Afficher mesh propre", type: "boolean" },
            { key: "meshScale", label: "Échelle mesh propre", type: "range", min: 0.1, max: 5.0, step: 0.05 },
            { key: "meshPosX", label: "Mesh X", type: "range", min: -2.0, max: 2.0, step: 0.05 },
            { key: "meshPosY", label: "Mesh Y", type: "range", min: -2.0, max: 2.0, step: 0.05 },
            { key: "meshPosZ", label: "Mesh Z", type: "range", min: -2.0, max: 2.0, step: 0.05 },
            { key: "meshRotYDeg", label: "Mesh Rot Y", type: "range", min: -180, max: 180, step: 2 },
            { key: "bodyColor", label: "Corps", type: "color" },
            { key: "accentColor", label: "Ventouses", type: "color" },
            { key: "opacity", label: "Opacité", type: "range", min: 0.2, max: 1.0, step: 0.05 },
            { key: "debugAnchors", label: "Debug ancres", type: "boolean" }
          ],
          actions: [
            {
              label: "📂 Importer Mesh (.glb/.obj)",
              onClick(api) {
                if (api && typeof api.openFileDialog === "function") api.openFileDialog();
              }
            },
            {
              label: "🗑 Retirer Mesh propre",
              onClick(api) {
                if (api && typeof api.clearOwnMesh === "function") api.clearOwnMesh();
              }
            },
            {
              label: "⚡ Nouvelle cible",
              onClick(api) {
                if (api && typeof api.triggerBurst === "function") api.triggerBurst();
              }
            },
            {
              label: "↺ Réinitialiser",
              onClick(api) {
                if (api && typeof api.reset === "function") api.reset();
              }
            }
          ]
        });
      }
      if (physCutoutApi) {
        window.H2Registry.register({
          id: "physCutout",
          label: "Découpe Physique (Patch)",
          desc: "Dessiner à la main une zone sur la texture et l'animer en Softbody, Rigidbody, Machine articulée ou Engrenage.",
          category: "tools",
          tags: ["physique", "patch", "360°", "7murs"],
          scriptFile: "modules/creatures/h2_phys_cutout.js",
          configKey: "physCutout",
          kbEstimate: 28,
          api: physCutoutApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "sky", label: "SkySphere 360°" }, { value: "scene", label: "7 Murs" }] },
            { key: "cursorMode", label: "Mode curseur", type: "select", options: [{ value: "draw", label: "Découper à la main" }, { value: "grab", label: "Saisir / Lancer" }, { value: "camera", label: "Caméra libre" }] },
            { key: "bodyType", label: "Type physique", type: "select", options: [{ value: "softbody", label: "Softbody (Gelée)" }, { value: "rigidbody", label: "Rigidbody (Solide)" }, { value: "articulated", label: "Machine articulée" }, { value: "gear", label: "Engrenage (Pivot)" }] },
            { key: "gravity", label: "Gravité", type: "range", min: 0.0, max: 2.5, step: 0.05 },
            { key: "rigidity", label: "Rigidité", type: "range", min: 0.02, max: 0.45, step: 0.01 },
            { key: "edgeStiffness", label: "Ressorts", type: "range", min: 0.1, max: 0.95, step: 0.02 },
            { key: "motorSpeed", label: "Vitesse moteurs", type: "range", min: 0.0, max: 3.0, step: 0.05 },
            { key: "boneCount", label: "Os (Artic.)", type: "range", min: 3, max: 8, step: 1 },
            { key: "showHoles", label: "Trous ombrés", type: "boolean" },
            { key: "holeOpacity", label: "Ombre trou", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "avoidColliders", label: "Pass Collider", type: "boolean" },
            { key: "showGizmos", label: "Squelette / Pivots", type: "boolean" },
            { key: "paused", label: "Pause physique", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Découpe",
              closeLabel: "Fermer Panneau Découpe"
            },
            {
              label: "Réinitialiser positions",
              onClick(api) {
                if (api && typeof api.resetBodies === "function") api.resetBodies();
              }
            },
            {
              label: "Tout effacer",
              onClick(api) {
                if (api && typeof api.clearBodies === "function") api.clearBodies();
              }
            }
          ]
        });
      }
      if (jellySphereApi) {
        window.H2Registry.register({
          id: "jellySphereRing",
          label: "JellySphere (Patch)",
          desc: "Dessinez un rond sur la SkySphere 360° ou les 7 Murs pour créer un dôme gélatineux texturé qui ondule au survol (JellySphereRing / JellyCreature).",
          category: "surface",
          tags: ["360°", "7murs", "physique", "dessin", "interactif", "jelly", "patch"],
          scriptFile: "modules/surface/h2_jelly_sphere.js",
          configKey: "jellySphereRing",
          kbEstimate: 16,
          api: jellySphereApi,
          schema: [
            { key: "support", label: "Support", type: "select", options: [{ value: "sky", label: "SkySphere 360°" }, { value: "scene", label: "7 Murs" }] },
            { key: "cursorMode", label: "Mode curseur", type: "select", options: [{ value: "draw", label: "Dessiner un rond" }, { value: "interact", label: "Caméra / Survol" }, { value: "erase", label: "Effacer un rond" }] },
            { key: "stiffness", label: "Ressort (K)", type: "range", min: 0.1, max: 1.5, step: 0.02 },
            { key: "damping", label: "Amortissement (R)", type: "range", min: 0.75, max: 0.97, step: 0.005 },
            { key: "force", label: "Force curseur", type: "range", min: 0.2, max: 3.0, step: 0.05 },
            { key: "rings", label: "Anneaux", type: "range", min: 4, max: 16, step: 1 },
            { key: "segments", label: "Segments", type: "range", min: 8, max: 32, step: 2 },
            { key: "feather", label: "Bord dégradé", type: "range", min: 0.0, max: 0.6, step: 0.02 },
            { key: "showGuides", label: "Afficher repères", type: "boolean" },
            { key: "autoPulse", label: "Pulse ambiant", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau JellySphere",
              closeLabel: "Fermer Panneau JellySphere"
            },
            {
              label: "Recapturer textures",
              onClick(api) {
                if (api && typeof api.recaptureTextures === "function") api.recaptureTextures();
              }
            },
            {
              label: "Secouer",
              onClick(api) {
                if (api && typeof api.pulseAll === "function") api.pulseAll();
              }
            },
            {
              label: "Tout effacer",
              onClick(api) {
                if (api && typeof api.clearDomes === "function") api.clearDomes();
              }
            }
          ]
        });
      }
      if (bulles360Api) {
        window.H2Registry.register({
          id: "bulles360",
          label: "Bulles Molles 360° (Patch)",
          desc: "Bulles déformables Verlet (BubbleLayer / Puyo / GroPuyo) qui s'écrasent mutuellement et contre les colliders sur la Sphère 360°, avec compensation de perspective exacte et projection directe sur les 7 Murs.",
          category: "surface",
          tags: ["360", "7murs", "physique", "fluide", "interactif", "patch"],
          scriptFile: "modules/surface/h2_bulles360.js",
          configKey: "bulles360",
          kbEstimate: 20,
          supportsStyle: true,
          api: bulles360Api,
          schema: [
            {
              key: "support",
              label: "Support",
              type: "select",
              options: [
                { value: "walls", label: "7 Murs (Proj. exacte 360°)" },
                { value: "sky", label: "Sphère 360° (Comp. exacte)" },
                { value: "both", label: "Sphère 360° + 7 Murs" }
              ]
            },
            {
              key: "compensation",
              label: "Compensation 360°",
              type: "select",
              options: [
                { value: "exact", label: "Exacte (R/d_mur + cos θ)" },
                { value: "exact_iso", label: "Exacte isotrope (R/d_mur)" },
                { value: "simple", label: "Simple (R / 1.28 m)" },
                { value: "sans", label: "Sans compensation" }
              ]
            },
            { key: "count", label: "Bulles", type: "range", min: 1, max: 36, step: 1 },
            { key: "size", label: "Taille", type: "range", min: 0.35, max: 2.5, step: 0.05 },
            { key: "softness", label: "Souplesse", type: "range", min: 0.1, max: 1.0, step: 0.05 },
            { key: "pressure", label: "Pression", type: "range", min: 0.15, max: 1.4, step: 0.05 },
            { key: "gravity", label: "Gravité / Montée", type: "range", min: -1.0, max: 1.0, step: 0.05 },
            { key: "speed", label: "Agitation", type: "range", min: 0.0, max: 2.5, step: 0.05 },
            { key: "breathing", label: "Respiration", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "useCollider", label: "Colliders 360°", type: "boolean" },
            {
              key: "clickMode",
              label: "Mode Clic",
              type: "select",
              options: [
                { value: "repel", label: "Repousser / Écraser" },
                { value: "spawn", label: "Créer une bulle" },
                { value: "pop", label: "Éclater (Onde)" }
              ]
            },
            {
              key: "visualStyle",
              label: "Aspect",
              type: "select",
              options: [
                { value: "bubble", label: "Bulles irisées" },
                { value: "puyo", label: "Puyo contour épais" },
                { value: "pastel", label: "Mousse pastel" }
              ]
            },
            { key: "multicolor", label: "Multicolore", type: "boolean" },
            { key: "color", label: "Couleur", type: "color" },
            { key: "opacity", label: "Opacité", type: "range", min: 0.2, max: 1.0, step: 0.05 },
            {
              key: "renderStyle",
              label: "Style rendu",
              type: "select",
              options: [
                { value: "inherit", label: "Global" },
                { value: "fill", label: "Plein" },
                { value: "cutout", label: "Papier découpé" },
                { value: "doodle", label: "Doodle Trait" }
              ]
            }
          ],
          actions: [
            {
              label: "+ Bulle",
              onClick(api) {
                if (!api || typeof api.spawnBubbleAt !== "function") return;
                let dir = [0, 0, -1];
                if (camera && typeof camera.getLookDirection === "function" && window.H2CreatureGeom) {
                  const yawDeg = renderer && renderer.state && typeof renderer.state.skyYawDeg === "number" ? renderer.state.skyYawDeg : 0.0;
                  dir = window.H2CreatureGeom.worldDirToSkyLocal(camera.getLookDirection(), yawDeg);
                }
                api.spawnBubbleAt(dir);
              }
            },
            {
              label: "Secouer",
              onClick(api) {
                if (api && typeof api.burstAll === "function") api.burstAll();
              }
            },
            {
              label: "Réinitialiser",
              onClick(api) {
                if (api && typeof api.resetBubbles === "function") api.resetBubbles();
              }
            }
          ]
        });
      }
      if (imageGraphApi) {
        window.H2Registry.register({
          id: "imageGraph",
          label: "Graphe d'Images (Planaire)",
          desc: "Glissez un dossier d'images en graphe planaire relié : cliquez une destination pour calculer le chemin et enchaîner les fondus.",
          category: "tools",
          tags: ["média", "360°", "7murs"],
          scriptFile: "modules/media/h2_image_graph.js",
          configKey: "imageGraph",
          kbEstimate: 18,
          api: imageGraphApi,
          schema: [
            { key: "target", label: "Cible", type: "select", options: [{ value: "sky", label: "SkySphere 360°" }, { value: "walls", label: "7 Murs uPack" }] },
            { key: "playing", label: "Lecture active", type: "boolean" },
            { key: "autoWander", label: "Dérive autonome", type: "boolean" },
            { key: "pauseSec", label: "Pause (s)", type: "range", min: 0.0, max: 15.0, step: 0.2 },
            { key: "fadeSec", label: "Fondu (s)", type: "range", min: 0.0, max: 8.0, step: 0.1 },
            { key: "smoothFade", label: "Fondu doux", type: "boolean" },
            { key: "showThumbs", label: "Miniatures", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Graphe Planaire",
              closeLabel: "Fermer Graphe Planaire"
            },
            {
              label: "Étape suivante",
              onClick(api) {
                if (api && typeof api.advanceToNextNodeNow === "function") api.advanceToNextNodeNow();
              }
            },
            {
              label: "Réorganiser graphe",
              onClick(api) {
                if (api && typeof api.generatePlanarGraph === "function") api.generatePlanarGraph(false);
              }
            }
          ]
        });
      }
      if (videoGraphApi) {
        window.H2Registry.register({
          id: "videoGraph",
          label: "Arbre Raccord Vidéo (A-B)",
          desc: "Glissez un dossier de vidéos « A-B.mp4 » (+ boucles A-A.mp4 et images pause A.png) : navigation orientée, culs-de-sac et raccords sans coupure.",
          category: "tools",
          tags: ["média", "360°", "7murs"],
          scriptFile: "modules/media/h2_video_graph.js",
          configKey: "videoGraph",
          kbEstimate: 21,
          api: videoGraphApi,
          schema: [
            { key: "target", label: "Cible", type: "select", options: [{ value: "sky", label: "SkySphere 360°" }, { value: "walls", label: "7 Murs uPack" }] },
            { key: "playing", label: "Lecture active", type: "boolean" },
            { key: "pauseSec", label: "Pause (s)", type: "range", min: 0.0, max: 15.0, step: 0.2 },
            { key: "fadeSec", label: "Fondu (s)", type: "range", min: 0.0, max: 3.0, step: 0.05 },
            { key: "playbackRate", label: "Vitesse", type: "range", min: 0.25, max: 2.5, step: 0.05 },
            { key: "infinitePause", label: "Pause infinie", type: "boolean" },
            { key: "preferLoops", label: "Boucler A-A", type: "boolean" },
            { key: "usePauseImages", label: "Images pause", type: "boolean" },
            { key: "muted", label: "Muet", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Arbre Vidéo",
              closeLabel: "Fermer Arbre Vidéo"
            },
            {
              label: "Raccord suivant",
              onClick(api) {
                if (api && typeof api.advanceToUpcoming === "function") api.advanceToUpcoming();
              }
            }
          ]
        });
      }
      if (tuyau3dApi) {
        window.H2Registry.register({
          id: "tuyau3d",
          label: "Tuyau 3D Multi-Chemins",
          desc: "Voyage à l'intérieur d'un tuyau 3D avec bifurcations, coutures propres au scalpel, colliers et stations d'images aux endroits clés.",
          category: "surface",
          tags: ["3D", "patch"],
          scriptFile: "modules/space3d/h2_tuyau3d.js",
          configKey: "tuyau3d",
          kbEstimate: 30,
          api: tuyau3dApi,
          schema: [
            { key: "playing", label: "Lecture active", type: "boolean" },
            { key: "speed", label: "Vitesse", type: "range", min: 0.1, max: 4.0, step: 0.05 },
            { key: "tubeRadius", label: "Rayon (m)", type: "range", min: 1.4, max: 4.0, step: 0.05 },
            { key: "drawArcs", label: "Arcs multi-chemins", type: "boolean" },
            { key: "pauseAtJunction", label: "Pause carrefours", type: "boolean" },
            { key: "seamStyle", label: "Style coutures", type: "select", options: [{ value: "metal", label: "Collier métal" }, { value: "weld", label: "Soudure lumineuse" }, { value: "smooth", label: "Ombrage doux" }, { value: "none", label: "Aucune" }] },
            { key: "seamWidth", label: "Largeur couture", type: "range", min: 0.03, max: 0.38, step: 0.01 },
            { key: "hueCycles", label: "Cycles Hue", type: "range", min: 1, max: 12, step: 1 },
            { key: "numRings", label: "Anneaux", type: "range", min: 0, max: 32, step: 1 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.1, max: 1.0, step: 0.02 },
            { key: "hideWalls", label: "Masquer 7 Murs", type: "boolean" },
            { key: "showKeyStations", label: "Stations clés", type: "boolean" },
            { key: "showDecoBoxes", label: "Boîtes déco", type: "boolean" },
            { key: "seamlessMirror", label: "Tuilage miroir", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Tuyau",
              closeLabel: "Fermer Panneau Tuyau"
            },
            {
              label: "Carrefour suivant ▶",
              onClick(api) {
                if (api && typeof api.nextCarrefour === "function") api.nextCarrefour();
              }
            },
            {
              label: "Reset parcours",
              onClick(api) {
                if (api && typeof api.resetCourse === "function") api.resetCourse();
              }
            }
          ]
        });
      }
      if (oceanKrakenApi) {
        window.H2Registry.register({
          id: "oceanKraken",
          label: "Océan Infini, Tangage & Krakens",
          desc: "Houle océanique 360° à perte de vue, tangage bateau couplé aux vagues et Krakens 3D sculptés (central et agrippeur externe).",
          category: "living",
          tags: ["3D", "fluide", "créature", "patch"],
          scriptFile: "modules/creatures/h2_ocean_kraken.js",
          configKey: "oceanKraken",
          kbEstimate: 28,
          api: oceanKrakenApi,
          schema: [
            { key: "swayEnabled", label: "Tangage bateau", type: "boolean" },
            { key: "swayIntensity", label: "Amplitude tangage", type: "range", min: 0.0, max: 2.5, step: 0.05 },
            { key: "oceanEnabled", label: "Sol océan infini", type: "boolean" },
            { key: "seaLevel", label: "Niveau mer (m)", type: "range", min: -2.5, max: 1.2, step: 0.05 },
            { key: "waveHeight", label: "Hauteur vagues", type: "range", min: 0.0, max: 1.6, step: 0.02 },
            { key: "waveSpeed", label: "Vitesse houle", type: "range", min: 0.1, max: 3.0, step: 0.05 },
            { key: "oceanWireframe", label: "Fil-de-fer cyan", type: "boolean" },
            { key: "hideWalls", label: "Masquer 7 Murs", type: "boolean" },
            { key: "centralEnabled", label: "Kraken Central", type: "boolean" },
            { key: "externalEnabled", label: "Kraken Externe", type: "boolean" },
            { key: "krakenPalette", label: "Palette Kraken", type: "select", options: [{ value: "abyss", label: "Abysses Pourpres" }, { value: "crimson", label: "Calmar Écarlate" }, { value: "biolum", label: "Néon Bioluminescent" }, { value: "ink", label: "Encre Obsidienne" }] },
            { key: "krakenScale", label: "Échelle Krakens", type: "range", min: 0.5, max: 1.8, step: 0.05 },
            { key: "tentacleEnergy", label: "Énergie tentacules", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "bioluminescence", label: "Bioluminescence", type: "range", min: 0.0, max: 1.5, step: 0.05 }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Océan",
              closeLabel: "Fermer Panneau Océan"
            },
            {
              label: "Surgir Kraken Central",
              onClick(api) {
                if (api && typeof api.triggerCentralSurge === "function") api.triggerCentralSurge();
              }
            },
            {
              label: "Surgir Kraken Externe",
              onClick(api) {
                if (api && typeof api.triggerExternalSurge === "function") api.triggerExternalSurge();
              }
            },
            {
              label: "Plonger / Calmer",
              onClick(api) {
                if (api && typeof api.retractKrakens === "function") api.retractKrakens();
              }
            }
          ]
        });
      }
      if (publicSimApi) {
        window.H2Registry.register({
          id: "publicSim",
          label: "Simulation Public · 44 Constellations (Patch)",
          desc: "Vue dépliée 7 murs, 44 constellations d'Eudoxe de Cnide au sol (12/côté), vers autonomes et liaison Poulpe façon Patch.",
          category: "tools",
          tags: ["interactif", "3D", "7murs", "patch"],
          scriptFile: "modules/space3d/h2_public_sim.js",
          configKey: "publicSim",
          kbEstimate: 34,
          api: publicSimApi,
          schema: [
            { key: "simMode", label: "Mode activité", type: "select", options: [{ value: "worms", label: "Vers (Patch)" }, { value: "manual", label: "Manuel" }, { value: "wave", label: "Ola" }, { value: "burst", label: "Foule" }] },
            { key: "roofLayout", label: "Plafond déplié", type: "select", options: [{ value: "sides", label: "Latéral (Vue Top)" }, { value: "corners", label: "Coins compacts" }, { value: "top", label: "Haut (sur Front)" }, { value: "none", label: "Masqué" }] },
            { key: "labelMode", label: "Étiquettes cases", type: "select", options: [{ value: "code", label: "Codes Eudoxe (Ori, Cas…)" }, { value: "id", label: "Numéros (1..44)" }] },
            { key: "perSide", label: "Cases / côté", type: "range", min: 4, max: 14, step: 1 },
            { key: "centerCount", label: "Cases centrales", type: "range", min: 0, max: 6, step: 1 },
            { key: "wormCount", label: "Nombre de vers", type: "range", min: 1, max: 16, step: 1 },
            { key: "wormSpeed", label: "Vitesse vers", type: "range", min: 0.2, max: 2.5, step: 0.05 },
            { key: "patchPoulpeLink", label: "Liaison Poulpe (Patch)", type: "boolean" },
            { key: "showPatchLinks", label: "Liens verts 3D/2D", type: "boolean" },
            { key: "floorRotDeg", label: "Redressement sol (°)", type: "range", min: -45, max: 45, step: 0.5 },
            { key: "thresholdPct", label: "Seuil pic (%)", type: "range", min: 5, max: 90, step: 1 },
            { key: "pulseMs", label: "Cadence hit (ms)", type: "range", min: 80, max: 1200, step: 20 },
            { key: "show3DPreview", label: "Aperçu 3D au sol", type: "boolean" },
            { key: "allow3DClick", label: "Clic 3D sur le sol", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              tab: "sim",
              openLabel: "Ouvrir Simulateur Public",
              closeLabel: "Fermer Simulateur Public"
            },
            {
              panelToggle: true,
              tab: "events",
              openLabel: "Ouvrir Liaisons Événements",
              closeLabel: "Fermer Liaisons Événements"
            },
            {
              label: "Lancer une Ola",
              onClick(api) {
                if (api && typeof api.triggerWave === "function") api.triggerWave();
              }
            },
            {
              label: "Tout éteindre",
              onClick(api) {
                if (api && typeof api.clearToggles === "function") api.clearToggles();
              }
            }
          ]
        });
      }
      if (dinoChoirApi) {
        window.H2Registry.register({
          id: "dinoChoir",
          label: "Chorale Dinos & Alien (Papier)",
          desc: "Dinosaures et Alien chef de chœur en papier découpé polygonal sans contour, animés face caméra sur les chaises 3D en arc et chantant en polyphonie géorgienne.",
          category: "living",
          tags: ["créature", "dessin", "3D", "interactif"],
          scriptFile: "modules/creatures/h2_dino_choir.js",
          configKey: "dinoChoir",
          kbEstimate: 28,
          api: dinoChoirApi,
          schema: [
            { key: "count", label: "Nombre de chanteurs", type: "range", min: 1, max: 8, step: 1 },
            { key: "followMesh3d", label: "Suivre chaises 3D", type: "boolean" },
            { key: "dinoScale", label: "Échelle dinos", type: "range", min: 0.4, max: 2.2, step: 0.05 },
            { key: "sizeVariety", label: "Variété de tailles", type: "range", min: 0.0, max: 1.5, step: 0.05 },
            { key: "positionVariety", label: "Variété positions chaises", type: "range", min: 0.0, max: 1.5, step: 0.05 },
            { key: "seatOffsetY", label: "Hauteur assise", type: "range", min: -0.25, max: 0.35, step: 0.01 },
            { key: "planeForwardOffset", label: "Décalage avant", type: "range", min: 0.0, max: 0.2, step: 0.005 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.1, max: 1.0, step: 0.02 },
            { key: "puppetWarp", label: "Marionnette vectorielle MLS", type: "boolean" },
            {
              key: "puppetMode",
              label: "Modèle MLS",
              type: "select",
              options: [
                { value: "rigid", label: "Rigide (ARAP)" },
                { value: "similarity", label: "Similitude" },
                { value: "affine", label: "Affine (Gélatine)" }
              ]
            },
            { key: "puppetUseInternalMesh", label: "Maillage interne géodésique", type: "boolean" },
            { key: "puppetStrength", label: "Amplitude marionnette", type: "range", min: 0.0, max: 2.0, step: 0.05 },
            { key: "showPuppetMesh", label: "Afficher maillage interne", type: "boolean" },
            { key: "vectorDrawings", label: "Dessins vectoriels", type: "boolean" },
            { key: "doodleBoil", label: "Trait vivant", type: "boolean" },
            { key: "teaTableEnabled", label: "Table basse & service à thé", type: "boolean" },
            { key: "teaTableScale", label: "Échelle table à thé", type: "range", min: 0.5, max: 1.8, step: 0.05 },
            { key: "teaTableZ", label: "Profondeur table à thé", type: "range", min: -0.9, max: 0.1, step: 0.02 },
            { key: "carillonEnabled", label: "Carillon 3D & carillonneur", type: "boolean" },
            {
              key: "carillonSpecies",
              label: "Dino carillonneur",
              type: "select",
              options: [
                { value: "velociraptor", label: "Vélociraptor" },
                { value: "spinosaurus", label: "Spinosaure" },
                { value: "ankylosaure", label: "Ankylosaure" },
                { value: "pachycephalosaure", label: "Pachycéphalosaure" },
                { value: "brachiosaure", label: "Brachiosaure" }
              ]
            },
            { key: "carillonScale", label: "Échelle carillon", type: "range", min: 0.5, max: 1.8, step: 0.05 },
            { key: "carillonX", label: "Position X carillon", type: "range", min: -0.9, max: 0.9, step: 0.02 },
            { key: "carillonZ", label: "Profondeur carillon", type: "range", min: -0.95, max: 0.05, step: 0.02 },
            { key: "audioEnabled", label: "Audio polyphonique", type: "boolean" },
            { key: "cameraSway", label: "Balancement caméra", type: "range", min: 0.0, max: 1.5, step: 0.05 },
            { key: "volume", label: "Volume chorale", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "reverbMix", label: "Réverbération", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "georgianIntonation", label: "Accord géorgien", type: "boolean" }
          ],
          actions: [
            {
              label: "▶ Chanter Carol of the Bells",
              onClick() {
                if (window.H2AudioEngine && typeof window.H2AudioEngine.unlock === "function") {
                  window.H2AudioEngine.unlock();
                }
                if (window.H2Studio && window.H2Studio.montage && typeof window.H2Studio.montage.play === "function") {
                  window.H2Studio.montage.play();
                }
              }
            },
            {
              label: "⏹ Stop",
              onClick() {
                if (window.H2Studio && window.H2Studio.montage && typeof window.H2Studio.montage.pause === "function") {
                  window.H2Studio.montage.pause();
                }
                if (window.H2AudioEngine && typeof window.H2AudioEngine.stopAll === "function") {
                  window.H2AudioEngine.stopAll();
                }
              }
            },
            {
              label: "🎵 Accord Géorgien (Tutti)",
              onClick(api) {
                if (api && typeof api.triggerBurst === "function") api.triggerBurst();
              }
            },
            {
              label: "🔔 Changer de carillonneur",
              onClick(api) {
                if (api && typeof api.cycleCarillonPlayer === "function") api.cycleCarillonPlayer();
              }
            }
          ]
        });
      }
      if (camPlaneApi) {
        window.H2Registry.register({
          id: "camPlane",
          label: "Caméra & Plan Cadrage",
          desc: "Crée une ou plusieurs caméras 3D ayant devant elles un plan texturé en direct par leur vue exacte, sans récursion.",
          category: "tools",
          tags: ["3D", "média", "patch"],
          scriptFile: "modules/media/h2_cam_plane.js",
          configKey: "camPlane",
          kbEstimate: 22,
          api: camPlaneApi,
          schema: [
            { key: "posX", label: "Pos X (m)", type: "range", min: -2.5, max: 2.5, step: 0.02 },
            { key: "posY", label: "Pos Y (m)", type: "range", min: 0.05, max: 2.0, step: 0.02 },
            { key: "posZ", label: "Pos Z (m)", type: "range", min: -2.5, max: 2.5, step: 0.02 },
            { key: "yawDeg", label: "Yaw (°)", type: "range", min: -180, max: 180, step: 1 },
            { key: "pitchDeg", label: "Pitch (°)", type: "range", min: -85, max: 85, step: 1 },
            { key: "rollDeg", label: "Roll (°)", type: "range", min: -180, max: 180, step: 1 },
            { key: "fov", label: "FOV (°)", type: "range", min: 15, max: 135, step: 1 },
            { key: "aspect", label: "Ratio", type: "range", min: 0.4, max: 2.6, step: 0.02 },
            { key: "planeDistance", label: "Dist. plan (m)", type: "range", min: 0.1, max: 2.5, step: 0.02 },
            { key: "planeOpacity", label: "Opacité", type: "range", min: 0.0, max: 1.0, step: 0.02 },
            { key: "resolution", label: "Résolution", type: "select", options: [{ value: 256, label: "256 px" }, { value: 512, label: "512 px" }, { value: 768, label: "768 px" }, { value: 1024, label: "1024 px" }] },
            { key: "showFrameBorder", label: "Cadre limites", type: "boolean" },
            { key: "showFrustum", label: "Frustum FOV", type: "boolean" },
            { key: "showCameraGizmo", label: "Gizmo caméra", type: "boolean" },
            { key: "showCrosshair", label: "Réticule", type: "boolean" },
            { key: "lookAtCenter", label: "Viser centre", type: "boolean" },
            { key: "autoOrbit", label: "Orbite auto", type: "boolean" },
            { key: "orbitSpeed", label: "Vit. orbite (°/s)", type: "range", min: -90, max: 90, step: 1 },
            { key: "ignoreOtherCamPlanes", label: "Ignorer autres plans", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Caméra",
              closeLabel: "Fermer Panneau Caméra"
            },
            {
              label: "+ Ajouter une caméra",
              onClick(api) {
                if (api && typeof api.addCamera === "function") api.addCamera();
              }
            },
            {
              label: "Copier vue principale",
              onClick(api) {
                if (api && typeof api.copyMainCamera === "function") api.copyMainCamera();
              }
            }
          ]
        });
      }
      if (droneProjectorApi) {
        window.H2Registry.register({
          id: "droneProjector",
          label: "Drone Projecteur d'Image 3D",
          desc: "Un drone 3D qui se pose face au mur ou au coin cliqué pour projeter une image en vraie perspective sur 1, 2 ou 3 plans et la cuire sur la texture des 7 Murs.",
          category: "tools",
          tags: ["3D", "dessin", "média", "7murs"],
          scriptFile: "modules/media/h2_drone_projector.js",
          configKey: "droneProjector",
          kbEstimate: 24,
          api: droneProjectorApi,
          schema: [
            { key: "posX", label: "Pos X (m)", type: "range", min: -1.1, max: 1.1, step: 0.02 },
            { key: "posY", label: "Pos Y (m)", type: "range", min: 0.16, max: 1.32, step: 0.02 },
            { key: "posZ", label: "Pos Z (m)", type: "range", min: -1.15, max: 1.15, step: 0.02 },
            { key: "yawDeg", label: "Yaw (°)", type: "range", min: -180, max: 180, step: 1 },
            { key: "pitchDeg", label: "Pitch (°)", type: "range", min: -85, max: 85, step: 1 },
            { key: "rollDeg", label: "Roll (°)", type: "range", min: -180, max: 180, step: 1 },
            { key: "fov", label: "FOV (°)", type: "range", min: 16, max: 125, step: 1 },
            { key: "throwDist", label: "Recul auto (m)", type: "range", min: 0.35, max: 2.2, step: 0.05 },
            { key: "opacity", label: "Opacité", type: "range", min: 0.05, max: 1.0, step: 0.05 },
            { key: "feather", label: "Fondu bords", type: "range", min: 0.0, max: 0.35, step: 0.01 },
            { key: "angleFade", label: "Couvrance 90°", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "blendMode", label: "Fusion Bake", type: "select", options: [{ value: "normal", label: "Normal" }, { value: "screen", label: "Lumière" }, { value: "multiply", label: "Produit" }] },
            { key: "showDrone", label: "Afficher Drone", type: "boolean" },
            { key: "showFrustum", label: "Afficher Faisceau", type: "boolean" },
            { key: "hoverAnim", label: "Vol stationnaire", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "Ouvrir Panneau Drone",
              closeLabel: "Fermer Panneau Drone"
            },
            {
              label: "🎯 Viser mur / coin",
              onClick(api) {
                if (api) api.setParam("aimMode", !api.params.aimMode);
              }
            },
            {
              label: "📷 Poser sur ma vue",
              onClick(api) {
                if (api && typeof api.copyMainCameraPose === "function") api.copyMainCameraPose();
              }
            },
            {
              label: "🔥 Cuire sur 7 Murs (Bake)",
              onClick(api) {
                if (api && typeof api.bakeToWalls === "function") api.bakeToWalls();
              }
            }
          ]
        });
      }
      if (cameraRigApi) {
        window.H2Registry.register({
          id: "cameraRig",
          label: "Caméra Principale 6DOF",
          desc: "Déplace le point de vue de la caméra principale dans la salle (X/Y/Z, Roll, clavier ZQSD, trajectoires auto, presets et option Off-Axis 7 Murs).",
          category: "tools",
          tags: ["3D", "caméra", "6dof"],
          scriptFile: "modules/space3d/h2_camera_rig.js",
          configKey: "cameraRig",
          kbEstimate: 14,
          api: cameraRigApi,
          schema: [
            { key: "posX", label: "Pos X (m)", type: "range", min: -1.12, max: 1.12, step: 0.01 },
            { key: "posY", label: "Hauteur Y (m)", type: "range", min: 0.08, max: 1.38, step: 0.01 },
            { key: "posZ", label: "Pos Z (m)", type: "range", min: -1.22, max: 1.22, step: 0.01 },
            { key: "rollDeg", label: "Roll (°)", type: "range", min: -85, max: 85, step: 1 },
            { key: "clampToRoom", label: "Limiter dans la salle", type: "boolean" },
            { key: "linkUpackEye", label: "Lier Off-Axis 7 Murs / uPack", type: "boolean" },
            { key: "keyboardNav", label: "Clavier 6DOF (ZQSD/E/C/Q/R)", type: "boolean" },
            { key: "moveSpeed", label: "Vit. clavier (m/s)", type: "range", min: 0.1, max: 3.0, step: 0.05 },
            { key: "smoothing", label: "Lissage", type: "range", min: 1, max: 35, step: 1 },
            {
              key: "motionMode",
              label: "Mouvement auto",
              type: "select",
              options: [
                { value: "manual", label: "Manuel / Clavier" },
                { value: "orbit", label: "Orbite salle" },
                { value: "pendulum", label: "Balancier latéral" },
                { value: "breathe", label: "Respiration portée" },
                { value: "figure8", label: "Trajectoire en 8" }
              ]
            },
            { key: "motionSpeed", label: "Vitesse auto", type: "range", min: -2.0, max: 2.0, step: 0.05 },
            { key: "motionRadius", label: "Rayon / Amp. XZ (m)", type: "range", min: 0.0, max: 1.15, step: 0.02 },
            { key: "motionAmpY", label: "Amp. verticale Y (m)", type: "range", min: 0.0, max: 0.6, step: 0.02 },
            { key: "lookAtCenter", label: "Viser le centre salle", type: "boolean" }
          ],
          actions: [
            {
              panelToggle: true,
              openLabel: "🧭 Ouvrir Plan 2D / 6DOF",
              closeLabel: "🧭 Fermer Plan 2D / 6DOF"
            },
            {
              label: "↺ Recentrer [0, 0.6, 0]",
              onClick(api) {
                if (api && typeof api.reset === "function") api.reset();
              }
            },
            {
              label: "⬇ Ras du sol",
              onClick(api) {
                if (api && typeof api.applyPreset === "function") api.applyPreset("low");
              }
            },
            {
              label: "⬆ Plafond",
              onClick(api) {
                if (api && typeof api.applyPreset === "function") api.applyPreset("high");
              }
            }
          ]
        });
      }
      if (courseDinoApi) {
        window.H2Registry.register({
          id: "courseDino",
          label: "Course 2D Top-Down (Sol / 3D)",
          desc: "Conduis directement sur une image posée au sol (ou futur objet 3D) avec séparation stricte Skin (visuel) / Physique (pilotage) et paramètres filtrés par mode.",
          category: "minigames",
          tags: ["minijeu", "interactif", "physique", "3D", "7murs"],
          scriptFile: "modules/minigames/h2_mg_course_dino.js",
          configKey: "courseDino",
          kbEstimate: 55,
          api: courseDinoApi,
          schema: [
            {
              key: "surfaceType",
              label: "Support",
              type: "select",
              options: [
                { value: "floor_image", label: "🖼️ Image posée au sol" },
                { value: "object_3d", label: "🧊 Objet 3D (Étape 2)" }
              ]
            },
            {
              key: "imageFit",
              label: "Cadrage image",
              type: "select",
              options: [
                { value: "contain", label: "Respecter proportions" },
                { value: "cover", label: "Remplir le sol (Cover)" },
                { value: "stretch", label: "Étirer sur le sol" }
              ]
            },
            { key: "imageScale", label: "Taille image sol", type: "range", min: 0.25, max: 1.8, step: 0.05 },
            { key: "imageOffsetX", label: "Décalage X (m)", type: "range", min: -1.0, max: 1.0, step: 0.02 },
            { key: "imageOffsetZ", label: "Décalage Z (m)", type: "range", min: -1.0, max: 1.0, step: 0.02 },
            { key: "imageRotDeg", label: "Rotation image (°)", type: "range", min: -180, max: 180, step: 1 },
            { key: "imageOpacity", label: "Opacité image", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            {
              key: "borderMode",
              label: "Bords surface",
              type: "select",
              options: [
                { value: "bounce", label: "Rebond sur les bords" },
                { value: "clamp", label: "Bloquer aux bords" },
                { value: "wrap", label: "Traverser (Tore)" }
              ]
            },
            {
              key: "skinId",
              label: "Skin (visuel)",
              type: "select",
              options: [
                { value: "pterodactyle", label: "🦖 Ptérodactyle Volant" },
                { value: "nageur", label: "🏊 Nageur (Firemoji)" },
                { value: "polypode", label: "🐙 Polypode Pieds au Sol (Firemoji)" },
                { value: "poulpe_marcheur", label: "🦑 Poulpe Marcheur (Assemblage)" },
                { value: "lezard", label: "🦎 Lézard (Scénario H2)" },
                { value: "chenille", label: "🐛 Chenille" },
                { value: "ver_serpent", label: "🪱 Ver / Serpent (Draw Worm)" },
                { value: "monopode", label: "🦘 Monopode Sauteur" },
                { value: "boule_sauteuse", label: "⚽ Boule Sauteuse (Sol Accroché)" },
                { value: "trottinette", label: "🛴 Trottinette" },
                { value: "char_gobelins", label: "🛞 Char de Gobelins" },
                { value: "dino_bipede", label: "🦖 Dino Bipède" },
                { value: "dino_quadrupede", label: "🦕 Dino Quadrupède" },
                { value: "dino_long_cou", label: "🦕 Dino Long Cou (Gigote)" },
                { value: "custom_image", label: "🖼️ Sprite Image Custom" }
              ]
            },
            { key: "carColor", label: "Couleur skin", type: "color" },
            { key: "accentColor", label: "Couleur secondaire", type: "color" },
            { key: "skinDetailColor", label: "Couleur détails", type: "color" },
            { key: "carScale", label: "Taille skin (long parcours)", type: "range", min: 0.08, max: 4.0, step: 0.02 },
            {
              key: "surfaceResolution",
              label: "Résolution map sol",
              type: "select",
              options: [
                { value: 1024, label: "1024 px (Standard)" },
                { value: 2048, label: "2048 px (Long parcours HD)" }
              ]
            },
            { key: "scaleAdaptiveSpeed", label: "Vitesse adaptée à l'échelle", type: "boolean" },
            { key: "cameraScaleAdapt", label: "Caméra adaptée à l'échelle", type: "boolean" },
            { key: "cameraZoom", label: "Zoom caméra suivi", type: "range", min: 0.35, max: 2.5, step: 0.05 },
            {
              key: "trackMode",
              label: "Mode circuit / arène",
              type: "select",
              options: [
                { value: "none", label: "Libre" },
                { value: "circuit", label: "🛣️ Circuit (Spline)" },
                { value: "arena", label: "🧱 Arène (Murs)" }
              ]
            },
            {
              key: "offTrackMode",
              label: "Hors-piste circuit",
              type: "select",
              options: [
                { value: "slow", label: "Ralentissement" },
                { value: "wall", label: "Murs bloquants" },
                { value: "free", label: "Libre" }
              ]
            },
            { key: "checkpointsEnabled", label: "Checkpoints anti-triche", type: "boolean" },
            { key: "raceLaps", label: "Tours à effectuer", type: "range", min: 1, max: 20, step: 1 },
            { key: "skinOpacity", label: "Opacité skin", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            { key: "skinAnimSpeed", label: "Vitesse anim. skin", type: "range", min: 0.2, max: 3.0, step: 0.05 },
            { key: "skinJumpDurationSec", label: "Durée saut (s)", type: "range", min: 0.15, max: 2.5, step: 0.05 },
            { key: "skinGroundStickSec", label: "Durée collée sol (s)", type: "range", min: 0.05, max: 2.0, step: 0.05 },
            {
              key: "physicsPresetId",
              label: "Profil physique",
              type: "select",
              options: [
                { value: "kart", label: "Karting Arcade" },
                { value: "sport_gt", label: "Sport GT Rapide" },
                { value: "drift", label: "Drift Glisse" },
                { value: "f1", label: "Monoplace F1" },
                { value: "truck", label: "Lourd / Truck" },
                { value: "hovercraft", label: "Aéroglisseur" },
                { value: "micro_rc", label: "Micro RC Nerveux" }
              ]
            },
            {
              key: "controlType",
              label: "Mode de pilotage",
              type: "select",
              options: [
                { value: "steering_wheel", label: "Volant Virtuel Rotatif + Pédales" },
                { value: "buttons_dpad", label: "Boutons Flèches D-Pad + Pédales" },
                { value: "split_touch", label: "Écran Divisé (Split-Touch Arcade)" },
                { value: "follow_finger", label: "Pointeur / Suivi du Doigt" },
                { value: "slider_tilt", label: "Slider Horizontal / Tilt + Pédales" },
                { value: "floating_n_way", label: "Pavé N-Directions Flottant" },
                { value: "fixed_bottom_n_way", label: "Pavé N-Directions Fixé en bas" },
                { value: "slingshot", label: "Élastique / Tir aux Billes (Fronde)" },
                { value: "joystick", label: "Joystick Analogique + Pédales" }
              ]
            },
            {
              key: "cameraMode",
              label: "Caméra",
              type: "select",
              options: [
                { value: "free", label: "🎥 Caméra Studio Libre" },
                { value: "top_fixed", label: "⬇️ Top-Down Fixe" },
                { value: "top_rotate", label: "🔄 Top-Down Rotative" },
                { value: "chase", label: "🏎️ Poursuite 3D" }
              ]
            },
            { key: "cameraRotSmooth", label: "Lissage rotation caméra", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "cameraPosSmooth", label: "Lissage position caméra", type: "range", min: 0.0, max: 1.0, step: 0.05 },
            { key: "speedMultiplier", label: "Multiplicateur Vitesse", type: "range", min: 0.4, max: 2.2, step: 0.05 }
          ],
          actions: [
            {
              label: "🏎️ Piloter",
              onClick(api) {
                if (api && typeof api.toggleDriving === "function") api.toggleDriving();
              }
            },
            {
              label: "🖼️ Importer image",
              onClick(api) {
                if (api && typeof api.openImageFileDialog === "function") api.openImageFileDialog();
              }
            },
            {
              panelToggle: true,
              openLabel: "⚙️ Options conduite",
              closeLabel: "⚙️ Fermer options"
            },
            {
              label: "🗺️ Éditeur Circuit",
              onClick(api) {
                if (api && typeof api.openPanel === "function") api.openPanel("track");
              }
            },
            {
              label: "👁️ Vue sol",
              onClick(api) {
                if (api && typeof api.focusFloorCamera === "function") api.focusFloorCamera();
              }
            },
            {
              label: "📍 Replacer voiture",
              onClick(api) {
                if (api && typeof api.resetCar === "function") api.resetCar();
              }
            }
          ]
        });
      }
      if (stratPickApi) {
        window.H2Registry.register({
          id: "stratPick",
          label: "StratPick — Tactique (Sol / 3D)",
          desc: "Joue à la stratégie sur une image posée au sol, un scan 3D (.glb/.obj avec détection du relief, LOS 3D et coupe plafond) ou sur map tactique : 11 modes (Pick, Glide, Tour, Pathfind, Tower, Terraform, Berger, Fling, Auto-Battler, Leader, WeGo), 5 objectifs et éditeur multi-formes.",
          category: "minigames",
          tags: ["minijeu", "interactif", "3D", "7murs"],
          scriptFile: "modules/minigames/h2_mg_stratpick.js",
          configKey: "stratPick",
          kbEstimate: 165,
          api: stratPickApi,
          schema: [
            {
              key: "surfaceType",
              label: "Support",
              type: "select",
              options: [
                { value: "floor_image", label: "🖼️ Image posée au sol" },
                { value: "ref_map", label: "🗺️ Map tactique (référence)" },
                { value: "object_3d", label: "🧊 Scan / Objet 3D (.glb/.obj)" }
              ]
            },
            {
              key: "game_mode",
              label: "Mode de jeu",
              type: "select",
              options: (window.H2StratCore && Array.isArray(window.H2StratCore.GAME_MODES))
                ? window.H2StratCore.GAME_MODES.map((m) => ({ value: m.id, label: m.label }))
                : [
                    { value: "pick", label: "🤏 StratPick (Aspirer & Lâcher)" },
                    { value: "glide", label: "🏹 StratGlide (Pause & Flèches)" },
                    { value: "turn", label: "♟ StratTour (Tour par Tour)" },
                    { value: "pathfind", label: "🧭 Pathfind (Groupes & Roches)" },
                    { value: "tower", label: "🗼 Tower fixe (Tourelles)" },
                    { value: "terraform", label: "🛠️ Terraform (Main de Dieu)" },
                    { value: "herd", label: "🧲 Berger (Champs & Essaim)" },
                    { value: "sling", label: "🎱 Fling (Billard Tactique)" },
                    { value: "autobattler", label: "🃏 Auto-Battler (Draft & Cartes)" },
                    { value: "leader", label: "👑 Leader (Halo & Formations)" },
                    { value: "wego", label: "⏱️ WeGo (Tours Simultanés)" }
                  ]
            },
            {
              key: "objective",
              label: "Objectif",
              type: "select",
              options: [
                { value: "koth", label: "👑 Roi de la Colline" },
                { value: "elimination", label: "💥 Élimination" },
                { value: "domination", label: "🚩 3 Zones (Domination)" },
                { value: "escort", label: "🚚 Escorte du Convoi" },
                { value: "coin_rush", label: "⭐ Chasse aux Étoiles" }
              ]
            },
            {
              key: "wallSource",
              label: "Source des murs",
              type: "select",
              options: [
                { value: "custom", label: "✏️ Murs Image / Édités" },
                { value: "procedural", label: "🎲 Map générative" }
              ]
            },
            {
              key: "cameraMode",
              label: "Caméra",
              type: "select",
              options: [
                { value: "free", label: "🎥 Caméra Studio Libre" },
                { value: "top_sol", label: "⬇️ Top-Down Sol" }
              ]
            },
            {
              key: "imageFit",
              label: "Proportions image",
              type: "select",
              options: [
                { value: "contain", label: "Respecter proportions" },
                { value: "cover", label: "Remplir le sol (Cover)" },
                { value: "stretch", label: "Étirer sur le sol" }
              ]
            },
            { key: "imageScale", label: "Taille sol", type: "range", min: 0.25, max: 1.8, step: 0.05 },
            { key: "imageOpacity", label: "Opacité plateau", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            { key: "wallOpacity", label: "Opacité murs", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            { key: "walls_enabled", label: "Murs actifs", type: "boolean" }
          ],
          actions: [
            {
              label: "🎯 Jouer",
              onClick(api) {
                if (api && typeof api.togglePlaying === "function") api.togglePlaying();
              }
            },
            {
              label: "🖼️ Importer image",
              onClick(api) {
                if (api && typeof api.openImageFileDialog === "function") api.openImageFileDialog();
              }
            },
            {
              label: "✨ Proposer murs",
              onClick(api) {
                if (api && typeof api.proposeWallsFromImage === "function") api.proposeWallsFromImage();
              }
            },
            {
              label: "✏️ Éditer murs",
              onClick(api) {
                if (api && typeof api.toggleWallEdit === "function") api.toggleWallEdit();
              }
            },
            {
              panelToggle: true,
              openLabel: "⚙️ Options Strat",
              closeLabel: "⚙️ Fermer options"
            },
            {
              label: "🗺️ Éditeur Circuit",
              onClick(api) {
                if (api && typeof api.openPanel === "function") api.openPanel("track");
              }
            },
            {
              label: "👁️ Vue sol",
              onClick(api) {
                if (api && typeof api.focusFloorCamera === "function") api.focusFloorCamera();
              }
            }
          ]
        });
      }
      if (totalMapApi) {
        window.H2Registry.register({
          id: "totalMap",
          label: "Total Map — Campagne Globale",
          desc: "Campagne courte façon Total War mobile sur le sol ou Scan 3D : territoires Voronoï dynamiques, barrières naturelles (mers/montagnes), générateur comparatif à 5 algos, routes auto et économie Or/Ravitaillement.",
          category: "minigames",
          tags: ["minijeu", "interactif", "3D", "7murs"],
          scriptFile: "modules/minigames/h2_mg_totalmap.js",
          configKey: "totalMap",
          kbEstimate: 95,
          api: totalMapApi,
          schema: [
            {
              key: "campaignPreset",
              label: "Campagne",
              type: "select",
              options: [
                { value: "vallee_courte", label: "🗺️ Vallée Courte (12 nœuds)" },
                { value: "citadelle", label: "🏰 Siège de la Citadelle (10 nœuds)" },
                { value: "archipel", label: "⚓ Archipel des Ponts (13 nœuds)" }
              ]
            },
            {
              key: "surfaceType",
              label: "Support",
              type: "select",
              options: [
                { value: "tactical_map", label: "🗺️ Plateau Tactique" },
                { value: "floor_image", label: "🖼️ Image posée au sol" },
                { value: "object_3d", label: "🧊 Scan / Objet 3D (.glb / .obj)" }
              ]
            },
            {
              key: "cameraMode",
              label: "Caméra",
              type: "select",
              options: [
                { value: "free", label: "🎥 Caméra Studio Libre" },
                { value: "top_sol", label: "⬇️ Top-Down Sol" }
              ]
            },
            {
              key: "aiDifficulty",
              label: "Difficulté IA",
              type: "select",
              options: [
                { value: "easy", label: "Facile" },
                { value: "normal", label: "Normal" },
                { value: "hard", label: "Difficile" }
              ]
            },
            { key: "maxTurns", label: "Durée (tours)", type: "range", min: 8, max: 30, step: 1 },
            { key: "showVoronoiTerritories", label: "Territoires Voronoï", type: "boolean" },
            { key: "fogOfWar", label: "Brouillard de guerre", type: "boolean" },
            { key: "seasonsEnabled", label: "Saisons actives", type: "boolean" },
            { key: "imageScale", label: "Taille sol", type: "range", min: 0.25, max: 1.8, step: 0.05 },
            { key: "imageOpacity", label: "Opacité plateau", type: "range", min: 0.15, max: 1.0, step: 0.05 }
          ],
          actions: [
            {
              label: "🗺️ Jouer",
              onClick(api) {
                if (api && typeof api.togglePlaying === "function") api.togglePlaying();
              }
            },
            {
              label: "✏️ Bouger nœuds",
              onClick(api) {
                if (api && typeof api.toggleNodeEdit === "function") api.toggleNodeEdit();
              }
            },
            {
              label: "🖼️ Importer image",
              onClick(api) {
                if (api && typeof api.openImageFileDialog === "function") api.openImageFileDialog();
              }
            },
            {
              panelToggle: true,
              openLabel: "⚙️ Options Total Map",
              closeLabel: "⚙️ Fermer options"
            },
            {
              label: "🗺️ Éditeur Circuit",
              onClick(api) {
                if (api && typeof api.openPanel === "function") api.openPanel("track");
              }
            },
            {
              label: "👁️ Vue sol",
              onClick(api) {
                if (api && typeof api.focusFloorCamera === "function") api.focusFloorCamera();
              }
            }
          ]
        });
      }
      if (handSimApi) {
        window.H2Registry.register({
          id: "handSim",
          label: "HandSim — Simulation Handball (Sol / 3D)",
          desc: "Simulation complète de handball sur le sol 3D (terrain 40×20m, zones 6m/9m/7m, gardiens, systèmes 3-3/2-4/7v6, défenses 6-0/5-1/3-2-1) déclinée en 8 modalités tactiques inspirées de StratPick.",
          category: "minigames",
          tags: ["minijeu", "interactif", "physique", "3d", "7murs"],
          scriptFile: "modules/minigames/h2_mg_handball.js",
          configKey: "handSim",
          kbEstimate: 90,
          api: handSimApi,
          schema: [
            {
              key: "game_mode",
              label: "Modalité de jeu",
              type: "select",
              options: [
                { value: "glide", label: "🏹 Tableau Noir (Pause & Flèches)" },
                { value: "wego", label: "⏱️ WeGo (Séquences 2.5s)" },
                { value: "sling", label: "🎱 Fling (Billard Tir & Passe)" },
                { value: "pick", label: "🤏 Pick (Main du Coach)" },
                { value: "leader", label: "👑 Demi-Centre (Direct & Halo)" },
                { value: "turn", label: "♟ Tour par Tour (Grille PA & %)" },
                { value: "herd", label: "🧲 Flux & Zones (Aimants)" },
                { value: "coach", label: "🃏 Coach Auto-Sim (Systèmes & Cartes)" }
              ]
            },
            {
              key: "courtTheme",
              label: "Thème terrain",
              type: "select",
              options: [
                { value: "olympic", label: "🏟️ Olympique Bleu/Corail" },
                { value: "parquet", label: "🪵 Parquet Classique" },
                { value: "beach", label: "🏖️ Beach Handball" },
                { value: "night", label: "🌙 Arène Nocturne Néon" }
              ]
            },
            {
              key: "teamSize",
              label: "Format",
              type: "select",
              options: [
                { value: 7, label: "7 vs 7 (Officiel)" },
                { value: 5, label: "5 vs 5 (Rapide)" },
                { value: 4, label: "4 vs 4 (Mini-Hand)" }
              ]
            },
            {
              key: "attackSystem",
              label: "Attaque",
              type: "select",
              options: [
                { value: "3-3", label: "3-3 Classique" },
                { value: "2-4", label: "2-4 Double Pivot" },
                { value: "large", label: "Jeu Large (Ailiers)" },
                { value: "7v6", label: "7 contre 6 (Cage Vide)" }
              ]
            },
            {
              key: "defenseSystem",
              label: "Défense",
              type: "select",
              options: [
                { value: "6-0", label: "6-0 Mur à 6m" },
                { value: "5-1", label: "5-1 Avancée" },
                { value: "3-2-1", label: "3-2-1 Étagée" },
                { value: "strict", label: "Pressing Haut" }
              ]
            },
            { key: "imageScale", label: "Taille sol", type: "range", min: 0.25, max: 1.8, step: 0.05 },
            { key: "imageOpacity", label: "Opacité plateau", type: "range", min: 0.15, max: 1.0, step: 0.05 },
            { key: "passivePlayEnabled", label: "Règle jeu passif", type: "boolean" }
          ],
          actions: [
            {
              label: "🤾 Jouer",
              onClick(api) {
                if (api && typeof api.togglePlaying === "function") api.togglePlaying();
              }
            },
            {
              panelToggle: true,
              openLabel: "⚙️ Options HandSim",
              closeLabel: "⚙️ Fermer options"
            },
            {
              label: "🗺️ Éditeur Circuit",
              onClick(api) {
                if (api && typeof api.openPanel === "function") api.openPanel("track");
              }
            },
            {
              label: "👁️ Vue sol",
              onClick(api) {
                if (api && typeof api.focusFloorCamera === "function") api.focusFloorCamera();
              }
            },
            {
              label: "🖼️ Importer image",
              onClick(api) {
                if (api && typeof api.openImageFileDialog === "function") api.openImageFileDialog();
              }
            }
          ]
        });
      }
      if (snakeArenaApi) {
        window.H2Registry.register({
          id: "snakeArena",
          label: "Snake 3D (Murs / 360°)",
          desc: "Snake 3D sur le Sol, un autre Mur ou la Sphère 360° (avec compensation perspective), piloté au joystick tactile dynamique, avec ressources et bots.",
          category: "minigames",
          tags: ["minijeu", "interactif", "3d", "7murs", "360"],
          scriptFile: "modules/minigames/h2_mg_snake_arena.js",
          configKey: "snakeArena",
          kbEstimate: 42,
          supportsStyle: true,
          api: snakeArenaApi,
          schema: [
            {
              key: "support",
              label: "Support",
              type: "select",
              options: [
                { value: "scene", label: "🧱 7 Murs (Sol / Murs)" },
                { value: "sky", label: "🌐 Sphère 360°" }
              ]
            },
            {
              key: "wall",
              label: "Mur (si 7 Murs)",
              type: "select",
              options: [
                { value: "SOL", label: "SOL" },
                { value: "FRONT", label: "FRONT" },
                { value: "BACK", label: "BACK" },
                { value: "COUR", label: "COUR" },
                { value: "JAR", label: "JAR" },
                { value: "TOP_COUR", label: "TOP_COUR" },
                { value: "TOP_JAR", label: "TOP_JAR" }
              ]
            },
            {
              key: "compensation",
              label: "Compensation 360°",
              type: "select",
              options: [
                { value: "simple", label: "Simple (R / 1.28 m)" },
                { value: "exact", label: "Exacte (R / d_mur)" },
                { value: "sans", label: "Sans compensation" }
              ]
            },
            { key: "autoFollowCamera", label: "Suivi caméra au clic", type: "toggle" },
            { key: "botCount", label: "Nombre de bots", type: "range", min: 0, max: 15, step: 1 },
            {
              key: "collisionLossMode",
              label: "Perte si choc bot",
              type: "select",
              options: [
                { value: "percent", label: "Pourcentage (%)" },
                { value: "fixed", label: "Nombre fixe de gains" }
              ]
            },
            { key: "collisionLossAmount", label: "Valeur perte choc", type: "range", min: 1, max: 100, step: 1 },
            { key: "resourceCount", label: "Ressources sur carte", type: "range", min: 5, max: 45, step: 1 },
            { key: "speed", label: "Vitesse", type: "range", min: 0.4, max: 2.2, step: 0.05 },
            { key: "size", label: "Taille", type: "range", min: 0.5, max: 2.0, step: 0.05 },
            {
              key: "borderMode",
              label: "Bords du mur",
              type: "select",
              options: [
                { value: "wrap", label: "Traverser (Tore)" },
                { value: "bounce", label: "Rebondir" }
              ]
            },
            { key: "followCamera", label: "Suivi caméra 360°", type: "boolean" },
            { key: "playerColor", label: "Couleur serpent", type: "color" },
            {
              key: "renderStyle",
              label: "Style",
              type: "select",
              options: [
                { value: "inherit", label: "Global" },
                { value: "fill", label: "Plein" },
                { value: "cutout", label: "Papier découpé" },
                { value: "doodle", label: "Doodle Trait" }
              ]
            }
          ],
          actions: [
            {
              label: "🐍 Jouer (Joystick)",
              onClick(api) {
                if (api && typeof api.togglePlaying === "function") api.togglePlaying();
              }
            },
            {
              label: "🎯 Viser surface",
              onClick(api) {
                if (api && typeof api.focusSurfaceCamera === "function") api.focusSurfaceCamera();
              }
            },
            {
              label: "↺ Réinitialiser",
              onClick(api) {
                if (api && typeof api.reset === "function") api.reset();
              }
            }
          ]
        });
      }
    }

    if (window.H2PatchHost && typeof window.H2PatchHost.mountAll === "function") {
      window.H2PatchHost.mountAll({ renderer, walls, collider: colliderApi, eatMap: eatMapApi, config, isUserMode, showToast });
    }
    if (window.H2MiniGameHost && typeof window.H2MiniGameHost.mountAll === "function") {
      window.H2MiniGameHost.mountAll({
        renderer,
        walls,
        camera,
        canvas,
        config,
        isUserMode,
        backNavigation: backNavigationApi,
        showToast
      });
    }

    const automationApi = window.H2Automation && typeof window.H2Automation.createController === "function"
      ? window.H2Automation.createController({
          registry: window.H2Registry,
          renderer,
          camera,
          initialData: config.automation || null,
          isUserMode
        })
      : null;
    window.H2AutomationCtrl = automationApi;
    window.H2Studio.automation = automationApi;
    if (!isUserMode && automationApi && typeof window.initH2AutomationUI === "function") {
      window.H2Studio.automationUi = window.initH2AutomationUI({
        automation: automationApi,
        montage: montageApi,
        registry: window.H2Registry,
        showToast
      });
    }
    if (!isUserMode && typeof window.initH2CustomCodeUI === "function" && window.H2Registry) {
      window.H2CustomCodeUI = window.initH2CustomCodeUI({
        registry: window.H2Registry,
        backNavigation: backNavigationApi,
        showToast
      });
      window.H2Studio.customCodeUi = window.H2CustomCodeUI;
    }
    if (!isUserMode && typeof window.initH2PromptPrep === "function") {
      window.H2PromptPrep = window.initH2PromptPrep({
        backNavigation: backNavigationApi,
        showToast,
        applySkyImageUrl: (url, label) => {
          if (!url) return;
          const img = new Image();
          img.crossOrigin = "anonymous";
          img.onload = () => {
            setBaseSkySource(img);
            if (renderer && renderer.state) {
              renderer.state.showSkySphere = true;
              if (typeof renderer.state.skyAlpha !== "number" || renderer.state.skyAlpha < 0.05) {
                renderer.state.skyAlpha = 1.0;
              }
            }
            applyActiveSkyTexture();
            showToast("SkySphere 360° appliquée : " + (label || "image générée"));
          };
          img.onerror = () => showToast("Impossible de charger l'image 360°.");
          img.src = url;
        }
      });
      window.H2Studio.promptPrep = window.H2PromptPrep;
    }

    // Enregistrement des actions cibles génériques dans window.H2Events
    if (window.H2Events && typeof window.registerH2EventTargets === "function") {
      window.registerH2EventTargets(window.H2Events, {
        rippleApi,
        brumeApi,
        brumePatchApi,
        bebeteApi,
        kaniApi,
        poulpeApi,
        cousinTentacleApi,
        sauteurApi,
        fishSchoolApi,
        walkerApi,
        walkingSquareApi,
        firemoji360Api,
        oceanKrakenApi,
        typoApi,
        imageGraphApi,
        videoGraphApi,
        tuyau3dApi,
        visualsApi,
        furApi,
        mushroomsApi,
        droneProjectorApi
      });
    }

    const rackApi = (!isUserMode && typeof window.initH2Rack === "function" && window.H2Registry)
      ? window.initH2Rack({
          registry: window.H2Registry,
          library: libraryApi,
          visuals: visualsApi,
          showToast,
          backNavigation: backNavigationApi
        })
      : null;
    window.H2Studio.rack = rackApi;

    const visualsStudioApi = (!isUserMode && typeof window.initH2VisualsStudio === "function" && visualsApi)
      ? window.initH2VisualsStudio({
          visuals: visualsApi,
          registry: window.H2Registry || null,
          backNavigation: backNavigationApi,
          showToast
        })
      : null;
    window.H2Studio.visualsStudio = visualsStudioApi;

    const scenarioApi = (!isUserMode && typeof window.initH2Scenario === "function")
      ? window.initH2Scenario({
          config,
          renderer,
          camera,
          registry: window.H2Registry || null,
          library: libraryApi,
          rack: rackApi,
          settings: settingsApi,
          sevenMurs: sevenMursApi,
          action: actionApi,
          fps: fpsApi,
          typo: typoApi,
          montage: montageApi,
          videoPlayer: videoPlayerApi,
          bakeSkyToUpackWalls,
          loadUpackImageToWalls,
          loadSkyImageUrl,
          applyDefaultSkyTexture,
          applyDefaultWallTextures: applyDefaultTextures,
          collider: colliderApi,
          backNavigation: backNavigationApi,
          showToast
        })
      : null;
    window.H2Studio.scenario = scenarioApi;

    const studioHistoryApi = (!isUserMode && typeof window.initH2StudioHistory === "function" && scenarioApi)
      ? window.initH2StudioHistory({
          scenario: scenarioApi,
          registry: window.H2Registry || null,
          visuals: visualsApi,
          visualsStudio: visualsStudioApi,
          montage: montageApi,
          paint: paintApi,
          fur: furApi,
          mushrooms: mushroomsApi,
          showToast
        })
      : null;
    window.H2Studio.history = studioHistoryApi;
    if (actionApi && typeof actionApi.syncCustomTogglesUi === "function") {
      actionApi.syncCustomTogglesUi();
    }
    if (!isUserMode && montageApi && typeof montageApi.restoreMontageState === "function" &&
        config.montage && Array.isArray(config.montage.clips) && config.montage.clips.length > 0 &&
        typeof montageApi.getClips === "function" && montageApi.getClips().length === 0) {
      Promise.resolve(montageApi.restoreMontageState(
        config.montage,
        (config.scenario && config.scenario.name) || "Scénario"
      )).catch(() => {});
    }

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
    let lastFrameErrAt = 0;
    let rafId = 0;
    let isDisposed = false;
    let backdropRenderedSizeKey = "";

    function disposeRuntime() {
      if (isDisposed) return;
      isDisposed = true;
      if (rafId) {
        try { cancelAnimationFrame(rafId); } catch (_) {}
        rafId = 0;
      }
      if (skyCoordsApi && typeof skyCoordsApi.dispose === "function") {
        try { skyCoordsApi.dispose(); } catch (_) {}
      }
      if (window.H2Registry && typeof window.H2Registry.disposeAll === "function") {
        window.H2Registry.disposeAll(renderer, { disableFirst: true });
      } else if (renderer && typeof renderer.dispose === "function") {
        try { renderer.dispose(); } catch (_) {}
      }
    }

    if (window.H2Studio) {
      window.H2Studio.dispose = disposeRuntime;
    }
    window.addEventListener("pagehide", (ev) => {
      if (ev && ev.persisted) return;
      disposeRuntime();
    });

    let bootLoaderDismissed = false;
    function dismissBootLoader() {
      if (bootLoaderDismissed) return;
      bootLoaderDismissed = true;
      const el = typeof document !== "undefined" ? document.getElementById("h2-boot-loader") : null;
      if (!el) return;
      if (el.classList) el.classList.add("is-done");
      setTimeout(() => {
        try { if (el.parentNode) el.parentNode.removeChild(el); } catch (_) {}
        const st = typeof document !== "undefined" ? document.getElementById("h2-boot-loader-style") : null;
        try { if (st && st.parentNode) st.parentNode.removeChild(st); } catch (_) {}
      }, 320);
    }

    function frame(now) {
      if (isDisposed) return;
      rafId = requestAnimationFrame(frame);
      const rawDt = Math.max(0.001, (now - lastTime) / 1000.0);
      const dt = Math.min(0.1, rawDt);
      const montageDt = Math.min(0.5, rawDt);
      lastTime = now;
      try {
        if (!manualStepMode) {
          if (!isMiniGameOverlayOpen()) {
            backdropRenderedSizeKey = "";
            stepFixed(dt, montageDt);
          } else if (isMiniGameSceneBackdropOpen()) {
            if (!isMobileClient) {
              stepFixed(dt, montageDt);
            } else {
              const szKey = String(window.innerWidth || 0) + "x" + String(window.innerHeight || 0);
              if (backdropRenderedSizeKey !== szKey) {
                backdropRenderedSizeKey = szKey;
                stepFixed(0.016, 0.016);
              }
            }
          }
        }
        if (!manualStepMode && !isMiniGameOverlayOpen() && viewPreviewApi && typeof viewPreviewApi.tick === "function") {
          viewPreviewApi.tick(now);
        }
        if (!isMiniGameOverlayOpen() && actionApi && typeof actionApi.tick === "function") {
          actionApi.tick();
        }
        fpsApi.tick(now);
        if (skyCoordsApi && typeof skyCoordsApi.tick === "function") {
          skyCoordsApi.tick(now);
        }
        if (!bootLoaderDismissed) dismissBootLoader();
      } catch (err) {
        if (!bootLoaderDismissed) dismissBootLoader();
        if (now - lastFrameErrAt > 2000) {
          lastFrameErrAt = now;
          console.error("[H2Studio] Erreur dans la boucle frame():", err);
        }
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  function start() {
    boot().catch((err) => {
      console.error("[H2Studio] Erreur au démarrage:", err);
      const bl = document.getElementById("h2-boot-loader");
      if (bl) {
        bl.classList.add("is-done");
        setTimeout(() => { try { if (bl.parentNode) bl.parentNode.removeChild(bl); } catch (_) {} }, 320);
      }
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
