// Géométrie canonique des 7 murs de L'Hybride :
// FRONT, BACK, COUR, JAR, SOL, TOP_COUR, TOP_JAR.
(function () {
  const WALL_NAMES = ["FRONT", "BACK", "COUR", "JAR", "SOL", "TOP_COUR", "TOP_JAR"];
  const WALL_COLORS = [
    "#33a6ff", // FRONT
    "#f27340", // BACK
    "#40d973", // COUR
    "#d959d9", // JAR
    "#f2d940", // SOL
    "#4de6e6", // TOP_COUR
    "#b373f2"  // TOP_JAR
  ];
  const UPACK_MASTER_WIDTH = 5024;
  const UPACK_MASTER_HEIGHT = 5312;
  const UPACK_WALL_RECTS = [
    { name: "FRONT", x: 0, y: 0, w: 2400, h: 1472 },
    { name: "BACK", x: 0, y: 1472, w: 2400, h: 1472 },
    { name: "COUR", x: 2400, y: 1008, w: 2624, h: 1072 },
    { name: "JAR", x: 2400, y: 3680, w: 2624, h: 784 },
    { name: "SOL", x: 0, y: 2944, w: 2400, h: 2368 },
    { name: "TOP_COUR", x: 2400, y: 0, w: 2624, h: 1008 },
    { name: "TOP_JAR", x: 2400, y: 2080, w: 2624, h: 1600 }
  ];

  const SCENE2D_MASTER_WIDTH = 10048;
  const SCENE2D_MASTER_HEIGHT = 4752;
  const SCENE2D_WALL_RECTS = [
    { name: "FRONT", x: 2624, y: 912, w: 2400, h: 1472 },
    { name: "BACK", x: 7648, y: 912, w: 2400, h: 1472 },
    { name: "COUR", x: 5024, y: 1312, w: 2624, h: 1072 },
    { name: "JAR", x: 0, y: 1600, w: 2624, h: 784 },
    { name: "SOL", x: 2624, y: 2384, w: 2400, h: 2368 },
    { name: "TOP_COUR", x: 5024, y: 304, w: 2624, h: 1008 },
    { name: "TOP_JAR", x: 0, y: 0, w: 2624, h: 1600 }
  ];

  const VUETOP_MASTER_WIDTH = 6864;
  const VUETOP_MASTER_HEIGHT = 5568;
  const VUETOP_WALL_RECTS = [
    { name: "FRONT", x: 2384, y: 0, w: 2400, h: 1472, rot: 0 },
    { name: "BACK", x: 2384, y: 4096, w: 2400, h: 1472, rot: 180 },
    { name: "COUR", x: 4784, y: 1472, w: 1072, h: 2624, rot: 90 },
    { name: "JAR", x: 1600, y: 1472, w: 784, h: 2624, rot: 270 },
    { name: "SOL", x: 2384, y: 1472, w: 2400, h: 2368, rot: 0 },
    { name: "TOP_COUR", x: 5856, y: 1472, w: 1008, h: 2624, rot: 90 },
    { name: "TOP_JAR", x: 0, y: 1472, w: 1600, h: 2624, rot: 270 }
  ];

  const DEFAULT_RIDGE_MODE = "average";
  const RIDGE_PRESETS = {
    average: { id: "average", label: "Moyenne FRONT/BACK (256, 1450)", peakX: 256.0, peakY: 1450.0 },
    front: { id: "front", label: "Calé FRONT (252, 1452)", peakX: 252.0, peakY: 1452.0 },
    back: { id: "back", label: "Calé BACK (260, 1447)", peakX: 260.0, peakY: 1447.0 },
    centered: { id: "centered", label: "Centré symétrique (0, 1450)", peakX: 0.0, peakY: 1450.0 }
  };

  function normalizeRidgeMode(mode) {
    if (typeof mode === "boolean") return mode ? "average" : "front";
    if (typeof mode === "string" && Object.prototype.hasOwnProperty.call(RIDGE_PRESETS, mode)) {
      return mode;
    }
    return DEFAULT_RIDGE_MODE;
  }

  function getRidgePreset(mode) {
    const id = normalizeRidgeMode(mode);
    const src = RIDGE_PRESETS[id] || RIDGE_PRESETS.average;
    return { id: src.id, label: src.label, peakX: src.peakX, peakY: src.peakY };
  }

  function resolveRidgeMode(roomCfg) {
    if (!roomCfg || typeof roomCfg !== "object") return DEFAULT_RIDGE_MODE;
    if (typeof roomCfg.ridgeMode === "string" && Object.prototype.hasOwnProperty.call(RIDGE_PRESETS, roomCfg.ridgeMode)) {
      return roomCfg.ridgeMode;
    }
    if (typeof roomCfg.ridgeAverage === "boolean") {
      return roomCfg.ridgeAverage ? "average" : "front";
    }
    if (typeof roomCfg.peakX === "number" || typeof roomCfg.peakY === "number") {
      const px = typeof roomCfg.peakX === "number" ? roomCfg.peakX : RIDGE_PRESETS.average.peakX;
      const py = typeof roomCfg.peakY === "number" ? roomCfg.peakY : RIDGE_PRESETS.average.peakY;
      let bestId = DEFAULT_RIDGE_MODE;
      let bestDist = Infinity;
      const keys = Object.keys(RIDGE_PRESETS);
      for (let i = 0; i < keys.length; i++) {
        const p = RIDGE_PRESETS[keys[i]];
        const d = Math.hypot(px - p.peakX, py - p.peakY);
        if (d < bestDist) {
          bestDist = d;
          bestId = p.id;
        }
      }
      return bestId;
    }
    return DEFAULT_RIDGE_MODE;
  }

  function isAverageRidge(roomCfg) {
    return resolveRidgeMode(roomCfg) === "average";
  }

  function getWallLayoutConfig(layout) {
    if (layout === "scene2d") {
      return {
        rects: SCENE2D_WALL_RECTS,
        masterW: SCENE2D_MASTER_WIDTH,
        masterH: SCENE2D_MASTER_HEIGHT
      };
    }
    if (layout === "vuetop") {
      return {
        rects: VUETOP_WALL_RECTS,
        masterW: VUETOP_MASTER_WIDTH,
        masterH: VUETOP_MASTER_HEIGHT
      };
    }
    return {
      rects: UPACK_WALL_RECTS,
      masterW: UPACK_MASTER_WIDTH,
      masterH: UPACK_MASTER_HEIGHT
    };
  }

  function getRotatedQuadPoints(quadPts, rotDeg) {
    if (rotDeg === 90) return [quadPts[3], quadPts[0], quadPts[1], quadPts[2]];
    if (rotDeg === 180) return [quadPts[2], quadPts[3], quadPts[0], quadPts[1]];
    if (rotDeg === 270) return [quadPts[1], quadPts[2], quadPts[3], quadPts[0]];
    return quadPts;
  }

  function getEquirectJarBackYawOffset(eyePos, roomCfg) {
    const room = Object.assign({ scale: 0.001, width: 2400.0, depth: 2624.0 }, roomCfg || {});
    const w2 = (room.width * 0.5) * room.scale;
    const d2 = (room.depth * 0.5) * room.scale;
    const ex = eyePos && typeof eyePos[0] === "number" ? eyePos[0] : 0.0;
    const ez = eyePos && typeof eyePos[2] === "number" ? eyePos[2] : 0.0;
    return Math.atan2(w2 + ex, d2 - ez);
  }

  function getSkySeamJarBackYawDeg(eyePos, roomCfg) {
    return -(getEquirectJarBackYawOffset(eyePos, roomCfg) * 180.0) / Math.PI;
  }

  function createQuadGeometry(pts) {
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

  function createCroppedFrontGeometry(room) {
    const s = room.scale;
    const w2 = (room.width * 0.5) * s;
    const d2 = (room.depth * 0.5) * s;
    const hCour = room.heightCour * s;
    const hJar = room.heightJar * s;
    const pX = room.peakX * s;
    const pY = room.peakY * s;

    const vBl = [-w2, 0.0, -d2];
    const vBr = [w2, 0.0, -d2];
    const vCour = [w2, hCour, -d2];
    const vPeak = [pX, pY, -d2];
    const vJar = [-w2, hJar, -d2];

    const uvBl = [0.0, 1.0];
    const uvBr = [1.0, 1.0];
    const uvCour = [1.0, (room.heightFrontBack - room.heightCour) / room.heightFrontBack];
    const uvPeak = [
      (room.width * 0.5 + room.peakX) / room.width,
      (room.heightFrontBack - room.peakY) / room.heightFrontBack
    ];
    const uvJar = [0.0, (room.heightFrontBack - room.heightJar) / room.heightFrontBack];

    const positions = new Float32Array([
      ...vBl, ...vBr, ...vCour,
      ...vBl, ...vCour, ...vPeak,
      ...vBl, ...vPeak, ...vJar
    ]);
    const uvs = new Float32Array([
      ...uvBl, ...uvBr, ...uvCour,
      ...uvBl, ...uvCour, ...uvPeak,
      ...uvBl, ...uvPeak, ...uvJar
    ]);
    return { positions, uvs, vertexCount: 9 };
  }

  function createCroppedBackGeometry(room) {
    const s = room.scale;
    const w2 = (room.width * 0.5) * s;
    const d2 = (room.depth * 0.5) * s;
    const hCour = room.heightCour * s;
    const hJar = room.heightJar * s;
    const pX = room.peakX * s;
    const pY = room.peakY * s;

    const bBl = [w2, 0.0, d2];
    const bBr = [-w2, 0.0, d2];
    const bJar = [-w2, hJar, d2];
    const bPeak = [pX, pY, d2];
    const bCour = [w2, hCour, d2];

    const uvBl = [0.0, 1.0];
    const uvBr = [1.0, 1.0];
    const uvJar = [1.0, (room.heightFrontBack - room.heightJar) / room.heightFrontBack];
    const uvPeak = [
      (room.width * 0.5 - room.peakX) / room.width,
      (room.heightFrontBack - room.peakY) / room.heightFrontBack
    ];
    const uvCour = [0.0, (room.heightFrontBack - room.heightCour) / room.heightFrontBack];

    const positions = new Float32Array([
      ...bBl, ...bBr, ...bJar,
      ...bBl, ...bJar, ...bPeak,
      ...bBl, ...bPeak, ...bCour
    ]);
    const uvs = new Float32Array([
      ...uvBl, ...uvBr, ...uvJar,
      ...uvBl, ...uvJar, ...uvPeak,
      ...uvBl, ...uvPeak, ...uvCour
    ]);
    return { positions, uvs, vertexCount: 9 };
  }

  function createFallbackCanvas(wallIdx) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    const color = WALL_COLORS[wallIdx] || "#50d0ff";

    ctx.fillStyle = "#101622";
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(255,255,255,0.14)";
    ctx.lineWidth = 2;
    for (let i = 64; i < 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 504);

    ctx.fillStyle = color;
    ctx.font = "bold 46px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(WALL_NAMES[wallIdx], 256, 256);
    return canvas;
  }

  function createFallbackSkyCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#0b111c";
    ctx.fillRect(0, 0, 1024, 512);

    ctx.strokeStyle = "rgba(85, 212, 255, 0.22)";
    ctx.lineWidth = 1;
    for (let x = 0; x <= 1024; x += 128) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 512);
      ctx.stroke();
    }
    for (let y = 0; y <= 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(1024, y);
      ctx.stroke();
    }

    ctx.fillStyle = "rgba(130, 220, 255, 0.55)";
    ctx.font = "bold 24px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("JAR (-X)", 256, 256);
    ctx.fillText("FRONT (-Z)", 512, 256);
    ctx.fillText("COUR (+X)", 768, 256);
    return canvas;
  }

  function buildSkySphere(radius = 7.0, radialSegments = 64, rings = 32) {
    const triCount = radialSegments * rings * 2;
    const positions = new Float32Array(triCount * 3 * 3);
    const uvs = new Float32Array(triCount * 3 * 2);
    let pOff = 0;
    let uOff = 0;

    function vertAt(u, v) {
      const phi = (0.5 - v) * Math.PI;
      const theta = (u - 0.5) * Math.PI * 2.0;
      const cosPhi = Math.cos(phi);
      return [
        radius * cosPhi * Math.sin(theta),
        radius * Math.sin(phi),
        -radius * cosPhi * Math.cos(theta)
      ];
    }

    function pushVert(pos, u, v) {
      positions[pOff++] = pos[0];
      positions[pOff++] = pos[1];
      positions[pOff++] = pos[2];
      uvs[uOff++] = u;
      uvs[uOff++] = v;
    }

    for (let iy = 0; iy < rings; iy++) {
      const v0 = iy / rings;
      const v1 = (iy + 1) / rings;
      for (let ix = 0; ix < radialSegments; ix++) {
        const u0 = ix / radialSegments;
        const u1 = (ix + 1) / radialSegments;

        const p00 = vertAt(u0, v0);
        const p10 = vertAt(u1, v0);
        const p11 = vertAt(u1, v1);
        const p01 = vertAt(u0, v1);

        pushVert(p00, u0, v0);
        pushVert(p10, u1, v0);
        pushVert(p11, u1, v1);

        pushVert(p00, u0, v0);
        pushVert(p11, u1, v1);
        pushVert(p01, u0, v1);
      }
    }

    return {
      positions,
      uvs,
      vertexCount: triCount * 3
    };
  }

  window.H2Room = {
    WALL_NAMES,
    WALL_COLORS,
    UPACK_MASTER_WIDTH,
    UPACK_MASTER_HEIGHT,
    UPACK_WALL_RECTS,
    SCENE2D_MASTER_WIDTH,
    SCENE2D_MASTER_HEIGHT,
    SCENE2D_WALL_RECTS,
    VUETOP_MASTER_WIDTH,
    VUETOP_MASTER_HEIGHT,
    VUETOP_WALL_RECTS,
    DEFAULT_RIDGE_MODE,
    RIDGE_PRESETS,
    normalizeRidgeMode,
    getRidgePreset,
    resolveRidgeMode,
    isAverageRidge,
    getWallLayoutConfig,
    getRotatedQuadPoints,
    getEquirectJarBackYawOffset,
    getSkySeamJarBackYawDeg,
    createFallbackCanvas,
    createFallbackSkyCanvas,
    buildSkySphere,
    buildWalls(roomCfg) {
      const room = Object.assign({
        scale: 0.001,
        width: 2400.0,
        depth: 2624.0,
        solDepth: 2368.0,
        heightFrontBack: 1472.0,
        heightCour: 1072.0,
        heightJar: 784.0,
        peakX: RIDGE_PRESETS.average.peakX,
        peakY: RIDGE_PRESETS.average.peakY,
        ridgeMode: DEFAULT_RIDGE_MODE,
        cropFrontBack: true,
        showRoof: true,
        wallAlpha: 0.15
      }, roomCfg || {});
      if (roomCfg && (typeof roomCfg.ridgeMode === "string" || typeof roomCfg.ridgeAverage === "boolean") && typeof roomCfg.peakX !== "number" && typeof roomCfg.peakY !== "number") {
        const preset = getRidgePreset(typeof roomCfg.ridgeMode === "string" ? roomCfg.ridgeMode : roomCfg.ridgeAverage);
        room.ridgeMode = preset.id;
        room.peakX = preset.peakX;
        room.peakY = preset.peakY;
      }

      const s = room.scale;
      const w2 = (room.width * 0.5) * s;
      const d2 = (room.depth * 0.5) * s;
      const hFb = room.heightFrontBack * s;
      const hCour = room.heightCour * s;
      const hJar = room.heightJar * s;
      const zEndSol = -d2 + room.solDepth * s;
      const pX = room.peakX * s;
      const pY = room.peakY * s;

      const quads = [
        // FRONT
        [[-w2, hFb, -d2], [w2, hFb, -d2], [w2, 0.0, -d2], [-w2, 0.0, -d2]],
        // BACK
        [[w2, hFb, d2], [-w2, hFb, d2], [-w2, 0.0, d2], [w2, 0.0, d2]],
        // COUR
        [[w2, hCour, -d2], [w2, hCour, d2], [w2, 0.0, d2], [w2, 0.0, -d2]],
        // JAR
        [[-w2, hJar, d2], [-w2, hJar, -d2], [-w2, 0.0, -d2], [-w2, 0.0, d2]],
        // SOL
        [[-w2, 0.0, -d2], [w2, 0.0, -d2], [w2, 0.0, zEndSol], [-w2, 0.0, zEndSol]],
        // TOP_COUR
        [[pX, pY, -d2], [pX, pY, d2], [w2, hCour, d2], [w2, hCour, -d2]],
        // TOP_JAR
        [[pX, pY, d2], [pX, pY, -d2], [-w2, hJar, -d2], [-w2, hJar, d2]]
      ];

      return WALL_NAMES.map((name, idx) => {
        let geom;
        if (room.cropFrontBack && idx === 0) {
          geom = createCroppedFrontGeometry(room);
        } else if (room.cropFrontBack && idx === 1) {
          geom = createCroppedBackGeometry(room);
        } else {
          geom = createQuadGeometry(quads[idx]);
        }
        return {
          index: idx,
          name,
          isRoof: idx === 5 || idx === 6,
          quadPoints: quads[idx],
          positions: geom.positions,
          uvs: geom.uvs,
          vertexCount: geom.vertexCount
        };
      });
    }
  };
})();
