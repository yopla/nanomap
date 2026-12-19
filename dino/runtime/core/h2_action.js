// Contrôleur Bouton Alien déplaçable (toujours appelé « bouton alien », même quand son icône affiche une tête de dino via h2_dino_identity.js) + Bulle « salut ! » + Mode Action (Paramètres / maintien Espace) + Appui long (Navigation) / Clic droit.
(function () {
  const POS_STORAGE_KEY = "h2_alien_btn_pos_v1";
  const DRAG_THRESHOLD_PX = 7;
  const LP_RING_CIRCUMFERENCE = 2 * Math.PI * 26;
  const SHORT_TAP_MAX_MS = 220;
  const TWO_FINGER_GRACE_MS = 90;

  function clampNum(v, lo, hi, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(lo, Math.min(hi, n));
  }

  window.initH2Action = function initH2Action(deps) {
    const canvas = deps && deps.canvas;
    const camera = deps && deps.camera;
    const ripple = deps && deps.ripple;
    const typo = deps && deps.typo;
    const bebete = deps && deps.bebete;
    const config = deps && deps.config;
    const renderer = deps && deps.renderer;
    const videoPlayer = deps && deps.videoPlayer;
    const fpsApi = deps && deps.fps;
    const applyDefaultTextures = deps && deps.applyDefaultTextures;
    const showToast = deps && deps.showToast;
    const interCfg = (deps && deps.interactionCfg) || {};
    const isForcedAction = deps && typeof deps.isForcedAction === "function" ? deps.isForcedAction : null;
    const isShiftManipActive = deps && typeof deps.isShiftManipActive === "function" ? deps.isShiftManipActive : null;
    const isOverlayBlocked = deps && typeof deps.isOverlayBlocked === "function" ? deps.isOverlayBlocked : null;
    const isLongPressTarget = deps && typeof deps.isLongPressTarget === "function" ? deps.isLongPressTarget : null;
    const onLongPress = deps && typeof deps.onLongPress === "function" ? deps.onLongPress : null;
    const onShortTap = deps && typeof deps.onShortTap === "function" ? deps.onShortTap : null;
    const onActionChange = deps && deps.onActionChange;
    const onDragStart = deps && deps.onDragStart;
    const onDragMove = deps && deps.onDragMove;
    const onDragEnd = deps && deps.onDragEnd;

    const btnEl = document.getElementById("alien-action-btn");
    const bubbleEl = document.getElementById("alien-action-bubble");
    const rippleToggleEl = document.getElementById("alien-ripple-toggle");
    const upackVideoToggleEl = document.getElementById("alien-upack-video-toggle");
    const gab7mursToggleEl = document.getElementById("alien-gab7murs-toggle");
    const gdriveToggleBtn = document.getElementById("alien-gdrive-toggle-btn");
    const gdriveBarEl = document.getElementById("alien-gdrive-bar");
    const gdriveInputEl = document.getElementById("alien-gdrive-url-input");
    const gdrivePasteBtn = document.getElementById("alien-gdrive-paste-btn");
    const gdriveInitBtn = document.getElementById("alien-gdrive-init-btn");
    const gdriveOkBtn = document.getElementById("alien-gdrive-ok-btn");
    const gdriveDropzoneEl = document.getElementById("alien-gdrive-dropzone");
    const gdriveBrowseBtn = document.getElementById("alien-gdrive-browse-btn");
    const gdriveReinitPapierBtn = document.getElementById("alien-gdrive-reinit-papier-btn");
    const gdriveForceHdBtn = document.getElementById("alien-gdrive-force-hd-btn");
    const gdriveFallbackBoxEl = document.getElementById("alien-gdrive-fallback-box");
    const gdriveFallbackInputEl = document.getElementById("alien-gdrive-fallback-url");
    const gdriveFallbackTestBtn = document.getElementById("alien-gdrive-fallback-test-btn");
    const gdriveFallback2BoxEl = document.getElementById("alien-gdrive-fallback2-box");
    const gdriveFallback2InputEl = document.getElementById("alien-gdrive-fallback2-url");
    const gdriveFallback2TestBtn = document.getElementById("alien-gdrive-fallback2-test-btn");
    const gdriveFileInput = document.getElementById("alien-gdrive-file-input");
    const gdriveStatusEl = document.getElementById("alien-gdrive-status");
    const GDRIVE_PROXY_KEY = "h2_gdrive_proxy_url_v1";
    const gdriveDefaultUrl = gdriveInputEl
      ? (gdriveInputEl.getAttribute("data-default-url") || gdriveInputEl.value || "").trim()
      : "";
    const papierVideoUrl = (
      (gdriveReinitPapierBtn && gdriveReinitPapierBtn.getAttribute("data-papier-url")) ||
      (upackVideoToggleEl && upackVideoToggleEl.getAttribute("data-video-url")) ||
      "https://drive.google.com/file/d/14gsaO17nxzsv4gizzYUI_dMiDHE8OuVJ/view?usp=drive_link"
    ).trim();
    const defaultPapierVideoLowUrl = (
      (gdriveFallbackInputEl && (gdriveFallbackInputEl.getAttribute("data-default-url") || gdriveFallbackInputEl.value)) ||
      (gdriveReinitPapierBtn && gdriveReinitPapierBtn.getAttribute("data-papier-url-low")) ||
      (upackVideoToggleEl && upackVideoToggleEl.getAttribute("data-video-url-low")) ||
      ""
    ).trim();
    const defaultPapierVideoUltraLowUrl = (
      (gdriveFallback2InputEl && (gdriveFallback2InputEl.getAttribute("data-default-url") || gdriveFallback2InputEl.value)) ||
      (gdriveReinitPapierBtn && gdriveReinitPapierBtn.getAttribute("data-papier-url-ultra-low")) ||
      (upackVideoToggleEl && upackVideoToggleEl.getAttribute("data-video-url-ultra-low")) ||
      ""
    ).trim();
    const userShell = (config && config.userShell && typeof config.userShell === "object")
      ? config.userShell
      : {};
    let gdriveBarOpen = false;
    let gdriveAdvancedOpen = false;
    let alienMultiClickTimes = [];
    const rawMultiClicks = Number(userShell.secretFpsMenuClicks);
    const ALIEN_MULTI_CLICK_COUNT = Number.isFinite(rawMultiClicks)
      ? Math.max(0, Math.round(rawMultiClicks))
      : 5;
    const ALIEN_MULTI_CLICK_WINDOW_MS = 2000;

    const VIDEO_FPS_WARMUP_MS = 2800;
    const rawFpsThreshold = Number(userShell.autoFpsThreshold);
    const VIDEO_FPS_LOW_THRESHOLD = Number.isFinite(rawFpsThreshold)
      ? clampNum(rawFpsThreshold, 10, 60, 22)
      : 22;
    const VIDEO_FPS_LOW_SUSTAIN_MS = 2500;
    const VIDEO_FPS_SAMPLE_INTERVAL_MS = 500;
    const isMobileOrLowPower = Boolean(
      window.H2VideoPlayer &&
      typeof window.H2VideoPlayer.isMobileOrLowPower === "function" &&
      window.H2VideoPlayer.isMobileOrLowPower()
    );
    let preferredPapierTier = isMobileOrLowPower ? 1 : 0;
    let forceNoFallback = false;
    let manualFallbackTestTier = 0;
    let autoFallbackActive = false;
    let upackVideoFallbackInFlight = false;
    let upackVideoActiveSince = 0;
    let upackVideoLowFpsSince = 0;
    let upackVideoLastFpsCheck = 0;

    const defaultWallAlpha = (config && config.room && typeof config.room.wallAlpha === "number")
      ? config.room.wallAlpha
      : 0.15;
    const defaultOverlayAlpha = (config && config.room && typeof config.room.overlayAlpha === "number")
      ? config.room.overlayAlpha
      : 0.33;

    let upackVideoEntry = null;
    let upackVideoActive = false;
    let upackVideoLoading = false;
    let upackVideoLoadSeq = 0;
    let goModeActive = Boolean(ripple && ripple.params && ripple.params.enabled);
    let savedWallAlpha = null;
    let gab7mursVisible = true;
    let savedOverlayAlpha = null;

    function getGdriveProxyUrl() {
      const expCfg = config && config.export ? config.export : null;
      const fromConfig = expCfg && typeof expCfg.gdriveProxyUrl === "string"
        ? expCfg.gdriveProxyUrl.trim()
        : "";
      if (fromConfig) return fromConfig;
      try {
        return (localStorage.getItem(GDRIVE_PROXY_KEY) || "").trim();
      } catch (_) {
        return "";
      }
    }

    const defaultActionMode = Boolean(interCfg.actionModeDefault);
    const defaultLongPressMs = Math.round(clampNum(interCfg.longPressMs, 150, 2000, 450));
    const defaultCancelPx = clampNum(interCfg.longPressCancelPx, 2, 60, 12);

    let toggleActive = defaultActionMode;
    let longPressMs = defaultLongPressMs;
    let longPressCancelPx = defaultCancelPx;
    let spaceHeld = false;
    let bubbleOpen = false;

    let btnPos = null;
    let btnDrag = null;
    let suppressClick = false;
    let suppressClickTimer = null;

    let actionMouseDragging = false;
    let actionTouchDragging = false;
    let longPressDragging = false;
    let activeMouseButton = -1;
    let multiTouchLock = false;
    let pendingActionTouch = null;

    let lpRingEl = document.getElementById("h2-long-press-ring");
    if (!lpRingEl && document.body) {
      lpRingEl = document.createElement("div");
      lpRingEl.id = "h2-long-press-ring";
      lpRingEl.setAttribute("aria-hidden", "true");
      lpRingEl.innerHTML = '<svg viewBox="0 0 68 68" width="68" height="68"><circle class="lp-track" cx="34" cy="34" r="26"></circle><circle class="lp-progress" cx="34" cy="34" r="26"></circle></svg>';
      document.body.appendChild(lpRingEl);
    }
    const lpProgressCircle = lpRingEl ? lpRingEl.querySelector(".lp-progress") : null;
    if (lpProgressCircle) {
      lpProgressCircle.style.strokeDasharray = String(LP_RING_CIRCUMFERENCE);
      lpProgressCircle.style.strokeDashoffset = String(LP_RING_CIRCUMFERENCE);
    }

    const lpState = {
      active: false,
      source: "",
      forceLongPress: false,
      startX: 0,
      startY: 0,
      currX: 0,
      currY: 0,
      startTime: 0,
      movedBeyond: false,
      triggered: false
    };
    let lpCompleteFadeUntil = 0;

    function isActionActive() {
      return toggleActive || spaceHeld || Boolean(isForcedAction && isForcedAction());
    }

    function cancelLongPress(keepCompleteFade) {
      lpState.active = false;
      lpState.source = "";
      lpState.forceLongPress = false;
      lpState.movedBeyond = false;
      lpState.triggered = false;
      if (!keepCompleteFade || performance.now() >= lpCompleteFadeUntil) {
        lpCompleteFadeUntil = 0;
        if (lpRingEl) {
          lpRingEl.classList.remove("lp-complete");
          lpRingEl.style.display = "none";
          lpRingEl.style.opacity = "1";
        }
        if (lpProgressCircle) {
          lpProgressCircle.style.strokeDashoffset = String(LP_RING_CIRCUMFERENCE);
        }
      }
    }

    function clearPendingActionTouch() {
      pendingActionTouch = null;
    }

    function promotePendingActionTouch() {
      if (!pendingActionTouch) return;
      const pending = pendingActionTouch;
      pendingActionTouch = null;
      if (multiTouchLock || !isActionActive()) return;
      actionTouchDragging = true;
      if (typeof onDragStart === "function") {
        onDragStart(pending.startX, pending.startY);
      }
      if (Math.hypot(pending.currX - pending.startX, pending.currY - pending.startY) > 2 && typeof onDragMove === "function") {
        onDragMove(pending.currX, pending.currY);
      }
    }

    function syncActionUi() {
      const active = isActionActive();
      multiTouchLock = false;
      clearPendingActionTouch();
      cancelLongPress(false);
      if (camera && typeof camera.cancelDrag === "function") {
        camera.cancelDrag();
      }
      if (canvas) {
        canvas.classList.toggle("is-action-mode", active);
      }
      if (typeof onActionChange === "function") {
        onActionChange(active);
      }
    }

    let safeAreaProbeEl = null;

    function isAppFullscreen() {
      if (typeof document !== "undefined" && (document.fullscreenElement || document.webkitFullscreenElement)) {
        return true;
      }
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        try {
          if (window.matchMedia("(display-mode: fullscreen)").matches) return true;
        } catch (_) {}
      }
      return false;
    }

    function syncFullscreenClass() {
      if (typeof document !== "undefined" && document.body && document.body.classList && typeof document.body.classList.toggle === "function") {
        document.body.classList.toggle("h2-is-fullscreen", isAppFullscreen());
      }
    }

    function getSafeAreaInsets() {
      let sat = 0;
      let sar = 0;
      let sab = 0;
      let sal = 0;
      try {
        if (typeof document !== "undefined" && document.body && typeof window !== "undefined" && typeof window.getComputedStyle === "function") {
          if (!safeAreaProbeEl && typeof document.createElement === "function") {
            safeAreaProbeEl = document.createElement("div");
            safeAreaProbeEl.setAttribute("aria-hidden", "true");
            safeAreaProbeEl.style.cssText =
              "position:fixed;top:0;left:0;width:0;height:0;visibility:hidden;pointer-events:none;" +
              "padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);";
            document.body.appendChild(safeAreaProbeEl);
          }
          if (safeAreaProbeEl) {
            const cs = window.getComputedStyle(safeAreaProbeEl);
            if (cs) {
              sat = parseFloat(cs.paddingTop) || 0;
              sar = parseFloat(cs.paddingRight) || 0;
              sab = parseFloat(cs.paddingBottom) || 0;
              sal = parseFloat(cs.paddingLeft) || 0;
            }
          }
        }
      } catch (_) {}

      const fs = isAppFullscreen();
      if (fs) {
        const vw = (typeof window !== "undefined" && window.innerWidth) || (typeof document !== "undefined" && document.documentElement && document.documentElement.clientWidth) || 360;
        const vh = (typeof window !== "undefined" && window.innerHeight) || (typeof document !== "undefined" && document.documentElement && document.documentElement.clientHeight) || 640;
        let isCoarse = false;
        try {
          isCoarse = Boolean(
            (typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) ||
            (typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(pointer: coarse)").matches)
          );
        } catch (_) {}
        if (isCoarse && vw > vh) {
          sat = Math.max(sat, 22);
          sal = Math.max(sal, 42);
          sar = Math.max(sar, 42);
        } else {
          sat = Math.max(sat, isCoarse ? 46 : 38);
        }
      }

      return { top: sat, right: sar, bottom: sab, left: sal };
    }

    function clampBtnPos(x, y) {
      if (!btnEl) return { x: 14, y: 56 };
      const rect = btnEl.getBoundingClientRect();
      const w = rect && rect.width > 0 ? rect.width : 44;
      const h = rect && rect.height > 0 ? rect.height : 44;
      const safe = getSafeAreaInsets();
      const margin = 8;
      const minX = safe.left + margin;
      const minY = safe.top + margin;
      const maxX = Math.max(minX, window.innerWidth - w - safe.right - margin);
      const maxY = Math.max(minY, window.innerHeight - h - safe.bottom - margin);
      return {
        x: Math.round(Math.max(minX, Math.min(maxX, x))),
        y: Math.round(Math.max(minY, Math.min(maxY, y)))
      };
    }

    function applyBtnPos(x, y) {
      if (!btnEl) return null;
      const clamped = clampBtnPos(x, y);
      btnEl.style.left = clamped.x + "px";
      btnEl.style.top = clamped.y + "px";
      btnEl.style.right = "auto";
      btnEl.style.bottom = "auto";
      return clamped;
    }

    function positionBubble() {
      if (!bubbleEl || !btnEl) return;
      const btnRect = btnEl.getBoundingClientRect();
      const vw = window.innerWidth || document.documentElement.clientWidth || 360;
      const vh = window.innerHeight || document.documentElement.clientHeight || 640;
      const safe = getSafeAreaInsets();
      const bw = bubbleEl.offsetWidth || 96;
      const bh = bubbleEl.offsetHeight || 46;
      const gap = 12;
      const margin = 8;
      const minLeft = safe.left + margin;
      const maxLeft = Math.max(minLeft, vw - bw - safe.right - margin);
      const minTop = safe.top + margin;
      const maxTop = Math.max(minTop, vh - bh - safe.bottom - margin);
      const maxH = Math.max(140, Math.round(vh - minTop - safe.bottom - margin));
      bubbleEl.style.maxHeight = maxH + "px";
      const btnCx = btnRect.left + btnRect.width * 0.5;
      const btnCy = btnRect.top + btnRect.height * 0.5;

      bubbleEl.classList.remove("tail-left", "tail-right", "tail-top", "tail-bottom");
      bubbleEl.style.removeProperty("--tail-x");
      bubbleEl.style.removeProperty("--tail-y");

      let left = 0;
      let top = 0;
      const computeSideTop = () => {
        if (safe.top > 0 && btnRect.top < minTop + 48) {
          return Math.max(minTop, Math.min(maxTop, Math.round(btnRect.top)));
        }
        return Math.max(minTop, Math.min(maxTop, Math.round(btnCy - bh * 0.5)));
      };
      if (btnRect.right + gap + bw <= vw - safe.right - margin) {
        left = Math.max(minLeft, btnRect.right + gap);
        top = computeSideTop();
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        bubbleEl.classList.add("tail-left");
        bubbleEl.style.setProperty("--tail-y", tailY + "px");
      } else if (btnRect.left - gap - bw >= minLeft) {
        left = Math.min(maxLeft, btnRect.left - gap - bw);
        top = computeSideTop();
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        bubbleEl.classList.add("tail-right");
        bubbleEl.style.setProperty("--tail-y", tailY + "px");
      } else if (btnRect.bottom + gap + bh <= vh - safe.bottom - margin) {
        top = Math.max(minTop, Math.min(maxTop, btnRect.bottom + gap));
        left = Math.max(minLeft, Math.min(maxLeft, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        bubbleEl.classList.add("tail-top");
        bubbleEl.style.setProperty("--tail-x", tailX + "px");
      } else {
        top = Math.max(minTop, Math.min(maxTop, btnRect.top - gap - bh));
        left = Math.max(minLeft, Math.min(maxLeft, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        bubbleEl.classList.add("tail-bottom");
        bubbleEl.style.setProperty("--tail-x", tailX + "px");
      }

      bubbleEl.style.left = Math.round(left) + "px";
      bubbleEl.style.top = Math.round(top) + "px";
    }

    function syncRippleToggleUi() {
      const enabled = Boolean(goModeActive);
      if (rippleToggleEl) {
        rippleToggleEl.checked = enabled;
      }
      if (btnEl && rippleToggleEl) {
        btnEl.classList.toggle("ripple-active", enabled);
      }
    }

    function applyRippleForGoAndVideo(pulseIfOn) {
      if (!ripple || typeof ripple.setParam !== "function") return;
      const rippleTargetsUpack = Boolean(
        ripple && ripple.params && (ripple.params.target === "upack" || ripple.params.target === "both")
      );
      const shouldRunRipple = Boolean(goModeActive && (!upackVideoActive || rippleTargetsUpack));
      ripple.setParam("enabled", shouldRunRipple);
      if (shouldRunRipple && pulseIfOn && typeof ripple.pulse === "function") {
        ripple.pulse();
      }
    }

    function getPapierVideoLowUrl() {
      if (gdriveFallbackInputEl) {
        return gdriveFallbackInputEl.value.trim();
      }
      return defaultPapierVideoLowUrl;
    }

    function getPapierVideoUltraLowUrl() {
      if (gdriveFallback2InputEl) {
        return gdriveFallback2InputEl.value.trim();
      }
      return defaultPapierVideoUltraLowUrl;
    }

    function hasCustomFallbackUrl() {
      const custom1 = Boolean(gdriveFallbackInputEl && gdriveFallbackInputEl.value.trim() !== defaultPapierVideoLowUrl);
      const custom2 = Boolean(gdriveFallback2InputEl && gdriveFallback2InputEl.value.trim() !== defaultPapierVideoUltraLowUrl);
      return custom1 || custom2;
    }

    function syncGdriveAdvancedUi() {
      if (gdriveForceHdBtn) {
        gdriveForceHdBtn.hidden = !gdriveAdvancedOpen;
      }
      if (gdriveFallbackBoxEl) {
        gdriveFallbackBoxEl.hidden = !gdriveAdvancedOpen;
      }
      if (gdriveFallback2BoxEl) {
        gdriveFallback2BoxEl.hidden = !gdriveAdvancedOpen;
      }
      if (typeof document !== "undefined" && document.body) {
        document.body.classList.toggle("h2-user-secret-unlocked", Boolean(gdriveAdvancedOpen));
      }
      if (bubbleOpen) positionBubble();
    }

    function getPreferredPapierVideoUrl() {
      const lowUrl = getPapierVideoLowUrl();
      const ultraLowUrl = getPapierVideoUltraLowUrl();
      if (!forceNoFallback) {
        if (preferredPapierTier >= 2 && ultraLowUrl) return ultraLowUrl;
        if (preferredPapierTier >= 1 && lowUrl) return lowUrl;
      }
      return papierVideoUrl;
    }

    function hasCustomUpackVideo() {
      if (!upackVideoEntry) return false;
      const raw = upackVideoEntry.rawUrl;
      const lowUrl = getPapierVideoLowUrl();
      const ultraLowUrl = getPapierVideoUltraLowUrl();
      if (raw === papierVideoUrl) return false;
      if (lowUrl && raw === lowUrl) return false;
      if (defaultPapierVideoLowUrl && raw === defaultPapierVideoLowUrl) return false;
      if (ultraLowUrl && raw === ultraLowUrl) return false;
      if (defaultPapierVideoUltraLowUrl && raw === defaultPapierVideoUltraLowUrl) return false;
      return true;
    }

    function getNextFallbackTarget() {
      if (!upackVideoEntry) return null;
      const currentRaw = upackVideoEntry.rawUrl;
      const lowUrl = getPapierVideoLowUrl();
      const ultraLowUrl = getPapierVideoUltraLowUrl();
      if (currentRaw === papierVideoUrl) {
        if (lowUrl && lowUrl !== papierVideoUrl) {
          return { tier: 1, url: lowUrl };
        }
        if (ultraLowUrl && ultraLowUrl !== papierVideoUrl) {
          return { tier: 2, url: ultraLowUrl };
        }
        return null;
      }
      if (lowUrl && currentRaw === lowUrl) {
        if (ultraLowUrl && ultraLowUrl !== lowUrl && ultraLowUrl !== papierVideoUrl) {
          return { tier: 2, url: ultraLowUrl };
        }
        return null;
      }
      return null;
    }

    function resetVideoFpsMonitor(now) {
      upackVideoActiveSince = now || 0;
      upackVideoLowFpsSince = 0;
      upackVideoLastFpsCheck = 0;
    }

    function triggerLowDefVideoFallback() {
      if (forceNoFallback) return;
      const reducedCanvas = Boolean(
        videoPlayer &&
        typeof videoPlayer.setLowResMode === "function" &&
        videoPlayer.setLowResMode(true)
      );

      const nextTarget = getNextFallbackTarget();
      preferredPapierTier = Math.max(preferredPapierTier, nextTarget ? nextTarget.tier : 1);

      const canSwapToFallback = Boolean(
        upackVideoActive &&
        upackVideoEntry &&
        nextTarget &&
        nextTarget.url &&
        !upackVideoFallbackInFlight &&
        window.H2VideoPlayer &&
        typeof window.H2VideoPlayer.resolveVideoUrl === "function" &&
        videoPlayer &&
        typeof videoPlayer.loadVideoUrl === "function"
      );

      if (!canSwapToFallback) {
        if (reducedCanvas && typeof showToast === "function") {
          showToast("Résolution textures vidéo réduite (FPS faibles)");
        }
        return;
      }

      const resolved = window.H2VideoPlayer.resolveVideoUrl(nextTarget.url, getGdriveProxyUrl());
      if (resolved.error) {
        if (reducedCanvas && typeof showToast === "function") {
          showToast("Résolution textures vidéo réduite (FPS faibles)");
        }
        return;
      }

      const sourceEntry = upackVideoEntry;
      const seq = upackVideoLoadSeq;
      const isUltraLow = nextTarget.tier >= 2;
      const tierTag = isUltraLow ? "Mini" : "SD";
      const displayName = resolved.isDrive
        ? ("uPack Drive " + tierTag + " (" + resolved.driveId.slice(0, 8) + "…)")
        : ("uPack vidéo " + tierTag);

      upackVideoFallbackInFlight = true;
      videoPlayer.loadVideoUrl(
        resolved.url,
        displayName,
        (video) => {
          upackVideoFallbackInFlight = false;
          if (!upackVideoActive || seq !== upackVideoLoadSeq || upackVideoEntry !== sourceEntry) {
            if (video) {
              try { video.pause(); } catch (_) {}
              try {
                video.removeAttribute("src");
                video.load();
              } catch (_) {}
            }
            return;
          }

          const oldVideo = sourceEntry && sourceEntry.video;
          const wasPaused = Boolean(oldVideo && oldVideo.paused);
          if (oldVideo) {
            try {
              video.loop = Boolean(oldVideo.loop);
              video.muted = Boolean(oldVideo.muted);
              if (Number.isFinite(oldVideo.playbackRate) && oldVideo.playbackRate > 0) {
                video.playbackRate = oldVideo.playbackRate;
              }
              const oldTime = Number.isFinite(oldVideo.currentTime) ? oldVideo.currentTime : 0;
              if (oldTime > 0) {
                const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : oldTime;
                video.currentTime = Math.max(0, Math.min(oldTime, Math.max(0, dur - 0.05)));
              }
            } catch (_) {}
          }

          upackVideoEntry = {
            id: isUltraLow ? "alien_upack_video_ultra_low" : "alien_upack_video_low",
            name: displayName,
            isVideo: true,
            video,
            objectUrl: null,
            remoteUrl: resolved.url,
            rawUrl: nextTarget.url
          };
          manualFallbackTestTier = 0;
          autoFallbackActive = true;
          resetVideoFpsMonitor(performance.now());
          if (videoPlayer && typeof videoPlayer.setChannelVideo === "function") {
            videoPlayer.setChannelVideo("packed", upackVideoEntry, { autoPlay: !wasPaused });
          }
          if (sourceEntry && sourceEntry !== upackVideoEntry && videoPlayer && typeof videoPlayer.disposeVideoEntry === "function") {
            videoPlayer.disposeVideoEntry(sourceEntry);
          }
          syncUpackVideoToggleUi();
          if (typeof showToast === "function") {
            showToast(
              isUltraLow
                ? "Qualité vidéo ultra-légère activée (FPS faibles)"
                : "Qualité vidéo réduite automatiquement (FPS faibles)"
            );
          }
        },
        () => {
          upackVideoFallbackInFlight = false;
        }
      );
    }

    function monitorUpackVideoFps(now) {
      if (forceNoFallback) return;
      if (!upackVideoActive || upackVideoLoading || upackVideoFallbackInFlight) return;
      if (!upackVideoEntry || !upackVideoEntry.video) return;
      if (typeof document !== "undefined" && document.hidden) {
        upackVideoLowFpsSince = 0;
        return;
      }

      const canReduceCanvas = Boolean(
        videoPlayer &&
        typeof videoPlayer.isLowResMode === "function" &&
        !videoPlayer.isLowResMode()
      );
      const canSwapToFallback = Boolean(getNextFallbackTarget());
      if (!canReduceCanvas && !canSwapToFallback) return;

      const v = upackVideoEntry.video;
      if (v.paused || v.ended || v.readyState < 2) {
        upackVideoLowFpsSince = 0;
        return;
      }

      if (upackVideoActiveSince <= 0) {
        upackVideoActiveSince = now;
        return;
      }
      if (now - upackVideoActiveSince < VIDEO_FPS_WARMUP_MS) return;
      if (now - upackVideoLastFpsCheck < VIDEO_FPS_SAMPLE_INTERVAL_MS) return;
      upackVideoLastFpsCheck = now;

      const fpsSource = fpsApi || (window.H2Studio && window.H2Studio.fps);
      const currentFps = fpsSource && typeof fpsSource.getFps === "function" ? fpsSource.getFps() : 0;
      if (!currentFps || currentFps <= 0) return;

      if (currentFps < VIDEO_FPS_LOW_THRESHOLD) {
        if (upackVideoLowFpsSince <= 0) {
          upackVideoLowFpsSince = now;
        } else if (now - upackVideoLowFpsSince >= VIDEO_FPS_LOW_SUSTAIN_MS) {
          upackVideoLowFpsSince = 0;
          triggerLowDefVideoFallback();
        }
      } else if (currentFps >= VIDEO_FPS_LOW_THRESHOLD + 2) {
        upackVideoLowFpsSince = 0;
      }
    }

    function syncUpackVideoToggleUi() {
      if (upackVideoToggleEl) {
        upackVideoToggleEl.checked = upackVideoActive || upackVideoLoading;
        const labelEl = upackVideoToggleEl.closest(".alien-bubble-label");
        if (labelEl) {
          labelEl.classList.toggle("is-loading", upackVideoLoading);
        }
      }
      if (gdriveOkBtn) {
        gdriveOkBtn.disabled = upackVideoLoading;
      }
      if (gdriveBrowseBtn) {
        gdriveBrowseBtn.disabled = upackVideoLoading;
      }
      const lowUrl = getPapierVideoLowUrl();
      const ultraLowUrl = getPapierVideoUltraLowUrl();
      if (gdriveReinitPapierBtn) {
        gdriveReinitPapierBtn.disabled = upackVideoLoading || (
          !hasCustomUpackVideo() &&
          !forceNoFallback &&
          !manualFallbackTestTier &&
          !hasCustomFallbackUrl()
        );
      }
      if (gdriveForceHdBtn) {
        gdriveForceHdBtn.disabled = upackVideoLoading;
        gdriveForceHdBtn.classList.toggle("is-active", forceNoFallback);
        gdriveForceHdBtn.setAttribute("aria-pressed", forceNoFallback ? "true" : "false");
      }
      if (gdriveFallbackTestBtn) {
        gdriveFallbackTestBtn.disabled = upackVideoLoading || !lowUrl;
        gdriveFallbackTestBtn.classList.toggle("is-active", Boolean(manualFallbackTestTier === 1 && upackVideoActive));
      }
      if (gdriveFallback2TestBtn) {
        gdriveFallback2TestBtn.disabled = upackVideoLoading || !ultraLowUrl;
        gdriveFallback2TestBtn.classList.toggle("is-active", Boolean(manualFallbackTestTier === 2 && upackVideoActive));
      }
      if (gdriveFallbackBoxEl) {
        const showFallback1Orange = Boolean(
          autoFallbackActive &&
          !forceNoFallback &&
          upackVideoActive &&
          upackVideoEntry &&
          lowUrl &&
          upackVideoEntry.rawUrl === lowUrl
        );
        gdriveFallbackBoxEl.classList.toggle("is-fallback-active", showFallback1Orange);
      }
      if (gdriveFallback2BoxEl) {
        const showFallback2Orange = Boolean(
          autoFallbackActive &&
          !forceNoFallback &&
          upackVideoActive &&
          upackVideoEntry &&
          ultraLowUrl &&
          upackVideoEntry.rawUrl === ultraLowUrl
        );
        gdriveFallback2BoxEl.classList.toggle("is-fallback-active", showFallback2Orange);
      }
      if (btnEl && upackVideoToggleEl) {
        btnEl.classList.toggle("upack-video-active", upackVideoActive);
        btnEl.classList.toggle("upack-video-loading", upackVideoLoading);
      }
    }

    function syncGdriveOkLabel() {
      if (!gdriveInputEl) return;
      const current = gdriveInputEl.value.trim();
      const unchanged = current === gdriveDefaultUrl;
      if (gdriveOkBtn) {
        gdriveOkBtn.textContent = unchanged ? "Tester" : "OK";
      }
      if (gdriveInitBtn) {
        gdriveInitBtn.disabled = unchanged;
      }
    }

    function setGdriveStatus(text, isError) {
      if (!gdriveStatusEl) return;
      gdriveStatusEl.textContent = text || "";
      gdriveStatusEl.classList.toggle("is-error", Boolean(isError));
      if (bubbleOpen) positionBubble();
    }

    function setGdriveBarOpen(open) {
      gdriveBarOpen = Boolean(open);
      if (gdriveBarEl) {
        gdriveBarEl.hidden = !gdriveBarOpen;
      }
      if (gdriveToggleBtn) {
        gdriveToggleBtn.setAttribute("aria-expanded", gdriveBarOpen ? "true" : "false");
      }
      syncGdriveOkLabel();
      if (bubbleOpen) positionBubble();
    }

    function syncGab7MursToggleUi() {
      if (gab7mursToggleEl) {
        gab7mursToggleEl.checked = gab7mursVisible;
      }
    }

    function setGab7MursVisible(visible) {
      const next = Boolean(visible);
      if (next === gab7mursVisible) {
        syncGab7MursToggleUi();
        return;
      }
      gab7mursVisible = next;
      if (renderer && renderer.state) {
        if (!gab7mursVisible) {
          if (savedOverlayAlpha === null) {
            const curOverlay = typeof renderer.state.overlayAlpha === "number" ? renderer.state.overlayAlpha : defaultOverlayAlpha;
            savedOverlayAlpha = curOverlay > 0.001 ? curOverlay : defaultOverlayAlpha;
          }
          renderer.state.overlayAlpha = 0.0;
          if (!upackVideoActive) {
            if (savedWallAlpha === null) {
              const curWall = typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : defaultWallAlpha;
              savedWallAlpha = curWall > 0.001 ? curWall : defaultWallAlpha;
            }
            renderer.state.wallAlpha = 0.0;
          }
        } else {
          renderer.state.overlayAlpha = savedOverlayAlpha !== null ? savedOverlayAlpha : defaultOverlayAlpha;
          savedOverlayAlpha = null;
          if (!upackVideoActive) {
            renderer.state.wallAlpha = savedWallAlpha !== null ? savedWallAlpha : defaultWallAlpha;
            savedWallAlpha = null;
          }
        }
      }
      syncGab7MursToggleUi();
    }

    function activateUpackVideoEntry(entry) {
      if (savedWallAlpha === null && renderer && renderer.state) {
        const curWall = typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : defaultWallAlpha;
        savedWallAlpha = curWall > 0.001 ? curWall : defaultWallAlpha;
      }
      upackVideoActive = true;
      resetVideoFpsMonitor(performance.now());
      if (renderer && renderer.state) {
        renderer.state.wallAlpha = 1.0;
      }
      if (videoPlayer && typeof videoPlayer.setChannelVideo === "function") {
        videoPlayer.setChannelVideo("packed", entry);
      }
      applyRippleForGoAndVideo(false);
      syncUpackVideoToggleUi();
    }

    function deactivateUpackVideo() {
      upackVideoLoadSeq++;
      upackVideoLoading = false;
      upackVideoFallbackInFlight = false;
      resetVideoFpsMonitor(0);
      if (upackVideoActive) {
        upackVideoActive = false;
        if (videoPlayer && typeof videoPlayer.clearChannelVideo === "function") {
          videoPlayer.clearChannelVideo("packed");
        }
        if (typeof applyDefaultTextures === "function") {
          applyDefaultTextures();
        }
        if (renderer && renderer.state) {
          if (!gab7mursVisible) {
            renderer.state.wallAlpha = 0.0;
          } else if (savedWallAlpha !== null) {
            renderer.state.wallAlpha = savedWallAlpha;
            savedWallAlpha = null;
          }
        } else if (gab7mursVisible) {
          savedWallAlpha = null;
        }
        applyRippleForGoAndVideo(false);
      }
      syncUpackVideoToggleUi();
    }

    const customToggleItems = [];
    if (bubbleEl && Array.isArray(userShell.customToggles)) {
      const inputs = bubbleEl.querySelectorAll("input.alien-custom-toggle");
      for (let i = 0; i < inputs.length; i++) {
        const inputEl = inputs[i];
        const idx = Number(inputEl.getAttribute("data-custom-idx"));
        const def = Number.isInteger(idx) ? userShell.customToggles[idx] : null;
        if (!def || typeof def !== "object") continue;
        customToggleItems.push({ el: inputEl, def });
        inputEl.addEventListener("change", () => {
          const checked = Boolean(inputEl.checked);
          const tType = String(def.type || "");
          if (tType === "module" && def.moduleId && window.H2Registry) {
            window.H2Registry.setModuleEnabled(def.moduleId, checked);
          } else if (tType === "style" && window.H2CreatureGeom && typeof window.H2CreatureGeom.setGlobalStyle === "function") {
            const onSt = String(def.onStyle || "doodle");
            const offSt = String(def.offStyle || "fill");
            window.H2CreatureGeom.setGlobalStyle(checked ? onSt : offSt, false);
          } else if (tType === "actionMode") {
            toggleActive = checked;
            if (!isActionActive()) endActionDrag();
            syncActionUi();
          } else if (tType === "montagePlaybar") {
            const mp = window.H2Studio && window.H2Studio.montage;
            if (mp && typeof mp.setBarVisible === "function") {
              mp.setBarVisible(checked);
            }
          }
          closeBubble();
        });
      }
    }

    function syncCustomTogglesUi() {
      for (let i = 0; i < customToggleItems.length; i++) {
        const item = customToggleItems[i];
        const def = item.def;
        const tType = String(def.type || "");
        if (tType === "module" && def.moduleId && window.H2Registry && typeof window.H2Registry.isEnabled === "function") {
          item.el.checked = Boolean(window.H2Registry.isEnabled(def.moduleId));
        } else if (tType === "style" && window.H2CreatureGeom && typeof window.H2CreatureGeom.getGlobalStyle === "function") {
          const onSt = String(def.onStyle || "doodle");
          item.el.checked = window.H2CreatureGeom.getGlobalStyle() === onSt;
        } else if (tType === "actionMode") {
          item.el.checked = isToggleActive();
        } else if (tType === "montagePlaybar") {
          const mp = window.H2Studio && window.H2Studio.montage;
          item.el.checked = Boolean(mp && typeof mp.isBarVisible === "function" && mp.isBarVisible());
        }
      }
    }

    function openBubble() {
      if (!bubbleEl) return;
      setGdriveBarOpen(false);
      syncRippleToggleUi();
      syncUpackVideoToggleUi();
      syncGab7MursToggleUi();
      syncCustomTogglesUi();
      syncGdriveOkLabel();
      bubbleOpen = true;
      bubbleEl.classList.add("open");
      if (btnEl) btnEl.setAttribute("aria-expanded", "true");
      positionBubble();
      if (window.H2Studio && window.H2Studio.backNavigation) {
        window.H2Studio.backNavigation.syncHistoryGuard(true);
      }
    }

    function closeBubble() {
      if (!bubbleOpen) return;
      bubbleOpen = false;
      setGdriveBarOpen(false);
      if (bubbleEl) bubbleEl.classList.remove("open");
      if (btnEl) btnEl.setAttribute("aria-expanded", "false");
    }

    function endActionDrag() {
      const wasDragging = actionMouseDragging || actionTouchDragging || longPressDragging;
      actionMouseDragging = false;
      actionTouchDragging = false;
      longPressDragging = false;
      activeMouseButton = -1;
      if (wasDragging && typeof onDragEnd === "function") {
        onDragEnd();
      }
    }

    function tick() {
      const now = performance.now();
      monitorUpackVideoFps(now);
      if (pendingActionTouch && !multiTouchLock && isActionActive()) {
        if (now - pendingActionTouch.startTime >= TWO_FINGER_GRACE_MS) {
          promotePendingActionTouch();
        }
      }
      if (lpState.active && !lpState.movedBeyond && !lpState.triggered) {
        const elapsed = now - lpState.startTime;
        const showDelay = Math.min(100, longPressMs * 0.35);

        if (elapsed >= longPressMs) {
          lpState.triggered = true;
          lpState.active = false;

          if (lpRingEl && lpProgressCircle) {
            lpRingEl.style.left = lpState.startX + "px";
            lpRingEl.style.top = lpState.startY + "px";
            lpRingEl.style.display = "block";
            lpProgressCircle.style.strokeDashoffset = "0";
            lpRingEl.classList.add("lp-complete");
            lpRingEl.style.opacity = "0";
            lpCompleteFadeUntil = now + 180;
          }

          if (camera && typeof camera.cancelDrag === "function") {
            camera.cancelDrag();
          }

          if (onLongPress && onLongPress(lpState.currX, lpState.currY)) {
            lpCompleteFadeUntil = now + 180;
            return;
          }

          longPressDragging = true;
          if (lpState.source === "touch") {
            actionTouchDragging = true;
          } else {
            actionMouseDragging = true;
            activeMouseButton = 0;
          }
          if (typeof onDragStart === "function") {
            onDragStart(lpState.currX, lpState.currY);
          }
          return;
        }

        if (elapsed >= showDelay && lpRingEl && lpProgressCircle) {
          const span = Math.max(1, longPressMs - showDelay);
          const progress = Math.min(1, (elapsed - showDelay) / span);
          lpRingEl.classList.remove("lp-complete");
          lpRingEl.style.left = lpState.startX + "px";
          lpRingEl.style.top = lpState.startY + "px";
          lpRingEl.style.display = "block";
          lpRingEl.style.opacity = "1";
          lpProgressCircle.style.strokeDashoffset = String(LP_RING_CIRCUMFERENCE * (1 - progress));
        }
      } else if (lpCompleteFadeUntil > 0 && now >= lpCompleteFadeUntil) {
        lpCompleteFadeUntil = 0;
        if (lpRingEl) {
          lpRingEl.classList.remove("lp-complete");
          lpRingEl.style.display = "none";
          lpRingEl.style.opacity = "1";
        }
        if (lpProgressCircle) {
          lpProgressCircle.style.strokeDashoffset = String(LP_RING_CIRCUMFERENCE);
        }
      }
    }

    // Restaurer position du bouton Alien
    try {
      const raw = localStorage.getItem(POS_STORAGE_KEY);
      if (raw && btnEl) {
        const parsed = JSON.parse(raw);
        if (parsed && Number.isFinite(Number(parsed.x)) && Number.isFinite(Number(parsed.y))) {
          btnPos = applyBtnPos(Number(parsed.x), Number(parsed.y));
        }
      }
    } catch (_) {}

    function onResize() {
      syncFullscreenClass();
      if (btnPos) btnPos = applyBtnPos(btnPos.x, btnPos.y);
      if (bubbleOpen) positionBubble();
    }
    syncFullscreenClass();
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("fullscreenchange", onResize);
      document.addEventListener("webkitfullscreenchange", onResize);
    }

    // Drag du bouton Alien (clic + glisser)
    if (btnEl) {
      btnEl.addEventListener("pointerdown", (ev) => {
        if (ev.pointerType === "mouse" && ev.button !== 0) return;
        ev.stopPropagation();
        const rect = btnEl.getBoundingClientRect();
        btnDrag = {
          pointerId: ev.pointerId,
          startX: ev.clientX,
          startY: ev.clientY,
          originLeft: rect.left,
          originTop: rect.top,
          moved: false
        };
        try {
          btnEl.setPointerCapture(ev.pointerId);
        } catch (_) {}
      });

      window.addEventListener("pointermove", (ev) => {
        if (!btnDrag || ev.pointerId !== btnDrag.pointerId) return;
        const dx = ev.clientX - btnDrag.startX;
        const dy = ev.clientY - btnDrag.startY;
        if (!btnDrag.moved) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
          btnDrag.moved = true;
          suppressClick = true;
          alienMultiClickTimes = [];
          btnEl.classList.add("dragging");
          closeBubble();
        }
        ev.preventDefault();
        btnPos = applyBtnPos(btnDrag.originLeft + dx, btnDrag.originTop + dy);
      }, { passive: false });

      const finishBtnDrag = (ev) => {
        if (!btnDrag || ev.pointerId !== btnDrag.pointerId) return;
        const wasMoved = btnDrag.moved;
        const pid = btnDrag.pointerId;
        btnDrag = null;
        btnEl.classList.remove("dragging");
        try {
          if (btnEl.hasPointerCapture(pid)) btnEl.releasePointerCapture(pid);
        } catch (_) {}
        if (wasMoved) {
          if (btnPos) {
            try {
              localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(btnPos));
            } catch (_) {}
          }
          if (suppressClickTimer) clearTimeout(suppressClickTimer);
          suppressClickTimer = setTimeout(() => {
            suppressClickTimer = null;
            suppressClick = false;
          }, 90);
        }
      };

      window.addEventListener("pointerup", finishBtnDrag);
      window.addEventListener("pointercancel", finishBtnDrag);

      btnEl.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (suppressClick) return;
        const now = performance.now();
        if (ALIEN_MULTI_CLICK_COUNT > 0) {
          alienMultiClickTimes.push(now);
          while (alienMultiClickTimes.length > 0 && now - alienMultiClickTimes[0] > ALIEN_MULTI_CLICK_WINDOW_MS) {
            alienMultiClickTimes.shift();
          }
          if (alienMultiClickTimes.length >= ALIEN_MULTI_CLICK_COUNT) {
            alienMultiClickTimes = [];
            gdriveAdvancedOpen = !gdriveAdvancedOpen;
            if (gdriveAdvancedOpen) {
              if (!bubbleOpen) openBubble();
              setGdriveBarOpen(true);
            }
            syncGdriveAdvancedUi();
            if (typeof showToast === "function") {
              showToast(gdriveAdvancedOpen ? "Options avancées & fallback FPS affichés" : "Options avancées & fallback FPS masqués");
            }
            return;
          }
        }
        if (bubbleOpen) closeBubble();
        else openBubble();
      });
    }

    if (bubbleEl) {
      bubbleEl.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      bubbleEl.addEventListener("click", (ev) => ev.stopPropagation());
    }

    let savedBebeteFeedback = null;
    function syncBebeteFeedbackForGo(goEnabled) {
      if (!bebete || typeof bebete.setParam !== "function") return;
      if (goEnabled) {
        if (savedBebeteFeedback === null && bebete.params) {
          savedBebeteFeedback = bebete.params.showClickFeedback !== false;
        }
        bebete.setParam("showClickFeedback", false);
      } else if (savedBebeteFeedback !== null) {
        bebete.setParam("showClickFeedback", savedBebeteFeedback);
        savedBebeteFeedback = null;
      }
    }

    if (rippleToggleEl) {
      if (goModeActive) {
        syncBebeteFeedbackForGo(true);
        applyRippleForGoAndVideo(false);
      }
      rippleToggleEl.addEventListener("change", () => {
        const enabled = Boolean(rippleToggleEl.checked);
        goModeActive = enabled;
        applyRippleForGoAndVideo(enabled);
        syncBebeteFeedbackForGo(enabled);
        if (typo) {
          if (enabled) {
            const wallKeys = ["front", "back", "cour", "jar"];
            const randomWall = wallKeys[Math.floor(Math.random() * wallKeys.length)];
            if (typeof typo.playOnceWall === "function") {
              typo.playOnceWall(randomWall);
            } else if (typeof typo.playOnceWalls === "function") {
              typo.playOnceWalls([randomWall]);
            }
          } else if (typeof typo.stopOneShot === "function") {
            typo.stopOneShot();
          }
        }
        syncRippleToggleUi();
        closeBubble();
      });
    }

    function loadUpackVideoFromUrl(rawUrl, opts) {
      const fromGdriveBar = Boolean(opts && opts.fromGdriveBar);
      const isAutoFallback = Boolean(opts && opts.autoFallback);
      const manualTier = opts && Number.isFinite(opts.manualFallbackTier) ? opts.manualFallbackTier : 0;
      const trimmedRawUrl = String(rawUrl || "").trim();
      const lowUrl = getPapierVideoLowUrl();
      const ultraLowUrl = getPapierVideoUltraLowUrl();
      const isAnyFallbackUrl = Boolean(
        (lowUrl && trimmedRawUrl === lowUrl) ||
        (ultraLowUrl && trimmedRawUrl === ultraLowUrl)
      );
      const vp = window.H2VideoPlayer;
      if (!vp || !videoPlayer || typeof videoPlayer.loadVideoUrl !== "function") {
        if (fromGdriveBar) setGdriveStatus("Lecteur vidéo indisponible.", true);
        if (!upackVideoActive && upackVideoToggleEl) upackVideoToggleEl.checked = false;
        syncUpackVideoToggleUi();
        if (typeof showToast === "function") showToast("Lecteur vidéo indisponible.");
        return;
      }
      const resolved = vp.resolveVideoUrl(trimmedRawUrl, getGdriveProxyUrl());
      if (resolved.error) {
        if (fromGdriveBar) setGdriveStatus(resolved.message, true);
        if (!upackVideoActive && upackVideoToggleEl) upackVideoToggleEl.checked = false;
        syncUpackVideoToggleUi();
        if (typeof showToast === "function") showToast(resolved.message);
        return;
      }
      if (upackVideoEntry && upackVideoEntry.rawUrl === trimmedRawUrl && upackVideoEntry.remoteUrl === resolved.url) {
        manualFallbackTestTier = manualTier;
        autoFallbackActive = Boolean(isAutoFallback && !forceNoFallback && isAnyFallbackUrl);
        if (fromGdriveBar) setGdriveStatus("", false);
        activateUpackVideoEntry(upackVideoEntry);
        if (fromGdriveBar) closeBubble();
        if (typeof showToast === "function") showToast("Vidéo uPack activée");
        return;
      }
      const displayName = resolved.isDrive
        ? ("uPack Drive (" + resolved.driveId.slice(0, 8) + "…)")
        : "uPack vidéo";
      const seq = ++upackVideoLoadSeq;
      upackVideoLoading = true;
      syncUpackVideoToggleUi();
      if (fromGdriveBar) setGdriveStatus("Chargement de la vidéo…", false);
      if (typeof showToast === "function") showToast("Chargement de la vidéo uPack…");

      videoPlayer.loadVideoUrl(
        resolved.url,
        displayName,
        (video) => {
          if (seq !== upackVideoLoadSeq || (!fromGdriveBar && upackVideoToggleEl && !upackVideoToggleEl.checked)) {
            if (video) {
              try { video.pause(); } catch (_) {}
              try {
                video.removeAttribute("src");
                video.load();
              } catch (_) {}
            }
            return;
          }
          upackVideoLoading = false;
          const prevEntry = upackVideoEntry;
          upackVideoEntry = {
            id: "alien_upack_video",
            name: displayName,
            isVideo: true,
            video,
            objectUrl: null,
            remoteUrl: resolved.url,
            rawUrl: trimmedRawUrl
          };
          manualFallbackTestTier = manualTier;
          autoFallbackActive = Boolean(isAutoFallback && !forceNoFallback && isAnyFallbackUrl);
          activateUpackVideoEntry(upackVideoEntry);
          if (prevEntry && prevEntry !== upackVideoEntry && videoPlayer && typeof videoPlayer.disposeVideoEntry === "function") {
            videoPlayer.disposeVideoEntry(prevEntry);
          }
          if (fromGdriveBar) {
            setGdriveStatus("", false);
            closeBubble();
          }
          if (typeof showToast === "function") showToast("Vidéo activée");
        },
        (errMsg) => {
          if (seq !== upackVideoLoadSeq) return;
          upackVideoLoading = false;
          if (!fromGdriveBar) {
            upackVideoActive = false;
            if (upackVideoToggleEl) upackVideoToggleEl.checked = false;
          }
          syncUpackVideoToggleUi();
          const msg = errMsg || "Impossible de lire la vidéo uPack.";
          if (fromGdriveBar) setGdriveStatus(msg, true);
          if (typeof showToast === "function") {
            showToast(msg);
          }
        }
      );
    }

    if (upackVideoToggleEl) {
      upackVideoToggleEl.addEventListener("change", () => {
        closeBubble();
        if (!upackVideoToggleEl.checked) {
          deactivateUpackVideo();
          return;
        }
        if (upackVideoEntry) {
          activateUpackVideoEntry(upackVideoEntry);
          return;
        }
        const rawUrl = getPreferredPapierVideoUrl();
        const isAutoFallback = Boolean(!forceNoFallback && preferredPapierTier > 0 && rawUrl !== papierVideoUrl);
        loadUpackVideoFromUrl(rawUrl, { fromGdriveBar: false, autoFallback: isAutoFallback });
      });
    }

    if (gab7mursToggleEl) {
      gab7mursToggleEl.addEventListener("change", () => {
        setGab7MursVisible(Boolean(gab7mursToggleEl.checked));
      });
    }

    if (gdriveToggleBtn && gdriveBarEl) {
      gdriveToggleBtn.addEventListener("click", () => {
        setGdriveBarOpen(!gdriveBarOpen);
      });
    }

    if (gdriveFallbackInputEl) {
      gdriveFallbackInputEl.addEventListener("input", () => {
        setGdriveStatus("", false);
        syncUpackVideoToggleUi();
      });
      gdriveFallbackInputEl.addEventListener("change", () => {
        syncUpackVideoToggleUi();
      });
      gdriveFallbackInputEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          const lowUrl = getPapierVideoLowUrl();
          if (!lowUrl) return;
          loadUpackVideoFromUrl(lowUrl, { fromGdriveBar: true, autoFallback: false, manualFallbackTier: 1 });
        }
      });
    }

    if (gdriveFallback2InputEl) {
      gdriveFallback2InputEl.addEventListener("input", () => {
        setGdriveStatus("", false);
        syncUpackVideoToggleUi();
      });
      gdriveFallback2InputEl.addEventListener("change", () => {
        syncUpackVideoToggleUi();
      });
      gdriveFallback2InputEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          const ultraLowUrl = getPapierVideoUltraLowUrl();
          if (!ultraLowUrl) return;
          loadUpackVideoFromUrl(ultraLowUrl, { fromGdriveBar: true, autoFallback: false, manualFallbackTier: 2 });
        }
      });
    }

    if (gdriveInputEl) {
      syncGdriveOkLabel();
      gdriveInputEl.addEventListener("input", () => {
        syncGdriveOkLabel();
        setGdriveStatus("", false);
      });
      gdriveInputEl.addEventListener("change", () => {
        syncGdriveOkLabel();
      });
      gdriveInputEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter") {
          ev.preventDefault();
          loadUpackVideoFromUrl(gdriveInputEl.value, { fromGdriveBar: true });
        }
      });
    }

    if (gdrivePasteBtn && gdriveInputEl) {
      gdrivePasteBtn.addEventListener("click", async () => {
        if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
          gdriveInputEl.focus();
          gdriveInputEl.select();
          setGdriveStatus("Presse-papiers bloqué par le navigateur : collez avec Cmd+V / Ctrl+V.", true);
          return;
        }
        try {
          const clipText = (await navigator.clipboard.readText()).trim();
          if (clipText) {
            gdriveInputEl.value = clipText;
            syncGdriveOkLabel();
            gdriveInputEl.focus();
            setGdriveStatus("", false);
            if (typeof showToast === "function") showToast("Lien collé depuis le presse-papiers.");
          } else {
            setGdriveStatus("Le presse-papiers est vide.", true);
          }
        } catch (_) {
          gdriveInputEl.focus();
          gdriveInputEl.select();
          setGdriveStatus("Autorisez l'accès au presse-papiers ou collez avec Cmd+V / Ctrl+V.", true);
        }
      });
    }

    function loadUpackVideoFromFile(file) {
      if (!file) return;
      const vp = window.H2VideoPlayer;
      if (!vp || !videoPlayer || typeof videoPlayer.loadVideoFile !== "function") {
        setGdriveStatus("Lecteur vidéo indisponible.", true);
        if (typeof showToast === "function") showToast("Lecteur vidéo indisponible.");
        return;
      }
      if (typeof vp.isVideoFile === "function" && !vp.isVideoFile(file)) {
        const msg = "Format vidéo non supporté (MP4, WebM, MOV).";
        setGdriveStatus(msg, true);
        if (typeof showToast === "function") showToast(msg);
        return;
      }
      const seq = ++upackVideoLoadSeq;
      upackVideoLoading = true;
      syncUpackVideoToggleUi();
      setGdriveStatus("Chargement de la vidéo locale…", false);
      if (typeof showToast === "function") showToast("Chargement de la vidéo…");

      videoPlayer.loadVideoFile(
        file,
        (video, objectUrl) => {
          if (seq !== upackVideoLoadSeq) {
            if (video) {
              try { video.pause(); } catch (_) {}
              try {
                video.removeAttribute("src");
                video.load();
              } catch (_) {}
            }
            if (objectUrl) {
              try { URL.revokeObjectURL(objectUrl); } catch (_) {}
            }
            return;
          }
          upackVideoLoading = false;
          const prevEntry = upackVideoEntry;
          upackVideoEntry = {
            id: "alien_upack_video_file_" + Date.now(),
            name: file.name || "Vidéo locale",
            isVideo: true,
            video,
            objectUrl,
            remoteUrl: null,
            rawUrl: ""
          };
          manualFallbackTestTier = 0;
          autoFallbackActive = false;
          activateUpackVideoEntry(upackVideoEntry);
          if (prevEntry && prevEntry !== upackVideoEntry && videoPlayer && typeof videoPlayer.disposeVideoEntry === "function") {
            videoPlayer.disposeVideoEntry(prevEntry);
          }
          setGdriveStatus("", false);
          closeBubble();
          if (typeof showToast === "function") showToast("Vidéo chargée : " + upackVideoEntry.name);
        },
        () => {
          if (seq !== upackVideoLoadSeq) return;
          upackVideoLoading = false;
          syncUpackVideoToggleUi();
          setGdriveStatus("Impossible de lire la vidéo : " + (file.name || ""), true);
        }
      );
    }

    if (gdriveInitBtn && gdriveInputEl) {
      gdriveInitBtn.addEventListener("click", () => {
        gdriveInputEl.value = gdriveDefaultUrl;
        syncGdriveOkLabel();
        setGdriveStatus("", false);
      });
    }

    if (gdriveReinitPapierBtn) {
      gdriveReinitPapierBtn.addEventListener("click", () => {
        if (!hasCustomUpackVideo() && !forceNoFallback && !manualFallbackTestTier && !hasCustomFallbackUrl()) return;
        forceNoFallback = false;
        manualFallbackTestTier = 0;
        if (gdriveFallbackInputEl) {
          gdriveFallbackInputEl.value = defaultPapierVideoLowUrl;
        }
        if (gdriveFallback2InputEl) {
          gdriveFallback2InputEl.value = defaultPapierVideoUltraLowUrl;
        }
        preferredPapierTier = isMobileOrLowPower ? 1 : 0;
        if (videoPlayer && typeof videoPlayer.setLowResMode === "function") {
          videoPlayer.setLowResMode(isMobileOrLowPower);
        }
        resetVideoFpsMonitor(performance.now());
        syncUpackVideoToggleUi();
        const rawUrl = getPreferredPapierVideoUrl();
        const isAutoFallback = Boolean(preferredPapierTier > 0 && rawUrl !== papierVideoUrl);
        loadUpackVideoFromUrl(rawUrl, { fromGdriveBar: true, autoFallback: isAutoFallback });
      });
    }

    if (gdriveForceHdBtn) {
      gdriveForceHdBtn.addEventListener("click", () => {
        forceNoFallback = !forceNoFallback;
        if (forceNoFallback) {
          manualFallbackTestTier = 0;
          autoFallbackActive = false;
          preferredPapierTier = 0;
          if (videoPlayer && typeof videoPlayer.setLowResMode === "function") {
            videoPlayer.setLowResMode(false);
          }
          syncUpackVideoToggleUi();
          if (papierVideoUrl && (!upackVideoEntry || upackVideoEntry.rawUrl !== papierVideoUrl || !upackVideoActive)) {
            loadUpackVideoFromUrl(papierVideoUrl, { fromGdriveBar: true, autoFallback: false });
          } else if (typeof showToast === "function") {
            showToast("Fallback URL désactivé (Forcer HD)");
          }
        } else {
          resetVideoFpsMonitor(performance.now());
          syncUpackVideoToggleUi();
          if (typeof showToast === "function") {
            showToast("Fallback FPS réactivé");
          }
        }
      });
    }

    if (gdriveFallbackTestBtn) {
      gdriveFallbackTestBtn.addEventListener("click", () => {
        const lowUrl = getPapierVideoLowUrl();
        if (!lowUrl) return;
        loadUpackVideoFromUrl(lowUrl, { fromGdriveBar: true, autoFallback: false, manualFallbackTier: 1 });
      });
    }

    if (gdriveFallback2TestBtn) {
      gdriveFallback2TestBtn.addEventListener("click", () => {
        const ultraLowUrl = getPapierVideoUltraLowUrl();
        if (!ultraLowUrl) return;
        loadUpackVideoFromUrl(ultraLowUrl, { fromGdriveBar: true, autoFallback: false, manualFallbackTier: 2 });
      });
    }

    if (gdriveOkBtn && gdriveInputEl) {
      gdriveOkBtn.addEventListener("click", () => {
        loadUpackVideoFromUrl(gdriveInputEl.value, { fromGdriveBar: true });
      });
    }

    if (gdriveBrowseBtn && gdriveFileInput) {
      gdriveBrowseBtn.addEventListener("click", (ev) => {
        ev.stopPropagation();
        gdriveFileInput.click();
      });
    }

    if (gdriveFileInput) {
      gdriveFileInput.addEventListener("change", () => {
        const file = gdriveFileInput.files && gdriveFileInput.files[0];
        gdriveFileInput.value = "";
        if (file) {
          loadUpackVideoFromFile(file);
        }
      });
    }

    if (gdriveDropzoneEl && gdriveFileInput) {
      gdriveDropzoneEl.addEventListener("click", () => {
        gdriveFileInput.click();
      });
      gdriveDropzoneEl.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          gdriveFileInput.click();
        }
      });
      const bindDropTarget = (el) => {
        if (!el) return;
        el.addEventListener("dragenter", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          gdriveDropzoneEl.classList.add("drag-over");
        });
        el.addEventListener("dragover", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          gdriveDropzoneEl.classList.add("drag-over");
        });
        el.addEventListener("dragleave", (ev) => {
          if (!el.contains(ev.relatedTarget)) {
            gdriveDropzoneEl.classList.remove("drag-over");
          }
        });
        el.addEventListener("drop", (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          gdriveDropzoneEl.classList.remove("drag-over");
          const files = ev.dataTransfer && ev.dataTransfer.files;
          if (files && files[0]) {
            loadUpackVideoFromFile(files[0]);
          }
        });
      };
      bindDropTarget(gdriveDropzoneEl);
      bindDropTarget(gdriveBarEl);
    }

    document.addEventListener("pointerdown", (ev) => {
      if (!bubbleOpen) return;
      if (btnEl && btnEl.contains(ev.target)) return;
      if (bubbleEl && bubbleEl.contains(ev.target)) return;
      closeBubble();
    });

    // Touche Espace : maintien active le mode Action, relâchement stoppe le mode Action
    const TEXT_INPUT_TYPES = new Set([
      "text", "search", "url", "tel", "email", "password", "number"
    ]);

    function isMontageOpen() {
      const montageOverlay = document.getElementById("montage-overlay");
      return Boolean(montageOverlay && montageOverlay.classList.contains("open"));
    }

    function shouldIgnoreSpace(ev) {
      const setOverlay = document.getElementById("settings-overlay");
      if (setOverlay && setOverlay.classList.contains("open")) {
        return true;
      }
      const t = ev.target;
      if (t && t.isContentEditable) return true;
      if (t && t.tagName) {
        const tag = t.tagName.toUpperCase();
        if (tag === "TEXTAREA" || tag === "SELECT") return true;
        if (tag === "INPUT") {
          const type = String(t.type || "text").toLowerCase();
          if (TEXT_INPUT_TYPES.has(type)) return true;
        }
      }
      return false;
    }

    function isSpaceKey(ev) {
      return ev.code === "Space" || ev.key === " ";
    }

    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (window.H2Studio && window.H2Studio.backNavigation) return;
        closeBubble();
        return;
      }
      if (isSpaceKey(ev)) {
        if (shouldIgnoreSpace(ev) || isMontageOpen() || (isOverlayBlocked && isOverlayBlocked())) return;
        ev.preventDefault();
        if (!spaceHeld) {
          spaceHeld = true;
          syncActionUi();
        }
      }
    }, true);

    window.addEventListener("keyup", (ev) => {
      if (isSpaceKey(ev)) {
        if (!spaceHeld) return;
        ev.preventDefault();
        spaceHeld = false;
        toggleActive = false;
        endActionDrag();
        syncActionUi();
      }
    }, true);

    window.addEventListener("blur", () => {
      multiTouchLock = false;
      clearPendingActionTouch();
      cancelLongPress(false);
      if (spaceHeld) {
        spaceHeld = false;
        toggleActive = false;
        endActionDrag();
        syncActionUi();
      } else {
        endActionDrag();
      }
    });

    // Interaction décor sur le canvas :
    // - Mode Action : 1 doigt / Clic G = touch immédiat (2 doigts / Clic D gérés par caméra)
    // - Mode Navigation : Clic D = touch immédiat ; 1 doigt / Clic G immobile = appui long avec cercle (annulé si glissement > périmètre)
    if (canvas) {
      canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

      canvas.addEventListener("mousedown", (ev) => {
        if (isOverlayBlocked && isOverlayBlocked()) return;
        if (isShiftManipActive && isShiftManipActive(ev)) return;
        if (ev.altKey || ev.ctrlKey || ev.button === 1 || ev.button === 2) return;
        const forceLp = Boolean(isLongPressTarget && isLongPressTarget(ev.clientX, ev.clientY));
        if (isActionActive() && !forceLp) {
          if (ev.button !== 0) return;
          cancelLongPress(false);
          actionMouseDragging = true;
          activeMouseButton = 0;
          if (typeof onDragStart === "function") onDragStart(ev.clientX, ev.clientY);
        } else if (ev.button === 2) {
          ev.preventDefault();
          cancelLongPress(false);
          actionMouseDragging = true;
          activeMouseButton = 2;
          if (typeof onDragStart === "function") onDragStart(ev.clientX, ev.clientY);
        } else if (ev.button === 0) {
          lpState.active = true;
          lpState.source = "mouse";
          lpState.forceLongPress = forceLp;
          lpState.startX = ev.clientX;
          lpState.startY = ev.clientY;
          lpState.currX = ev.clientX;
          lpState.currY = ev.clientY;
          lpState.startTime = performance.now();
          lpState.movedBeyond = false;
          lpState.triggered = false;
        }
      });

      window.addEventListener("mousemove", (ev) => {
        if (lpState.active && lpState.source === "mouse") {
          lpState.currX = ev.clientX;
          lpState.currY = ev.clientY;
          if (Math.hypot(ev.clientX - lpState.startX, ev.clientY - lpState.startY) > longPressCancelPx) {
            lpState.movedBeyond = true;
            cancelLongPress(false);
          }
        }
        if (!actionMouseDragging) return;
        if (!isActionActive() && !longPressDragging && activeMouseButton !== 2) {
          endActionDrag();
          return;
        }
        if (typeof onDragMove === "function") onDragMove(ev.clientX, ev.clientY);
      });

      function triggerShortTapClick(x, y) {
        if (typeof onDragStart === "function") onDragStart(x, y);
        if (typeof onDragEnd === "function") onDragEnd();
      }

      function tryHandleShortTap(source, x, y) {
        if ((isActionActive() && !lpState.forceLongPress) || !lpState.active || lpState.source !== source || lpState.movedBeyond || lpState.triggered) {
          return false;
        }
        const elapsed = performance.now() - lpState.startTime;
        const shortTapLimit = Math.min(SHORT_TAP_MAX_MS, longPressMs * 0.75);
        const dist = Math.hypot(x - lpState.startX, y - lpState.startY);
        if (elapsed <= shortTapLimit && dist <= longPressCancelPx) {
          cancelLongPress(false);
          if (onShortTap && onShortTap(x, y)) {
            return true;
          }
          triggerShortTapClick(x, y);
          return true;
        }
        return false;
      }

      window.addEventListener("mouseup", (ev) => {
        if (ev.button === 0 && !tryHandleShortTap("mouse", ev.clientX, ev.clientY)) {
          if (lpState.active && lpState.source === "mouse") {
            cancelLongPress(false);
          }
        }
        if (actionMouseDragging && (ev.button === activeMouseButton || activeMouseButton === -1)) {
          endActionDrag();
        }
      });

      canvas.addEventListener("touchstart", (ev) => {
        if (ev.touches.length >= 2) {
          multiTouchLock = true;
          clearPendingActionTouch();
          cancelLongPress(false);
          endActionDrag();
          return;
        }
        if (ev.touches.length === 1) {
          if (multiTouchLock || (isOverlayBlocked && isOverlayBlocked())) return;
          const t = ev.touches[0];
          const forceLp = Boolean(isLongPressTarget && isLongPressTarget(t.clientX, t.clientY));
          if (isActionActive() && !forceLp) {
            cancelLongPress(false);
            pendingActionTouch = {
              startX: t.clientX,
              startY: t.clientY,
              currX: t.clientX,
              currY: t.clientY,
              startTime: performance.now()
            };
          } else {
            lpState.active = true;
            lpState.source = "touch";
            lpState.forceLongPress = forceLp;
            lpState.startX = t.clientX;
            lpState.startY = t.clientY;
            lpState.currX = t.clientX;
            lpState.currY = t.clientY;
            lpState.startTime = performance.now();
            lpState.movedBeyond = false;
            lpState.triggered = false;
          }
        }
      }, { passive: true });

      canvas.addEventListener("touchmove", (ev) => {
        if (ev.touches.length >= 2) {
          multiTouchLock = true;
          clearPendingActionTouch();
          cancelLongPress(false);
          if (actionTouchDragging) endActionDrag();
          return;
        }
        if (ev.touches.length !== 1) {
          clearPendingActionTouch();
          cancelLongPress(false);
          if (actionTouchDragging) endActionDrag();
          return;
        }
        if (multiTouchLock) {
          clearPendingActionTouch();
          cancelLongPress(false);
          return;
        }
        const t = ev.touches[0];
        if (pendingActionTouch) {
          pendingActionTouch.currX = t.clientX;
          pendingActionTouch.currY = t.clientY;
          return;
        }
        if (lpState.active && lpState.source === "touch") {
          lpState.currX = t.clientX;
          lpState.currY = t.clientY;
          if (Math.hypot(t.clientX - lpState.startX, t.clientY - lpState.startY) > longPressCancelPx) {
            lpState.movedBeyond = true;
            cancelLongPress(false);
          }
        }
        if (!actionTouchDragging) return;
        if (!isActionActive() && !longPressDragging) {
          endActionDrag();
          return;
        }
        if (typeof onDragMove === "function") {
          onDragMove(t.clientX, t.clientY);
        }
      }, { passive: true });

      canvas.addEventListener("touchend", (ev) => {
        if (!ev || !ev.touches || ev.touches.length === 0) {
          const t = (ev && ev.changedTouches && ev.changedTouches[0]) ? ev.changedTouches[0] : null;
          const endX = t ? t.clientX : lpState.currX;
          const endY = t ? t.clientY : lpState.currY;
          if (multiTouchLock) {
            multiTouchLock = false;
            clearPendingActionTouch();
            cancelLongPress(false);
            if (actionTouchDragging) endActionDrag();
            return;
          }
          if (pendingActionTouch) {
            const pending = pendingActionTouch;
            pendingActionTouch = null;
            if (isActionActive()) {
              if (typeof onDragStart === "function") onDragStart(pending.startX, pending.startY);
              if (Math.hypot(endX - pending.startX, endY - pending.startY) > 2 && typeof onDragMove === "function") {
                onDragMove(endX, endY);
              }
              if (typeof onDragEnd === "function") onDragEnd();
            }
            return;
          }
          if (!tryHandleShortTap("touch", endX, endY)) {
            cancelLongPress(false);
          }
          if (actionTouchDragging) endActionDrag();
        }
      }, { passive: true });

      canvas.addEventListener("touchcancel", (ev) => {
        if (!ev || !ev.touches || ev.touches.length === 0) {
          multiTouchLock = false;
          clearPendingActionTouch();
          cancelLongPress(false);
          if (actionTouchDragging) endActionDrag();
        }
      }, { passive: true });
    }

    syncActionUi();
    setGdriveBarOpen(false);
    syncGdriveAdvancedUi();
    syncRippleToggleUi();
    syncUpackVideoToggleUi();

    const api = {
      isActionActive,
      isGoModeActive: () => goModeActive,
      isUpackVideoActive: () => upackVideoActive,
      isLowDefVideoPreferred: () => preferredPapierTier > 0,
      getPreferredPapierTier: () => preferredPapierTier,
      isToggleActive: () => toggleActive,
      isLongPressDragging() {
        return longPressDragging;
      },
      setToggleActive(val) {
        toggleActive = Boolean(val);
        if (!isActionActive()) endActionDrag();
        syncActionUi();
      },
      getLongPressMs() {
        return longPressMs;
      },
      setLongPressMs(val) {
        longPressMs = Math.round(clampNum(val, 150, 2000, defaultLongPressMs));
      },
      getLongPressCancelPx() {
        return longPressCancelPx;
      },
      setLongPressCancelPx(val) {
        longPressCancelPx = clampNum(val, 2, 60, defaultCancelPx);
      },
      resetInteractionDefaults() {
        longPressMs = defaultLongPressMs;
        longPressCancelPx = defaultCancelPx;
        spaceHeld = false;
        toggleActive = defaultActionMode;
        multiTouchLock = false;
        clearPendingActionTouch();
        endActionDrag();
        syncActionUi();
      },
      tick,
      openBubble,
      closeBubble,
      syncActionUi,
      syncCustomTogglesUi,
      isBubbleOpen: () => bubbleOpen,
      getBaseWallAlpha: () => ((upackVideoActive || !gab7mursVisible) && savedWallAlpha !== null ? savedWallAlpha : null),
      getBaseOverlayAlpha: () => (!gab7mursVisible && savedOverlayAlpha !== null ? savedOverlayAlpha : null),
      cancelActiveInteraction() {
        cancelLongPress(false);
        endActionDrag();
      }
    };
    if (typeof window !== "undefined") {
      window.H2Action = api;
    }
    return api;
  };
})();
