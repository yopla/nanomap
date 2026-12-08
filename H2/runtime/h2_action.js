// Contrôleur Bouton Tête d'Alien déplaçable + Bulle « salut ! » + Mode Action (Paramètres / maintien Shift ou Espace) + Appui long (Navigation) / Clic droit.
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
    const config = deps && deps.config;
    const renderer = deps && deps.renderer;
    const videoPlayer = deps && deps.videoPlayer;
    const applyDefaultTextures = deps && deps.applyDefaultTextures;
    const showToast = deps && deps.showToast;
    const interCfg = (deps && deps.interactionCfg) || {};
    const onActionChange = deps && deps.onActionChange;
    const onDragStart = deps && deps.onDragStart;
    const onDragMove = deps && deps.onDragMove;
    const onDragEnd = deps && deps.onDragEnd;

    const btnEl = document.getElementById("alien-action-btn");
    const bubbleEl = document.getElementById("alien-action-bubble");
    const rippleToggleEl = document.getElementById("alien-ripple-toggle");
    const upackVideoToggleEl = document.getElementById("alien-upack-video-toggle");
    const GDRIVE_PROXY_KEY = "h2_gdrive_proxy_url_v1";

    let upackVideoEntry = null;
    let upackVideoActive = false;
    let upackVideoLoading = false;
    let upackVideoLoadSeq = 0;
    let savedWallAlpha = null;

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
    let shiftHeld = false;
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
      return toggleActive || spaceHeld || shiftHeld;
    }

    function cancelLongPress(keepCompleteFade) {
      lpState.active = false;
      lpState.source = "";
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

    function clampBtnPos(x, y) {
      if (!btnEl) return { x: 14, y: 56 };
      const rect = btnEl.getBoundingClientRect();
      const w = rect && rect.width > 0 ? rect.width : 44;
      const h = rect && rect.height > 0 ? rect.height : 44;
      const margin = 8;
      const maxX = Math.max(margin, window.innerWidth - w - margin);
      const maxY = Math.max(margin, window.innerHeight - h - margin);
      return {
        x: Math.round(Math.max(margin, Math.min(maxX, x))),
        y: Math.round(Math.max(margin, Math.min(maxY, y)))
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
      const bw = bubbleEl.offsetWidth || 96;
      const bh = bubbleEl.offsetHeight || 46;
      const gap = 12;
      const margin = 8;
      const btnCx = btnRect.left + btnRect.width * 0.5;
      const btnCy = btnRect.top + btnRect.height * 0.5;

      bubbleEl.classList.remove("tail-left", "tail-right", "tail-top", "tail-bottom");
      bubbleEl.style.removeProperty("--tail-x");
      bubbleEl.style.removeProperty("--tail-y");

      let left = 0;
      let top = 0;
      if (btnRect.right + gap + bw <= vw - margin) {
        left = btnRect.right + gap;
        top = Math.max(margin, Math.min(vh - bh - margin, Math.round(btnCy - bh * 0.5)));
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        bubbleEl.classList.add("tail-left");
        bubbleEl.style.setProperty("--tail-y", tailY + "px");
      } else if (btnRect.left - gap - bw >= margin) {
        left = btnRect.left - gap - bw;
        top = Math.max(margin, Math.min(vh - bh - margin, Math.round(btnCy - bh * 0.5)));
        const tailY = Math.max(12, Math.min(bh - 12, Math.round(btnCy - top)));
        bubbleEl.classList.add("tail-right");
        bubbleEl.style.setProperty("--tail-y", tailY + "px");
      } else if (btnRect.bottom + gap + bh <= vh - margin) {
        top = btnRect.bottom + gap;
        left = Math.max(margin, Math.min(vw - bw - margin, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        bubbleEl.classList.add("tail-top");
        bubbleEl.style.setProperty("--tail-x", tailX + "px");
      } else {
        top = Math.max(margin, btnRect.top - gap - bh);
        left = Math.max(margin, Math.min(vw - bw - margin, Math.round(btnCx - bw * 0.5)));
        const tailX = Math.max(14, Math.min(bw - 14, Math.round(btnCx - left)));
        bubbleEl.classList.add("tail-bottom");
        bubbleEl.style.setProperty("--tail-x", tailX + "px");
      }

      bubbleEl.style.left = Math.round(left) + "px";
      bubbleEl.style.top = Math.round(top) + "px";
    }

    function syncRippleToggleUi() {
      const enabled = Boolean(ripple && ripple.params && ripple.params.enabled);
      if (rippleToggleEl) {
        rippleToggleEl.checked = enabled;
      }
      if (btnEl && rippleToggleEl) {
        btnEl.classList.toggle("ripple-active", enabled);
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
      if (btnEl && upackVideoToggleEl) {
        btnEl.classList.toggle("upack-video-active", upackVideoActive);
        btnEl.classList.toggle("upack-video-loading", upackVideoLoading);
      }
    }

    function activateUpackVideoEntry(entry) {
      if (savedWallAlpha === null && renderer && renderer.state) {
        savedWallAlpha = typeof renderer.state.wallAlpha === "number" ? renderer.state.wallAlpha : 0.15;
      }
      upackVideoActive = true;
      if (renderer && renderer.state) {
        renderer.state.wallAlpha = 1.0;
      }
      if (videoPlayer && typeof videoPlayer.setChannelVideo === "function") {
        videoPlayer.setChannelVideo("packed", entry);
      }
      syncUpackVideoToggleUi();
    }

    function deactivateUpackVideo() {
      upackVideoLoadSeq++;
      upackVideoLoading = false;
      if (upackVideoActive) {
        upackVideoActive = false;
        if (videoPlayer && typeof videoPlayer.clearChannelVideo === "function") {
          videoPlayer.clearChannelVideo("packed");
        }
        if (typeof applyDefaultTextures === "function") {
          applyDefaultTextures();
        }
        if (renderer && renderer.state && savedWallAlpha !== null) {
          renderer.state.wallAlpha = savedWallAlpha;
        }
        savedWallAlpha = null;
      }
      syncUpackVideoToggleUi();
    }

    function openBubble() {
      if (!bubbleEl) return;
      syncRippleToggleUi();
      syncUpackVideoToggleUi();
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
      if (btnPos) btnPos = applyBtnPos(btnPos.x, btnPos.y);
      if (bubbleOpen) positionBubble();
    }
    window.addEventListener("resize", onResize);
    window.addEventListener("orientationchange", onResize);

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
        if (bubbleOpen) closeBubble();
        else openBubble();
      });
    }

    if (bubbleEl) {
      bubbleEl.addEventListener("pointerdown", (ev) => ev.stopPropagation());
      bubbleEl.addEventListener("click", (ev) => ev.stopPropagation());
    }

    if (rippleToggleEl && ripple) {
      rippleToggleEl.addEventListener("change", () => {
        const enabled = Boolean(rippleToggleEl.checked);
        ripple.setParam("enabled", enabled);
        if (enabled && typeof ripple.pulse === "function") {
          ripple.pulse();
        }
        syncRippleToggleUi();
      });
    }

    if (upackVideoToggleEl) {
      upackVideoToggleEl.addEventListener("change", () => {
        if (!upackVideoToggleEl.checked) {
          deactivateUpackVideo();
          return;
        }
        if (upackVideoEntry) {
          activateUpackVideoEntry(upackVideoEntry);
          return;
        }
        const vp = window.H2VideoPlayer;
        if (!vp || !videoPlayer || typeof videoPlayer.loadVideoUrl !== "function") {
          upackVideoToggleEl.checked = false;
          syncUpackVideoToggleUi();
          if (typeof showToast === "function") showToast("Lecteur vidéo indisponible.");
          return;
        }
        const rawUrl = (upackVideoToggleEl.getAttribute("data-video-url") || "").trim();
        const resolved = vp.resolveVideoUrl(rawUrl, getGdriveProxyUrl());
        if (resolved.error) {
          upackVideoToggleEl.checked = false;
          syncUpackVideoToggleUi();
          if (typeof showToast === "function") showToast(resolved.message);
          return;
        }
        const displayName = resolved.isDrive
          ? ("uPack Drive (" + resolved.driveId.slice(0, 8) + "…)")
          : "uPack vidéo";
        const seq = ++upackVideoLoadSeq;
        upackVideoLoading = true;
        syncUpackVideoToggleUi();
        if (typeof showToast === "function") showToast("Chargement de la vidéo uPack…");

        videoPlayer.loadVideoUrl(
          resolved.url,
          displayName,
          (video) => {
            if (seq !== upackVideoLoadSeq || !upackVideoToggleEl.checked) {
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
            upackVideoEntry = {
              id: "alien_upack_video",
              name: displayName,
              isVideo: true,
              video,
              remoteUrl: resolved.url
            };
            activateUpackVideoEntry(upackVideoEntry);
            if (typeof showToast === "function") showToast("Vidéo uPack activée");
          },
          (errMsg) => {
            if (seq !== upackVideoLoadSeq) return;
            upackVideoLoading = false;
            upackVideoActive = false;
            upackVideoToggleEl.checked = false;
            syncUpackVideoToggleUi();
            if (typeof showToast === "function") {
              showToast(errMsg || "Impossible de lire la vidéo uPack.");
            }
          }
        );
      });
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

    function isShiftKey(ev) {
      return ev.key === "Shift" || ev.code === "ShiftLeft" || ev.code === "ShiftRight";
    }

    window.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape") {
        if (window.H2Studio && window.H2Studio.backNavigation) return;
        closeBubble();
        return;
      }
      if (isSpaceKey(ev)) {
        if (shouldIgnoreSpace(ev) || isMontageOpen()) return;
        ev.preventDefault();
        if (!spaceHeld) {
          spaceHeld = true;
          syncActionUi();
        }
        return;
      }
      if (isShiftKey(ev)) {
        if (shouldIgnoreSpace(ev)) return;
        if (!shiftHeld) {
          shiftHeld = true;
          syncActionUi();
        }
      }
    }, true);

    window.addEventListener("keyup", (ev) => {
      if (isSpaceKey(ev)) {
        if (!spaceHeld) return;
        ev.preventDefault();
        spaceHeld = false;
        if (!shiftHeld) {
          toggleActive = false;
          endActionDrag();
        }
        syncActionUi();
        return;
      }
      if (isShiftKey(ev)) {
        if (!shiftHeld) return;
        shiftHeld = false;
        if (!spaceHeld) {
          toggleActive = false;
          endActionDrag();
        }
        syncActionUi();
      }
    }, true);

    window.addEventListener("blur", () => {
      multiTouchLock = false;
      clearPendingActionTouch();
      cancelLongPress(false);
      if (spaceHeld || shiftHeld) {
        spaceHeld = false;
        shiftHeld = false;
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
        if (isActionActive()) {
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
        if (isActionActive() || !lpState.active || lpState.source !== source || lpState.movedBeyond || lpState.triggered) {
          return false;
        }
        const elapsed = performance.now() - lpState.startTime;
        const shortTapLimit = Math.min(SHORT_TAP_MAX_MS, longPressMs * 0.75);
        const dist = Math.hypot(x - lpState.startX, y - lpState.startY);
        if (elapsed <= shortTapLimit && dist <= longPressCancelPx) {
          cancelLongPress(false);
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
          if (multiTouchLock) return;
          const t = ev.touches[0];
          if (isActionActive()) {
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
    syncRippleToggleUi();
    syncUpackVideoToggleUi();

    return {
      isActionActive,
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
        shiftHeld = false;
        toggleActive = defaultActionMode;
        multiTouchLock = false;
        clearPendingActionTouch();
        endActionDrag();
        syncActionUi();
      },
      tick,
      openBubble,
      closeBubble,
      isBubbleOpen: () => bubbleOpen,
      getBaseWallAlpha: () => (upackVideoActive && savedWallAlpha !== null ? savedWallAlpha : null),
      cancelActiveInteraction() {
        cancelLongPress(false);
        endActionDrag();
      }
    };
  };
})();
