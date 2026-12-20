// Panneau Paramètres Web (sensibilité, inversion glisser, toit visible, FOV, reset).
(function () {
  const STORAGE_KEY = "h2_studio_web_prefs_v1";

  function loadPrefs() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function savePrefs(prefs) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  }

  function stripBustParam() {
    try {
      if (typeof URL === "function" && typeof window !== "undefined" && window.history && typeof window.history.replaceState === "function") {
        const u = new URL(window.location.href);
        if (u.searchParams.has("_h2v")) {
          u.searchParams.delete("_h2v");
          const clean = u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + u.hash;
          window.history.replaceState(null, "", clean);
        }
      }
    } catch (_) {}
  }

  function clearBrowserCaches() {
    try {
      if (typeof window !== "undefined" && typeof window.caches !== "undefined" && window.caches && typeof window.caches.keys === "function") {
        return window.caches.keys().then((keys) => {
          return Promise.all(keys.map((k) => window.caches.delete(k)));
        }).catch(() => {});
      }
    } catch (_) {}
    return Promise.resolve();
  }

  function performFreshReload(bustToken, delayMs) {
    try {
      if (typeof localStorage !== "undefined") localStorage.clear();
    } catch (_) {}
    try {
      if (typeof sessionStorage !== "undefined") sessionStorage.clear();
    } catch (_) {}
    const cacheClearPromise = clearBrowserCaches();
    const doReload = () => {
      try {
        if (typeof localStorage !== "undefined") localStorage.clear();
      } catch (_) {}
      try {
        if (typeof sessionStorage !== "undefined") sessionStorage.clear();
      } catch (_) {}
      try {
        if (window.H2Studio && window.H2Studio.backNavigation) {
          window.H2Studio.backNavigation.disableBackGuardForNavigation();
        }
      } catch (_) {}
      try {
        const proto = String((window.location && window.location.protocol) || "").toLowerCase();
        if ((proto === "http:" || proto === "https:") && typeof URL === "function") {
          const nextUrl = new URL(window.location.href);
          nextUrl.searchParams.set("_h2v", String(bustToken || Date.now()));
          window.location.replace(nextUrl.toString());
          return;
        }
      } catch (_) {}
      try {
        window.location.reload();
      } catch (_) {}
    };
    const wait = Number.isFinite(Number(delayMs)) ? Math.max(0, Number(delayMs)) : 0;
    if (wait > 0) {
      setTimeout(() => {
        cacheClearPromise.then(doReload, doReload);
      }, wait);
    } else {
      cacheClearPromise.then(doReload, doReload);
    }
  }

  window.initH2Settings = function initH2Settings(camera, renderer, fpsApi, showToast, fullscreenApi, skyCoordsApi) {
    stripBustParam();
    const btnOpen = document.getElementById("settings-btn");
    const overlay = document.getElementById("settings-overlay");
    const btnClose = document.getElementById("settings-close-btn");
    const sensSlider = document.getElementById("setting-sensitivity");
    const sensVal = document.getElementById("setting-sensitivity-val");
    let camSmoothSlider = document.getElementById("setting-cam-smooth");
    let camSmoothLabel = document.getElementById("setting-cam-smooth-label");
    let camSmoothVal = document.getElementById("setting-cam-smooth-val");
    if (!camSmoothSlider && sensSlider && sensSlider.parentElement && sensSlider.parentElement.parentElement) {
      const row = document.createElement("div");
      row.className = "setting-row";
      row.innerHTML = [
        '<div class="setting-label-row">',
        '  <label id="setting-cam-smooth-label" for="setting-cam-smooth">Lissage caméra (Cam centrale)</label>',
        '  <span id="setting-cam-smooth-val" class="setting-value">100%</span>',
        '</div>',
        '<input id="setting-cam-smooth" type="range" min="0" max="1.50" step="0.05" value="1.00" />'
      ].join("");
      sensSlider.parentElement.insertAdjacentElement("afterend", row);
      camSmoothSlider = row.querySelector("#setting-cam-smooth");
      camSmoothLabel = row.querySelector("#setting-cam-smooth-label");
      camSmoothVal = row.querySelector("#setting-cam-smooth-val");
    }
    if (camSmoothSlider) camSmoothSlider.max = "1.50";
    const CAM_MODE_LABELS = {
      center: "Cam centrale",
      free: "Cam libre",
      drone: "Drone 100%",
      drone_tps: "Drone TPS (lézard)",
      drone_crea: "Drone 100% créa",
      drone_look: "Drone regard libre"
    };
    const FIREMOJI_SCALE_LABELS = {
      pelog_selisir: "Selisir",
      slendro: "Sléndro",
      pelog_tembung: "Tembung",
      pelog_bem: "Bem",
      georgian_g: "Géorgienne",
      off: "Off"
    };
    const invertSelect = document.getElementById("setting-invert-drag");
    const zoomFovToggle = document.getElementById("setting-zoom-fov");
    let fmScaleRow = document.getElementById("setting-firemoji-scale-row");
    let fmScaleSelect = document.getElementById("setting-firemoji-scale");
    if (!fmScaleRow && typeof document.createElement === "function") {
      const zoomRow = zoomFovToggle && typeof zoomFovToggle.closest === "function"
        ? zoomFovToggle.closest(".setting-row")
        : null;
      if (zoomRow && zoomRow.classList) zoomRow.classList.add("user-secret-setting");
      const anchor = zoomRow || (camSmoothSlider && camSmoothSlider.parentElement) || (sensSlider && sensSlider.parentElement);
      if (anchor && typeof anchor.insertAdjacentElement === "function") {
        const row = document.createElement("div");
        row.id = "setting-firemoji-scale-row";
        row.className = "setting-row";
        row.hidden = true;
        row.innerHTML = [
          '<div class="setting-label-row">',
          '  <label for="setting-firemoji-scale">gamme</label>',
          '</div>',
          '<select id="setting-firemoji-scale" class="lib-select">',
          '  <option value="pelog_selisir">Selisir</option>',
          '  <option value="slendro">Sléndro</option>',
          '  <option value="pelog_tembung">Tembung</option>',
          '  <option value="pelog_bem">Bem</option>',
          '  <option value="georgian_g">Géorgienne</option>',
          '  <option value="off">Off</option>',
          '</select>'
        ].join("");
        anchor.insertAdjacentElement("afterend", row);
        fmScaleRow = row;
        fmScaleSelect = row.querySelector("#setting-firemoji-scale");
      }
    }
    let archiRow = document.getElementById("setting-archi-complement-row");
    let archiToggle = document.getElementById("setting-archi-complement");
    if (!archiRow && typeof document.createElement === "function") {
      const archiAnchor = fmScaleRow || (camSmoothSlider && camSmoothSlider.parentElement) || (sensSlider && sensSlider.parentElement);
      if (archiAnchor && typeof archiAnchor.insertAdjacentElement === "function") {
        const row = document.createElement("label");
        row.id = "setting-archi-complement-row";
        row.className = "setting-row setting-row-inline";
        row.setAttribute("for", "setting-archi-complement");
        row.innerHTML = [
          '<div>',
          '  <span class="setting-label">🏛️ Détails architecturaux</span>',
          '  <div class="setting-desc">Reliefs des murs, charpente, banc et sono de la salle.</div>',
          '</div>',
          '<span class="switch">',
          '  <input id="setting-archi-complement" type="checkbox" />',
          '  <span class="slider"></span>',
          '</span>'
        ].join("");
        archiAnchor.insertAdjacentElement("afterend", row);
        archiRow = row;
        archiToggle = row.querySelector("#setting-archi-complement");
      }
    }
    let bigUiRow = document.getElementById("setting-big-ui-row");
    let bigUiToggle = document.getElementById("setting-big-ui");
    if (!bigUiRow && typeof document.createElement === "function") {
      const bigUiAnchor = archiRow || fmScaleRow || (camSmoothSlider && camSmoothSlider.parentElement) || (sensSlider && sensSlider.parentElement);
      if (bigUiAnchor && typeof bigUiAnchor.insertAdjacentElement === "function") {
        const row = document.createElement("label");
        row.id = "setting-big-ui-row";
        row.className = "setting-row setting-row-inline";
        row.setAttribute("for", "setting-big-ui");
        row.innerHTML = [
          '<div>',
          '  <span class="setting-label"><svg class="h2-doodle-ico" viewBox="0 0 28 28" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5.4 11.7 C5.1 7.2 8.9 4.2 13.1 4.6 C17.6 5.1 19.7 8.9 18.8 13.2 C17.9 17.5 13.8 19.8 9.8 18.7 C6.5 17.7 5.6 14.9 5.4 11.7 Z" fill="currentColor" fill-opacity="0.16"></path><path d="M17.2 16.9 Q20.4 20.1 23.6 23.4"></path><path d="M8.7 9.6 Q10.6 7.4 13.4 7.7" opacity="0.6" stroke-width="1.7"></path></svg> GROS BOUTON</span>',
          '  <div class="setting-desc">Agrandit les textes et les boutons de l\'interface.</div>',
          '</div>',
          '<span class="switch">',
          '  <input id="setting-big-ui" type="checkbox" />',
          '  <span class="slider"></span>',
          '</span>'
        ].join("");
        bigUiAnchor.insertAdjacentElement("afterend", row);
        bigUiRow = row;
        bigUiToggle = row.querySelector("#setting-big-ui");
      }
    }
    let walkArchiRow = document.getElementById("setting-walk-archi-row");
    let walkArchiToggle = document.getElementById("setting-walk-archi");
    if (walkArchiRow && walkArchiRow.classList) walkArchiRow.classList.add("user-secret-setting");
    if (!walkArchiRow && typeof document.createElement === "function") {
      const walkAnchor = archiRow || fmScaleRow || (camSmoothSlider && camSmoothSlider.parentElement) || (sensSlider && sensSlider.parentElement);
      if (walkAnchor && typeof walkAnchor.insertAdjacentElement === "function") {
        const row = document.createElement("label");
        row.id = "setting-walk-archi-row";
        row.className = "setting-row setting-row-inline user-secret-setting";
        row.hidden = true;
        row.setAttribute("for", "setting-walk-archi");
        row.innerHTML = [
          '<div>',
          '  <span class="setting-label">🦎 Marche sur détails archi</span>',
          '  <div class="setting-desc">Permet au lézard, à l\'amibe et au papier de marcher sur le relief architectural (toujours actif pour le poulpe marcheur).</div>',
          '</div>',
          '<span class="switch">',
          '  <input id="setting-walk-archi" type="checkbox" />',
          '  <span class="slider"></span>',
          '</span>'
        ].join("");
        walkAnchor.insertAdjacentElement("afterend", row);
        walkArchiRow = row;
        walkArchiToggle = row.querySelector("#setting-walk-archi");
      }
    }
    let walkMeshesRow = document.getElementById("setting-walk-meshes-row");
    let walkMeshesToggle = document.getElementById("setting-walk-meshes");
    if (walkMeshesRow && walkMeshesRow.classList) walkMeshesRow.classList.add("user-secret-setting");
    if (!walkMeshesRow && typeof document.createElement === "function") {
      const meshAnchor = walkArchiRow || archiRow || fmScaleRow || (camSmoothSlider && camSmoothSlider.parentElement) || (sensSlider && sensSlider.parentElement);
      if (meshAnchor && typeof meshAnchor.insertAdjacentElement === "function") {
        const row = document.createElement("label");
        row.id = "setting-walk-meshes-row";
        row.className = "setting-row setting-row-inline user-secret-setting";
        row.hidden = true;
        row.setAttribute("for", "setting-walk-meshes");
        row.innerHTML = [
          '<div>',
          '  <span class="setting-label">🧊 Marche sur meshes 3D</span>',
          '  <div class="setting-desc">Permet au lézard, à l\'amibe et au papier de marcher sur les objets et meshes 3D importés (toujours actif pour le poulpe marcheur).</div>',
          '</div>',
          '<span class="switch">',
          '  <input id="setting-walk-meshes" type="checkbox" />',
          '  <span class="slider"></span>',
          '</span>'
        ].join("");
        meshAnchor.insertAdjacentElement("afterend", row);
        walkMeshesRow = row;
        walkMeshesToggle = row.querySelector("#setting-walk-meshes");
      }
    }
    const roofToggle = document.getElementById("setting-show-roof");
    const ridgeModeSelect = document.getElementById("setting-ridge-mode");
    const fpsToggle = document.getElementById("setting-show-fps");
    const skyCoordsToggle = document.getElementById("setting-show-sky-coords");
    const gdriveProxyToggle = document.getElementById("setting-gdrive-proxy");
    const actionModeToggle = document.getElementById("setting-action-mode");
    const lpDurSlider = document.getElementById("setting-lp-duration");
    const lpDurVal = document.getElementById("setting-lp-duration-val");
    const lpCancelSlider = document.getElementById("setting-lp-cancel-px");
    const lpCancelVal = document.getElementById("setting-lp-cancel-px-val");
    const lpResetBtn = document.getElementById("setting-lp-reset-btn");
    const resetBtn = document.getElementById("setting-reset-cam-btn");
    const topCamBtn = document.getElementById("setting-top-cam-btn");
    const clearCacheBtn = document.getElementById("setting-clear-cache-btn");
    let actionApiRef = null;
    let firemojiApiRef = null;
    let archiApiRef = null;
    function getArchiRef() {
      return archiApiRef || (typeof window !== "undefined" && window.H2Studio && window.H2Studio.archiComplement) || null;
    }

    const prefs = loadPrefs();
    if (camera && camera.isMobile && prefs._mobileSensDefaultVer !== 2) {
      delete prefs.sensitivity;
    }
    if (prefs._ridgeFrontDefaultVer !== 1) {
      if (prefs.ridgeMode === "average" || prefs.ridgeAverage === true) {
        prefs.ridgeMode = "front";
        delete prefs.ridgeAverage;
      }
    }
    if (prefs._lizardCamSmoothDefaultVer !== 1 && prefs.cameraSmoothByMode && typeof prefs.cameraSmoothByMode === "object") {
      const lizKeys = ["drone", "drone_tps", "drone_crea", "drone_look"];
      for (let i = 0; i < lizKeys.length; i++) {
        const k = lizKeys[i];
        if (prefs.cameraSmoothByMode[k] === 1.0) {
          delete prefs.cameraSmoothByMode[k];
        }
      }
    }
    if (prefs._octopusCamSmoothDefaultVer !== 2 && prefs.cameraSmoothByMode && typeof prefs.cameraSmoothByMode === "object") {
      const octKeys = ["octopus_drone", "octopus_drone_tps", "octopus_drone_crea", "octopus_drone_look"];
      for (let i = 0; i < octKeys.length; i++) {
        const k = octKeys[i];
        if (prefs.cameraSmoothByMode[k] === 0.85 || prefs.cameraSmoothByMode[k] === 1.25) {
          delete prefs.cameraSmoothByMode[k];
        }
      }
    }
    function normalizeInvertDragMode(mode, legacyInvert) {
      if (mode === "both" || mode === "x" || mode === "y" || mode === "none") return mode;
      return legacyInvert ? "both" : "none";
    }

    function getCameraInvertMode() {
      if (!camera) return "none";
      if (camera.invertDragMode === "both" || camera.invertDragMode === "x" || camera.invertDragMode === "y" || camera.invertDragMode === "none") {
        return camera.invertDragMode;
      }
      return camera.invertDrag ? "both" : "none";
    }

    function setCameraInvertMode(mode) {
      if (!camera) return;
      const norm = normalizeInvertDragMode(mode, false);
      if (typeof camera.setInvertDragMode === "function") {
        camera.setInvertDragMode(norm);
      } else {
        camera.invertDragMode = norm;
        camera.invertDrag = norm === "both";
      }
    }

    if (typeof prefs.sensitivity === "number") camera.sensitivity = prefs.sensitivity;
    if (prefs.cameraSmoothByMode && typeof prefs.cameraSmoothByMode === "object" && camera && typeof camera.setSmoothForMode === "function") {
      const keys = [
        "center", "free", "drone", "drone_tps", "drone_crea", "drone_look",
        "octopus_drone", "octopus_drone_tps", "octopus_drone_crea", "octopus_drone_look",
        "tache_topdown"
      ];
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (typeof prefs.cameraSmoothByMode[k] === "number" && Number.isFinite(prefs.cameraSmoothByMode[k])) {
          camera.setSmoothForMode(k, prefs.cameraSmoothByMode[k]);
        }
      }
    }
    let firemojiSwingScalePref = (typeof prefs.firemojiSwingScale === "string" && FIREMOJI_SCALE_LABELS[prefs.firemojiSwingScale])
      ? prefs.firemojiSwingScale
      : null;
    const savedInvertMode = typeof prefs.invertDragMode === "string"
      ? normalizeInvertDragMode(prefs.invertDragMode, false)
      : (typeof prefs.invertDrag === "boolean" ? (prefs.invertDrag ? "both" : "none") : null);
    if (savedInvertMode !== null) {
      setCameraInvertMode(savedInvertMode);
    }
    if (typeof prefs.zoomFovOnly === "boolean" && camera) {
      camera.zoomFovOnly = prefs.zoomFovOnly;
    }
    if (typeof prefs.showRoof === "boolean") renderer.state.showRoof = prefs.showRoof;
    const savedRidgeMode = typeof prefs.ridgeMode === "string"
      ? prefs.ridgeMode
      : (typeof prefs.ridgeAverage === "boolean" ? (prefs.ridgeAverage ? "average" : "front") : null);
    if (savedRidgeMode !== null) {
      if (typeof renderer.setRidgeMode === "function") {
        renderer.setRidgeMode(savedRidgeMode);
      } else {
        renderer.state.ridgeMode = savedRidgeMode;
        renderer.state.ridgeAverage = savedRidgeMode === "average";
      }
    }
    const skyExplicitlyDisabled = renderer.state.showSkySphere === false || (typeof renderer.state.skyAlpha === "number" && renderer.state.skyAlpha <= 0.001);
    if (!skyExplicitlyDisabled && typeof prefs.skyAlpha === "number") {
      renderer.state.skyAlpha = Math.max(0, Math.min(1, prefs.skyAlpha));
    }
    renderer.state.showSkySphere = renderer.state.showSkySphere !== false && (typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0) > 0.001;
    if (typeof prefs.skySeamJarBack === "boolean") {
      if (typeof renderer.setSkySeamJarBack === "function") {
        renderer.setSkySeamJarBack(prefs.skySeamJarBack);
      } else {
        renderer.state.skySeamJarBack = prefs.skySeamJarBack;
      }
    }
    if (typeof prefs.wallAlpha === "number") renderer.state.wallAlpha = Math.max(0, Math.min(1, prefs.wallAlpha));
    if (typeof prefs.overlayAlpha === "number") renderer.state.overlayAlpha = Math.max(0, Math.min(1, prefs.overlayAlpha));
    if (typeof prefs.showFps === "boolean" && fpsApi) fpsApi.setVisible(prefs.showFps);
    if (typeof prefs.showSkyCoords === "boolean" && skyCoordsApi) skyCoordsApi.setVisible(prefs.showSkyCoords);
    let bigUiEnabled = typeof prefs.bigUi === "boolean" ? prefs.bigUi : true;
    function applyBigUi(on) {
      bigUiEnabled = Boolean(on);
      if (typeof document !== "undefined") {
        if (document.body && document.body.classList && typeof document.body.classList.toggle === "function") {
          document.body.classList.toggle("h2-big-ui", bigUiEnabled);
        }
        if (document.documentElement && document.documentElement.classList && typeof document.documentElement.classList.toggle === "function") {
          document.documentElement.classList.toggle("h2-big-ui", bigUiEnabled);
        }
      }
    }
    applyBigUi(bigUiEnabled);
    let useGdriveProxy = typeof prefs.useGdriveProxy === "boolean" ? prefs.useGdriveProxy : true;
    if (window.H2VideoPlayer && typeof window.H2VideoPlayer.setGdriveProxyEnabled === "function") {
      window.H2VideoPlayer.setGdriveProxyEnabled(useGdriveProxy);
    }
    if (fullscreenApi && typeof fullscreenApi.setKeepAwakeEnabled === "function") {
      fullscreenApi.setKeepAwakeEnabled(true);
    }

    function currentPrefs() {
      const curInvertMode = getCameraInvertMode();
      return {
        _mobileSensDefaultVer: 2,
        _ridgeFrontDefaultVer: 1,
        _lizardCamSmoothDefaultVer: 1,
        _octopusCamSmoothDefaultVer: 2,
        sensitivity: camera.sensitivity,
        cameraSmoothByMode: (camera && camera.smoothByMode && typeof camera.smoothByMode === "object")
          ? Object.assign({}, camera.smoothByMode)
          : undefined,
        invertDrag: curInvertMode === "both",
        invertDragMode: curInvertMode,
        zoomFovOnly: Boolean(camera && camera.zoomFovOnly),
        showRoof: renderer.state.showRoof,
        ridgeMode: typeof renderer.state.ridgeMode === "string" ? renderer.state.ridgeMode : "front",
        skyAlpha: typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0,
        skySeamJarBack: Boolean(renderer.state.skySeamJarBack),
        wallAlpha: (actionApiRef && typeof actionApiRef.getBaseWallAlpha === "function" && actionApiRef.getBaseWallAlpha() !== null)
          ? actionApiRef.getBaseWallAlpha()
          : (typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.15),
        overlayAlpha: (actionApiRef && typeof actionApiRef.getBaseOverlayAlpha === "function" && actionApiRef.getBaseOverlayAlpha() !== null)
          ? actionApiRef.getBaseOverlayAlpha()
          : (typeof renderer.state.overlayAlpha === "number" ? renderer.state.overlayAlpha : 0.33),
        showFps: fpsApi ? fpsApi.isVisible() : false,
        showSkyCoords: skyCoordsApi ? skyCoordsApi.isVisible() : false,
        bigUi: Boolean(bigUiEnabled),
        useGdriveProxy: Boolean(useGdriveProxy),
        actionMode: actionApiRef && typeof actionApiRef.isToggleActive === "function"
          ? actionApiRef.isToggleActive()
          : (typeof prefs.actionMode === "boolean" ? prefs.actionMode : false),
        longPressMs: actionApiRef ? actionApiRef.getLongPressMs() : (typeof prefs.longPressMs === "number" ? prefs.longPressMs : 450),
        longPressCancelPx: actionApiRef ? actionApiRef.getLongPressCancelPx() : (typeof prefs.longPressCancelPx === "number" ? prefs.longPressCancelPx : 12),
        firemojiSwingScale: firemojiSwingScalePref || undefined
      };
    }

    function savePrefsNow() {
      savePrefs(currentPrefs());
    }

    function syncUi() {
      if (sensSlider) {
        if ((Number(sensSlider.max) || 0) < 4.0) sensSlider.max = "4.0";
        sensSlider.value = String(camera.sensitivity.toFixed(2));
      }
      if (sensVal) sensVal.textContent = camera.sensitivity.toFixed(2) + "x";
      if (camSmoothSlider && camera) {
        const rawModeKey = (typeof camera.activeCameraMode === "string" && camera.activeCameraMode) ? camera.activeCameraMode : "center";
        const baseModeKey = rawModeKey.indexOf("octopus_") === 0
          ? rawModeKey.slice(8)
          : (rawModeKey === "tache_topdown" ? "center" : rawModeKey);
        let effectiveModeKey = baseModeKey;
        let camLabel = CAM_MODE_LABELS[baseModeKey] || baseModeKey;
        if (firemojiApiRef && typeof firemojiApiRef.isEnabled === "function" && firemojiApiRef.isEnabled() && typeof firemojiApiRef.getLocalPlayer === "function") {
          const lp = firemojiApiRef.getLocalPlayer();
          const fmp = typeof firemojiApiRef.getParams === "function" ? firemojiApiRef.getParams() : null;
          if (lp && lp.form === "ptero" && fmp && fmp.hybridPtero) {
            const vm = fmp.pteroViewMode === "fpv" ? "FPV" : (fmp.pteroViewMode === "tps_cine" ? "Ciné" : "TPS");
            camLabel = "Vol Ptéromouche (" + vm + ")";
          } else if (lp && lp.form === "tache" && fmp && fmp.hybridTache) {
            if (fmp.tacheCamMode !== "center") effectiveModeKey = "tache_topdown";
            camLabel = "Tache (" + (fmp.tacheCamMode === "center" ? "Cam centrale" : "Top-Down") + ")";
          } else if (lp && lp.form === "paper" && fmp && fmp.hybridPaper) {
            camLabel = "Coupage papier (" + (fmp.paperCamMode === "center" ? "Cam centrale" : "Top-Down") + ")";
          } else if (lp && lp.form === "tadpole" && fmp && fmp.hybridTadpole) {
            if (fmp.tadpoleCamMode !== "center") effectiveModeKey = "tache_topdown";
            camLabel = "Têtard Doodle (" + (fmp.tadpoleCamMode === "center" ? "Cam centrale" : "Top-Down") + ")";
          } else if (lp && lp.form === "octopus" && fmp && fmp.hybridOctopus) {
            if (baseModeKey === "drone" || baseModeKey === "drone_tps" || baseModeKey === "drone_crea" || baseModeKey === "drone_look") {
              effectiveModeKey = "octopus_" + baseModeKey;
            }
            const ocModeLabel = baseModeKey === "drone_tps" ? "Suivre" : (CAM_MODE_LABELS[baseModeKey] || baseModeKey);
            camLabel = "Poulpe marcheur (" + ocModeLabel + ")";
          }
        }
        const sm = typeof camera.getSmoothForMode === "function" ? camera.getSmoothForMode(effectiveModeKey) : (Number(camera.smooth) || 1.0);
        camSmoothSlider.value = String(sm.toFixed(2));
        if (camSmoothVal) camSmoothVal.textContent = Math.round(sm * 100) + "%";
        if (camSmoothLabel) camSmoothLabel.textContent = "Lissage caméra (" + camLabel + ")";
      }
      if (invertSelect) {
        const curInvertMode = getCameraInvertMode();
        if (invertSelect.tagName === "SELECT" || typeof invertSelect.checked !== "boolean") {
          invertSelect.value = curInvertMode;
        } else {
          invertSelect.checked = curInvertMode === "both";
        }
      }
      if (zoomFovToggle && camera) zoomFovToggle.checked = Boolean(camera.zoomFovOnly);
      if (fmScaleRow) {
        const fmActive = Boolean(firemojiApiRef && typeof firemojiApiRef.isEnabled === "function" && firemojiApiRef.isEnabled());
        const lpNow = (fmActive && typeof firemojiApiRef.getLocalPlayer === "function") ? firemojiApiRef.getLocalPlayer() : null;
        const fmParams = (fmActive && typeof firemojiApiRef.getParams === "function") ? firemojiApiRef.getParams() : null;
        const inPteroForm = Boolean(lpNow && lpNow.form === "ptero" && fmParams && fmParams.hybridPtero);
        fmScaleRow.hidden = !fmActive || inPteroForm;
        if (fmActive && !inPteroForm && fmScaleSelect && fmParams) {
          const curScale = (typeof fmParams.swingScale === "string" && FIREMOJI_SCALE_LABELS[fmParams.swingScale])
            ? fmParams.swingScale
            : "pelog_selisir";
          fmScaleSelect.value = curScale;
        }
      }
      if (archiRow) {
        const archi = getArchiRef();
        const hasArchi = Boolean(archi && typeof archi.isActive === "function");
        archiRow.hidden = !hasArchi;
        if (hasArchi && archiToggle) {
          archiToggle.checked = Boolean(archi.isActive());
        }
      }
      const fmActiveWalk = Boolean(firemojiApiRef && typeof firemojiApiRef.isEnabled === "function" && firemojiApiRef.isEnabled());
      const fmParamsWalk = (fmActiveWalk && typeof firemojiApiRef.getParams === "function") ? firemojiApiRef.getParams() : null;
      const hasWalkSupport = Boolean(
        fmActiveWalk &&
        fmParamsWalk &&
        (fmParamsWalk.skinMode === "lizard" || fmParamsWalk.hybridOctopus) &&
        typeof window !== "undefined" &&
        window.H2SurfaceSnap
      );
      if (walkArchiRow) {
        walkArchiRow.hidden = !hasWalkSupport;
        if (hasWalkSupport && walkArchiToggle) {
          walkArchiToggle.checked = Boolean(fmParamsWalk.walkOnArchi);
        }
      }
      if (walkMeshesRow) {
        walkMeshesRow.hidden = !hasWalkSupport;
        if (hasWalkSupport && walkMeshesToggle) {
          walkMeshesToggle.checked = Boolean(fmParamsWalk.walkOnMeshes);
        }
      }
      if (roofToggle) roofToggle.checked = Boolean(renderer.state.showRoof);
      if (ridgeModeSelect) {
        ridgeModeSelect.value = typeof renderer.state.ridgeMode === "string" ? renderer.state.ridgeMode : "front";
      }
      if (fpsToggle && fpsApi) fpsToggle.checked = Boolean(fpsApi.isVisible());
      if (skyCoordsToggle && skyCoordsApi) skyCoordsToggle.checked = Boolean(skyCoordsApi.isVisible());
      if (bigUiToggle) bigUiToggle.checked = Boolean(bigUiEnabled);
      if (gdriveProxyToggle) gdriveProxyToggle.checked = Boolean(useGdriveProxy);
      if (actionApiRef) {
        if (actionModeToggle) actionModeToggle.checked = Boolean(actionApiRef.isActionActive());
        const lpMs = actionApiRef.getLongPressMs();
        if (lpDurSlider) lpDurSlider.value = String(lpMs);
        if (lpDurVal) lpDurVal.textContent = Math.round(lpMs) + " ms";
        const lpPx = actionApiRef.getLongPressCancelPx();
        if (lpCancelSlider) lpCancelSlider.value = String(lpPx);
        if (lpCancelVal) lpCancelVal.textContent = Math.round(lpPx) + " px";
      }
      if (topCamBtn) {
        const isTop = typeof camera.isTopView === "function" && camera.isTopView();
        topCamBtn.classList.toggle("is-active", isTop);
        topCamBtn.setAttribute("aria-pressed", isTop ? "true" : "false");
      }
    }

    function open() {
      syncUi();
      if (overlay) overlay.classList.add("open");
      if (window.H2Studio && window.H2Studio.backNavigation) {
        window.H2Studio.backNavigation.syncHistoryGuard(true);
      }
    }

    function close() {
      if (overlay) overlay.classList.remove("open");
    }

    function isOpen() {
      return Boolean(overlay && overlay.classList.contains("open"));
    }

    if (btnOpen) {
      btnOpen.addEventListener("click", (e) => {
        e.stopPropagation();
        open();
      });
    }
    if (btnClose) btnClose.addEventListener("click", close);
    if (overlay) {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay) close();
      });
    }
    window.addEventListener("keydown", (e) => {
      if (window.H2Studio && window.H2Studio.backNavigation) return;
      if (e.key === "Escape") close();
    });

    if (sensSlider) {
      sensSlider.addEventListener("input", () => {
        camera.sensitivity = Number(sensSlider.value) || 1.0;
        if (sensVal) sensVal.textContent = camera.sensitivity.toFixed(2) + "x";
        savePrefs(currentPrefs());
      });
    }

    if (camSmoothSlider) {
      camSmoothSlider.addEventListener("input", () => {
        const rawModeKey = (camera && typeof camera.activeCameraMode === "string" && camera.activeCameraMode) ? camera.activeCameraMode : "center";
        const baseModeKey = rawModeKey.indexOf("octopus_") === 0
          ? rawModeKey.slice(8)
          : (rawModeKey === "tache_topdown" ? "center" : rawModeKey);
        let modeKey = baseModeKey;
        if (firemojiApiRef && typeof firemojiApiRef.isEnabled === "function" && firemojiApiRef.isEnabled() && typeof firemojiApiRef.getLocalPlayer === "function") {
          const lp = firemojiApiRef.getLocalPlayer();
          const fmp = typeof firemojiApiRef.getParams === "function" ? firemojiApiRef.getParams() : null;
          if (lp && lp.form === "tache" && fmp && fmp.hybridTache && fmp.tacheCamMode !== "center") {
            modeKey = "tache_topdown";
          } else if (lp && lp.form === "tadpole" && fmp && fmp.hybridTadpole && fmp.tadpoleCamMode !== "center") {
            modeKey = "tache_topdown";
          } else if (lp && lp.form === "octopus" && fmp && fmp.hybridOctopus &&
              (baseModeKey === "drone" || baseModeKey === "drone_tps" || baseModeKey === "drone_crea" || baseModeKey === "drone_look")) {
            modeKey = "octopus_" + baseModeKey;
          }
        }
        const val = Number(camSmoothSlider.value);
        if (camera && typeof camera.setSmoothForMode === "function") {
          camera.setSmoothForMode(modeKey, val);
        } else if (camera) {
          camera.smooth = val;
        }
        if (camSmoothVal) camSmoothVal.textContent = Math.round((Number.isFinite(val) ? val : 0.4) * 100) + "%";
        savePrefs(currentPrefs());
      });
    }
    if (camera) {
      camera._onModeSmoothChange = () => {
        syncUi();
      };
    }

    if (invertSelect) {
      invertSelect.addEventListener("change", () => {
        const nextMode = (invertSelect.tagName === "SELECT" || typeof invertSelect.checked !== "boolean")
          ? normalizeInvertDragMode(invertSelect.value, false)
          : (invertSelect.checked ? "both" : "none");
        setCameraInvertMode(nextMode);
        savePrefs(currentPrefs());
      });
    }

    if (zoomFovToggle && camera) {
      zoomFovToggle.addEventListener("change", () => {
        camera.zoomFovOnly = Boolean(zoomFovToggle.checked);
        savePrefs(currentPrefs());
      });
    }

    if (roofToggle) {
      roofToggle.addEventListener("change", () => {
        renderer.state.showRoof = Boolean(roofToggle.checked);
        savePrefs(currentPrefs());
      });
    }

    if (ridgeModeSelect) {
      ridgeModeSelect.addEventListener("change", () => {
        const mode = ridgeModeSelect.value || "front";
        if (typeof renderer.setRidgeMode === "function") {
          renderer.setRidgeMode(mode);
        } else {
          renderer.state.ridgeMode = mode;
          renderer.state.ridgeAverage = mode === "average";
        }
        savePrefs(currentPrefs());
      });
    }

    if (fpsToggle && fpsApi) {
      fpsToggle.addEventListener("change", () => {
        fpsApi.setVisible(Boolean(fpsToggle.checked));
        savePrefs(currentPrefs());
      });
    }

    if (skyCoordsToggle && skyCoordsApi) {
      skyCoordsToggle.addEventListener("change", () => {
        skyCoordsApi.setVisible(Boolean(skyCoordsToggle.checked));
        savePrefs(currentPrefs());
      });
    }

    if (gdriveProxyToggle) {
      gdriveProxyToggle.addEventListener("change", () => {
        useGdriveProxy = Boolean(gdriveProxyToggle.checked);
        if (window.H2VideoPlayer && typeof window.H2VideoPlayer.setGdriveProxyEnabled === "function") {
          window.H2VideoPlayer.setGdriveProxyEnabled(useGdriveProxy);
        }
        savePrefs(currentPrefs());
      });
    }

    function bindFiremoji(api) {
      firemojiApiRef = api || null;
      if (firemojiApiRef && firemojiSwingScalePref && typeof firemojiApiRef.setParam === "function") {
        firemojiApiRef.setParam("swingScale", firemojiSwingScalePref);
      }
      syncUi();
    }

    function bindArchiComplement(api) {
      archiApiRef = api || null;
      syncUi();
    }

    if (archiToggle) {
      archiToggle.addEventListener("change", () => {
        const archi = getArchiRef();
        if (!archi) return;
        const nextOn = Boolean(archiToggle.checked);
        if (nextOn && typeof archi.setState === "function") {
          archi.setState({
            reliefWalls: true,
            trusses: true,
            bench: true,
            benchMask: true,
            audio: true,
            baes: false,
            style: "decor",
            showEdges: false,
            opacity: 1.0,
            reliefAccent: 0.48
          }, { silent: true });
        } else if (!nextOn && typeof archi.setAll === "function") {
          archi.setAll(false, { silent: true });
        }
        syncUi();
      });
    }

    if (bigUiToggle) {
      bigUiToggle.addEventListener("change", () => {
        applyBigUi(Boolean(bigUiToggle.checked));
        savePrefsNow();
      });
    }

    if (walkArchiToggle) {
      walkArchiToggle.addEventListener("change", () => {
        if (!firemojiApiRef || typeof firemojiApiRef.setParam !== "function") return;
        const nextOn = Boolean(walkArchiToggle.checked);
        firemojiApiRef.setParam("walkOnArchi", nextOn);
        syncUi();
      });
    }

    if (walkMeshesToggle) {
      walkMeshesToggle.addEventListener("change", () => {
        if (!firemojiApiRef || typeof firemojiApiRef.setParam !== "function") return;
        const nextOn = Boolean(walkMeshesToggle.checked);
        firemojiApiRef.setParam("walkOnMeshes", nextOn);
        syncUi();
      });
    }

    if (fmScaleSelect) {
      fmScaleSelect.addEventListener("change", () => {
        const nextScale = String(fmScaleSelect.value || "pelog_selisir");
        if (!FIREMOJI_SCALE_LABELS[nextScale]) return;
        firemojiSwingScalePref = nextScale;
        if (firemojiApiRef && typeof firemojiApiRef.setParam === "function") {
          firemojiApiRef.setParam("swingScale", nextScale);
        }
        savePrefs(currentPrefs());
      });
    }

    function bindAction(api) {
      actionApiRef = api || null;
      if (!actionApiRef) return;
      if (typeof prefs.actionMode === "boolean" && typeof actionApiRef.setToggleActive === "function") {
        actionApiRef.setToggleActive(prefs.actionMode);
      }
      if (typeof prefs.longPressMs === "number" && Number.isFinite(prefs.longPressMs)) {
        actionApiRef.setLongPressMs(prefs.longPressMs);
      }
      if (typeof prefs.longPressCancelPx === "number" && Number.isFinite(prefs.longPressCancelPx)) {
        actionApiRef.setLongPressCancelPx(prefs.longPressCancelPx);
      }
      syncUi();
    }

    if (actionModeToggle) {
      actionModeToggle.addEventListener("change", () => {
        if (!actionApiRef) return;
        actionApiRef.setToggleActive(Boolean(actionModeToggle.checked));
        savePrefs(currentPrefs());
      });
    }

    if (lpDurSlider) {
      lpDurSlider.addEventListener("input", () => {
        if (!actionApiRef) return;
        actionApiRef.setLongPressMs(Number(lpDurSlider.value));
        if (lpDurVal) lpDurVal.textContent = Math.round(actionApiRef.getLongPressMs()) + " ms";
        savePrefs(currentPrefs());
      });
    }

    if (lpCancelSlider) {
      lpCancelSlider.addEventListener("input", () => {
        if (!actionApiRef) return;
        actionApiRef.setLongPressCancelPx(Number(lpCancelSlider.value));
        if (lpCancelVal) lpCancelVal.textContent = Math.round(actionApiRef.getLongPressCancelPx()) + " px";
        savePrefs(currentPrefs());
      });
    }

    if (lpResetBtn) {
      lpResetBtn.addEventListener("click", () => {
        if (!actionApiRef) return;
        actionApiRef.resetInteractionDefaults();
        savePrefs(currentPrefs());
        syncUi();
        if (typeof showToast === "function") showToast("Paramètres d'interaction réinitialisés.");
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        camera.reset();
        syncUi();
      });
    }

    if (topCamBtn) {
      topCamBtn.addEventListener("click", () => {
        if (typeof camera.setTopView === "function") {
          camera.setTopView();
        }
        syncUi();
        if (typeof showToast === "function") {
          showToast(
            renderer.state.showRoof
              ? "Vue du dessus activée (masquez le toit pour voir l'intérieur)."
              : "Vue du dessus activée (intérieur visible)."
          );
        }
      });
    }

    if (clearCacheBtn) {
      clearCacheBtn.addEventListener("click", () => {
        const hasStorage = typeof localStorage !== "undefined" || typeof sessionStorage !== "undefined";
        const hasCachesApi = typeof window !== "undefined" && typeof window.caches !== "undefined" && Boolean(window.caches);
        const cleared = hasStorage || hasCachesApi;
        if (typeof showToast === "function") {
          showToast(
            cleared
              ? "Cache effacé. Rechargement…"
              : "Impossible d'effacer le cache local."
          );
        }
        if (cleared) {
          performFreshReload(Date.now(), 350);
        }
      });
    }

    // Détection non-bloquante des mises à jour en ligne (onglet resté ouvert / retour de veille mobile)
    const liveUpdateApi = (function initLiveUpdateWatcher() {
      const cfg = (typeof window !== "undefined" && window.__H2_CONFIG__ && typeof window.__H2_CONFIG__ === "object")
        ? window.__H2_CONFIG__
        : null;
      const isUserMode = Boolean(cfg && cfg.export && cfg.export.userMode);
      const currentVer = (cfg && cfg.export && typeof cfg.export.version === "string")
        ? cfg.export.version.trim()
        : "";
      const CHECK_COOLDOWN_MS = 90000;
      const POLL_INTERVAL_MS = 180000;
      let detectedVer = "";
      let dismissedVer = "";
      let lastCheckAt = 0;
      let inFlight = false;

      function triggerUpdateReload(ver) {
        if (typeof showToast === "function") {
          showToast("Mise à jour vers " + (ver || "la nouvelle version") + "…");
        }
        performFreshReload(ver || Date.now(), 200);
      }

      function ensureSettingsUpdateBtn(ver) {
        if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
        let btn = document.getElementById("h2-settings-update-btn");
        if (!btn) {
          btn = document.createElement("button");
          btn.id = "h2-settings-update-btn";
          btn.type = "button";
          btn.className = "settings-btn-primary h2-update-action-btn";
          btn.addEventListener("click", () => {
            triggerUpdateReload(detectedVer || ver);
          });
          if (clearCacheBtn && clearCacheBtn.parentElement && typeof clearCacheBtn.insertAdjacentElement === "function") {
            clearCacheBtn.insertAdjacentElement("beforebegin", btn);
          } else {
            const bodyEl = document.getElementById("settings-body");
            if (bodyEl && typeof bodyEl.appendChild === "function") {
              bodyEl.appendChild(btn);
            }
          }
        }
        btn.textContent = "↻ Mettre à jour (" + ver + ")";
        btn.title = "Charger la nouvelle version " + ver;
        return btn;
      }

      function ensureAlienUpdateBtn(ver) {
        if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
        const bubble = document.getElementById("alien-action-bubble");
        if (!bubble) return null;
        let btn = document.getElementById("h2-alien-update-btn");
        if (!btn) {
          btn = document.createElement("button");
          btn.id = "h2-alien-update-btn";
          btn.type = "button";
          btn.className = "h2-update-action-btn";
          btn.addEventListener("click", (ev) => {
            if (ev && typeof ev.stopPropagation === "function") ev.stopPropagation();
            triggerUpdateReload(detectedVer || ver);
          });
          if (typeof bubble.insertBefore === "function" && bubble.firstChild) {
            bubble.insertBefore(btn, bubble.firstChild);
          } else if (typeof bubble.appendChild === "function") {
            bubble.appendChild(btn);
          }
        }
        btn.textContent = "↻ Mise à jour (" + ver + ")";
        btn.title = "Recharger pour passer à la version " + ver;
        return btn;
      }

      function hideUpdateBanner() {
        if (typeof document === "undefined") return;
        const el = document.getElementById("h2-update-banner");
        if (el && el.classList) {
          el.classList.remove("open");
        }
      }

      function showUpdateBanner(ver) {
        if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") return null;
        let banner = document.getElementById("h2-update-banner");
        if (!banner) {
          banner = document.createElement("div");
          banner.id = "h2-update-banner";
          banner.setAttribute("role", "status");
          banner.setAttribute("aria-live", "polite");
          banner.innerHTML = [
            '<span class="h2-ub-text"></span>',
            '<div class="h2-ub-actions">',
            '  <button id="h2-update-banner-reload" class="h2-ub-btn h2-ub-btn-primary" type="button">Recharger</button>',
            '  <button id="h2-update-banner-later" class="h2-ub-btn h2-ub-btn-later" type="button">Plus tard</button>',
            '</div>'
          ].join("");
          document.body.appendChild(banner);
          const reloadBtn = banner.querySelector("#h2-update-banner-reload");
          const laterBtn = banner.querySelector("#h2-update-banner-later");
          if (reloadBtn) {
            reloadBtn.addEventListener("click", () => {
              triggerUpdateReload(detectedVer || ver);
            });
          }
          if (laterBtn) {
            laterBtn.addEventListener("click", () => {
              dismissedVer = detectedVer || ver;
              hideUpdateBanner();
              if (typeof showToast === "function") {
                showToast("Mise à jour disponible dans Paramètres ou le menu Alien.");
              }
            });
          }
        }
        const txt = banner.querySelector(".h2-ub-text");
        if (txt) {
          txt.textContent = "Nouvelle version disponible (" + ver + ")";
        }
        if (banner.classList) banner.classList.add("open");
        return banner;
      }

      function notifyUpdateAvailable(remoteVer) {
        const cleanVer = typeof remoteVer === "string" ? remoteVer.trim() : "";
        if (!cleanVer || (currentVer && cleanVer === currentVer)) return false;
        detectedVer = cleanVer;
        if (typeof document !== "undefined" && document.body && document.body.classList) {
          document.body.classList.add("h2-update-available");
        }
        ensureSettingsUpdateBtn(cleanVer);
        ensureAlienUpdateBtn(cleanVer);
        if (dismissedVer !== cleanVer) {
          showUpdateBanner(cleanVer);
        }
        return true;
      }

      function checkForUpdate(force) {
        if (!isUserMode || !currentVer || inFlight) return Promise.resolve(false);
        const proto = String((typeof window !== "undefined" && window.location && window.location.protocol) || "").toLowerCase();
        if ((proto !== "http:" && proto !== "https:") || typeof fetch !== "function") {
          return Promise.resolve(false);
        }
        if (!force && typeof document !== "undefined" && document.visibilityState === "hidden") {
          return Promise.resolve(false);
        }
        const now = Date.now();
        if (!force && lastCheckAt > 0 && (now - lastCheckAt) < CHECK_COOLDOWN_MS) {
          return Promise.resolve(false);
        }
        lastCheckAt = now;
        inFlight = true;
        return fetch("version.json?t=" + now, { cache: "no-store" })
          .then((resp) => (resp && resp.ok ? resp.json() : null))
          .then((data) => {
            inFlight = false;
            const remoteVer = data && typeof data.version === "string" ? data.version.trim() : "";
            if (remoteVer && remoteVer !== currentVer) {
              return notifyUpdateAvailable(remoteVer);
            }
            return false;
          })
          .catch(() => {
            inFlight = false;
            return false;
          });
      }

      if (isUserMode && currentVer && typeof window !== "undefined" && typeof document !== "undefined") {
        if (typeof document.addEventListener === "function") {
          document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "visible") {
              checkForUpdate(false);
            }
          });
        }
        if (typeof window.addEventListener === "function") {
          window.addEventListener("pageshow", (ev) => {
            if (ev && ev.persisted) {
              checkForUpdate(true);
            }
          });
        }
        if (typeof setInterval === "function") {
          setInterval(() => {
            if (document.visibilityState === "visible") {
              checkForUpdate(false);
            }
          }, POLL_INTERVAL_MS);
        }
      }

      return {
        checkForUpdate,
        notifyUpdateAvailable,
        getDetectedVersion: () => detectedVer
      };
    })();

    syncUi();
    return {
      open,
      close,
      isOpen,
      syncUi,
      savePrefsNow,
      bindAction,
      bindFiremoji,
      bindArchiComplement,
      setBigUi: (on) => { applyBigUi(on); savePrefsNow(); syncUi(); },
      isBigUi: () => bigUiEnabled,
      checkForUpdate: liveUpdateApi.checkForUpdate,
      notifyUpdateAvailable: liveUpdateApi.notifyUpdateAvailable
    };
  };

  const guardedTouchMenuContainers = typeof WeakSet === "function" ? new WeakSet() : null;

  function installTouchMenuGuardOnContainer(scrollEl) {
    if (!scrollEl || typeof scrollEl.addEventListener !== "function") return;
    if (guardedTouchMenuContainers) {
      if (guardedTouchMenuContainers.has(scrollEl)) return;
      guardedTouchMenuContainers.add(scrollEl);
    }

    let lastScrollTs = -10000;
    let activeTouch = null;
    let suppressClickUntil = 0;
    let lastTouchEndTs = -10000;
    let postRangeGuard = null;
    let allowSyntheticForEl = null;

    function isRangeInput(el) {
      return Boolean(
        el &&
        el.tagName === "INPUT" &&
        String(el.type || "").toLowerCase() === "range" &&
        !el.disabled
      );
    }

    function computeRangeValueFromClientX(el, clientX) {
      const rect = el.getBoundingClientRect();
      const pad = Math.min(9, rect.width * 0.08);
      const usable = Math.max(1, rect.width - pad * 2);
      const ratio = Math.max(0, Math.min(1, (clientX - (rect.left + pad)) / usable));
      const min = (el.min !== "" && Number.isFinite(Number(el.min))) ? Number(el.min) : 0;
      const max = (el.max !== "" && Number.isFinite(Number(el.max))) ? Number(el.max) : 100;
      const stepRaw = String(el.step || "1").trim();
      const step = stepRaw === "any" ? 0 : (Number(stepRaw) > 0 ? Number(stepRaw) : 1);
      const raw = min + ratio * (max - min);
      const stepped = step > 0 ? (min + Math.round((raw - min) / step) * step) : raw;
      const clamped = Math.max(min, Math.min(max, stepped));
      const dotIdx = stepRaw.indexOf(".");
      const decimals = (dotIdx >= 0 && step > 0) ? (stepRaw.length - dotIdx - 1) : 0;
      if (decimals > 0) {
        return String(Number(clamped.toFixed(decimals)));
      }
      return step > 0 ? String(Math.round(clamped)) : String(clamped);
    }

    function emitRangeValue(el, nextVal, eventType) {
      el.value = String(nextVal);
      allowSyntheticForEl = el;
      try {
        el.dispatchEvent(new Event(eventType, { bubbles: true }));
      } finally {
        allowSyntheticForEl = null;
      }
    }

    scrollEl.addEventListener("scroll", () => {
      lastScrollTs = performance.now();
    }, { passive: true });

    scrollEl.addEventListener("touchstart", (ev) => {
      if (ev.touches.length !== 1) {
        if (activeTouch && activeTouch.isRange && activeTouch.mode === "pending") {
          activeTouch.mode = "scroll";
          activeTouch.target.value = activeTouch.startValue;
        }
        return;
      }
      const t = ev.touches[0];
      if (!t) return;
      const now = performance.now();
      const wasMomentum = (now - lastScrollTs) < 180;
      if (!wasMomentum && (now - lastTouchEndTs) > 60) {
        suppressClickUntil = 0;
      }
      const rawTarget = ev.target;
      const target = rawTarget && rawTarget.nodeType === 3 ? rawTarget.parentElement : rawTarget;
      const isRange = isRangeInput(target);
      const touchState = {
        id: t.identifier,
        target,
        isRange,
        startValue: isRange ? target.value : "",
        startX: t.clientX,
        startY: t.clientY,
        startScrollTop: scrollEl.scrollTop,
        startScrollLeft: scrollEl.scrollLeft,
        mode: "pending",
        moved: false,
        scrolled: false,
        wasMomentum
      };
      activeTouch = touchState;

      if (isRange) {
        window.setTimeout(() => {
          if (
            activeTouch === touchState &&
            touchState.mode === "pending" &&
            touchState.target.value !== touchState.startValue
          ) {
            touchState.target.value = touchState.startValue;
          }
        }, 0);
      }
    }, { capture: true, passive: true });

    scrollEl.addEventListener("touchmove", (ev) => {
      if (!activeTouch) return;
      if (ev.touches.length > 1) {
        activeTouch.moved = true;
        if (activeTouch.isRange) {
          activeTouch.mode = "scroll";
          activeTouch.target.value = activeTouch.startValue;
        }
        return;
      }
      let t = null;
      for (let i = 0; i < ev.touches.length; i++) {
        if (ev.touches[i].identifier === activeTouch.id) {
          t = ev.touches[i];
          break;
        }
      }
      if (!t) return;

      const dx = t.clientX - activeTouch.startX;
      const dy = t.clientY - activeTouch.startY;
      const dist = Math.hypot(dx, dy);
      const dScroll =
        Math.abs(scrollEl.scrollTop - activeTouch.startScrollTop) +
        Math.abs(scrollEl.scrollLeft - activeTouch.startScrollLeft);

      if (dScroll >= 2) {
        activeTouch.scrolled = true;
        activeTouch.moved = true;
      }
      if (dist >= 8) {
        activeTouch.moved = true;
      }

      if (activeTouch.isRange) {
        if (activeTouch.mode === "pending") {
          if (
            activeTouch.wasMomentum ||
            activeTouch.scrolled ||
            (Math.abs(dy) >= 6 && Math.abs(dy) >= Math.abs(dx) * 0.9)
          ) {
            activeTouch.mode = "scroll";
            activeTouch.target.value = activeTouch.startValue;
          } else if (Math.abs(dx) >= 8 && Math.abs(dx) > Math.abs(dy) * 1.25) {
            activeTouch.mode = "scrub";
            if (ev.cancelable) ev.preventDefault();
            emitRangeValue(
              activeTouch.target,
              computeRangeValueFromClientX(activeTouch.target, t.clientX),
              "input"
            );
          }
        } else if (activeTouch.mode === "scrub") {
          if (ev.cancelable) ev.preventDefault();
          emitRangeValue(
            activeTouch.target,
            computeRangeValueFromClientX(activeTouch.target, t.clientX),
            "input"
          );
        } else {
          if (activeTouch.target.value !== activeTouch.startValue) {
            activeTouch.target.value = activeTouch.startValue;
          }
        }
      }
    }, { capture: true, passive: false });

    function onTouchEndOrCancel(ev) {
      if (!activeTouch) return;
      let t = null;
      if (ev.changedTouches) {
        for (let i = 0; i < ev.changedTouches.length; i++) {
          if (ev.changedTouches[i].identifier === activeTouch.id) {
            t = ev.changedTouches[i];
            break;
          }
        }
      }
      if (!t && ev.type !== "touchcancel") return;

      const touch = activeTouch;
      const clientX = t ? t.clientX : touch.startX;
      const clientY = t ? t.clientY : touch.startY;
      const dx = clientX - touch.startX;
      const dy = clientY - touch.startY;
      const dist = Math.hypot(dx, dy);
      const dScroll =
        Math.abs(scrollEl.scrollTop - touch.startScrollTop) +
        Math.abs(scrollEl.scrollLeft - touch.startScrollLeft);
      const now = performance.now();

      lastTouchEndTs = now;
      activeTouch = null;

      if (touch.isRange) {
        if (
          ev.type === "touchcancel" ||
          touch.mode === "scroll" ||
          touch.wasMomentum ||
          touch.scrolled ||
          dScroll >= 2 ||
          (touch.mode === "pending" && dist >= 8)
        ) {
          touch.target.value = touch.startValue;
          postRangeGuard = {
            el: touch.target,
            lockedValue: touch.startValue,
            until: now + 450
          };
          suppressClickUntil = now + 450;
        } else if (touch.mode === "scrub") {
          emitRangeValue(touch.target, touch.target.value, "change");
          postRangeGuard = {
            el: touch.target,
            lockedValue: touch.target.value,
            until: now + 450
          };
          if (ev.cancelable) ev.preventDefault();
        } else {
          const tappedVal = computeRangeValueFromClientX(touch.target, clientX);
          emitRangeValue(touch.target, tappedVal, "input");
          emitRangeValue(touch.target, tappedVal, "change");
          postRangeGuard = {
            el: touch.target,
            lockedValue: tappedVal,
            until: now + 450
          };
          if (ev.cancelable) ev.preventDefault();
        }
      } else {
        if (
          ev.type === "touchcancel" ||
          touch.wasMomentum ||
          touch.moved ||
          touch.scrolled ||
          dScroll >= 2 ||
          dist >= 8
        ) {
          suppressClickUntil = now + 450;
          if (ev.cancelable) ev.preventDefault();
        }
      }
    }

    scrollEl.addEventListener("touchend", onTouchEndOrCancel, { capture: true, passive: false });
    scrollEl.addEventListener("touchcancel", onTouchEndOrCancel, { capture: true, passive: false });

    function guardRangeEvent(ev) {
      if (ev.target === allowSyntheticForEl) return;
      if (activeTouch && activeTouch.isRange && ev.target === activeTouch.target) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        if (activeTouch.mode !== "scrub") {
          activeTouch.target.value = activeTouch.startValue;
        }
        return;
      }
      if (postRangeGuard && performance.now() < postRangeGuard.until && ev.target === postRangeGuard.el) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
        ev.target.value = postRangeGuard.lockedValue;
        return;
      }
      if (ev.type === "change" && performance.now() < suppressClickUntil) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
      }
    }

    scrollEl.addEventListener("input", guardRangeEvent, true);
    scrollEl.addEventListener("change", guardRangeEvent, true);

    scrollEl.addEventListener("click", (ev) => {
      if (performance.now() < suppressClickUntil) {
        ev.stopImmediatePropagation();
        ev.preventDefault();
      }
    }, true);
  }

  window.initH2TouchMenuGuard = function initH2TouchMenuGuard(containers) {
    if (!Array.isArray(containers)) return;
    for (let i = 0; i < containers.length; i++) {
      installTouchMenuGuardOnContainer(containers[i]);
    }
  };
})();
