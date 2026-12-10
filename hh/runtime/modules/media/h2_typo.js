// Effet Typo — « DINOSCOPIQUE ! La farandole des dinosaures »
// Animation d'apparition / farandole / disparition avec durée réglable (4s par défaut),
// réglages taille/X/Y par mur, sauvegarde/chargement JSON et mode one-shot pour l'export HTML User (« go »).
(function () {
  const STORAGE_KEY = "h2_typo_params_v4";
  const VERTICAL_WALLS = ["front", "back", "cour", "jar"];
  const CANVAS_W = 1024;
  const CANVAS_H = 480;
  const TARGET_ANIM_FPS = 30;
  const FRAME_INTERVAL = 1.0 / TARGET_ANIM_FPS;

  const DEFAULT_TITLE_TEXT = "DINOSCOPIQUE !";
  const DEFAULT_SUBTITLE_TEXT = "La farandole des dinosaures";

  const FONT_PRESETS = {
    fredoka: {
      id: "fredoka",
      label: "Dino Pop (Fredoka)",
      family: "'Fredoka', 'Arial Rounded MT Bold', 'Trebuchet MS', sans-serif",
      titleWeight: 700,
      subWeight: 600,
      titleSize: 84,
      subSize: 37,
      titleSpacing: 2.5,
      subSpacing: 1.0
    },
    bungee: {
      id: "bungee",
      label: "Jurassique (Bungee)",
      family: "'Bungee', 'Impact', 'Arial Black', sans-serif",
      titleWeight: 400,
      subWeight: 400,
      titleSize: 72,
      subSize: 27,
      titleSpacing: 2.5,
      subSpacing: 0.8
    },
    bangers: {
      id: "bangers",
      label: "Aventure BD (Bangers)",
      family: "'Bangers', 'Impact', 'Trebuchet MS', sans-serif",
      titleWeight: 400,
      subWeight: 400,
      titleSize: 97,
      subSize: 42,
      titleSpacing: 4.0,
      subSpacing: 1.5
    },
    luckiest: {
      id: "luckiest",
      label: "Farandole (Luckiest Guy)",
      family: "'Luckiest Guy', 'Marker Felt', 'Comic Sans MS', cursive",
      titleWeight: 400,
      subWeight: 400,
      titleSize: 77,
      subSize: 32,
      titleSpacing: 2.5,
      subSpacing: 1.0
    }
  };

  function makeDefaultWallLayouts() {
    return {
      front: { fontId: "fredoka", size: 1.0, posX: 0.12, posY: 0.17 },
      back: { fontId: "bungee", size: 1.0, posX: -0.08, posY: 0.17 },
      cour: { fontId: "bangers", size: 1.8, posX: 0.0, posY: 0.11 },
      jar: { fontId: "luckiest", size: 1.8, posX: 0.0, posY: 0.0 }
    };
  }

  const DEFAULT_PARAMS = {
    enabled: false,
    userOneShotOnGo: true,
    titleText: DEFAULT_TITLE_TEXT,
    subtitleText: DEFAULT_SUBTITLE_TEXT,
    fontId: "fredoka",
    duration: 4.0,
    wall: "all4", // "front" | "back" | "cour" | "jar" | "all4"
    opacity: 1.0,
    color: "#ffd84d"
  };

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function easeOutCubic(t) {
    const x = clamp(t, 0, 1);
    return 1 - Math.pow(1 - x, 3);
  }

  function easeInCubic(t) {
    const x = clamp(t, 0, 1);
    return x * x * x;
  }

  function easeOutBack(t) {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || "").trim());
    if (!m) return { r: 255, g: 216, b: 77 };
    const n = parseInt(m[1], 16);
    return {
      r: (n >> 16) & 255,
      g: (n >> 8) & 255,
      b: n & 255
    };
  }

  function rgbStr(r, g, b, a) {
    const cr = Math.round(clamp(r, 0, 255));
    const cg = Math.round(clamp(g, 0, 255));
    const cb = Math.round(clamp(b, 0, 255));
    if (typeof a === "number") return `rgba(${cr},${cg},${cb},${clamp(a, 0, 1).toFixed(3)})`;
    return `rgb(${cr},${cg},${cb})`;
  }

  function loadStored() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveStored(params) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(params));
    } catch (_) {}
  }

  function normalizeFontId(id) {
    const key = String(id || "").trim();
    return FONT_PRESETS[key] ? key : DEFAULT_PARAMS.fontId;
  }

  function normalizeWall(w) {
    const s = String(w || "").trim().toLowerCase();
    if (s === "front" || s === "back" || s === "cour" || s === "jar" || s === "all4") return s;
    return DEFAULT_PARAMS.wall;
  }

  function normalizeWallLayout(raw, fallback) {
    const base = fallback || { fontId: DEFAULT_PARAMS.fontId, size: 1.0, posX: 0.0, posY: 0.0 };
    const src = raw && typeof raw === "object" ? raw : {};
    return {
      fontId: normalizeFontId(src.fontId || base.fontId),
      size: clamp(Number.isFinite(Number(src.size)) ? Number(src.size) : base.size, 0.4, 1.8),
      posX: clamp(Number.isFinite(Number(src.posX)) ? Number(src.posX) : base.posX, -1.2, 1.2),
      posY: clamp(Number.isFinite(Number(src.posY)) ? Number(src.posY) : base.posY, -0.7, 0.85)
    };
  }

  function buildSingleWallQuad(side, layout, roomCfg) {
    const room = Object.assign({
      scale: 0.001,
      width: 2400.0,
      depth: 2624.0,
      heightCour: 1072.0,
      heightJar: 784.0
    }, roomCfg || {});
    const s = Number(room.scale) || 0.001;
    const w2 = (Number(room.width) || 2400.0) * 0.5 * s;
    const d2 = (Number(room.depth) || 2624.0) * 0.5 * s;
    const hCour = (Number(room.heightCour) || 1072.0) * s;
    const hJar = (Number(room.heightJar) || 784.0) * s;

    const aspect = CANVAS_W / CANVAS_H;
    const lay = normalizeWallLayout(layout);
    const baseW = 1.92 * lay.size;
    const ox = lay.posX;
    const oy = lay.posY;
    const inset = 0.018;

    let pts;
    if (side === "back") {
      const hw = Math.min(w2 - 0.04, baseW * 0.5);
      const hh = hw / aspect;
      const cx = -ox;
      const cy = 0.62 + oy;
      const z = d2 - inset;
      pts = [
        [cx + hw, cy + hh, z],
        [cx - hw, cy + hh, z],
        [cx - hw, cy - hh, z],
        [cx + hw, cy - hh, z]
      ];
    } else if (side === "cour") {
      const hw = Math.min(d2 - 0.06, baseW * 0.5);
      const hh = Math.min(hCour * 0.48, hw / aspect);
      const adjHw = hh * aspect;
      const cz = ox;
      const cy = Math.min(0.58, hCour * 0.54) + oy;
      const x = w2 - inset;
      pts = [
        [x, cy + hh, cz - adjHw],
        [x, cy + hh, cz + adjHw],
        [x, cy - hh, cz + adjHw],
        [x, cy - hh, cz - adjHw]
      ];
    } else if (side === "jar") {
      const hw = Math.min(d2 - 0.06, baseW * 0.5);
      const hh = Math.min(hJar * 0.48, hw / aspect);
      const adjHw = hh * aspect;
      const cz = -ox;
      const cy = Math.min(0.42, hJar * 0.52) + oy;
      const x = -w2 + inset;
      pts = [
        [x, cy + hh, cz + adjHw],
        [x, cy + hh, cz - adjHw],
        [x, cy - hh, cz - adjHw],
        [x, cy - hh, cz + adjHw]
      ];
    } else {
      // "front"
      const hw = Math.min(w2 - 0.04, baseW * 0.5);
      const hh = hw / aspect;
      const cx = ox;
      const cy = 0.62 + oy;
      const z = -d2 + inset;
      pts = [
        [cx - hw, cy + hh, z],
        [cx + hw, cy + hh, z],
        [cx + hw, cy - hh, z],
        [cx - hw, cy - hh, z]
      ];
    }

    const triIdx = [0, 1, 2, 0, 2, 3];
    const quadUvs = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1]
    ];
    const positions = new Float32Array(18);
    const uvs = new Float32Array(12);
    let pOff = 0;
    let uOff = 0;
    for (let t = 0; t < 6; t++) {
      const idx = triIdx[t];
      const pt = pts[idx];
      positions[pOff++] = pt[0];
      positions[pOff++] = pt[1];
      positions[pOff++] = pt[2];
      uvs[uOff++] = quadUvs[idx][0];
      uvs[uOff++] = quadUvs[idx][1];
    }
    return { positions, uvs, vertexCount: 6 };
  }

  function mapWallNameToVertical(wallName, rayDir) {
    const upper = String(wallName || "").toUpperCase();
    if (upper === "FRONT") return "front";
    if (upper === "BACK") return "back";
    if (upper === "COUR") return "cour";
    if (upper === "JAR") return "jar";
    // Plafonds -> se rabattre sur le mur du dessous
    if (upper === "TOP_COUR") return "cour";
    if (upper === "TOP_JAR") return "jar";
    // SOL ou autre -> mur vertical dans la direction horizontale du rayon
    if (rayDir) {
      const ax = Math.abs(rayDir[0]);
      const az = Math.abs(rayDir[2]);
      if (ax > az) return rayDir[0] >= 0 ? "cour" : "jar";
      return rayDir[2] <= 0 ? "front" : "back";
    }
    return "front";
  }

  function pickWallFromClient(clientX, clientY, canvas, camera, walls) {
    if (!canvas || !camera || !window.H2Math || !Array.isArray(walls)) return "front";
    const rect = canvas.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return "front";
    const ndcX = ((clientX - rect.left) / rect.width) * 2.0 - 1.0;
    const ndcY = 1.0 - ((clientY - rect.top) / rect.height) * 2.0;
    const ray = window.H2Math.rayFromNdc(ndcX, ndcY, camera);
    const orig = ray && ray.origin ? ray.origin : (camera.position || [0, 0.6, 0]);
    const dir = ray && ray.dir ? ray.dir : [0, 0, -1];

    let bestT = Infinity;
    let bestWallName = null;
    const v0 = [0, 0, 0];
    const v1 = [0, 0, 0];
    const v2 = [0, 0, 0];

    for (let w = 0; w < walls.length; w++) {
      const wall = walls[w];
      if (!wall || !wall.positions) continue;
      const pos = wall.positions;
      const triCount = Math.floor((wall.vertexCount || (pos.length / 3)) / 3);
      for (let t = 0; t < triCount; t++) {
        const b = t * 9;
        v0[0] = pos[b]; v0[1] = pos[b + 1]; v0[2] = pos[b + 2];
        v1[0] = pos[b + 3]; v1[1] = pos[b + 4]; v1[2] = pos[b + 5];
        v2[0] = pos[b + 6]; v2[1] = pos[b + 7]; v2[2] = pos[b + 8];
        const hit = window.H2Math.rayTriangleIntersect(orig, dir, v0, v1, v2);
        if (hit && typeof hit.t === "number" && hit.t > 0.01 && hit.t < bestT) {
          bestT = hit.t;
          bestWallName = wall.name;
        }
      }
    }

    return mapWallNameToVertical(bestWallName, dir);
  }

  // Petites étincelles / feuilles thématiques déterministes autour du titre
  const SPARKLES = [];
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + 0.25;
    SPARKLES.push({
      x: 0.14 + ((i * 73) % 72) / 100,
      y: 0.16 + ((i * 41) % 68) / 100,
      phase: (i * 0.67) % (Math.PI * 2),
      size: 6 + (i % 4) * 3.5,
      isLeaf: i % 3 === 0,
      angle: a
    });
  }

  window.createH2Typo = function createH2Typo(renderer, roomCfg, initialCfg) {
    const isUserMode = Boolean(initialCfg && initialCfg.userMode);
    const stored = isUserMode ? null : loadStored();
    const merged = Object.assign({}, DEFAULT_PARAMS, initialCfg || {}, stored || {});
    const defaultWalls = makeDefaultWallLayouts();
    const rawWalls = (merged.walls && typeof merged.walls === "object") ? merged.walls : {};

    const params = {
      enabled: Boolean(isUserMode ? (initialCfg && initialCfg.enabled) : merged.enabled),
      userOneShotOnGo: merged.userOneShotOnGo !== false,
      titleText: typeof merged.titleText === "string" ? merged.titleText : DEFAULT_TITLE_TEXT,
      subtitleText: typeof merged.subtitleText === "string" ? merged.subtitleText : DEFAULT_SUBTITLE_TEXT,
      fontId: normalizeFontId(merged.fontId),
      duration: clamp(Number(merged.duration) || DEFAULT_PARAMS.duration, 1.5, 20.0),
      wall: normalizeWall(merged.wall),
      opacity: clamp(typeof merged.opacity === "number" ? merged.opacity : DEFAULT_PARAMS.opacity, 0.05, 1.0),
      color: /^#[0-9a-f]{6}$/i.test(String(merged.color || "")) ? merged.color : DEFAULT_PARAMS.color,
      walls: {
        front: normalizeWallLayout(rawWalls.front, defaultWalls.front),
        back: normalizeWallLayout(rawWalls.back, defaultWalls.back),
        cour: normalizeWallLayout(rawWalls.cour, defaultWalls.cour),
        jar: normalizeWallLayout(rawWalls.jar, defaultWalls.jar)
      }
    };

    const isMobileOrLowPower = Boolean(
      window.H2VideoPlayer &&
      typeof window.H2VideoPlayer.isMobileOrLowPower === "function" &&
      window.H2VideoPlayer.isMobileOrLowPower()
    );
    const canvasScale = isMobileOrLowPower ? 0.625 : 1.0;
    const backingW = Math.round(CANVAS_W * canvasScale);
    const backingH = Math.round(CANVAS_H * canvasScale);
    const frameInterval = 1.0 / (isMobileOrLowPower ? 24 : TARGET_ANIM_FPS);

    const wallCanvases = {};
    const wallCtxs = {};
    function ensureWallCanvas(side) {
      if (wallCanvases[side] && wallCtxs[side]) return wallCtxs[side];
      if (typeof document === "undefined") return null;
      const c = document.createElement("canvas");
      c.width = backingW;
      c.height = backingH;
      wallCanvases[side] = c;
      wallCtxs[side] = c.getContext("2d");
      return wallCtxs[side];
    }

    function releaseWallCanvas(side) {
      const c = wallCanvases[side];
      if (c) {
        c.width = 0;
        c.height = 0;
      }
      delete wallCanvases[side];
      delete wallCtxs[side];
    }

    let loopElapsed = 0.0;
    let redrawAccum = frameInterval;
    const oneShotElapsed = { front: null, back: null, cour: null, jar: null };
    const slotWasActive = { front: false, back: false, cour: false, jar: false };
    const wallGeoms = {
      front: null,
      back: null,
      cour: null,
      jar: null
    };
    const geomDirty = { front: true, back: true, cour: true, jar: true };
    const metricsCache = new Map();
    let titleChars = [];
    let subWords = [];

    function invalidateMetrics() {
      metricsCache.clear();
    }

    function rebuildTextTokens() {
      const t = typeof params.titleText === "string" ? params.titleText : DEFAULT_TITLE_TEXT;
      const s = typeof params.subtitleText === "string" ? params.subtitleText : "";
      titleChars = Array.from(t);
      subWords = s.trim() ? s.trim().split(/\s+/) : [];
      invalidateMetrics();
    }

    rebuildTextTokens();

    function getFontMetrics(ctx, preset) {
      let cached = metricsCache.get(preset.id);
      if (cached) return cached;
      const titleFont = `${preset.titleWeight} ${preset.titleSize}px ${preset.family}`;
      ctx.font = titleFont;
      const charWidths = new Array(titleChars.length);
      let totalW = 0;
      for (let i = 0; i < titleChars.length; i++) {
        const w = ctx.measureText(titleChars[i]).width;
        charWidths[i] = w;
        totalW += w + (i < titleChars.length - 1 ? preset.titleSpacing : 0);
      }
      const fitScale = totalW > CANVAS_W * 0.88 ? (CANVAS_W * 0.88) / totalW : 1.0;

      const subFont = `${preset.subWeight} ${preset.subSize}px ${preset.family}`;
      ctx.font = subFont;
      const spaceW = ctx.measureText(" ").width * 1.15;
      const wordWidths = subWords.map((w) => ctx.measureText(w).width);
      let subTotalW = 0;
      for (let i = 0; i < subWords.length; i++) {
        subTotalW += wordWidths[i] + (i < subWords.length - 1 ? spaceW : 0);
      }
      const subFit = subTotalW > CANVAS_W * 0.84 ? (CANVAS_W * 0.84) / subTotalW : 1.0;

      cached = { titleFont, subFont, charWidths, totalW, fitScale, spaceW, wordWidths, subTotalW, subFit };
      metricsCache.set(preset.id, cached);
      return cached;
    }

    if (typeof document !== "undefined" && document.fonts) {
      try {
        document.fonts.ready.then(() => {
          invalidateMetrics();
          if (params.enabled || hasActiveOneShot()) pushToRenderer();
        });
        if (typeof document.fonts.addEventListener === "function") {
          document.fonts.addEventListener("loadingdone", () => {
            invalidateMetrics();
            if (params.enabled || hasActiveOneShot()) pushToRenderer();
          });
        }
      } catch (_) {}
    }

    function hasActiveOneShot() {
      for (let i = 0; i < VERTICAL_WALLS.length; i++) {
        if (oneShotElapsed[VERTICAL_WALLS[i]] !== null) return true;
      }
      return false;
    }

    function slotForWall(side) {
      return "typo_" + side;
    }

    function clearWallSlot(side) {
      if (slotWasActive[side]) {
        slotWasActive[side] = false;
        if (renderer) {
          if (typeof renderer.removeSlot === "function") {
            renderer.removeSlot(slotForWall(side));
          } else if (typeof renderer.setDynamicTexturedQuad === "function") {
            renderer.setDynamicTexturedQuad(slotForWall(side), null, null, 0, null, 0, "scene");
          }
        }
      }
      releaseWallCanvas(side);
    }

    function clearAllSlots() {
      for (let i = 0; i < VERTICAL_WALLS.length; i++) {
        clearWallSlot(VERTICAL_WALLS[i]);
      }
    }

    function ensureWallGeom(side) {
      if (geomDirty[side] || !wallGeoms[side]) {
        wallGeoms[side] = buildSingleWallQuad(side, params.walls[side], roomCfg);
        geomDirty[side] = false;
      }
      return wallGeoms[side];
    }

    function drawLeafOrStar(ctx, cx, cy, radius, angle, isLeaf, alpha, mainRgb) {
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      ctx.globalAlpha = alpha;
      if (isLeaf) {
        ctx.fillStyle = "rgba(116, 232, 138, 0.92)";
        ctx.beginPath();
        ctx.ellipse(0, 0, radius * 1.45, radius * 0.62, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(22, 68, 40, 0.7)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-radius * 1.1, 0);
        ctx.lineTo(radius * 1.1, 0);
        ctx.stroke();
      } else {
        ctx.fillStyle = rgbStr(
          Math.min(255, mainRgb.r + 65),
          Math.min(255, mainRgb.g + 65),
          Math.min(255, mainRgb.b + 65),
          0.95
        );
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const r = k % 2 === 0 ? radius : radius * 0.36;
          const th = (k * Math.PI) / 4;
          const px = Math.cos(th) * r;
          const py = Math.sin(th) * r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    function renderFrameAt(side, timeSec, isOneShot, fontId) {
      const ctx = ensureWallCanvas(side);
      if (!ctx) return 0;
      ctx.setTransform(canvasScale, 0, 0, canvasScale, 0, 0);
      ctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const dur = clamp(Number(params.duration) || DEFAULT_PARAMS.duration, 1.5, 20.0);
      const u = isOneShot
        ? clamp(timeSec / dur, 0, 1)
        : (((timeSec % dur) + dur) % dur) / dur;

      if (u >= 0.955) {
        return 0;
      }

      const preset = FONT_PRESETS[normalizeFontId(fontId || params.fontId)] || FONT_PRESETS.fredoka;
      const rgb = hexToRgb(params.color);
      const topColor = rgbStr(rgb.r + 68, rgb.g + 68, rgb.b + 55);
      const botColor = rgbStr(rgb.r * 0.72, rgb.g * 0.56, rgb.b * 0.28);

      const envIn = easeOutCubic(clamp(u / 0.24, 0, 1));
      const envOut = 1.0 - easeInCubic(clamp((u - 0.74) / 0.21, 0, 1));
      const globalAlpha = clamp(envIn * envOut, 0, 1);
      if (globalAlpha <= 0.002) return 0;

      // 1. Petites feuilles & étincelles flottantes (fond 100 % transparent)
      for (let i = 0; i < SPARKLES.length; i++) {
        const sp = SPARKLES[i];
        const pulse = 0.45 + 0.55 * Math.sin(timeSec * 2.8 + sp.phase);
        const sx = sp.x * CANVAS_W + Math.sin(timeSec * 1.1 + sp.phase) * 11;
        const sy = sp.y * CANVAS_H + Math.cos(timeSec * 1.4 + sp.phase) * 9 - (1 - envOut) * 28;
        const sa = globalAlpha * pulse * 0.82;
        drawLeafOrStar(ctx, sx, sy, sp.size * 0.64 * (0.7 + 0.35 * envIn), sp.angle + timeSec * 0.7, sp.isLeaf, sa, rgb);
      }

      // 2. Titre animé lettre par lettre : « DINOSCOPIQUE ! » (sans shadowBlur CPU)
      const m = getFontMetrics(ctx, preset);
      ctx.save();
      ctx.font = m.titleFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      const titleY = CANVAS_H * 0.40;
      let cursorX = CANVAS_W * 0.5 - (m.totalW * m.fitScale) * 0.5;
      const baseGrad = ctx.createLinearGradient(0, -preset.titleSize * 0.55, 0, preset.titleSize * 0.55);
      baseGrad.addColorStop(0, topColor);
      baseGrad.addColorStop(0.52, rgbStr(rgb.r, rgb.g, rgb.b));
      baseGrad.addColorStop(1, botColor);

      for (let i = 0; i < titleChars.length; i++) {
        const ch = titleChars[i];
        const cw = m.charWidths[i] * m.fitScale;
        const cx = cursorX + cw * 0.5;
        cursorX += cw + preset.titleSpacing * m.fitScale;
        if (ch === " ") continue;

        const frac = titleChars.length > 1 ? i / (titleChars.length - 1) : 0;
        const inStart = frac * 0.14;
        const inProg = clamp((u - inStart) / 0.15, 0, 1);
        const outStart = 0.70 + frac * 0.12;
        const outProg = clamp((u - outStart) / 0.14, 0, 1);

        const alpha = clamp(easeOutCubic(inProg) * (1.0 - easeInCubic(outProg)), 0, 1);
        if (alpha <= 0.004) continue;

        const popScale = easeOutBack(inProg) * (1.0 - 0.42 * easeInCubic(outProg));
        const enterY = (1.0 - easeOutCubic(inProg)) * 50;
        const exitY = -easeInCubic(outProg) * 46;
        const waveY = Math.sin(timeSec * 3.4 - i * 0.48) * 5.8 * envIn * envOut;
        const enterRot = (1.0 - easeOutCubic(inProg)) * (i % 2 === 0 ? -0.24 : 0.24);
        const waveRot = Math.sin(timeSec * 2.6 - i * 0.52) * 0.045 * envIn * envOut;
        const exitRot = easeInCubic(outProg) * (i % 2 === 0 ? 0.18 : -0.18);

        ctx.save();
        ctx.translate(cx, titleY + enterY + waveY + exitY);
        ctx.rotate(enterRot + waveRot + exitRot);
        ctx.scale(m.fitScale * popScale, m.fitScale * popScale);

        // Ombre portée rapide sans blur GPU/CPU
        ctx.globalAlpha = alpha * 0.42;
        ctx.fillStyle = "#06120c";
        ctx.fillText(ch, 0, 4.5);

        // Contour vert forêt net
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 8;
        ctx.strokeStyle = "#123224";
        ctx.strokeText(ch, 0, 0);

        // Dégradé lumineux principal
        ctx.fillStyle = baseGrad;
        ctx.fillText(ch, 0, 0);

        // Fin liseré lumineux interne
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = "rgba(255, 255, 235, 0.38)";
        ctx.strokeText(ch, 0, 0);

        ctx.restore();
      }
      ctx.restore();

      // 3. Ligne décorative organique entre titre et sous-titre
      const barIn = easeOutCubic(clamp((u - 0.12) / 0.16, 0, 1));
      const barOut = 1.0 - easeInCubic(clamp((u - 0.73) / 0.16, 0, 1));
      const barFactor = clamp(barIn * barOut, 0, 1);
      if (barFactor > 0.01) {
        const barY = CANVAS_H * 0.555;
        const barHalfW = 230 * barFactor;
        ctx.save();
        ctx.globalAlpha = barFactor * 0.92;
        const barGrad = ctx.createLinearGradient(CANVAS_W * 0.5 - barHalfW, barY, CANVAS_W * 0.5 + barHalfW, barY);
        barGrad.addColorStop(0, "rgba(116, 232, 138, 0)");
        barGrad.addColorStop(0.22, "rgba(116, 232, 138, 0.95)");
        barGrad.addColorStop(0.5, topColor);
        barGrad.addColorStop(0.78, "rgba(116, 232, 138, 0.95)");
        barGrad.addColorStop(1, "rgba(116, 232, 138, 0)");
        ctx.strokeStyle = barGrad;
        ctx.lineWidth = 3.2;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(CANVAS_W * 0.5 - barHalfW, barY);
        ctx.lineTo(CANVAS_W * 0.5 + barHalfW, barY);
        ctx.stroke();

        ctx.fillStyle = topColor;
        ctx.beginPath();
        ctx.moveTo(CANVAS_W * 0.5, barY - 4.5);
        ctx.lineTo(CANVAS_W * 0.5 + 6.5, barY);
        ctx.lineTo(CANVAS_W * 0.5, barY + 4.5);
        ctx.lineTo(CANVAS_W * 0.5 - 6.5, barY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 4. Sous-titre animé mot par mot : « La farandole des dinosaures »
      ctx.save();
      ctx.font = m.subFont;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";

      const subY = CANVAS_H * 0.685;
      let subX = CANVAS_W * 0.5 - (m.subTotalW * m.subFit) * 0.5;

      for (let i = 0; i < subWords.length; i++) {
        const wText = subWords[i];
        const ww = m.wordWidths[i] * m.subFit;
        const wx = subX + ww * 0.5;
        subX += ww + m.spaceW * m.subFit;

        const frac = subWords.length > 1 ? i / (subWords.length - 1) : 0;
        const wIn = clamp((u - (0.14 + frac * 0.10)) / 0.16, 0, 1);
        const wOut = clamp((u - (0.72 + frac * 0.08)) / 0.15, 0, 1);
        const wAlpha = clamp(easeOutCubic(wIn) * (1.0 - easeInCubic(wOut)), 0, 1);
        if (wAlpha <= 0.004) continue;

        const wScale = (0.82 + 0.18 * easeOutBack(wIn)) * (1.0 - 0.18 * easeInCubic(wOut));
        const dy = (1.0 - easeOutCubic(wIn)) * 22 + Math.sin(timeSec * 2.5 - i * 0.85) * 3.0 * envIn * envOut + easeInCubic(wOut) * 16;

        ctx.save();
        ctx.translate(wx, subY + dy);
        ctx.scale(m.subFit * wScale, m.subFit * wScale);

        ctx.globalAlpha = wAlpha * 0.45;
        ctx.fillStyle = "#06120c";
        ctx.fillText(wText, 0, 3.0);

        ctx.globalAlpha = wAlpha;
        ctx.lineWidth = 5.2;
        ctx.strokeStyle = "#102b1f";
        ctx.strokeText(wText, 0, 0);

        ctx.fillStyle = "#f4ffe8";
        ctx.fillText(wText, 0, 0);
        ctx.restore();
      }
      ctx.restore();

      return clamp(Number(params.opacity) || 1.0, 0.05, 1.0);
    }

    function pushToRenderer() {
      if (!renderer || typeof renderer.setDynamicTexturedQuad !== "function") return;

      // Mode boucle Librairie / Studio
      if (params.enabled) {
        const activeSides = params.wall === "all4" ? VERTICAL_WALLS : [params.wall];
        for (let i = 0; i < VERTICAL_WALLS.length; i++) {
          const side = VERTICAL_WALLS[i];
          if (!activeSides.includes(side)) {
            clearWallSlot(side);
            continue;
          }
          const sideFont = normalizeFontId(params.walls[side] && params.walls[side].fontId);
          const alpha = renderFrameAt(side, loopElapsed, false, sideFont);
          if (alpha > 0.001) {
            const g = ensureWallGeom(side);
            slotWasActive[side] = true;
            renderer.setDynamicTexturedQuad(
              slotForWall(side),
              g.positions,
              g.uvs,
              g.vertexCount,
              wallCanvases[side],
              alpha,
              "scene"
            );
          } else {
            clearWallSlot(side);
          }
        }
        return;
      }

      // Mode one-shot par mur (export HTML User « go »)
      if (!hasActiveOneShot()) {
        clearAllSlots();
        return;
      }

      for (let i = 0; i < VERTICAL_WALLS.length; i++) {
        const side = VERTICAL_WALLS[i];
        const t = oneShotElapsed[side];
        if (t === null) {
          clearWallSlot(side);
          continue;
        }
        const sideFont = normalizeFontId(params.walls[side] && params.walls[side].fontId);
        const alpha = renderFrameAt(side, t, true, sideFont);
        if (alpha > 0.001) {
          const g = ensureWallGeom(side);
          slotWasActive[side] = true;
          renderer.setDynamicTexturedQuad(
            slotForWall(side),
            g.positions,
            g.uvs,
            g.vertexCount,
            wallCanvases[side],
            alpha,
            "scene"
          );
        } else {
          clearWallSlot(side);
        }
      }
    }

    function step(dt) {
      const safeDt = clamp(Number(dt) || 0, 0, 0.1);
      if (params.enabled) {
        loopElapsed += safeDt;
        redrawAccum += safeDt;
        if (redrawAccum >= frameInterval) {
          redrawAccum = redrawAccum % frameInterval;
          pushToRenderer();
        }
        return;
      }
      if (!hasActiveOneShot()) return;
      const dur = clamp(Number(params.duration) || DEFAULT_PARAMS.duration, 1.5, 20.0);
      let anyEnded = false;
      for (let i = 0; i < VERTICAL_WALLS.length; i++) {
        const side = VERTICAL_WALLS[i];
        if (oneShotElapsed[side] !== null) {
          oneShotElapsed[side] += safeDt;
          if (oneShotElapsed[side] >= dur) {
            oneShotElapsed[side] = null;
            anyEnded = true;
          }
        }
      }
      redrawAccum += safeDt;
      if (anyEnded || redrawAccum >= frameInterval) {
        redrawAccum = anyEnded ? 0.0 : (redrawAccum % frameInterval);
        pushToRenderer();
      }
    }

    function getActiveEditWall() {
      return params.wall === "all4" ? "front" : params.wall;
    }

    function getWallLayout(side) {
      const key = VERTICAL_WALLS.includes(side) ? side : getActiveEditWall();
      return Object.assign({}, params.walls[key]);
    }

    function setEnabled(on) {
      const next = Boolean(on);
      if (next && !params.enabled) {
        loopElapsed = 0.0;
      }
      params.enabled = next;
      saveStored(params);
      pushToRenderer();
    }

    function setParams(patch) {
      if (!patch || typeof patch !== "object") return;
      const wasEnabled = params.enabled;
      if ("enabled" in patch) params.enabled = Boolean(patch.enabled);
      if ("userOneShotOnGo" in patch) params.userOneShotOnGo = Boolean(patch.userOneShotOnGo);
      let textChanged = false;
      if ("titleText" in patch && typeof patch.titleText === "string") {
        params.titleText = patch.titleText;
        textChanged = true;
      }
      if ("subtitleText" in patch && typeof patch.subtitleText === "string") {
        params.subtitleText = patch.subtitleText;
        textChanged = true;
      }
      if (textChanged) rebuildTextTokens();
      if ("fontId" in patch) params.fontId = normalizeFontId(patch.fontId);
      if ("duration" in patch) {
        params.duration = clamp(Number(patch.duration) || DEFAULT_PARAMS.duration, 1.5, 20.0);
      }
      if ("wall" in patch) {
        params.wall = normalizeWall(patch.wall);
      }
      if ("opacity" in patch) {
        params.opacity = clamp(Number(patch.opacity), 0.05, 1.0);
      }
      if ("color" in patch && /^#[0-9a-f]{6}$/i.test(String(patch.color))) {
        params.color = patch.color;
      }
      if (patch.walls && typeof patch.walls === "object") {
        for (let i = 0; i < VERTICAL_WALLS.length; i++) {
          const side = VERTICAL_WALLS[i];
          if (patch.walls[side]) {
            params.walls[side] = normalizeWallLayout(patch.walls[side], params.walls[side]);
            geomDirty[side] = true;
          }
        }
      }
      // Mise à jour police / taille / X / Y sur le mur sélectionné (ou sur les 4 murs si "all4")
      const targetSides = params.wall === "all4" ? VERTICAL_WALLS : [params.wall];
      for (let i = 0; i < targetSides.length; i++) {
        const side = targetSides[i];
        const lay = params.walls[side];
        let changed = false;
        if ("fontId" in patch && !(patch.walls && patch.walls[side] && patch.walls[side].fontId)) {
          lay.fontId = normalizeFontId(patch.fontId);
        }
        if ("size" in patch) {
          const nextSize = clamp(Number(patch.size) || 1.0, 0.4, 1.8);
          if (Math.abs(nextSize - lay.size) > 0.0001) {
            lay.size = nextSize;
            changed = true;
          }
        }
        if ("posX" in patch) {
          const nextX = clamp(Number(patch.posX) || 0.0, -1.2, 1.2);
          if (Math.abs(nextX - lay.posX) > 0.0001) {
            lay.posX = nextX;
            changed = true;
          }
        }
        if ("posY" in patch) {
          const nextY = clamp(Number(patch.posY) || 0.0, -0.7, 0.85);
          if (Math.abs(nextY - lay.posY) > 0.0001) {
            lay.posY = nextY;
            changed = true;
          }
        }
        if (changed) geomDirty[side] = true;
      }

      if (params.enabled && !wasEnabled) {
        loopElapsed = 0.0;
      }
      saveStored(params);
      pushToRenderer();
    }

    function setParam(key, value) {
      if (!key) return;
      const patch = {};
      patch[key] = value;
      setParams(patch);
    }

    function replay() {
      loopElapsed = 0.0;
      if (params.enabled) pushToRenderer();
    }

    function reset() {
      const keepEnabled = params.enabled;
      params.fontId = DEFAULT_PARAMS.fontId;
      params.userOneShotOnGo = DEFAULT_PARAMS.userOneShotOnGo;
      params.titleText = DEFAULT_TITLE_TEXT;
      params.subtitleText = DEFAULT_SUBTITLE_TEXT;
      params.duration = DEFAULT_PARAMS.duration;
      params.wall = DEFAULT_PARAMS.wall;
      params.opacity = DEFAULT_PARAMS.opacity;
      params.color = DEFAULT_PARAMS.color;
      params.enabled = keepEnabled;
      params.walls = makeDefaultWallLayouts();
      rebuildTextTokens();
      for (let i = 0; i < VERTICAL_WALLS.length; i++) geomDirty[VERTICAL_WALLS[i]] = true;
      loopElapsed = 0.0;
      saveStored(params);
      pushToRenderer();
    }

    function exportPreset() {
      return {
        version: 1,
        userOneShotOnGo: params.userOneShotOnGo !== false,
        titleText: params.titleText,
        subtitleText: params.subtitleText,
        fontId: params.fontId,
        duration: Number(params.duration.toFixed(2)),
        opacity: Number(params.opacity.toFixed(2)),
        color: params.color,
        wall: params.wall,
        walls: {
          front: Object.assign({}, params.walls.front),
          back: Object.assign({}, params.walls.back),
          cour: Object.assign({}, params.walls.cour),
          jar: Object.assign({}, params.walls.jar)
        }
      };
    }

    function importPreset(data) {
      if (!data || typeof data !== "object") return false;
      const patch = {};
      if ("userOneShotOnGo" in data) patch.userOneShotOnGo = Boolean(data.userOneShotOnGo);
      if ("titleText" in data && typeof data.titleText === "string") patch.titleText = data.titleText;
      if ("subtitleText" in data && typeof data.subtitleText === "string") patch.subtitleText = data.subtitleText;
      if ("fontId" in data) patch.fontId = data.fontId;
      if ("duration" in data) patch.duration = data.duration;
      if ("opacity" in data) patch.opacity = data.opacity;
      if ("color" in data) patch.color = data.color;
      if ("wall" in data) patch.wall = data.wall;
      if (data.walls && typeof data.walls === "object") {
        patch.walls = data.walls;
      }
      setParams(patch);
      return true;
    }

    function playOnceWall(wallKey) {
      const side = VERTICAL_WALLS.includes(wallKey) ? wallKey : "front";
      oneShotElapsed[side] = 0.0;
      redrawAccum = 0.0;
      pushToRenderer();
    }

    function playOnceWalls(wallKeys) {
      const list = Array.isArray(wallKeys) && wallKeys.length > 0 ? wallKeys : VERTICAL_WALLS;
      for (let i = 0; i < list.length; i++) {
        const side = list[i];
        if (VERTICAL_WALLS.includes(side)) {
          oneShotElapsed[side] = 0.0;
        }
      }
      redrawAccum = 0.0;
      pushToRenderer();
    }

    function stopOneShot() {
      for (let i = 0; i < VERTICAL_WALLS.length; i++) {
        oneShotElapsed[VERTICAL_WALLS[i]] = null;
      }
      if (!params.enabled) clearAllSlots();
    }

    function onUserGoClick(clientX, clientY, canvasEl, camera, walls) {
      const side = pickWallFromClient(clientX, clientY, canvasEl, camera, walls);
      playOnceWall(side);
      return side;
    }

    function getParams() {
      return exportPreset();
    }

    if (params.enabled) {
      pushToRenderer();
    }

    return {
      params,
      fonts: FONT_PRESETS,
      step,
      setEnabled,
      setParam,
      setParams,
      getParams,
      getWallLayout,
      exportPreset,
      importPreset,
      playOnceWall,
      playOnceWalls,
      stopOneShot,
      onUserGoClick,
      pickWallFromClient,
      replay,
      reset
    };
  };
})();
