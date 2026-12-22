/*
 * SSSA V6 — Native WebGL2 Isometric Map Engine (60-120 FPS Mobile GPU Renderer)
 * Renders all 3 universes (Ruche Xéno, Park Astéroïde, Original Island) in a single
 * hardware-accelerated WebGL2 canvas with shader-based backdrop, tiles, sprite UV
 * animation, SDF hex highlights, ambient particles, and zero-GC per-frame updates.
 * Automatically falls back to the DOM renderer if WebGL2 is unavailable.
 */
(function (global) {
  "use strict";

  const TILE_SIZE = 204;
  // Exact 6-sided pointy-top hex hit polygon matching CSS:
  // polygon(50% 24%, 92% 37%, 92% 80%, 50% 92%, 8% 80%, 8% 37%) in 204x204 centered coords
  const HEX_HIT_POLY = [
    [0.0, -53.04],
    [85.68, -26.52],
    [85.68, 61.20],
    [0.0, 85.68],
    [-85.68, 61.20],
    [-85.68, -26.52]
  ];

  // -------------------- SHADERS --------------------

  const BG_VS = `#version 300 es
    precision highp float;
    const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
    out vec2 vUv;
    void main() {
      vec2 p = POS[gl_VertexID];
      vUv = p * 0.5 + 0.5;
      gl_Position = vec4(p, 0.0, 1.0);
    }
  `;

  const BG_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;

    uniform vec2 uRes;
    uniform vec3 uCam;        // x, y, scale (CSS px)
    uniform float uTime;
    uniform int uUniverse;    // 0 = xeno, 1 = park, 2 = island
    uniform vec2 uCoreWorld;  // center of crater/park/lagoon in world coords
    uniform vec2 uRingRad;    // rx, ry in world coords
    uniform float uCoreStage; // 0..4 (xeno)

    float hash21(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    float starLayer(vec2 uv, float scale, float density, float t) {
      vec2 gv = fract(uv * scale) - 0.5;
      vec2 id = floor(uv * scale);
      float n = hash21(id);
      if (n < density) return 0.0;
      vec2 off = vec2(hash21(id + 11.7) - 0.5, hash21(id + 29.3) - 0.5) * 0.65;
      float d = length(gv - off);
      float r = mix(0.025, 0.07, fract(n * 19.3));
      float tw = 0.55 + 0.45 * sin(t * (1.2 + fract(n * 7.1) * 2.4) + n * 40.0);
      return smoothstep(r, 0.0, d) * tw;
    }

    void main() {
      // Screen CSS pixel coords (top-left origin)
      vec2 screenPx = vec2(vUv.x * uRes.x, (1.0 - vUv.y) * uRes.y);
      vec2 worldPx = (screenPx - uCam.xy) / max(uCam.z, 0.001);
      vec2 uvTop = vec2(vUv.x, 1.0 - vUv.y);

      vec3 col = vec3(0.02, 0.04, 0.03);

      // Subtle parallax UVs for background nebula & stars
      vec2 parUv = uvTop + (uCam.xy / max(uRes, vec2(1.0))) * vec2(-0.08, -0.08);

      // Normalized elliptical distance from world center
      vec2 dCore = (worldPx - uCoreWorld) / max(uRingRad, vec2(1.0));
      float rEll = length(dCore);
      float ang = atan(dCore.y, dCore.x);
      float angNorm = ang / 6.28318530718;

      if (uUniverse == 0) {
        // ===== RUCHE XÉNO (Exolithe Z-9) =====
        col = mix(vec3(0.027, 0.075, 0.055), vec3(0.008, 0.020, 0.016), uvTop.y);

        // Nebula clouds
        float n1 = exp(-dot(uvTop - vec2(0.18, 0.22), uvTop - vec2(0.18, 0.22)) * 4.5);
        float n2 = exp(-dot(uvTop - vec2(0.84, 0.28), uvTop - vec2(0.84, 0.28)) * 5.2);
        float n3 = exp(-dot(uvTop - vec2(0.50, 0.88), uvTop - vec2(0.50, 0.88)) * 4.0);
        col += vec3(0.35, 0.58, 0.06) * n1 * 0.20;
        col += vec3(0.88, 0.18, 0.34) * n2 * 0.14;
        col += vec3(0.82, 0.45, 0.05) * n3 * 0.14;

        // Faint telemetry grid in world space
        vec2 grid = abs(fract(worldPx / 52.0 - 0.5) - 0.5) / max(fwidth(worldPx / 52.0), vec2(0.001));
        float gLine = 1.0 - min(min(grid.x, grid.y), 1.0);
        col += vec3(0.52, 0.80, 0.09) * gLine * 0.035;

        // Twinkling stars
        float s1 = starLayer(parUv * vec2(uRes.x / max(uRes.y, 1.0), 1.0), 14.0, 0.82, uTime);
        float s2 = starLayer(parUv * vec2(uRes.x / max(uRes.y, 1.0), 1.0) + 3.7, 26.0, 0.88, uTime * 1.3);
        col += vec3(0.82, 0.98, 0.62) * s1 * 0.65 + vec3(0.98, 0.88, 0.62) * s2 * 0.45;

        // Crater halo & dashed orbital telemetry rings
        float craterFill = smoothstep(1.16, 0.15, rEll);
        col += vec3(0.45, 0.78, 0.10) * craterFill * 0.10;

        float ring1 = smoothstep(0.018, 0.0, abs(rEll - 1.06));
        float dash1 = step(0.32, fract(angNorm * 28.0 + uTime * 0.04));
        col += vec3(0.64, 0.90, 0.21) * ring1 * dash1 * 0.30;

        float ring2 = smoothstep(0.012, 0.0, abs(rEll - 1.15));
        float dash2 = step(0.58, fract(angNorm * 44.0 - uTime * 0.03));
        col += vec3(0.95, 0.25, 0.37) * ring2 * dash2 * 0.24;

        // Living Central Xeno Core
        float coreDist = length((worldPx - uCoreWorld) / vec2(78.0, 56.0));
        float pulse = 0.82 + 0.18 * sin(uTime * 2.2);
        float stageBoost = 0.45 + 0.18 * clamp(uCoreStage, 0.0, 4.0);
        col += vec3(0.55, 0.92, 0.12) * exp(-coreDist * coreDist * 2.6) * 0.34 * pulse * stageBoost;
        float coreRing = smoothstep(0.06, 0.0, abs(coreDist - (0.52 + 0.04 * sin(uTime * 1.8))));
        col += vec3(0.76, 1.0, 0.35) * coreRing * 0.38 * stageBoost;
      } else if (uUniverse == 1) {
        // ===== PARK ASTÉROÏDE (K-42) =====
        col = mix(vec3(0.090, 0.071, 0.231), vec3(0.020, 0.024, 0.078), uvTop.y);

        float n1 = exp(-dot(uvTop - vec2(0.22, 0.18), uvTop - vec2(0.22, 0.18)) * 4.2);
        float n2 = exp(-dot(uvTop - vec2(0.80, 0.34), uvTop - vec2(0.80, 0.34)) * 4.6);
        float n3 = exp(-dot(uvTop - vec2(0.52, 0.86), uvTop - vec2(0.52, 0.86)) * 4.0);
        col += vec3(0.66, 0.33, 0.97) * n1 * 0.26;
        col += vec3(0.13, 0.83, 0.93) * n2 * 0.20;
        col += vec3(0.93, 0.28, 0.60) * n3 * 0.18;

        float asp = uRes.x / max(uRes.y, 1.0);
        float s1 = starLayer(parUv * vec2(asp, 1.0), 15.0, 0.78, uTime);
        float s2 = starLayer(parUv * vec2(asp, 1.0) + 5.1, 28.0, 0.86, uTime * 1.4);
        col += vec3(0.96, 0.98, 1.0) * s1 * 0.75 + vec3(0.65, 0.95, 1.0) * s2 * 0.55;

        float halo1 = smoothstep(1.18, 0.1, rEll);
        col += vec3(0.55, 0.36, 0.96) * halo1 * 0.16;
        float halo2 = smoothstep(1.02, 0.1, rEll);
        col += vec3(0.13, 0.83, 0.93) * halo2 * 0.11;

        float ring1 = smoothstep(0.018, 0.0, abs(rEll - 1.08));
        float dash1 = step(0.35, fract(angNorm * 31.0 + uTime * 0.05));
        col += vec3(0.65, 0.95, 0.99) * ring1 * dash1 * 0.32;

        float ring2 = smoothstep(0.012, 0.0, abs(rEll - 1.16));
        float dash2 = step(0.60, fract(angNorm * 50.0 - uTime * 0.03));
        col += vec3(0.77, 0.71, 0.99) * ring2 * dash2 * 0.22;
      } else {
        // ===== ORIGINAL ISLAND (Lagune 3D Nocturne) =====
        col = mix(vec3(0.031, 0.145, 0.196), vec3(0.012, 0.055, 0.086), uvTop.y);

        // Soft turquoise lagoon glow
        float g1 = exp(-dot(uvTop - vec2(0.50, 0.06), uvTop - vec2(0.50, 0.06)) * 3.8);
        float g2 = exp(-dot(uvTop - vec2(0.50, 0.52), uvTop - vec2(0.50, 0.52)) * 3.6);
        col += vec3(0.22, 0.74, 0.85) * g1 * 0.24;
        col += vec3(0.11, 0.49, 0.62) * g2 * 0.24;

        // Gentle animated ocean ripples in world space
        float wave1 = sin(worldPx.x * 0.022 + uTime * 0.9 + sin(worldPx.y * 0.018) * 1.4);
        float wave2 = sin(worldPx.x * 0.014 - worldPx.y * 0.016 - uTime * 0.65);
        float caustic = pow(max(0.0, (wave1 * wave2 + 1.0) * 0.5), 4.0);
        col += vec3(0.32, 0.85, 0.92) * caustic * 0.065;

        // Lagoon reef shelf around the archipelago
        float outerReef = smoothstep(1.16, 0.25, rEll);
        float innerSand = smoothstep(1.02, 0.25, rEll);
        col += vec3(0.22, 0.74, 0.85) * outerReef * 0.13;
        col += vec3(0.16, 0.54, 0.64) * innerSand * 0.14;

        float foam = smoothstep(0.018, 0.0, abs(rEll - 1.06 + 0.01 * sin(ang * 6.0 + uTime * 1.2)));
        float foamDash = step(0.30, fract(angNorm * 31.0 + uTime * 0.02));
        col += vec3(0.85, 0.98, 1.0) * foam * foamDash * 0.20;
      }

      fragColor = vec4(col, 1.0);
    }
  `;

  const TILE_VS = `#version 300 es
    precision highp float;
    const vec2 QUAD[6] = vec2[6](
      vec2(-0.5, -0.5), vec2( 0.5, -0.5), vec2(-0.5,  0.5),
      vec2(-0.5,  0.5), vec2( 0.5, -0.5), vec2( 0.5,  0.5)
    );
    uniform vec2 uRes;
    uniform vec3 uCam;        // x, y, scale
    uniform vec2 uPos;        // world center x, y
    uniform vec2 uSize;       // world width, height
    uniform vec2 uUvFrame;    // frameOffset, frameWidth (e.g. 0.25, 0.25)
    uniform float uBobY;      // hover vertical offset in world px
    uniform float uScaleMul;  // subtle hover/pop scale

    out vec2 vUv;
    out vec2 vLocal;

    void main() {
      vec2 q = QUAD[gl_VertexID];
      vLocal = q + 0.5;
      vUv = vec2(uUvFrame.x + vLocal.x * uUvFrame.y, vLocal.y);

      vec2 world = uPos + vec2(q.x * uSize.x * uScaleMul, q.y * uSize.y * uScaleMul + uBobY);
      vec2 screen = uCam.xy + world * uCam.z;
      vec2 ndc = vec2(
        (screen.x / uRes.x) * 2.0 - 1.0,
        1.0 - (screen.y / uRes.y) * 2.0
      );
      gl_Position = vec4(ndc, 0.0, 1.0);
    }
  `;

  const TILE_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    in vec2 vLocal;
    out vec4 fragColor;

    uniform sampler2D uTex;
    uniform vec4 uTone;      // x=desaturate(0..1), y=brightness, z=contrast, w=opacity
    uniform vec4 uTint;      // rgb=rim/tint color, a=mix strength

    void main() {
      vec4 tex = texture(uTex, vUv);
      if (tex.a < 0.01) discard;

      vec3 c = tex.rgb;
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      c = mix(c, vec3(lum), uTone.x);
      c = (c - 0.5) * uTone.z + 0.5;
      c *= uTone.y;
      c = mix(c, uTint.rgb, uTint.a);

      // Keep vibrant highlights without clipping muddily
      c = clamp(c, 0.0, 1.35);
      fragColor = vec4(c, tex.a * uTone.w);
    }
  `;

  // Pure-GPU SDF Soft Isometric Elliptical Highlight + Evolving Ring shader
  const HEX_VS = `#version 300 es
    precision highp float;
    const vec2 QUAD[6] = vec2[6](
      vec2(-0.5, -0.5), vec2( 0.5, -0.5), vec2(-0.5,  0.5),
      vec2(-0.5,  0.5), vec2( 0.5, -0.5), vec2( 0.5,  0.5)
    );
    uniform vec2 uRes;
    uniform vec3 uCam;
    uniform vec2 uPos;
    uniform vec2 uSize;

    out vec2 vUv;
    void main() {
      vec2 q = QUAD[gl_VertexID];
      vUv = q + 0.5; // 0..1 in 512x512 virtual sprite space
      vec2 world = uPos + q * uSize;
      vec2 screen = uCam.xy + world * uCam.z;
      vec2 ndc = vec2(
        (screen.x / uRes.x) * 2.0 - 1.0,
        1.0 - (screen.y / uRes.y) * 2.0
      );
      gl_Position = vec4(ndc, 0.0, 1.0);
    }
  `;

  const HEX_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;

    uniform vec4 uMainCol;    // rgb + opacity
    uniform vec4 uShimmerCol; // rgb + active flag (1.0 = focus shimmer)
    uniform float uTime;
    uniform int uMode;        // 0 = soft isometric ellipse highlight, 1 = evolving spinning ellipse, 2 = loading spinner

    // Uniform-width approximate Euclidean distance to an isometric ellipse
    float ellipseBorderDist(vec2 p, vec2 center, vec2 rad) {
      vec2 q = (p - center) / rad;
      float r = length(q);
      float grad = r > 0.001 ? length((q / r) / rad) : (1.0 / rad.y);
      return abs(r - 1.0) / grad;
    }

    void main() {
      vec2 p = vUv;
      if (uMode == 2) {
        // Non-blocking GPU circular loading spinner badge
        vec2 c = p - vec2(0.5, 0.48);
        float r = length(c);
        if (r > 0.14) discard;
        float bg = smoothstep(0.14, 0.125, r);
        float rim = smoothstep(0.012, 0.002, abs(r - 0.125));
        float ring = smoothstep(0.018, 0.006, abs(r - 0.072));
        float ang = atan(c.y, c.x) + uTime * 5.2;
        // Sharp rotating 240-degree spinner arc using wrapped angle
        float w = fract(ang / 6.2831853);
        float head = smoothstep(0.0, 0.06, w) * (1.0 - smoothstep(0.62, 0.72, w));
        vec3 col = mix(vec3(0.02, 0.06, 0.04), uMainCol.rgb, clamp(rim * 0.45 + ring * (0.20 + 0.80 * head), 0.0, 1.0));
        float alpha = clamp(bg * 0.80 + rim * 0.35 + ring * head * 0.95, 0.0, 0.96);
        fragColor = vec4(col, alpha);
        return;
      }
      if (uMode == 1) {
        // Spinning dashed evolving ellipse around (0.5, 0.46875) with rx=0.273, ry=0.145
        vec2 c = (p - vec2(0.5, 0.46875)) / vec2(0.28, 0.155);
        float r = length(c);
        float a = atan(c.y, c.x);
        float ring = smoothstep(0.11, 0.02, abs(r - 1.0));
        float dash = smoothstep(0.45, 0.55, sin(a * 8.0 + uTime * 2.2) * 0.5 + 0.5);
        float alpha = ring * (0.25 + 0.75 * dash) * uMainCol.a;
        if (alpha < 0.01) discard;
        fragColor = vec4(uMainCol.rgb, alpha);
        return;
      }

      vec2 ellCenter = vec2(0.5, 0.52);
      vec2 ellRad = vec2(0.37, 0.22);
      float d = ellipseBorderDist(p, ellCenter, ellRad);
      float rNorm = length((p - ellCenter) / ellRad);
      float pulse = 0.5 + 0.5 * sin(uTime * 2.8);
      float isFocus = uShimmerCol.a;

      // Soft feathered elliptical ring (forgiving on non-hex tile silhouettes)
      float ringW = mix(0.015, 0.020, isFocus);
      float ring = smoothstep(ringW, ringW * 0.20, d);

      // Soft translucent outer/inner glow halo
      float haloW = mix(0.045, 0.075 + 0.018 * pulse, isFocus);
      float halo = exp(-d * d / max(haloW * haloW * 0.24, 0.0001)) * mix(0.30, 0.48 + 0.16 * pulse, isFocus);

      // Subtle translucent interior aura on focused tiles
      float innerGlow = smoothstep(1.05, 0.15, rNorm) * (0.09 + 0.05 * pulse) * isFocus;

      // Orbiting shimmer highlight along the ellipse for focused tile
      float ang = atan((p.y - ellCenter.y) / ellRad.y, (p.x - ellCenter.x) / ellRad.x);
      float wave = pow(max(0.0, cos(ang - uTime * 2.2)), 5.0);
      float shimmer = smoothstep(0.018, 0.003, d) * wave * isFocus;

      vec3 rgb = mix(uMainCol.rgb, uShimmerCol.rgb, clamp(shimmer * 0.85, 0.0, 1.0));
      float shape = clamp(ring * 0.72 + halo * 0.42 + innerGlow, 0.0, 1.0);
      float alpha = clamp((shape + shimmer * 0.22) * uMainCol.a, 0.0, 0.74);
      if (alpha < 0.01) discard;
      fragColor = vec4(rgb, alpha);
    }
  `;

  // Simple colored line / ambient particles shader
  const FX_VS = `#version 300 es
    precision highp float;
    layout(location = 0) in vec2 aWorldPos;
    layout(location = 1) in float aSize;
    layout(location = 2) in vec4 aColor;
    uniform vec2 uRes;
    uniform vec3 uCam;
    uniform float uDpr;
    out vec4 vColor;
    void main() {
      vec2 screen = uCam.xy + aWorldPos * uCam.z;
      vec2 ndc = vec2(
        (screen.x / uRes.x) * 2.0 - 1.0,
        1.0 - (screen.y / uRes.y) * 2.0
      );
      gl_Position = vec4(ndc, 0.0, 1.0);
      gl_PointSize = clamp(aSize * uCam.z * uDpr, 2.0, 26.0);
      vColor = aColor;
    }
  `;

  const FX_FS = `#version 300 es
    precision highp float;
    in vec4 vColor;
    out vec4 fragColor;
    uniform int uIsPoint;
    void main() {
      float a = vColor.a;
      if (uIsPoint == 1) {
        vec2 c = gl_PointCoord - 0.5;
        float r = length(c) * 2.0;
        if (r > 1.0) discard;
        a *= smoothstep(1.0, 0.15, r);
      }
      fragColor = vec4(vColor.rgb, a);
    }
  `;

  // -------------------- ENGINE CLASS --------------------

  class SSSAMapGL {
    constructor(viewportEl, worldEl) {
      this.viewportEl = viewportEl;
      this.worldEl = worldEl;
      this.canvas = null;
      this.gl = null;
      this.supported = false;
      this.active = false;
      this.contextLost = false;

      // Programs & VAOs
      this.progBg = null;
      this.progTile = null;
      this.progHex = null;
      this.progFx = null;
      this.emptyVao = null;
      this.fxVao = null;
      this.fxBuf = null;

      // Texture caches
      this.imgTexCache = new Map();     // url -> { tex, w, h, ready, loading, failed, lastUsed }
      this.lastReadyTexById = new Map(); // tileId -> { tex, w, h, frames, url }
      this.procTexCache = new Map();    // cacheKey -> { tex, w, h }
      this.badgeTexCache = new Map();   // labelKey -> { tex, w, h }
      this._texUseSeq = 0;
      const isCoarse = typeof global.matchMedia === "function" && global.matchMedia("(pointer: coarse)").matches;
      this.maxTexBudget = isCoarse ? 34 : 58;

      // Scene state (updated on renderMapWorld / camera change)
      this.universe = "xeno";
      this.universeIdx = 0;
      this.worldW = 776;
      this.worldH = 650;
      this.coreWorld = [388, 361.5];
      this.ringRad = [344, 268];
      this.coreStage = 0;
      this.tiles = [];
      this.highlights = [];
      this.badges = [];
      this.ambientSprites = [];
      this.actionBursts = [];           // active GPU tile action bursts
      this.pathSeg = null; // [x1, y1, x2, y2]

      // Camera state (target vs rendered for silky animated transitions)
      this.targetCam = { x: 0, y: 0, scale: 1 };
      this.renderCam = { x: 0, y: 0, scale: 1 };
      this.camAnim = null;

      // Viewport metrics
      this.vw = 0;
      this.vh = 0;
      this.dpr = 1;

      // Ambient + burst particles (pre-allocated, zero per-frame GC)
      this.particles = [];
      this.fxFloatData = new Float32Array(192 * 7);

      // Loop & FPS telemetry
      this.rafId = 0;
      this.startTime = performance.now();
      this.lastFrameTime = 0;
      this.fpsFrames = 0;
      this.fpsWindowStart = performance.now();
      this.fps = 60;
      this.paused = false;

      this._init();
    }

    _init() {
      if (!this.viewportEl || typeof document === "undefined") return;
      const canvas = document.createElement("canvas");
      canvas.id = "map-gl-canvas";
      canvas.className = "map-gl-canvas";
      canvas.setAttribute("aria-hidden", "true");

      let gl = null;
      try {
        gl = canvas.getContext("webgl2", {
          alpha: false,
          antialias: false,
          depth: false,
          stencil: false,
          powerPreference: "high-performance",
          preserveDrawingBuffer: false
        });
      } catch (_) {
        gl = null;
      }
      if (!gl) return;

      this.canvas = canvas;
      this.gl = gl;
      if (!this._buildPrograms()) {
        this.gl = null;
        this.canvas = null;
        return;
      }

      this.viewportEl.insertBefore(canvas, this.worldEl || this.viewportEl.firstChild);
      this.viewportEl.classList.add("gl-active");
      this.supported = true;
      this.active = true;

      canvas.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        this.contextLost = true;
        if (this.rafId) {
          global.cancelAnimationFrame?.(this.rafId);
          this.rafId = 0;
        }
      }, false);
      canvas.addEventListener("webglcontextrestored", () => {
        this.contextLost = false;
        this.imgTexCache.clear();
        this.lastReadyTexById.clear();
        this.procTexCache.clear();
        this.badgeTexCache.clear();
        if (!this._buildPrograms()) {
          this.active = false;
          this.viewportEl.classList.remove("gl-active");
          return;
        }
        this.vw = 0;
        this.vh = 0;
        this.resize();
        this.startLoop();
      }, false);

      this._initParticles();
      this.resize();
      this.startLoop();
    }

    _compile(type, src) {
      const gl = this.gl;
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("[SSSAMapGL] Shader compile error:", gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    }

    _link(vsSrc, fsSrc) {
      const gl = this.gl;
      const vs = this._compile(gl.VERTEX_SHADER, vsSrc);
      const fs = this._compile(gl.FRAGMENT_SHADER, fsSrc);
      if (!vs || !fs) return null;
      const p = gl.createProgram();
      gl.attachShader(p, vs);
      gl.attachShader(p, fs);
      gl.linkProgram(p);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
        console.warn("[SSSAMapGL] Program link error:", gl.getProgramInfoLog(p));
        gl.deleteProgram(p);
        return null;
      }
      return p;
    }

    _buildPrograms() {
      const gl = this.gl;
      const pBg = this._link(BG_VS, BG_FS);
      const pTile = this._link(TILE_VS, TILE_FS);
      const pHex = this._link(HEX_VS, HEX_FS);
      const pFx = this._link(FX_VS, FX_FS);
      if (!pBg || !pTile || !pHex || !pFx) return false;

      this.progBg = {
        p: pBg,
        uRes: gl.getUniformLocation(pBg, "uRes"),
        uCam: gl.getUniformLocation(pBg, "uCam"),
        uTime: gl.getUniformLocation(pBg, "uTime"),
        uUniverse: gl.getUniformLocation(pBg, "uUniverse"),
        uCoreWorld: gl.getUniformLocation(pBg, "uCoreWorld"),
        uRingRad: gl.getUniformLocation(pBg, "uRingRad"),
        uCoreStage: gl.getUniformLocation(pBg, "uCoreStage")
      };

      this.progTile = {
        p: pTile,
        uRes: gl.getUniformLocation(pTile, "uRes"),
        uCam: gl.getUniformLocation(pTile, "uCam"),
        uPos: gl.getUniformLocation(pTile, "uPos"),
        uSize: gl.getUniformLocation(pTile, "uSize"),
        uUvFrame: gl.getUniformLocation(pTile, "uUvFrame"),
        uBobY: gl.getUniformLocation(pTile, "uBobY"),
        uScaleMul: gl.getUniformLocation(pTile, "uScaleMul"),
        uTex: gl.getUniformLocation(pTile, "uTex"),
        uTone: gl.getUniformLocation(pTile, "uTone"),
        uTint: gl.getUniformLocation(pTile, "uTint")
      };

      this.progHex = {
        p: pHex,
        uRes: gl.getUniformLocation(pHex, "uRes"),
        uCam: gl.getUniformLocation(pHex, "uCam"),
        uPos: gl.getUniformLocation(pHex, "uPos"),
        uSize: gl.getUniformLocation(pHex, "uSize"),
        uMainCol: gl.getUniformLocation(pHex, "uMainCol"),
        uShimmerCol: gl.getUniformLocation(pHex, "uShimmerCol"),
        uTime: gl.getUniformLocation(pHex, "uTime"),
        uMode: gl.getUniformLocation(pHex, "uMode")
      };

      this.progFx = {
        p: pFx,
        uRes: gl.getUniformLocation(pFx, "uRes"),
        uCam: gl.getUniformLocation(pFx, "uCam"),
        uDpr: gl.getUniformLocation(pFx, "uDpr"),
        uIsPoint: gl.getUniformLocation(pFx, "uIsPoint")
      };

      this.emptyVao = gl.createVertexArray();
      this.fxVao = gl.createVertexArray();
      this.fxBuf = gl.createBuffer();
      gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
      gl.bufferData(gl.ARRAY_BUFFER, this.fxFloatData.byteLength, gl.DYNAMIC_DRAW);
      const stride = 7 * 4;
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 1, gl.FLOAT, false, stride, 8);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 12);
      gl.bindVertexArray(null);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      return true;
    }

    _initParticles() {
      this.particles = [];
      for (let i = 0; i < 36; i++) {
        this.particles.push({
          rx: Math.random(),
          ry: Math.random(),
          vx: (Math.random() - 0.5) * 0.018,
          vy: -0.012 - Math.random() * 0.022,
          size: 3.0 + Math.random() * 5.0,
          phase: Math.random() * Math.PI * 2
        });
      }
    }

    resize() {
      if (!this.active || !this.canvas || !this.viewportEl) return;
      const vw = this.viewportEl.clientWidth;
      const vh = this.viewportEl.clientHeight;
      if (!vw || !vh) return;
      // Cap DPR at 2.0 on mobile for crisp rendering with half the fragment load of 3x
      const dpr = Math.min(global.devicePixelRatio || 1, 2);
      if (vw === this.vw && vh === this.vh && dpr === this.dpr) return;
      this.vw = vw;
      this.vh = vh;
      this.dpr = dpr;
      this.canvas.width = Math.max(1, Math.round(vw * dpr));
      this.canvas.height = Math.max(1, Math.round(vh * dpr));
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    }

    setPaused(paused) {
      this.paused = !!paused;
      if (!this.paused && this.active && !this.rafId) {
        this.startLoop();
      }
    }

    startLoop() {
      if (!this.active || this.rafId || this.contextLost) return;
      const tick = (now) => {
        if (!this.active || this.contextLost) { this.rafId = 0; return; }
        if (this.paused || (typeof document !== "undefined" && document.hidden)) {
          this.rafId = 0;
          return;
        }
        this.renderFrame(now);
        this.rafId = global.requestAnimationFrame(tick);
      };
      this.rafId = global.requestAnimationFrame(tick);
    }

    setCamera(cam, animate = false) {
      if (!cam) return;
      this.targetCam.x = cam.x;
      this.targetCam.y = cam.y;
      this.targetCam.scale = cam.scale;
      if (animate && this.renderCam.scale > 0.01 && (Math.abs(this.renderCam.x - cam.x) > 0.5 || Math.abs(this.renderCam.y - cam.y) > 0.5 || Math.abs(this.renderCam.scale - cam.scale) > 0.002)) {
        this.camAnim = {
          sx: this.renderCam.x,
          sy: this.renderCam.y,
          ss: this.renderCam.scale,
          tx: cam.x,
          ty: cam.y,
          ts: cam.scale,
          start: performance.now(),
          dur: 300
        };
      } else {
        this.camAnim = null;
        this.renderCam.x = cam.x;
        this.renderCam.y = cam.y;
        this.renderCam.scale = cam.scale;
      }
    }

    syncScene(scene) {
      if (!scene) return;
      this.universe = scene.universe || "xeno";
      this.universeIdx = this.universe === "park" ? 1 : this.universe === "island" ? 2 : 0;
      this.worldW = scene.worldW || 776;
      this.worldH = scene.worldH || 650;
      this.coreWorld = scene.coreWorld || [this.worldW / 2, this.worldH / 2];
      this.ringRad = scene.ringRad || [344, 268];
      this.coreStage = scene.coreStage || 0;
      this.tiles = scene.tiles || [];
      this.highlights = scene.highlights || [];
      this.badges = scene.badges || [];
      this.ambientSprites = scene.ambientSprites || [];
      this.pathSeg = scene.pathSeg || null;

      // Kick off texture uploads for any newly visible URLs & track active set for LRU VRAM eviction
      const activeUrls = new Set();
      for (let i = 0; i < this.tiles.length; i++) {
        const t = this.tiles[i];
        if (t.url) { activeUrls.add(t.url); this._ensureImageTex(t.url); }
        if (t.fallbackUrl) { activeUrls.add(t.fallbackUrl); this._ensureImageTex(t.fallbackUrl); }
        if (t.revealFromUrl) { activeUrls.add(t.revealFromUrl); this._ensureImageTex(t.revealFromUrl); }
      }
      for (let i = 0; i < this.ambientSprites.length; i++) {
        const a = this.ambientSprites[i];
        if (a.url) { activeUrls.add(a.url); this._ensureImageTex(a.url); }
      }
      this._pruneImageTextures(activeUrls);
    }

    worldToScreen(wx, wy) {
      const c = this.renderCam || { x: 0, y: 0, scale: 1 };
      return {
        x: c.x + wx * c.scale,
        y: c.y + wy * c.scale
      };
    }

    triggerActionBurst(opts) {
      if (!opts) return null;
      const now = typeof performance !== "undefined" ? performance.now() : Date.now();
      const kind = opts.kind || "action";
      const durMs = kind === "upgrade" ? 720 : 620;
      const col = hexToRgbNorm(opts.accent, [0.64, 0.90, 0.21]);
      const particles = [];
      const count = 12;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = 38 + Math.random() * 54;
        const mixWhite = 0.25 + Math.random() * 0.55;
        particles.push({
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed * 0.52 - (44 + Math.random() * 38),
          size: 4.5 + Math.random() * 5.0,
          r: col[0] + (1.0 - col[0]) * mixWhite,
          g: col[1] + (1.0 - col[1]) * mixWhite,
          b: col[2] + (1.0 - col[2]) * mixWhite
        });
      }
      const burst = {
        id: opts.id || "",
        x: Number(opts.x) || 0,
        y: Number(opts.y) || 0,
        color: col,
        kind,
        startMs: now,
        durMs,
        particles
      };
      if (burst.id) {
        this.actionBursts = this.actionBursts.filter((b) => b.id !== burst.id);
      }
      this.actionBursts.push(burst);
      if (this.actionBursts.length > 8) {
        this.actionBursts.splice(0, this.actionBursts.length - 8);
      }
      return burst;
    }

    resetTransientState() {
      this.actionBursts = [];
      this.camAnim = null;
      if (this.lastReadyTexById) this.lastReadyTexById.clear();
      if (this.imgTexCache) {
        for (const [url, rec] of this.imgTexCache.entries()) {
          if (rec && rec.failed) this.imgTexCache.delete(url);
        }
      }
    }

    _pruneImageTextures(activeUrls, maxBudget = this.maxTexBudget) {
      if (!this.imgTexCache || this.imgTexCache.size <= maxBudget) return 0;
      const keep = activeUrls instanceof Set ? activeUrls : new Set();
      let evicted = 0;
      while (this.imgTexCache.size > maxBudget) {
        let oldestUrl = null;
        let oldestSeq = Infinity;
        for (const [url, rec] of this.imgTexCache.entries()) {
          if (keep.has(url) || !rec || (!rec.ready && !rec.failed)) continue;
          const seq = rec.lastUsed || 0;
          if (seq < oldestSeq) {
            oldestSeq = seq;
            oldestUrl = url;
          }
        }
        if (!oldestUrl) break;
        const victim = this.imgTexCache.get(oldestUrl);
        if (victim && victim.tex && this.gl && typeof this.gl.deleteTexture === "function") {
          try { this.gl.deleteTexture(victim.tex); } catch (_) {}
        }
        this.imgTexCache.delete(oldestUrl);
        evicted++;
      }
      return evicted;
    }

    _uploadCanvasToTex(canvasEl, mipmap = true) {
      const gl = this.gl;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvasEl);
      if (mipmap) {
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      } else {
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      }
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      return tex;
    }

    _isImageTexReady(url) {
      if (!url) return false;
      const ex = this.imgTexCache.get(url);
      return Boolean(ex && ex.ready);
    }

    _isImageTexFailed(url) {
      if (!url) return false;
      const ex = this.imgTexCache.get(url);
      return Boolean(ex && ex.failed);
    }

    _ensureImageTex(url) {
      if (!url || !this.gl) return null;
      const ex = this.imgTexCache.get(url);
      if (ex) {
        ex.lastUsed = ++this._texUseSeq;
        return ex.ready ? ex : null;
      }

      const rec = { tex: null, w: 0, h: 0, ready: false, loading: true, failed: false, lastUsed: ++this._texUseSeq };
      this.imgTexCache.set(url, rec);

      const im = new Image();
      im.decoding = "async";
      const finish = () => {
        if (!this.gl || this.contextLost) return;
        if (this.imgTexCache.get(url) !== rec) return;
        let tex = null;
        try {
          const gl = this.gl;
          tex = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          if (this.imgTexCache.get(url) !== rec) {
            gl.deleteTexture(tex);
            return;
          }
          rec.tex = tex;
          rec.w = im.naturalWidth || 512;
          rec.h = im.naturalHeight || 512;
          rec.ready = true;
          rec.loading = false;
          rec.lastUsed = ++this._texUseSeq;
        } catch (_) {
          if (tex && this.gl) {
            try { this.gl.deleteTexture(tex); } catch (__) {}
          }
          rec.loading = false;
          rec.failed = true;
        }
      };
      im.onload = () => {
        if (typeof im.decode === "function") im.decode().then(finish, finish);
        else finish();
      };
      im.onerror = () => { rec.loading = false; rec.failed = true; };
      im.src = url;
      return null;
    }

    _getProceduralHexTex(tile) {
      const key = `${this.universe}:${tile.kind}:${tile.type}:${tile.stateTag || ""}:${tile.icon || ""}:${tile.shortLabel || ""}`;
      const ex = this.procTexCache.get(key);
      if (ex) return ex;

      const c = document.createElement("canvas");
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext("2d");

      const accent = tile.accent || "#84cc16";
      const isChal = tile.kind === "challenge";
      const met = tile.stateTag === "met";
      const fail = tile.stateTag === "failed";

      const topFill = isChal
        ? (met ? "#3f2e08" : fail ? "#2c1014" : "#1e242c")
        : (tile.tint || "#13251d");
      const leftFill = isChal
        ? (met ? "#78350f" : fail ? "#450a0a" : "#151920")
        : "#0c1418";
      const rightFill = isChal
        ? (met ? "#92400e" : fail ? "#5c1111" : "#0f1217")
        : "#080d11";
      const stroke = isChal
        ? (met ? "#fde047" : fail ? "#f87171" : "#64748b")
        : accent;

      const s = 0.5; // 512 -> 256
      // Left bevel face
      ctx.beginPath();
      ctx.moveTo(40 * s, 316 * s);
      ctx.lineTo(256 * s, 380 * s);
      ctx.lineTo(256 * s, 472 * s);
      ctx.lineTo(40 * s, 408 * s);
      ctx.closePath();
      ctx.fillStyle = leftFill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();

      // Right bevel face
      ctx.beginPath();
      ctx.moveTo(256 * s, 380 * s);
      ctx.lineTo(472 * s, 316 * s);
      ctx.lineTo(472 * s, 408 * s);
      ctx.lineTo(256 * s, 472 * s);
      ctx.closePath();
      ctx.fillStyle = rightFill;
      ctx.fill();
      ctx.stroke();

      // Top hex face
      ctx.beginPath();
      ctx.moveTo(256 * s, 124 * s);
      ctx.lineTo(472 * s, 188 * s);
      ctx.lineTo(472 * s, 316 * s);
      ctx.lineTo(256 * s, 380 * s);
      ctx.lineTo(40 * s, 316 * s);
      ctx.lineTo(40 * s, 188 * s);
      ctx.closePath();
      const grad = ctx.createRadialGradient(128, 120, 10, 128, 128, 118);
      grad.addColorStop(0, accent + "44");
      grad.addColorStop(1, topFill);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.stroke();

      // Inner accent ring
      ctx.beginPath();
      ctx.moveTo(256 * s, 148 * s);
      ctx.lineTo(440 * s, 202 * s);
      ctx.lineTo(440 * s, 302 * s);
      ctx.lineTo(256 * s, 356 * s);
      ctx.lineTo(72 * s, 302 * s);
      ctx.lineTo(72 * s, 202 * s);
      ctx.closePath();
      ctx.strokeStyle = stroke;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 1.6;
      if (!met) ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;

      // Center icon
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "44px system-ui, -apple-system, sans-serif";
      const glyph = isChal ? (met ? "🏆" : fail ? "✖" : "🔒") : (tile.icon || "⬡");
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(glyph, 128, 122);

      // Short label
      if (tile.shortLabel) {
        ctx.font = "900 15px system-ui, -apple-system, sans-serif";
        ctx.fillStyle = isChal && met ? "#fef08a" : "#ecfdf3";
        ctx.fillText(tile.shortLabel, 128, 162, 168);
      }

      if (this.procTexCache.size >= 96) {
        const firstKey = this.procTexCache.keys().next().value;
        const old = this.procTexCache.get(firstKey);
        if (old?.tex && this.gl?.deleteTexture) { try { this.gl.deleteTexture(old.tex); } catch (_) {} }
        this.procTexCache.delete(firstKey);
      }
      const rec = { tex: this._uploadCanvasToTex(c, true), w: 256, h: 256 };
      this.procTexCache.set(key, rec);
      return rec;
    }

    _getBadgeTex(badge) {
      const key = `${badge.kind}:${badge.text}:${badge.tone || ""}`;
      const ex = this.badgeTexCache.get(key);
      if (ex) return ex;

      const c = document.createElement("canvas");
      const isCircleIcon = badge.kind === "done" || badge.kind === "pin";

      let worldW = 30;
      let worldH = 30;

      if (isCircleIcon) {
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext("2d");
        const isPaused = badge.kind === "pin" || badge.tone === "paused";
        const bg = isPaused ? "rgba(15, 23, 42, 0.92)" : "rgba(20, 83, 45, 0.92)";
        const brd = isPaused ? "#a3e635" : "#4ade80";
        const fg = isPaused ? "#d9f99d" : "#dcfce7";

        ctx.beginPath();
        ctx.arc(32, 32, 24, 0, Math.PI * 2);
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = brd;
        ctx.stroke();

        if (!isPaused) {
          // Crisp centered vector checkmark
          ctx.beginPath();
          ctx.moveTo(21, 33);
          ctx.lineTo(29, 41);
          ctx.lineTo(44, 24);
          ctx.strokeStyle = fg;
          ctx.lineWidth = 4.5;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        } else {
          // Crisp centered diagonal vector hammer
          ctx.save();
          ctx.translate(32, 32);
          ctx.rotate(-Math.PI / 4);
          ctx.fillStyle = fg;
          ctx.strokeStyle = fg;
          // Handle
          if (typeof ctx.roundRect === "function") {
            ctx.beginPath();
            ctx.roundRect(-2.8, -5, 5.6, 20, 2.8);
            ctx.fill();
            // Hammer head
            ctx.beginPath();
            ctx.roundRect(-12, -14.5, 24, 10, 3);
            ctx.fill();
          } else {
            ctx.fillRect(-2.8, -5, 5.6, 20);
            ctx.fillRect(-12, -14.5, 24, 10);
          }
          ctx.restore();
        }
        worldW = 30;
        worldH = 30;
      } else {
        const txt = badge.text || "";
        const measureCtx = c.getContext("2d");
        measureCtx.font = "900 22px system-ui, -apple-system, sans-serif";
        const tw = Math.ceil(measureCtx.measureText(txt).width);
        const pw = Math.max(52, Math.min(180, tw + 24));
        const ph = 38;
        const margin = 6;
        c.width = pw + margin * 2;
        c.height = ph + margin * 2;

        const ctx = c.getContext("2d");
        ctx.font = "900 22px system-ui, -apple-system, sans-serif";

        let bg = "rgba(10, 18, 22, 0.92)";
        let brd = "rgba(255, 255, 255, 0.28)";
        let fg = "#f8fafc";
        if (badge.tone === "met") {
          bg = "rgba(180, 83, 9, 0.95)"; brd = "#fde047"; fg = "#fef9c3";
        } else if (badge.tone === "failed") {
          bg = "rgba(127, 29, 29, 0.95)"; brd = "#f87171"; fg = "#fee2e2";
        } else if (badge.tone === "paused") {
          bg = "rgba(15, 23, 42, 0.94)"; brd = "#a3e635"; fg = "#d9f99d";
        } else if (badge.tone === "done") {
          bg = "rgba(20, 83, 45, 0.92)"; brd = "#4ade80"; fg = "#dcfce7";
        }

        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(margin, margin, pw, ph, ph / 2);
        } else {
          ctx.rect(margin, margin, pw, ph);
        }
        ctx.fillStyle = bg;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = brd;
        ctx.stroke();

        ctx.fillStyle = fg;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(txt, c.width / 2, c.height / 2 + 1, pw - 14);

        worldW = c.width * 0.52;
        worldH = c.height * 0.52;
      }

      if (this.badgeTexCache.size >= 96) {
        const firstKey = this.badgeTexCache.keys().next().value;
        const old = this.badgeTexCache.get(firstKey);
        if (old?.tex && this.gl?.deleteTexture) { try { this.gl.deleteTexture(old.tex); } catch (_) {} }
        this.badgeTexCache.delete(firstKey);
      }
      const rec = { tex: this._uploadCanvasToTex(c, false), w: worldW, h: worldH };
      this.badgeTexCache.set(key, rec);
      return rec;
    }

    hitTest(screenX, screenY) {
      const c = this.renderCam;
      if (!c || c.scale <= 0.001) return null;
      const wx = (screenX - c.x) / c.scale;
      const wy = (screenY - c.y) / c.scale;

      // Test in reverse painter order (front-most tiles win overlaps)
      for (let i = this.tiles.length - 1; i >= 0; i--) {
        const t = this.tiles[i];
        const lx = wx - t.x;
        const ly = wy - t.y;
        if (lx < -92 || lx > 92 || ly < -64 || ly > 94) continue;
        if (pointInPoly(lx, ly, HEX_HIT_POLY)) {
          return t;
        }
      }
      return null;
    }

    renderFrame(now) {
      if (!this.active || !this.gl || this.contextLost) return;
      this.resize();
      const gl = this.gl;
      const tSec = (now - this.startTime) * 0.001;

      // Smooth camera animation (cubic ease-out)
      if (this.camAnim) {
        const u = Math.max(0, Math.min(1, (now - this.camAnim.start) / this.camAnim.dur));
        const e = 1 - Math.pow(1 - u, 3);
        this.renderCam.x = this.camAnim.sx + (this.camAnim.tx - this.camAnim.sx) * e;
        this.renderCam.y = this.camAnim.sy + (this.camAnim.ty - this.camAnim.sy) * e;
        this.renderCam.scale = this.camAnim.ss + (this.camAnim.ts - this.camAnim.ss) * e;
        if (u >= 1) this.camAnim = null;
      }

      const cx = this.renderCam.x;
      const cy = this.renderCam.y;
      const cs = this.renderCam.scale;

      // ---- PASS 1: Procedural Universe Backdrop ----
      gl.useProgram(this.progBg.p);
      gl.bindVertexArray(this.emptyVao);
      gl.uniform2f(this.progBg.uRes, this.vw, this.vh);
      gl.uniform3f(this.progBg.uCam, cx, cy, cs);
      gl.uniform1f(this.progBg.uTime, tSec);
      gl.uniform1i(this.progBg.uUniverse, this.universeIdx);
      gl.uniform2f(this.progBg.uCoreWorld, this.coreWorld[0], this.coreWorld[1]);
      gl.uniform2f(this.progBg.uRingRad, this.ringRad[0], this.ringRad[1]);
      gl.uniform1f(this.progBg.uCoreStage, this.coreStage);
      gl.disable(gl.BLEND);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);

      // ---- PASS 2: Ambient GPU Particles + Optional #1->#2 Path Line ----
      this._drawFxPass(tSec, cx, cy, cs);

      // ---- PASS 2.5: Ambient Back Layer Sprites ----
      if (this.ambientSprites.length > 0) {
        this._drawAmbientPass(tSec, cx, cy, cs, "back");
      }

      // ---- PASS 3: Isometric Hex Tiles ----
      gl.useProgram(this.progTile.p);
      gl.bindVertexArray(this.emptyVao);
      gl.uniform2f(this.progTile.uRes, this.vw, this.vh);
      gl.uniform3f(this.progTile.uCam, cx, cy, cs);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.progTile.uTex, 0);

      const loadingSpinners = [];
      const revealHighlights = [];
      const activeBurstById = new Map();
      if (this.actionBursts.length > 0) {
        const alive = [];
        for (let i = 0; i < this.actionBursts.length; i++) {
          const b = this.actionBursts[i];
          const el = now - b.startMs;
          // Preserve freshly created bursts whose performance.now() slightly leads the rAF timestamp
          if (el < 0) {
            alive.push(b);
            continue;
          }
          if (el < b.durMs) {
            alive.push(b);
            if (b.id) activeBurstById.set(b.id, b);
            const u = el / b.durMs;
            const e = 1 - Math.pow(1 - u, 3);
            revealHighlights.push({
              x: b.x,
              y: b.y,
              size: TILE_SIZE * (0.98 + 0.30 * e),
              r: b.color[0],
              g: b.color[1],
              b: b.color[2],
              a: 0.66 * Math.pow(1 - u, 1.5),
              sr: 1.0,
              sg: 0.98,
              sb: 0.88,
              shimmer: true,
              mode: 0
            });
          }
        }
        this.actionBursts = alive;
      }

      for (let i = 0; i < this.tiles.length; i++) {
        const tile = this.tiles[i];
        const primaryReady = tile.url ? this._ensureImageTex(tile.url) : null;
        const primaryFailed = tile.url ? this._isImageTexFailed(tile.url) : false;
        let texRec = primaryReady;
        let frames = tile.frames || 1;
        let usingFallback = false;

        if (primaryReady && tile.id) {
          this.lastReadyTexById.set(tile.id, { url: tile.url, rec: primaryReady, frames });
        }
        if (!texRec && tile.id) {
          const prev = this.lastReadyTexById.get(tile.id);
          if (prev && prev.rec?.ready && prev.rec?.tex && this.imgTexCache.get(prev.url) === prev.rec) {
            texRec = prev.rec;
            frames = prev.frames || 1;
            usingFallback = true;
            prev.rec.lastUsed = ++this._texUseSeq;
          }
        }
        if (!texRec && tile.fallbackUrl) {
          texRec = this._ensureImageTex(tile.fallbackUrl);
          if (texRec) {
            frames = tile.fallbackFrames || 1;
            usingFallback = true;
          }
        }
        if (!texRec) {
          texRec = this._getProceduralHexTex(tile);
          frames = 1;
          usingFallback = true;
        }
        if (!texRec || !texRec.tex) continue;

        if (!usingFallback && (tile.loading || (tile.url && !primaryReady && !primaryFailed))) {
          loadingSpinners.push({ x: tile.x, y: tile.y, accent: tile.accent });
        } else if (usingFallback && !primaryReady && !primaryFailed && !this.lastReadyTexById.has(tile.id)) {
          loadingSpinners.push({ x: tile.x, y: tile.y, accent: tile.accent });
        }

        let frameIdx = 0;
        if (frames > 1 && tile.animate !== false) {
          const period = frames === 2 ? 1.15 : frames === 4 ? 1.05 : 1.0;
          frameIdx = Math.floor(((tSec + (tile.phaseOffset || 0)) / period) * frames) % frames;
        }
        const fw = 1.0 / frames;
        const fo = frameIdx * fw;

        let bobY = tile.isFocus ? Math.sin(tSec * 2.1) * -3.0 : 0.0;
        let scaleMul = tile.isFocus ? 1.014 + Math.sin(tSec * 2.1) * 0.008 : 1.0;
        let tileDesat = tile.desat;
        let tileBright = tile.bright;
        let tintR = tile.tintR, tintG = tile.tintG, tintB = tile.tintB, tintA = tile.tintA;

        const burst = tile.id ? activeBurstById.get(tile.id) : null;
        if (burst) {
          const bu = Math.max(0, Math.min(1, (now - burst.startMs) / burst.durMs));
          const bpulse = Math.sin(bu * Math.PI);
          const bpop = Math.sin(Math.min(1, bu * 1.4) * Math.PI) * (1 - bu);
          bobY -= bpulse * 9.5 * (1 - 0.35 * bu);
          scaleMul *= 1 + 0.11 * bpop;
          tileDesat *= 1 - bpulse;
          tileBright += 0.48 * bpulse * (1 - 0.3 * bu);
          const ba = 0.34 * bpulse;
          if (ba > tintA) {
            tintR = burst.color[0];
            tintG = burst.color[1];
            tintB = burst.color[2];
            tintA = ba;
          }
        }

        // Check if a smooth trans -> evo crossfade reveal is active
        let didReveal = false;
        if (tile.revealFromUrl && tile.revealStartMs > 0 && primaryReady) {
          const dur = tile.revealDurMs || 950;
          const elapsed = Math.max(0, now - tile.revealStartMs);
          if (elapsed < dur) {
            didReveal = true;
            const u = elapsed / dur;
            const p = 1 - Math.pow(1 - u, 3);
            const pulse = Math.sin(u * Math.PI);

            const fromRec = this._ensureImageTex(tile.revealFromUrl);
            if (fromRec && fromRec.tex) {
              const ff = tile.revealFromFrames || 1;
              const ffi = ff > 1 ? Math.floor(((tSec + (tile.phaseOffset || 0)) / 1.05) * ff) % ff : 0;
              gl.bindTexture(gl.TEXTURE_2D, fromRec.tex);
              gl.uniform2f(this.progTile.uPos, tile.x, tile.y);
              gl.uniform2f(this.progTile.uSize, TILE_SIZE, TILE_SIZE);
              gl.uniform2f(this.progTile.uUvFrame, ffi / ff, 1.0 / ff);
              gl.uniform1f(this.progTile.uBobY, bobY);
              gl.uniform1f(this.progTile.uScaleMul, scaleMul * (1 + 0.03 * u));
              gl.uniform4f(this.progTile.uTone, tileDesat, tileBright, tile.contrast, tile.opacity * (1 - p));
              gl.uniform4f(this.progTile.uTint, tintR, tintG, tintB, tintA);
              gl.drawArrays(gl.TRIANGLES, 0, 6);
            }

            gl.bindTexture(gl.TEXTURE_2D, texRec.tex);
            gl.uniform2f(this.progTile.uPos, tile.x, tile.y);
            gl.uniform2f(this.progTile.uSize, TILE_SIZE, TILE_SIZE);
            gl.uniform2f(this.progTile.uUvFrame, fo, fw);
            gl.uniform1f(this.progTile.uBobY, bobY - pulse * 4.5);
            gl.uniform1f(this.progTile.uScaleMul, scaleMul * (1 + 0.07 * pulse));
            gl.uniform4f(this.progTile.uTone, tileDesat * (1 - pulse), tileBright + 0.36 * pulse, tile.contrast, tile.opacity * p);
            gl.uniform4f(this.progTile.uTint, 0.99, 0.94, 0.65, 0.22 * pulse);
            gl.drawArrays(gl.TRIANGLES, 0, 6);

            const col = hexToRgbNorm(tile.accent, [0.99, 0.88, 0.35]);
            revealHighlights.push({
              x: tile.x, y: tile.y,
              size: TILE_SIZE * (1 + 0.14 * u),
              r: col[0], g: col[1], b: col[2], a: 0.64 * (1 - u),
              sr: 1.0, sg: 0.98, sb: 0.86, shimmer: true, mode: 0
            });
          }
        }

        if (!didReveal) {
          gl.bindTexture(gl.TEXTURE_2D, texRec.tex);
          gl.uniform2f(this.progTile.uPos, tile.x, tile.y);
          gl.uniform2f(this.progTile.uSize, TILE_SIZE, TILE_SIZE);
          gl.uniform2f(this.progTile.uUvFrame, fo, fw);
          gl.uniform1f(this.progTile.uBobY, bobY);
          gl.uniform1f(this.progTile.uScaleMul, scaleMul);
          gl.uniform4f(this.progTile.uTone, tileDesat, tileBright, tile.contrast, tile.opacity);
          gl.uniform4f(this.progTile.uTint, tintR, tintG, tintB, tintA);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // ---- PASS 4: GPU SDF Hex Highlights, Reveal Pulses & Non-Blocking Spinners ----
      if (this.highlights.length > 0 || revealHighlights.length > 0 || loadingSpinners.length > 0) {
        gl.useProgram(this.progHex.p);
        gl.bindVertexArray(this.emptyVao);
        gl.uniform2f(this.progHex.uRes, this.vw, this.vh);
        gl.uniform3f(this.progHex.uCam, cx, cy, cs);
        gl.uniform1f(this.progHex.uTime, tSec);

        for (let i = 0; i < this.highlights.length; i++) {
          const h = this.highlights[i];
          gl.uniform2f(this.progHex.uPos, h.x, h.y);
          gl.uniform2f(this.progHex.uSize, h.size || TILE_SIZE, h.size || TILE_SIZE);
          gl.uniform4f(this.progHex.uMainCol, h.r, h.g, h.b, h.a);
          gl.uniform4f(this.progHex.uShimmerCol, h.sr, h.sg, h.sb, h.shimmer ? 1.0 : 0.0);
          gl.uniform1i(this.progHex.uMode, h.mode || 0);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }

        for (let i = 0; i < revealHighlights.length; i++) {
          const h = revealHighlights[i];
          gl.uniform2f(this.progHex.uPos, h.x, h.y);
          gl.uniform2f(this.progHex.uSize, h.size, h.size);
          gl.uniform4f(this.progHex.uMainCol, h.r, h.g, h.b, h.a);
          gl.uniform4f(this.progHex.uShimmerCol, h.sr, h.sg, h.sb, 1.0);
          gl.uniform1i(this.progHex.uMode, 0);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }

        for (let i = 0; i < loadingSpinners.length; i++) {
          const sp = loadingSpinners[i];
          const col = hexToRgbNorm(sp.accent, [0.64, 0.90, 0.21]);
          gl.uniform2f(this.progHex.uPos, sp.x, sp.y);
          gl.uniform2f(this.progHex.uSize, TILE_SIZE, TILE_SIZE);
          gl.uniform4f(this.progHex.uMainCol, col[0], col[1], col[2], 1.0);
          gl.uniform4f(this.progHex.uShimmerCol, 1.0, 1.0, 1.0, 0.0);
          gl.uniform1i(this.progHex.uMode, 2);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // ---- PASS 4.5: Ambient Front Layer Sprites ----
      if (this.ambientSprites.length > 0) {
        this._drawAmbientPass(tSec, cx, cy, cs, "front");
      }

      // ---- PASS 4.6: GPU Action Burst Sparks ----
      if (this.actionBursts.length > 0) {
        this._drawBurstParticlesPass(now, cx, cy, cs);
      }

      // ---- PASS 5: Crisp GPU Badges (★/N tags, ✓ done, 🔨 paused, Défi) ----
      if (this.badges.length > 0) {
        gl.useProgram(this.progTile.p);
        gl.bindVertexArray(this.emptyVao);
        gl.uniform2f(this.progTile.uRes, this.vw, this.vh);
        gl.uniform3f(this.progTile.uCam, cx, cy, cs);
        gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(this.progTile.uTex, 0);
        gl.uniform2f(this.progTile.uUvFrame, 0.0, 1.0);
        gl.uniform1f(this.progTile.uBobY, 0.0);
        gl.uniform1f(this.progTile.uScaleMul, 1.0);
        gl.uniform4f(this.progTile.uTone, 0.0, 1.0, 1.0, 1.0);
        gl.uniform4f(this.progTile.uTint, 0.0, 0.0, 0.0, 0.0);

        for (let i = 0; i < this.badges.length; i++) {
          const b = this.badges[i];
          const rec = this._getBadgeTex(b);
          if (!rec || !rec.tex) continue;
          gl.bindTexture(gl.TEXTURE_2D, rec.tex);
          gl.uniform2f(this.progTile.uPos, b.x, b.y);
          gl.uniform2f(this.progTile.uSize, rec.w || 30, rec.h || 30);
          gl.drawArrays(gl.TRIANGLES, 0, 6);
        }
      }

      // FPS counter update (every 500ms)
      this.fpsFrames++;
      if (now - this.fpsWindowStart >= 500) {
        this.fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsWindowStart));
        this.fpsFrames = 0;
        this.fpsWindowStart = now;
      }
      this.lastFrameTime = now;
    }

    _drawAmbientPass(tSec, cx, cy, cs, layer) {
      const gl = this.gl;
      gl.useProgram(this.progTile.p);
      gl.bindVertexArray(this.emptyVao);
      gl.uniform2f(this.progTile.uRes, this.vw, this.vh);
      gl.uniform3f(this.progTile.uCam, cx, cy, cs);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(this.progTile.uTex, 0);
      gl.uniform4f(this.progTile.uTint, 0.0, 0.0, 0.0, 0.0);

      for (let i = 0; i < this.ambientSprites.length; i++) {
        const a = this.ambientSprites[i];
        if ((a.layer || "front") !== layer) continue;
        const rec = this._ensureImageTex(a.url);
        if (!rec || !rec.tex) continue;
        const frames = a.frames || 4;
        const period = a.period || 0.9;
        const fi = Math.floor(((tSec + (a.phase || 0)) / period) * frames) % frames;
        const fw = 1.0 / frames;
        const fo = fi * fw;
        const speed = a.speed || 0.25;
        const t = tSec * speed + (a.phase || 0);
        let wx = a.x;
        let wy = a.y;
        if (a.motion === "orbit") {
          wx += Math.cos(t) * (a.ampX || 36);
          wy += Math.sin(t) * (a.ampY || 18);
        } else if (a.motion === "drift") {
          const span = a.span || 240;
          wx += (((tSec * (a.vx || 16) + (a.phase || 0) * 100) % span) + span) % span - span * 0.5;
          wy += Math.sin(t * 1.6) * (a.ampY || 10);
        } else {
          wx += Math.sin(t * 0.9) * (a.ampX || 18);
          wy += Math.cos(t * 1.3) * (a.ampY || 14);
        }
        const sz = a.size || 72;
        gl.bindTexture(gl.TEXTURE_2D, rec.tex);
        gl.uniform2f(this.progTile.uPos, wx, wy);
        gl.uniform2f(this.progTile.uSize, sz, sz);
        gl.uniform2f(this.progTile.uUvFrame, fo, fw);
        gl.uniform1f(this.progTile.uBobY, 0.0);
        gl.uniform1f(this.progTile.uScaleMul, 1.0);
        gl.uniform4f(this.progTile.uTone, 0.0, 1.0, 1.0, a.opacity ?? 0.92);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
    }

    _drawFxPass(tSec, cx, cy, cs) {
      const gl = this.gl;
      gl.useProgram(this.progFx.p);
      gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
      gl.uniform2f(this.progFx.uRes, this.vw, this.vh);
      gl.uniform3f(this.progFx.uCam, cx, cy, cs);
      gl.uniform1f(this.progFx.uDpr, this.dpr);

      // Ambient motes
      let r = 0.65, g = 0.96, b = 0.30;
      if (this.universeIdx === 1) { r = 0.50; g = 0.92; b = 1.0; }
      else if (this.universeIdx === 2) { r = 0.68; g = 0.97; b = 0.95; }

      const count = this.particles.length;
      const arr = this.fxFloatData;
      for (let i = 0; i < count; i++) {
        const p = this.particles[i];
        const wx = ((p.rx + p.vx * tSec) % 1 + 1) % 1 * this.worldW;
        const wy = ((p.ry + p.vy * tSec) % 1 + 1) % 1 * this.worldH;
        const alpha = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(tSec * 1.8 + p.phase));
        const off = i * 7;
        arr[off] = wx;
        arr[off + 1] = wy;
        arr[off + 2] = p.size;
        arr[off + 3] = r;
        arr[off + 4] = g;
        arr[off + 5] = b;
        arr[off + 6] = alpha;
      }

      gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr.subarray(0, count * 7));
      gl.uniform1i(this.progFx.uIsPoint, 1);
      gl.drawArrays(gl.POINTS, 0, count);

      // Deck path connector (#1 -> #2)
      if (this.pathSeg) {
        const [x1, y1, x2, y2] = this.pathSeg;
        const lineData = arr.subarray(0, 14);
        lineData[0] = x1; lineData[1] = y1; lineData[2] = 1;
        lineData[3] = 0.97; lineData[4] = 0.76; lineData[5] = 0.34; lineData[6] = 0.85;
        lineData[7] = x2; lineData[8] = y2; lineData[9] = 1;
        lineData[10] = 0.97; lineData[11] = 0.76; lineData[12] = 0.34; lineData[13] = 0.85;
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, lineData);
        gl.uniform1i(this.progFx.uIsPoint, 0);
        gl.lineWidth(2.0);
        gl.drawArrays(gl.LINES, 0, 2);
      }
    }

    _drawBurstParticlesPass(now, cx, cy, cs) {
      const gl = this.gl;
      const arr = this.fxFloatData;
      const maxPts = Math.floor(arr.length / 7);
      let n = 0;

      for (let bi = 0; bi < this.actionBursts.length && n < maxPts; bi++) {
        const b = this.actionBursts[bi];
        const el = now - b.startMs;
        if (el < 0 || el >= b.durMs) continue;
        const u = el / b.durMs;
        const dt = el * 0.001;
        const drag = 1 - 0.38 * u;
        const alpha = Math.pow(1 - u, 1.35);
        const pts = b.particles;
        for (let pi = 0; pi < pts.length && n < maxPts; pi++) {
          const p = pts[pi];
          const off = n * 7;
          arr[off] = b.x + p.vx * dt * drag;
          arr[off + 1] = b.y - 10 + p.vy * dt * drag + 70 * dt * dt;
          arr[off + 2] = Math.max(2.0, p.size * (1 - 0.55 * u));
          arr[off + 3] = p.r;
          arr[off + 4] = p.g;
          arr[off + 5] = p.b;
          arr[off + 6] = alpha;
          n++;
        }
      }
      if (n <= 0) return;

      gl.useProgram(this.progFx.p);
      gl.bindVertexArray(this.fxVao);
      gl.bindBuffer(gl.ARRAY_BUFFER, this.fxBuf);
      gl.uniform2f(this.progFx.uRes, this.vw, this.vh);
      gl.uniform3f(this.progFx.uCam, cx, cy, cs);
      gl.uniform1f(this.progFx.uDpr, this.dpr);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, arr.subarray(0, n * 7));
      gl.uniform1i(this.progFx.uIsPoint, 1);
      gl.drawArrays(gl.POINTS, 0, n);
    }

    getStats() {
      return {
        supported: this.supported,
        active: this.active,
        fps: this.fps,
        tiles: this.tiles.length,
        textures: this.imgTexCache.size + this.procTexCache.size,
        dpr: this.dpr,
        universe: this.universe
      };
    }
  }

  function hexToRgbNorm(hex, fallback) {
    const m = String(hex || "").trim().match(/^#([0-9a-f]{6})$/i);
    if (!m) return fallback;
    const n = parseInt(m[1], 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function pointInPoly(x, y, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  global.SSSAMapGL = SSSAMapGL;
})(typeof window !== "undefined" ? window : globalThis);
