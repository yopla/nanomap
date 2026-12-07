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

  window.initH2Settings = function initH2Settings(camera, renderer, fpsApi, showToast, fullscreenApi) {
    const btnOpen = document.getElementById("settings-btn");
    const overlay = document.getElementById("settings-overlay");
    const btnClose = document.getElementById("settings-close-btn");
    const sensSlider = document.getElementById("setting-sensitivity");
    const sensVal = document.getElementById("setting-sensitivity-val");
    const fovSlider = document.getElementById("setting-fov");
    const fovVal = document.getElementById("setting-fov-val");
    const invertToggle = document.getElementById("setting-invert-drag");
    const roofToggle = document.getElementById("setting-show-roof");
    const skyToggle = document.getElementById("setting-show-sky");
    const wallAlphaSlider = document.getElementById("setting-wall-alpha");
    const wallAlphaVal = document.getElementById("setting-wall-alpha-val");
    const fpsToggle = document.getElementById("setting-show-fps");
    const keepAwakeToggle = document.getElementById("setting-keep-awake");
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

    const prefs = loadPrefs();
    if (typeof prefs.sensitivity === "number") camera.sensitivity = prefs.sensitivity;
    if (typeof prefs.invertDrag === "boolean") camera.invertDrag = prefs.invertDrag;
    if (typeof prefs.showRoof === "boolean") renderer.state.showRoof = prefs.showRoof;
    if (typeof prefs.showSkySphere === "boolean") renderer.state.showSkySphere = prefs.showSkySphere;
    if (typeof prefs.skyAlpha === "number") renderer.state.skyAlpha = Math.max(0, Math.min(1, prefs.skyAlpha));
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
    if (typeof prefs.keepAwake === "boolean" && fullscreenApi && typeof fullscreenApi.setKeepAwakeEnabled === "function") {
      fullscreenApi.setKeepAwakeEnabled(prefs.keepAwake);
    }

    function currentPrefs() {
      return {
        sensitivity: camera.sensitivity,
        invertDrag: camera.invertDrag,
        showRoof: renderer.state.showRoof,
        showSkySphere: Boolean(renderer.state.showSkySphere),
        skyAlpha: typeof renderer.state.skyAlpha === "number" ? renderer.state.skyAlpha : 1.0,
        skySeamJarBack: Boolean(renderer.state.skySeamJarBack),
        wallAlpha: typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.15,
        overlayAlpha: typeof renderer.state.overlayAlpha === "number" ? renderer.state.overlayAlpha : 0.33,
        showFps: fpsApi ? fpsApi.isVisible() : false,
        keepAwake: fullscreenApi && typeof fullscreenApi.isKeepAwakeEnabled === "function" ? fullscreenApi.isKeepAwakeEnabled() : true,
        longPressMs: actionApiRef ? actionApiRef.getLongPressMs() : (typeof prefs.longPressMs === "number" ? prefs.longPressMs : 450),
        longPressCancelPx: actionApiRef ? actionApiRef.getLongPressCancelPx() : (typeof prefs.longPressCancelPx === "number" ? prefs.longPressCancelPx : 12)
      };
    }

    function savePrefsNow() {
      savePrefs(currentPrefs());
    }

    function syncUi() {
      if (sensSlider) sensSlider.value = String(camera.sensitivity.toFixed(2));
      if (sensVal) sensVal.textContent = camera.sensitivity.toFixed(2) + "x";
      if (fovSlider) {
        fovSlider.min = String(camera.fovMin);
        fovSlider.max = String(camera.fovMax);
        fovSlider.value = String(Math.round(camera.targetFov));
      }
      if (fovVal) fovVal.textContent = Math.round(camera.targetFov) + "°";
      if (invertToggle) invertToggle.checked = Boolean(camera.invertDrag);
      if (roofToggle) roofToggle.checked = Boolean(renderer.state.showRoof);
      if (skyToggle) skyToggle.checked = Boolean(renderer.state.showSkySphere);
      if (wallAlphaSlider) {
        const wa = typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.15;
        wallAlphaSlider.value = String(wa.toFixed(2));
        if (wallAlphaVal) wallAlphaVal.textContent = Math.round(wa * 100) + "%";
      }
      if (fpsToggle && fpsApi) fpsToggle.checked = Boolean(fpsApi.isVisible());
      if (keepAwakeToggle && fullscreenApi && typeof fullscreenApi.isKeepAwakeEnabled === "function") {
        keepAwakeToggle.checked = Boolean(fullscreenApi.isKeepAwakeEnabled());
      }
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

    if (fovSlider) {
      fovSlider.addEventListener("input", () => {
        const val = Number(fovSlider.value) || 75.0;
        camera.setTargetFov(val);
        if (fovVal) fovVal.textContent = Math.round(camera.targetFov) + "°";
      });
    }

    if (invertToggle) {
      invertToggle.addEventListener("change", () => {
        camera.invertDrag = Boolean(invertToggle.checked);
        savePrefs(currentPrefs());
      });
    }

    if (roofToggle) {
      roofToggle.addEventListener("change", () => {
        renderer.state.showRoof = Boolean(roofToggle.checked);
        savePrefs(currentPrefs());
      });
    }

    if (skyToggle) {
      skyToggle.addEventListener("change", () => {
        renderer.state.showSkySphere = Boolean(skyToggle.checked);
        savePrefs(currentPrefs());
      });
    }

    if (wallAlphaSlider) {
      wallAlphaSlider.addEventListener("input", () => {
        const val = Math.max(0, Math.min(1, Number(wallAlphaSlider.value)));
        renderer.state.wallAlpha = Number.isFinite(val) ? val : 0.15;
        if (wallAlphaVal) wallAlphaVal.textContent = Math.round(renderer.state.wallAlpha * 100) + "%";
        savePrefs(currentPrefs());
        if (window.H2Studio && window.H2Studio.library && typeof window.H2Studio.library.syncOpacityUi === "function") {
          window.H2Studio.library.syncOpacityUi();
        }
      });
    }

    if (fpsToggle && fpsApi) {
      fpsToggle.addEventListener("change", () => {
        fpsApi.setVisible(Boolean(fpsToggle.checked));
        savePrefs(currentPrefs());
      });
    }

    if (keepAwakeToggle && fullscreenApi && typeof fullscreenApi.setKeepAwakeEnabled === "function") {
      keepAwakeToggle.addEventListener("change", () => {
        const on = Boolean(keepAwakeToggle.checked);
        fullscreenApi.setKeepAwakeEnabled(on);
        savePrefs(currentPrefs());
        if (typeof showToast === "function") {
          showToast(on ? "Mise en veille désactivée (écran maintenu allumé)." : "Mise en veille autorisée.");
        }
      });
    }

    function bindAction(api) {
      actionApiRef = api || null;
      if (!actionApiRef) return;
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
        syncUi();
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
        if (typeof showToast === "function") showToast("Caméra recentrée à l'intérieur.");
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
        let cleared = false;
        try {
          if (typeof localStorage !== "undefined") {
            localStorage.clear();
            cleared = true;
          }
        } catch (_) {}
        if (typeof showToast === "function") {
          showToast(
            cleared
              ? "Cache effacé (localStorage). Rechargement…"
              : "Impossible d'effacer le cache local."
          );
        }
        if (cleared) {
          setTimeout(() => {
            try {
              if (typeof localStorage !== "undefined") localStorage.clear();
            } catch (_) {}
            try {
              if (window.H2Studio && window.H2Studio.backNavigation) {
                window.H2Studio.backNavigation.disableBackGuardForNavigation();
              }
              window.location.reload();
            } catch (_) {}
          }, 450);
        }
      });
    }

    syncUi();
    return { open, close, isOpen, syncUi, savePrefsNow, bindAction };
  };
})();
