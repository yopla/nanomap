// Hôte mutualisé pour les Mini-jeux H2 présentés comme des tableaux 3D :
// - Enregistrement dans H2Registry (catégorie "minigames")
// - Rendu tableau 3D sur les 7 Murs ou SkySphere 360° via setDynamicTexturedQuad
// - Placement & Scale 3D avec la touche Shift + gizmos via setDynamicMesh
// - Entrée par clic long sur le tableau & sortie via bouton dédié dans chaque mini-jeu
(function () {
  if (window.H2MiniGameHost) return;

  const STORAGE_PREFIX = "h2_mg_";
  const BEST_PREFIX = "h2_mg_best_";
  const WALL_INSET = 0.022;
  const SKY_QUAD_RADIUS = 6.50;
  const TABLEAU_CANVAS_SIZE = 512;
  const WALL_NAMES = ["FRONT", "BACK", "COUR", "JAR", "SOL", "TOP_COUR", "TOP_JAR"];

  const DEFAULT_COMMON_PARAMS = {
    enabled: false,
    support: "scene",
    wall: "FRONT",
    u: 0.5,
    v: 0.5,
    yawDeg: 0,
    pitchDeg: 0,
    scale: 0.65,
    rotDeg: 0,
    opacity: 1.0,
    frameStyle: "gallery",
    showHint: true
  };

  const gameSpecs = new Map();
  const gameOrder = [];
  const mountedEntries = new Map();

  let sharedCtx = null;
  let activeSession = null; // { id, containerEl, unmount, escHandler, backRegistered }

  function clamp(v, mn, mx) {
    const n = Number(v);
    if (!Number.isFinite(n)) return mn;
    return Math.max(mn, Math.min(mx, n));
  }

  function cloneJson(obj, fallback) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return fallback;
    }
  }

  function loadStoredObj(key) {
    try {
      if (typeof localStorage === "undefined") return null;
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function saveStoredObj(key, val) {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(key, JSON.stringify(val));
    } catch (_) {}
  }

  function loadBestScore(id) {
    try {
      if (typeof localStorage === "undefined") return 0;
      const raw = localStorage.getItem(BEST_PREFIX + id);
      const n = Number(raw);
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
    } catch (_) {
      return 0;
    }
  }

  function saveBestScore(id, score) {
    const val = Math.max(0, Math.floor(Number(score) || 0));
    const prev = loadBestScore(id);
    if (val <= prev) return prev;
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(BEST_PREFIX + id, String(val));
      }
    } catch (_) {}
    return val;
  }

  function createQuadGeometryFallback(pts) {
    if (window.H2Room && typeof window.H2Room.createQuadGeometry === "function") {
      return window.H2Room.createQuadGeometry(pts);
    }
    const positions = new Float32Array([
      pts[0][0], pts[0][1], pts[0][2],
      pts[1][0], pts[1][1], pts[1][2],
      pts[2][0], pts[2][1], pts[2][2],
      pts[0][0], pts[0][1], pts[0][2],
      pts[2][0], pts[2][1], pts[2][2],
      pts[3][0], pts[3][1], pts[3][2]
    ]);
    const uvs = new Float32Array([
      0, 0,
      1, 0,
      1, 1,
      0, 0,
      1, 1,
      0, 1
    ]);
    return { positions, uvs, vertexCount: 6 };
  }

  function getWallsList(ctx) {
    if (ctx && Array.isArray(ctx.walls) && ctx.walls.length > 0) return ctx.walls;
    if (ctx && ctx.renderer && ctx.renderer.state && Array.isArray(ctx.renderer.state.walls)) {
      return ctx.renderer.state.walls;
    }
    return [];
  }

  function buildSceneTableauQuad(params, aspect, walls) {
    const G = window.H2CreatureGeom;
    if (!G || !walls || walls.length === 0) return null;

    let wallObj = null;
    const targetWall = String(params.wall || "FRONT").toUpperCase();
    for (let i = 0; i < walls.length; i++) {
      if (String(walls[i].name || "").toUpperCase() === targetWall) {
        wallObj = walls[i];
        break;
      }
    }
    if (!wallObj) wallObj = walls[0];
    if (!wallObj || !wallObj.quadPoints || wallObj.quadPoints.length < 4) return null;

    const qp = wallObj.quadPoints;
    const tl = qp[0];
    const tr = qp[1];
    const br = qp[2];
    const bl = qp[3];
    const vRight = G.vSub(tr, tl);
    const vDown = G.vSub(bl, tl);
    const rightLen = Math.hypot(vRight[0], vRight[1], vRight[2]) || 1;
    const downLen = Math.hypot(vDown[0], vDown[1], vDown[2]) || 1;
    const right = G.vNorm(vRight);
    const up = G.vNorm(G.vSub(tl, bl));
    const normal = G.vNorm(G.vCross(right, up));

    const u = clamp(params.u !== undefined ? params.u : 0.5, 0.04, 0.96);
    const v = clamp(params.v !== undefined ? params.v : 0.5, 0.04, 0.96);
    const center = [
      tl[0] + vRight[0] * u + vDown[0] * v + normal[0] * WALL_INSET,
      tl[1] + vRight[1] * u + vDown[1] * v + normal[1] * WALL_INSET,
      tl[2] + vRight[2] * u + vDown[2] * v + normal[2] * WALL_INSET
    ];

    const asp = clamp(aspect || 1.0, 0.5, 2.0);
    const baseHalf = Math.max(0.08, clamp(params.scale, 0.15, 2.5) * 0.48 * Math.min(rightLen, downLen));
    const halfW = baseHalf * (asp >= 1 ? 1.0 : asp);
    const halfH = baseHalf / (asp >= 1 ? asp : 1.0);

    const ang = ((Number(params.rotDeg) || 0) * Math.PI) / 180;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rx = [right[0] * ca + up[0] * sa, right[1] * ca + up[1] * sa, right[2] * ca + up[2] * sa];
    const ry = [-right[0] * sa + up[0] * ca, -right[1] * sa + up[1] * ca, -right[2] * sa + up[2] * ca];

    const corners = [
      [center[0] - rx[0] * halfW + ry[0] * halfH, center[1] - rx[1] * halfW + ry[1] * halfH, center[2] - rx[2] * halfW + ry[2] * halfH],
      [center[0] + rx[0] * halfW + ry[0] * halfH, center[1] + rx[1] * halfW + ry[1] * halfH, center[2] + rx[2] * halfW + ry[2] * halfH],
      [center[0] + rx[0] * halfW - ry[0] * halfH, center[1] + rx[1] * halfW - ry[1] * halfH, center[2] + rx[2] * halfW - ry[2] * halfH],
      [center[0] - rx[0] * halfW - ry[0] * halfH, center[1] - rx[1] * halfW - ry[1] * halfH, center[2] - rx[2] * halfW - ry[2] * halfH]
    ];

    return {
      geom: createQuadGeometryFallback(corners),
      corners,
      center,
      rx,
      ry,
      halfW,
      halfH,
      normal,
      layer: "scene"
    };
  }

  function buildSkyTableauQuad(params, aspect, renderer) {
    const G = window.H2CreatureGeom;
    if (!G) return null;

    const skyRadius = (renderer && renderer.state && typeof renderer.state.skyRadius === "number")
      ? Math.max(1.5, renderer.state.skyRadius - 0.5)
      : SKY_QUAD_RADIUS;
    const skyCenter = (renderer && renderer.state && Array.isArray(renderer.state.skyCenter))
      ? renderer.state.skyCenter
      : [0, 0.6, 0];

    const yaw = ((Number(params.yawDeg) || 0) * Math.PI) / 180;
    const pitch = (clamp(params.pitchDeg !== undefined ? params.pitchDeg : 0, -80, 80) * Math.PI) / 180;
    const cp = Math.cos(pitch);
    const dir = [cp * Math.sin(yaw), Math.sin(pitch), -cp * Math.cos(yaw)];
    const center = [
      skyCenter[0] + dir[0] * skyRadius,
      skyCenter[1] + dir[1] * skyRadius,
      skyCenter[2] + dir[2] * skyRadius
    ];
    const normal = [-dir[0], -dir[1], -dir[2]];
    const upRef = Math.abs(dir[1]) > 0.92 ? [0, 0, 1] : [0, 1, 0];
    const right = G.vNorm(G.vCross(dir, upRef));
    const up = G.vNorm(G.vCross(normal, right));

    const asp = clamp(aspect || 1.0, 0.5, 2.0);
    const baseHalf = Math.max(0.22, clamp(params.scale, 0.15, 2.5) * 1.75);
    const halfW = baseHalf * (asp >= 1 ? 1.0 : asp);
    const halfH = baseHalf / (asp >= 1 ? asp : 1.0);

    const ang = ((Number(params.rotDeg) || 0) * Math.PI) / 180;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rx = [right[0] * ca + up[0] * sa, right[1] * ca + up[1] * sa, right[2] * ca + up[2] * sa];
    const ry = [-right[0] * sa + up[0] * ca, -right[1] * sa + up[1] * ca, -right[2] * sa + up[2] * ca];

    const corners = [
      [center[0] - rx[0] * halfW + ry[0] * halfH, center[1] - rx[1] * halfW + ry[1] * halfH, center[2] - rx[2] * halfW + ry[2] * halfH],
      [center[0] + rx[0] * halfW + ry[0] * halfH, center[1] + rx[1] * halfW + ry[1] * halfH, center[2] + rx[2] * halfW + ry[2] * halfH],
      [center[0] + rx[0] * halfW - ry[0] * halfH, center[1] + rx[1] * halfW - ry[1] * halfH, center[2] + rx[2] * halfW - ry[2] * halfH],
      [center[0] - rx[0] * halfW - ry[0] * halfH, center[1] - rx[1] * halfW - ry[1] * halfH, center[2] - rx[2] * halfW - ry[2] * halfH]
    ];

    return {
      geom: createQuadGeometryFallback(corners),
      corners,
      center,
      rx,
      ry,
      halfW,
      halfH,
      normal,
      layer: "sky"
    };
  }

  function rayIntersectTableau(ray, quadInfo) {
    const G = window.H2CreatureGeom;
    if (!G || !ray || !quadInfo) return null;
    const denom = G.vDot(ray.dir, quadInfo.normal);
    if (Math.abs(denom) < 1e-5) return null;
    const diff = G.vSub(quadInfo.center, ray.origin);
    const t = G.vDot(diff, quadInfo.normal) / denom;
    if (t <= 0.02) return null;
    const hitPos = G.vAddScaled(ray.origin, ray.dir, t);
    const rel = G.vSub(hitPos, quadInfo.center);
    const lx = G.vDot(rel, quadInfo.rx) / Math.max(1e-4, quadInfo.halfW);
    const ly = G.vDot(rel, quadInfo.ry) / Math.max(1e-4, quadInfo.halfH);
    const absX = Math.abs(lx);
    const absY = Math.abs(ly);

    if (absX > 1.22 || absY > 1.22) return null;

    let zone = "";
    let cursor = "pointer";
    if (absX >= 0.62 && absY >= 0.62) {
      zone = "scale";
      cursor = (lx * ly >= 0) ? "nesw-resize" : "nwse-resize";
    } else if (Math.max(absX, absY) >= 0.80) {
      zone = "scale";
      cursor = absX >= absY ? "ew-resize" : "ns-resize";
    } else {
      zone = "move";
      cursor = "move";
    }

    return { t, pos: hitPos, lx, ly, zone, cursor };
  }

  function rayToPlacementSurface(clientX, clientY, canvas, camera, support, walls, renderer) {
    const G = window.H2CreatureGeom;
    if (!G) return null;
    const ray = G.rayFromClient(clientX, clientY, canvas, camera);
    if (!ray) return null;
    const ro = ray.origin;
    const rd = ray.dir;

    if (support === "sky") {
      const yawRad = Math.atan2(rd[0], -rd[2]);
      const pitchRad = Math.asin(clamp(rd[1], -0.98, 0.98));
      const skyRadius = (renderer && renderer.state && typeof renderer.state.skyRadius === "number")
        ? Math.max(1.5, renderer.state.skyRadius - 0.5)
        : SKY_QUAD_RADIUS;
      const skyCenter = (renderer && renderer.state && Array.isArray(renderer.state.skyCenter))
        ? renderer.state.skyCenter
        : [0, 0.6, 0];
      return {
        support: "sky",
        yawDeg: Number(((yawRad * 180) / Math.PI).toFixed(2)),
        pitchDeg: Number(clamp((pitchRad * 180) / Math.PI, -80, 80).toFixed(2)),
        pos: [
          skyCenter[0] + rd[0] * skyRadius,
          skyCenter[1] + rd[1] * skyRadius,
          skyCenter[2] + rd[2] * skyRadius
        ]
      };
    }

    const planes = G.buildRoomPlanes(walls);
    let bestT = Infinity;
    let bestHit = null;
    for (let i = 0; i < planes.length; i++) {
      const pl = planes[i];
      const denom = G.vDot(rd, pl.normal);
      if (denom >= -1e-5) continue;
      const t = (pl.d - G.vDot(pl.normal, ro)) / denom;
      if (t <= 0.02 || t >= bestT) continue;
      const pt = G.vAddScaled(ro, rd, t);
      const uv = G.pointToWallUV(pt, pl, false);
      if (uv.u >= -0.02 && uv.u <= 1.02 && uv.v >= -0.02 && uv.v <= 1.02) {
        bestT = t;
        bestHit = {
          support: "scene",
          wall: String(pl.name || "FRONT").toUpperCase(),
          u: Number(clamp(uv.u, 0.04, 0.96).toFixed(4)),
          v: Number(clamp(uv.v, 0.04, 0.96).toFixed(4)),
          pos: pt
        };
      }
    }
    return bestHit;
  }

  function drawRoundedRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") {
      ctx.roundRect(x, y, w, h, rad);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.lineTo(x + w - rad, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
      ctx.lineTo(x + w, y + h - rad);
      ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
      ctx.lineTo(x + rad, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
      ctx.lineTo(x, y + rad);
      ctx.quadraticCurveTo(x, y, x + rad, y);
      ctx.closePath();
    }
  }

  function drawFramedTableau(entry, timeSec) {
    if (!entry.canvas || !entry.ctx) return;
    const ctx = entry.ctx;
    const W = entry.canvas.width;
    const H = entry.canvas.height;
    const spec = entry.spec;
    const p = entry.params;
    const style = String(p.frameStyle || "gallery");
    const accent = spec.accentColor || "#ff7a45";

    ctx.clearRect(0, 0, W, H);

    let pad = 28;
    let footerH = 62;
    if (style === "minimal") {
      pad = 10;
      footerH = 44;
    } else if (style === "neon") {
      pad = 20;
      footerH = 56;
    }

    if (style === "gallery") {
      // Cadre musée sombre + moulure dorée + passe-partout
      const frameGrad = ctx.createLinearGradient(0, 0, W, H);
      frameGrad.addColorStop(0, "#3b2319");
      frameGrad.addColorStop(0.5, "#1f120e");
      frameGrad.addColorStop(1, "#2f1b13");
      ctx.fillStyle = frameGrad;
      drawRoundedRectPath(ctx, 2, 2, W - 4, H - 4, 22);
      ctx.fill();

      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 4;
      drawRoundedRectPath(ctx, 10, 10, W - 20, H - 20, 16);
      ctx.stroke();

      ctx.fillStyle = "#160d0b";
      drawRoundedRectPath(ctx, 18, 18, W - 36, H - 36, 12);
      ctx.fill();

      // Rivets dorés aux 4 coins
      const rivets = [[15, 15], [W - 15, 15], [W - 15, H - 15], [15, H - 15]];
      for (let i = 0; i < rivets.length; i++) {
        ctx.fillStyle = "#fbbf24";
        ctx.beginPath();
        ctx.arc(rivets[i][0], rivets[i][1], 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === "neon") {
      ctx.fillStyle = "#120c18";
      drawRoundedRectPath(ctx, 2, 2, W - 4, H - 4, 22);
      ctx.fill();
      ctx.strokeStyle = accent;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, 8, 8, W - 16, H - 16, 18);
      ctx.stroke();
      ctx.strokeStyle = "#fff8f0";
      ctx.lineWidth = 2;
      drawRoundedRectPath(ctx, 14, 14, W - 28, H - 28, 14);
      ctx.stroke();
    } else {
      ctx.fillStyle = "rgba(18, 12, 12, 0.92)";
      drawRoundedRectPath(ctx, 2, 2, W - 4, H - 4, 14);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.28)";
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, 4, 4, W - 8, H - 8, 12);
      ctx.stroke();
    }

    const innerRect = {
      x: pad,
      y: pad,
      w: W - pad * 2,
      h: H - pad - footerH
    };

    ctx.save();
    drawRoundedRectPath(ctx, innerRect.x, innerRect.y, innerRect.w, innerRect.h, 12);
    ctx.clip();
    if (typeof spec.drawTableau === "function") {
      try {
        spec.drawTableau(ctx, innerRect, timeSec, {
          bestScore: entry.bestScore,
          lastScore: entry.lastScore,
          hovered: entry.hovered,
          shiftHeld: entry.shiftHeld,
          params: p
        });
      } catch (err) {
        ctx.fillStyle = "#261614";
        ctx.fillRect(innerRect.x, innerRect.y, innerRect.w, innerRect.h);
      }
    } else {
      ctx.fillStyle = "#261614";
      ctx.fillRect(innerRect.x, innerRect.y, innerRect.w, innerRect.h);
    }

    // Badge "Clic long ▶ Jouer" en haut du tableau
    if (p.showHint !== false) {
      const pulse = 0.86 + 0.14 * Math.sin(timeSec * 3.5);
      const pillW = 196;
      const pillH = 30;
      const pillX = innerRect.x + (innerRect.w - pillW) * 0.5;
      const pillY = innerRect.y + 10;
      ctx.save();
      ctx.globalAlpha = entry.hovered ? 1.0 : 0.88 * pulse;
      ctx.fillStyle = "rgba(24, 13, 16, 0.84)";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2.5;
      drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, 999);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff8f0";
      ctx.font = "800 13px Fredoka, Nunito, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("Clic long ▶ Entrer", pillX + pillW * 0.5, pillY + pillH * 0.5 + 0.5);
      ctx.restore();
    }
    ctx.restore();

    // Bordure intérieure de l'œuvre
    ctx.strokeStyle = style === "gallery" ? "#d97706" : accent;
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, innerRect.x, innerRect.y, innerRect.w, innerRect.h, 12);
    ctx.stroke();

    // Plaque titre en bas du cadre
    const plaqueY = innerRect.y + innerRect.h + 8;
    const plaqueH = H - plaqueY - (style === "minimal" ? 6 : 14);
    const plaqueX = pad;
    const plaqueW = W - pad * 2;
    ctx.fillStyle = style === "gallery" ? "#291812" : "rgba(26, 18, 22, 0.92)";
    ctx.strokeStyle = style === "gallery" ? "#b45309" : "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, plaqueX, plaqueY, plaqueW, plaqueH, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#fff8f0";
    ctx.font = "900 18px Fredoka, Nunito, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const titleTxt = (spec.icon ? spec.icon + " " : "") + String(spec.label || spec.id).toUpperCase();
    ctx.fillText(titleTxt, plaqueX + 14, plaqueY + plaqueH * 0.5 + 1);

    if (entry.bestScore > 0) {
      const badgeTxt = "🏆 " + entry.bestScore;
      ctx.font = "900 15px Fredoka, Nunito, system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffc73d";
      ctx.fillText(badgeTxt, plaqueX + plaqueW - 14, plaqueY + plaqueH * 0.5 + 1);
    }

    // Surimpression Shift directe sur la texture du tableau (tous backends)
    if (entry.shiftHeld) {
      const isScaleActive = entry.hoverZone === "scale" || entry.dragZone === "scale";
      const isMoveActive = entry.hoverZone === "move" || entry.dragZone === "move";
      const frameCol = isMoveActive ? "#4ade80" : "#38bdf8";
      const cornerCol = isScaleActive ? "#fde047" : "#fb923c";

      ctx.save();
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 6;
      drawRoundedRectPath(ctx, 5, 5, W - 10, H - 10, 18);
      ctx.stroke();

      // Croix centrale de déplacement
      const cx = W * 0.5;
      const cy = H * 0.5;
      ctx.strokeStyle = frameCol;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx - 22, cy);
      ctx.lineTo(cx + 22, cy);
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx, cy + 22);
      ctx.stroke();

      // 4 poignées carrées de redimensionnement aux coins
      const handleSize = 24;
      const cornerPts = [
        [6, 6],
        [W - 6 - handleSize, 6],
        [W - 6 - handleSize, H - 6 - handleSize],
        [6, H - 6 - handleSize]
      ];
      for (let i = 0; i < cornerPts.length; i++) {
        const cp = cornerPts[i];
        ctx.fillStyle = cornerCol;
        ctx.strokeStyle = "#180d10";
        ctx.lineWidth = 3;
        drawRoundedRectPath(ctx, cp[0], cp[1], handleSize, handleSize, 6);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function updateGizmoMesh(entry, renderer) {
    if (!renderer || typeof renderer.setDynamicMesh !== "function") return;
    const slotId = "mg_gizmo_" + entry.spec.id;
    const show = Boolean(
      entry.params.enabled &&
      entry.shiftHeld &&
      !(sharedCtx && sharedCtx.isUserMode) &&
      entry.quadInfo
    );
    if (!show) {
      renderer.setDynamicMesh(slotId, null, null, 0, entry.lastLayer || "scene");
      return;
    }

    const G = window.H2CreatureGeom;
    if (!G || typeof G.MeshEmitter !== "function") return;
    const em = new G.MeshEmitter(720);
    const q = entry.quadInfo;
    const corners = q.corners;
    const lift = q.layer === "sky" ? 0.035 : 0.008;
    const cPts = corners.map((c) => G.vAddScaled(c, q.normal, lift));
    const ctr = G.vAddScaled(q.center, q.normal, lift);
    const thick = Math.max(0.006, Math.min(q.halfW, q.halfH) * 0.035);
    const borderCol = entry.hoverZone === "move" || entry.dragZone === "move"
      ? [0.45, 0.98, 0.75, 0.98]
      : [0.22, 0.82, 1.0, 0.95];

    // 4 bords du tableau
    for (let i = 0; i < 4; i++) {
      const a = cPts[i];
      const b = cPts[(i + 1) % 4];
      const dir = G.vSub(b, a);
      const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
      const side = G.vCross(q.normal, [dir[0] / len, dir[1] / len, dir[2] / len]);
      const off = [side[0] * thick, side[1] * thick, side[2] * thick];
      em.emitSegmentRibbon(a, q.normal, off, b, q.normal, off, borderCol[0], borderCol[1], borderCol[2], borderCol[3], 0.0);
    }

    // Croix centrale de déplacement
    const crossLen = Math.min(q.halfW, q.halfH) * 0.18;
    const rxOff = [q.rx[0] * thick, q.rx[1] * thick, q.rx[2] * thick];
    const ryOff = [q.ry[0] * thick, q.ry[1] * thick, q.ry[2] * thick];
    em.emitSegmentRibbon(
      G.vAddScaled(ctr, q.rx, -crossLen), q.normal, ryOff,
      G.vAddScaled(ctr, q.rx, crossLen), q.normal, ryOff,
      borderCol[0], borderCol[1], borderCol[2], 0.95, 0.0
    );
    em.emitSegmentRibbon(
      G.vAddScaled(ctr, q.ry, -crossLen), q.normal, rxOff,
      G.vAddScaled(ctr, q.ry, crossLen), q.normal, rxOff,
      borderCol[0], borderCol[1], borderCol[2], 0.95, 0.0
    );

    // 4 poignées de scale aux coins
    const handleR = Math.max(0.016, Math.min(q.halfW, q.halfH) * 0.095);
    const scaleCol = (entry.hoverZone === "scale" || entry.dragZone === "scale")
      ? [1.0, 0.85, 0.22, 1.0]
      : [1.0, 0.56, 0.24, 0.96];
    for (let i = 0; i < 4; i++) {
      em.emitDisk(cPts[i], q.normal, q.rx, q.ry, handleR, handleR, 10, scaleCol[0], scaleCol[1], scaleCol[2], scaleCol[3]);
    }

    renderer.setDynamicMesh(slotId, em.pos, em.col, em.getCount(), q.layer);
  }

  function ensureTableauCanvas(entry) {
    if (entry.canvas && entry.ctx) return true;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return false;
    const canvas = document.createElement("canvas");
    canvas.width = TABLEAU_CANVAS_SIZE;
    canvas.height = TABLEAU_CANVAS_SIZE;
    let ctx2d = null;
    try { ctx2d = canvas.getContext("2d"); } catch (_) { ctx2d = null; }
    entry.canvas = canvas;
    entry.ctx = ctx2d;
    entry.tableauDirty = true;
    return Boolean(ctx2d);
  }

  function releaseTableauCanvas(entry) {
    if (!entry) return;
    if (entry.canvas) {
      try {
        entry.canvas.width = 0;
        entry.canvas.height = 0;
      } catch (_) {}
    }
    entry.canvas = null;
    entry.ctx = null;
    entry.tableauDirty = true;
  }

  function flushQuad(entry, renderer) {
    const slotId = "mg_" + entry.spec.id;
    const gizmoSlotId = "mg_gizmo_" + entry.spec.id;
    if (renderer) {
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(slotId);
        renderer.removeSlot(gizmoSlotId);
      } else {
        if (typeof renderer.setDynamicTexturedQuad === "function") {
          renderer.setDynamicTexturedQuad(slotId, null, null, 0, null, 0, "scene");
          renderer.setDynamicTexturedQuad(slotId, null, null, 0, null, 0, "sky");
        }
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh(gizmoSlotId, null, null, 0, "scene");
          renderer.setDynamicMesh(gizmoSlotId, null, null, 0, "sky");
        }
      }
    }
    entry.quadInfo = null;
    releaseTableauCanvas(entry);
  }

  function ensureOverlayContainer() {
    if (typeof document === "undefined") return null;
    let overlay = document.getElementById("h2-minigame-overlay");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = "h2-minigame-overlay";
      document.body.appendChild(overlay);
    }
    return overlay;
  }

  function closeActive(result) {
    if (!activeSession) return false;
    const sess = activeSession;
    activeSession = null;

    if (sess.escHandler && typeof window !== "undefined") {
      window.removeEventListener("keydown", sess.escHandler, true);
    }
    if (sess.backRegistered && sharedCtx && sharedCtx.backNavigation && typeof sharedCtx.backNavigation.unregisterHandler === "function") {
      sharedCtx.backNavigation.unregisterHandler("minigame-overlay");
    }
    if (typeof sess.unmount === "function") {
      try { sess.unmount(); } catch (err) { console.warn("[H2MiniGameHost] unmount error:", err); }
    }
    if (sess.containerEl) {
      sess.containerEl.innerHTML = "";
      sess.containerEl.classList.remove("is-open");
      sess.containerEl.classList.remove("is-scene-backdrop");
    }
    if (typeof document !== "undefined" && document.body && document.body.classList) {
      document.body.classList.remove("h2-minigame-open");
      document.body.classList.remove("h2-minigame-scene-backdrop");
    }

    const entry = mountedEntries.get(sess.id);
    if (entry) {
      if (result && Number.isFinite(Number(result.score))) {
        entry.lastScore = Math.max(0, Math.floor(Number(result.score)));
        entry.bestScore = Math.max(entry.bestScore, saveBestScore(sess.id, entry.lastScore));
      }
      if (result && Number.isFinite(Number(result.bestScore))) {
        entry.bestScore = Math.max(entry.bestScore, saveBestScore(sess.id, Number(result.bestScore)));
      }
      entry.tableauDirty = true;
    }

    if (result && result.score > 0 && sharedCtx && typeof sharedCtx.showToast === "function" && entry) {
      sharedCtx.showToast((entry.spec.icon || "🎮") + " " + entry.spec.label + " · Score : " + result.score);
    }
    return true;
  }

  function openGame(id, options) {
    const entry = mountedEntries.get(String(id || ""));
    if (!entry || !entry.spec || typeof entry.spec.mount !== "function") return false;
    if (activeSession) {
      closeActive({ cancelled: true });
    }

    if (!entry.params.enabled) {
      entry.api.setParam("enabled", true);
    }

    const overlay = ensureOverlayContainer();
    if (!overlay) return false;
    const sceneBackdrop = Boolean(
      (options && options.sceneBackdrop !== undefined)
        ? options.sceneBackdrop
        : entry.spec.sceneBackdrop
    );
    overlay.innerHTML = "";
    overlay.classList.add("is-open");
    overlay.classList.toggle("is-scene-backdrop", sceneBackdrop);
    if (typeof document !== "undefined" && document.body && document.body.classList) {
      document.body.classList.add("h2-minigame-open");
      document.body.classList.toggle("h2-minigame-scene-backdrop", sceneBackdrop);
    }

    const hostApi = {
      id: entry.spec.id,
      params: cloneJson(entry.params, {}),
      sceneBackdrop,
      bestScore: entry.bestScore,
      saveBestScore(score) {
        const best = saveBestScore(entry.spec.id, score);
        entry.bestScore = Math.max(entry.bestScore, best);
        entry.tableauDirty = true;
        return entry.bestScore;
      },
      exit(result) {
        closeActive(result || { cancelled: false });
      },
      showToast: sharedCtx && typeof sharedCtx.showToast === "function" ? sharedCtx.showToast : function () {}
    };

    let unmountFn = null;
    try {
      unmountFn = entry.spec.mount(overlay, hostApi);
    } catch (err) {
      console.error("[H2MiniGameHost] mount error:", entry.spec.id, err);
      overlay.classList.remove("is-open");
      overlay.classList.remove("is-scene-backdrop");
      overlay.innerHTML = "";
      if (typeof document !== "undefined" && document.body && document.body.classList) {
        document.body.classList.remove("h2-minigame-open");
        document.body.classList.remove("h2-minigame-scene-backdrop");
      }
      return false;
    }

    const escHandler = (ev) => {
      if (ev && ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        closeActive({ cancelled: true });
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener("keydown", escHandler, true);
    }

    let backReg = false;
    if (sharedCtx && sharedCtx.backNavigation && typeof sharedCtx.backNavigation.registerHandler === "function") {
      sharedCtx.backNavigation.registerHandler("minigame-overlay", () => closeActive({ cancelled: true }), 90);
      backReg = true;
      if (typeof sharedCtx.backNavigation.syncHistoryGuard === "function") {
        sharedCtx.backNavigation.syncHistoryGuard(true);
      }
    }

    activeSession = {
      id: entry.spec.id,
      containerEl: overlay,
      sceneBackdrop,
      unmount: typeof unmountFn === "function" ? unmountFn : null,
      escHandler,
      backRegistered: backReg
    };
    return true;
  }

  function mountSingleSpec(spec, ctx) {
    if (!spec || !spec.id || mountedEntries.has(spec.id)) return;
    const renderer = ctx && ctx.renderer;
    const storageKey = STORAGE_PREFIX + spec.id + "_v1";
    const defaults = Object.assign({}, DEFAULT_COMMON_PARAMS, spec.defaultParams || {});
    const initialCfg = (ctx && ctx.config && ctx.config[spec.id] && typeof ctx.config[spec.id] === "object")
      ? ctx.config[spec.id]
      : null;
    const stored = (ctx && ctx.isUserMode) ? null : loadStoredObj(storageKey);
    const params = Object.assign({}, defaults, stored || {}, initialCfg || {});

    const entry = {
      spec,
      params,
      defaults,
      canvas: null,
      ctx: null,
      quadInfo: null,
      geomDirty: true,
      tableauDirty: true,
      lastDrawAt: -1,
      time: 0,
      lastLayer: params.support === "sky" ? "sky" : "scene",
      bestScore: loadBestScore(spec.id),
      lastScore: 0,
      shiftHeld: false,
      hovered: false,
      hoverZone: "",
      dragZone: "",
      dragState: null
    };

    function persist() {
      if (sharedCtx && sharedCtx.isUserMode) return;
      saveStoredObj(storageKey, params);
    }

    function notifyRegistry() {
      if (window.H2Registry && typeof window.H2Registry.notify === "function") {
        window.H2Registry.notify(spec.id, "param");
      }
    }

    function refreshGeometryAndQuad(forceDraw) {
      if (!params.enabled) {
        flushQuad(entry, renderer);
        return;
      }
      const walls = getWallsList(sharedCtx);
      const layer = params.support === "sky" ? "sky" : "scene";
      if (entry.lastLayer !== layer && renderer && typeof renderer.setDynamicTexturedQuad === "function") {
        renderer.setDynamicTexturedQuad("mg_" + spec.id, null, null, 0, null, 0, entry.lastLayer);
        if (typeof renderer.setDynamicMesh === "function") {
          renderer.setDynamicMesh("mg_gizmo_" + spec.id, null, null, 0, entry.lastLayer);
        }
        entry.lastLayer = layer;
        entry.geomDirty = true;
      }
      if (entry.geomDirty || !entry.quadInfo) {
        entry.quadInfo = layer === "sky"
          ? buildSkyTableauQuad(params, spec.aspect || 1.0, renderer)
          : buildSceneTableauQuad(params, spec.aspect || 1.0, walls);
        entry.geomDirty = false;
      }
      if (forceDraw || entry.tableauDirty || !entry.canvas) {
        ensureTableauCanvas(entry);
        drawFramedTableau(entry, entry.time);
        entry.tableauDirty = false;
        entry.lastDrawAt = entry.time;
      }
      if (entry.quadInfo && renderer && typeof renderer.setDynamicTexturedQuad === "function") {
        renderer.setDynamicTexturedQuad(
          "mg_" + spec.id,
          entry.quadInfo.geom.positions,
          entry.quadInfo.geom.uvs,
          entry.quadInfo.geom.vertexCount,
          entry.canvas,
          clamp(params.opacity, 0.15, 1.0),
          entry.quadInfo.layer
        );
      }
      updateGizmoMesh(entry, renderer);
    }

    function applyPreset(next) {
      if (!next || typeof next !== "object") return;
      const keys = Object.keys(defaults);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (next[k] !== undefined) {
          params[k] = next[k];
        }
      }
      params.enabled = Boolean(params.enabled);
      params.u = clamp(params.u, 0.04, 0.96);
      params.v = clamp(params.v, 0.04, 0.96);
      params.scale = clamp(params.scale, 0.15, 2.5);
      params.opacity = clamp(params.opacity, 0.15, 1.0);
      entry.geomDirty = true;
      entry.tableauDirty = true;
      persist();
      refreshGeometryAndQuad(true);
    }

    const api = {
      params,
      isEnabled() {
        return Boolean(params.enabled);
      },
      setParam(key, value) {
        if (key === "enabled") params.enabled = Boolean(value);
        else if (key === "u" || key === "v") params[key] = clamp(value, 0.04, 0.96);
        else if (key === "scale") params.scale = clamp(value, 0.15, 2.5);
        else if (key === "opacity") params.opacity = clamp(value, 0.15, 1.0);
        else params[key] = value;
        entry.geomDirty = true;
        entry.tableauDirty = true;
        persist();
        refreshGeometryAndQuad(true);
        return true;
      },
      applyPreset,
      exportPreset() {
        return cloneJson(params, { enabled: false });
      },
      reset() {
        const wasEnabled = Boolean(params.enabled);
        Object.assign(params, defaults);
        params.enabled = wasEnabled;
        entry.geomDirty = true;
        entry.tableauDirty = true;
        persist();
        refreshGeometryAndQuad(true);
      },
      getFocusPoint() {
        if (!params.enabled) return null;
        if (!entry.quadInfo) refreshGeometryAndQuad(false);
        return entry.quadInfo ? entry.quadInfo.center.slice() : null;
      },
      openGame() {
        return openGame(spec.id);
      },
      step(dt) {
        if (!params.enabled) {
          if (entry.quadInfo) flushQuad(entry, renderer);
          return;
        }
        entry.time += Math.max(0.0, Math.min(0.1, Number(dt) || 0.016));
        const interval = (entry.hovered || entry.shiftHeld) ? (1 / 30) : (1 / 15);
        const needRedraw = entry.tableauDirty || (entry.time - entry.lastDrawAt >= interval);
        refreshGeometryAndQuad(needRedraw);
      },
      hitTest(clientX, clientY, canvasEl, cam) {
        if (!params.enabled) return null;
        if (!entry.quadInfo) refreshGeometryAndQuad(false);
        if (!entry.quadInfo) return null;
        const G = window.H2CreatureGeom;
        if (!G) return null;
        const ray = G.rayFromClient(clientX, clientY, canvasEl, cam);
        return rayIntersectTableau(ray, entry.quadInfo);
      },
      onShiftKey(held) {
        const next = Boolean(held) && !(sharedCtx && sharedCtx.isUserMode);
        if (entry.shiftHeld === next) return;
        entry.shiftHeld = next;
        if (!next) {
          entry.hoverZone = "";
          entry.dragZone = "";
          if (entry.dragState) {
            entry.dragState = null;
            persist();
          }
        }
        entry.tableauDirty = true;
        updateGizmoMesh(entry, renderer);
      },
      onShiftHover(clientX, clientY, canvasEl, cam) {
        if (!params.enabled || (sharedCtx && sharedCtx.isUserMode)) return null;
        const hit = api.hitTest(clientX, clientY, canvasEl, cam);
        const nextHov = Boolean(hit);
        const nextZone = hit ? hit.zone : "";
        if (entry.hovered !== nextHov || entry.hoverZone !== nextZone) {
          entry.hovered = nextHov;
          entry.hoverZone = nextZone;
          entry.tableauDirty = true;
          refreshGeometryAndQuad(true);
        } else {
          updateGizmoMesh(entry, renderer);
        }
        if (!hit) return null;
        return {
          hit: true,
          zone: hit.zone,
          cursor: hit.cursor,
          label: spec.label + (hit.zone === "scale"
            ? " · Redimensionner (glisser ou molette)"
            : " · Déplacer (glisser) · Coins / Clic D / Molette = taille")
        };
      },
      onShiftDown(clientX, clientY, button, canvasEl, cam) {
        if (!params.enabled || (sharedCtx && sharedCtx.isUserMode)) return false;
        const hit = api.hitTest(clientX, clientY, canvasEl, cam);

        if (button === 0) {
          if (!hit) return false;
          entry.hoverZone = hit.zone;
          entry.dragZone = hit.zone;
          if (hit.zone === "scale" && entry.quadInfo) {
            const initDistWorld = Math.max(
              0.04,
              Math.hypot(
                hit.pos[0] - entry.quadInfo.center[0],
                hit.pos[1] - entry.quadInfo.center[1],
                hit.pos[2] - entry.quadInfo.center[2]
              )
            );
            entry.dragState = {
              mode: "scale",
              startX: clientX,
              startY: clientY,
              initScale: params.scale,
              initDistWorld,
              pivotWorld: entry.quadInfo.center.slice()
            };
          } else {
            entry.dragState = {
              mode: "move",
              startX: clientX,
              startY: clientY
            };
          }
          entry.tableauDirty = true;
          refreshGeometryAndQuad(true);
          return true;
        }
        if (button === 2) {
          const shiftMods = window.H2Registry && typeof window.H2Registry.getShiftManipulableModules === "function"
            ? window.H2Registry.getShiftManipulableModules()
            : [];
          const isSoleShiftMod = shiftMods.length === 1 && shiftMods[0].id === spec.id;
          if (!hit && !isSoleShiftMod) return false;
          entry.dragZone = "scale";
          entry.dragState = {
            mode: "scale-drag",
            startX: clientX,
            startY: clientY,
            initScale: params.scale
          };
          entry.tableauDirty = true;
          refreshGeometryAndQuad(true);
          return true;
        }
        return false;
      },
      onShiftMove(clientX, clientY, canvasEl, cam) {
        if (!entry.dragState || !params.enabled) return false;
        const walls = getWallsList(sharedCtx);

        if (entry.dragState.mode === "move") {
          const hitSurf = rayToPlacementSurface(clientX, clientY, canvasEl, cam, params.support, walls, renderer);
          if (hitSurf) {
            if (hitSurf.support === "sky") {
              params.yawDeg = hitSurf.yawDeg;
              params.pitchDeg = hitSurf.pitchDeg;
            } else {
              params.wall = hitSurf.wall;
              params.u = hitSurf.u;
              params.v = hitSurf.v;
            }
            entry.geomDirty = true;
            refreshGeometryAndQuad(false);
            notifyRegistry();
          }
          return true;
        }

        if (entry.dragState.mode === "scale") {
          const G = window.H2CreatureGeom;
          const ray = G ? G.rayFromClient(clientX, clientY, canvasEl, cam) : null;
          let updated = false;
          if (ray && entry.quadInfo && entry.dragState.pivotWorld && entry.dragState.initDistWorld > 1e-4) {
            const denom = G.vDot(ray.dir, entry.quadInfo.normal);
            if (Math.abs(denom) > 1e-4) {
              const t = G.vDot(G.vSub(entry.dragState.pivotWorld, ray.origin), entry.quadInfo.normal) / denom;
              if (t > 0.02) {
                const p = G.vAddScaled(ray.origin, ray.dir, t);
                const distNow = Math.hypot(
                  p[0] - entry.dragState.pivotWorld[0],
                  p[1] - entry.dragState.pivotWorld[1],
                  p[2] - entry.dragState.pivotWorld[2]
                );
                const ratio = distNow / entry.dragState.initDistWorld;
                params.scale = Number(clamp(entry.dragState.initScale * ratio, 0.15, 2.5).toFixed(3));
                updated = true;
              }
            }
          }
          if (!updated) {
            const dx = clientX - entry.dragState.startX;
            const dy = clientY - entry.dragState.startY;
            params.scale = Number(clamp(entry.dragState.initScale * Math.exp((dx - dy) * 0.008), 0.15, 2.5).toFixed(3));
          }
          entry.geomDirty = true;
          refreshGeometryAndQuad(false);
          notifyRegistry();
          return true;
        }

        if (entry.dragState.mode === "scale-drag") {
          const dx = clientX - entry.dragState.startX;
          const dy = clientY - entry.dragState.startY;
          params.scale = Number(clamp(entry.dragState.initScale * Math.exp((dx - dy) * 0.008), 0.15, 2.5).toFixed(3));
          entry.geomDirty = true;
          refreshGeometryAndQuad(false);
          notifyRegistry();
          return true;
        }

        return false;
      },
      onShiftUp() {
        if (!entry.dragState) return false;
        entry.dragState = null;
        entry.dragZone = "";
        persist();
        entry.tableauDirty = true;
        refreshGeometryAndQuad(true);
        notifyRegistry();
        return true;
      },
      onShiftWheel(clientX, clientY, deltaY, canvasEl, cam) {
        if (!params.enabled || (sharedCtx && sharedCtx.isUserMode)) return false;
        const hit = api.hitTest(clientX, clientY, canvasEl, cam);
        const shiftMods = window.H2Registry && typeof window.H2Registry.getShiftManipulableModules === "function"
          ? window.H2Registry.getShiftManipulableModules()
          : [];
        const isSoleShiftMod = shiftMods.length === 1 && shiftMods[0].id === spec.id;
        if (!hit && !isSoleShiftMod) return false;
        const factor = Math.exp(-Number(deltaY || 0) * 0.0018);
        params.scale = Number(clamp(params.scale * factor, 0.15, 2.5).toFixed(3));
        entry.geomDirty = true;
        refreshGeometryAndQuad(false);
        persist();
        notifyRegistry();
        return true;
      }
    };

    entry.api = api;
    mountedEntries.set(spec.id, entry);

    const wallOpts = WALL_NAMES.map((w) => ({ value: w, label: "Mur " + w }));
    const baseSchema = [
      {
        key: "support",
        label: "Support",
        type: "select",
        options: [
          { value: "scene", label: "7 Murs (Salle)" },
          { value: "sky", label: "SkySphere 360°" }
        ]
      },
      { key: "wall", label: "Mur (7 Murs)", type: "select", options: wallOpts },
      { key: "u", label: "Position X (U)", type: "range", min: 0.04, max: 0.96, step: 0.01 },
      { key: "v", label: "Position Y (V)", type: "range", min: 0.04, max: 0.96, step: 0.01 },
      { key: "yawDeg", label: "Azimut 360°", type: "range", min: -180, max: 180, step: 1 },
      { key: "pitchDeg", label: "Élévation 360°", type: "range", min: -75, max: 75, step: 1 },
      { key: "scale", label: "Taille (Shift)", type: "range", min: 0.15, max: 2.50, step: 0.02 },
      { key: "rotDeg", label: "Rotation", type: "range", min: -180, max: 180, step: 1 },
      { key: "opacity", label: "Opacité", type: "range", min: 0.15, max: 1.0, step: 0.05 },
      {
        key: "frameStyle",
        label: "Style tableau",
        type: "select",
        options: [
          { value: "gallery", label: "Cadre Musée" },
          { value: "neon", label: "Cadre Arcade" },
          { value: "minimal", label: "Minimal" }
        ]
      },
      { key: "showHint", label: "Indice clic long", type: "boolean" }
    ];

    const fullSchema = baseSchema.concat(Array.isArray(spec.extraSchema) ? spec.extraSchema : []);

    if (window.H2Registry && typeof window.H2Registry.register === "function") {
      window.H2Registry.register({
        id: spec.id,
        label: spec.label || spec.id,
        desc: spec.desc || "Mini-jeu en tableau 3D (clic long pour jouer, Shift pour placer/scaler).",
        category: "minigames",
        tags: Array.isArray(spec.tags) ? spec.tags : ["minijeu", "interactif", "7murs", "360"],
        scriptFile: spec.scriptFile || ("modules/minigames/" + spec.id + ".js"),
        configKey: spec.id,
        kbEstimate: Number(spec.kbEstimate) || 120,
        managedByApp: false,
        api,
        schema: fullSchema,
        actions: [
          {
            label: "▶ Jouer (Entrer)",
            onClick() {
              openGame(spec.id);
            }
          },
          {
            label: "🎯 Viser le tableau",
            onClick(modApi) {
              if (window.H2Studio && typeof window.H2Studio.focusCameraOnModule === "function") {
                window.H2Studio.focusCameraOnModule(modApi, spec.label || spec.id);
              }
            }
          },
          {
            label: "↺ Réinitialiser",
            onClick(modApi) {
              if (modApi && typeof modApi.reset === "function") modApi.reset();
            }
          }
        ]
      });
    }

    if (params.enabled) {
      refreshGeometryAndQuad(true);
    }
  }

  function registerGame(spec) {
    if (!spec || !spec.id) return false;
    const id = String(spec.id);
    if (!gameSpecs.has(id)) {
      gameOrder.push(id);
    }
    gameSpecs.set(id, spec);
    if (sharedCtx) {
      mountSingleSpec(spec, sharedCtx);
    }
    return true;
  }

  function mountAll(ctx) {
    sharedCtx = ctx || {};
    for (let i = 0; i < gameOrder.length; i++) {
      const spec = gameSpecs.get(gameOrder[i]);
      if (spec) mountSingleSpec(spec, sharedCtx);
    }
  }

  function hitTestAny(clientX, clientY, canvas, camera) {
    let best = null;
    for (const [id, entry] of mountedEntries.entries()) {
      if (!entry.params.enabled || !entry.api) continue;
      const hit = entry.api.hitTest(clientX, clientY, canvas, camera);
      if (hit && (!best || hit.t < best.hit.t)) {
        best = { id, entry, hit };
      }
    }
    return best;
  }

  function handleLongPress(clientX, clientY, canvas, camera) {
    if (activeSession) return true;
    const best = hitTestAny(clientX, clientY, canvas, camera);
    if (!best) return false;
    return openGame(best.id);
  }

  function handleShortTap(clientX, clientY, canvas, camera) {
    if (activeSession) return true;
    const best = hitTestAny(clientX, clientY, canvas, camera);
    if (!best) return false;
    if (sharedCtx && typeof sharedCtx.showToast === "function") {
      sharedCtx.showToast("Maintenir (clic long) sur « " + best.entry.spec.label + " » pour jouer");
    }
    return true;
  }

  function isAnyActive() {
    return Boolean(activeSession);
  }

  function isSceneBackdropActive() {
    return Boolean(activeSession && activeSession.sceneBackdrop);
  }

  window.H2MiniGameHost = {
    registerGame,
    mountAll,
    openGame,
    closeActive,
    isAnyActive,
    isSceneBackdropActive,
    hitTestAny,
    handleLongPress,
    handleShortTap
  };
})();
