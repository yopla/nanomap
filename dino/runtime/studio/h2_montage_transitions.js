// Moteur de compositing GPU (WebGL2/WebGL1 + repli Canvas 2D) pour les transitions de la timeline Montage.
(function () {
  const MAX_SKY_WIDTH = 2048;
  const MAX_SKY_HEIGHT = 1024;
  const MIN_SKY_WIDTH = 512;
  const MIN_SKY_HEIGHT = 256;
  const MAX_WALL_DIM = 1024;
  const FALLBACK_LUMA_W = 512;
  const FALLBACK_LUMA_H = 256;
  const PROC_MASK_W = 512;
  const PROC_MASK_H = 256;
  const MAX_TEX_CACHE = 20;

  const PROCEDURAL_MASKS = [
    { id: "grad_h", label: "Dégradé horizontal 360°" },
    { id: "grad_v", label: "Dégradé vertical" },
    { id: "grad_radial", label: "Dégradé radial (avant → arrière)" },
    { id: "grad_noise", label: "Nuages organiques (Luma)" }
  ];

  // Repères 3D canoniques des 7 murs (ordre UPACK_WALL_RECTS : FRONT, BACK, COUR, JAR, SOL, TOP_COUR, TOP_JAR)
  const WALL_FRAMES = [
    { name: "FRONT", normal: [0, 0, -1], right: [1, 0, 0], up: [0, 1, 0] },
    { name: "BACK", normal: [0, 0, 1], right: [-1, 0, 0], up: [0, 1, 0] },
    { name: "COUR", normal: [1, 0, 0], right: [0, 0, 1], up: [0, 1, 0] },
    { name: "JAR", normal: [-1, 0, 0], right: [0, 0, -1], up: [0, 1, 0] },
    { name: "SOL", normal: [0, -1, 0], right: [1, 0, 0], up: [0, 0, -1] },
    { name: "TOP_COUR", normal: [0.65, 0.76, 0], right: [0, 0, 1], up: [-0.76, 0.65, 0] },
    { name: "TOP_JAR", normal: [-0.65, 0.76, 0], right: [0, 0, -1], up: [0.76, 0.65, 0] }
  ];

  function normalizeVec3(v, fallback) {
    const arr = Array.isArray(v) && v.length >= 3 ? v : (fallback || [0, 0, -1]);
    const x = Number(arr[0]) || 0;
    const y = Number(arr[1]) || 0;
    const z = Number(arr[2]) || 0;
    const len = Math.hypot(x, y, z);
    if (len < 1e-5) return [0, 0, -1];
    return [x / len, y / len, z / len];
  }

  function getWallDirection(wallNameOrIdx) {
    if (typeof wallNameOrIdx === "number" && WALL_FRAMES[wallNameOrIdx]) {
      return normalizeVec3(WALL_FRAMES[wallNameOrIdx].normal);
    }
    const upper = String(wallNameOrIdx || "FRONT").toUpperCase();
    for (let i = 0; i < WALL_FRAMES.length; i++) {
      if (WALL_FRAMES[i].name === upper) return normalizeVec3(WALL_FRAMES[i].normal);
    }
    return [0, 0, -1];
  }

  function normalizeMode(mode) {
    if (mode === "luma" || mode === "streetview" || mode === "ripple") return mode;
    return "crossfade";
  }

  function modeToFloat(mode) {
    if (mode === "luma") return 1.0;
    if (mode === "streetview") return 2.0;
    if (mode === "ripple") return 3.0;
    return 0.0;
  }

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function isVideoElement(src) {
    return Boolean(src && typeof HTMLVideoElement !== "undefined" && src instanceof HTMLVideoElement);
  }

  function isCanvasElement(src) {
    return Boolean(src && typeof HTMLCanvasElement !== "undefined" && src instanceof HTMLCanvasElement);
  }

  function isDrawableSource(src) {
    if (!src) return false;
    if (isVideoElement(src)) {
      return src.readyState >= 2 && (src.videoWidth || 0) > 0 && (src.videoHeight || 0) > 0;
    }
    const w = src.naturalWidth || src.videoWidth || src.width || 0;
    const h = src.naturalHeight || src.videoHeight || src.height || 0;
    if (w <= 0 || h <= 0) return false;
    if (typeof HTMLImageElement !== "undefined" && src instanceof HTMLImageElement) {
      return Boolean(src.complete && src.naturalWidth > 0);
    }
    return true;
  }

  function getSourceDims(src) {
    if (!src) return { w: 0, h: 0 };
    return {
      w: src.videoWidth || src.naturalWidth || src.width || 0,
      h: src.videoHeight || src.naturalHeight || src.height || 0
    };
  }

  function hash2D(ix, iy) {
    const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise2D(x, y, periodX) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const ix0 = ((x0 % periodX) + periodX) % periodX;
    const ix1 = ((x0 + 1) % periodX + periodX) % periodX;
    const a = hash2D(ix0, y0);
    const b = hash2D(ix1, y0);
    const c = hash2D(ix0, y0 + 1);
    const d = hash2D(ix1, y0 + 1);
    return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy;
  }

  window.createH2MontageTransitions = function createH2MontageTransitions() {
    const procMaskCache = Object.create(null);

    function getProceduralMask(id) {
      if (procMaskCache[id]) return procMaskCache[id];
      const canvas = document.createElement("canvas");
      canvas.width = PROC_MASK_W;
      canvas.height = PROC_MASK_H;
      canvas._h2Static = true;
      const ctx = canvas.getContext("2d");
      if (!ctx) return canvas;

      if (id === "grad_h") {
        const g = ctx.createLinearGradient(0, 0, PROC_MASK_W, 0);
        g.addColorStop(0, "#000000");
        g.addColorStop(1, "#ffffff");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, PROC_MASK_W, PROC_MASK_H);
      } else if (id === "grad_v") {
        const g = ctx.createLinearGradient(0, PROC_MASK_H, 0, 0);
        g.addColorStop(0, "#000000");
        g.addColorStop(1, "#ffffff");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, PROC_MASK_W, PROC_MASK_H);
      } else if (id === "grad_radial") {
        const cx = PROC_MASK_W * 0.5;
        const cy = PROC_MASK_H * 0.5;
        const maxR = Math.hypot(cx, cy);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, maxR);
        g.addColorStop(0, "#000000");
        g.addColorStop(1, "#ffffff");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, PROC_MASK_W, PROC_MASK_H);
      } else if (id === "grad_noise") {
        const img = ctx.createImageData(PROC_MASK_W, PROC_MASK_H);
        const data = img.data;
        for (let y = 0; y < PROC_MASK_H; y++) {
          const ny = (y / PROC_MASK_H) * 4.0;
          for (let x = 0; x < PROC_MASK_W; x++) {
            const nx = (x / PROC_MASK_W) * 8.0;
            const n1 = valueNoise2D(nx, ny, 8);
            const n2 = valueNoise2D(nx * 2.0, ny * 2.0, 16) * 0.5;
            const n3 = valueNoise2D(nx * 4.0, ny * 4.0, 32) * 0.25;
            const v = clamp((n1 + n2 + n3) / 1.75, 0, 1);
            const c = Math.round(v * 255);
            const idx = (y * PROC_MASK_W + x) * 4;
            data[idx] = c;
            data[idx + 1] = c;
            data[idx + 2] = c;
            data[idx + 3] = 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      } else {
        ctx.fillStyle = "#808080";
        ctx.fillRect(0, 0, PROC_MASK_W, PROC_MASK_H);
      }

      procMaskCache[id] = canvas;
      return canvas;
    }

    let lastSkyW = 1024;
    let lastSkyH = 512;
    const skyOutCanvas = document.createElement("canvas");
    skyOutCanvas.width = lastSkyW;
    skyOutCanvas.height = lastSkyH;
    const skyOutCtx = skyOutCanvas.getContext("2d");

    const wallOutCanvases = [];
    const wallOutContexts = [];
    for (let i = 0; i < 7; i++) {
      const wc = document.createElement("canvas");
      wc.width = 256;
      wc.height = 256;
      wallOutCanvases.push(wc);
      wallOutContexts.push(wc.getContext("2d"));
    }

    const glCanvas = document.createElement("canvas");
    glCanvas.width = 512;
    glCanvas.height = 256;
    const glOpts = {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance"
    };
    const gl = glCanvas.getContext("webgl2", glOpts) ||
      glCanvas.getContext("webgl", glOpts) ||
      glCanvas.getContext("experimental-webgl", glOpts);

    let glReady = false;
    let glState = null;
    const sourceTexCache = new WeakMap();
    const cachedTexList = [];

    if (gl) {
      const vsSource = [
        "attribute vec2 aPos;",
        "varying vec2 vUv;",
        "void main() {",
        "  vUv = aPos * 0.5 + 0.5;",
        "  gl_Position = vec4(aPos, 0.0, 1.0);",
        "}"
      ].join("\n");

      const fsSource = [
        "precision mediump float;",
        "varying vec2 vUv;",
        "uniform sampler2D uTexA;",
        "uniform sampler2D uTexB;",
        "uniform sampler2D uTexMask;",
        "uniform float uMode;",
        "uniform float uProgress;",
        "uniform float uSoftness;",
        "uniform float uInvert;",
        "uniform float uHasA;",
        "uniform float uHasB;",
        "uniform float uExpectA;",
        "uniform float uExpectB;",
        "uniform float uMaskFrom;",
        "uniform vec4 uRectA;",
        "uniform vec4 uRectB;",
        "uniform vec4 uRectMask;",
        "uniform vec3 uDir;",
        "uniform float uStrength;",
        "uniform float uIsWall;",
        "uniform vec3 uWallNormal;",
        "uniform vec3 uWallRight;",
        "uniform vec3 uWallUp;",
        "vec2 mapRect(vec2 uv, vec4 rect) {",
        "  vec2 topDown = vec2(uv.x, 1.0 - uv.y);",
        "  vec2 mappedTopDown = rect.xy + topDown * rect.zw;",
        "  return vec2(mappedTopDown.x, 1.0 - mappedTopDown.y);",
        "}",
        "vec3 uvToDir(vec2 uv) {",
        "  float phi = (uv.y - 0.5) * 3.14159265;",
        "  float theta = (uv.x - 0.5) * 6.28318530;",
        "  float cp = cos(phi);",
        "  return vec3(cp * sin(theta), sin(phi), -cp * cos(theta));",
        "}",
        "vec2 dirToUv(vec3 p) {",
        "  float u = (abs(p.x) + abs(p.z) > 0.00001) ? fract(0.5 + atan(p.x, -p.z) / 6.28318530) : 0.5;",
        "  float v = clamp(0.5 + asin(clamp(p.y, -1.0, 1.0)) / 3.14159265, 0.001, 0.999);",
        "  return vec2(u, v);",
        "}",
        "vec4 sampleA(vec2 uv) {",
        "  return uHasA > 0.5 ? texture2D(uTexA, mapRect(uv, uRectA)) : vec4(0.0, 0.0, 0.0, 1.0);",
        "}",
        "vec4 sampleB(vec2 uv) {",
        "  return uHasB > 0.5 ? texture2D(uTexB, mapRect(uv, uRectB)) : vec4(0.0, 0.0, 0.0, 1.0);",
        "}",
        "void main() {",
        "  float t = clamp(uProgress, 0.0, 1.0);",
        "  float sT = t * t * (3.0 - 2.0 * t);",
        "  vec3 dir = normalize(length(uDir) > 0.0001 ? uDir : vec3(0.0, 0.0, -1.0));",
        "  float strength = clamp(uStrength, 0.0, 1.5);",
        "  if (uMode > 1.5 && uMode < 2.5) {",
        "    // Mode 2 : Translate vers mur (Google Street View 360 / 7 murs)",
        "    vec3 moveDir = uInvert > 0.5 ? -dir : dir;",
        "    vec4 colA;",
        "    vec4 colB;",
        "    if (uIsWall < 0.5) {",
        "      vec3 p = uvToDir(vUv);",
        "      float kA = t * min(0.84, strength * 0.85);",
        "      float kB = (1.0 - t) * min(0.72, strength * 0.65);",
        "      float blur = sin(t * 3.14159265) * strength * 0.04;",
        "      vec2 uvA0 = dirToUv(normalize(p + moveDir * kA));",
        "      vec2 uvA1 = dirToUv(normalize(p + moveDir * (kA + blur)));",
        "      vec2 uvA2 = dirToUv(normalize(p + moveDir * max(0.0, kA - blur)));",
        "      colA = (sampleA(uvA0) * 0.5 + sampleA(uvA1) * 0.25 + sampleA(uvA2) * 0.25);",
        "      vec2 uvB0 = dirToUv(normalize(p - moveDir * kB));",
        "      vec2 uvB1 = dirToUv(normalize(p - moveDir * (kB + blur)));",
        "      vec2 uvB2 = dirToUv(normalize(p - moveDir * max(0.0, kB - blur)));",
        "      colB = (sampleB(uvB0) * 0.5 + sampleB(uvB1) * 0.25 + sampleB(uvB2) * 0.25);",
        "    } else {",
        "      float dFwd = dot(moveDir, uWallNormal);",
        "      float dRight = dot(moveDir, uWallRight);",
        "      float dUp = dot(moveDir, uWallUp);",
        "      float scaleA = exp(dFwd * t * strength * 0.55);",
        "      float scaleB = exp(-dFwd * (1.0 - t) * strength * 0.45);",
        "      vec2 shiftA = vec2(dRight, dUp) * t * strength * 0.45;",
        "      vec2 shiftB = -vec2(dRight, dUp) * (1.0 - t) * strength * 0.38;",
        "      vec2 uvA = clamp((vUv - 0.5) / max(0.2, scaleA) + 0.5 + shiftA, vec2(0.002), vec2(0.998));",
        "      vec2 uvB = clamp((vUv - 0.5) / max(0.2, scaleB) + 0.5 + shiftB, vec2(0.002), vec2(0.998));",
        "      colA = sampleA(uvA);",
        "      colB = sampleB(uvB);",
        "    }",
        "    if (uExpectA > 0.5 && uHasA < 0.5 && uHasB > 0.5) colA = colB;",
        "    if (uExpectB > 0.5 && uHasB < 0.5 && uHasA > 0.5) colB = colA;",
        "    gl_FragColor = vec4(mix(colA.rgb, colB.rgb, sT), 1.0);",
        "    return;",
        "  }",
        "  if (uMode > 2.5) {",
        "    // Mode 3 : Transition a l'onde spherique (synchronisee avec ripple360)",
        "    vec3 p = uIsWall < 0.5",
        "      ? uvToDir(vUv)",
        "      : normalize(uWallNormal + uWallRight * ((vUv.x - 0.5) * 1.15) + uWallUp * ((vUv.y - 0.5) * 0.9));",
        "    float normAngle = acos(clamp(dot(p, dir), -1.0, 1.0)) / 3.14159265;",
        "    if (uInvert > 0.5) normAngle = 1.0 - normAngle;",
        "    float soft = max(0.02, uSoftness);",
        "    float front = t * (1.0 + soft);",
        "    float w = clamp((front - normAngle) / soft, 0.0, 1.0);",
        "    float mixVal = w * w * (3.0 - 2.0 * w);",
        "    float waveDist = (normAngle - front) * 3.14159265;",
        "    float env = exp(-waveDist * waveDist * 26.0) * sin(t * 3.14159265);",
        "    float wave = sin(waveDist * 24.0) * env;",
        "    vec2 uvSample = vUv;",
        "    if (uIsWall < 0.5) {",
        "      vec3 tang = p - dir * dot(p, dir);",
        "      float tLen = length(tang);",
        "      vec3 pW = tLen > 0.0005 ? normalize(p + (tang / tLen) * (wave * strength * 0.075)) : p;",
        "      uvSample = dirToUv(pW);",
        "    } else {",
        "      vec2 rad = vUv - vec2(0.5);",
        "      float rLen = length(rad);",
        "      vec2 rDir = rLen > 0.001 ? (rad / rLen) : vec2(0.0, 1.0);",
        "      uvSample = clamp(vUv + rDir * (wave * strength * 0.035), vec2(0.002), vec2(0.998));",
        "    }",
        "    vec4 colA = sampleA(uvSample);",
        "    vec4 colB = sampleB(uvSample);",
        "    if (uExpectA > 0.5 && uHasA < 0.5 && uHasB > 0.5) colA = colB;",
        "    if (uExpectB > 0.5 && uHasB < 0.5 && uHasA > 0.5) colB = colA;",
        "    vec3 rgb = mix(colA.rgb, colB.rgb, mixVal) + vec3(max(0.0, wave) * strength * 0.26);",
        "    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);",
        "    return;",
        "  }",
        "  vec4 colA = sampleA(vUv);",
        "  vec4 colB = sampleB(vUv);",
        "  if (uExpectA > 0.5 && uHasA < 0.5 && uHasB > 0.5) colA = colB;",
        "  if (uExpectB > 0.5 && uHasB < 0.5 && uHasA > 0.5) colB = colA;",
        "  float mixVal = t;",
        "  if (uMode > 0.5) {",
        "    vec4 mCol = colB;",
        "    if (uMaskFrom < 0.5) {",
        "      mCol = texture2D(uTexMask, mapRect(vUv, uRectMask));",
        "    } else if (uMaskFrom > 1.5) {",
        "      mCol = colA;",
        "    }",
        "    float luma = dot(mCol.rgb, vec3(0.299, 0.587, 0.114)) * mCol.a;",
        "    if (uInvert > 0.5) {",
        "      luma = 1.0 - luma;",
        "    }",
        "    float soft = max(0.004, uSoftness);",
        "    float edge = t * (1.0 + soft);",
        "    float w = clamp((edge - luma) / soft, 0.0, 1.0);",
        "    mixVal = w * w * (3.0 - 2.0 * w);",
        "  }",
        "  gl_FragColor = vec4(mix(colA.rgb, colB.rgb, mixVal), 1.0);",
        "}"
      ].join("\n");

      function compileShader(type, src) {
        const s = gl.createShader(type);
        if (!s) return null;
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.warn("[H2MontageTransitions] Erreur shader:", gl.getShaderInfoLog(s));
          gl.deleteShader(s);
          return null;
        }
        return s;
      }

      const vs = compileShader(gl.VERTEX_SHADER, vsSource);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
      if (vs && fs) {
        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (gl.getProgramParameter(prog, gl.LINK_STATUS)) {
          const quadBuf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
          gl.bufferData(
            gl.ARRAY_BUFFER,
            new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
            gl.STATIC_DRAW
          );

          function makeTex() {
            const t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texImage2D(
              gl.TEXTURE_2D,
              0,
              gl.RGBA,
              1,
              1,
              0,
              gl.RGBA,
              gl.UNSIGNED_BYTE,
              new Uint8Array([0, 0, 0, 255])
            );
            return t;
          }

          glState = {
            program: prog,
            aPosLoc: gl.getAttribLocation(prog, "aPos"),
            quadBuf,
            makeTex,
            dummyBlackTex: makeTex(),
            uTexA: gl.getUniformLocation(prog, "uTexA"),
            uTexB: gl.getUniformLocation(prog, "uTexB"),
            uTexMask: gl.getUniformLocation(prog, "uTexMask"),
            uMode: gl.getUniformLocation(prog, "uMode"),
            uProgress: gl.getUniformLocation(prog, "uProgress"),
            uSoftness: gl.getUniformLocation(prog, "uSoftness"),
            uInvert: gl.getUniformLocation(prog, "uInvert"),
            uHasA: gl.getUniformLocation(prog, "uHasA"),
            uHasB: gl.getUniformLocation(prog, "uHasB"),
            uExpectA: gl.getUniformLocation(prog, "uExpectA"),
            uExpectB: gl.getUniformLocation(prog, "uExpectB"),
            uMaskFrom: gl.getUniformLocation(prog, "uMaskFrom"),
            uRectA: gl.getUniformLocation(prog, "uRectA"),
            uRectB: gl.getUniformLocation(prog, "uRectB"),
            uRectMask: gl.getUniformLocation(prog, "uRectMask"),
            uDir: gl.getUniformLocation(prog, "uDir"),
            uStrength: gl.getUniformLocation(prog, "uStrength"),
            uIsWall: gl.getUniformLocation(prog, "uIsWall"),
            uWallNormal: gl.getUniformLocation(prog, "uWallNormal"),
            uWallRight: gl.getUniformLocation(prog, "uWallRight"),
            uWallUp: gl.getUniformLocation(prog, "uWallUp")
          };
          glReady = true;
        }
      }
    }

    let useTick = 0;

    function getOrCreateCacheEntry(src) {
      let entry = sourceTexCache.get(src);
      if (entry) {
        entry.lastUsed = ++useTick;
        return entry;
      }
      if (cachedTexList.length >= MAX_TEX_CACHE) {
        cachedTexList.sort((a, b) => a.lastUsed - b.lastUsed);
        const oldest = cachedTexList.shift();
        if (oldest) {
          if (oldest.src) sourceTexCache.delete(oldest.src);
          try {
            gl.deleteTexture(oldest.tex);
          } catch (_) {}
        }
      }
      entry = {
        src,
        tex: glState.makeTex(),
        width: 0,
        height: 0,
        videoTime: -1,
        hasUploaded: false,
        lastUsed: ++useTick
      };
      sourceTexCache.set(src, entry);
      cachedTexList.push(entry);
      return entry;
    }

    function uploadSourceTexture(unit, src, forceDynamic) {
      if (!glReady || !glState) return false;
      gl.activeTexture(gl.TEXTURE0 + unit);
      if (!src || (typeof src !== "object")) {
        gl.bindTexture(gl.TEXTURE_2D, glState.dummyBlackTex);
        return false;
      }

      const entry = getOrCreateCacheEntry(src);
      const drawable = isDrawableSource(src);

      if (!drawable) {
        if (entry.hasUploaded) {
          gl.bindTexture(gl.TEXTURE_2D, entry.tex);
          return true;
        }
        gl.bindTexture(gl.TEXTURE_2D, glState.dummyBlackTex);
        return false;
      }

      const isVid = isVideoElement(src);
      const isCanv = isCanvasElement(src);
      const staticCanvas = isCanv && Boolean(src._h2Static);
      const dims = getSourceDims(src);
      const vidTime = isVid ? (Number.isFinite(src.currentTime) ? src.currentTime : -1) : -1;

      const dimsChanged = entry.width !== dims.w || entry.height !== dims.h;
      const needUpload = !entry.hasUploaded || forceDynamic || (isCanv && !staticCanvas) || dimsChanged || (isVid && entry.videoTime !== vidTime);

      gl.bindTexture(gl.TEXTURE_2D, entry.tex);
      if (needUpload) {
        try {
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
          entry.videoTime = vidTime;
          entry.width = dims.w;
          entry.height = dims.h;
          entry.hasUploaded = true;
        } catch (_) {
          if (entry.hasUploaded) return true;
          gl.bindTexture(gl.TEXTURE_2D, glState.dummyBlackTex);
          return false;
        }
      }
      return entry.hasUploaded;
    }

    function setUniformRect(loc, rect) {
      if (!loc) return;
      if (rect && typeof rect.x === "number") {
        gl.uniform4f(loc, rect.x, rect.y, rect.w, rect.h);
      } else {
        gl.uniform4f(loc, 0, 0, 1, 1);
      }
    }

    function renderGlPass(targetW, targetH, params, growOnly) {
      if (!glReady || !glState) return false;
      if (growOnly) {
        if (glCanvas.width < targetW || glCanvas.height < targetH) {
          glCanvas.width = Math.max(glCanvas.width, targetW);
          glCanvas.height = Math.max(glCanvas.height, targetH);
        }
      } else if (glCanvas.width !== targetW || glCanvas.height !== targetH) {
        glCanvas.width = targetW;
        glCanvas.height = targetH;
      }

      const hasA = uploadSourceTexture(0, params.sourceA, Boolean(params.dynamicA));
      const hasB = uploadSourceTexture(1, params.sourceB, Boolean(params.dynamicB));
      let hasMask = false;
      if (params.mode === "luma" && params.maskFrom === 0) {
        hasMask = uploadSourceTexture(2, params.maskSource, Boolean(params.dynamicMask));
      } else {
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, glState.dummyBlackTex);
      }

      gl.viewport(0, 0, targetW, targetH);
      gl.useProgram(glState.program);
      gl.bindBuffer(gl.ARRAY_BUFFER, glState.quadBuf);
      gl.enableVertexAttribArray(glState.aPosLoc);
      gl.vertexAttribPointer(glState.aPosLoc, 2, gl.FLOAT, false, 0, 0);

      gl.uniform1i(glState.uTexA, 0);
      gl.uniform1i(glState.uTexB, 1);
      gl.uniform1i(glState.uTexMask, 2);
      gl.uniform1f(glState.uMode, modeToFloat(params.mode));
      gl.uniform1f(glState.uProgress, clamp(Number(params.progress) || 0, 0, 1));
      gl.uniform1f(glState.uSoftness, clamp(Number(params.softness) || 0.2, 0.004, 1.0));
      gl.uniform1f(glState.uInvert, params.invert ? 1.0 : 0.0);
      gl.uniform1f(glState.uHasA, hasA ? 1.0 : 0.0);
      gl.uniform1f(glState.uHasB, hasB ? 1.0 : 0.0);
      gl.uniform1f(glState.uExpectA, params.expectA ? 1.0 : 0.0);
      gl.uniform1f(glState.uExpectB, params.expectB ? 1.0 : 0.0);

      const dir = normalizeVec3(params.dir, [0, 0, -1]);
      if (glState.uDir) gl.uniform3f(glState.uDir, dir[0], dir[1], dir[2]);
      if (glState.uStrength) gl.uniform1f(glState.uStrength, clamp(Number.isFinite(Number(params.strength)) ? Number(params.strength) : 0.7, 0.0, 1.5));
      if (glState.uIsWall) gl.uniform1f(glState.uIsWall, params.isWall ? 1.0 : 0.0);
      const wf = params.wallFrame || WALL_FRAMES[0];
      const wn = normalizeVec3(wf.normal, [0, 0, -1]);
      const wr = normalizeVec3(wf.right, [1, 0, 0]);
      const wu = normalizeVec3(wf.up, [0, 1, 0]);
      if (glState.uWallNormal) gl.uniform3f(glState.uWallNormal, wn[0], wn[1], wn[2]);
      if (glState.uWallRight) gl.uniform3f(glState.uWallRight, wr[0], wr[1], wr[2]);
      if (glState.uWallUp) gl.uniform3f(glState.uWallUp, wu[0], wu[1], wu[2]);

      let effMaskFrom = params.maskFrom || 0;
      if (params.mode === "luma" && effMaskFrom === 0 && !hasMask) {
        effMaskFrom = hasB ? 1 : 2;
      }
      gl.uniform1f(glState.uMaskFrom, effMaskFrom);

      setUniformRect(glState.uRectA, params.rectA);
      setUniformRect(glState.uRectB, params.rectB);
      setUniformRect(glState.uRectMask, params.rectMask);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    }

    const fbA = document.createElement("canvas");
    const fbB = document.createElement("canvas");
    const fbM = document.createElement("canvas");
    const fbCtxA = fbA.getContext("2d");
    const fbCtxB = fbB.getContext("2d");
    const fbCtxM = fbM.getContext("2d");

    function drawFallbackSource(ctx, w, h, src, rect) {
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      if (!isDrawableSource(src)) {
        ctx.fillStyle = "#000000";
        ctx.fillRect(0, 0, w, h);
        return;
      }
      const dims = getSourceDims(src);
      if (rect && typeof rect.x === "number") {
        ctx.drawImage(
          src,
          rect.x * dims.w,
          rect.y * dims.h,
          rect.w * dims.w,
          rect.h * dims.h,
          0,
          0,
          w,
          h
        );
      } else {
        ctx.drawImage(src, 0, 0, w, h);
      }
    }

    function renderFallback2D(outCanvas, outCtx, w, h, params) {
      if (!outCtx) return;
      if (outCanvas.width !== w || outCanvas.height !== h) {
        outCanvas.width = w;
        outCanvas.height = h;
      }
      const hasA = isDrawableSource(params.sourceA);
      const hasB = isDrawableSource(params.sourceB);
      const effA = !hasA && params.expectA && hasB ? params.sourceB : params.sourceA;
      const effRectA = !hasA && params.expectA && hasB ? params.rectB : params.rectA;
      const effB = !hasB && params.expectB && hasA ? params.sourceA : params.sourceB;
      const effRectB = !hasB && params.expectB && hasA ? params.rectA : params.rectB;
      const t = clamp(Number(params.progress) || 0, 0, 1);

      if (params.mode !== "luma") {
        outCtx.globalCompositeOperation = "source-over";
        outCtx.globalAlpha = 1;
        drawFallbackSource(outCtx, w, h, effA, effRectA);
        if (t > 0 && isDrawableSource(effB)) {
          outCtx.save();
          outCtx.globalAlpha = t;
          const dims = getSourceDims(effB);
          if (effRectB && typeof effRectB.x === "number") {
            outCtx.drawImage(
              effB,
              effRectB.x * dims.w,
              effRectB.y * dims.h,
              effRectB.w * dims.w,
              effRectB.h * dims.h,
              0,
              0,
              w,
              h
            );
          } else {
            outCtx.drawImage(effB, 0, 0, w, h);
          }
          outCtx.restore();
        }
        return;
      }

      const lw = Math.min(w, FALLBACK_LUMA_W);
      const lh = Math.min(h, FALLBACK_LUMA_H);
      fbA.width = fbB.width = fbM.width = lw;
      fbA.height = fbB.height = fbM.height = lh;

      drawFallbackSource(fbCtxA, lw, lh, effA, effRectA);
      drawFallbackSource(fbCtxB, lw, lh, effB, effRectB);

      const dA = fbCtxA.getImageData(0, 0, lw, lh);
      const dB = fbCtxB.getImageData(0, 0, lw, lh);
      let dM = dB;
      if (params.maskFrom === 0 && isDrawableSource(params.maskSource)) {
        drawFallbackSource(fbCtxM, lw, lh, params.maskSource, params.rectMask);
        dM = fbCtxM.getImageData(0, 0, lw, lh);
      } else if (params.maskFrom === 2) {
        dM = dA;
      }

      const a = dA.data;
      const b = dB.data;
      const m = dM.data;
      const outImg = fbCtxA.createImageData(lw, lh);
      const o = outImg.data;
      const soft = Math.max(0.004, clamp(Number(params.softness) || 0.2, 0.004, 1.0));
      const edge = t * (1.0 + soft);
      const inv = Boolean(params.invert);

      for (let i = 0; i < a.length; i += 4) {
        let luma = ((m[i] * 0.299 + m[i + 1] * 0.587 + m[i + 2] * 0.114) / 255) * (m[i + 3] / 255);
        if (inv) luma = 1.0 - luma;
        const wMix = clamp((edge - luma) / soft, 0, 1);
        const mixVal = wMix * wMix * (3.0 - 2.0 * wMix);
        const invMix = 1.0 - mixVal;
        o[i] = Math.round(a[i] * invMix + b[i] * mixVal);
        o[i + 1] = Math.round(a[i + 1] * invMix + b[i + 1] * mixVal);
        o[i + 2] = Math.round(a[i + 2] * invMix + b[i + 2] * mixVal);
        o[i + 3] = 255;
      }
      fbCtxA.putImageData(outImg, 0, 0);
      outCtx.drawImage(fbA, 0, 0, w, h);
    }

    function computeSkyTargetSize(srcA, srcB) {
      const da = getSourceDims(srcA);
      const db = getSourceDims(srcB);
      if (da.w <= 0 && db.w <= 0) {
        return { w: lastSkyW, h: lastSkyH };
      }
      let w = Math.max(da.w, db.w, MIN_SKY_WIDTH);
      let h = Math.max(da.h, db.h, MIN_SKY_HEIGHT);
      if (w > MAX_SKY_WIDTH || h > MAX_SKY_HEIGHT) {
        const ratio = Math.min(MAX_SKY_WIDTH / w, MAX_SKY_HEIGHT / h);
        w = Math.max(MIN_SKY_WIDTH, Math.round(w * ratio));
        h = Math.max(MIN_SKY_HEIGHT, Math.round(h * ratio));
      }
      lastSkyW = w;
      lastSkyH = h;
      return { w, h };
    }

    function renderSky(opts) {
      const params = {
        sourceA: opts && opts.sourceA,
        sourceB: opts && opts.sourceB,
        maskSource: opts && opts.maskSource,
        maskFrom: opts && typeof opts.maskFrom === "number" ? opts.maskFrom : 0,
        mode: normalizeMode(opts && opts.mode),
        progress: opts ? opts.progress : 0,
        softness: opts ? opts.softness : 0.22,
        invert: Boolean(opts && opts.invert),
        dir: opts && opts.dir ? opts.dir : getWallDirection(opts && opts.wall),
        strength: opts && opts.strength !== undefined ? opts.strength : 0.7,
        isWall: false,
        wallFrame: WALL_FRAMES[0],
        expectA: Boolean(opts && opts.expectA),
        expectB: Boolean(opts && opts.expectB),
        dynamicA: Boolean(opts && opts.dynamicA),
        dynamicB: Boolean(opts && opts.dynamicB),
        dynamicMask: Boolean(opts && opts.dynamicMask),
        rectA: null,
        rectB: null,
        rectMask: null
      };

      const size = computeSkyTargetSize(params.sourceA, params.sourceB);
      if (glReady && renderGlPass(size.w, size.h, params)) {
        if (opts && opts.directGl !== false) {
          return glCanvas;
        }
        if (skyOutCanvas.width !== size.w || skyOutCanvas.height !== size.h) {
          skyOutCanvas.width = size.w;
          skyOutCanvas.height = size.h;
        }
        if (skyOutCtx) {
          skyOutCtx.globalCompositeOperation = "copy";
          skyOutCtx.drawImage(glCanvas, 0, 0, size.w, size.h);
          skyOutCtx.globalCompositeOperation = "source-over";
        }
        return skyOutCanvas;
      }

      if (skyOutCanvas.width !== size.w || skyOutCanvas.height !== size.h) {
        skyOutCanvas.width = size.w;
        skyOutCanvas.height = size.h;
      }
      renderFallback2D(skyOutCanvas, skyOutCtx, size.w, size.h, params);
      return skyOutCanvas;
    }

    function resolvePackedWallInput(sourceDesc, wallIdx, rects, masterW, masterH) {
      if (!sourceDesc) return { src: null, rect: null, w: 0, h: 0 };
      if (sourceDesc.wallCanvases && sourceDesc.wallCanvases[wallIdx]) {
        const c = sourceDesc.wallCanvases[wallIdx];
        const d = getSourceDims(c);
        return { src: c, rect: null, w: d.w, h: d.h };
      }
      if (sourceDesc.packedVideo && rects[wallIdx]) {
        const r = rects[wallIdx];
        return {
          src: sourceDesc.packedVideo,
          rect: {
            x: r.x / masterW,
            y: r.y / masterH,
            w: r.w / masterW,
            h: r.h / masterH
          },
          w: Math.min(MAX_WALL_DIM, r.w),
          h: Math.min(MAX_WALL_DIM, r.h)
        };
      }
      if (sourceDesc.flatSource) {
        const d = getSourceDims(sourceDesc.flatSource);
        return { src: sourceDesc.flatSource, rect: null, w: d.w, h: d.h };
      }
      return { src: null, rect: null, w: 0, h: 0 };
    }

    function renderPackedWalls(opts) {
      const lib = window.H2Library || {};
      const room = window.H2Room || {};
      const masterW = lib.MASTER_WIDTH || room.UPACK_MASTER_WIDTH || 5024;
      const masterH = lib.MASTER_HEIGHT || room.UPACK_MASTER_HEIGHT || 5312;
      const rects = (Array.isArray(lib.PACKED_WALL_RECTS) && lib.PACKED_WALL_RECTS.length)
        ? lib.PACKED_WALL_RECTS
        : (Array.isArray(room.UPACK_WALL_RECTS) ? room.UPACK_WALL_RECTS : []);

      const effMaxWallDim = Math.max(128, Math.min(MAX_WALL_DIM, Math.round(Number(opts && opts.maxWallDim) || MAX_WALL_DIM)));
      const wallIndices = (opts && Array.isArray(opts.wallIndices) && opts.wallIndices.length > 0)
        ? opts.wallIndices
        : [0, 1, 2, 3, 4, 5, 6];
      for (let wi = 0; wi < wallIndices.length; wi++) {
        const i = wallIndices[wi] | 0;
        if (i < 0 || i >= 7) continue;
        const inA = resolvePackedWallInput(opts && opts.sourceA, i, rects, masterW, masterH);
        const inB = resolvePackedWallInput(opts && opts.sourceB, i, rects, masterW, masterH);
        const inMask = resolvePackedWallInput(opts && opts.maskDesc, i, rects, masterW, masterH);

        let w = Math.max(inA.w, inB.w, 64);
        let h = Math.max(inA.h, inB.h, 64);
        const maxSide = Math.max(w, h);
        if (maxSide > effMaxWallDim) {
          const ratio = effMaxWallDim / maxSide;
          w = Math.max(64, Math.round(w * ratio));
          h = Math.max(64, Math.round(h * ratio));
        }

        const outCanvas = wallOutCanvases[i];
        const outCtx = wallOutContexts[i];
        if (outCanvas.width !== w || outCanvas.height !== h) {
          outCanvas.width = w;
          outCanvas.height = h;
        }

        const params = {
          sourceA: inA.src,
          sourceB: inB.src,
          maskSource: inMask.src,
          maskFrom: opts && typeof opts.maskFrom === "number" ? opts.maskFrom : 0,
          mode: normalizeMode(opts && opts.mode),
          progress: opts ? opts.progress : 0,
          softness: opts ? opts.softness : 0.22,
          invert: Boolean(opts && opts.invert),
          dir: opts && opts.dir ? opts.dir : getWallDirection(opts && opts.wall),
          strength: opts && opts.strength !== undefined ? opts.strength : 0.7,
          isWall: true,
          wallFrame: WALL_FRAMES[i] || WALL_FRAMES[0],
          expectA: Boolean(opts && opts.expectA),
          expectB: Boolean(opts && opts.expectB),
          dynamicA: Boolean(opts && opts.dynamicA),
          dynamicB: Boolean(opts && opts.dynamicB),
          dynamicMask: Boolean(opts && opts.dynamicMask),
          rectA: inA.rect,
          rectB: inB.rect,
          rectMask: inMask.rect
        };

        if (glReady && renderGlPass(w, h, params, true) && outCtx) {
          outCtx.globalCompositeOperation = "copy";
          outCtx.drawImage(glCanvas, 0, Math.max(0, glCanvas.height - h), w, h, 0, 0, w, h);
          outCtx.globalCompositeOperation = "source-over";
        } else {
          renderFallback2D(outCanvas, outCtx, w, h, params);
        }
      }
      return wallOutCanvases;
    }

    return {
      PROCEDURAL_MASKS,
      WALL_FRAMES,
      getWallDirection,
      getProceduralMask,
      renderSky,
      renderPackedWalls,
      isGlAccelerated: () => glReady
    };
  };
})();
