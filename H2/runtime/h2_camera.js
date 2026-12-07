// Caméra centrale Web :
// - Mode Navigation : 1 doigt / Clic G = Yaw/Pitch, 2 doigts / molette = zoom FOV
// - Mode Action : 2 doigts (centroïde + pinch) / Clic D = Yaw/Pitch + zoom FOV
(function () {
  function isMobileDevice() {
    if (typeof navigator === "undefined") return false;
    const ua = navigator.userAgent || "";
    if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
      return true;
    }
    if (navigator.maxTouchPoints > 1 && /Macintosh/i.test(ua)) {
      return true;
    }
    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      try {
        if (window.matchMedia("(pointer: coarse)").matches) return true;
      } catch (_) {}
    }
    return false;
  }

  window.createH2Camera = function createH2Camera(canvas, camCfg, onCameraChange) {
    const isMobile = isMobileDevice();
    const defaults = Object.assign({
      position: [0.0, 0.6, 0.0],
      yawDeg: 0.0,
      pitchDeg: 0.0,
      fov: 75.0,
      fovMin: 28.0,
      fovMax: 150.0,
      sensitivity: 1.0,
      invertDrag: false
    }, camCfg || {});

    const centerPosition = defaults.position.slice(0, 3);
    const topPivot = [0.0, 0.5, 0.0];
    const TOP_ORBIT_DISTANCE = 3.6;
    const TOP_DEFAULT_YAW_DEG = 0.0;
    const TOP_DEFAULT_PITCH_DEG = -60.0;
    const TOP_DEFAULT_FOV = 68.0;
    const fovMin = Number(defaults.fovMin) || 28.0;
    const fovMax = Math.max(Number(defaults.fovMax) || 150.0, 150.0);
    const initFov = window.H2Math.clamp(Number(defaults.fov) || 75.0, fovMin, fovMax);

    const camera = {
      isMobile,
      position: centerPosition.slice(0, 3),
      viewMode: "center",
      orbitDistance: 0.0,
      targetOrbitDistance: 0.0,
      pivot: centerPosition.slice(0, 3),
      targetPivot: centerPosition.slice(0, 3),
      yawDeg: Number(defaults.yawDeg) || 0.0,
      pitchDeg: window.H2Math.clamp(Number(defaults.pitchDeg) || 0.0, -85.0, 85.0),
      targetYawDeg: Number(defaults.yawDeg) || 0.0,
      targetPitchDeg: window.H2Math.clamp(Number(defaults.pitchDeg) || 0.0, -85.0, 85.0),
      fovMin,
      fovMax,
      fov: initFov,
      targetFov: initFov,
      sensitivity: isMobile ? 2.5 : (Number(defaults.sensitivity) || 1.0),
      invertDrag: Boolean(defaults.invertDrag),
      aspect: 1.0,
      isInputBlocked() {
        return false;
      },
      isActionMode() {
        return false;
      },
      isCameraLocked() {
        return false;
      },
      cancelDrag() {
        mouseDragging = false;
        mouseDragButton = -1;
        touchMode = "none";
        lastPinchDist = 0;
        canvas.classList.remove("is-dragging");
      },
      isTopView() {
        return camera.viewMode === "top";
      },
      getLookDirection() {
        const y = window.H2Math.degToRad(camera.yawDeg);
        const p = window.H2Math.degToRad(camera.pitchDeg);
        return [
          -Math.sin(y) * Math.cos(p),
          Math.sin(p),
          -Math.cos(y) * Math.cos(p)
        ];
      },
      setTargetFov(nextFov) {
        camera.targetFov = window.H2Math.clamp(nextFov, camera.fovMin, camera.fovMax);
        camera.fov = camera.targetFov;
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      setTopView() {
        camera.viewMode = "top";
        camera.targetOrbitDistance = TOP_ORBIT_DISTANCE;
        camera.targetPivot[0] = topPivot[0];
        camera.targetPivot[1] = topPivot[1];
        camera.targetPivot[2] = topPivot[2];
        camera.targetYawDeg = TOP_DEFAULT_YAW_DEG;
        camera.targetPitchDeg = TOP_DEFAULT_PITCH_DEG;
        camera.targetFov = window.H2Math.clamp(TOP_DEFAULT_FOV, camera.fovMin, camera.fovMax);
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      reset() {
        camera.viewMode = "center";
        camera.targetOrbitDistance = 0.0;
        camera.targetPivot[0] = centerPosition[0];
        camera.targetPivot[1] = centerPosition[1];
        camera.targetPivot[2] = centerPosition[2];
        camera.targetYawDeg = Number(defaults.yawDeg) || 0.0;
        camera.targetPitchDeg = window.H2Math.clamp(Number(defaults.pitchDeg) || 0.0, -85.0, 85.0);
        camera.targetFov = window.H2Math.clamp(Number(defaults.fov) || 75.0, camera.fovMin, camera.fovMax);
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      update(dt) {
        const t = window.H2Math.clamp(dt * 14.0, 0.0, 1.0);
        camera.yawDeg = window.H2Math.lerp(camera.yawDeg, camera.targetYawDeg, t);
        camera.pitchDeg = window.H2Math.lerp(camera.pitchDeg, camera.targetPitchDeg, t);
        camera.fov = window.H2Math.lerp(camera.fov, camera.targetFov, t);
        camera.orbitDistance = window.H2Math.lerp(camera.orbitDistance, camera.targetOrbitDistance, t);
        camera.pivot[0] = window.H2Math.lerp(camera.pivot[0], camera.targetPivot[0], t);
        camera.pivot[1] = window.H2Math.lerp(camera.pivot[1], camera.targetPivot[1], t);
        camera.pivot[2] = window.H2Math.lerp(camera.pivot[2], camera.targetPivot[2], t);
        if (camera.orbitDistance > 0.0005) {
          const dir = camera.getLookDirection();
          camera.position[0] = camera.pivot[0] - dir[0] * camera.orbitDistance;
          camera.position[1] = camera.pivot[1] - dir[1] * camera.orbitDistance;
          camera.position[2] = camera.pivot[2] - dir[2] * camera.orbitDistance;
        } else {
          camera.position[0] = camera.pivot[0];
          camera.position[1] = camera.pivot[1];
          camera.position[2] = camera.pivot[2];
        }
      }
    };

    function applyDragDelta(dx, dy) {
      const h = Math.max(canvas.clientHeight || window.innerHeight || 600, 220);
      const degPerPx = (camera.fov / h) * camera.sensitivity;
      const dir = camera.invertDrag ? -1.0 : 1.0;
      if (camera.viewMode === "top") {
        camera.targetYawDeg -= dx * degPerPx * dir;
        camera.targetPitchDeg = window.H2Math.clamp(
          camera.targetPitchDeg + dy * degPerPx * dir,
          -85.0,
          -10.0
        );
      } else {
        camera.targetYawDeg += dx * degPerPx * dir;
        camera.targetPitchDeg = window.H2Math.clamp(
          camera.targetPitchDeg + dy * degPerPx * dir,
          -85.0,
          85.0
        );
      }
    }

    // --- Souris (cliquer-glisser G en Navigation, D en Action) ---
    let mouseDragging = false;
    let mouseDragButton = -1;
    let lastMouseX = 0;
    let lastMouseY = 0;

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("mousedown", (e) => {
      if (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) return;
      if (typeof camera.isCameraLocked === "function" && camera.isCameraLocked()) return;
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      const expectedBtn = inAction ? 2 : 0;
      if (e.button !== expectedBtn) return;
      if (e.button === 2) e.preventDefault();
      mouseDragging = true;
      mouseDragButton = e.button;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      canvas.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!mouseDragging) return;
      if (
        (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) ||
        (typeof camera.isCameraLocked === "function" && camera.isCameraLocked())
      ) {
        camera.cancelDrag();
        return;
      }
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      applyDragDelta(dx, dy);
    });

    window.addEventListener("mouseup", (e) => {
      if (mouseDragging && (e.button === mouseDragButton || mouseDragButton === -1)) {
        camera.cancelDrag();
      }
    });

    window.addEventListener("blur", () => {
      camera.cancelDrag();
    });

    // --- Molette souris & pinch trackpad ---
    canvas.addEventListener("wheel", (e) => {
      e.preventDefault();
      const delta = e.deltaY * (e.ctrlKey ? 0.45 : 0.08);
      camera.targetFov = window.H2Math.clamp(camera.targetFov + delta, camera.fovMin, camera.fovMax);
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }, { passive: false });

    // --- Tactile : Navigation (1 doigt = caméra, 2 doigts = pinch) ; Action (2 doigts = centroïde caméra + pinch) ---
    let touchMode = "none";
    let lastTouchX = 0;
    let lastTouchY = 0;
    let lastPinchDist = 0;
    let lastMidX = 0;
    let lastMidY = 0;

    function getTouchDistance(t0, t1) {
      return Math.hypot(t1.clientX - t0.clientX, t1.clientY - t0.clientY);
    }

    function getTouchMidpoint(t0, t1) {
      return {
        x: (t0.clientX + t1.clientX) * 0.5,
        y: (t0.clientY + t1.clientY) * 0.5
      };
    }

    function canOneFingerCamera() {
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      const blocked = typeof camera.isInputBlocked === "function" && camera.isInputBlocked();
      const locked = typeof camera.isCameraLocked === "function" && camera.isCameraLocked();
      return !inAction && !blocked && !locked;
    }

    canvas.addEventListener("touchstart", (e) => {
      if (e.touches.length === 1) {
        if (!canOneFingerCamera()) {
          touchMode = "none";
        } else {
          touchMode = "drag";
          lastTouchX = e.touches[0].clientX;
          lastTouchY = e.touches[0].clientY;
        }
      } else if (e.touches.length >= 2) {
        touchMode = "twofinger";
        lastPinchDist = getTouchDistance(e.touches[0], e.touches[1]);
        const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
        lastMidX = mid.x;
        lastMidY = mid.y;
      }
      e.preventDefault();
    }, { passive: false });

    canvas.addEventListener("touchmove", (e) => {
      if (e.touches.length === 1 && touchMode === "drag") {
        if (!canOneFingerCamera()) {
          touchMode = "none";
        } else {
          const tx = e.touches[0].clientX;
          const ty = e.touches[0].clientY;
          applyDragDelta(tx - lastTouchX, ty - lastTouchY);
          lastTouchX = tx;
          lastTouchY = ty;
        }
      } else if (e.touches.length >= 2) {
        const dist = getTouchDistance(e.touches[0], e.touches[1]);
        const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
        if (touchMode !== "twofinger") {
          touchMode = "twofinger";
          lastPinchDist = dist;
          lastMidX = mid.x;
          lastMidY = mid.y;
        } else {
          if (dist > 4 && lastPinchDist > 4) {
            const ratio = lastPinchDist / dist;
            camera.targetFov = window.H2Math.clamp(camera.targetFov * ratio, camera.fovMin, camera.fovMax);
            lastPinchDist = dist;
            if (typeof onCameraChange === "function") onCameraChange(camera);
          }
          if (!(typeof camera.isInputBlocked === "function" && camera.isInputBlocked())) {
            applyDragDelta(mid.x - lastMidX, mid.y - lastMidY);
          }
          lastMidX = mid.x;
          lastMidY = mid.y;
        }
      }
      e.preventDefault();
    }, { passive: false });

    function handleTouchEnd(e) {
      if (e.touches.length === 0) {
        touchMode = "none";
        lastPinchDist = 0;
      } else if (e.touches.length === 1) {
        if (!canOneFingerCamera()) {
          touchMode = "none";
        } else {
          // Réancrage propre 2 -> 1 doigt sans saut de caméra
          touchMode = "drag";
          lastTouchX = e.touches[0].clientX;
          lastTouchY = e.touches[0].clientY;
        }
        lastPinchDist = 0;
      }
    }

    canvas.addEventListener("touchend", handleTouchEnd, { passive: true });
    canvas.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    // Empêcher le zoom natif Safari iOS (geste pinch page)
    ["gesturestart", "gesturechange", "gestureend"].forEach((evtName) => {
      document.addEventListener(evtName, (e) => e.preventDefault(), { passive: false });
    });

    return camera;
  };
})();
