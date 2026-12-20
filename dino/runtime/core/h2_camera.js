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

  function normalizeInvertDragMode(mode, legacyInvertDrag) {
    if (mode === "both" || mode === "x" || mode === "y" || mode === "none") return mode;
    return legacyInvertDrag ? "both" : "none";
  }

  window.createH2Camera = function createH2Camera(canvas, camCfg, onCameraChange) {
    const isMobile = isMobileDevice();
    const defaults = Object.assign({
      position: [0.0, 0.6, 0.0],
      yawDeg: 0.0,
      pitchDeg: 0.0,
      fov: 75.0,
      fovMin: 15.0,
      fovMax: 132.0,
      sensitivity: 1.0,
      invertDrag: false,
      invertDragMode: null,
      portraitFov: null,
      portraitPitchDeg: null,
      portraitPosition: null,
      lockEyeToCenter: false,
      zoomFovOnly: true
    }, camCfg || {});
    let _invertDragMode = normalizeInvertDragMode(defaults.invertDragMode, defaults.invertDrag);

    const centerPosition = defaults.position.slice(0, 3);
    const topPivot = [0.0, 0.5, 0.0];
    const TOP_ORBIT_DISTANCE = 3.6;
    const TOP_DEFAULT_YAW_DEG = 0.0;
    const TOP_DEFAULT_PITCH_DEG = -60.0;
    const TOP_DEFAULT_FOV = 68.0;
    const fovMin = Math.max(8.0, Math.min(15.0, Number(defaults.fovMin) || 15.0));
    const fovMax = 132.0;

    function isPortraitViewport() {
      let rectW = 0;
      let rectH = 0;
      try {
        if (canvas && typeof canvas.getBoundingClientRect === "function") {
          const r = canvas.getBoundingClientRect();
          rectW = Number(r && r.width) || 0;
          rectH = Number(r && r.height) || 0;
        }
        if ((!rectW || !rectH) && typeof window !== "undefined") {
          rectW = Number(window.innerWidth) || 0;
          rectH = Number(window.innerHeight) || 0;
        }
      } catch (_) {}
      return rectW > 0 && rectH > rectW * 1.15;
    }

    function resolveFramingForOrientation(portrait) {
      const basePos = [
        Number(centerPosition[0]) || 0.0,
        Number(centerPosition[1]) || 0.0,
        Number(centerPosition[2]) || 0.0
      ];
      let position = basePos;
      let pitchDeg = window.H2Math.clamp(Number(defaults.pitchDeg) || 0.0, -85.0, 85.0);
      let fov = window.H2Math.clamp(Number(defaults.fov) || 75.0, fovMin, fovMax);
      if (portrait) {
        if (defaults.portraitFov !== null && Number.isFinite(Number(defaults.portraitFov))) {
          fov = window.H2Math.clamp(Number(defaults.portraitFov), fovMin, fovMax);
        } else if (isMobile) {
          fov = window.H2Math.clamp(Math.max(fov, 102.0), fovMin, fovMax);
        }
        if (defaults.portraitPitchDeg !== null && Number.isFinite(Number(defaults.portraitPitchDeg))) {
          pitchDeg = window.H2Math.clamp(Number(defaults.portraitPitchDeg), -85.0, 85.0);
        }
        if (Array.isArray(defaults.portraitPosition) && defaults.portraitPosition.length >= 3) {
          position = [
            Number(defaults.portraitPosition[0]) || 0.0,
            Number(defaults.portraitPosition[1]) || 0.0,
            Number(defaults.portraitPosition[2]) || 0.0
          ];
        }
      }
      return { position, pitchDeg, fov };
    }

    function resolveInitialFraming() {
      return resolveFramingForOrientation(isPortraitViewport());
    }

    let lastPortrait = isPortraitViewport();
    const initFraming = resolveFramingForOrientation(lastPortrait);

    function syncOrientationFraming(forcedPortrait) {
      const nextPortrait = typeof forcedPortrait === "boolean" ? forcedPortrait : isPortraitViewport();
      if (nextPortrait === lastPortrait) return;
      const prevFraming = resolveFramingForOrientation(lastPortrait);
      const nextFraming = resolveFramingForOrientation(nextPortrait);
      lastPortrait = nextPortrait;
      if (camera.viewMode === "top") return;
      camera.targetFov = window.H2Math.clamp(camera.targetFov + (nextFraming.fov - prevFraming.fov), camera.fovMin, camera.fovMax);
      camera.targetPitchDeg = window.H2Math.clamp(camera.targetPitchDeg + (nextFraming.pitchDeg - prevFraming.pitchDeg), -85.0, 85.0);
      camera.targetPivot[0] += nextFraming.position[0] - prevFraming.position[0];
      camera.targetPivot[1] += nextFraming.position[1] - prevFraming.position[1];
      camera.targetPivot[2] += nextFraming.position[2] - prevFraming.position[2];
      if (roomBounds) {
        const curTarget = getTargetEye();
        setClampedTargetEye(curTarget[0], curTarget[1], curTarget[2]);
      }
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }
    let roomBounds = null;

    function computeRoomRoofY(x, bounds) {
      const w2 = bounds.w2;
      const pX = bounds.peakX;
      const pY = bounds.peakY;
      if (x <= pX) {
        const t = window.H2Math.clamp((x + w2) / Math.max(0.05, pX + w2), 0.0, 1.0);
        return bounds.hJar + (pY - bounds.hJar) * t;
      }
      const t = window.H2Math.clamp((x - pX) / Math.max(0.05, w2 - pX), 0.0, 1.0);
      return pY + (bounds.hCour - pY) * t;
    }

    function clampPointToRoom(pt) {
      const p = Array.isArray(pt) ? pt : [0.0, 0.6, 0.0];
      const x = Number(p[0]) || 0.0;
      const y = Number(p[1]) || 0.0;
      const z = Number(p[2]) || 0.0;
      if (!roomBounds) {
        return [
          window.H2Math.clamp(x, -3.2, 3.2),
          window.H2Math.clamp(y, 0.05, 2.8),
          window.H2Math.clamp(z, -3.2, 3.2)
        ];
      }
      const cx = window.H2Math.clamp(x, roomBounds.minX, roomBounds.maxX);
      const cz = window.H2Math.clamp(z, roomBounds.minZ, roomBounds.maxZ);
      const roofY = computeRoomRoofY(cx, roomBounds);
      const maxY = Math.max(roomBounds.minY + 0.1, roofY - roomBounds.ceilMargin);
      const cy = window.H2Math.clamp(y, roomBounds.minY, maxY);
      return [cx, cy, cz];
    }

    const camera = {
      isMobile,
      centerPosition: centerPosition.slice(0, 3),
      position: initFraming.position.slice(0, 3),
      viewMode: "center",
      orbitDistance: 0.0,
      targetOrbitDistance: 0.0,
      pivot: initFraming.position.slice(0, 3),
      targetPivot: initFraming.position.slice(0, 3),
      rigOffset: [0.0, 0.0, 0.0],
      rigRollDeg: 0.0,
      altOffset: [0.0, 0.0, 0.0],
      targetAltOffset: [0.0, 0.0, 0.0],
      altWalkSpeed: 0.78,
      resolveAltTarget: null,
      getDefaultAltPivot: null,
      linkUpackEye: false,
      lockEyeToCenter: Boolean(defaults.lockEyeToCenter),
      zoomFovOnly: Boolean(defaults.zoomFovOnly),
      _firemojiCenterLock: false,
      isEyeLockedToCenter: null,
      yawDeg: Number(defaults.yawDeg) || 0.0,
      pitchDeg: initFraming.pitchDeg,
      targetYawDeg: Number(defaults.yawDeg) || 0.0,
      targetPitchDeg: initFraming.pitchDeg,
      fovMin,
      fovMax,
      fov: initFraming.fov,
      targetFov: initFraming.fov,
      sensitivity: isMobile ? 2.5 : (Number(defaults.sensitivity) || 1.0),
      smooth: 1.0,
      activeCameraMode: "center",
      smoothByMode: {
        center: 1.0,
        free: 1.0,
        drone: 1.3,
        drone_tps: 1.3,
        drone_crea: 1.3,
        drone_look: 1.3,
        octopus_drone: 1.0,
        octopus_drone_tps: 1.0,
        octopus_drone_crea: 1.0,
        octopus_drone_look: 1.0,
        tache_topdown: 0.75
      },
      getSmoothForMode(mode) {
        const k = String(mode || camera.activeCameraMode || "center");
        const v = camera.smoothByMode && typeof camera.smoothByMode[k] === "number"
          ? camera.smoothByMode[k]
          : camera.smooth;
        return window.H2Math.clamp(Number.isFinite(v) ? v : 1.0, 0.0, 1.5);
      },
      setSmoothForMode(mode, value) {
        const k = String(mode || camera.activeCameraMode || "center");
        const v = window.H2Math.clamp(Number(value), 0.0, 1.5);
        if (!Number.isFinite(v)) return;
        if (!camera.smoothByMode || typeof camera.smoothByMode !== "object") {
          camera.smoothByMode = {
            center: 1.0,
            free: 1.0,
            drone: 1.3,
            drone_tps: 1.3,
            drone_crea: 1.3,
            drone_look: 1.3,
            octopus_drone: 1.0,
            octopus_drone_tps: 1.0,
            octopus_drone_crea: 1.0,
            octopus_drone_look: 1.0,
            tache_topdown: 0.75
          };
        }
        camera.smoothByMode[k] = v;
        if (k === (camera.activeCameraMode || "center")) {
          camera.smooth = v;
        }
      },
      setCameraModeKey(mode) {
        const validModes = [
          "free", "drone", "drone_tps", "drone_crea", "drone_look",
          "octopus_drone", "octopus_drone_tps", "octopus_drone_crea", "octopus_drone_look",
          "tache_topdown"
        ];
        const k = validModes.indexOf(mode) >= 0 ? mode : "center";
        camera.activeCameraMode = k;
        camera.smooth = camera.getSmoothForMode(k);
        if (typeof camera._onModeSmoothChange === "function") {
          camera._onModeSmoothChange(k, camera.smooth);
        }
      },
      get invertDragMode() {
        return _invertDragMode;
      },
      set invertDragMode(v) {
        _invertDragMode = normalizeInvertDragMode(v, false);
      },
      get invertDrag() {
        return _invertDragMode === "both";
      },
      set invertDrag(v) {
        _invertDragMode = v ? "both" : "none";
      },
      setInvertDragMode(mode) {
        _invertDragMode = normalizeInvertDragMode(mode, false);
      },
      aspect: 1.0,
      swayPos: [0.0, 0.0, 0.0],
      swayYawDeg: 0.0,
      swayPitchDeg: 0.0,
      swayRollDeg: 0.0,
      resetRig() {
        camera.rigOffset[0] = 0.0;
        camera.rigOffset[1] = 0.0;
        camera.rigOffset[2] = 0.0;
        camera.rigRollDeg = 0.0;
      },
      resetAltOffset(immediate) {
        camera.targetAltOffset[0] = 0.0;
        camera.targetAltOffset[1] = 0.0;
        camera.targetAltOffset[2] = 0.0;
        const baseFov = resolveFramingForOrientation(lastPortrait).fov;
        if (camera.targetFov > baseFov) {
          camera.targetFov = baseFov;
          if (immediate) camera.fov = baseFov;
        }
        if (immediate) {
          camera.altOffset[0] = 0.0;
          camera.altOffset[1] = 0.0;
          camera.altOffset[2] = 0.0;
          camera.position[0] = camera.pivot[0] + (camera.rigOffset[0] || 0.0);
          camera.position[1] = camera.pivot[1] + (camera.rigOffset[1] || 0.0);
          camera.position[2] = camera.pivot[2] + (camera.rigOffset[2] || 0.0);
        }
        syncAltHud();
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      clampPointToRoom,
      setRoomBounds(roomCfg) {
        if (!roomCfg || typeof roomCfg !== "object") {
          roomBounds = null;
          return;
        }
        const s = Number(roomCfg.scale) || 0.001;
        const w2 = ((Number(roomCfg.width) || 2400.0) * 0.5) * s;
        const d2 = ((Number(roomCfg.depth) || 2624.0) * 0.5) * s;
        const hCour = (Number(roomCfg.heightCour) || 1072.0) * s;
        const hJar = (Number(roomCfg.heightJar) || 784.0) * s;
        const peakX = (Number(roomCfg.peakX) || 252.0) * s;
        const peakY = (Number(roomCfg.peakY) || 1452.0) * s;
        const wallMargin = 0.14;
        roomBounds = {
          w2,
          d2,
          hCour,
          hJar,
          peakX,
          peakY,
          minX: Math.min(-0.1, -w2 + wallMargin),
          maxX: Math.max(0.1, w2 - wallMargin),
          minZ: Math.min(-0.1, -d2 + wallMargin),
          maxZ: Math.max(0.1, d2 - wallMargin),
          minY: 0.14,
          ceilMargin: 0.12
        };
        const curTarget = getTargetEye();
        setClampedTargetEye(curTarget[0], curTarget[1], curTarget[2]);
      },
      getRenderEye() {
        if (camera.linkUpackEye && camera.viewMode !== "top") {
          return [
            camera.position[0] + (camera.swayPos[0] || 0.0),
            camera.position[1] + (camera.swayPos[1] || 0.0),
            camera.position[2] + (camera.swayPos[2] || 0.0)
          ];
        }
        return centerPosition.slice(0, 3);
      },
      resetSway() {
        camera.swayPos[0] = 0.0;
        camera.swayPos[1] = 0.0;
        camera.swayPos[2] = 0.0;
        camera.swayYawDeg = 0.0;
        camera.swayPitchDeg = 0.0;
        camera.swayRollDeg = 0.0;
      },
      getEffectivePose() {
        if (camera._poseOverride && camera.viewMode !== "top") {
          const ov = camera._poseOverride;
          return {
            position: [ov.position[0], ov.position[1], ov.position[2]],
            direction: [ov.direction[0], ov.direction[1], ov.direction[2]],
            up: [ov.up[0], ov.up[1], ov.up[2]]
          };
        }
        const px = camera.position[0] + (camera.swayPos[0] || 0.0);
        const py = camera.position[1] + (camera.swayPos[1] || 0.0);
        const pz = camera.position[2] + (camera.swayPos[2] || 0.0);
        const effYaw = camera.yawDeg + (camera.swayYawDeg || 0.0);
        const effPitch = window.H2Math.clamp(camera.pitchDeg + (camera.swayPitchDeg || 0.0), -88.0, 88.0);
        const y = window.H2Math.degToRad(effYaw);
        const p = window.H2Math.degToRad(effPitch);
        const dx = -Math.sin(y) * Math.cos(p);
        const dy = Math.sin(p);
        const dz = -Math.cos(y) * Math.cos(p);
        const rollDeg = (camera.viewMode === "top" ? 0.0 : (Number(camera.rigRollDeg) || 0.0)) + (Number(camera.swayRollDeg) || 0.0);
        let ux = 0.0;
        let uy = 1.0;
        let uz = 0.0;
        if (Math.abs(rollDeg) > 1e-5) {
          // Base up/right orthogonale autour de direction = cross(dir, worldUp)
          let rx = -dz;
          let ry = 0.0;
          let rz = dx;
          let rLen = Math.hypot(rx, ry, rz);
          if (rLen < 1e-5) {
            rx = 1.0;
            ry = 0.0;
            rz = 0.0;
            rLen = 1.0;
          }
          rx /= rLen;
          ry /= rLen;
          rz /= rLen;
          const u0x = ry * dz - rz * dy;
          const u0y = rz * dx - rx * dz;
          const u0z = rx * dy - ry * dx;
          const rr = window.H2Math.degToRad(rollDeg);
          const cr = Math.cos(rr);
          const sr = Math.sin(rr);
          ux = cr * u0x + sr * rx;
          uy = cr * u0y + sr * ry;
          uz = cr * u0z + sr * rz;
          const uLen = Math.hypot(ux, uy, uz) || 1.0;
          ux /= uLen;
          uy /= uLen;
          uz /= uLen;
        }
        return {
          position: [px, py, pz],
          direction: [dx, dy, dz],
          up: [ux, uy, uz]
        };
      },
      isInputBlocked() {
        return false;
      },
      isWheelBlocked() {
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
        twoFingerAltActive = false;
        twoFingerPendingTarget = null;
        if (canvas && canvas.classList) {
          canvas.classList.remove("is-dragging");
          if (!altKeyDown && !ctrlKeyDown) canvas.classList.remove("is-alt-walk");
        }
        syncAltHud();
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
        camera.targetAltOffset[0] = 0.0;
        camera.targetAltOffset[1] = 0.0;
        camera.targetAltOffset[2] = 0.0;
        camera.targetYawDeg = TOP_DEFAULT_YAW_DEG;
        camera.targetPitchDeg = TOP_DEFAULT_PITCH_DEG;
        camera.targetFov = window.H2Math.clamp(TOP_DEFAULT_FOV, camera.fovMin, camera.fovMax);
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      focusPoint(worldPos, opts) {
        if (!Array.isArray(worldPos) || worldPos.length < 3) return false;
        const o = opts || {};
        if (camera.viewMode === "top") {
          camera.viewMode = "center";
          camera.targetOrbitDistance = 0.0;
          camera.targetPivot[0] = centerPosition[0];
          camera.targetPivot[1] = centerPosition[1];
          camera.targetPivot[2] = centerPosition[2];
        }
        const eyeX = camera.targetPivot[0] + (camera.rigOffset[0] || 0.0) + (camera.targetAltOffset[0] || 0.0);
        const eyeY = camera.targetPivot[1] + (camera.rigOffset[1] || 0.0) + (camera.targetAltOffset[1] || 0.0);
        const eyeZ = camera.targetPivot[2] + (camera.rigOffset[2] || 0.0) + (camera.targetAltOffset[2] || 0.0);
        const dx = worldPos[0] - eyeX;
        const dy = worldPos[1] - eyeY;
        const dz = worldPos[2] - eyeZ;
        const horiz = Math.hypot(dx, dz);
        if (horiz < 1e-6 && Math.abs(dy) < 1e-6) return false;
        const desiredYawDeg = Math.atan2(-dx, -dz) * (180.0 / Math.PI);
        const desiredPitchDeg = Math.atan2(dy, horiz) * (180.0 / Math.PI);
        const deltaYaw = ((((desiredYawDeg - camera.yawDeg) % 360.0) + 540.0) % 360.0) - 180.0;
        camera.targetYawDeg = camera.yawDeg + deltaYaw;
        camera.targetPitchDeg = window.H2Math.clamp(desiredPitchDeg, -85.0, 85.0);
        if (typeof o.fov === "number" && Number.isFinite(o.fov)) {
          camera.targetFov = window.H2Math.clamp(o.fov, camera.fovMin, camera.fovMax);
        }
        if (typeof onCameraChange === "function") onCameraChange(camera);
        return true;
      },
      moveToPose(targetEye, lookAtPos, opts) {
        if (!Array.isArray(targetEye) || targetEye.length < 3) return false;
        const o = opts || {};
        if (camera.viewMode === "top") {
          camera.viewMode = "center";
          camera.targetOrbitDistance = 0.0;
          camera.targetPivot[0] = centerPosition[0];
          camera.targetPivot[1] = centerPosition[1];
          camera.targetPivot[2] = centerPosition[2];
        }
        const clampedEye = clampPointToRoom(targetEye);
        setClampedTargetEye(clampedEye[0], clampedEye[1], clampedEye[2]);
        if (Array.isArray(lookAtPos) && lookAtPos.length >= 3) {
          const dx = lookAtPos[0] - clampedEye[0];
          const dy = lookAtPos[1] - clampedEye[1];
          const dz = lookAtPos[2] - clampedEye[2];
          const horiz = Math.hypot(dx, dz);
          if (horiz >= 1e-6 || Math.abs(dy) >= 1e-6) {
            const desiredYawDeg = Math.atan2(-dx, -dz) * (180.0 / Math.PI);
            const desiredPitchDeg = Math.atan2(dy, horiz) * (180.0 / Math.PI);
            const deltaYaw = ((((desiredYawDeg - camera.yawDeg) % 360.0) + 540.0) % 360.0) - 180.0;
            camera.targetYawDeg = camera.yawDeg + deltaYaw;
            camera.targetPitchDeg = window.H2Math.clamp(desiredPitchDeg, -85.0, 85.0);
          }
        }
        if (typeof o.fov === "number" && Number.isFinite(o.fov)) {
          camera.targetFov = window.H2Math.clamp(o.fov, camera.fovMin, camera.fovMax);
        }
        syncAltHud();
        if (typeof onCameraChange === "function") onCameraChange(camera);
        return true;
      },
      snapEyeToCenter(nextCenterPos) {
        if (Array.isArray(nextCenterPos) && nextCenterPos.length >= 3) {
          const cx = Number(nextCenterPos[0]) || 0.0;
          const cy = Number(nextCenterPos[1]) || 0.0;
          const cz = Number(nextCenterPos[2]) || 0.0;
          centerPosition[0] = cx;
          centerPosition[1] = cy;
          centerPosition[2] = cz;
          camera.centerPosition[0] = cx;
          camera.centerPosition[1] = cy;
          camera.centerPosition[2] = cz;
        }
        camera.viewMode = "center";
        camera.orbitDistance = 0.0;
        camera.targetOrbitDistance = 0.0;
        camera.resetRig();
        camera.resetSway();
        camera.altOffset[0] = 0.0;
        camera.altOffset[1] = 0.0;
        camera.altOffset[2] = 0.0;
        camera.targetAltOffset[0] = 0.0;
        camera.targetAltOffset[1] = 0.0;
        camera.targetAltOffset[2] = 0.0;
        camera.pivot[0] = centerPosition[0];
        camera.pivot[1] = centerPosition[1];
        camera.pivot[2] = centerPosition[2];
        camera.targetPivot[0] = centerPosition[0];
        camera.targetPivot[1] = centerPosition[1];
        camera.targetPivot[2] = centerPosition[2];
        camera.position[0] = centerPosition[0];
        camera.position[1] = centerPosition[1];
        camera.position[2] = centerPosition[2];
        syncAltHud();
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      applyScenarioCamera(camCfg, immediate) {
        const cfg = camCfg && typeof camCfg === "object" ? camCfg : {};
        if (Array.isArray(cfg.position) && cfg.position.length >= 3) {
          defaults.position = [
            Number(cfg.position[0]) || 0.0,
            Number(cfg.position[1]) || 0.0,
            Number(cfg.position[2]) || 0.0
          ];
        }
        if (typeof cfg.yawDeg === "number" && Number.isFinite(cfg.yawDeg)) defaults.yawDeg = cfg.yawDeg;
        if (typeof cfg.pitchDeg === "number" && Number.isFinite(cfg.pitchDeg)) defaults.pitchDeg = cfg.pitchDeg;
        if (typeof cfg.fov === "number" && Number.isFinite(cfg.fov)) defaults.fov = cfg.fov;
        if (typeof cfg.portraitFov === "number" && Number.isFinite(cfg.portraitFov)) {
          defaults.portraitFov = cfg.portraitFov;
        } else if (cfg.portraitFov === null) {
          defaults.portraitFov = null;
        }
        defaults.lockEyeToCenter = Boolean(cfg.lockEyeToCenter);
        camera.lockEyeToCenter = defaults.lockEyeToCenter;
        camera.snapEyeToCenter(defaults.position);
        lastPortrait = isPortraitViewport();
        const framing = resolveFramingForOrientation(lastPortrait);
        camera.targetPivot[0] = framing.position[0];
        camera.targetPivot[1] = framing.position[1];
        camera.targetPivot[2] = framing.position[2];
        camera.pivot[0] = framing.position[0];
        camera.pivot[1] = framing.position[1];
        camera.pivot[2] = framing.position[2];
        camera.position[0] = framing.position[0];
        camera.position[1] = framing.position[1];
        camera.position[2] = framing.position[2];
        camera.targetYawDeg = Number(defaults.yawDeg) || 0.0;
        camera.targetPitchDeg = framing.pitchDeg;
        camera.targetFov = framing.fov;
        if (immediate !== false) {
          camera.yawDeg = camera.targetYawDeg;
          camera.pitchDeg = camera.targetPitchDeg;
          camera.fov = camera.targetFov;
        }
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      reset() {
        lastPortrait = isPortraitViewport();
        const framing = resolveFramingForOrientation(lastPortrait);
        camera.viewMode = "center";
        camera.targetOrbitDistance = 0.0;
        camera.targetPivot[0] = framing.position[0];
        camera.targetPivot[1] = framing.position[1];
        camera.targetPivot[2] = framing.position[2];
        camera.targetAltOffset[0] = 0.0;
        camera.targetAltOffset[1] = 0.0;
        camera.targetAltOffset[2] = 0.0;
        camera.targetYawDeg = Number(defaults.yawDeg) || 0.0;
        camera.targetPitchDeg = framing.pitchDeg;
        camera.targetFov = framing.fov;
        if (typeof onCameraChange === "function") onCameraChange(camera);
      },
      update(dt) {
        const curAspect = Number(camera.aspect);
        if (Number.isFinite(curAspect) && curAspect > 0.05) {
          if (!lastPortrait && curAspect < 0.869) {
            syncOrientationFraming(true);
          } else if (lastPortrait && curAspect > 1.05) {
            syncOrientationFraming(false);
          }
        }
        processAltWalkKeyboard(dt);
        const smVal = window.H2Math.clamp(Number.isFinite(Number(camera.smooth)) ? Number(camera.smooth) : 1.0, 0.0, 1.5);
        const dampRate = 28.0 * Math.exp(-2.65 * smVal) + 0.55;
        const t = 1.0 - Math.exp(-Math.max(0.001, dt) * dampRate);
        camera.yawDeg = window.H2Math.lerp(camera.yawDeg, camera.targetYawDeg, t);
        camera.pitchDeg = window.H2Math.lerp(camera.pitchDeg, camera.targetPitchDeg, t);
        camera.fov = window.H2Math.lerp(camera.fov, camera.targetFov, t);
        camera.orbitDistance = window.H2Math.lerp(camera.orbitDistance, camera.targetOrbitDistance, t);
        camera.pivot[0] = window.H2Math.lerp(camera.pivot[0], camera.targetPivot[0], t);
        camera.pivot[1] = window.H2Math.lerp(camera.pivot[1], camera.targetPivot[1], t);
        camera.pivot[2] = window.H2Math.lerp(camera.pivot[2], camera.targetPivot[2], t);
        camera.altOffset[0] = window.H2Math.lerp(camera.altOffset[0], camera.targetAltOffset[0], t);
        camera.altOffset[1] = window.H2Math.lerp(camera.altOffset[1], camera.targetAltOffset[1], t);
        camera.altOffset[2] = window.H2Math.lerp(camera.altOffset[2], camera.targetAltOffset[2], t);
        if (camera.orbitDistance > 0.0005) {
          const dir = camera.getLookDirection();
          camera.position[0] = camera.pivot[0] - dir[0] * camera.orbitDistance;
          camera.position[1] = camera.pivot[1] - dir[1] * camera.orbitDistance;
          camera.position[2] = camera.pivot[2] - dir[2] * camera.orbitDistance;
        } else {
          camera.position[0] = camera.pivot[0] + (camera.rigOffset[0] || 0.0) + (camera.altOffset[0] || 0.0);
          camera.position[1] = camera.pivot[1] + (camera.rigOffset[1] || 0.0) + (camera.altOffset[1] || 0.0);
          camera.position[2] = camera.pivot[2] + (camera.rigOffset[2] || 0.0) + (camera.altOffset[2] || 0.0);
        }
        syncAltHud();
      }
    };

    function applyDragDelta(dx, dy) {
      const h = Math.max(canvas.clientHeight || (typeof window !== "undefined" ? window.innerHeight : 0) || 600, 220);
      let refPx = h;
      if (isMobile) {
        const w = Math.max(canvas.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 0) || 600, 220);
        refPx = Math.max(Math.hypot(w, h) * 0.78, 420);
      }
      const degPerPx = (camera.fov / refPx) * camera.sensitivity;
      const mode = camera.invertDragMode;
      const dirX = (mode === "both" || mode === "x") ? -1.0 : 1.0;
      const dirY = (mode === "both" || mode === "y") ? -1.0 : 1.0;
      if (camera.viewMode === "top") {
        camera.targetYawDeg -= dx * degPerPx * dirX;
        camera.targetPitchDeg = window.H2Math.clamp(
          camera.targetPitchDeg + dy * degPerPx * dirY,
          -85.0,
          -10.0
        );
      } else {
        camera.targetYawDeg += dx * degPerPx * dirX;
        camera.targetPitchDeg = window.H2Math.clamp(
          camera.targetPitchDeg + dy * degPerPx * dirY,
          -85.0,
          85.0
        );
      }
    }

    // --- Souris & clavier Alt (cliquer-glisser G en Navigation, D en Action, Alt = déambulation 3D libre) ---
    let mouseDragging = false;
    let mouseDragButton = -1;
    let mouseDragMode = "rotate";
    let lastMouseX = 0;
    let lastMouseY = 0;
    let altOrbitPivot = [0.0, 0.6, -0.92];
    const ALT_ORBIT_RADIUS = 0.92;
    let altClickStartX = 0;
    let altClickStartY = 0;
    let altDragMoved = false;
    let pendingAltTarget = null;
    let altKeyDown = false;
    let ctrlKeyDown = false;
    let altHoverLabel = "";
    let twoFingerAltActive = false;
    let twoFingerStartMidX = 0;
    let twoFingerStartMidY = 0;
    let twoFingerStartDist = 0;
    let twoFingerMoved = false;
    let twoFingerPendingTarget = null;
    let lastTwoFingerTapAt = 0;
    const altWalkKeys = new Set();
    const ALT_WALK_CODES = new Set([
      "KeyW", "KeyS", "KeyA", "KeyD",
      "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
      "KeyE", "KeyC", "PageUp", "PageDown",
      "ShiftLeft", "ShiftRight"
    ]);
    let altHudEl = null;
    let altHudTextEl = null;
    let altHudResetBtn = null;
    let lastAltHudKey = "";

    function isEditableTarget(el) {
      if (!el) return false;
      const tag = String(el.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      return Boolean(el.isContentEditable);
    }

    function ensureAltHud() {
      if (altHudEl) return altHudEl;
      if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
        return null;
      }
      const existing = typeof document.getElementById === "function" ? document.getElementById("h2-alt-walk-hud") : null;
      if (existing) {
        altHudEl = existing;
        altHudTextEl = existing.querySelector(".h2-alt-walk-text");
        altHudResetBtn = existing.querySelector(".h2-alt-walk-reset");
        return altHudEl;
      }
      const el = document.createElement("div");
      el.id = "h2-alt-walk-hud";
      el.className = "h2-alt-walk-hud";
      el.setAttribute("aria-live", "polite");
      const span = document.createElement("span");
      span.className = "h2-alt-walk-text";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "h2-alt-walk-reset";
      btn.textContent = "Recentrer";
      btn.title = "Revenir au centre d'écoute (Alt + double-clic)";
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        camera.resetAltOffset(false);
      });
      el.appendChild(span);
      el.appendChild(btn);
      document.body.appendChild(el);
      altHudEl = el;
      altHudTextEl = span;
      altHudResetBtn = btn;
      return altHudEl;
    }

    function syncAltHud() {
      if (altHudEl) {
        altHudEl.classList.remove("is-visible", "is-alt-held");
        if (altHudResetBtn) altHudResetBtn.hidden = true;
      }
      lastAltHudKey = "";
    }

    function setAltHeld(flag) {
      const next = Boolean(flag);
      if (altKeyDown === next) return;
      altKeyDown = next;
      if (!next) {
        altWalkKeys.clear();
        altHoverLabel = "";
        if (canvas && canvas.classList && !ctrlKeyDown) canvas.classList.remove("is-alt-walk");
      } else if (canvas && canvas.classList && camera.viewMode !== "top") {
        canvas.classList.add("is-alt-walk");
      }
      syncAltHud();
    }

    function setCtrlHeld(flag) {
      const next = Boolean(flag);
      if (ctrlKeyDown === next) return;
      ctrlKeyDown = next;
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      if (next) {
        if (canvas && canvas.classList && !inAction && camera.viewMode !== "top") {
          canvas.classList.add("is-alt-walk");
        }
      } else {
        if (mouseDragging && mouseDragButton === 0 && mouseDragMode === "alt_pan_xy") {
          mouseDragMode = "rotate";
        }
        if (canvas && canvas.classList && !altKeyDown && !twoFingerAltActive && !(mouseDragging && mouseDragMode === "alt_pan_xy" && mouseDragButton === 2)) {
          canvas.classList.remove("is-alt-walk");
        }
      }
    }

    function processAltWalkKeyboard(dt) {
      if (!altKeyDown || altWalkKeys.size === 0 || camera.viewMode === "top") return;
      if (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) return;
      if (typeof camera.isCameraLocked === "function" && camera.isCameraLocked()) return;
      const fwdIn = (altWalkKeys.has("KeyW") || altWalkKeys.has("ArrowUp") ? 1.0 : 0.0) -
        (altWalkKeys.has("KeyS") || altWalkKeys.has("ArrowDown") ? 1.0 : 0.0);
      const rightIn = (altWalkKeys.has("KeyD") || altWalkKeys.has("ArrowRight") ? 1.0 : 0.0) -
        (altWalkKeys.has("KeyA") || altWalkKeys.has("ArrowLeft") ? 1.0 : 0.0);
      const upIn = (altWalkKeys.has("KeyE") || altWalkKeys.has("PageUp") ? 1.0 : 0.0) -
        (altWalkKeys.has("KeyC") || altWalkKeys.has("PageDown") ? 1.0 : 0.0);
      if (fwdIn === 0.0 && rightIn === 0.0 && upIn === 0.0) return;

      const yawRad = window.H2Math.degToRad(camera.targetYawDeg);
      const fwdX = -Math.sin(yawRad);
      const fwdZ = -Math.cos(yawRad);
      const rightX = Math.cos(yawRad);
      const rightZ = -Math.sin(yawRad);
      const mx = fwdX * fwdIn + rightX * rightIn;
      const my = upIn;
      const mz = fwdZ * fwdIn + rightZ * rightIn;
      const len = Math.hypot(mx, my, mz);
      if (len < 1e-5) return;

      const safeDt = window.H2Math.clamp(Number(dt) || 0.016, 0.001, 0.1);
      const fast = altWalkKeys.has("ShiftLeft") || altWalkKeys.has("ShiftRight");
      const speed = (Number(camera.altWalkSpeed) || 0.78) * (fast ? 1.8 : 1.0);
      const step = (speed * safeDt) / len;
      const eye = getTargetEye();
      setClampedTargetEye(eye[0] + mx * step, eye[1] + my * step, eye[2] + mz * step);
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }

    function getTargetLookDir() {
      const y = window.H2Math.degToRad(camera.targetYawDeg);
      const p = window.H2Math.degToRad(camera.targetPitchDeg);
      const cp = Math.cos(p);
      return [-Math.sin(y) * cp, Math.sin(p), -Math.cos(y) * cp];
    }

    function setClampedTargetEye(eyeX, eyeY, eyeZ) {
      const clamped = clampPointToRoom([eyeX, eyeY, eyeZ]);
      camera.targetAltOffset[0] = clamped[0] - (camera.targetPivot[0] + (camera.rigOffset[0] || 0.0));
      camera.targetAltOffset[1] = clamped[1] - (camera.targetPivot[1] + (camera.rigOffset[1] || 0.0));
      camera.targetAltOffset[2] = clamped[2] - (camera.targetPivot[2] + (camera.rigOffset[2] || 0.0));
      syncAltHud();
    }

    function getTargetEye() {
      return [
        camera.targetPivot[0] + (camera.rigOffset[0] || 0.0) + camera.targetAltOffset[0],
        camera.targetPivot[1] + (camera.rigOffset[1] || 0.0) + camera.targetAltOffset[1],
        camera.targetPivot[2] + (camera.rigOffset[2] || 0.0) + camera.targetAltOffset[2]
      ];
    }

    function applyAltPanXZ(dx, dy) {
      if (dx === 0 && dy === 0) return;
      const h = Math.max(canvas.clientHeight || window.innerHeight || 600, 220);
      const panScale = 2.6 / h;
      const yawRad = window.H2Math.degToRad(camera.targetYawDeg);
      const fwdX = -Math.sin(yawRad);
      const fwdZ = -Math.cos(yawRad);
      const rightX = Math.cos(yawRad);
      const rightZ = -Math.sin(yawRad);
      const eye = getTargetEye();
      setClampedTargetEye(
        eye[0] + (-dx * rightX + dy * fwdX) * panScale,
        eye[1],
        eye[2] + (-dx * rightZ + dy * fwdZ) * panScale
      );
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }

    function applyAltPanXY(dx, dy) {
      if (dx === 0 && dy === 0) return;
      const h = Math.max(canvas.clientHeight || window.innerHeight || 600, 220);
      const panScale = 2.4 / h;
      const yawRad = window.H2Math.degToRad(camera.targetYawDeg);
      const rightX = Math.cos(yawRad);
      const rightZ = -Math.sin(yawRad);
      const eye = getTargetEye();
      setClampedTargetEye(
        eye[0] + (-dx * rightX) * panScale,
        eye[1] + dy * panScale,
        eye[2] + (-dx * rightZ) * panScale
      );
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }

    function applyAltDolly(dollyMeters) {
      if (!Number.isFinite(dollyMeters) || Math.abs(dollyMeters) < 1e-8) return;
      const baseFov = resolveFramingForOrientation(lastPortrait).fov;
      const maxOverflowFov = Math.min(camera.fovMax, 112.0);
      let remainingMeters = dollyMeters;
      if (remainingMeters > 0 && camera.targetFov > baseFov + 0.25) {
        const excessDeg = camera.targetFov - baseFov;
        const maxTightenMeters = excessDeg / 42.0;
        if (remainingMeters <= maxTightenMeters) {
          camera.targetFov = window.H2Math.clamp(camera.targetFov - remainingMeters * 42.0, baseFov, camera.fovMax);
          if (typeof onCameraChange === "function") onCameraChange(camera);
          return;
        }
        camera.targetFov = baseFov;
        remainingMeters -= maxTightenMeters;
      }
      const dir = getTargetLookDir();
      const eyeBefore = getTargetEye();
      const rawX = eyeBefore[0] + dir[0] * remainingMeters;
      const rawY = eyeBefore[1] + dir[1] * remainingMeters;
      const rawZ = eyeBefore[2] + dir[2] * remainingMeters;
      if (remainingMeters < 0 && roomBounds) {
        const clampedRaw = clampPointToRoom([rawX, rawY, rawZ]);
        const clampErr = Math.hypot(clampedRaw[0] - rawX, clampedRaw[1] - rawY, clampedRaw[2] - rawZ);
        if (clampErr > 1e-4) {
          let lo = 0.0;
          let hi = 1.0;
          for (let it = 0; it < 8; it++) {
            const mid = (lo + hi) * 0.5;
            const tx = eyeBefore[0] + dir[0] * remainingMeters * mid;
            const ty = eyeBefore[1] + dir[1] * remainingMeters * mid;
            const tz = eyeBefore[2] + dir[2] * remainingMeters * mid;
            const tc = clampPointToRoom([tx, ty, tz]);
            const tErr = Math.hypot(tc[0] - tx, tc[1] - ty, tc[2] - tz);
            if (tErr <= 1e-4) lo = mid;
            else hi = mid;
          }
          setClampedTargetEye(
            eyeBefore[0] + dir[0] * remainingMeters * lo,
            eyeBefore[1] + dir[1] * remainingMeters * lo,
            eyeBefore[2] + dir[2] * remainingMeters * lo
          );
          const blocked = Math.abs(remainingMeters) * (1.0 - lo);
          camera.targetFov = window.H2Math.clamp(camera.targetFov + blocked * 42.0, camera.fovMin, maxOverflowFov);
        } else {
          setClampedTargetEye(rawX, rawY, rawZ);
        }
      } else {
        setClampedTargetEye(rawX, rawY, rawZ);
      }
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }

    function resolveAltOrbitPivot(eye, dir, target) {
      if (target && Array.isArray(target.pivot) && target.pivot.length >= 3) {
        const d = Math.hypot(eye[0] - target.pivot[0], eye[1] - target.pivot[1], eye[2] - target.pivot[2]);
        if (d >= 0.18) return target.pivot.slice(0, 3);
      }
      if (typeof camera.getDefaultAltPivot === "function") {
        const p = camera.getDefaultAltPivot();
        if (Array.isArray(p) && p.length >= 3) {
          const dx = p[0] - eye[0];
          const dy = p[1] - eye[1];
          const dz = p[2] - eye[2];
          const d = Math.hypot(dx, dy, dz);
          if (d >= 0.22 && d <= 2.2) {
            const dot = (dx * dir[0] + dy * dir[1] + dz * dir[2]) / d;
            if (dot > -0.25) return p.slice(0, 3);
          }
        }
      }
      return [
        eye[0] + dir[0] * ALT_ORBIT_RADIUS,
        eye[1] + dir[1] * ALT_ORBIT_RADIUS,
        eye[2] + dir[2] * ALT_ORBIT_RADIUS
      ];
    }

    function rotateVectorForOrbit(v, dYawRad, dPitchRad, newYawRad) {
      const cy = Math.cos(dYawRad);
      const sy = Math.sin(dYawRad);
      const x1 = v[0] * cy + v[2] * sy;
      const y1 = v[1];
      const z1 = -v[0] * sy + v[2] * cy;

      if (Math.abs(dPitchRad) < 1e-8) return [x1, y1, z1];
      const ax = Math.cos(newYawRad);
      const az = -Math.sin(newYawRad);
      const cp = Math.cos(dPitchRad);
      const sp = Math.sin(dPitchRad);
      const dot = ax * x1 + az * z1;
      const cx = -az * y1;
      const cyCross = az * x1 - ax * z1;
      const cz = ax * y1;
      const omc = 1.0 - cp;
      return [
        x1 * cp + cx * sp + ax * dot * omc,
        y1 * cp + cyCross * sp,
        z1 * cp + cz * sp + az * dot * omc
      ];
    }

    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    canvas.addEventListener("dblclick", (e) => {
      if (!e.altKey) return;
      if (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) return;
      e.preventDefault();
      camera.resetAltOffset(false);
    });

    canvas.addEventListener("mousedown", (e) => {
      if (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) return;
      if (typeof camera.isCameraLocked === "function" && camera.isCameraLocked()) return;
      if (e.altKey && (e.button === 0 || e.button === 2)) {
        e.preventDefault();
        setAltHeld(true);
        mouseDragging = true;
        mouseDragButton = e.button;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        altClickStartX = e.clientX;
        altClickStartY = e.clientY;
        altDragMoved = false;
        if (e.button === 0 && camera.viewMode !== "top") {
          mouseDragMode = "alt_pan_xz";
          pendingAltTarget = typeof camera.resolveAltTarget === "function"
            ? camera.resolveAltTarget(e.clientX, e.clientY, canvas)
            : null;
        } else {
          pendingAltTarget = null;
          mouseDragMode = "alt_pan";
        }
        canvas.classList.add("is-dragging");
        return;
      }
      if (e.button === 1 && camera.viewMode !== "top" && !isCenterEyeLocked()) {
        e.preventDefault();
        mouseDragging = true;
        mouseDragButton = 1;
        mouseDragMode = "alt_pan_xz";
        pendingAltTarget = null;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        canvas.classList.add("is-dragging");
        return;
      }
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      const centerLocked = isCenterEyeLocked();
      const isRightEquivalent = (e.button === 2) || (e.button === 0 && Boolean(e.ctrlKey || ctrlKeyDown));
      if (!inAction && !centerLocked && isRightEquivalent && camera.viewMode !== "top") {
        e.preventDefault();
        mouseDragging = true;
        mouseDragButton = e.button;
        mouseDragMode = "alt_pan_xy";
        pendingAltTarget = null;
        lastMouseX = e.clientX;
        lastMouseY = e.clientY;
        if (canvas && canvas.classList) {
          canvas.classList.add("is-dragging");
          canvas.classList.add("is-alt-walk");
        }
        return;
      }
      const isExpectedRotate = inAction ? isRightEquivalent : (e.button === 0 || (centerLocked && isRightEquivalent));
      if (!isExpectedRotate) return;
      if (isRightEquivalent) e.preventDefault();
      mouseDragging = true;
      mouseDragButton = e.button;
      mouseDragMode = "rotate";
      pendingAltTarget = null;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      canvas.classList.add("is-dragging");
    });

    window.addEventListener("mousemove", (e) => {
      if (!mouseDragging && altKeyDown && typeof camera.resolveAltTarget === "function") {
        const hover = camera.resolveAltTarget(e.clientX, e.clientY, canvas);
        const nextLabel = hover && hover.label ? String(hover.label) : "";
        if (nextLabel !== altHoverLabel) {
          altHoverLabel = nextLabel;
          syncAltHud();
        }
      }
      if (!mouseDragging) return;
      if (
        (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) ||
        (typeof camera.isCameraLocked === "function" && camera.isCameraLocked())
      ) {
        camera.cancelDrag();
        return;
      }
      if (mouseDragButton === 0 && camera.viewMode !== "top" && (mouseDragMode === "alt_pan_xy" || mouseDragMode === "rotate")) {
        const inActionNow = typeof camera.isActionMode === "function" && camera.isActionMode();
        if (!inActionNow && !isCenterEyeLocked() && typeof e.ctrlKey === "boolean") {
          const ctrlNow = Boolean(e.ctrlKey || ctrlKeyDown);
          const nextMode = ctrlNow ? "alt_pan_xy" : "rotate";
          if (mouseDragMode !== nextMode) {
            mouseDragMode = nextMode;
            if (canvas && canvas.classList) {
              if (ctrlNow) canvas.classList.add("is-alt-walk");
              else if (!altKeyDown) canvas.classList.remove("is-alt-walk");
            }
          }
        }
      }
      const dx = e.clientX - lastMouseX;
      const dy = e.clientY - lastMouseY;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      if (mouseDragMode === "alt_pan_xz") {
        if (Math.hypot(e.clientX - altClickStartX, e.clientY - altClickStartY) > 6) {
          altDragMoved = true;
        }
        applyAltPanXZ(dx, dy);
      } else if (mouseDragMode === "alt_pan_xy") {
        applyAltPanXY(dx, dy);
      } else if (mouseDragMode === "alt_orbit") {
        if (Math.hypot(e.clientX - altClickStartX, e.clientY - altClickStartY) > 6) {
          altDragMoved = true;
        }
        if (dx === 0 && dy === 0) return;
        const prevYaw = camera.targetYawDeg;
        const prevPitch = camera.targetPitchDeg;
        const eyeBefore = getTargetEye();
        applyDragDelta(dx, dy);
        const dYawRad = window.H2Math.degToRad(camera.targetYawDeg - prevYaw);
        const dPitchRad = window.H2Math.degToRad(camera.targetPitchDeg - prevPitch);
        const newYawRad = window.H2Math.degToRad(camera.targetYawDeg);
        const rel = [
          eyeBefore[0] - altOrbitPivot[0],
          eyeBefore[1] - altOrbitPivot[1],
          eyeBefore[2] - altOrbitPivot[2]
        ];
        const rotated = rotateVectorForOrbit(rel, dYawRad, dPitchRad, newYawRad);
        setClampedTargetEye(
          altOrbitPivot[0] + rotated[0],
          altOrbitPivot[1] + rotated[1],
          altOrbitPivot[2] + rotated[2]
        );
        if (typeof onCameraChange === "function") onCameraChange(camera);
      } else if (mouseDragMode === "alt_pan") {
        const h = Math.max(canvas.clientHeight || window.innerHeight || 600, 220);
        const panScale = 2.4 / h;
        const fwd = getTargetLookDir();
        let rx = -fwd[2];
        let rz = fwd[0];
        const rLen = Math.hypot(rx, rz);
        if (rLen > 1e-5) {
          rx /= rLen;
          rz /= rLen;
        } else {
          rx = 1.0;
          rz = 0.0;
        }
        const ux = -fwd[1] * rz;
        const uy = rz * fwd[0] - rx * fwd[2];
        const uz = rx * fwd[1];
        const eye = getTargetEye();
        setClampedTargetEye(
          eye[0] + (-dx * rx + dy * ux) * panScale,
          eye[1] + (dy * uy) * panScale,
          eye[2] + (-dx * rz + dy * uz) * panScale
        );
        if (typeof onCameraChange === "function") onCameraChange(camera);
      } else {
        applyDragDelta(dx, dy);
      }
    });

    window.addEventListener("mouseup", (e) => {
      if (mouseDragging && (e.button === mouseDragButton || mouseDragButton === -1)) {
        if (
          (mouseDragMode === "alt_pan_xz" || mouseDragMode === "alt_orbit") &&
          !altDragMoved &&
          pendingAltTarget &&
          Array.isArray(pendingAltTarget.standPos)
        ) {
          camera.moveToPose(
            pendingAltTarget.standPos,
            pendingAltTarget.lookAt || pendingAltTarget.pivot
          );
        }
        pendingAltTarget = null;
        mouseDragMode = "rotate";
        camera.cancelDrag();
      }
    });

    window.addEventListener("keydown", (e) => {
      if (e.code === "ControlLeft" || e.code === "ControlRight" || e.key === "Control") {
        setCtrlHeld(true);
        return;
      }
      if (typeof e.ctrlKey === "boolean" && e.ctrlKey !== ctrlKeyDown) {
        setCtrlHeld(e.ctrlKey);
      }
      if (e.code === "AltLeft" || e.code === "AltRight" || e.key === "Alt") {
        setAltHeld(true);
        return;
      }
      if (!e.altKey) {
        if (altKeyDown) setAltHeld(false);
        return;
      }
      setAltHeld(true);
      const activeEl = typeof document !== "undefined" ? document.activeElement : null;
      if (isEditableTarget(e.target) || isEditableTarget(activeEl)) return;
      if (camera.viewMode === "top") return;
      if (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) return;
      if (typeof camera.isCameraLocked === "function" && camera.isCameraLocked()) return;
      if (e.code && ALT_WALK_CODES.has(e.code)) {
        altWalkKeys.add(e.code);
        if (e.code !== "ShiftLeft" && e.code !== "ShiftRight" && typeof e.preventDefault === "function") {
          e.preventDefault();
        }
      }
    });

    window.addEventListener("keyup", (e) => {
      if (e.code === "ControlLeft" || e.code === "ControlRight" || e.key === "Control") {
        setCtrlHeld(false);
        return;
      }
      if (typeof e.ctrlKey === "boolean" && !e.ctrlKey && ctrlKeyDown) {
        setCtrlHeld(false);
      }
      if (e.code === "AltLeft" || e.code === "AltRight" || e.key === "Alt") {
        setAltHeld(false);
        return;
      }
      if (e.code) altWalkKeys.delete(e.code);
      if (!e.altKey && altKeyDown) {
        setAltHeld(false);
      }
    });

    window.addEventListener("blur", () => {
      pendingAltTarget = null;
      mouseDragMode = "rotate";
      setAltHeld(false);
      setCtrlHeld(false);
      camera.cancelDrag();
    });

    window.addEventListener("resize", () => syncOrientationFraming());
    window.addEventListener("orientationchange", () => {
      syncOrientationFraming();
      if (typeof setTimeout === "function") {
        setTimeout(() => syncOrientationFraming(), 180);
      }
    });

    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) {
          pendingAltTarget = null;
          setAltHeld(false);
          setCtrlHeld(false);
          camera.cancelDrag();
        }
      });
    }

    // --- Molette souris & pinch trackpad (Navigation ou Alt+Molette = dolly 3D avant/arrière, sauf si oeil verrouillé au centre 360° ou zoom optique FOV) ---
    canvas.addEventListener("wheel", (e) => {
      if (typeof camera.isWheelBlocked === "function" && camera.isWheelBlocked(e)) return;
      e.preventDefault();
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      const centerLocked = isCenterEyeLocked();
      const fovZoomOnly = Boolean(camera.zoomFovOnly);
      if (camera.viewMode !== "top" && (e.altKey || (!inAction && !centerLocked && !fovZoomOnly))) {
        const scale = e.ctrlKey ? 0.012 : 0.0028;
        applyAltDolly(-e.deltaY * scale);
        return;
      }
      const delta = e.deltaY * (e.ctrlKey ? 0.45 : 0.08);
      camera.targetFov = window.H2Math.clamp(camera.targetFov + delta, camera.fovMin, camera.fovMax);
      if (typeof onCameraChange === "function") onCameraChange(camera);
    }, { passive: false });

    // --- Tactile : Navigation (1 doigt = caméra, 2 doigts = déplacement 3D Alt) ; Action (2 doigts = centroïde caméra + pinch) ---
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

    function isCenterEyeLocked() {
      return Boolean(
        camera.lockEyeToCenter ||
        camera._firemojiCenterLock ||
        (typeof camera.isEyeLockedToCenter === "function" && camera.isEyeLockedToCenter())
      );
    }

    function canTwoFingerAlt() {
      if (isCenterEyeLocked() || camera.zoomFovOnly) return false;
      const inAction = typeof camera.isActionMode === "function" && camera.isActionMode();
      const blocked = typeof camera.isInputBlocked === "function" && camera.isInputBlocked();
      const locked = typeof camera.isCameraLocked === "function" && camera.isCameraLocked();
      return !inAction && !blocked && !locked && camera.viewMode !== "top";
    }

    function beginTwoFingerAlt(t0, t1) {
      const dist = getTouchDistance(t0, t1);
      const mid = getTouchMidpoint(t0, t1);
      touchMode = "twofinger_alt";
      twoFingerAltActive = true;
      lastPinchDist = dist;
      lastMidX = mid.x;
      lastMidY = mid.y;
      twoFingerStartMidX = mid.x;
      twoFingerStartMidY = mid.y;
      twoFingerStartDist = dist;
      twoFingerMoved = false;
      twoFingerPendingTarget = typeof camera.resolveAltTarget === "function"
        ? camera.resolveAltTarget(mid.x, mid.y, canvas)
        : null;
      if (twoFingerPendingTarget && twoFingerPendingTarget.label) {
        altHoverLabel = String(twoFingerPendingTarget.label);
      } else {
        altHoverLabel = "";
      }
      if (canvas && canvas.classList) canvas.classList.add("is-alt-walk");
      syncAltHud();
    }

    function finishTwoFingerAlt() {
      if (!twoFingerAltActive) return;
      twoFingerAltActive = false;
      altHoverLabel = "";
      if (canvas && canvas.classList && !altKeyDown && !ctrlKeyDown) {
        canvas.classList.remove("is-alt-walk");
      }
      if (!twoFingerMoved) {
        const now = Date.now();
        if (lastTwoFingerTapAt > 0 && now >= lastTwoFingerTapAt && (now - lastTwoFingerTapAt) <= 360) {
          lastTwoFingerTapAt = 0;
          camera.resetAltOffset(false);
        } else {
          lastTwoFingerTapAt = now;
          if (twoFingerPendingTarget && Array.isArray(twoFingerPendingTarget.standPos)) {
            camera.moveToPose(
              twoFingerPendingTarget.standPos,
              twoFingerPendingTarget.lookAt || twoFingerPendingTarget.pivot
            );
          }
        }
      }
      twoFingerPendingTarget = null;
      syncAltHud();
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
        if (canTwoFingerAlt()) {
          beginTwoFingerAlt(e.touches[0], e.touches[1]);
        } else {
          twoFingerAltActive = false;
          twoFingerPendingTarget = null;
          touchMode = "twofinger";
          lastPinchDist = getTouchDistance(e.touches[0], e.touches[1]);
          const mid = getTouchMidpoint(e.touches[0], e.touches[1]);
          lastMidX = mid.x;
          lastMidY = mid.y;
        }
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
        if (touchMode !== "twofinger" && touchMode !== "twofinger_alt") {
          if (canTwoFingerAlt()) {
            beginTwoFingerAlt(e.touches[0], e.touches[1]);
          } else {
            touchMode = "twofinger";
            lastPinchDist = dist;
            lastMidX = mid.x;
            lastMidY = mid.y;
          }
        } else if (touchMode === "twofinger_alt") {
          if (
            (typeof camera.isInputBlocked === "function" && camera.isInputBlocked()) ||
            (typeof camera.isCameraLocked === "function" && camera.isCameraLocked())
          ) {
            camera.cancelDrag();
            e.preventDefault();
            return;
          }
          if (
            Math.hypot(mid.x - twoFingerStartMidX, mid.y - twoFingerStartMidY) > 8 ||
            Math.abs(dist - twoFingerStartDist) > 10
          ) {
            twoFingerMoved = true;
          }
          applyAltPanXY(mid.x - lastMidX, mid.y - lastMidY);
          if (dist > 4 && lastPinchDist > 4) {
            const h = Math.max(canvas.clientHeight || window.innerHeight || 600, 220);
            const dolly = ((dist - lastPinchDist) / h) * 2.4;
            applyAltDolly(dolly);
          }
          lastPinchDist = dist;
          lastMidX = mid.x;
          lastMidY = mid.y;
        } else if (!(typeof camera.isInputBlocked === "function" && camera.isInputBlocked())) {
          if (camera._externalTwoFingerMove) {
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
            applyDragDelta(mid.x - lastMidX, mid.y - lastMidY);
            lastMidX = mid.x;
            lastMidY = mid.y;
          }
        }
      }
      e.preventDefault();
    }, { passive: false });

    function handleTouchEnd(e) {
      if (e.touches.length === 0) {
        finishTwoFingerAlt();
        touchMode = "none";
        lastPinchDist = 0;
      } else if (e.touches.length === 1) {
        if (twoFingerAltActive || touchMode === "twofinger_alt") {
          finishTwoFingerAlt();
          touchMode = "none";
        } else if (!canOneFingerCamera()) {
          touchMode = "none";
        } else {
          // Réancrage propre 2 -> 1 doigt sans saut de caméra (Mode Action / Vue du dessus)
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
