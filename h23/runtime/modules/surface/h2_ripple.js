// Moteur d'ondes sphériques 3D analytiques « ripple 360 » sur la SkySphere.
// Inspiré de CloudRippleRing (patch-319b) et ripple.gdshader (camproj), sans grille ni couture 360°.
(function () {
  const STORAGE_KEY = "h2_ripple360_params_v1";
  const MAX_RIPPLES = 6;

  const DEFAULT_PARAMS = {
    enabled: false,
    target: "skysphere",
    speed: 1.4,
    frequency: 28.0,
    width: 7.0,
    strength: 0.45,
    decay: 0.85,
    maxLife: 4.0,
    crestLight: 0.45,
    dragEmit: true,
    autoRipples: false,
    autoRate: 1.0
  };

  function normalizeTarget(val) {
    if (val === "upack" || val === "both" || val === "skysphere") return val;
    return "skysphere";
  }

  function clamp(val, minVal, maxVal) {
    return Math.max(minVal, Math.min(maxVal, val));
  }

  function loadStoredParams() {
    try {
      if (typeof localStorage === "undefined") return {};
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveStoredParams(params) {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
    } catch (_) {}
  }

  window.createH2Ripple = function createH2Ripple(renderer, initialCfg) {
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const stored = cfg.userMode ? {} : loadStoredParams();
    const params = Object.assign({}, DEFAULT_PARAMS, cfg, stored);
    params.enabled = Boolean(cfg.enabled);
    params.target = normalizeTarget(params.target);
    params.dragEmit = params.dragEmit !== false;
    params.autoRipples = Boolean(params.autoRipples);
    params.speed = clamp(Number(params.speed) || DEFAULT_PARAMS.speed, 0.2, 4.0);
    params.frequency = clamp(Number(params.frequency) || DEFAULT_PARAMS.frequency, 6.0, 60.0);
    params.width = clamp(Number(params.width) || DEFAULT_PARAMS.width, 2.0, 20.0);
    params.strength = clamp(Number(params.strength) || DEFAULT_PARAMS.strength, 0.05, 1.5);
    params.decay = clamp(Number(params.decay) || DEFAULT_PARAMS.decay, 0.1, 3.0);
    params.maxLife = clamp(Number(params.maxLife) || DEFAULT_PARAMS.maxLife, 1.0, 8.0);
    params.crestLight = clamp(Number.isFinite(Number(params.crestLight)) ? Number(params.crestLight) : DEFAULT_PARAMS.crestLight, 0.0, 1.5);
    params.autoRate = clamp(Number(params.autoRate) || DEFAULT_PARAMS.autoRate, 0.2, 3.0);

    const ripples = [];
    let timelineRipples = [];
    let timelineTargetOverride = null;
    const ripplesVec4 = new Float32Array(MAX_RIPPLES * 4);
    const cfg1 = new Float32Array(4);
    const cfg2 = new Float32Array(4);

    let zeroSent = false;
    let dragCooldown = 0.0;
    let lastDragDir = null;
    let autoTimer = 0.0;

    function syncToRenderer() {
      if (!renderer || typeof renderer.setSkyRipples !== "function") return;
      const combined = [];
      for (let i = 0; i < timelineRipples.length && combined.length < MAX_RIPPLES; i++) {
        combined.push(timelineRipples[i]);
      }
      if (params.enabled) {
        for (let i = 0; i < ripples.length && combined.length < MAX_RIPPLES; i++) {
          combined.push(ripples[i]);
        }
      }
      const activeCount = combined.length;
      for (let i = 0; i < MAX_RIPPLES; i++) {
        const off = i * 4;
        if (i < activeCount) {
          const r = combined[i];
          ripplesVec4[off] = r.dx;
          ripplesVec4[off + 1] = r.dy;
          ripplesVec4[off + 2] = r.dz;
          ripplesVec4[off + 3] = r.age;
        } else {
          ripplesVec4[off] = 0.0;
          ripplesVec4[off + 1] = 0.0;
          ripplesVec4[off + 2] = -1.0;
          ripplesVec4[off + 3] = -1.0;
        }
      }
      cfg1[0] = params.speed;
      cfg1[1] = params.frequency;
      cfg1[2] = params.width;
      cfg1[3] = params.strength;

      cfg2[0] = params.decay;
      cfg2[1] = params.crestLight;
      cfg2[2] = params.maxLife;
      cfg2[3] = activeCount;

      const effectiveTarget = (timelineRipples.length > 0 && timelineTargetOverride)
        ? timelineTargetOverride
        : params.target;
      renderer.setSkyRipples(ripplesVec4, cfg1, cfg2, effectiveTarget);
    }

    function addRipple(dx, dy, dz) {
      if (!params.enabled) return;
      const len = Math.hypot(dx, dy, dz) || 1.0;
      if (ripples.length >= MAX_RIPPLES) {
        ripples.shift();
      }
      ripples.push({
        dx: dx / len,
        dy: dy / len,
        dz: dz / len,
        age: 0.0
      });
      zeroSent = false;
    }

    function worldDirToSkyDir(dx, dy, dz) {
      const skyYawDeg = renderer && renderer.state && typeof renderer.state.skyYawDeg === "number"
        ? renderer.state.skyYawDeg
        : 0.0;
      const yawRad = window.H2Math ? window.H2Math.degToRad(skyYawDeg) : (skyYawDeg * Math.PI) / 180.0;
      const c = Math.cos(yawRad);
      const s = Math.sin(yawRad);

      const lx = c * dx - s * dz;
      const ly = dy;
      const lz = s * dx + c * dz;
      const len = Math.hypot(lx, ly, lz) || 1.0;
      return [lx / len, ly / len, lz / len];
    }

    function screenToSkyDir(clientX, clientY, canvas, camera) {
      if (!canvas || !camera || !window.H2Math) return null;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width || window.innerWidth || 1);
      const h = Math.max(1, rect.height || window.innerHeight || 1);
      const ndcX = ((clientX - rect.left) / w) * 2.0 - 1.0;
      const ndcY = 1.0 - ((clientY - rect.top) / h) * 2.0;

      const ray = window.H2Math.rayFromNdc(ndcX, ndcY, camera);
      const dir = ray.dir;
      return worldDirToSkyDir(dir[0], dir[1], dir[2]);
    }

    function onPointerDown(clientX, clientY, canvas, camera) {
      if (!params.enabled) return;
      const d = screenToSkyDir(clientX, clientY, canvas, camera);
      if (!d) return;
      addRipple(d[0], d[1], d[2]);
      lastDragDir = d;
      dragCooldown = 0.0;
    }

    function onPointerMove(clientX, clientY, canvas, camera) {
      if (!params.enabled || !params.dragEmit) return;
      const d = screenToSkyDir(clientX, clientY, canvas, camera);
      if (!d) return;
      if (!lastDragDir) {
        addRipple(d[0], d[1], d[2]);
        lastDragDir = d;
        dragCooldown = 0.0;
        return;
      }
      const dot = clamp(
        d[0] * lastDragDir[0] + d[1] * lastDragDir[1] + d[2] * lastDragDir[2],
        -1.0,
        1.0
      );
      const angle = Math.acos(dot);
      if (dragCooldown >= 0.16 && angle >= 0.14) {
        addRipple(d[0], d[1], d[2]);
        lastDragDir = d;
        dragCooldown = 0.0;
      }
    }

    function onPointerUp() {
      lastDragDir = null;
      dragCooldown = 0.0;
    }

    function step(rawDt) {
      const dt = clamp(Number(rawDt) || 0.016, 0.001, 0.05);
      dragCooldown += dt;

      if (!params.enabled) {
        if (ripples.length > 0 || (timelineRipples.length === 0 && !zeroSent)) {
          ripples.length = 0;
          syncToRenderer();
          zeroSent = timelineRipples.length === 0;
        }
        return;
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].age += dt;
        if (ripples[i].age >= params.maxLife) {
          ripples.splice(i, 1);
        }
      }

      if (params.autoRipples) {
        autoTimer += dt * params.autoRate;
        if (autoTimer >= 1.2) {
          autoTimer = 0.0;
          const theta = Math.random() * Math.PI * 2.0;
          const y = Math.random() * 1.4 - 0.7;
          const r = Math.sqrt(Math.max(0.0, 1.0 - y * y));
          addRipple(r * Math.cos(theta), y, r * Math.sin(theta));
        }
      }

      if (ripples.length === 0 && timelineRipples.length === 0) {
        if (!zeroSent) {
          syncToRenderer();
          zeroSent = true;
        }
        return;
      }

      syncToRenderer();
      zeroSent = false;
    }

    function setTimelineRipples(list, targetOverride) {
      const next = [];
      const src = Array.isArray(list) ? list : [];
      for (let i = 0; i < src.length && next.length < MAX_RIPPLES; i++) {
        const item = src[i];
        if (!item) continue;
        const age = Number(item.age);
        if (!Number.isFinite(age) || age < 0 || age >= params.maxLife) continue;
        const dx = Number(item.dx) || 0;
        const dy = Number(item.dy) || 0;
        const dz = Number(item.dz) || 0;
        const len = Math.hypot(dx, dy, dz) || 1.0;
        next.push({
          dx: dx / len,
          dy: dy / len,
          dz: dz / len,
          age
        });
      }
      timelineRipples = next;
      timelineTargetOverride = targetOverride ? normalizeTarget(targetOverride) : null;
      if (timelineRipples.length > 0) {
        zeroSent = false;
      }
      syncToRenderer();
    }

    function clearTimelineRipples() {
      if (timelineRipples.length > 0 || timelineTargetOverride !== null) {
        timelineRipples = [];
        timelineTargetOverride = null;
        syncToRenderer();
      }
    }

    function pulse() {
      if (!params.enabled) return;
      for (let k = 0; k < 3; k++) {
        const theta = Math.random() * Math.PI * 2.0;
        const y = Math.random() * 1.1 - 0.55;
        const r = Math.sqrt(Math.max(0.0, 1.0 - y * y));
        addRipple(r * Math.cos(theta), y, r * Math.sin(theta));
      }
      syncToRenderer();
      zeroSent = false;
    }

    function reset() {
      ripples.length = 0;
      autoTimer = 0.0;
      syncToRenderer();
      zeroSent = true;
    }

    function setParam(key, value) {
      if (key === "enabled") {
        params.enabled = Boolean(value);
        if (!params.enabled) {
          ripples.length = 0;
          syncToRenderer();
          zeroSent = true;
        }
      } else if (key === "target") {
        params.target = normalizeTarget(value);
        syncToRenderer();
      } else if (key === "dragEmit") {
        params.dragEmit = Boolean(value);
      } else if (key === "autoRipples") {
        params.autoRipples = Boolean(value);
        if (params.autoRipples) autoTimer = 1.2;
      } else if (key === "speed") {
        params.speed = clamp(Number(value) || DEFAULT_PARAMS.speed, 0.2, 4.0);
      } else if (key === "frequency") {
        params.frequency = clamp(Number(value) || DEFAULT_PARAMS.frequency, 6.0, 60.0);
      } else if (key === "width") {
        params.width = clamp(Number(value) || DEFAULT_PARAMS.width, 2.0, 20.0);
      } else if (key === "strength") {
        params.strength = clamp(Number(value) || DEFAULT_PARAMS.strength, 0.05, 1.5);
      } else if (key === "decay") {
        params.decay = clamp(Number(value) || DEFAULT_PARAMS.decay, 0.1, 3.0);
      } else if (key === "maxLife") {
        params.maxLife = clamp(Number(value) || DEFAULT_PARAMS.maxLife, 1.0, 8.0);
      } else if (key === "crestLight") {
        params.crestLight = clamp(Number.isFinite(Number(value)) ? Number(value) : DEFAULT_PARAMS.crestLight, 0.0, 1.5);
      } else if (key === "autoRate") {
        params.autoRate = clamp(Number(value) || DEFAULT_PARAMS.autoRate, 0.2, 3.0);
      }
      saveStoredParams(params);
    }

    syncToRenderer();
    zeroSent = true;

    return {
      params,
      get activeCount() {
        return ripples.length;
      },
      step,
      pulse,
      reset,
      setParam,
      addRipple,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      syncToRenderer,
      worldDirToSkyDir,
      setTimelineRipples,
      clearTimelineRipples
    };
  };
})();
