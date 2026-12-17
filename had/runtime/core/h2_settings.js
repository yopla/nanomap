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

  window.initH2Settings = function initH2Settings(camera, renderer, fpsApi, showToast, fullscreenApi, skyCoordsApi) {
    const btnOpen = document.getElementById("settings-btn");
    const overlay = document.getElementById("settings-overlay");
    const btnClose = document.getElementById("settings-close-btn");
    const sensSlider = document.getElementById("setting-sensitivity");
    const sensVal = document.getElementById("setting-sensitivity-val");
    const invertSelect = document.getElementById("setting-invert-drag");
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
    const savedInvertMode = typeof prefs.invertDragMode === "string"
      ? normalizeInvertDragMode(prefs.invertDragMode, false)
      : (typeof prefs.invertDrag === "boolean" ? (prefs.invertDrag ? "both" : "none") : null);
    if (savedInvertMode !== null) {
      setCameraInvertMode(savedInvertMode);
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
        sensitivity: camera.sensitivity,
        invertDrag: curInvertMode === "both",
        invertDragMode: curInvertMode,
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
        useGdriveProxy: Boolean(useGdriveProxy),
        actionMode: actionApiRef && typeof actionApiRef.isToggleActive === "function"
          ? actionApiRef.isToggleActive()
          : (typeof prefs.actionMode === "boolean" ? prefs.actionMode : false),
        longPressMs: actionApiRef ? actionApiRef.getLongPressMs() : (typeof prefs.longPressMs === "number" ? prefs.longPressMs : 450),
        longPressCancelPx: actionApiRef ? actionApiRef.getLongPressCancelPx() : (typeof prefs.longPressCancelPx === "number" ? prefs.longPressCancelPx : 12)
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
      if (invertSelect) {
        const curInvertMode = getCameraInvertMode();
        if (invertSelect.tagName === "SELECT" || typeof invertSelect.checked !== "boolean") {
          invertSelect.value = curInvertMode;
        } else {
          invertSelect.checked = curInvertMode === "both";
        }
      }
      if (roofToggle) roofToggle.checked = Boolean(renderer.state.showRoof);
      if (ridgeModeSelect) {
        ridgeModeSelect.value = typeof renderer.state.ridgeMode === "string" ? renderer.state.ridgeMode : "front";
      }
      if (fpsToggle && fpsApi) fpsToggle.checked = Boolean(fpsApi.isVisible());
      if (skyCoordsToggle && skyCoordsApi) skyCoordsToggle.checked = Boolean(skyCoordsApi.isVisible());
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

    if (invertSelect) {
      invertSelect.addEventListener("change", () => {
        const nextMode = (invertSelect.tagName === "SELECT" || typeof invertSelect.checked !== "boolean")
          ? normalizeInvertDragMode(invertSelect.value, false)
          : (invertSelect.checked ? "both" : "none");
        setCameraInvertMode(nextMode);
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
        let preset = null;
        if (typeof renderer.setRidgeMode === "function") {
          preset = renderer.setRidgeMode(mode);
        } else {
          renderer.state.ridgeMode = mode;
          renderer.state.ridgeAverage = mode === "average";
        }
        savePrefs(currentPrefs());
        if (typeof showToast === "function") {
          const lbl = preset && preset.label
            ? preset.label
            : (window.H2Room && typeof window.H2Room.getRidgePreset === "function"
              ? window.H2Room.getRidgePreset(mode).label
              : mode);
          showToast("Faîtage : " + lbl);
        }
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
        if (typeof showToast === "function") {
          showToast(
            useGdriveProxy
              ? "Proxy Cloudflare Drive activé."
              : "Proxy Cloudflare Drive désactivé (accès direct Google Drive)."
          );
        }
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
