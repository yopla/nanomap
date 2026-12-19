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

  const DEFAULT_RIDGE_MODE = "front";
  const RIDGE_PRESETS = {
    front: { id: "front", label: "Calé FRONT (252, 1452)", peakX: 252.0, peakY: 1452.0 },
    average: { id: "average", label: "Moyenne FRONT/BACK (256, 1450)", peakX: 256.0, peakY: 1450.0 },
    back: { id: "back", label: "Calé BACK (260, 1447)", peakX: 260.0, peakY: 1447.0 }
  };

  // Conversion officielle entre unités internes H2 (1000 px = 1 uH2, largeur FRONT = 2.40 uH2)
  // et mètres réels de la salle L'Hybride (base FRONT réelle = 11.43 m).
  const REAL_ROOM_WIDTH_M = 11.43;
  const H2_UNITS_TO_REAL_M = REAL_ROOM_WIDTH_M / 2.4; // 4.7625 m / uH2
  const REAL_M_TO_H2_UNITS = 2.4 / REAL_ROOM_WIDTH_M; // ~0.20997375 uH2 / m
  const REAL_ROOM_DEPTH_M = 2.624 * H2_UNITS_TO_REAL_M; // ~12.4968 m
  const REAL_ROOM_SOL_DEPTH_M = 2.368 * H2_UNITS_TO_REAL_M; // ~11.2776 m

  function realMetersToH2(meters) {
    return (Number(meters) || 0) * REAL_M_TO_H2_UNITS;
  }

  function h2ToRealMeters(h2Units) {
    return (Number(h2Units) || 0) * H2_UNITS_TO_REAL_M;
  }

  function normalizeRidgeMode(mode) {
    if (typeof mode === "boolean") return mode ? "average" : "front";
    if (typeof mode === "string" && Object.prototype.hasOwnProperty.call(RIDGE_PRESETS, mode)) {
      return mode;
    }
    return DEFAULT_RIDGE_MODE;
  }

  function getRidgePreset(mode) {
    const id = normalizeRidgeMode(mode);
    const src = RIDGE_PRESETS[id] || RIDGE_PRESETS.front;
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
      const px = typeof roomCfg.peakX === "number" ? roomCfg.peakX : RIDGE_PRESETS.front.peakX;
      const py = typeof roomCfg.peakY === "number" ? roomCfg.peakY : RIDGE_PRESETS.front.peakY;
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

  function createFallbackCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#0b111c";
      ctx.fillRect(0, 0, 16, 16);
    }
    return canvas;
  }

  function createFallbackSkyCanvas() {
    const canvas = document.createElement("canvas");
    canvas.width = 16;
    canvas.height = 16;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#0b111c";
      ctx.fillRect(0, 0, 16, 16);
    }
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

  function getRoomShaderBounds(walls) {
    const out = new Float32Array([1.2, 1.312, 1.472, 1.072, 0.784, 2.368, 0.252, 1.452]);
    if (!Array.isArray(walls) || walls.length < 7) return out;
    if (walls[0] && walls[0].quadPoints && walls[0].quadPoints.length >= 2) {
      out[0] = Math.abs(walls[0].quadPoints[1][0]) || out[0];
      out[1] = Math.abs(walls[0].quadPoints[0][2]) || out[1];
      out[2] = walls[0].quadPoints[0][1] || out[2];
    }
    if (walls[2] && walls[2].quadPoints && walls[2].quadPoints.length >= 1) {
      out[3] = walls[2].quadPoints[0][1] || out[3];
    }
    if (walls[3] && walls[3].quadPoints && walls[3].quadPoints.length >= 1) {
      out[4] = walls[3].quadPoints[0][1] || out[4];
    }
    if (walls[4] && walls[4].quadPoints && walls[4].quadPoints.length >= 3) {
      out[5] = Math.abs(walls[4].quadPoints[2][2] - walls[4].quadPoints[0][2]) || out[5];
    }
    if (walls[5] && walls[5].quadPoints && walls[5].quadPoints.length >= 1) {
      out[6] = walls[5].quadPoints[0][0];
      out[7] = walls[5].quadPoints[0][1] || out[7];
    }
    return out;
  }

  let _gpuBakeCache = null;

  function getGpuBaker() {
    if (_gpuBakeCache !== null) return _gpuBakeCache;
    _gpuBakeCache = false;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return false;
    try {
      const glCanvas = document.createElement("canvas");
      glCanvas.width = 64;
      glCanvas.height = 64;
      const gl = glCanvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true }) ||
        glCanvas.getContext("webgl", { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: true });
      if (!gl) return false;

      const vsSrc = [
        "attribute vec2 aPos;",
        "void main() { gl_Position = vec4(aPos, 0.0, 1.0); }"
      ].join("\n");
      const fsSrc = [
        "precision highp float;",
        "uniform sampler2D uSky;",
        "uniform vec2 uSize;",
        "uniform vec3 uEye;",
        "uniform float uYawOff;",
        "uniform vec3 uTL;",
        "uniform vec3 uTR;",
        "uniform vec3 uBR;",
        "uniform vec3 uBL;",
        "void main() {",
        "  float u = gl_FragCoord.x / uSize.x;",
        "  float v = 1.0 - (gl_FragCoord.y / uSize.y);",
        "  vec3 leftP = mix(uTL, uBL, v);",
        "  vec3 rightP = mix(uTR, uBR, v);",
        "  vec3 d = normalize(mix(leftP, rightP, u) - uEye);",
        "  float theta = atan(d.x, -d.z);",
        "  float uSky = fract((theta - uYawOff) / 6.28318530718 + 0.5);",
        "  float vSky = clamp(0.5 - asin(clamp(d.y, -1.0, 1.0)) / 3.14159265359, 0.0, 1.0);",
        "  gl_FragColor = vec4(texture2D(uSky, vec2(uSky, vSky)).rgb, 1.0);",
        "}"
      ].join("\n");

      const compile = (type, src) => {
        const sh = gl.createShader(type);
        gl.shaderSource(sh, src);
        gl.compileShader(sh);
        if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
          gl.deleteShader(sh);
          return null;
        }
        return sh;
      };
      const vs = compile(gl.VERTEX_SHADER, vsSrc);
      const fs = compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return false;
      const prog = gl.createProgram();
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl.deleteProgram(prog);
        return false;
      }
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const aPos = gl.getAttribLocation(prog, "aPos");
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      _gpuBakeCache = {
        glCanvas,
        gl,
        prog,
        buf,
        aPos,
        tex,
        uSky: gl.getUniformLocation(prog, "uSky"),
        uSize: gl.getUniformLocation(prog, "uSize"),
        uEye: gl.getUniformLocation(prog, "uEye"),
        uYawOff: gl.getUniformLocation(prog, "uYawOff"),
        uTL: gl.getUniformLocation(prog, "uTL"),
        uTR: gl.getUniformLocation(prog, "uTR"),
        uBR: gl.getUniformLocation(prog, "uBR"),
        uBL: gl.getUniformLocation(prog, "uBL")
      };
      return _gpuBakeCache;
    } catch (_) {
      return false;
    }
  }

  function bakeEquirectToWallsGpu(skyImg, walls, eye, yawOff, maxDim) {
    const baker = getGpuBaker();
    if (!baker) return null;
    const gl = baker.gl;
    try {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, baker.tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, skyImg);
      gl.useProgram(baker.prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, baker.buf);
      gl.enableVertexAttribArray(baker.aPos);
      gl.vertexAttribPointer(baker.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform1i(baker.uSky, 0);
      gl.uniform3f(baker.uEye, eye[0], eye[1], eye[2]);
      gl.uniform1f(baker.uYawOff, yawOff);

      let reqMaxW = 64;
      let reqMaxH = 64;
      const dims = new Array(walls.length);
      for (let wi = 0; wi < walls.length; wi++) {
        const rect = UPACK_WALL_RECTS[wi] || { w: 2400, h: 1472 };
        const scale = maxDim / Math.max(rect.w, rect.h);
        const cw = Math.max(32, Math.round(rect.w * scale));
        const ch = Math.max(32, Math.round(rect.h * scale));
        dims[wi] = { cw, ch };
        if (cw > reqMaxW) reqMaxW = cw;
        if (ch > reqMaxH) reqMaxH = ch;
      }
      if (baker.glCanvas.width < reqMaxW || baker.glCanvas.height < reqMaxH) {
        baker.glCanvas.width = Math.max(baker.glCanvas.width, reqMaxW);
        baker.glCanvas.height = Math.max(baker.glCanvas.height, reqMaxH);
      }
      const glH = baker.glCanvas.height;

      const outCanvases = [];
      for (let wi = 0; wi < walls.length; wi++) {
        const wall = walls[wi];
        const cw = dims[wi].cw;
        const ch = dims[wi].ch;
        const c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        c._h2Static = true;
        const ctx = c.getContext("2d");
        const qp = wall && wall.quadPoints;
        if (!ctx || !qp || qp.length < 4) {
          outCanvases.push(c);
          continue;
        }
        gl.viewport(0, 0, cw, ch);
        gl.uniform2f(baker.uSize, cw, ch);
        gl.uniform3f(baker.uTL, qp[0][0], qp[0][1], qp[0][2]);
        gl.uniform3f(baker.uTR, qp[1][0], qp[1][1], qp[1][2]);
        gl.uniform3f(baker.uBR, qp[2][0], qp[2][1], qp[2][2]);
        gl.uniform3f(baker.uBL, qp[3][0], qp[3][1], qp[3][2]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.drawImage(baker.glCanvas, 0, Math.max(0, glH - ch), cw, ch, 0, 0, cw, ch);
        outCanvases.push(c);
      }
      return outCanvases;
    } catch (_) {
      return null;
    }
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
    REAL_ROOM_WIDTH_M,
    REAL_ROOM_DEPTH_M,
    REAL_ROOM_SOL_DEPTH_M,
    H2_UNITS_TO_REAL_M,
    REAL_M_TO_H2_UNITS,
    realMetersToH2,
    h2ToRealMeters,
    normalizeRidgeMode,
    getRidgePreset,
    resolveRidgeMode,
    isAverageRidge,
    getWallLayoutConfig,
    getRotatedQuadPoints,
    getEquirectJarBackYawOffset,
    getSkySeamJarBackYawDeg,
    getRoomShaderBounds,
    createFallbackCanvas,
    createFallbackSkyCanvas,
    buildSkySphere,
    sliceUpackImageToWalls(img) {
      if (!img || typeof document === "undefined") return null;
      const iw = img.naturalWidth || img.videoWidth || img.width || 0;
      const ih = img.naturalHeight || img.videoHeight || img.height || 0;
      if (iw <= 0 || ih <= 0) return null;
      const scaleX = iw / UPACK_MASTER_WIDTH;
      const scaleY = ih / UPACK_MASTER_HEIGHT;
      const outCanvases = [];
      for (let wi = 0; wi < WALL_NAMES.length; wi++) {
        const r = UPACK_WALL_RECTS[wi];
        const sx = r.x * scaleX;
        const sy = r.y * scaleY;
        const sw = Math.max(1, r.w * scaleX);
        const sh = Math.max(1, r.h * scaleY);
        const cw = Math.max(2, Math.round(sw));
        const ch = Math.max(2, Math.round(sh));
        const c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext ? c.getContext("2d") : null;
        if (ctx && typeof ctx.drawImage === "function") {
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cw, ch);
        }
        outCanvases.push(c);
      }
      return outCanvases;
    },
    bakeEquirectToWalls(skyImg, walls, eyePos, maxWallDimOrOpts) {
      if (!skyImg || !Array.isArray(walls) || walls.length === 0 || typeof document === "undefined") {
        return null;
      }
      const optsObj = (maxWallDimOrOpts && typeof maxWallDimOrOpts === "object") ? maxWallDimOrOpts : null;
      const maxWallDim = optsObj ? optsObj.maxWallDim : maxWallDimOrOpts;
      const srcW0 = skyImg.naturalWidth || skyImg.videoWidth || skyImg.width || 0;
      const srcH0 = skyImg.naturalHeight || skyImg.videoHeight || skyImg.height || 0;
      if (srcW0 <= 0 || srcH0 <= 0) return null;

      const maxDim = Math.max(64, Math.min(2048, Math.round(Number(maxWallDim) || 1024)));
      const eye = Array.isArray(eyePos) && eyePos.length >= 3
        ? [Number(eyePos[0]) || 0, Number(eyePos[1]) || 0.6, Number(eyePos[2]) || 0]
        : [0.0, 0.6, 0.0];
      const yawOff = optsObj && typeof optsObj.yawOffsetRad === "number"
        ? optsObj.yawOffsetRad
        : (optsObj && optsObj.seamJarBack ? getEquirectJarBackYawOffset(eye, optsObj.roomCfg) : 0.0);

      // Voie rapide GPU WebGL (100x plus rapide que le bake CPU pixel-par-pixel sur mobile & desktop)
      const gpuOut = bakeEquirectToWallsGpu(skyImg, walls, eye, yawOff, maxDim);
      if (gpuOut) return gpuOut;

      const maxSrcW = Math.min(4096, Math.max(2048, maxDim * 3));
      const srcScale = Math.min(1.0, maxSrcW / Math.max(1, srcW0));
      const sw = Math.max(4, Math.round(srcW0 * srcScale));
      const sh = Math.max(4, Math.round(srcH0 * srcScale));
      const srcCanvas = document.createElement("canvas");
      srcCanvas.width = sw;
      srcCanvas.height = sh;
      const sCtx = srcCanvas.getContext("2d");
      if (!sCtx || typeof sCtx.drawImage !== "function" || typeof sCtx.getImageData !== "function") {
        return null;
      }
      sCtx.drawImage(skyImg, 0, 0, sw, sh);
      const srcImgData = sCtx.getImageData(0, 0, sw, sh);
      const sData = srcImgData && srcImgData.data;
      if (!sData) return null;

      const outCanvases = [];

      for (let wi = 0; wi < walls.length; wi++) {
        const wall = walls[wi];
        const rect = UPACK_WALL_RECTS[wi] || { w: 2400, h: 1472 };
        const scale = maxDim / Math.max(rect.w, rect.h);
        const cw = Math.max(32, Math.round(rect.w * scale));
        const ch = Math.max(32, Math.round(rect.h * scale));
        const c = document.createElement("canvas");
        c.width = cw;
        c.height = ch;
        const ctx = c.getContext("2d");
        const qp = wall && wall.quadPoints;
        if (!ctx || !qp || qp.length < 4 || typeof ctx.createImageData !== "function") {
          outCanvases.push(c);
          continue;
        }
        const tl = qp[0], tr = qp[1], br = qp[2], bl = qp[3];
        const dstImg = ctx.createImageData(cw, ch);
        const dData = dstImg.data;

        for (let py = 0; py < ch; py++) {
          const v = (py + 0.5) / ch;
          const topX = tl[0] + (bl[0] - tl[0]) * v;
          const topY = tl[1] + (bl[1] - tl[1]) * v;
          const topZ = tl[2] + (bl[2] - tl[2]) * v;
          const rightX = tr[0] + (br[0] - tr[0]) * v;
          const rightY = tr[1] + (br[1] - tr[1]) * v;
          const rightZ = tr[2] + (br[2] - tr[2]) * v;

          for (let px = 0; px < cw; px++) {
            const u = (px + 0.5) / cw;
            const wx = topX + (rightX - topX) * u;
            const wy = topY + (rightY - topY) * u;
            const wz = topZ + (rightZ - topZ) * u;
            const dx = wx - eye[0];
            const dy = wy - eye[1];
            const dz = wz - eye[2];
            const len = Math.hypot(dx, dy, dz) || 1.0;
            const ny = Math.max(-1.0, Math.min(1.0, dy / len));
            const theta = Math.atan2(dx / len, -(dz / len));
            let uSky = (theta - yawOff) / (Math.PI * 2.0) + 0.5;
            uSky = uSky - Math.floor(uSky);
            const vSky = Math.max(0.0, Math.min(1.0, 0.5 - Math.asin(ny) / Math.PI));

            const fx = uSky * (sw - 1);
            const fy = vSky * (sh - 1);
            const x0 = Math.floor(fx);
            const y0 = Math.floor(fy);
            const x1 = (x0 + 1) % sw;
            const y1 = Math.min(sh - 1, y0 + 1);
            const tx = fx - x0;
            const ty = fy - y0;
            const i00 = (y0 * sw + x0) * 4;
            const i10 = (y0 * sw + x1) * 4;
            const i01 = (y1 * sw + x0) * 4;
            const i11 = (y1 * sw + x1) * 4;
            const oIdx = (py * cw + px) * 4;

            for (let chIdx = 0; chIdx < 3; chIdx++) {
              const a = sData[i00 + chIdx] * (1 - tx) + sData[i10 + chIdx] * tx;
              const b = sData[i01 + chIdx] * (1 - tx) + sData[i11 + chIdx] * tx;
              dData[oIdx + chIdx] = Math.round(a * (1 - ty) + b * ty);
            }
            dData[oIdx + 3] = 255;
          }
        }
        ctx.putImageData(dstImg, 0, 0);
        outCanvases.push(c);
      }
      return outCanvases;
    },
    buildWalls(roomCfg) {
      const room = Object.assign({
        scale: 0.001,
        width: 2400.0,
        depth: 2624.0,
        solDepth: 2368.0,
        heightFrontBack: 1472.0,
        heightCour: 1072.0,
        heightJar: 784.0,
        peakX: RIDGE_PRESETS.front.peakX,
        peakY: RIDGE_PRESETS.front.peakY,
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
