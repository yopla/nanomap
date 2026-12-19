// Backend WebGL 2 natif (GLSL 300 es + VAO + mipmaps) avec SkySphere 360° et repli WebGL 1.
(function () {
  const H2Backends = (window.H2Backends = window.H2Backends || {});

  function isLowPowerDprDevice() {
    try {
      const nav = typeof navigator !== "undefined" ? navigator : null;
      const ua = (nav && nav.userAgent) ? nav.userAgent : "";
      const platform = (nav && nav.platform) ? nav.platform : "";
      const touchPoints = (nav && typeof nav.maxTouchPoints === "number") ? nav.maxTouchPoints : 0;
      if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
      if (platform === "MacIntel" && touchPoints > 1) return true;
      if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const minScreen = (typeof screen !== "undefined" && screen)
          ? Math.min(screen.width || 9999, screen.height || 9999)
          : 9999;
        if (coarse && minScreen <= 900) return true;
      }
    } catch (_) {}
    return false;
  }

  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const err = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error("Shader compile error: " + err);
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const err = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error("Program link error: " + err);
    }
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return prog;
  }

  H2Backends.webgl2 = async function createWebGL2Backend(canvas, walls, roomCfg, skyCfg) {
    const ctxOpts = {
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    };

    let isWebGL2 = true;
    let gl = canvas.getContext("webgl2", ctxOpts);
    if (!gl) {
      isWebGL2 = false;
      gl = canvas.getContext("webgl", ctxOpts) || canvas.getContext("experimental-webgl", ctxOpts);
    }
    if (!gl) {
      throw new Error("WebGL indisponible sur ce navigateur.");
    }
    const lowPowerDpr = isLowPowerDprDevice();

    const vsSource = isWebGL2
      ? [
          "#version 300 es",
          "in vec3 aPosition;",
          "in vec2 aUv;",
          "uniform mat4 uMvp;",
          "uniform vec4 uUvRect;",
          "out vec2 vUv;",
          "void main() {",
          "  vUv = uUvRect.xy + aUv * uUvRect.zw;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n")
      : [
          "attribute vec3 aPosition;",
          "attribute vec2 aUv;",
          "uniform mat4 uMvp;",
          "uniform vec4 uUvRect;",
          "varying vec2 vUv;",
          "void main() {",
          "  vUv = uUvRect.xy + aUv * uUvRect.zw;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n");

    const fsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "uniform sampler2D uTex;",
          "uniform float uAlpha;",
          "in vec2 vUv;",
          "out vec4 outColor;",
          "void main() {",
          "  vec4 c = texture(uTex, vUv);",
          "  outColor = vec4(c.rgb, c.a * uAlpha);",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "uniform sampler2D uTex;",
          "uniform float uAlpha;",
          "varying vec2 vUv;",
          "void main() {",
          "  vec4 c = texture2D(uTex, vUv);",
          "  gl_FragColor = vec4(c.rgb, c.a * uAlpha);",
          "}"
        ].join("\n");

    const program = createProgram(gl, vsSource, fsSource);
    const aPosLoc = gl.getAttribLocation(program, "aPosition");
    const aUvLoc = gl.getAttribLocation(program, "aUv");
    const uMvpLoc = gl.getUniformLocation(program, "uMvp");
    const uUvRectLoc = gl.getUniformLocation(program, "uUvRect");
    const uTexLoc = gl.getUniformLocation(program, "uTex");
    const uAlphaLoc = gl.getUniformLocation(program, "uAlpha");

    const skyFsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "uniform sampler2D uTex;",
          "uniform sampler2D uFluidTex;",
          "uniform float uAlpha;",
          "uniform float uDistortion;",
          "uniform float uCurlIntensity;",
          "uniform vec4 uRipples[6];",
          "uniform vec4 uRippleCfg1;",
          "uniform vec4 uRippleCfg2;",
          "in vec2 vUv;",
          "out vec4 outColor;",
          "void main() {",
          "  vec4 fSample = texture(uFluidTex, vUv);",
          "  vec2 flux = (fSample.rg - vec2(0.5)) * 2.0 * uDistortion;",
          "  float curl = (fSample.b - 0.5) * 2.0;",
          "  vec2 warpedUv = vec2(fract(vUv.x - flux.x), clamp(vUv.y - flux.y, 0.001, 0.999));",
          "  float crestAdd = 0.0;",
          "  if (uRippleCfg2.w > 0.5) {",
          "    float phi = (0.5 - warpedUv.y) * 3.14159265;",
          "    float theta = (warpedUv.x - 0.5) * 6.28318530;",
          "    float cosPhi = cos(phi);",
          "    vec3 p = vec3(cosPhi * sin(theta), sin(phi), -cosPhi * cos(theta));",
          "    vec3 totalDisp = vec3(0.0);",
          "    float rSpeed = uRippleCfg1.x;",
          "    float rFreq = uRippleCfg1.y;",
          "    float rWidth = uRippleCfg1.z;",
          "    float rStrength = uRippleCfg1.w;",
          "    float rDecay = uRippleCfg2.x;",
          "    float rCrest = uRippleCfg2.y;",
          "    float rMaxLife = max(0.1, uRippleCfg2.z);",
          "    for (int i = 0; i < 6; i++) {",
          "      vec4 rp = uRipples[i];",
          "      if (rp.w >= 0.0 && rp.w < rMaxLife) {",
          "        vec3 centerDir = rp.xyz;",
          "        float angle = acos(clamp(dot(p, centerDir), -1.0, 1.0));",
          "        float t = rp.w / rMaxLife;",
          "        float easedT = 1.0 - (1.0 - t) * (1.0 - t);",
          "        float waveFront = easedT * min(3.14159265, rSpeed * 1.15);",
          "        float waveDist = angle - waveFront;",
          "        float envelope = exp(-waveDist * waveDist * rWidth * rWidth);",
          "        float fadeIn = min(1.0, rp.w * 4.0);",
          "        float damping = exp(-rp.w * rDecay) * (1.0 - t) * fadeIn;",
          "        float wave = sin(waveDist * rFreq) * envelope;",
          "        vec3 tang = p - centerDir * dot(p, centerDir);",
          "        float tLen = length(tang);",
          "        if (tLen > 0.0005) {",
          "          totalDisp += (tang / tLen) * (wave * damping * rStrength * 0.14);",
          "        }",
          "        crestAdd += wave * damping * rStrength * rCrest * 0.85;",
          "      }",
          "    }",
          "    vec3 pNew = normalize(p + totalDisp);",
          "    float uNew = (abs(pNew.x) + abs(pNew.z) > 0.00001) ? fract(0.5 + atan(pNew.x, -pNew.z) / 6.28318530) : warpedUv.x;",
          "    float vNew = clamp(0.5 - asin(clamp(pNew.y, -1.0, 1.0)) / 3.14159265, 0.001, 0.999);",
          "    warpedUv = vec2(uNew, vNew);",
          "  }",
          "  vec2 ddx = dFdx(warpedUv);",
          "  vec2 ddy = dFdy(warpedUv);",
          "  ddx.x -= floor(ddx.x + 0.5);",
          "  ddy.x -= floor(ddy.x + 0.5);",
          "  vec4 c = textureGrad(uTex, warpedUv, ddx, ddy);",
          "  vec3 col = clamp(c.rgb + vec3(abs(curl) * uCurlIntensity * 0.35 + crestAdd * 0.35), vec3(0.0), vec3(1.0));",
          "  outColor = vec4(col, c.a * uAlpha);",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "uniform sampler2D uTex;",
          "uniform sampler2D uFluidTex;",
          "uniform float uAlpha;",
          "uniform float uDistortion;",
          "uniform float uCurlIntensity;",
          "uniform vec4 uRipples[6];",
          "uniform vec4 uRippleCfg1;",
          "uniform vec4 uRippleCfg2;",
          "varying vec2 vUv;",
          "void main() {",
          "  vec4 fSample = texture2D(uFluidTex, vUv);",
          "  vec2 flux = (fSample.rg - vec2(0.5)) * 2.0 * uDistortion;",
          "  float curl = (fSample.b - 0.5) * 2.0;",
          "  vec2 warpedUv = vec2(fract(vUv.x - flux.x), clamp(vUv.y - flux.y, 0.001, 0.999));",
          "  float crestAdd = 0.0;",
          "  if (uRippleCfg2.w > 0.5) {",
          "    float phi = (0.5 - warpedUv.y) * 3.14159265;",
          "    float theta = (warpedUv.x - 0.5) * 6.28318530;",
          "    float cosPhi = cos(phi);",
          "    vec3 p = vec3(cosPhi * sin(theta), sin(phi), -cosPhi * cos(theta));",
          "    vec3 totalDisp = vec3(0.0);",
          "    float rSpeed = uRippleCfg1.x;",
          "    float rFreq = uRippleCfg1.y;",
          "    float rWidth = uRippleCfg1.z;",
          "    float rStrength = uRippleCfg1.w;",
          "    float rDecay = uRippleCfg2.x;",
          "    float rCrest = uRippleCfg2.y;",
          "    float rMaxLife = max(0.1, uRippleCfg2.z);",
          "    for (int i = 0; i < 6; i++) {",
          "      vec4 rp = uRipples[i];",
          "      if (rp.w >= 0.0 && rp.w < rMaxLife) {",
          "        vec3 centerDir = rp.xyz;",
          "        float angle = acos(clamp(dot(p, centerDir), -1.0, 1.0));",
          "        float t = rp.w / rMaxLife;",
          "        float easedT = 1.0 - (1.0 - t) * (1.0 - t);",
          "        float waveFront = easedT * min(3.14159265, rSpeed * 1.15);",
          "        float waveDist = angle - waveFront;",
          "        float envelope = exp(-waveDist * waveDist * rWidth * rWidth);",
          "        float fadeIn = min(1.0, rp.w * 4.0);",
          "        float damping = exp(-rp.w * rDecay) * (1.0 - t) * fadeIn;",
          "        float wave = sin(waveDist * rFreq) * envelope;",
          "        vec3 tang = p - centerDir * dot(p, centerDir);",
          "        float tLen = length(tang);",
          "        if (tLen > 0.0005) {",
          "          totalDisp += (tang / tLen) * (wave * damping * rStrength * 0.14);",
          "        }",
          "        crestAdd += wave * damping * rStrength * rCrest * 0.85;",
          "      }",
          "    }",
          "    vec3 pNew = normalize(p + totalDisp);",
          "    float uNew = (abs(pNew.x) + abs(pNew.z) > 0.00001) ? fract(0.5 + atan(pNew.x, -pNew.z) / 6.28318530) : warpedUv.x;",
          "    float vNew = clamp(0.5 - asin(clamp(pNew.y, -1.0, 1.0)) / 3.14159265, 0.001, 0.999);",
          "    warpedUv = vec2(uNew, vNew);",
          "  }",
          "  vec4 c = texture2D(uTex, warpedUv);",
          "  vec3 col = clamp(c.rgb + vec3(abs(curl) * uCurlIntensity * 0.35 + crestAdd * 0.35), vec3(0.0), vec3(1.0));",
          "  gl_FragColor = vec4(col, c.a * uAlpha);",
          "}"
        ].join("\n");

    const skyProgram = createProgram(gl, vsSource, skyFsSource);
    const skyPosLoc = gl.getAttribLocation(skyProgram, "aPosition");
    const skyUvLoc = gl.getAttribLocation(skyProgram, "aUv");
    const skyMvpLoc = gl.getUniformLocation(skyProgram, "uMvp");
    const skyUvRectLoc = gl.getUniformLocation(skyProgram, "uUvRect");
    const skyTexLoc = gl.getUniformLocation(skyProgram, "uTex");
    const skyFluidLoc = gl.getUniformLocation(skyProgram, "uFluidTex");
    const skyAlphaLoc = gl.getUniformLocation(skyProgram, "uAlpha");
    const skyDistortLoc = gl.getUniformLocation(skyProgram, "uDistortion");
    const skyCurlLoc = gl.getUniformLocation(skyProgram, "uCurlIntensity");
    const skyRipplesLoc = gl.getUniformLocation(skyProgram, "uRipples") || gl.getUniformLocation(skyProgram, "uRipples[0]");
    const skyRippleCfg1Loc = gl.getUniformLocation(skyProgram, "uRippleCfg1");
    const skyRippleCfg2Loc = gl.getUniformLocation(skyProgram, "uRippleCfg2");

    const wallRippleVsSource = isWebGL2
      ? [
          "#version 300 es",
          "in vec3 aPosition;",
          "uniform mat4 uMvp;",
          "out vec3 vWorldPos;",
          "void main() {",
          "  vWorldPos = aPosition;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n")
      : [
          "attribute vec3 aPosition;",
          "uniform mat4 uMvp;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vWorldPos = aPosition;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n");

    const wallRippleFsBody = [
      "uniform sampler2D uWallTex0;",
      "uniform sampler2D uWallTex1;",
      "uniform sampler2D uWallTex2;",
      "uniform sampler2D uWallTex3;",
      "uniform sampler2D uWallTex4;",
      "uniform sampler2D uWallTex5;",
      "uniform sampler2D uWallTex6;",
      "uniform float uAlpha;",
      "uniform float uPackedMode;",
      "uniform vec3 uSkyCenter;",
      "uniform vec2 uSkyYawCS;",
      "uniform vec4 uRoomGeo1;",
      "uniform vec4 uRoomGeo2;",
      "uniform vec4 uWallRects[7];",
      "uniform vec4 uRipples[6];",
      "uniform vec4 uRippleCfg1;",
      "uniform vec4 uRippleCfg2;",
      isWebGL2 ? "in vec3 vWorldPos;" : "varying vec3 vWorldPos;",
      isWebGL2 ? "out vec4 outColor;" : "",
      "vec4 sampleWall(int idx, vec2 uv) {",
      "  uv = clamp(uv, vec2(0.0), vec2(1.0));",
      "  if (uPackedMode > 0.5) {",
      "    vec4 r = uWallRects[0];",
      "    if (idx == 1) r = uWallRects[1];",
      "    else if (idx == 2) r = uWallRects[2];",
      "    else if (idx == 3) r = uWallRects[3];",
      "    else if (idx == 4) r = uWallRects[4];",
      "    else if (idx == 5) r = uWallRects[5];",
      "    else if (idx == 6) r = uWallRects[6];",
      "    vec2 puv = r.xy + uv * r.zw;",
      isWebGL2 ? "    return texture(uWallTex0, puv);" : "    return texture2D(uWallTex0, puv);",
      "  }",
      isWebGL2
        ? "  if (idx == 0) return texture(uWallTex0, uv);\n  if (idx == 1) return texture(uWallTex1, uv);\n  if (idx == 2) return texture(uWallTex2, uv);\n  if (idx == 3) return texture(uWallTex3, uv);\n  if (idx == 4) return texture(uWallTex4, uv);\n  if (idx == 5) return texture(uWallTex5, uv);\n  return texture(uWallTex6, uv);"
        : "  if (idx == 0) return texture2D(uWallTex0, uv);\n  if (idx == 1) return texture2D(uWallTex1, uv);\n  if (idx == 2) return texture2D(uWallTex2, uv);\n  if (idx == 3) return texture2D(uWallTex3, uv);\n  if (idx == 4) return texture2D(uWallTex4, uv);\n  if (idx == 5) return texture2D(uWallTex5, uv);\n  return texture2D(uWallTex6, uv);",
      "}",
      "void main() {",
      "  vec3 d = normalize(vWorldPos - uSkyCenter);",
      "  float cy = uSkyYawCS.x;",
      "  float sy = uSkyYawCS.y;",
      "  vec3 p = vec3(cy * d.x - sy * d.z, d.y, sy * d.x + cy * d.z);",
      "  vec3 totalDisp = vec3(0.0);",
      "  float crestAdd = 0.0;",
      "  if (uRippleCfg2.w > 0.5) {",
      "    float rSpeed = uRippleCfg1.x;",
      "    float rFreq = uRippleCfg1.y;",
      "    float rWidth = uRippleCfg1.z;",
      "    float rStrength = uRippleCfg1.w;",
      "    float rDecay = uRippleCfg2.x;",
      "    float rCrest = uRippleCfg2.y;",
      "    float rMaxLife = max(0.1, uRippleCfg2.z);",
      "    for (int i = 0; i < 6; i++) {",
      "      vec4 rp = uRipples[i];",
      "      if (rp.w >= 0.0 && rp.w < rMaxLife) {",
      "        vec3 centerDir = rp.xyz;",
      "        float angle = acos(clamp(dot(p, centerDir), -1.0, 1.0));",
      "        float t = rp.w / rMaxLife;",
      "        float easedT = 1.0 - (1.0 - t) * (1.0 - t);",
      "        float waveFront = easedT * min(3.14159265, rSpeed * 1.15);",
      "        float waveDist = angle - waveFront;",
      "        float envelope = exp(-waveDist * waveDist * rWidth * rWidth);",
      "        float fadeIn = min(1.0, rp.w * 4.0);",
      "        float damping = exp(-rp.w * rDecay) * (1.0 - t) * fadeIn;",
      "        float wave = sin(waveDist * rFreq) * envelope;",
      "        vec3 tang = p - centerDir * dot(p, centerDir);",
      "        float tLen = length(tang);",
      "        if (tLen > 0.0005) {",
      "          totalDisp += (tang / tLen) * (wave * damping * rStrength * 0.14);",
      "        }",
      "        crestAdd += wave * damping * rStrength * rCrest * 0.85;",
      "      }",
      "    }",
      "  }",
      "  vec3 pNew = normalize(p + totalDisp);",
      "  vec3 dNew = vec3(cy * pNew.x + sy * pNew.z, pNew.y, -sy * pNew.x + cy * pNew.z);",
      "  float w2 = uRoomGeo1.x;",
      "  float d2 = uRoomGeo1.y;",
      "  float hFb = uRoomGeo1.z;",
      "  float hCour = uRoomGeo1.w;",
      "  float hJar = uRoomGeo2.x;",
      "  float solDepth = uRoomGeo2.y;",
      "  float pX = uRoomGeo2.z;",
      "  float pY = uRoomGeo2.w;",
      "  float bestT = 1e9;",
      "  int hitIdx = 0;",
      "  if (dNew.z < -0.00001) { float t = (-d2 - uSkyCenter.z) / dNew.z; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 0; } }",
      "  if (dNew.z >  0.00001) { float t = ( d2 - uSkyCenter.z) / dNew.z; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 1; } }",
      "  if (dNew.x >  0.00001) { float t = ( w2 - uSkyCenter.x) / dNew.x; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 2; } }",
      "  if (dNew.x < -0.00001) { float t = (-w2 - uSkyCenter.x) / dNew.x; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 3; } }",
      "  if (dNew.y < -0.00001) { float t = (0.0 - uSkyCenter.y) / dNew.y; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 4; } }",
      "  vec3 nTc = vec3(pY - hCour, w2 - pX, 0.0);",
      "  float denTc = dot(nTc, dNew);",
      "  if (denTc > 0.00001) { float t = dot(nTc, vec3(pX, pY, 0.0) - uSkyCenter) / denTc; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 5; } }",
      "  vec3 nTj = vec3(hJar - pY, pX + w2, 0.0);",
      "  float denTj = dot(nTj, dNew);",
      "  if (denTj > 0.00001) { float t = dot(nTj, vec3(pX, pY, 0.0) - uSkyCenter) / denTj; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 6; } }",
      "  vec3 hitPos = uSkyCenter + dNew * bestT;",
      "  vec2 hitUv = vec2(0.5);",
      "  if (hitIdx == 0) { hitUv = vec2((hitPos.x + w2) / (2.0 * w2), (hFb - hitPos.y) / hFb); }",
      "  else if (hitIdx == 1) { hitUv = vec2((w2 - hitPos.x) / (2.0 * w2), (hFb - hitPos.y) / hFb); }",
      "  else if (hitIdx == 2) { hitUv = vec2((hitPos.z + d2) / (2.0 * d2), (hCour - hitPos.y) / hCour); }",
      "  else if (hitIdx == 3) { hitUv = vec2((d2 - hitPos.z) / (2.0 * d2), (hJar - hitPos.y) / hJar); }",
      "  else if (hitIdx == 4) { hitUv = vec2((hitPos.x + w2) / (2.0 * w2), (hitPos.z + d2) / solDepth); }",
      "  else if (hitIdx == 5) { hitUv = vec2((hitPos.z + d2) / (2.0 * d2), (hitPos.x - pX) / max(0.0001, w2 - pX)); }",
      "  else { hitUv = vec2((d2 - hitPos.z) / (2.0 * d2), (pX - hitPos.x) / max(0.0001, pX + w2)); }",
      "  vec4 c = sampleWall(hitIdx, hitUv);",
      "  vec3 col = clamp(c.rgb + vec3(crestAdd * 0.35), vec3(0.0), vec3(1.0));",
      isWebGL2 ? "  outColor = vec4(col, c.a * uAlpha);" : "  gl_FragColor = vec4(col, c.a * uAlpha);",
      "}"
    ].join("\n");

    const wallRippleFsSource = isWebGL2
      ? "#version 300 es\nprecision highp float;\n" + wallRippleFsBody
      : "#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n" + wallRippleFsBody;

    const wallRippleProgram = createProgram(gl, wallRippleVsSource, wallRippleFsSource);
    const wrPosLoc = gl.getAttribLocation(wallRippleProgram, "aPosition");
    const wrMvpLoc = gl.getUniformLocation(wallRippleProgram, "uMvp");
    const wrAlphaLoc = gl.getUniformLocation(wallRippleProgram, "uAlpha");
    const wrPackedModeLoc = gl.getUniformLocation(wallRippleProgram, "uPackedMode");
    const wrSkyCenterLoc = gl.getUniformLocation(wallRippleProgram, "uSkyCenter");
    const wrSkyYawCSLoc = gl.getUniformLocation(wallRippleProgram, "uSkyYawCS");
    const wrRoomGeo1Loc = gl.getUniformLocation(wallRippleProgram, "uRoomGeo1");
    const wrRoomGeo2Loc = gl.getUniformLocation(wallRippleProgram, "uRoomGeo2");
    const wrWallRectsLoc = gl.getUniformLocation(wallRippleProgram, "uWallRects") || gl.getUniformLocation(wallRippleProgram, "uWallRects[0]");
    const wrRipplesLoc = gl.getUniformLocation(wallRippleProgram, "uRipples") || gl.getUniformLocation(wallRippleProgram, "uRipples[0]");
    const wrRippleCfg1Loc = gl.getUniformLocation(wallRippleProgram, "uRippleCfg1");
    const wrRippleCfg2Loc = gl.getUniformLocation(wallRippleProgram, "uRippleCfg2");
    const wrWallTexLocs = [];
    for (let i = 0; i < 7; i++) {
      wrWallTexLocs.push(gl.getUniformLocation(wallRippleProgram, "uWallTex" + i));
    }

    const dynVsSource = isWebGL2
      ? [
          "#version 300 es",
          "in vec3 aPosition;",
          "in vec4 aColor;",
          "uniform mat4 uMvp;",
          "out vec4 vColor;",
          "void main() {",
          "  vColor = aColor;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n")
      : [
          "attribute vec3 aPosition;",
          "attribute vec4 aColor;",
          "uniform mat4 uMvp;",
          "varying vec4 vColor;",
          "void main() {",
          "  vColor = aColor;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n");

    const dynFsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "in vec4 vColor;",
          "out vec4 outColor;",
          "void main() {",
          "  outColor = vColor;",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "varying vec4 vColor;",
          "void main() {",
          "  gl_FragColor = vColor;",
          "}"
        ].join("\n");

    const dynProgram = createProgram(gl, dynVsSource, dynFsSource);
    const dynPosLoc = gl.getAttribLocation(dynProgram, "aPosition");
    const dynColLoc = gl.getAttribLocation(dynProgram, "aColor");
    const dynMvpLoc = gl.getUniformLocation(dynProgram, "uMvp");

    const dynDepthFsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "in vec4 vColor;",
          "out vec4 outColor;",
          "void main() {",
          "  if (vColor.a < 0.85) discard;",
          "  outColor = vec4(0.0);",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "varying vec4 vColor;",
          "void main() {",
          "  if (vColor.a < 0.85) discard;",
          "  gl_FragColor = vec4(0.0);",
          "}"
        ].join("\n");
    const dynOpaqueDepthProgram = createProgram(gl, dynVsSource, dynDepthFsSource);
    const dynDepthPosLoc = gl.getAttribLocation(dynOpaqueDepthProgram, "aPosition");
    const dynDepthColLoc = gl.getAttribLocation(dynOpaqueDepthProgram, "aColor");
    const dynDepthMvpLoc = gl.getUniformLocation(dynOpaqueDepthProgram, "uMvp");
    const canUseDynVaoForDepth = dynDepthPosLoc === dynPosLoc && dynDepthColLoc === dynColLoc;

    const biolumVsSource = isWebGL2
      ? [
          "#version 300 es",
          "in vec3 aPosition;",
          "in vec4 aColor;",
          "uniform mat4 uMvp;",
          "out vec4 vColor;",
          "out vec3 vWorldPos;",
          "void main() {",
          "  vColor = aColor;",
          "  vWorldPos = aPosition;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n")
      : [
          "attribute vec3 aPosition;",
          "attribute vec4 aColor;",
          "uniform mat4 uMvp;",
          "varying vec4 vColor;",
          "varying vec3 vWorldPos;",
          "void main() {",
          "  vColor = aColor;",
          "  vWorldPos = aPosition;",
          "  gl_Position = uMvp * vec4(aPosition, 1.0);",
          "}"
        ].join("\n");

    const biolumFsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "in vec4 vColor;",
          "in vec3 vWorldPos;",
          "uniform float uTime;",
          "uniform vec3 uCamPos;",
          "uniform vec4 uBiolumParams;",
          "uniform float uIsAdd;",
          "out vec4 outColor;",
          "vec3 hueShiftSoft(vec3 c, float shift) {",
          "  vec3 k = vec3(0.57735027);",
          "  float cs = cos(shift);",
          "  float sn = sin(shift);",
          "  return max(vec3(0.0), c * cs + cross(k, c) * sn + k * dot(k, c) * (1.0 - cs));",
          "}",
          "void main() {",
          "  float intensity = max(0.1, uBiolumParams.x);",
          "  float pulseSpd = max(0.0, uBiolumParams.y);",
          "  float chroma = clamp(uBiolumParams.z, 0.0, 1.2);",
          "  float bloom = max(0.0, uBiolumParams.w);",
          "  float shimmer = 0.84 + 0.16 * sin(vWorldPos.x * 9.0 + vWorldPos.y * 11.0 + vWorldPos.z * 7.5 + uTime * pulseSpd * 2.2);",
          "  if (uIsAdd > 0.5) {",
          "    vec3 glow = max(vec3(0.0), vColor.rgb) * shimmer * (0.65 + 0.55 * bloom) * intensity;",
          "    glow = hueShiftSoft(glow, chroma * 0.45 * sin(uTime * 1.1 + vWorldPos.y * 4.0));",
          "    outColor = vec4(glow, clamp(vColor.a, 0.0, 1.0));",
          "    return;",
          "  }",
          "  vec3 dpdx = dFdx(vWorldPos);",
          "  vec3 dpdy = dFdy(vWorldPos);",
          "  vec3 cr = cross(dpdx, dpdy);",
          "  float crLen = length(cr);",
          "  vec3 N = crLen > 1e-6 ? (cr / crLen) : vec3(0.0, 1.0, 0.0);",
          "  vec3 toCam = uCamPos - vWorldPos;",
          "  vec3 V = toCam / max(length(toCam), 1e-5);",
          "  float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);",
          "  float fresnel = pow(max(0.0001, 1.0 - ndv), 2.1);",
          "  float veins = 0.5 + 0.5 * sin(vWorldPos.x * 18.0 + sin(vWorldPos.z * 14.0 + uTime * pulseSpd) * 2.2 + vWorldPos.y * 13.0);",
          "  vec3 baseRgb = max(vec3(0.0), vColor.rgb);",
          "  float lum = dot(baseRgb, vec3(0.2126, 0.7152, 0.0722));",
          "  float emissiveMask = smoothstep(0.22, 0.95, lum);",
          "  vec3 rimTint = hueShiftSoft(baseRgb + vec3(0.04, 0.14, 0.18), chroma * (0.75 + 0.5 * fresnel));",
          "  vec3 sss = rimTint * (0.28 + 0.92 * fresnel) * (0.42 + 0.58 * veins) * (0.35 + 0.65 * emissiveMask) * intensity;",
          "  vec3 hdr = baseRgb * (0.85 + 0.45 * shimmer * (0.4 + 0.6 * emissiveMask) * intensity) + sss * (0.55 + 0.45 * bloom);",
          "  vec3 mapped = hdr / (vec3(1.0) + hdr * 0.42);",
          "  outColor = vec4(clamp(mapped, 0.0, 1.0), clamp(vColor.a, 0.0, 1.0));",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "varying vec4 vColor;",
          "varying vec3 vWorldPos;",
          "uniform float uTime;",
          "uniform vec3 uCamPos;",
          "uniform vec4 uBiolumParams;",
          "uniform float uIsAdd;",
          "void main() {",
          "  float intensity = max(0.1, uBiolumParams.x);",
          "  float pulseSpd = max(0.0, uBiolumParams.y);",
          "  float chroma = clamp(uBiolumParams.z, 0.0, 1.2);",
          "  float bloom = max(0.0, uBiolumParams.w);",
          "  float shimmer = 0.84 + 0.16 * sin(vWorldPos.x * 9.0 + vWorldPos.y * 11.0 + vWorldPos.z * 7.5 + uTime * pulseSpd * 2.2);",
          "  vec3 baseRgb = max(vec3(0.0), vColor.rgb);",
          "  if (uIsAdd > 0.5) {",
          "    vec3 glow = baseRgb * shimmer * (0.65 + 0.55 * bloom) * intensity;",
          "    gl_FragColor = vec4(glow, clamp(vColor.a, 0.0, 1.0));",
          "    return;",
          "  }",
          "  float lum = dot(baseRgb, vec3(0.2126, 0.7152, 0.0722));",
          "  float emissiveMask = smoothstep(0.22, 0.95, lum);",
          "  vec3 irid = vec3(baseRgb.b * 0.4 + 0.1, baseRgb.r * 0.35 + baseRgb.g * 0.65, baseRgb.g * 0.45 + 0.2) * chroma * 0.5;",
          "  vec3 hdr = baseRgb * (0.85 + 0.45 * shimmer * intensity) + irid * emissiveMask * (0.5 + 0.5 * bloom);",
          "  vec3 mapped = hdr / (vec3(1.0) + hdr * 0.42);",
          "  gl_FragColor = vec4(clamp(mapped, 0.0, 1.0), clamp(vColor.a, 0.0, 1.0));",
          "}"
        ].join("\n");

    const biolumProgram = createProgram(gl, biolumVsSource, biolumFsSource);
    const biolumPosLoc = gl.getAttribLocation(biolumProgram, "aPosition");
    const biolumColLoc = gl.getAttribLocation(biolumProgram, "aColor");
    const biolumMvpLoc = gl.getUniformLocation(biolumProgram, "uMvp");
    const biolumTimeLoc = gl.getUniformLocation(biolumProgram, "uTime");
    const biolumCamPosLoc = gl.getUniformLocation(biolumProgram, "uCamPos");
    const biolumParamsLoc = gl.getUniformLocation(biolumProgram, "uBiolumParams");
    const biolumIsAddLoc = gl.getUniformLocation(biolumProgram, "uIsAdd");

    const skyRipplesData = new Float32Array(24);
    for (let i = 0; i < 6; i++) {
      skyRipplesData[i * 4 + 2] = -1.0;
      skyRipplesData[i * 4 + 3] = -1.0;
    }
    const skyRippleCfg1 = new Float32Array([1.4, 28.0, 7.0, 0.45]);
    const skyRippleCfg2 = new Float32Array([0.85, 0.45, 4.0, 0.0]);
    const wallRippleCfg2 = new Float32Array([0.85, 0.45, 4.0, 0.0]);
    const roomGeoBounds = window.H2Room && typeof window.H2Room.getRoomShaderBounds === "function"
      ? window.H2Room.getRoomShaderBounds(walls)
      : new Float32Array([1.2, 1.312, 1.472, 1.072, 0.784, 2.368, 0.252, 1.452]);
    const flatWallRects = new Float32Array(28);
    for (let i = 0; i < 7; i++) {
      flatWallRects[i * 4 + 2] = 1.0;
      flatWallRects[i * 4 + 3] = 1.0;
    }

    const sky = skyCfg || {};
    const skyCenter = Array.isArray(sky.center) ? sky.center.slice(0, 3) : [0.0, 0.6, 0.0];
    const skyBaseYawDeg = typeof sky.yawDeg === "number" ? sky.yawDeg : 0.0;
    const skySeamJarBack = Boolean(sky.seamJarBack);
    const skySeamOffsetDeg = (skySeamJarBack && window.H2Room && typeof window.H2Room.getSkySeamJarBackYawDeg === "function")
      ? window.H2Room.getSkySeamJarBackYawDeg(skyCenter, roomCfg)
      : 0.0;
    const state = {
      showRoof: roomCfg && typeof roomCfg.showRoof === "boolean" ? roomCfg.showRoof : true,
      wallAlpha: roomCfg && typeof roomCfg.wallAlpha === "number" ? roomCfg.wallAlpha : 0.15,
      overlayAlpha: roomCfg && typeof roomCfg.overlayAlpha === "number" ? roomCfg.overlayAlpha : 0.33,
      passAlpha: 0.0,
      showSkySphere: typeof sky.visible === "boolean" ? sky.visible : true,
      skyAlpha: typeof sky.alpha === "number" ? sky.alpha : 1.0,
      skyBaseYawDeg: skyBaseYawDeg,
      skySeamJarBack: skySeamJarBack,
      skyYawDeg: skyBaseYawDeg + skySeamOffsetDeg,
      skyCenter: skyCenter,
      skyFluidDistortion: 0.0,
      skyFluidCurl: 0.0,
      width: 1,
      height: 1
    };

    const overlayDrawers = [];
    const dynamicMeshes = new Map();
    const dynamicQuads = new Map();
    const solidMeshes = new Map();
    const cameraPlanes = new Map();
    let camPlanesFreshThisTurn = false;

    function destroyCameraPlaneEntry(entry) {
      if (!entry) return;
      if (entry.vao && isWebGL2) gl.deleteVertexArray(entry.vao);
      if (entry.posBuf) gl.deleteBuffer(entry.posBuf);
      if (entry.uvBuf) gl.deleteBuffer(entry.uvBuf);
      if (entry.colorTex) gl.deleteTexture(entry.colorTex);
      if (entry.depthRb) gl.deleteRenderbuffer(entry.depthRb);
      if (entry.fbo) gl.deleteFramebuffer(entry.fbo);
    }

    function setCameraPlane(slotId, desc) {
      if (!slotId) return;
      camPlanesFreshThisTurn = false;
      let entry = cameraPlanes.get(slotId);
      if (!desc || desc.enabled === false || !desc.positions || !desc.uvs) {
        if (entry) {
          destroyCameraPlaneEntry(entry);
          cameraPlanes.delete(slotId);
        }
        return;
      }

      const aspect = window.H2Math.clamp(Number(desc.aspect) || 1.6, 0.25, 4.0);
      const fov = window.H2Math.clamp(Number(desc.fov) || 52.0, 10.0, 150.0);
      const near = Math.max(0.01, Number(desc.near) || 0.05);
      const far = Math.max(near + 1.0, Number(desc.far) || 150.0);
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      const texW = Math.min(maxTex, Math.max(64, Math.min(2048, Math.round(Number(desc.resolution) || 512))));
      const texH = Math.min(maxTex, Math.max(64, Math.min(2048, Math.round(texW / aspect))));
      const alpha = typeof desc.alpha === "number" ? Math.max(0, Math.min(1, desc.alpha)) : 1.0;
      const count = 6;

      if (!entry) {
        const vao = isWebGL2 ? gl.createVertexArray() : null;
        if (vao) gl.bindVertexArray(vao);
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        if (vao) {
          gl.enableVertexAttribArray(aPosLoc);
          gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
        }
        const uvBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        if (vao) {
          gl.enableVertexAttribArray(aUvLoc);
          gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
          gl.bindVertexArray(null);
        }
        const fbo = gl.createFramebuffer();
        const colorTex = gl.createTexture();
        const depthRb = gl.createRenderbuffer();
        entry = {
          id: slotId,
          enabled: true,
          position: [0, 0.6, 0],
          direction: [0, 0, -1],
          up: [0, 1, 0],
          fov,
          aspect,
          near,
          far,
          alpha,
          texW: 0,
          texH: 0,
          vao,
          posBuf,
          uvBuf,
          fbo,
          colorTex,
          depthRb,
          excludeMeshSlots: new Set(),
          excludeQuadSlots: new Set(),
          ignoreOtherCameraPlanes: false
        };
        cameraPlanes.set(slotId, entry);
      }

      entry.enabled = true;
      entry.position = Array.isArray(desc.position) ? desc.position.slice(0, 3) : [0, 0.6, 0];
      entry.direction = Array.isArray(desc.direction) ? desc.direction.slice(0, 3) : [0, 0, -1];
      entry.up = Array.isArray(desc.up) ? desc.up.slice(0, 3) : [0, 1, 0];
      entry.fov = fov;
      entry.aspect = aspect;
      entry.near = near;
      entry.far = far;
      entry.alpha = alpha;
      entry.ignoreOtherCameraPlanes = Boolean(desc.ignoreOtherCameraPlanes);
      entry.excludeMeshSlots = new Set(Array.isArray(desc.excludeMeshSlots) ? desc.excludeMeshSlots : []);
      entry.excludeQuadSlots = new Set(Array.isArray(desc.excludeQuadSlots) ? desc.excludeQuadSlots : []);

      gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, desc.positions.subarray(0, count * 3), gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, entry.uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, desc.uvs.subarray(0, count * 2), gl.DYNAMIC_DRAW);

      if (entry.texW !== texW || entry.texH !== texH) {
        entry.texW = texW;
        entry.texH = texH;
        gl.bindTexture(gl.TEXTURE_2D, entry.colorTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, texW, texH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

        gl.bindRenderbuffer(gl.RENDERBUFFER, entry.depthRb);
        gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, texW, texH);

        gl.bindFramebuffer(gl.FRAMEBUFFER, entry.fbo);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, entry.colorTex, 0);
        gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, entry.depthRb);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }
    }

    function drawCameraPlanes(mvpMat, opaquePass, excludeCtx) {
      if (cameraPlanes.size === 0) return;
      let any = false;
      for (const [slotId, entry] of cameraPlanes.entries()) {
        if (!entry.enabled || entry.alpha <= 0.001) continue;
        if ((entry.alpha >= 0.99) !== opaquePass) continue;
        if (excludeCtx && (excludeCtx.ignoreAllCameraPlanes || excludeCtx.cameraPlaneId === slotId)) continue;
        if (!any) {
          gl.useProgram(program);
          gl.uniform1i(uTexLoc, 0);
          gl.uniformMatrix4fv(uMvpLoc, false, mvpMat);
          if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 1.0, 1.0, -1.0);
          gl.depthMask(opaquePass);
          gl.depthFunc(gl.LEQUAL);
          any = true;
        }
        gl.uniform1f(uAlphaLoc, entry.alpha);
        drawEntry(entry, aPosLoc, aUvLoc, entry.colorTex);
      }
      if (any) {
        if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
        gl.depthFunc(gl.LESS);
      }
    }

    function hasActiveSolidMeshes() {
      for (const entry of solidMeshes.values()) {
        if (entry.vertexCount > 0 && entry.alpha > 0.001) return true;
      }
      return false;
    }

    function setSolidMesh(slotId, positions, uvs, vertexCount, sourceCanvas, alpha, modelMatrix, opts) {
      if (!slotId) return;
      const count = Math.max(0, vertexCount | 0);
      const a = typeof alpha === "number" ? Math.max(0, Math.min(1, alpha)) : 1.0;
      const cullFace = opts && (opts.cullFace === "front" || opts.cullFace === "back") ? opts.cullFace : "none";
      let entry = solidMeshes.get(slotId);
      if (count <= 0 || !positions || !uvs || !sourceCanvas || a <= 0.001) {
        if (entry) {
          entry.vertexCount = 0;
          entry.alpha = 0;
        }
        return;
      }
      if (!entry) {
        const vao = isWebGL2 ? gl.createVertexArray() : null;
        if (vao) gl.bindVertexArray(vao);
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        if (vao) {
          gl.enableVertexAttribArray(aPosLoc);
          gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
        }
        const uvBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        if (vao) {
          gl.enableVertexAttribArray(aUvLoc);
          gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
          gl.bindVertexArray(null);
        }
        const texture = gl.createTexture();
        entry = {
          vertexCount: 0, capPosCount: 0, capUvCount: 0, alpha: a, cullFace: cullFace, vao, posBuf, uvBuf, texture,
          sourceRef: null, texVersion: -1,
          posRef: null, posVersion: -1,
          uvRef: null, uvVersion: -1,
          modelMatrix: null
        };
        solidMeshes.set(slotId, entry);
      }
      entry.alpha = a;
      entry.cullFace = cullFace;
      entry.vertexCount = count;
      entry.modelMatrix = modelMatrix || null;

      const pVer = typeof positions._h2Version === "number" ? positions._h2Version : null;
      if (entry.posRef !== positions || pVer === null || entry.posVersion !== pVer) {
        const posSlice = positions.subarray(0, count * 3);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
        if (count > entry.capPosCount) {
          gl.bufferData(gl.ARRAY_BUFFER, posSlice, gl.DYNAMIC_DRAW);
          entry.capPosCount = count;
        } else {
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, posSlice);
        }
        entry.posRef = positions;
        entry.posVersion = pVer === null ? -1 : pVer;
      }
      const uVer = typeof uvs._h2Version === "number" ? uvs._h2Version : null;
      if (entry.uvRef !== uvs || uVer === null || entry.uvVersion !== uVer) {
        const uvSlice = uvs.subarray(0, count * 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.uvBuf);
        if (count > entry.capUvCount) {
          gl.bufferData(gl.ARRAY_BUFFER, uvSlice, gl.DYNAMIC_DRAW);
          entry.capUvCount = count;
        } else {
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, uvSlice);
        }
        entry.uvRef = uvs;
        entry.uvVersion = uVer === null ? -1 : uVer;
      }
      const srcVer = typeof sourceCanvas._h2Version === "number" ? sourceCanvas._h2Version : null;
      if (entry.sourceRef !== sourceCanvas || srcVer === null || entry.texVersion !== srcVer) {
        uploadTexture(entry.texture, sourceCanvas, true, false);
        const w = sourceCanvas.width || 0;
        const h = sourceCanvas.height || 0;
        if (isWebGL2 || (isPow2(w) && isPow2(h))) {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
        }
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      }
    }

    function drawSolidMeshes(mvpMat) {
      if (!hasActiveSolidMeshes()) return;
      gl.depthFunc(gl.LESS);
      gl.useProgram(program);
      gl.uniform1i(uTexLoc, 0);
      if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
      for (const entry of solidMeshes.values()) {
        if (entry.vertexCount <= 0 || entry.alpha <= 0.001) continue;
        if (entry.cullFace === "front") {
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.FRONT);
        } else if (entry.cullFace === "back") {
          gl.enable(gl.CULL_FACE);
          gl.cullFace(gl.BACK);
        } else {
          gl.disable(gl.CULL_FACE);
        }
        gl.depthMask(entry.alpha >= 0.99);
        const m = entry.modelMatrix ? window.H2Math.mat4Multiply(mvpMat, entry.modelMatrix) : mvpMat;
        gl.uniformMatrix4fv(uMvpLoc, false, m);
        gl.uniform1f(uAlphaLoc, entry.alpha);
        drawEntry(entry, aPosLoc, aUvLoc, entry.texture);
      }
      gl.disable(gl.CULL_FACE);
      if (isWebGL2) gl.bindVertexArray(null);
    }

    function hasActiveDynamicQuadLayer(layer) {
      for (const entry of dynamicQuads.values()) {
        if (entry.layer === layer && entry.vertexCount > 0 && entry.alpha > 0.001) return true;
      }
      return false;
    }

    function setDynamicTexturedQuad(slotId, positions, uvs, vertexCount, sourceCanvas, alpha, layer) {
      if (!slotId) return;
      const targetLayer = layer === "sky" ? "sky" : "scene";
      const count = Math.max(0, vertexCount | 0);
      const a = typeof alpha === "number" ? Math.max(0, Math.min(1, alpha)) : 1.0;
      let entry = dynamicQuads.get(slotId);
      if (count <= 0 || !positions || !uvs || !sourceCanvas || a <= 0.001) {
        if (entry) {
          entry.vertexCount = 0;
          entry.alpha = 0;
        }
        return;
      }
      if (!entry) {
        const vao = isWebGL2 ? gl.createVertexArray() : null;
        if (vao) gl.bindVertexArray(vao);
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        if (vao) {
          gl.enableVertexAttribArray(aPosLoc);
          gl.vertexAttribPointer(aPosLoc, 3, gl.FLOAT, false, 0, 0);
        }
        const uvBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
        if (vao) {
          gl.enableVertexAttribArray(aUvLoc);
          gl.vertexAttribPointer(aUvLoc, 2, gl.FLOAT, false, 0, 0);
          gl.bindVertexArray(null);
        }
        const texture = gl.createTexture();
        entry = { layer: targetLayer, vertexCount: 0, capPosCount: 0, capUvCount: 0, uvRef: null, uvVersion: -1, alpha: a, vao, posBuf, uvBuf, texture, sourceRef: null, texVersion: -1, center: [0, 0, 0] };
        dynamicQuads.set(slotId, entry);
      }
      entry.layer = targetLayer;
      entry.alpha = a;
      entry.vertexCount = count;
      let cx = 0.0, cy = 0.0, cz = 0.0;
      for (let i = 0; i < count; i++) {
        const o = i * 3;
        cx += positions[o];
        cy += positions[o + 1];
        cz += positions[o + 2];
      }
      if (!entry.center) entry.center = [0, 0, 0];
      entry.center[0] = cx / count;
      entry.center[1] = cy / count;
      entry.center[2] = cz / count;
      const posSlice = positions.subarray(0, count * 3);
      gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
      if (count > entry.capPosCount) {
        gl.bufferData(gl.ARRAY_BUFFER, posSlice, gl.DYNAMIC_DRAW);
        entry.capPosCount = count;
      } else {
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, posSlice);
      }
      const uVer = typeof uvs._h2Version === "number" ? uvs._h2Version : null;
      if (entry.uvRef !== uvs || uVer === null || entry.uvVersion !== uVer || count > entry.capUvCount) {
        const uvSlice = uvs.subarray(0, count * 2);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.uvBuf);
        if (count > entry.capUvCount) {
          gl.bufferData(gl.ARRAY_BUFFER, uvSlice, gl.DYNAMIC_DRAW);
          entry.capUvCount = count;
        } else {
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, uvSlice);
        }
        entry.uvRef = uvs;
        entry.uvVersion = uVer === null ? -1 : uVer;
      }
      const srcVer = typeof sourceCanvas._h2Version === "number" ? sourceCanvas._h2Version : null;
      const needTexUpload = !entry.sourceRef || entry.sourceRef !== sourceCanvas || srcVer === null || entry.texVersion !== srcVer;
      if (needTexUpload) {
        uploadTexture(entry.texture, sourceCanvas, false, true);
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      }
    }

    function removeSlot(slotId) {
      if (!slotId) return;
      const dm = dynamicMeshes.get(slotId);
      if (dm) {
        if (dm.vao && isWebGL2) gl.deleteVertexArray(dm.vao);
        if (dm.posBuf) gl.deleteBuffer(dm.posBuf);
        if (dm.colBuf) gl.deleteBuffer(dm.colBuf);
        dynamicMeshes.delete(slotId);
      }
      const dq = dynamicQuads.get(slotId);
      if (dq) {
        if (dq.vao && isWebGL2) gl.deleteVertexArray(dq.vao);
        if (dq.posBuf) gl.deleteBuffer(dq.posBuf);
        if (dq.uvBuf) gl.deleteBuffer(dq.uvBuf);
        if (dq.texture) gl.deleteTexture(dq.texture);
        dynamicQuads.delete(slotId);
      }
      const sm = solidMeshes.get(slotId);
      if (sm) {
        if (sm.vao && isWebGL2) gl.deleteVertexArray(sm.vao);
        if (sm.posBuf) gl.deleteBuffer(sm.posBuf);
        if (sm.uvBuf) gl.deleteBuffer(sm.uvBuf);
        if (sm.texture) gl.deleteTexture(sm.texture);
        solidMeshes.delete(slotId);
      }
    }

    const quadDrawList = [];
    function drawDynamicQuads(layer, mvpMat, excludeQuadSlots) {
      if (!hasActiveDynamicQuadLayer(layer)) return;
      quadDrawList.length = 0;
      for (const [slotId, entry] of dynamicQuads.entries()) {
        if (entry.layer !== layer || entry.vertexCount <= 0 || entry.alpha <= 0.001) continue;
        if (excludeQuadSlots && excludeQuadSlots.has(slotId)) continue;
        quadDrawList.push(entry);
      }
      if (quadDrawList.length === 0) return;
      if (layer === "scene" && mvpMat && quadDrawList.length > 1) {
        const m = mvpMat;
        quadDrawList.sort((a, b) => {
          const ac = a.center;
          const bc = b.center;
          const da = ac ? (m[3] * ac[0] + m[7] * ac[1] + m[11] * ac[2] + m[15]) : 0.0;
          const db = bc ? (m[3] * bc[0] + m[7] * bc[1] + m[11] * bc[2] + m[15]) : 0.0;
          return db - da;
        });
      }
      gl.depthMask(false);
      gl.depthFunc(gl.LEQUAL);
      gl.useProgram(program);
      gl.uniform1i(uTexLoc, 0);
      if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
      gl.uniformMatrix4fv(uMvpLoc, false, mvpMat);
      for (let i = 0; i < quadDrawList.length; i++) {
        const entry = quadDrawList[i];
        gl.uniform1f(uAlphaLoc, entry.alpha);
        drawEntry(entry, aPosLoc, aUvLoc, entry.texture);
      }
      gl.depthFunc(gl.LESS);
    }

    function hasActiveDynamicLayer(layer) {
      for (const entry of dynamicMeshes.values()) {
        if (entry.layer === layer && entry.vertexCount > 0) return true;
      }
      return false;
    }

    function setDynamicMesh(slotId, positions, colors, vertexCount, layer, meshOpts) {
      if (!slotId) return;
      const targetLayer = layer === "sky" ? "sky" : "scene";
      const count = Math.max(0, vertexCount | 0);
      let entry = dynamicMeshes.get(slotId);
      if (count <= 0 || !positions || !colors) {
        if (entry) entry.vertexCount = 0;
        return;
      }
      if (!entry) {
        const vao = isWebGL2 ? gl.createVertexArray() : null;
        if (vao) gl.bindVertexArray(vao);
        const posBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
        if (vao) {
          gl.enableVertexAttribArray(dynPosLoc);
          gl.vertexAttribPointer(dynPosLoc, 3, gl.FLOAT, false, 0, 0);
        }
        const colBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, colBuf);
        if (vao) {
          gl.enableVertexAttribArray(dynColLoc);
          gl.vertexAttribPointer(dynColLoc, 4, gl.FLOAT, false, 0, 0);
          gl.bindVertexArray(null);
        }
        entry = {
          layer: targetLayer,
          vertexCount: 0,
          capVerts: 0,
          vao,
          posBuf,
          colBuf,
          priority: 0,
          shader: "default",
          biolumTime: 0.0,
          biolumParams: new Float32Array([1.25, 1.4, 0.38, 1.0])
        };
        dynamicMeshes.set(slotId, entry);
      }
      entry.layer = targetLayer;
      const opts = meshOpts && typeof meshOpts === "object" ? meshOpts : null;
      entry.priority = opts && Number.isFinite(Number(opts.priority)) ? Number(opts.priority) : 0;
      const reqShader = opts && (opts.shader === "biolum" || opts.shader === "biolum_add") ? opts.shader : "default";
      entry.shader = reqShader;
      if (reqShader !== "default" && opts) {
        entry.biolumTime = Number(opts.time) || 0.0;
        entry.biolumParams[0] = Number.isFinite(Number(opts.intensity)) ? Number(opts.intensity) : 1.25;
        entry.biolumParams[1] = Number.isFinite(Number(opts.pulseSpeed)) ? Number(opts.pulseSpeed) : 1.4;
        entry.biolumParams[2] = Number.isFinite(Number(opts.chromaShift)) ? Number(opts.chromaShift) : 0.38;
        entry.biolumParams[3] = Number.isFinite(Number(opts.bloom)) ? Number(opts.bloom) : 1.0;
      }

      const posSlice = positions.subarray(0, count * 3);
      const colSlice = colors.subarray(0, count * 4);
      if (count > entry.capVerts) {
        const nextCap = Math.max(256, Math.ceil(count * 1.5));
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, nextCap * 12, gl.DYNAMIC_DRAW);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, posSlice);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.colBuf);
        gl.bufferData(gl.ARRAY_BUFFER, nextCap * 16, gl.DYNAMIC_DRAW);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, colSlice);
        entry.capVerts = nextCap;
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, posSlice);
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.colBuf);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, colSlice);
      }
      entry.vertexCount = count;
    }

    function drawDynamicLayer(layer, mvpMat, excludeMeshSlots, camPos, passMode) {
      if (!hasActiveDynamicLayer(layer)) return;
      gl.depthMask(false);
      gl.depthFunc(gl.LESS);
      let activeProg = null;
      let isAddBlend = false;
      const cx = camPos ? camPos[0] : 0.0;
      const cy = camPos ? camPos[1] : 0.6;
      const cz = camPos ? camPos[2] : 0.0;
      const canUseDynVaoForBiolum = biolumPosLoc === dynPosLoc && biolumColLoc === dynColLoc;

      for (const [slotId, entry] of dynamicMeshes.entries()) {
        if (entry.layer !== layer || entry.vertexCount <= 0) continue;
        if (passMode === "bg" && (entry.priority || 0) > 0) continue;
        if (passMode === "fg" && (entry.priority || 0) <= 0) continue;
        if (excludeMeshSlots && excludeMeshSlots.has(slotId)) continue;
        const isBiolum = entry.shader === "biolum" || entry.shader === "biolum_add";
        const wantProg = isBiolum ? biolumProgram : dynProgram;
        if (activeProg !== wantProg) {
          gl.useProgram(wantProg);
          activeProg = wantProg;
          if (wantProg === dynProgram) {
            gl.uniformMatrix4fv(dynMvpLoc, false, mvpMat);
          } else {
            gl.uniformMatrix4fv(biolumMvpLoc, false, mvpMat);
            if (biolumCamPosLoc) gl.uniform3f(biolumCamPosLoc, cx, cy, cz);
          }
        }
        const wantAdd = entry.shader === "biolum_add";
        if (wantAdd !== isAddBlend) {
          if (wantAdd) {
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE);
          } else {
            gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
          }
          isAddBlend = wantAdd;
        }
        if (isBiolum) {
          if (biolumTimeLoc) gl.uniform1f(biolumTimeLoc, entry.biolumTime);
          if (biolumParamsLoc) gl.uniform4fv(biolumParamsLoc, entry.biolumParams);
          if (biolumIsAddLoc) gl.uniform1f(biolumIsAddLoc, wantAdd ? 1.0 : 0.0);
        }
        const pLoc = isBiolum ? biolumPosLoc : dynPosLoc;
        const cLoc = isBiolum ? biolumColLoc : dynColLoc;
        if (entry.vao && (!isBiolum || canUseDynVaoForBiolum)) {
          gl.bindVertexArray(entry.vao);
        } else {
          if (isWebGL2) gl.bindVertexArray(null);
          gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
          gl.enableVertexAttribArray(pLoc);
          gl.vertexAttribPointer(pLoc, 3, gl.FLOAT, false, 0, 0);
          gl.bindBuffer(gl.ARRAY_BUFFER, entry.colBuf);
          gl.enableVertexAttribArray(cLoc);
          gl.vertexAttribPointer(cLoc, 4, gl.FLOAT, false, 0, 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, entry.vertexCount);
        if (passMode === "fg" && !isBiolum) {
          gl.colorMask(false, false, false, false);
          gl.depthMask(true);
          gl.useProgram(dynOpaqueDepthProgram);
          gl.uniformMatrix4fv(dynDepthMvpLoc, false, mvpMat);
          if (entry.vao && canUseDynVaoForDepth) {
            gl.bindVertexArray(entry.vao);
          } else {
            if (isWebGL2) gl.bindVertexArray(null);
            gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
            gl.enableVertexAttribArray(dynDepthPosLoc);
            gl.vertexAttribPointer(dynDepthPosLoc, 3, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, entry.colBuf);
            gl.enableVertexAttribArray(dynDepthColLoc);
            gl.vertexAttribPointer(dynDepthColLoc, 4, gl.FLOAT, false, 0, 0);
          }
          gl.drawArrays(gl.TRIANGLES, 0, entry.vertexCount);
          gl.colorMask(true, true, true, true);
          gl.depthMask(false);
          activeProg = dynOpaqueDepthProgram;
        }
      }
      if (isAddBlend) {
        gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      if (isWebGL2) gl.bindVertexArray(null);
    }

    function isPow2(v) {
      return v > 0 && (v & (v - 1)) === 0;
    }

    function uploadTexture(tex, source, repeatU, isDynamic) {
      let srcW = source.naturalWidth || source.videoWidth || source.width || 0;
      let srcH = source.naturalHeight || source.videoHeight || source.height || 0;
      const isVideoSrc = typeof HTMLVideoElement !== "undefined" && source instanceof HTMLVideoElement;
      const fastDynamic = Boolean(isDynamic || isVideoSrc);
      let uploadSrc = source;
      const glMaxTex = (typeof gl.MAX_TEXTURE_SIZE !== "undefined" && gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
      const maxDim = Math.min(glMaxTex, lowPowerDpr ? 2048 : 4096);
      if (!isVideoSrc && !fastDynamic && (srcW > maxDim || srcH > maxDim) && typeof document !== "undefined" && typeof document.createElement === "function") {
        const ratio = Math.min(maxDim / Math.max(1, srcW), maxDim / Math.max(1, srcH));
        const tw = Math.max(1, Math.round(srcW * ratio));
        const th = Math.max(1, Math.round(srcH * ratio));
        const cvs = document.createElement("canvas");
        cvs.width = tw;
        cvs.height = th;
        const ctx2d = cvs.getContext("2d");
        if (ctx2d) {
          ctx2d.drawImage(source, 0, 0, tw, th);
          uploadSrc = cvs;
          srcW = tw;
          srcH = th;
        }
      }
      const canRepeat = Boolean(repeatU) && (isWebGL2 || (isPow2(srcW) && isPow2(srcH)));
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, canRepeat ? gl.REPEAT : gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (fastDynamic && tex._h2FastDynamic && tex._h2W === srcW && tex._h2H === srcH && srcW > 0 && srcH > 0) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, uploadSrc);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, uploadSrc);
        tex._h2W = srcW;
        tex._h2H = srcH;
        tex._h2FastDynamic = fastDynamic;
        if (isWebGL2 && !fastDynamic) {
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        } else {
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        }
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      }
    }

    function createMeshEntry(positions, uvs, vertexCount, fallbackSource, meta, posLocOverride, uvLocOverride, repeatU) {
      const pLoc = typeof posLocOverride === "number" ? posLocOverride : aPosLoc;
      const uLoc = typeof uvLocOverride === "number" ? uvLocOverride : aUvLoc;
      const vao = isWebGL2 ? gl.createVertexArray() : null;
      if (vao) gl.bindVertexArray(vao);

      const posBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
      gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);
      if (vao) {
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 3, gl.FLOAT, false, 0, 0);
      }

      const uvBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuf);
      gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
      if (vao) {
        gl.enableVertexAttribArray(uLoc);
        gl.vertexAttribPointer(uLoc, 2, gl.FLOAT, false, 0, 0);
        gl.bindVertexArray(null);
      }

      const texture = gl.createTexture();
      uploadTexture(texture, fallbackSource, repeatU);

      return Object.assign({
        vertexCount,
        vao,
        posBuf,
        uvBuf,
        texture
      }, meta || {});
    }

    const skyGeom = window.H2Room.buildSkySphere(typeof sky.radius === "number" ? sky.radius : 7.0);
    const skyMesh = createMeshEntry(
      skyGeom.positions,
      skyGeom.uvs,
      skyGeom.vertexCount,
      window.H2Room.createFallbackSkyCanvas(),
      null,
      skyPosLoc,
      skyUvLoc,
      true
    );

    let fluidW = 64;
    let fluidH = 32;
    const skyFluidTex = gl.createTexture();
    (function initFluidTex() {
      const neutral = new Uint8Array(fluidW * fluidH * 4);
      for (let i = 0; i < fluidW * fluidH; i++) {
        const b = i * 4;
        neutral[b] = 128;
        neutral[b + 1] = 128;
        neutral[b + 2] = 128;
        neutral[b + 3] = 0;
      }
      gl.bindTexture(gl.TEXTURE_2D, skyFluidTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, fluidW, fluidH, 0, gl.RGBA, gl.UNSIGNED_BYTE, neutral);
    })();

    function createTransparentCanvas() {
      const c = document.createElement("canvas");
      c.width = 2;
      c.height = 2;
      return c;
    }

    const transparentOverlayCanvas = createTransparentCanvas();

    const gpuWalls = walls.map((wall) => {
      const entry = createMeshEntry(
        wall.positions,
        wall.uvs,
        wall.vertexCount,
        window.H2Room.createFallbackCanvas(wall.index),
        { index: wall.index, name: wall.name, isRoof: wall.isRoof }
      );
      entry.overlayTexture = gl.createTexture();
      uploadTexture(entry.overlayTexture, transparentOverlayCanvas, false);
      entry.passTexture = gl.createTexture();
      uploadTexture(entry.passTexture, transparentOverlayCanvas, false);
      return entry;
    });

    const packedVideoTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, packedVideoTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    let packedVideoActive = false;
    let packedVideoW = 0;
    let packedVideoH = 0;
    let packedWallUvRects = [];

    function setPackedVideoSource(videoEl, wallRects, masterW, masterH) {
      if (!videoEl) {
        packedVideoActive = false;
        return;
      }
      const vw = videoEl.videoWidth || videoEl.width || 0;
      const vh = videoEl.videoHeight || videoEl.height || 0;
      if (!vw || !vh) return;
      const rects = Array.isArray(wallRects) && wallRects.length === gpuWalls.length
        ? wallRects
        : (window.H2Room && Array.isArray(window.H2Room.UPACK_WALL_RECTS) ? window.H2Room.UPACK_WALL_RECTS : null);
      if (!rects || rects.length !== gpuWalls.length) return;
      const mw = masterW || (window.H2Room && window.H2Room.UPACK_MASTER_WIDTH) || 5024;
      const mh = masterH || (window.H2Room && window.H2Room.UPACK_MASTER_HEIGHT) || 5312;

      gl.bindTexture(gl.TEXTURE_2D, packedVideoTex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      if (vw === packedVideoW && vh === packedVideoH) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);
      } else {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, videoEl);
        packedVideoW = vw;
        packedVideoH = vh;
        const hx = 0.5 / vw;
        const hy = 0.5 / vh;
        packedWallUvRects = rects.map((r) => {
          const u0 = r.x / mw;
          const v0 = r.y / mh;
          const du = r.w / mw;
          const dv = r.h / mh;
          const iu0 = Math.min(1, u0 + hx);
          const iv0 = Math.min(1, v0 + hy);
          const idu = Math.max(0.0001, du - 2 * hx);
          const idv = Math.max(0.0001, dv - 2 * hy);
          return new Float32Array([iu0, iv0, idu, idv]);
        });
      }
      packedVideoActive = true;
    }

    function setWallTextureSource(wallIdx, imgOrCanvas) {
      const target = gpuWalls[wallIdx];
      if (!target || !imgOrCanvas) return;
      packedVideoActive = false;
      uploadTexture(target.texture, imgOrCanvas, false);
    }

    function setOverlayWallTextureSource(wallIdx, imgOrCanvas) {
      const target = gpuWalls[wallIdx];
      if (!target || !imgOrCanvas) return;
      uploadTexture(target.overlayTexture, imgOrCanvas, false);
    }

    function setPassWallTextureSource(wallIdx, imgOrCanvas) {
      const target = gpuWalls[wallIdx];
      if (!target || !imgOrCanvas) return;
      uploadTexture(target.passTexture, imgOrCanvas, false);
    }

    let skyBytesW = 0;
    let skyBytesH = 0;

    function setSkyTextureSource(imgOrCanvas) {
      if (!imgOrCanvas) return;
      skyBytesW = 0;
      skyBytesH = 0;
      uploadTexture(skyMesh.texture, imgOrCanvas, true);
    }

    function setSkyTextureBytes(w, h, rgbaData) {
      if (!rgbaData || !w || !h) return;
      gl.bindTexture(gl.TEXTURE_2D, skyMesh.texture);
      if (w !== skyBytesW || h !== skyBytesH) {
        skyBytesW = w;
        skyBytesH = h;
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgbaData);
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgbaData);
      }
    }

    function setSkyFluidData(w, h, rgbaData, distortion, curlIntensity) {
      if (typeof distortion === "number") state.skyFluidDistortion = distortion;
      if (typeof curlIntensity === "number") state.skyFluidCurl = curlIntensity;
      if (!rgbaData || !w || !h) return;
      gl.bindTexture(gl.TEXTURE_2D, skyFluidTex);
      if (w !== fluidW || h !== fluidH) {
        fluidW = w;
        fluidH = h;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, rgbaData);
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgbaData);
      }
    }

    function setSkyRipples(ripplesVec4, cfg1, cfg2, targetMode) {
      if (ripplesVec4 && ripplesVec4.length >= 24) skyRipplesData.set(ripplesVec4.subarray(0, 24));
      if (cfg1 && cfg1.length >= 4) skyRippleCfg1.set(cfg1.subarray(0, 4));
      if (cfg2 && cfg2.length >= 4) {
        const applySky = !targetMode || targetMode === "skysphere" || targetMode === "both";
        const applyWalls = targetMode === "upack" || targetMode === "both";
        skyRippleCfg2.set(cfg2.subarray(0, 4));
        wallRippleCfg2.set(cfg2.subarray(0, 4));
        skyRippleCfg2[3] = applySky ? cfg2[3] : 0.0;
        wallRippleCfg2[3] = applyWalls ? cfg2[3] : 0.0;
      }
    }

    function drawEntry(entry, posLocOverride, uvLocOverride, textureOverride) {
      const pLoc = typeof posLocOverride === "number" ? posLocOverride : aPosLoc;
      const uLoc = typeof uvLocOverride === "number" ? uvLocOverride : aUvLoc;
      if (entry.vao) {
        gl.bindVertexArray(entry.vao);
      } else {
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.posBuf);
        gl.enableVertexAttribArray(pLoc);
        gl.vertexAttribPointer(pLoc, 3, gl.FLOAT, false, 0, 0);

        gl.bindBuffer(gl.ARRAY_BUFFER, entry.uvBuf);
        gl.enableVertexAttribArray(uLoc);
        gl.vertexAttribPointer(uLoc, 2, gl.FLOAT, false, 0, 0);
      }
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textureOverride || entry.texture);
      gl.drawArrays(gl.TRIANGLES, 0, entry.vertexCount);
    }

    let cachedCssW = 0;
    let cachedCssH = 0;
    let sizeDirty = true;
    let viewportDirty = true;
    const markSizeDirty = () => { sizeDirty = true; };
    let canvasResizeObserver = null;
    if (typeof ResizeObserver === "function" && canvas) {
      try {
        canvasResizeObserver = new ResizeObserver(markSizeDirty);
        canvasResizeObserver.observe(canvas);
      } catch (_) {
        canvasResizeObserver = null;
      }
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("resize", markSizeDirty);
      window.addEventListener("orientationchange", markSizeDirty);
    }
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("fullscreenchange", markSizeDirty);
      document.addEventListener("webkitfullscreenchange", markSizeDirty);
    }

    function resize() {
      const maxDpr = lowPowerDpr ? 1.0 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      if (sizeDirty || cachedCssW <= 0 || cachedCssH <= 0) {
        const rect = canvas.getBoundingClientRect();
        cachedCssW = rect.width || window.innerWidth || 1;
        cachedCssH = rect.height || window.innerHeight || 1;
        sizeDirty = false;
        viewportDirty = true;
      }
      const w = Math.max(1, Math.round(cachedCssW * dpr));
      const h = Math.max(1, Math.round(cachedCssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        viewportDirty = true;
      }
      if (viewportDirty || state.width !== w || state.height !== h) {
        state.width = w;
        state.height = h;
        gl.viewport(0, 0, w, h);
        viewportDirty = false;
      }
      return w / h;
    }

    const targetTmp = [0, 0, 0];
    const upRef = [0, 1, 0];

    function renderScenePass(mvp, view, proj, camera, excludeCtx) {
      const exMeshes = excludeCtx ? excludeCtx.meshSlots : null;
      const exQuads = excludeCtx ? excludeCtx.quadSlots : null;
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      // 1. SkySphere 360° en arrière-plan (sans écrire dans le z-buffer)
      const skyActive = state.showSkySphere && state.skyAlpha > 0.001;
      const skyDynActive = hasActiveDynamicLayer("sky") || hasActiveDynamicQuadLayer("sky");
      let mvpSky = null;
      if (skyActive || skyDynActive) {
        const modelSky = window.H2Math.mat4TranslateRotateY(
          state.skyCenter[0],
          state.skyCenter[1],
          state.skyCenter[2],
          window.H2Math.degToRad(state.skyYawDeg)
        );
        mvpSky = window.H2Math.mat4Multiply(mvp, modelSky);
      }

      if (skyActive && mvpSky) {
        gl.depthMask(false);
        gl.useProgram(skyProgram);
        gl.uniform1i(skyTexLoc, 0);
        gl.uniform1i(skyFluidLoc, 1);
        gl.uniformMatrix4fv(skyMvpLoc, false, mvpSky);
        if (skyUvRectLoc) gl.uniform4f(skyUvRectLoc, 0.0, 0.0, 1.0, 1.0);
        gl.uniform1f(skyAlphaLoc, state.skyAlpha);
        gl.uniform1f(skyDistortLoc, state.skyFluidDistortion);
        gl.uniform1f(skyCurlLoc, state.skyFluidCurl);
        if (skyRipplesLoc) gl.uniform4fv(skyRipplesLoc, skyRipplesData);
        if (skyRippleCfg1Loc) gl.uniform4fv(skyRippleCfg1Loc, skyRippleCfg1);
        if (skyRippleCfg2Loc) gl.uniform4fv(skyRippleCfg2Loc, skyRippleCfg2);
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, skyFluidTex);
        drawEntry(skyMesh, skyPosLoc, skyUvLoc);
        gl.activeTexture(gl.TEXTURE0);
      }

      const sceneCamPos = (camera && typeof camera.getEffectivePose === "function")
        ? camera.getEffectivePose().position
        : ((camera && (camera.pos || camera.position)) || [0.0, 0.6, 0.0]);
      if (skyDynActive && mvpSky) {
        drawDynamicLayer("sky", mvpSky, exMeshes, [0.0, 0.0, 0.0]);
      }
      if (hasActiveDynamicQuadLayer("sky") && mvpSky) {
        drawDynamicQuads("sky", mvpSky, exQuads);
      }

      drawSolidMeshes(mvp);

      gl.useProgram(program);
      gl.uniform1i(uTexLoc, 0);

      // 2. Les 7 murs de L'Hybride
      if (state.wallAlpha > 0.001) {
        const isTopView = Boolean(camera && camera.viewMode === "top");
        const baseWallDepthWrite = state.wallAlpha >= 0.99;
        gl.depthMask(baseWallDepthWrite);
        if (wallRippleCfg2[3] > 0.5) {
          gl.useProgram(wallRippleProgram);
          gl.uniformMatrix4fv(wrMvpLoc, false, mvp);
          gl.uniform1f(wrAlphaLoc, state.wallAlpha);
          const isPacked = packedVideoActive && packedWallUvRects.length === gpuWalls.length;
          gl.uniform1f(wrPackedModeLoc, isPacked ? 1.0 : 0.0);
          gl.uniform3f(wrSkyCenterLoc, state.skyCenter[0], state.skyCenter[1], state.skyCenter[2]);
          const yawRad = window.H2Math.degToRad(state.skyYawDeg);
          gl.uniform2f(wrSkyYawCSLoc, Math.cos(yawRad), Math.sin(yawRad));
          gl.uniform4f(wrRoomGeo1Loc, roomGeoBounds[0], roomGeoBounds[1], roomGeoBounds[2], roomGeoBounds[3]);
          gl.uniform4f(wrRoomGeo2Loc, roomGeoBounds[4], roomGeoBounds[5], roomGeoBounds[6], roomGeoBounds[7]);
          if (wrRipplesLoc) gl.uniform4fv(wrRipplesLoc, skyRipplesData);
          if (wrRippleCfg1Loc) gl.uniform4fv(wrRippleCfg1Loc, skyRippleCfg1);
          if (wrRippleCfg2Loc) gl.uniform4fv(wrRippleCfg2Loc, wallRippleCfg2);
          if (isPacked) {
            for (let i = 0; i < 7; i++) {
              flatWallRects.set(packedWallUvRects[i], i * 4);
            }
            if (wrWallRectsLoc) gl.uniform4fv(wrWallRectsLoc, flatWallRects);
            gl.activeTexture(gl.TEXTURE0);
            gl.bindTexture(gl.TEXTURE_2D, packedVideoTex);
            for (let i = 0; i < 7; i++) {
              if (wrWallTexLocs[i]) gl.uniform1i(wrWallTexLocs[i], 0);
            }
          } else {
            for (let i = 0; i < 7; i++) {
              gl.activeTexture(gl.TEXTURE0 + i);
              gl.bindTexture(gl.TEXTURE_2D, gpuWalls[i].texture);
              if (wrWallTexLocs[i]) gl.uniform1i(wrWallTexLocs[i], i);
            }
          }
          if (isWebGL2) gl.bindVertexArray(null);
          for (let i = 0; i < gpuWalls.length; i++) {
            const w = gpuWalls[i];
            if (w.isRoof && !state.showRoof) continue;
            gl.depthMask(baseWallDepthWrite && (isTopView || w.name === "SOL"));
            gl.bindBuffer(gl.ARRAY_BUFFER, w.posBuf);
            gl.enableVertexAttribArray(wrPosLoc);
            gl.vertexAttribPointer(wrPosLoc, 3, gl.FLOAT, false, 0, 0);
            gl.drawArrays(gl.TRIANGLES, 0, w.vertexCount);
          }
          gl.activeTexture(gl.TEXTURE0);
          gl.useProgram(program);
          gl.uniform1i(uTexLoc, 0);
        } else {
          gl.uniformMatrix4fv(uMvpLoc, false, mvp);
          gl.uniform1f(uAlphaLoc, state.wallAlpha);
          if (packedVideoActive && packedWallUvRects.length === gpuWalls.length) {
            for (let i = 0; i < gpuWalls.length; i++) {
              const w = gpuWalls[i];
              if (w.isRoof && !state.showRoof) continue;
              gl.depthMask(baseWallDepthWrite && (isTopView || w.name === "SOL"));
              if (uUvRectLoc) gl.uniform4fv(uUvRectLoc, packedWallUvRects[i]);
              drawEntry(w, undefined, undefined, packedVideoTex);
            }
            if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
          } else {
            if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
            for (let i = 0; i < gpuWalls.length; i++) {
              const w = gpuWalls[i];
              if (w.isRoof && !state.showRoof) continue;
              gl.depthMask(baseWallDepthWrite && (isTopView || w.name === "SOL"));
              drawEntry(w);
            }
          }
        }
        gl.depthMask(baseWallDepthWrite);
      }

      // 3. Layer 7murs Overlay (au-dessus de uPack et SkySphere)
      if (state.overlayAlpha > 0.001) {
        gl.depthMask(false);
        gl.depthFunc(gl.LEQUAL);
        gl.uniformMatrix4fv(uMvpLoc, false, mvp);
        gl.uniform1f(uAlphaLoc, state.overlayAlpha);
        if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
        for (let i = 0; i < gpuWalls.length; i++) {
          const w = gpuWalls[i];
          if (w.isRoof && !state.showRoof) continue;
          drawEntry(w, undefined, undefined, w.overlayTexture);
        }
        gl.depthFunc(gl.LESS);
      }

      // 4. Layer Pass (ex. Collider, sous les bestioles scène)
      if (state.passAlpha > 0.001) {
        gl.depthMask(false);
        gl.depthFunc(gl.LEQUAL);
        gl.uniformMatrix4fv(uMvpLoc, false, mvp);
        gl.uniform1f(uAlphaLoc, state.passAlpha);
        if (uUvRectLoc) gl.uniform4f(uUvRectLoc, 0.0, 0.0, 1.0, 1.0);
        for (let i = 0; i < gpuWalls.length; i++) {
          const w = gpuWalls[i];
          if (w.isRoof && !state.showRoof && !state.showSkySphere) continue;
          drawEntry(w, undefined, undefined, w.passTexture);
        }
        gl.depthFunc(gl.LESS);
      }

      drawCameraPlanes(mvp, true, excludeCtx);
      drawDynamicLayer("scene", mvp, exMeshes, sceneCamPos, "bg");
      drawDynamicLayer("scene", mvp, exMeshes, sceneCamPos, "fg");
      drawDynamicQuads("scene", mvp, exQuads);
      drawCameraPlanes(mvp, false, excludeCtx);

      gl.depthMask(true);
      if (isWebGL2) gl.bindVertexArray(null);

      if (camera) {
        for (let i = 0; i < overlayDrawers.length; i++) {
          try {
            overlayDrawers[i]({ gl, mvp, view, proj, camera });
          } catch (_) {}
        }
      }
    }

    function renderCameraPlanes(force) {
      if (!force && camPlanesFreshThisTurn) return;
      if (cameraPlanes.size === 0) return;
      gl.disable(gl.SCISSOR_TEST);
      for (const [slotId, entry] of cameraPlanes.entries()) {
        if (!entry.enabled || entry.alpha <= 0.001 || !entry.fbo) continue;
        const proj = window.H2Math.mat4Perspective(
          window.H2Math.degToRad(entry.fov),
          entry.aspect,
          entry.near,
          entry.far
        );
        targetTmp[0] = entry.position[0] + entry.direction[0];
        targetTmp[1] = entry.position[1] + entry.direction[1];
        targetTmp[2] = entry.position[2] + entry.direction[2];
        const view = window.H2Math.mat4LookAt(entry.position, targetTmp, entry.up);
        const mvp = window.H2Math.mat4Multiply(proj, view);

        gl.bindFramebuffer(gl.FRAMEBUFFER, entry.fbo);
        gl.viewport(0, 0, entry.texW, entry.texH);
        gl.clearColor(0.043, 0.055, 0.078, 1.0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        renderScenePass(mvp, view, proj, null, {
          cameraPlaneId: slotId,
          ignoreAllCameraPlanes: entry.ignoreOtherCameraPlanes,
          meshSlots: entry.excludeMeshSlots,
          quadSlots: entry.excludeQuadSlots
        });
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      camPlanesFreshThisTurn = true;
      Promise.resolve().then(() => { camPlanesFreshThisTurn = false; });
    }

    function render(camera) {
      const aspect = resize();
      camera.aspect = aspect;

      renderCameraPlanes(false);

      const proj = window.H2Math.mat4Perspective(
        window.H2Math.degToRad(camera.fov),
        aspect,
        0.05,
        150.0
      );
      const pose = typeof camera.getEffectivePose === "function"
        ? camera.getEffectivePose()
        : { position: camera.position, direction: camera.getLookDirection(), up: upRef };
      targetTmp[0] = pose.position[0] + pose.direction[0];
      targetTmp[1] = pose.position[1] + pose.direction[1];
      targetTmp[2] = pose.position[2] + pose.direction[2];
      const view = window.H2Math.mat4LookAt(pose.position, targetTmp, pose.up);
      const mvp = window.H2Math.mat4Multiply(proj, view);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.043, 0.055, 0.078, 1.0);
      gl.depthMask(true);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      renderScenePass(mvp, view, proj, camera);
    }

    let upackFbo = null;
    let upackColorTex = null;
    let upackDepthRb = null;
    let upackW = 0;
    let upackH = 0;
    let upackReadBuf = null;
    let upackImgData = null;

    let cubeFbo = null;
    let cubeColorTex = null;
    let cubeDepthRb = null;
    let cubeFaceSz = 0;

    const eqVsSource = isWebGL2
      ? [
          "#version 300 es",
          "in vec2 aPos;",
          "out vec2 vUv;",
          "void main() {",
          "  vUv = aPos * 0.5 + 0.5;",
          "  gl_Position = vec4(aPos, 0.0, 1.0);",
          "}"
        ].join("\n")
      : [
          "attribute vec2 aPos;",
          "varying vec2 vUv;",
          "void main() {",
          "  vUv = aPos * 0.5 + 0.5;",
          "  gl_Position = vec4(aPos, 0.0, 1.0);",
          "}"
        ].join("\n");

    const eqFsSource = isWebGL2
      ? [
          "#version 300 es",
          "precision highp float;",
          "in vec2 vUv;",
          "uniform sampler2D uCubeAtlas;",
          "uniform float uYawOffset;",
          "uniform float uHalfTexel;",
          "out vec4 outColor;",
          "void main() {",
          "  float u = vUv.x;",
          "  float v = 1.0 - vUv.y;",
          "  float theta = (u - 0.5) * 6.283185307179586 + uYawOffset;",
          "  float phi = (0.5 - v) * 3.141592653589793;",
          "  float cp = cos(phi);",
          "  vec3 d = normalize(vec3(cp * sin(theta), sin(phi), -cp * cos(theta)));",
          "  vec3 ad = abs(d);",
          "  float faceIdx = 0.0;",
          "  vec2 luv = vec2(0.5);",
          "  if (ad.x >= ad.y && ad.x >= ad.z) {",
          "    if (d.x > 0.0) { faceIdx = 0.0; luv = vec2(0.5 + 0.5 * (d.z / ad.x), 0.5 + 0.5 * (d.y / ad.x)); }",
          "    else { faceIdx = 1.0; luv = vec2(0.5 + 0.5 * (-d.z / ad.x), 0.5 + 0.5 * (d.y / ad.x)); }",
          "  } else if (ad.y >= ad.x && ad.y >= ad.z) {",
          "    if (d.y > 0.0) { faceIdx = 2.0; luv = vec2(0.5 + 0.5 * (d.x / ad.y), 0.5 + 0.5 * (d.z / ad.y)); }",
          "    else { faceIdx = 3.0; luv = vec2(0.5 + 0.5 * (d.x / ad.y), 0.5 - 0.5 * (d.z / ad.y)); }",
          "  } else {",
          "    if (d.z < 0.0) { faceIdx = 4.0; luv = vec2(0.5 + 0.5 * (d.x / ad.z), 0.5 + 0.5 * (d.y / ad.z)); }",
          "    else { faceIdx = 5.0; luv = vec2(0.5 + 0.5 * (-d.x / ad.z), 0.5 + 0.5 * (d.y / ad.z)); }",
          "  }",
          "  luv = clamp(luv, vec2(uHalfTexel), vec2(1.0 - uHalfTexel));",
          "  float col = mod(faceIdx, 3.0);",
          "  float row = floor(faceIdx / 3.0);",
          "  vec2 auv = vec2((col + luv.x) / 3.0, (row + luv.y) / 2.0);",
          "  outColor = vec4(texture(uCubeAtlas, auv).rgb, 1.0);",
          "}"
        ].join("\n")
      : [
          "#ifdef GL_FRAGMENT_PRECISION_HIGH",
          "precision highp float;",
          "#else",
          "precision mediump float;",
          "#endif",
          "varying vec2 vUv;",
          "uniform sampler2D uCubeAtlas;",
          "uniform float uYawOffset;",
          "uniform float uHalfTexel;",
          "void main() {",
          "  float u = vUv.x;",
          "  float v = 1.0 - vUv.y;",
          "  float theta = (u - 0.5) * 6.283185307179586 + uYawOffset;",
          "  float phi = (0.5 - v) * 3.141592653589793;",
          "  float cp = cos(phi);",
          "  vec3 d = normalize(vec3(cp * sin(theta), sin(phi), -cp * cos(theta)));",
          "  vec3 ad = abs(d);",
          "  float faceIdx = 0.0;",
          "  vec2 luv = vec2(0.5);",
          "  if (ad.x >= ad.y && ad.x >= ad.z) {",
          "    if (d.x > 0.0) { faceIdx = 0.0; luv = vec2(0.5 + 0.5 * (d.z / ad.x), 0.5 + 0.5 * (d.y / ad.x)); }",
          "    else { faceIdx = 1.0; luv = vec2(0.5 + 0.5 * (-d.z / ad.x), 0.5 + 0.5 * (d.y / ad.x)); }",
          "  } else if (ad.y >= ad.x && ad.y >= ad.z) {",
          "    if (d.y > 0.0) { faceIdx = 2.0; luv = vec2(0.5 + 0.5 * (d.x / ad.y), 0.5 + 0.5 * (d.z / ad.y)); }",
          "    else { faceIdx = 3.0; luv = vec2(0.5 + 0.5 * (d.x / ad.y), 0.5 - 0.5 * (d.z / ad.y)); }",
          "  } else {",
          "    if (d.z < 0.0) { faceIdx = 4.0; luv = vec2(0.5 + 0.5 * (d.x / ad.z), 0.5 + 0.5 * (d.y / ad.z)); }",
          "    else { faceIdx = 5.0; luv = vec2(0.5 + 0.5 * (-d.x / ad.z), 0.5 + 0.5 * (d.y / ad.z)); }",
          "  }",
          "  luv = clamp(luv, vec2(uHalfTexel), vec2(1.0 - uHalfTexel));",
          "  float col = mod(faceIdx, 3.0);",
          "  float row = floor(faceIdx / 3.0);",
          "  vec2 auv = vec2((col + luv.x) / 3.0, (row + luv.y) / 2.0);",
          "  gl_FragColor = vec4(texture2D(uCubeAtlas, auv).rgb, 1.0);",
          "}"
        ].join("\n");

    const eqProgram = createProgram(gl, eqVsSource, eqFsSource);
    const eqPosLoc = gl.getAttribLocation(eqProgram, "aPos");
    const eqAtlasLoc = gl.getUniformLocation(eqProgram, "uCubeAtlas");
    const eqYawLoc = gl.getUniformLocation(eqProgram, "uYawOffset");
    const eqHalfLoc = gl.getUniformLocation(eqProgram, "uHalfTexel");
    const eqQuadVao = isWebGL2 ? gl.createVertexArray() : null;
    if (eqQuadVao) gl.bindVertexArray(eqQuadVao);
    const eqQuadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, eqQuadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1]), gl.STATIC_DRAW);
    if (eqQuadVao) {
      gl.enableVertexAttribArray(eqPosLoc);
      gl.vertexAttribPointer(eqPosLoc, 2, gl.FLOAT, false, 0, 0);
      gl.bindVertexArray(null);
    }

    function ensureCubeTarget(faceSz) {
      if (cubeFbo && cubeFaceSz === faceSz) return;
      if (cubeFbo) gl.deleteFramebuffer(cubeFbo);
      if (cubeColorTex) gl.deleteTexture(cubeColorTex);
      if (cubeDepthRb) gl.deleteRenderbuffer(cubeDepthRb);

      const cw = faceSz * 3;
      const ch = faceSz * 2;
      cubeColorTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, cubeColorTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, cw, ch, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      cubeDepthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, cubeDepthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, cw, ch);

      cubeFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, cubeFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, cubeColorTex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, cubeDepthRb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      cubeFaceSz = faceSz;
    }

    function ensureUpackTarget(w, h) {
      if (upackFbo && upackW === w && upackH === h) return;
      if (upackFbo) gl.deleteFramebuffer(upackFbo);
      if (upackColorTex) gl.deleteTexture(upackColorTex);
      if (upackDepthRb) gl.deleteRenderbuffer(upackDepthRb);

      upackColorTex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, upackColorTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      upackDepthRb = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, upackDepthRb);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);

      upackFbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, upackFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, upackColorTex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, upackDepthRb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);

      upackW = w;
      upackH = h;
      upackReadBuf = new Uint8Array(w * h * 4);
      upackImgData = null;
    }

    async function renderUpackToCanvas(eyePos, targetCanvas, outW, outH, options) {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      if (outW > maxTex || outH > maxTex) {
        throw new Error(`Résolution ${outW}×${outH} supérieure à la limite GPU (${maxTex} px).`);
      }

      const layout = (options && options.layout) || "upack";
      const transparentBg = Boolean(options && options.transparent);
      ensureUpackTarget(outW, outH);
      renderCameraPlanes(false);

      const prevWallAlpha = state.wallAlpha;
      const prevOverlayAlpha = state.overlayAlpha;
      const prevPassAlpha = state.passAlpha;
      const prevShowSky = state.showSkySphere;
      const prevSkyAlpha = state.skyAlpha;
      if (transparentBg) {
        state.wallAlpha = 0.0;
        state.overlayAlpha = 0.0;
        state.passAlpha = 0.0;
        state.showSkySphere = false;
        state.skyAlpha = 0.0;
      }

      try {

      if (layout === "equirect_front" || layout === "equirect_jar_back") {
        const faceSz = Math.max(256, Math.min(1536, Math.floor(maxTex / 3), Math.round(outW / 2)));
        ensureCubeTarget(faceSz);

        const cw = faceSz * 3;
        const ch = faceSz * 2;
        gl.bindFramebuffer(gl.FRAMEBUFFER, cubeFbo);
        gl.disable(gl.SCISSOR_TEST);
        gl.viewport(0, 0, cw, ch);
        gl.clearColor(0.043, 0.055, 0.078, 1.0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST);

        const faces = window.H2Math.computeCubemapFaceMvps(eyePos, 0.05, 150.0, false);
        for (let f = 0; f < 6; f++) {
          const col = f % 3;
          const row = Math.floor(f / 3);
          const vx = col * faceSz;
          const vy = row * faceSz;
          gl.viewport(vx, vy, faceSz, faceSz);
          gl.scissor(vx, vy, faceSz, faceSz);
          gl.depthMask(true);
          gl.clear(gl.DEPTH_BUFFER_BIT);
          renderScenePass(faces[f].mvp, faces[f].view, faces[f].proj, null);
        }

        gl.disable(gl.SCISSOR_TEST);
        gl.bindFramebuffer(gl.FRAMEBUFFER, upackFbo);
        gl.viewport(0, 0, outW, outH);
        gl.disable(gl.DEPTH_TEST);
        gl.disable(gl.BLEND);
        gl.useProgram(eqProgram);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, cubeColorTex);
        gl.uniform1i(eqAtlasLoc, 0);
        const yawOffset = layout === "equirect_jar_back"
          ? window.H2Room.getEquirectJarBackYawOffset(eyePos, roomCfg)
          : 0.0;
        gl.uniform1f(eqYawLoc, yawOffset);
        gl.uniform1f(eqHalfLoc, 0.5 / faceSz);

        if (eqQuadVao) {
          gl.bindVertexArray(eqQuadVao);
        } else {
          gl.bindBuffer(gl.ARRAY_BUFFER, eqQuadBuf);
          gl.enableVertexAttribArray(eqPosLoc);
          gl.vertexAttribPointer(eqPosLoc, 2, gl.FLOAT, false, 0, 0);
        }
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        if (isWebGL2) gl.bindVertexArray(null);
        gl.enable(gl.DEPTH_TEST);
      } else {
        const layoutCfg = window.H2Room.getWallLayoutConfig(layout);
        const rects = layoutCfg.rects;
        const masterW = layoutCfg.masterW;
        const masterH = layoutCfg.masterH;
        const sx = outW / masterW;
        const sy = outH / masterH;

        gl.bindFramebuffer(gl.FRAMEBUFFER, upackFbo);
        gl.disable(gl.SCISSOR_TEST);
        gl.viewport(0, 0, outW, outH);
        gl.clearColor(0.0, 0.0, 0.0, transparentBg ? 0.0 : 1.0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.SCISSOR_TEST);

        for (let i = 0; i < 7; i++) {
          const r = rects[i];
          const x0 = Math.round(r.x * sx);
          const y0 = Math.round(r.y * sy);
          const x1 = Math.round((r.x + r.w) * sx);
          const y1 = Math.round((r.y + r.h) * sy);
          const rw = Math.max(1, x1 - x0);
          const rh = Math.max(1, y1 - y0);
          const glY = outH - y0 - rh;

          gl.viewport(x0, glY, rw, rh);
          gl.scissor(x0, glY, rw, rh);
          gl.depthMask(true);
          gl.clear(gl.DEPTH_BUFFER_BIT);

          const quadPts = window.H2Room.getRotatedQuadPoints(walls[i].quadPoints, r.rot || 0);
          const camM = window.H2Math.computeWallOffAxisMvp(eyePos, quadPts, 0.05, 150.0, false);
          renderScenePass(camM.mvp, camM.view, camM.proj, null);
        }
        gl.disable(gl.SCISSOR_TEST);
      }

      gl.readPixels(0, 0, outW, outH, gl.RGBA, gl.UNSIGNED_BYTE, upackReadBuf);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      } finally {
        if (transparentBg) {
          state.wallAlpha = prevWallAlpha;
          state.overlayAlpha = prevOverlayAlpha;
          state.passAlpha = prevPassAlpha;
          state.showSkySphere = prevShowSky;
          state.skyAlpha = prevSkyAlpha;
        }
      }

      if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
        targetCanvas.width = outW;
        targetCanvas.height = outH;
      }
      const ctx2d = targetCanvas.getContext("2d");
      if (!upackImgData || upackImgData.width !== outW || upackImgData.height !== outH) {
        upackImgData = ctx2d.createImageData(outW, outH);
      }
      const dst = upackImgData.data;
      const stride = outW * 4;
      for (let y = 0; y < outH; y++) {
        const srcRow = (outH - 1 - y) * stride;
        const dstRow = y * stride;
        if (transparentBg) {
          for (let x = 0; x < outW; x++) {
            const s = srcRow + x * 4;
            const d = dstRow + x * 4;
            const a = upackReadBuf[s + 3];
            if (a > 0 && a < 255) {
              const inv = 255.0 / a;
              dst[d] = Math.min(255, Math.round(upackReadBuf[s] * inv));
              dst[d + 1] = Math.min(255, Math.round(upackReadBuf[s + 1] * inv));
              dst[d + 2] = Math.min(255, Math.round(upackReadBuf[s + 2] * inv));
              dst[d + 3] = a;
            } else {
              dst[d] = upackReadBuf[s];
              dst[d + 1] = upackReadBuf[s + 1];
              dst[d + 2] = upackReadBuf[s + 2];
              dst[d + 3] = a;
            }
          }
        } else {
          dst.set(upackReadBuf.subarray(srcRow, srcRow + stride), dstRow);
        }
      }
      ctx2d.putImageData(upackImgData, 0, 0);
    }

    async function renderCameraToCanvas(camPose, targetCanvas, outW, outH, options) {
      const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE) || 4096;
      if (outW > maxTex || outH > maxTex) {
        throw new Error(`Résolution ${outW}×${outH} supérieure à la limite GPU (${maxTex} px).`);
      }

      const pose = camPose || {};
      const pos = Array.isArray(pose.position) && pose.position.length >= 3 ? pose.position : [0.0, 0.6, 0.0];
      const dir = Array.isArray(pose.direction) && pose.direction.length >= 3 ? pose.direction : [0.0, 0.0, -1.0];
      const up = Array.isArray(pose.up) && pose.up.length >= 3 ? pose.up : [0.0, 1.0, 0.0];
      const fov = Number.isFinite(Number(pose.fov)) ? Number(pose.fov) : 75.0;
      const near = Number.isFinite(Number(pose.near)) ? Number(pose.near) : 0.05;
      const far = Number.isFinite(Number(pose.far)) ? Number(pose.far) : 150.0;
      const aspect = outW / Math.max(1, outH);

      ensureUpackTarget(outW, outH);
      renderCameraPlanes(false);

      const proj = window.H2Math.mat4Perspective(window.H2Math.degToRad(fov), aspect, near, far);
      targetTmp[0] = pos[0] + dir[0];
      targetTmp[1] = pos[1] + dir[1];
      targetTmp[2] = pos[2] + dir[2];
      const view = window.H2Math.mat4LookAt(pos, targetTmp, up);
      const mvp = window.H2Math.mat4Multiply(proj, view);

      const prevShowRoof = state.showRoof;
      const hasRoofOverride = Boolean(options && typeof options.showRoof === "boolean");
      try {
        if (hasRoofOverride) state.showRoof = options.showRoof;
        gl.bindFramebuffer(gl.FRAMEBUFFER, upackFbo);
        gl.disable(gl.SCISSOR_TEST);
        gl.viewport(0, 0, outW, outH);
        gl.clearColor(0.043, 0.055, 0.078, 1.0);
        gl.depthMask(true);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        renderScenePass(mvp, view, proj, null);
        gl.readPixels(0, 0, outW, outH, gl.RGBA, gl.UNSIGNED_BYTE, upackReadBuf);
      } finally {
        state.showRoof = prevShowRoof;
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
        targetCanvas.width = outW;
        targetCanvas.height = outH;
      }
      const ctx2d = targetCanvas.getContext("2d");
      if (!upackImgData || upackImgData.width !== outW || upackImgData.height !== outH) {
        upackImgData = ctx2d.createImageData(outW, outH);
      }
      const dst = upackImgData.data;
      const stride = outW * 4;
      for (let y = 0; y < outH; y++) {
        const srcRow = (outH - 1 - y) * stride;
        const dstRow = y * stride;
        dst.set(upackReadBuf.subarray(srcRow, srcRow + stride), dstRow);
      }
      ctx2d.putImageData(upackImgData, 0, 0);
    }

    function dispose() {
      if (canvasResizeObserver && typeof canvasResizeObserver.disconnect === "function") {
        canvasResizeObserver.disconnect();
        canvasResizeObserver = null;
      }
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("resize", markSizeDirty);
        window.removeEventListener("orientationchange", markSizeDirty);
      }
      if (typeof document !== "undefined" && typeof document.removeEventListener === "function") {
        document.removeEventListener("fullscreenchange", markSizeDirty);
        document.removeEventListener("webkitfullscreenchange", markSizeDirty);
      }
      for (const slotId of Array.from(dynamicMeshes.keys())) removeSlot(slotId);
      for (const slotId of Array.from(dynamicQuads.keys())) removeSlot(slotId);
      for (const slotId of Array.from(solidMeshes.keys())) removeSlot(slotId);
      for (const entry of cameraPlanes.values()) destroyCameraPlaneEntry(entry);
      cameraPlanes.clear();
      for (let i = 0; i < gpuWalls.length; i++) {
        const w = gpuWalls[i];
        if (!w) continue;
        if (w.vao && isWebGL2) gl.deleteVertexArray(w.vao);
        if (w.posBuf) gl.deleteBuffer(w.posBuf);
        if (w.uvBuf) gl.deleteBuffer(w.uvBuf);
        if (w.texture) gl.deleteTexture(w.texture);
        if (w.overlayTexture) gl.deleteTexture(w.overlayTexture);
        if (w.passTexture) gl.deleteTexture(w.passTexture);
      }
      if (skyMesh) {
        if (skyMesh.vao && isWebGL2) gl.deleteVertexArray(skyMesh.vao);
        if (skyMesh.posBuf) gl.deleteBuffer(skyMesh.posBuf);
        if (skyMesh.uvBuf) gl.deleteBuffer(skyMesh.uvBuf);
        if (skyMesh.texture) gl.deleteTexture(skyMesh.texture);
      }
      if (skyFluidTex) gl.deleteTexture(skyFluidTex);
      if (packedVideoTex) gl.deleteTexture(packedVideoTex);
      if (eqQuadVao && isWebGL2) gl.deleteVertexArray(eqQuadVao);
      if (eqQuadBuf) gl.deleteBuffer(eqQuadBuf);
      if (upackColorTex) gl.deleteTexture(upackColorTex);
      if (upackDepthRb) gl.deleteRenderbuffer(upackDepthRb);
      if (upackFbo) gl.deleteFramebuffer(upackFbo);
      if (cubeColorTex) gl.deleteTexture(cubeColorTex);
      if (cubeDepthRb) gl.deleteRenderbuffer(cubeDepthRb);
      if (cubeFbo) gl.deleteFramebuffer(cubeFbo);
      if (program) gl.deleteProgram(program);
      if (skyProgram) gl.deleteProgram(skyProgram);
      if (wallRippleProgram) gl.deleteProgram(wallRippleProgram);
      if (dynProgram) gl.deleteProgram(dynProgram);
      if (biolumProgram) gl.deleteProgram(biolumProgram);
      if (eqProgram) gl.deleteProgram(eqProgram);
      upackColorTex = null;
      upackDepthRb = null;
      upackFbo = null;
      cubeColorTex = null;
      cubeDepthRb = null;
      cubeFbo = null;
      upackReadBuf = null;
      overlayDrawers.length = 0;
    }

    function updateWallGeometry(newWalls) {
      if (!Array.isArray(newWalls)) return;
      const count = Math.min(gpuWalls.length, newWalls.length);
      for (let i = 0; i < count; i++) {
        const w = newWalls[i];
        if (!w || !w.positions || !w.uvs) continue;
        gl.bindBuffer(gl.ARRAY_BUFFER, gpuWalls[i].posBuf);
        gl.bufferData(gl.ARRAY_BUFFER, w.positions, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, gpuWalls[i].uvBuf);
        gl.bufferData(gl.ARRAY_BUFFER, w.uvs, gl.STATIC_DRAW);
        gpuWalls[i].vertexCount = w.vertexCount;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null);
      if (window.H2Room && typeof window.H2Room.getRoomShaderBounds === "function") {
        roomGeoBounds.set(window.H2Room.getRoomShaderBounds(newWalls));
      }
    }

    return {
      engineId: "webgl2",
      engineLabel: isWebGL2 ? "WebGL 2" : "WebGL 1",
      gl,
      state,
      updateWallGeometry,
      setWallTextureSource,
      setPackedVideoSource,
      setOverlayWallTextureSource,
      setPassWallTextureSource,
      setSkyTextureSource,
      setSkyTextureBytes,
      setSkyFluidData,
      setSkyRipples,
      setDynamicMesh,
      setDynamicTexturedQuad,
      setSolidMesh,
      removeSlot,
      setCameraPlane,
      dispose,
      render,
      renderUpackToCanvas,
      renderCameraToCanvas,
      renderExportToCanvas: renderUpackToCanvas,
      registerOverlayDrawer(fn) {
        if (typeof fn === "function") overlayDrawers.push(fn);
      }
    };
  };
})();
