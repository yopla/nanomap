// Backend WebGPU natif (WGSL, profondeur [0..1], SkySphere 360° + 7 murs double-face).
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

  H2Backends.webgpu = async function createWebGPUBackend(canvas, walls, roomCfg, skyCfg) {
    if (!navigator.gpu) {
      throw new Error("WebGPU indisponible sur ce navigateur.");
    }
    const lowPowerDpr = isLowPowerDprDevice();

    const adapter = await navigator.gpu.requestAdapter({ powerPreference: "high-performance" });
    if (!adapter) {
      throw new Error("Aucun adaptateur WebGPU disponible.");
    }
    const device = await adapter.requestDevice();
    const format = navigator.gpu.getPreferredCanvasFormat();

    const wgslCode = [
      "struct Uniforms {",
      "  mvp: mat4x4<f32>,",
      "  alpha: vec4<f32>,",
      "};",
      "@group(0) @binding(0) var<uniform> u: Uniforms;",
      "@group(0) @binding(1) var wallSampler: sampler;",
      "@group(0) @binding(2) var wallTex: texture_2d<f32>;",
      "",
      "struct VsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) uv: vec2<f32>,",
      "};",
      "",
      "@vertex",
      "fn vsMain(@location(0) position: vec3<f32>, @location(1) uv: vec2<f32>) -> VsOut {",
      "  var out: VsOut;",
      "  out.pos = u.mvp * vec4<f32>(position, 1.0);",
      "  out.uv = uv;",
      "  return out;",
      "}",
      "",
      "@fragment",
      "fn fsMain(in: VsOut) -> @location(0) vec4<f32> {",
      "  let c = textureSample(wallTex, wallSampler, in.uv);",
      "  return vec4<f32>(c.rgb, c.a * u.alpha.x);",
      "}"
    ].join("\n");

    const skyWgslCode = [
      "struct SkyUniforms {",
      "  mvp: mat4x4<f32>,",
      "  params: vec4<f32>,",
      "  rippleCfg1: vec4<f32>,",
      "  rippleCfg2: vec4<f32>,",
      "  ripples: array<vec4<f32>, 6>,",
      "};",
      "@group(0) @binding(0) var<uniform> u: SkyUniforms;",
      "@group(0) @binding(1) var skySampler: sampler;",
      "@group(0) @binding(2) var skyTex: texture_2d<f32>;",
      "@group(0) @binding(3) var fluidSampler: sampler;",
      "@group(0) @binding(4) var fluidTex: texture_2d<f32>;",
      "",
      "struct VsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) uv: vec2<f32>,",
      "};",
      "",
      "@vertex",
      "fn vsSky(@location(0) position: vec3<f32>, @location(1) uv: vec2<f32>) -> VsOut {",
      "  var out: VsOut;",
      "  out.pos = u.mvp * vec4<f32>(position, 1.0);",
      "  out.uv = uv;",
      "  return out;",
      "}",
      "",
      "@fragment",
      "fn fsSky(in: VsOut) -> @location(0) vec4<f32> {",
      "  let fSample = textureSample(fluidTex, fluidSampler, in.uv);",
      "  let flux = (fSample.rg - vec2<f32>(0.5)) * 2.0 * u.params.y;",
      "  let curl = (fSample.b - 0.5) * 2.0;",
      "  var warpedUv = vec2<f32>(fract(in.uv.x - flux.x), clamp(in.uv.y - flux.y, 0.001, 0.999));",
      "  var crestAdd: f32 = 0.0;",
      "  if (u.rippleCfg2.w > 0.5) {",
      "    let phi = (0.5 - warpedUv.y) * 3.14159265;",
      "    let theta = (warpedUv.x - 0.5) * 6.28318530;",
      "    let cosPhi = cos(phi);",
      "    let p = vec3<f32>(cosPhi * sin(theta), sin(phi), -cosPhi * cos(theta));",
      "    var totalDisp = vec3<f32>(0.0);",
      "    let rSpeed = u.rippleCfg1.x;",
      "    let rFreq = u.rippleCfg1.y;",
      "    let rWidth = u.rippleCfg1.z;",
      "    let rStrength = u.rippleCfg1.w;",
      "    let rDecay = u.rippleCfg2.x;",
      "    let rCrest = u.rippleCfg2.y;",
      "    let rMaxLife = max(0.1, u.rippleCfg2.z);",
      "    for (var i: i32 = 0; i < 6; i = i + 1) {",
      "      let rp = u.ripples[i];",
      "      if (rp.w >= 0.0 && rp.w < rMaxLife) {",
      "        let centerDir = rp.xyz;",
      "        let angle = acos(clamp(dot(p, centerDir), -1.0, 1.0));",
      "        let t = rp.w / rMaxLife;",
      "        let easedT = 1.0 - (1.0 - t) * (1.0 - t);",
      "        let waveFront = easedT * min(3.14159265, rSpeed * 1.15);",
      "        let waveDist = angle - waveFront;",
      "        let envelope = exp(-waveDist * waveDist * rWidth * rWidth);",
      "        let fadeIn = min(1.0, rp.w * 4.0);",
      "        let damping = exp(-rp.w * rDecay) * (1.0 - t) * fadeIn;",
      "        let wave = sin(waveDist * rFreq) * envelope;",
      "        let tang = p - centerDir * dot(p, centerDir);",
      "        let tLen = length(tang);",
      "        if (tLen > 0.0005) {",
      "          totalDisp = totalDisp + (tang / tLen) * (wave * damping * rStrength * 0.14);",
      "        }",
      "        crestAdd = crestAdd + wave * damping * rStrength * rCrest * 0.85;",
      "      }",
      "    }",
      "    let pNew = normalize(p + totalDisp);",
      "    let uNew = select(warpedUv.x, fract(0.5 + atan2(pNew.x, -pNew.z) / 6.28318530), abs(pNew.x) + abs(pNew.z) > 0.00001);",
      "    let vNew = clamp(0.5 - asin(clamp(pNew.y, -1.0, 1.0)) / 3.14159265, 0.001, 0.999);",
      "    warpedUv = vec2<f32>(uNew, vNew);",
      "  }",
      "  let c = textureSample(skyTex, skySampler, warpedUv);",
      "  let col = clamp(c.rgb + vec3<f32>(abs(curl) * u.params.z * 0.35 + crestAdd * 0.35), vec3<f32>(0.0), vec3<f32>(1.0));",
      "  return vec4<f32>(col, c.a * u.params.x);",
      "}"
    ].join("\n");

    const dynWgslCode = [
      "struct DynUniforms {",
      "  mvp: mat4x4<f32>,",
      "};",
      "@group(0) @binding(0) var<uniform> u: DynUniforms;",
      "",
      "struct VsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) color: vec4<f32>,",
      "};",
      "",
      "@vertex",
      "fn vsDyn(@location(0) position: vec3<f32>, @location(1) color: vec4<f32>) -> VsOut {",
      "  var out: VsOut;",
      "  out.pos = u.mvp * vec4<f32>(position, 1.0);",
      "  out.color = color;",
      "  return out;",
      "}",
      "",
      "@fragment",
      "fn fsDyn(in: VsOut) -> @location(0) vec4<f32> {",
      "  return in.color;",
      "}",
      "",
      "@fragment",
      "fn fsDynOpaqueDepth(in: VsOut) -> @location(0) vec4<f32> {",
      "  if (in.color.a < 0.85) { discard; }",
      "  return vec4<f32>(0.0);",
      "}"
    ].join("\n");

    const shaderModule = device.createShaderModule({ code: wgslCode });
    const skyShaderModule = device.createShaderModule({ code: skyWgslCode });
    const dynShaderModule = device.createShaderModule({ code: dynWgslCode });

    const biolumWgslCode = [
      "struct BiolumUniforms {",
      "  mvp: mat4x4<f32>,",
      "  camPosTime: vec4<f32>,",
      "  biolumParams: vec4<f32>,",
      "};",
      "@group(0) @binding(0) var<uniform> u: BiolumUniforms;",
      "",
      "struct BiolumVsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) color: vec4<f32>,",
      "  @location(1) worldPos: vec3<f32>,",
      "};",
      "",
      "@vertex",
      "fn vsBiolum(@location(0) position: vec3<f32>, @location(1) color: vec4<f32>) -> BiolumVsOut {",
      "  var out: BiolumVsOut;",
      "  out.pos = u.mvp * vec4<f32>(position, 1.0);",
      "  out.color = color;",
      "  out.worldPos = position;",
      "  return out;",
      "}",
      "",
      "fn hueShiftSoft(c: vec3<f32>, shift: f32) -> vec3<f32> {",
      "  let k = vec3<f32>(0.57735027);",
      "  let cs = cos(shift);",
      "  let sn = sin(shift);",
      "  return max(vec3<f32>(0.0), c * cs + cross(k, c) * sn + k * dot(k, c) * (1.0 - cs));",
      "}",
      "",
      "@fragment",
      "fn fsBiolum(in: BiolumVsOut) -> @location(0) vec4<f32> {",
      "  let t = u.camPosTime.w;",
      "  let intensity = max(0.1, u.biolumParams.x);",
      "  let pulseSpd = max(0.0, u.biolumParams.y);",
      "  let chroma = clamp(u.biolumParams.z, 0.0, 1.2);",
      "  let bloom = max(0.0, u.biolumParams.w);",
      "  let wp = in.worldPos;",
      "  let dx = dpdx(wp);",
      "  let dy = dpdy(wp);",
      "  let cr = cross(dx, dy);",
      "  let crLen = length(cr);",
      "  let N = select(vec3<f32>(0.0, 1.0, 0.0), cr / max(crLen, 1e-6), crLen > 1e-6);",
      "  let toCam = u.camPosTime.xyz - wp;",
      "  let V = toCam / max(length(toCam), 1e-5);",
      "  let ndv = clamp(abs(dot(N, V)), 0.0, 1.0);",
      "  let fresnel = pow(max(0.0001, 1.0 - ndv), 2.1);",
      "  let shimmer = 0.84 + 0.16 * sin(wp.x * 9.0 + wp.y * 11.0 + wp.z * 7.5 + t * pulseSpd * 2.2);",
      "  let veins = 0.5 + 0.5 * sin(wp.x * 18.0 + sin(wp.z * 14.0 + t * pulseSpd) * 2.2 + wp.y * 13.0);",
      "  let baseRgb = max(vec3<f32>(0.0), in.color.rgb);",
      "  let lum = dot(baseRgb, vec3<f32>(0.2126, 0.7152, 0.0722));",
      "  let emissiveMask = smoothstep(0.22, 0.95, lum);",
      "  let rimTint = hueShiftSoft(baseRgb + vec3<f32>(0.04, 0.14, 0.18), chroma * (0.75 + 0.5 * fresnel));",
      "  let sss = rimTint * (0.28 + 0.92 * fresnel) * (0.42 + 0.58 * veins) * (0.35 + 0.65 * emissiveMask) * intensity;",
      "  let hdr = baseRgb * (0.85 + 0.45 * shimmer * (0.4 + 0.6 * emissiveMask) * intensity) + sss * (0.55 + 0.45 * bloom);",
      "  let mapped = hdr / (vec3<f32>(1.0) + hdr * 0.42);",
      "  return vec4<f32>(clamp(mapped, vec3<f32>(0.0), vec3<f32>(1.0)), clamp(in.color.a, 0.0, 1.0));",
      "}",
      "",
      "@fragment",
      "fn fsBiolumAdd(in: BiolumVsOut) -> @location(0) vec4<f32> {",
      "  let t = u.camPosTime.w;",
      "  let intensity = max(0.1, u.biolumParams.x);",
      "  let pulseSpd = max(0.0, u.biolumParams.y);",
      "  let chroma = clamp(u.biolumParams.z, 0.0, 1.2);",
      "  let bloom = max(0.0, u.biolumParams.w);",
      "  let wp = in.worldPos;",
      "  let shimmer = 0.84 + 0.16 * sin(wp.x * 9.0 + wp.y * 11.0 + wp.z * 7.5 + t * pulseSpd * 2.2);",
      "  var glow = max(vec3<f32>(0.0), in.color.rgb) * shimmer * (0.65 + 0.55 * bloom) * intensity;",
      "  glow = hueShiftSoft(glow, chroma * 0.45 * sin(t * 1.1 + wp.y * 4.0));",
      "  return vec4<f32>(glow, clamp(in.color.a, 0.0, 1.0));",
      "}"
    ].join("\n");
    const biolumShaderModule = device.createShaderModule({ code: biolumWgslCode });

    const wallRippleWgslCode = [
      "struct WallRippleUniforms {",
      "  mvp: mat4x4<f32>,",
      "  alphaPacked: vec4<f32>,",
      "  skyCenter: vec4<f32>,",
      "  roomGeo1: vec4<f32>,",
      "  roomGeo2: vec4<f32>,",
      "  rippleCfg1: vec4<f32>,",
      "  rippleCfg2: vec4<f32>,",
      "  ripples: array<vec4<f32>, 6>,",
      "  wallRects: array<vec4<f32>, 7>,",
      "};",
      "@group(0) @binding(0) var<uniform> u: WallRippleUniforms;",
      "@group(0) @binding(1) var wallSampler: sampler;",
      "@group(0) @binding(2) var wallTex0: texture_2d<f32>;",
      "@group(0) @binding(3) var wallTex1: texture_2d<f32>;",
      "@group(0) @binding(4) var wallTex2: texture_2d<f32>;",
      "@group(0) @binding(5) var wallTex3: texture_2d<f32>;",
      "@group(0) @binding(6) var wallTex4: texture_2d<f32>;",
      "@group(0) @binding(7) var wallTex5: texture_2d<f32>;",
      "@group(0) @binding(8) var wallTex6: texture_2d<f32>;",
      "",
      "struct VsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) worldPos: vec3<f32>,",
      "};",
      "",
      "@vertex",
      "fn vsWallRipple(@location(0) position: vec3<f32>, @location(1) uv: vec2<f32>) -> VsOut {",
      "  var out: VsOut;",
      "  out.pos = u.mvp * vec4<f32>(position, 1.0);",
      "  out.worldPos = position;",
      "  return out;",
      "}",
      "",
      "fn sampleWall(idx: i32, rawUv: vec2<f32>) -> vec4<f32> {",
      "  let uv = clamp(rawUv, vec2<f32>(0.0), vec2<f32>(1.0));",
      "  if (u.alphaPacked.y > 0.5) {",
      "    var r = u.wallRects[0];",
      "    if (idx == 1) { r = u.wallRects[1]; }",
      "    else if (idx == 2) { r = u.wallRects[2]; }",
      "    else if (idx == 3) { r = u.wallRects[3]; }",
      "    else if (idx == 4) { r = u.wallRects[4]; }",
      "    else if (idx == 5) { r = u.wallRects[5]; }",
      "    else if (idx == 6) { r = u.wallRects[6]; }",
      "    return textureSampleLevel(wallTex0, wallSampler, r.xy + uv * r.zw, 0.0);",
      "  }",
      "  if (idx == 0) { return textureSampleLevel(wallTex0, wallSampler, uv, 0.0); }",
      "  if (idx == 1) { return textureSampleLevel(wallTex1, wallSampler, uv, 0.0); }",
      "  if (idx == 2) { return textureSampleLevel(wallTex2, wallSampler, uv, 0.0); }",
      "  if (idx == 3) { return textureSampleLevel(wallTex3, wallSampler, uv, 0.0); }",
      "  if (idx == 4) { return textureSampleLevel(wallTex4, wallSampler, uv, 0.0); }",
      "  if (idx == 5) { return textureSampleLevel(wallTex5, wallSampler, uv, 0.0); }",
      "  return textureSampleLevel(wallTex6, wallSampler, uv, 0.0);",
      "}",
      "",
      "@fragment",
      "fn fsWallRipple(in: VsOut) -> @location(0) vec4<f32> {",
      "  let center = u.skyCenter.xyz;",
      "  let d = normalize(in.worldPos - center);",
      "  let cy = u.alphaPacked.z;",
      "  let sy = u.alphaPacked.w;",
      "  let p = vec3<f32>(cy * d.x - sy * d.z, d.y, sy * d.x + cy * d.z);",
      "  var totalDisp = vec3<f32>(0.0);",
      "  var crestAdd: f32 = 0.0;",
      "  if (u.rippleCfg2.w > 0.5) {",
      "    let rSpeed = u.rippleCfg1.x;",
      "    let rFreq = u.rippleCfg1.y;",
      "    let rWidth = u.rippleCfg1.z;",
      "    let rStrength = u.rippleCfg1.w;",
      "    let rDecay = u.rippleCfg2.x;",
      "    let rCrest = u.rippleCfg2.y;",
      "    let rMaxLife = max(0.1, u.rippleCfg2.z);",
      "    for (var i: i32 = 0; i < 6; i = i + 1) {",
      "      let rp = u.ripples[i];",
      "      if (rp.w >= 0.0 && rp.w < rMaxLife) {",
      "        let centerDir = rp.xyz;",
      "        let angle = acos(clamp(dot(p, centerDir), -1.0, 1.0));",
      "        let t = rp.w / rMaxLife;",
      "        let easedT = 1.0 - (1.0 - t) * (1.0 - t);",
      "        let waveFront = easedT * min(3.14159265, rSpeed * 1.15);",
      "        let waveDist = angle - waveFront;",
      "        let envelope = exp(-waveDist * waveDist * rWidth * rWidth);",
      "        let fadeIn = min(1.0, rp.w * 4.0);",
      "        let damping = exp(-rp.w * rDecay) * (1.0 - t) * fadeIn;",
      "        let wave = sin(waveDist * rFreq) * envelope;",
      "        let tang = p - centerDir * dot(p, centerDir);",
      "        let tLen = length(tang);",
      "        if (tLen > 0.0005) {",
      "          totalDisp = totalDisp + (tang / tLen) * (wave * damping * rStrength * 0.14);",
      "        }",
      "        crestAdd = crestAdd + wave * damping * rStrength * rCrest * 0.85;",
      "      }",
      "    }",
      "  }",
      "  let pNew = normalize(p + totalDisp);",
      "  let dNew = vec3<f32>(cy * pNew.x + sy * pNew.z, pNew.y, -sy * pNew.x + cy * pNew.z);",
      "  let w2 = u.roomGeo1.x;",
      "  let d2 = u.roomGeo1.y;",
      "  let hFb = u.roomGeo1.z;",
      "  let hCour = u.roomGeo1.w;",
      "  let hJar = u.roomGeo2.x;",
      "  let solDepth = u.roomGeo2.y;",
      "  let pX = u.roomGeo2.z;",
      "  let pY = u.roomGeo2.w;",
      "  var bestT: f32 = 1e9;",
      "  var hitIdx: i32 = 0;",
      "  if (dNew.z < -0.00001) { let t = (-d2 - center.z) / dNew.z; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 0; } }",
      "  if (dNew.z >  0.00001) { let t = ( d2 - center.z) / dNew.z; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 1; } }",
      "  if (dNew.x >  0.00001) { let t = ( w2 - center.x) / dNew.x; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 2; } }",
      "  if (dNew.x < -0.00001) { let t = (-w2 - center.x) / dNew.x; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 3; } }",
      "  if (dNew.y < -0.00001) { let t = (0.0 - center.y) / dNew.y; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 4; } }",
      "  let nTc = vec3<f32>(pY - hCour, w2 - pX, 0.0);",
      "  let denTc = dot(nTc, dNew);",
      "  if (denTc > 0.00001) { let t = dot(nTc, vec3<f32>(pX, pY, 0.0) - center) / denTc; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 5; } }",
      "  let nTj = vec3<f32>(hJar - pY, pX + w2, 0.0);",
      "  let denTj = dot(nTj, dNew);",
      "  if (denTj > 0.00001) { let t = dot(nTj, vec3<f32>(pX, pY, 0.0) - center) / denTj; if (t > 0.0 && t < bestT) { bestT = t; hitIdx = 6; } }",
      "  let hitPos = center + dNew * bestT;",
      "  var hitUv = vec2<f32>(0.5, 0.5);",
      "  if (hitIdx == 0) { hitUv = vec2<f32>((hitPos.x + w2) / (2.0 * w2), (hFb - hitPos.y) / hFb); }",
      "  else if (hitIdx == 1) { hitUv = vec2<f32>((w2 - hitPos.x) / (2.0 * w2), (hFb - hitPos.y) / hFb); }",
      "  else if (hitIdx == 2) { hitUv = vec2<f32>((hitPos.z + d2) / (2.0 * d2), (hCour - hitPos.y) / hCour); }",
      "  else if (hitIdx == 3) { hitUv = vec2<f32>((d2 - hitPos.z) / (2.0 * d2), (hJar - hitPos.y) / hJar); }",
      "  else if (hitIdx == 4) { hitUv = vec2<f32>((hitPos.x + w2) / (2.0 * w2), (hitPos.z + d2) / solDepth); }",
      "  else if (hitIdx == 5) { hitUv = vec2<f32>((hitPos.z + d2) / (2.0 * d2), (hitPos.x - pX) / max(0.0001, w2 - pX)); }",
      "  else { hitUv = vec2<f32>((d2 - hitPos.z) / (2.0 * d2), (pX - hitPos.x) / max(0.0001, pX + w2)); }",
      "  let c = sampleWall(hitIdx, hitUv);",
      "  let col = clamp(c.rgb + vec3<f32>(crestAdd * 0.35), vec3<f32>(0.0), vec3<f32>(1.0));",
      "  return vec4<f32>(col, c.a * u.alphaPacked.x);",
      "}"
    ].join("\n");
    const wallRippleShaderModule = device.createShaderModule({ code: wallRippleWgslCode });

    function makePipeline(mod, vsEntry, fsEntry, depthWrite, depthCompare, cullMode, pipelineLayout) {
      return device.createRenderPipeline({
        layout: pipelineLayout || "auto",
        vertex: {
          module: mod,
          entryPoint: vsEntry,
          buffers: [
            {
              arrayStride: 12,
              attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }]
            },
            {
              arrayStride: 8,
              attributes: [{ shaderLocation: 1, offset: 0, format: "float32x2" }]
            }
          ]
        },
        fragment: {
          module: mod,
          entryPoint: fsEntry,
          targets: [
            {
              format,
              blend: {
                color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
                alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
              }
            }
          ]
        },
        primitive: {
          topology: "triangle-list",
          cullMode: cullMode || "none"
        },
        depthStencil: {
          depthWriteEnabled: depthWrite,
          depthCompare: depthCompare || "less",
          format: "depth24plus"
        }
      });
    }

    const solidMeshBindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } }
      ]
    });
    const solidMeshPipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [solidMeshBindGroupLayout]
    });

    const wallRippleBindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } },
        { binding: 1, visibility: GPUShaderStage.FRAGMENT, sampler: { type: "filtering" } },
        { binding: 2, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 3, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 4, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 5, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 6, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 7, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } },
        { binding: 8, visibility: GPUShaderStage.FRAGMENT, texture: { sampleType: "float" } }
      ]
    });
    const wallRipplePipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [wallRippleBindGroupLayout]
    });

    const skyPipeline = makePipeline(skyShaderModule, "vsSky", "fsSky", false, "less", "none");
    const wallPipeline = makePipeline(shaderModule, "vsMain", "fsMain", true, "less", "none", solidMeshPipelineLayout);
    const wallNoDepthWritePipeline = makePipeline(shaderModule, "vsMain", "fsMain", false, "less", "none", solidMeshPipelineLayout);
    const wallRipplePipeline = makePipeline(wallRippleShaderModule, "vsWallRipple", "fsWallRipple", true, "less", "none", wallRipplePipelineLayout);
    const wallRippleNoDepthWritePipeline = makePipeline(wallRippleShaderModule, "vsWallRipple", "fsWallRipple", false, "less", "none", wallRipplePipelineLayout);
    const solidMeshPipeline = makePipeline(shaderModule, "vsMain", "fsMain", true, "less-equal", "none", solidMeshPipelineLayout);
    const solidMeshFrontCullPipeline = makePipeline(shaderModule, "vsMain", "fsMain", true, "less-equal", "front", solidMeshPipelineLayout);
    const solidMeshBackCullPipeline = makePipeline(shaderModule, "vsMain", "fsMain", true, "less-equal", "back", solidMeshPipelineLayout);
    const overlayPipeline = makePipeline(shaderModule, "vsMain", "fsMain", false, "less-equal", "none");
    const dynBindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX, buffer: { type: "uniform" } }
      ]
    });
    const dynPipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [dynBindGroupLayout]
    });
    const dynPipeline = device.createRenderPipeline({
      layout: dynPipelineLayout,
      vertex: {
        module: dynShaderModule,
        entryPoint: "vsDyn",
        buffers: [
          {
            arrayStride: 12,
            attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }]
          },
          {
            arrayStride: 16,
            attributes: [{ shaderLocation: 1, offset: 0, format: "float32x4" }]
          }
        ]
      },
      fragment: {
        module: dynShaderModule,
        entryPoint: "fsDyn",
        targets: [
          {
            format,
            blend: {
              color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
              alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
            }
          }
        ]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      },
      depthStencil: {
        depthWriteEnabled: false,
        depthCompare: "less",
        format: "depth24plus"
      }
    });

    const dynOpaqueDepthPipeline = device.createRenderPipeline({
      layout: dynPipelineLayout,
      vertex: {
        module: dynShaderModule,
        entryPoint: "vsDyn",
        buffers: [
          {
            arrayStride: 12,
            attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }]
          },
          {
            arrayStride: 16,
            attributes: [{ shaderLocation: 1, offset: 0, format: "float32x4" }]
          }
        ]
      },
      fragment: {
        module: dynShaderModule,
        entryPoint: "fsDynOpaqueDepth",
        targets: [
          {
            format,
            writeMask: 0
          }
        ]
      },
      primitive: {
        topology: "triangle-list",
        cullMode: "none"
      },
      depthStencil: {
        depthWriteEnabled: true,
        depthCompare: "less",
        format: "depth24plus"
      }
    });

    const biolumBindGroupLayout = device.createBindGroupLayout({
      entries: [
        { binding: 0, visibility: GPUShaderStage.VERTEX | GPUShaderStage.FRAGMENT, buffer: { type: "uniform" } }
      ]
    });
    const biolumPipelineLayout = device.createPipelineLayout({
      bindGroupLayouts: [biolumBindGroupLayout]
    });

    function makeBiolumPipeline(fragEntry, isAdd) {
      return device.createRenderPipeline({
        layout: biolumPipelineLayout,
        vertex: {
          module: biolumShaderModule,
          entryPoint: "vsBiolum",
          buffers: [
            {
              arrayStride: 12,
              attributes: [{ shaderLocation: 0, offset: 0, format: "float32x3" }]
            },
            {
              arrayStride: 16,
              attributes: [{ shaderLocation: 1, offset: 0, format: "float32x4" }]
            }
          ]
        },
        fragment: {
          module: biolumShaderModule,
          entryPoint: fragEntry,
          targets: [
            {
              format,
              blend: isAdd
                ? {
                    color: { srcFactor: "src-alpha", dstFactor: "one", operation: "add" },
                    alpha: { srcFactor: "zero", dstFactor: "one", operation: "add" }
                  }
                : {
                    color: { srcFactor: "src-alpha", dstFactor: "one-minus-src-alpha", operation: "add" },
                    alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha", operation: "add" }
                  }
            }
          ]
        },
        primitive: {
          topology: "triangle-list",
          cullMode: "none"
        },
        depthStencil: {
          depthWriteEnabled: false,
          depthCompare: "less",
          format: "depth24plus"
        }
      });
    }
    const biolumPipeline = makeBiolumPipeline("fsBiolum", false);
    const biolumAddPipeline = makeBiolumPipeline("fsBiolumAdd", true);

    const context = canvas.getContext("webgpu");
    if (!context) {
      throw new Error("Contexte WebGPU impossible à initialiser.");
    }
    context.configure({
      device,
      format,
      alphaMode: "opaque"
    });

    const skyUniformData = new Float32Array(52);
    skyUniformData[20] = 1.4;
    skyUniformData[21] = 28.0;
    skyUniformData[22] = 7.0;
    skyUniformData[23] = 0.45;
    skyUniformData[24] = 0.85;
    skyUniformData[25] = 0.45;
    skyUniformData[26] = 4.0;
    skyUniformData[27] = 0.0;
    for (let i = 0; i < 6; i++) {
      skyUniformData[28 + i * 4 + 2] = -1.0;
      skyUniformData[28 + i * 4 + 3] = -1.0;
    }
    const skyUniformBuffer = device.createBuffer({
      size: 208,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const wallUniformData = new Float32Array(20);
    const wallUniformBuffer = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const overlayUniformData = new Float32Array(20);
    const overlayUniformBuffer = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const passUniformData = new Float32Array(20);
    const passUniformBuffer = device.createBuffer({
      size: 80,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });

    const dynSceneUniformBuffer = device.createBuffer({
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    const dynSkyUniformBuffer = device.createBuffer({
      size: 64,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    const dynSceneBindGroup = device.createBindGroup({
      layout: dynBindGroupLayout,
      entries: [{ binding: 0, resource: { buffer: dynSceneUniformBuffer } }]
    });
    const dynSkyBindGroup = device.createBindGroup({
      layout: dynBindGroupLayout,
      entries: [{ binding: 0, resource: { buffer: dynSkyUniformBuffer } }]
    });

    const sampler = device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    });

    const skySampler = device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "repeat",
      addressModeV: "clamp-to-edge"
    });

    const fluidSampler = device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "repeat",
      addressModeV: "clamp-to-edge"
    });

    const solidSampler = device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "repeat",
      addressModeV: "repeat"
    });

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
      if (entry.colorTex) entry.colorTex.destroy();
      if (entry.depthTex) entry.depthTex.destroy();
      if (entry.posBuf) entry.posBuf.destroy();
      if (entry.uvBuf) entry.uvBuf.destroy();
      if (entry.uniformBuf) entry.uniformBuf.destroy();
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
      const maxTex = (device.limits && device.limits.maxTextureDimension2D) || 4096;
      const texW = Math.min(maxTex, Math.max(64, Math.min(2048, Math.round(Number(desc.resolution) || 512))));
      const texH = Math.min(maxTex, Math.max(64, Math.min(2048, Math.round(texW / aspect))));
      const alpha = typeof desc.alpha === "number" ? Math.max(0, Math.min(1, desc.alpha)) : 1.0;
      const count = 6;
      const needPosBytes = count * 12;
      const needUvBytes = count * 8;

      if (!entry) {
        const uniformBuf = device.createBuffer({
          size: 80,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });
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
          colorTex: null,
          colorView: null,
          depthTex: null,
          depthView: null,
          posBuf: null,
          uvBuf: null,
          uniformBuf,
          uniformData: new Float32Array(20),
          opaqueBindGroup: null,
          alphaBindGroup: null,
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

      if (!entry.posBuf) {
        entry.posBuf = device.createBuffer({
          size: needPosBytes,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
      }
      if (!entry.uvBuf) {
        entry.uvBuf = device.createBuffer({
          size: needUvBytes,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
      }
      device.queue.writeBuffer(entry.posBuf, 0, desc.positions.subarray(0, count * 3));
      device.queue.writeBuffer(entry.uvBuf, 0, desc.uvs.subarray(0, count * 2));

      if (!entry.colorTex || entry.texW !== texW || entry.texH !== texH) {
        if (entry.colorTex) entry.colorTex.destroy();
        if (entry.depthTex) entry.depthTex.destroy();
        entry.texW = texW;
        entry.texH = texH;
        entry.colorTex = device.createTexture({
          size: [texW, texH, 1],
          format,
          usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
        });
        entry.colorView = entry.colorTex.createView();
        entry.depthTex = device.createTexture({
          size: [texW, texH, 1],
          format: "depth24plus",
          usage: GPUTextureUsage.RENDER_ATTACHMENT
        });
        entry.depthView = entry.depthTex.createView();
        entry.opaqueBindGroup = device.createBindGroup({
          layout: solidMeshPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: entry.uniformBuf } },
            { binding: 1, resource: sampler },
            { binding: 2, resource: entry.colorView }
          ]
        });
        entry.alphaBindGroup = device.createBindGroup({
          layout: overlayPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: entry.uniformBuf } },
            { binding: 1, resource: sampler },
            { binding: 2, resource: entry.colorView }
          ]
        });
      }
    }

    function encodeCameraPlanes(pass, opaquePass, excludeCtx) {
      let bound = false;
      const targetPipeline = opaquePass ? solidMeshPipeline : overlayPipeline;
      for (const [slotId, entry] of cameraPlanes.entries()) {
        if (!entry.enabled || entry.alpha <= 0.001) continue;
        const isOpaque = entry.alpha >= 0.99;
        if (isOpaque !== opaquePass) continue;
        if (excludeCtx && (excludeCtx.ignoreAllCameraPlanes || excludeCtx.cameraPlaneId === slotId)) continue;
        const bg = opaquePass ? entry.opaqueBindGroup : entry.alphaBindGroup;
        if (!bg || !entry.posBuf || !entry.uvBuf) continue;
        if (!bound) {
          pass.setPipeline(targetPipeline);
          bound = true;
        }
        pass.setBindGroup(0, bg);
        pass.setVertexBuffer(0, entry.posBuf);
        pass.setVertexBuffer(1, entry.uvBuf);
        pass.draw(6);
      }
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
      const w = Math.max(1, sourceCanvas.width || 1);
      const h = Math.max(1, sourceCanvas.height || 1);
      const needPosBytes = count * 12;
      const needUvBytes = count * 8;
      if (!entry) {
        const uniformBuf = device.createBuffer({
          size: 80,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });
        entry = {
          vertexCount: 0,
          alpha: a,
          cullFace: cullFace,
          capPosBytes: 0,
          capUvBytes: 0,
          posBuf: null,
          uvBuf: null,
          texW: 0,
          texH: 0,
          texture: null,
          uniformBuf,
          uniformData: new Float32Array(20),
          bindGroup: null,
          sourceRef: null,
          texVersion: -1,
          posRef: null,
          posVersion: -1,
          uvRef: null,
          uvVersion: -1,
          modelMatrix: null
        };
        solidMeshes.set(slotId, entry);
      }
      entry.alpha = a;
      entry.cullFace = cullFace;
      entry.modelMatrix = modelMatrix || null;
      const pVer = typeof positions._h2Version === "number" ? positions._h2Version : null;
      const uVer = typeof uvs._h2Version === "number" ? uvs._h2Version : null;
      const needPosWrite = !entry.posBuf || entry.capPosBytes < needPosBytes || entry.posRef !== positions || pVer === null || entry.posVersion !== pVer;
      const needUvWrite = !entry.uvBuf || entry.capUvBytes < needUvBytes || entry.uvRef !== uvs || uVer === null || entry.uvVersion !== uVer;

      if (!entry.posBuf || entry.capPosBytes < needPosBytes) {
        if (entry.posBuf) entry.posBuf.destroy();
        entry.posBuf = device.createBuffer({
          size: Math.max(96, needPosBytes),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capPosBytes = Math.max(96, needPosBytes);
      }
      if (!entry.uvBuf || entry.capUvBytes < needUvBytes) {
        if (entry.uvBuf) entry.uvBuf.destroy();
        entry.uvBuf = device.createBuffer({
          size: Math.max(64, needUvBytes),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capUvBytes = Math.max(64, needUvBytes);
      }
      if (needPosWrite) {
        device.queue.writeBuffer(entry.posBuf, 0, positions.subarray(0, count * 3));
        entry.posRef = positions;
        entry.posVersion = pVer === null ? -1 : pVer;
      }
      if (needUvWrite) {
        device.queue.writeBuffer(entry.uvBuf, 0, uvs.subarray(0, count * 2));
        entry.uvRef = uvs;
        entry.uvVersion = uVer === null ? -1 : uVer;
      }
      const srcVer = typeof sourceCanvas._h2Version === "number" ? sourceCanvas._h2Version : null;
      const needTexUpload = !entry.texture || entry.texW !== w || entry.texH !== h || entry.sourceRef !== sourceCanvas || srcVer === null || entry.texVersion !== srcVer;
      if (!entry.texture || entry.texW !== w || entry.texH !== h) {
        if (entry.texture) entry.texture.destroy();
        entry.texture = createTextureFromCanvasOrBitmap(sourceCanvas, w, h);
        entry.texW = w;
        entry.texH = h;
        entry.bindGroup = device.createBindGroup({
          layout: solidMeshBindGroupLayout,
          entries: [
            { binding: 0, resource: { buffer: entry.uniformBuf } },
            { binding: 1, resource: solidSampler },
            { binding: 2, resource: entry.texture.createView() }
          ]
        });
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      } else if (needTexUpload) {
        device.queue.copyExternalImageToTexture(
          { source: sourceCanvas },
          { texture: entry.texture },
          [w, h]
        );
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      }
      entry.vertexCount = count;
    }

    function encodeSolidMeshes(pass) {
      let activePipeline = null;
      for (const entry of solidMeshes.values()) {
        if (entry.vertexCount <= 0 || entry.alpha <= 0.001 || !entry.bindGroup) continue;
        const targetPipeline = entry.cullFace === "front"
          ? solidMeshFrontCullPipeline
          : entry.cullFace === "back"
            ? solidMeshBackCullPipeline
            : solidMeshPipeline;
        if (activePipeline !== targetPipeline) {
          pass.setPipeline(targetPipeline);
          activePipeline = targetPipeline;
        }
        pass.setBindGroup(0, entry.bindGroup);
        pass.setVertexBuffer(0, entry.posBuf);
        pass.setVertexBuffer(1, entry.uvBuf);
        pass.draw(entry.vertexCount);
      }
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
      const w = Math.max(1, sourceCanvas.width || 1);
      const h = Math.max(1, sourceCanvas.height || 1);
      const needPosBytes = count * 12;
      const needUvBytes = count * 8;
      if (!entry) {
        const uniformBuf = device.createBuffer({
          size: 80,
          usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
        });
        entry = {
          layer: targetLayer,
          vertexCount: 0,
          alpha: a,
          capPosBytes: 0,
          capUvBytes: 0,
          posBuf: null,
          uvBuf: null,
          texW: 0,
          texH: 0,
          texture: null,
          sourceRef: null,
          texVersion: -1,
          uvRef: null,
          uvVersion: -1,
          uvCount: 0,
          center: [0, 0, 0],
          uniformBuf,
          uniformData: new Float32Array(20),
          bindGroup: null
        };
        dynamicQuads.set(slotId, entry);
      }
      entry.layer = targetLayer;
      entry.alpha = a;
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
      if (!entry.posBuf || entry.capPosBytes < needPosBytes) {
        if (entry.posBuf) entry.posBuf.destroy();
        entry.posBuf = device.createBuffer({
          size: Math.max(96, needPosBytes),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capPosBytes = Math.max(96, needPosBytes);
      }
      let needUvWrite = false;
      if (!entry.uvBuf || entry.capUvBytes < needUvBytes) {
        if (entry.uvBuf) entry.uvBuf.destroy();
        entry.uvBuf = device.createBuffer({
          size: Math.max(64, needUvBytes),
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capUvBytes = Math.max(64, needUvBytes);
        needUvWrite = true;
      }
      device.queue.writeBuffer(entry.posBuf, 0, positions.subarray(0, count * 3));
      const uVer = typeof uvs._h2Version === "number" ? uvs._h2Version : null;
      if (needUvWrite || entry.uvRef !== uvs || uVer === null || entry.uvVersion !== uVer || entry.uvCount !== count) {
        device.queue.writeBuffer(entry.uvBuf, 0, uvs.subarray(0, count * 2));
        entry.uvRef = uvs;
        entry.uvVersion = uVer === null ? -1 : uVer;
        entry.uvCount = count;
      }
      const srcVer = typeof sourceCanvas._h2Version === "number" ? sourceCanvas._h2Version : null;
      const needTexUpload = !entry.sourceRef || entry.sourceRef !== sourceCanvas || srcVer === null || entry.texVersion !== srcVer;
      if (!entry.texture || entry.texW !== w || entry.texH !== h) {
        if (entry.texture) entry.texture.destroy();
        entry.texture = createTextureFromCanvasOrBitmap(sourceCanvas, w, h);
        entry.texW = w;
        entry.texH = h;
        entry.bindGroup = device.createBindGroup({
          layout: overlayPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: entry.uniformBuf } },
            { binding: 1, resource: sampler },
            { binding: 2, resource: entry.texture.createView() }
          ]
        });
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      } else if (needTexUpload) {
        device.queue.copyExternalImageToTexture(
          { source: sourceCanvas },
          { texture: entry.texture },
          [w, h]
        );
        entry.sourceRef = sourceCanvas;
        entry.texVersion = srcVer === null ? -1 : srcVer;
      }
      entry.vertexCount = count;
    }

    function removeSlot(slotId) {
      if (!slotId) return;
      const dm = dynamicMeshes.get(slotId);
      if (dm) {
        if (dm.posBuf) dm.posBuf.destroy();
        if (dm.colBuf) dm.colBuf.destroy();
        if (dm.biolumUniformBuf) dm.biolumUniformBuf.destroy();
        dynamicMeshes.delete(slotId);
      }
      const dq = dynamicQuads.get(slotId);
      if (dq) {
        if (dq.posBuf) dq.posBuf.destroy();
        if (dq.uvBuf) dq.uvBuf.destroy();
        if (dq.texture) dq.texture.destroy();
        if (dq.uniformBuf) dq.uniformBuf.destroy();
        dynamicQuads.delete(slotId);
      }
      const sm = solidMeshes.get(slotId);
      if (sm) {
        if (sm.posBuf) sm.posBuf.destroy();
        if (sm.uvBuf) sm.uvBuf.destroy();
        if (sm.texture) sm.texture.destroy();
        if (sm.uniformBuf) sm.uniformBuf.destroy();
        solidMeshes.delete(slotId);
      }
    }

    const quadDrawList = [];
    function encodeDynamicQuads(pass, layer, excludeQuadSlots) {
      quadDrawList.length = 0;
      for (const [slotId, entry] of dynamicQuads.entries()) {
        if (entry.layer !== layer || entry.vertexCount <= 0 || entry.alpha <= 0.001 || !entry.bindGroup) continue;
        if (excludeQuadSlots && excludeQuadSlots.has(slotId)) continue;
        quadDrawList.push(entry);
      }
      if (quadDrawList.length === 0) return;
      if (layer === "scene" && lastSceneMvp && quadDrawList.length > 1) {
        const m = lastSceneMvp;
        quadDrawList.sort((a, b) => {
          const ac = a.center;
          const bc = b.center;
          const da = ac ? (m[3] * ac[0] + m[7] * ac[1] + m[11] * ac[2] + m[15]) : 0.0;
          const db = bc ? (m[3] * bc[0] + m[7] * bc[1] + m[11] * bc[2] + m[15]) : 0.0;
          return db - da;
        });
      }
      pass.setPipeline(overlayPipeline);
      for (let i = 0; i < quadDrawList.length; i++) {
        const entry = quadDrawList[i];
        pass.setBindGroup(0, entry.bindGroup);
        pass.setVertexBuffer(0, entry.posBuf);
        pass.setVertexBuffer(1, entry.uvBuf);
        pass.draw(entry.vertexCount);
      }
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
      const needPosBytes = count * 12;
      const needColBytes = count * 16;
      if (!entry) {
        entry = {
          layer: targetLayer,
          vertexCount: 0,
          capPosBytes: 0,
          capColBytes: 0,
          posBuf: null,
          colBuf: null,
          priority: 0,
          shader: "default",
          biolumTime: 0.0,
          biolumParams: new Float32Array([1.25, 1.4, 0.38, 1.0]),
          biolumUniformData: null,
          biolumUniformBuf: null,
          biolumBindGroup: null
        };
        dynamicMeshes.set(slotId, entry);
      }
      entry.layer = targetLayer;
      const opts = meshOpts && typeof meshOpts === "object" ? meshOpts : null;
      entry.priority = opts && Number.isFinite(Number(opts.priority)) ? Number(opts.priority) : 0;
      const reqShader = opts && (opts.shader === "biolum" || opts.shader === "biolum_add") ? opts.shader : "default";
      entry.shader = reqShader;
      if (reqShader !== "default") {
        if (opts) {
          entry.biolumTime = Number(opts.time) || 0.0;
          entry.biolumParams[0] = Number.isFinite(Number(opts.intensity)) ? Number(opts.intensity) : 1.25;
          entry.biolumParams[1] = Number.isFinite(Number(opts.pulseSpeed)) ? Number(opts.pulseSpeed) : 1.4;
          entry.biolumParams[2] = Number.isFinite(Number(opts.chromaShift)) ? Number(opts.chromaShift) : 0.38;
          entry.biolumParams[3] = Number.isFinite(Number(opts.bloom)) ? Number(opts.bloom) : 1.0;
        }
        if (!entry.biolumUniformBuf) {
          entry.biolumUniformData = new Float32Array(24);
          entry.biolumUniformBuf = device.createBuffer({
            size: 96,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
          });
          entry.biolumBindGroup = device.createBindGroup({
            layout: biolumBindGroupLayout,
            entries: [{ binding: 0, resource: { buffer: entry.biolumUniformBuf } }]
          });
        }
      }

      if (!entry.posBuf || entry.capPosBytes < needPosBytes) {
        if (entry.posBuf) entry.posBuf.destroy();
        const allocPos = Math.max(96, Math.ceil((needPosBytes * 1.5) / 12) * 12);
        entry.posBuf = device.createBuffer({
          size: allocPos,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capPosBytes = allocPos;
      }
      if (!entry.colBuf || entry.capColBytes < needColBytes) {
        if (entry.colBuf) entry.colBuf.destroy();
        const allocCol = Math.max(128, Math.ceil((needColBytes * 1.5) / 16) * 16);
        entry.colBuf = device.createBuffer({
          size: allocCol,
          usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
        });
        entry.capColBytes = allocCol;
      }

      device.queue.writeBuffer(entry.posBuf, 0, positions.subarray(0, count * 3));
      device.queue.writeBuffer(entry.colBuf, 0, colors.subarray(0, count * 4));
      entry.vertexCount = count;
    }

    function makeVertexBuffer(typedArr) {
      const buf = device.createBuffer({
        size: typedArr.byteLength,
        usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST
      });
      device.queue.writeBuffer(buf, 0, typedArr);
      return buf;
    }

    function createTextureFromCanvasOrBitmap(source, w, h) {
      const tex = device.createTexture({
        size: [w, h, 1],
        format: "rgba8unorm",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
      });
      device.queue.copyExternalImageToTexture(
        { source, flipY: false },
        { texture: tex },
        [w, h]
      );
      return tex;
    }

    function createGpuMesh(positions, uvs, vertexCount, fallback, targetPipeline, uBuffer, meta) {
      const posBuf = makeVertexBuffer(positions);
      const uvBuf = makeVertexBuffer(uvs);
      const tex = createTextureFromCanvasOrBitmap(fallback, fallback.width, fallback.height);
      const bindGroup = device.createBindGroup({
        layout: targetPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uBuffer } },
          { binding: 1, resource: sampler },
          { binding: 2, resource: tex.createView() }
        ]
      });
      return Object.assign({
        vertexCount,
        posBuf,
        uvBuf,
        texture: tex,
        bindGroup
      }, meta || {});
    }

    function createFluidTexture(w, h) {
      return device.createTexture({
        size: [w, h, 1],
        format: "rgba8unorm",
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
      });
    }

    let fluidW = 64;
    let fluidH = 32;
    let skyFluidTex = createFluidTexture(fluidW, fluidH);
    (function initNeutralFluid() {
      const neutral = new Uint8Array(fluidW * fluidH * 4);
      for (let i = 0; i < fluidW * fluidH; i++) {
        const b = i * 4;
        neutral[b] = 128;
        neutral[b + 1] = 128;
        neutral[b + 2] = 128;
        neutral[b + 3] = 0;
      }
      device.queue.writeTexture(
        { texture: skyFluidTex },
        neutral,
        { bytesPerRow: fluidW * 4, rowsPerImage: fluidH },
        [fluidW, fluidH, 1]
      );
    })();

    const skyGeom = window.H2Room.buildSkySphere(typeof sky.radius === "number" ? sky.radius : 7.0);
    const skyFallback = window.H2Room.createFallbackSkyCanvas();
    const skyEntry = {
      vertexCount: skyGeom.vertexCount,
      posBuf: makeVertexBuffer(skyGeom.positions),
      uvBuf: makeVertexBuffer(skyGeom.uvs),
      texture: createTextureFromCanvasOrBitmap(skyFallback, skyFallback.width, skyFallback.height),
      bindGroup: null
    };

    function rebuildSkyBindGroup() {
      skyEntry.bindGroup = device.createBindGroup({
        layout: skyPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: skyUniformBuffer } },
          { binding: 1, resource: skySampler },
          { binding: 2, resource: skyEntry.texture.createView() },
          { binding: 3, resource: fluidSampler },
          { binding: 4, resource: skyFluidTex.createView() }
        ]
      });
    }
    rebuildSkyBindGroup();

    const gpuWalls = walls.map((wall) =>
      createGpuMesh(
        wall.positions,
        wall.uvs,
        wall.vertexCount,
        window.H2Room.createFallbackCanvas(wall.index),
        wallPipeline,
        wallUniformBuffer,
        { index: wall.index, name: wall.name, isRoof: wall.isRoof }
      )
    );

    const transparentOverlayCanvas = document.createElement("canvas");
    transparentOverlayCanvas.width = 2;
    transparentOverlayCanvas.height = 2;
    const transparentOverlayCtx = transparentOverlayCanvas.getContext("2d");
    if (transparentOverlayCtx) {
      transparentOverlayCtx.clearRect(0, 0, 2, 2);
    }

    const gpuOverlayWalls = gpuWalls.map((wallEntry) => {
      const tex = createTextureFromCanvasOrBitmap(transparentOverlayCanvas, 2, 2);
      const bindGroup = device.createBindGroup({
        layout: overlayPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: overlayUniformBuffer } },
          { binding: 1, resource: sampler },
          { binding: 2, resource: tex.createView() }
        ]
      });
      return {
        index: wallEntry.index,
        name: wallEntry.name,
        isRoof: wallEntry.isRoof,
        vertexCount: wallEntry.vertexCount,
        posBuf: wallEntry.posBuf,
        uvBuf: wallEntry.uvBuf,
        texture: tex,
        bindGroup
      };
    });

    const gpuPassWalls = gpuWalls.map((wallEntry) => {
      const tex = createTextureFromCanvasOrBitmap(transparentOverlayCanvas, 2, 2);
      const bindGroup = device.createBindGroup({
        layout: overlayPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: passUniformBuffer } },
          { binding: 1, resource: sampler },
          { binding: 2, resource: tex.createView() }
        ]
      });
      return {
        index: wallEntry.index,
        name: wallEntry.name,
        isRoof: wallEntry.isRoof,
        vertexCount: wallEntry.vertexCount,
        posBuf: wallEntry.posBuf,
        uvBuf: wallEntry.uvBuf,
        texture: tex,
        bindGroup
      };
    });

    function isDirectGpuCopySource(src) {
      return (
        src instanceof HTMLCanvasElement ||
        (typeof OffscreenCanvas !== "undefined" && src instanceof OffscreenCanvas) ||
        (typeof HTMLVideoElement !== "undefined" && src instanceof HTMLVideoElement)
      );
    }

    async function updateTargetTexture(target, targetPipeline, uBuffer, imgOrCanvas) {
      if (!target || !imgOrCanvas) return;
      const tok = (target._texToken = (target._texToken || 0) + 1);
      try {
        if (isDirectGpuCopySource(imgOrCanvas)) {
          const w = imgOrCanvas.videoWidth || imgOrCanvas.width || 0;
          const h = imgOrCanvas.videoHeight || imgOrCanvas.height || 0;
          if (!w || !h) return;
          if (target.texture && target.texture.width === w && target.texture.height === h) {
            device.queue.copyExternalImageToTexture(
              { source: imgOrCanvas, flipY: false },
              { texture: target.texture },
              [w, h]
            );
            return;
          }
          const nextTex = createTextureFromCanvasOrBitmap(imgOrCanvas, w, h);
          const prevTex = target.texture;
          target.texture = nextTex;
          target.bindGroup = device.createBindGroup({
            layout: targetPipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: uBuffer } },
              { binding: 1, resource: sampler },
              { binding: 2, resource: nextTex.createView() }
            ]
          });
          if (prevTex && typeof prevTex.destroy === "function") {
            prevTex.destroy();
          }
          if (targetPipeline === wallPipeline) wallRippleBindGroupDirty = true;
          return;
        }
        const bitmap = typeof createImageBitmap === "function"
          ? await createImageBitmap(imgOrCanvas)
          : imgOrCanvas;
        if (tok !== target._texToken) {
          if (bitmap && typeof bitmap.close === "function" && bitmap !== imgOrCanvas) {
            bitmap.close();
          }
          return;
        }
        const w = bitmap.width || imgOrCanvas.naturalWidth || imgOrCanvas.width;
        const h = bitmap.height || imgOrCanvas.naturalHeight || imgOrCanvas.height;
        if (!w || !h) return;
        const nextTex = createTextureFromCanvasOrBitmap(bitmap, w, h);
        if (bitmap && typeof bitmap.close === "function" && bitmap !== imgOrCanvas) {
          bitmap.close();
        }
        const prevTex = target.texture;
        target.texture = nextTex;
        target.bindGroup = device.createBindGroup({
          layout: targetPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: uBuffer } },
            { binding: 1, resource: sampler },
            { binding: 2, resource: nextTex.createView() }
          ]
        });
        if (prevTex && typeof prevTex.destroy === "function") {
          prevTex.destroy();
        }
        if (targetPipeline === wallPipeline) wallRippleBindGroupDirty = true;
      } catch (_) {}
    }

    const wallRippleUniformData = new Float32Array(92);
    const roomGeoBounds = window.H2Room && typeof window.H2Room.getRoomShaderBounds === "function"
      ? window.H2Room.getRoomShaderBounds(walls)
      : new Float32Array([1.2, 1.312, 1.472, 1.072, 0.784, 2.368, 0.252, 1.452]);
    wallRippleUniformData.set(roomGeoBounds.subarray(0, 4), 24);
    wallRippleUniformData.set(roomGeoBounds.subarray(4, 8), 28);
    wallRippleUniformData.set([1.4, 28.0, 7.0, 0.45], 32);
    wallRippleUniformData.set([0.85, 0.45, 4.0, 0.0], 36);
    for (let i = 0; i < 6; i++) {
      wallRippleUniformData[40 + i * 4 + 2] = -1.0;
      wallRippleUniformData[40 + i * 4 + 3] = -1.0;
    }
    for (let i = 0; i < 7; i++) {
      wallRippleUniformData[64 + i * 4 + 2] = 1.0;
      wallRippleUniformData[64 + i * 4 + 3] = 1.0;
    }
    const wallRippleUniformBuffer = device.createBuffer({
      size: wallRippleUniformData.byteLength,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    let wallRippleBindGroup = null;
    let wallRippleBindGroupDirty = true;

    function rebuildWallRippleBindGroup() {
      const usePacked = packedVideoActive && packedVideoTex;
      const entries = [
        { binding: 0, resource: { buffer: wallRippleUniformBuffer } },
        { binding: 1, resource: sampler }
      ];
      for (let i = 0; i < 7; i++) {
        const tex = usePacked ? packedVideoTex : gpuWalls[i].texture;
        entries.push({ binding: 2 + i, resource: tex.createView() });
      }
      wallRippleBindGroup = device.createBindGroup({
        layout: wallRipplePipeline.getBindGroupLayout(0),
        entries
      });
      wallRippleBindGroupDirty = false;
    }

    let packedVideoTex = null;
    let packedVideoBindGroup = null;
    let packedVideoActive = false;
    let packedVideoW = 0;
    let packedVideoH = 0;
    let packedWallUvBufs = [];
    let lastPackedRects = null;
    let lastPackedMasterW = 5024;
    let lastPackedMasterH = 5312;

    function rebuildPackedWallUvBuffers(rects, mw, mh, vw, vh) {
      lastPackedRects = rects;
      lastPackedMasterW = mw;
      lastPackedMasterH = mh;
      for (let i = 0; i < packedWallUvBufs.length; i++) {
        if (packedWallUvBufs[i] && typeof packedWallUvBufs[i].destroy === "function") {
          packedWallUvBufs[i].destroy();
        }
      }
      const hx = 0.5 / vw;
      const hy = 0.5 / vh;
      packedWallUvBufs = walls.map((wall, idx) => {
        const r = rects[idx];
        const u0 = r.x / mw;
        const v0 = r.y / mh;
        const du = r.w / mw;
        const dv = r.h / mh;
        const iu0 = Math.min(1, u0 + hx);
        const iv0 = Math.min(1, v0 + hy);
        const idu = Math.max(0.0001, du - 2 * hx);
        const idv = Math.max(0.0001, dv - 2 * hy);
        wallRippleUniformData[64 + idx * 4] = iu0;
        wallRippleUniformData[64 + idx * 4 + 1] = iv0;
        wallRippleUniformData[64 + idx * 4 + 2] = idu;
        wallRippleUniformData[64 + idx * 4 + 3] = idv;
        const srcUvs = wall.uvs;
        const mapped = new Float32Array(srcUvs.length);
        for (let k = 0; k < srcUvs.length; k += 2) {
          mapped[k] = iu0 + srcUvs[k] * idu;
          mapped[k + 1] = iv0 + srcUvs[k + 1] * idv;
        }
        return makeVertexBuffer(mapped);
      });
    }

    function setPackedVideoSource(videoEl, wallRects, masterW, masterH) {
      if (!videoEl) {
        if (packedVideoActive) wallRippleBindGroupDirty = true;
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

      try {
        if (packedVideoTex && packedVideoW === vw && packedVideoH === vh) {
          device.queue.copyExternalImageToTexture(
            { source: videoEl, flipY: false },
            { texture: packedVideoTex },
            [vw, vh]
          );
        } else {
          const nextTex = createTextureFromCanvasOrBitmap(videoEl, vw, vh);
          const prevTex = packedVideoTex;
          packedVideoTex = nextTex;
          packedVideoW = vw;
          packedVideoH = vh;
          packedVideoBindGroup = device.createBindGroup({
            layout: wallPipeline.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: wallUniformBuffer } },
              { binding: 1, resource: sampler },
              { binding: 2, resource: nextTex.createView() }
            ]
          });
          rebuildPackedWallUvBuffers(rects, mw, mh, vw, vh);
          if (prevTex && typeof prevTex.destroy === "function") {
            prevTex.destroy();
          }
          wallRippleBindGroupDirty = true;
        }
        if (!packedVideoActive) wallRippleBindGroupDirty = true;
        packedVideoActive = true;
      } catch (_) {}
    }

    function setWallTextureSource(wallIdx, imgOrCanvas) {
      if (packedVideoActive) wallRippleBindGroupDirty = true;
      packedVideoActive = false;
      return updateTargetTexture(gpuWalls[wallIdx], wallPipeline, wallUniformBuffer, imgOrCanvas);
    }

    function setOverlayWallTextureSource(wallIdx, imgOrCanvas) {
      return updateTargetTexture(gpuOverlayWalls[wallIdx], overlayPipeline, overlayUniformBuffer, imgOrCanvas);
    }

    function setPassWallTextureSource(wallIdx, imgOrCanvas) {
      return updateTargetTexture(gpuPassWalls[wallIdx], overlayPipeline, passUniformBuffer, imgOrCanvas);
    }

    let skyBytesW = 0;
    let skyBytesH = 0;
    let skyTexToken = 0;

    async function setSkyTextureSource(imgOrCanvas) {
      if (!imgOrCanvas) return;
      const tok = ++skyTexToken;
      skyBytesW = 0;
      skyBytesH = 0;
      try {
        if (isDirectGpuCopySource(imgOrCanvas)) {
          const w = imgOrCanvas.videoWidth || imgOrCanvas.width || 0;
          const h = imgOrCanvas.videoHeight || imgOrCanvas.height || 0;
          if (!w || !h) return;
          if (skyEntry.texture && skyEntry.texture.width === w && skyEntry.texture.height === h) {
            device.queue.copyExternalImageToTexture(
              { source: imgOrCanvas, flipY: false },
              { texture: skyEntry.texture },
              [w, h]
            );
            return;
          }
          const nextTex = createTextureFromCanvasOrBitmap(imgOrCanvas, w, h);
          const prevTex = skyEntry.texture;
          skyEntry.texture = nextTex;
          rebuildSkyBindGroup();
          if (prevTex && typeof prevTex.destroy === "function") {
            prevTex.destroy();
          }
          return;
        }
        const maxDim = Math.min((device.limits && device.limits.maxTextureDimension2D) || 4096, lowPowerDpr ? 2048 : 4096);
        const rawW = imgOrCanvas.naturalWidth || imgOrCanvas.videoWidth || imgOrCanvas.width || 0;
        const rawH = imgOrCanvas.naturalHeight || imgOrCanvas.videoHeight || imgOrCanvas.height || 0;
        let uploadSource = imgOrCanvas;
        let w = rawW;
        let h = rawH;

        if ((rawW > maxDim || rawH > maxDim) && typeof document !== "undefined" && typeof document.createElement === "function") {
          const ratio = Math.min(maxDim / Math.max(1, rawW), maxDim / Math.max(1, rawH));
          const tw = Math.max(1, Math.round(rawW * ratio));
          const th = Math.max(1, Math.round(rawH * ratio));
          const cvs = document.createElement("canvas");
          cvs.width = tw;
          cvs.height = th;
          const ctx2d = cvs.getContext("2d");
          if (ctx2d) {
            ctx2d.drawImage(imgOrCanvas, 0, 0, tw, th);
            uploadSource = cvs;
            w = tw;
            h = th;
          }
        }

        let bitmap = null;
        if (uploadSource === imgOrCanvas && typeof createImageBitmap === "function") {
          try {
            bitmap = await createImageBitmap(imgOrCanvas);
          } catch (_) {
            bitmap = null;
          }
        }
        if (tok !== skyTexToken) {
          if (bitmap && typeof bitmap.close === "function") {
            bitmap.close();
          }
          return;
        }
        if (bitmap) {
          uploadSource = bitmap;
          w = bitmap.width || w;
          h = bitmap.height || h;
        } else if (uploadSource === imgOrCanvas && rawW > 0 && rawH > 0 && typeof document !== "undefined" && typeof document.createElement === "function") {
          const cvs = document.createElement("canvas");
          cvs.width = rawW;
          cvs.height = rawH;
          const ctx2d = cvs.getContext("2d");
          if (ctx2d) {
            ctx2d.drawImage(imgOrCanvas, 0, 0, rawW, rawH);
            uploadSource = cvs;
          }
        }
        if (!w || !h) return;
        const nextTex = createTextureFromCanvasOrBitmap(uploadSource, w, h);
        if (bitmap && typeof bitmap.close === "function") {
          bitmap.close();
        }
        const prevTex = skyEntry.texture;
        skyEntry.texture = nextTex;
        rebuildSkyBindGroup();
        if (prevTex && typeof prevTex.destroy === "function") {
          prevTex.destroy();
        }
      } catch (_) {}
    }

    function setSkyTextureBytes(w, h, rgbaData) {
      if (!rgbaData || !w || !h) return;
      if (!skyEntry.texture || w !== skyBytesW || h !== skyBytesH) {
        const prev = skyEntry.texture;
        skyBytesW = w;
        skyBytesH = h;
        skyEntry.texture = device.createTexture({
          size: [w, h, 1],
          format: "rgba8unorm",
          usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST | GPUTextureUsage.RENDER_ATTACHMENT
        });
        rebuildSkyBindGroup();
        if (prev && typeof prev.destroy === "function") prev.destroy();
      }
      device.queue.writeTexture(
        { texture: skyEntry.texture },
        rgbaData,
        { bytesPerRow: w * 4, rowsPerImage: h },
        [w, h, 1]
      );
    }

    function setSkyRipples(ripplesVec4, cfg1, cfg2, targetMode) {
      const applySky = !targetMode || targetMode === "skysphere" || targetMode === "both";
      const applyWalls = targetMode === "upack" || targetMode === "both";
      if (cfg1 && cfg1.length >= 4) {
        skyUniformData.set(cfg1.subarray(0, 4), 20);
        wallRippleUniformData.set(cfg1.subarray(0, 4), 32);
      }
      if (cfg2 && cfg2.length >= 4) {
        skyUniformData.set(cfg2.subarray(0, 4), 24);
        wallRippleUniformData.set(cfg2.subarray(0, 4), 36);
        skyUniformData[27] = applySky ? cfg2[3] : 0.0;
        wallRippleUniformData[39] = applyWalls ? cfg2[3] : 0.0;
      }
      if (ripplesVec4 && ripplesVec4.length >= 24) {
        skyUniformData.set(ripplesVec4.subarray(0, 24), 28);
        wallRippleUniformData.set(ripplesVec4.subarray(0, 24), 40);
      }
    }

    function setSkyFluidData(w, h, rgbaData, distortion, curlIntensity) {
      if (typeof distortion === "number") state.skyFluidDistortion = distortion;
      if (typeof curlIntensity === "number") state.skyFluidCurl = curlIntensity;
      if (!rgbaData || !w || !h) return;
      if (w !== fluidW || h !== fluidH) {
        const prev = skyFluidTex;
        fluidW = w;
        fluidH = h;
        skyFluidTex = createFluidTexture(w, h);
        rebuildSkyBindGroup();
        if (prev && typeof prev.destroy === "function") prev.destroy();
      }
      device.queue.writeTexture(
        { texture: skyFluidTex },
        rgbaData,
        { bytesPerRow: w * 4, rowsPerImage: h },
        [w, h, 1]
      );
    }

    let depthTexture = null;
    let depthTextureView = null;
    let depthW = 0;
    let depthH = 0;
    let cachedCssW = 0;
    let cachedCssH = 0;
    let sizeDirty = true;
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

    function ensureSize() {
      const maxDpr = lowPowerDpr ? 1.0 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      if (sizeDirty || cachedCssW <= 0 || cachedCssH <= 0) {
        const rect = canvas.getBoundingClientRect();
        cachedCssW = rect.width || window.innerWidth || 1;
        cachedCssH = rect.height || window.innerHeight || 1;
        sizeDirty = false;
      }
      const w = Math.max(1, Math.round(cachedCssW * dpr));
      const h = Math.max(1, Math.round(cachedCssH * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (!depthTexture || depthW !== w || depthH !== h) {
        if (depthTexture) depthTexture.destroy();
        depthTexture = device.createTexture({
          size: [w, h],
          format: "depth24plus",
          usage: GPUTextureUsage.RENDER_ATTACHMENT
        });
        depthTextureView = depthTexture.createView();
        depthW = w;
        depthH = h;
      }
      state.width = w;
      state.height = h;
      return w / h;
    }

    const targetTmp = [0, 0, 0];
    const upRef = [0, 1, 0];
    let lastSceneMvp = null;

    function writeSceneUniforms(mvp, camPosOpt) {
      lastSceneMvp = mvp;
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
        skyUniformData.set(mvpSky, 0);
        skyUniformData[16] = state.skyAlpha;
        skyUniformData[17] = state.skyFluidDistortion;
        skyUniformData[18] = state.skyFluidCurl;
        skyUniformData[19] = 0.0;
        device.queue.writeBuffer(skyUniformBuffer, 0, skyUniformData);
      }
      if (skyDynActive && mvpSky) {
        device.queue.writeBuffer(dynSkyUniformBuffer, 0, mvpSky);
      }

      if (state.wallAlpha > 0.001) {
        if (wallRippleUniformData[39] > 0.5) {
          const yawRad = window.H2Math.degToRad(state.skyYawDeg);
          wallRippleUniformData.set(mvp, 0);
          wallRippleUniformData[16] = state.wallAlpha;
          wallRippleUniformData[17] = (packedVideoActive && packedVideoTex) ? 1.0 : 0.0;
          wallRippleUniformData[18] = Math.cos(yawRad);
          wallRippleUniformData[19] = Math.sin(yawRad);
          wallRippleUniformData[20] = state.skyCenter[0];
          wallRippleUniformData[21] = state.skyCenter[1];
          wallRippleUniformData[22] = state.skyCenter[2];
          wallRippleUniformData[23] = 0.0;
          device.queue.writeBuffer(wallRippleUniformBuffer, 0, wallRippleUniformData);
        } else {
          wallUniformData.set(mvp, 0);
          wallUniformData[16] = state.wallAlpha;
          device.queue.writeBuffer(wallUniformBuffer, 0, wallUniformData);
        }
      }

      if (state.overlayAlpha > 0.001) {
        overlayUniformData.set(mvp, 0);
        overlayUniformData[16] = state.overlayAlpha;
        device.queue.writeBuffer(overlayUniformBuffer, 0, overlayUniformData);
      }

      if (state.passAlpha > 0.001) {
        passUniformData.set(mvp, 0);
        passUniformData[16] = state.passAlpha;
        device.queue.writeBuffer(passUniformBuffer, 0, passUniformData);
      }

      if (hasActiveDynamicLayer("scene")) {
        device.queue.writeBuffer(dynSceneUniformBuffer, 0, mvp);
      }

      const scPos = camPosOpt || [0.0, 0.6, 0.0];
      for (const entry of dynamicMeshes.values()) {
        if (entry.vertexCount <= 0 || (entry.shader !== "biolum" && entry.shader !== "biolum_add") || !entry.biolumUniformBuf) continue;
        const m = entry.layer === "sky" ? mvpSky : mvp;
        if (!m) continue;
        const ud = entry.biolumUniformData;
        ud.set(m, 0);
        if (entry.layer === "sky") {
          ud[16] = 0.0; ud[17] = 0.0; ud[18] = 0.0;
        } else {
          ud[16] = scPos[0]; ud[17] = scPos[1]; ud[18] = scPos[2];
        }
        ud[19] = entry.biolumTime;
        ud[20] = entry.biolumParams[0];
        ud[21] = entry.biolumParams[1];
        ud[22] = entry.biolumParams[2];
        ud[23] = entry.biolumParams[3];
        device.queue.writeBuffer(entry.biolumUniformBuf, 0, ud);
      }

      for (const entry of dynamicQuads.values()) {
        if (entry.vertexCount <= 0 || entry.alpha <= 0.001) continue;
        const m = entry.layer === "sky" ? mvpSky : mvp;
        if (!m) continue;
        entry.uniformData.set(m, 0);
        entry.uniformData[16] = entry.alpha;
        device.queue.writeBuffer(entry.uniformBuf, 0, entry.uniformData);
      }

      for (const entry of solidMeshes.values()) {
        if (entry.vertexCount <= 0 || entry.alpha <= 0.001) continue;
        const m = entry.modelMatrix ? window.H2Math.mat4Multiply(mvp, entry.modelMatrix) : mvp;
        entry.uniformData.set(m, 0);
        entry.uniformData[16] = entry.alpha;
        device.queue.writeBuffer(entry.uniformBuf, 0, entry.uniformData);
      }

      for (const entry of cameraPlanes.values()) {
        if (!entry.enabled || entry.alpha <= 0.001) continue;
        entry.uniformData.set(mvp, 0);
        entry.uniformData[16] = entry.alpha;
        device.queue.writeBuffer(entry.uniformBuf, 0, entry.uniformData);
      }
    }

    function encodeDynamicLayer(pass, layer, bindGroup, excludeMeshSlots, passMode) {
      let curPipe = null;
      for (const [slotId, entry] of dynamicMeshes.entries()) {
        if (entry.layer !== layer || entry.vertexCount <= 0) continue;
        if (passMode === "bg" && (entry.priority || 0) > 0) continue;
        if (passMode === "fg" && (entry.priority || 0) <= 0) continue;
        if (excludeMeshSlots && excludeMeshSlots.has(slotId)) continue;
        if (entry.shader === "biolum" || entry.shader === "biolum_add") {
          const wantPipe = entry.shader === "biolum_add" ? biolumAddPipeline : biolumPipeline;
          if (curPipe !== wantPipe) {
            pass.setPipeline(wantPipe);
            curPipe = wantPipe;
          }
          pass.setBindGroup(0, entry.biolumBindGroup);
        } else {
          if (curPipe !== dynPipeline) {
            pass.setPipeline(dynPipeline);
            pass.setBindGroup(0, bindGroup);
            curPipe = dynPipeline;
          }
        }
        pass.setVertexBuffer(0, entry.posBuf);
        pass.setVertexBuffer(1, entry.colBuf);
        pass.draw(entry.vertexCount);
        if (passMode === "fg" && entry.shader === "default") {
          pass.setPipeline(dynOpaqueDepthPipeline);
          pass.setBindGroup(0, bindGroup);
          pass.draw(entry.vertexCount);
          curPipe = dynOpaqueDepthPipeline;
        }
      }
    }

    function encodeSceneDraws(pass, excludeCtx, isTopView) {
      const exMeshes = excludeCtx ? excludeCtx.meshSlots : null;
      const exQuads = excludeCtx ? excludeCtx.quadSlots : null;
      if (state.showSkySphere && state.skyAlpha > 0.001) {
        pass.setPipeline(skyPipeline);
        pass.setBindGroup(0, skyEntry.bindGroup);
        pass.setVertexBuffer(0, skyEntry.posBuf);
        pass.setVertexBuffer(1, skyEntry.uvBuf);
        pass.draw(skyEntry.vertexCount);
      }

      encodeDynamicLayer(pass, "sky", dynSkyBindGroup, exMeshes);
      encodeDynamicQuads(pass, "sky", exQuads);
      encodeSolidMeshes(pass);

      if (state.wallAlpha > 0.001) {
        let activeWallPipeline = null;
        if (wallRippleUniformData[39] > 0.5) {
          if (wallRippleBindGroupDirty || !wallRippleBindGroup) {
            rebuildWallRippleBindGroup();
          }
          for (let i = 0; i < gpuWalls.length; i++) {
            const w = gpuWalls[i];
            if (w.isRoof && !state.showRoof) continue;
            const targetPipeline = (!isTopView && w.name !== "SOL") ? wallRippleNoDepthWritePipeline : wallRipplePipeline;
            if (activeWallPipeline !== targetPipeline) {
              pass.setPipeline(targetPipeline);
              if (!activeWallPipeline) pass.setBindGroup(0, wallRippleBindGroup);
              activeWallPipeline = targetPipeline;
            }
            pass.setVertexBuffer(0, w.posBuf);
            pass.setVertexBuffer(1, w.uvBuf);
            pass.draw(w.vertexCount);
          }
        } else {
          if (packedVideoActive && packedVideoBindGroup && packedWallUvBufs.length === gpuWalls.length) {
            for (let i = 0; i < gpuWalls.length; i++) {
              const w = gpuWalls[i];
              if (w.isRoof && !state.showRoof) continue;
              const targetPipeline = (!isTopView && w.name !== "SOL") ? wallNoDepthWritePipeline : wallPipeline;
              if (activeWallPipeline !== targetPipeline) {
                pass.setPipeline(targetPipeline);
                if (!activeWallPipeline) pass.setBindGroup(0, packedVideoBindGroup);
                activeWallPipeline = targetPipeline;
              }
              pass.setVertexBuffer(0, w.posBuf);
              pass.setVertexBuffer(1, packedWallUvBufs[i]);
              pass.draw(w.vertexCount);
            }
          } else {
            for (let i = 0; i < gpuWalls.length; i++) {
              const w = gpuWalls[i];
              if (w.isRoof && !state.showRoof) continue;
              const targetPipeline = (!isTopView && w.name !== "SOL") ? wallNoDepthWritePipeline : wallPipeline;
              if (activeWallPipeline !== targetPipeline) {
                pass.setPipeline(targetPipeline);
                activeWallPipeline = targetPipeline;
              }
              pass.setBindGroup(0, w.bindGroup);
              pass.setVertexBuffer(0, w.posBuf);
              pass.setVertexBuffer(1, w.uvBuf);
              pass.draw(w.vertexCount);
            }
          }
        }
      }

      if (state.overlayAlpha > 0.001) {
        pass.setPipeline(overlayPipeline);
        for (let i = 0; i < gpuOverlayWalls.length; i++) {
          const w = gpuOverlayWalls[i];
          if (w.isRoof && !state.showRoof) continue;
          pass.setBindGroup(0, w.bindGroup);
          pass.setVertexBuffer(0, w.posBuf);
          pass.setVertexBuffer(1, w.uvBuf);
          pass.draw(w.vertexCount);
        }
      }

      if (state.passAlpha > 0.001) {
        pass.setPipeline(overlayPipeline);
        for (let i = 0; i < gpuPassWalls.length; i++) {
          const w = gpuPassWalls[i];
          if (w.isRoof && !state.showRoof && !state.showSkySphere) continue;
          pass.setBindGroup(0, w.bindGroup);
          pass.setVertexBuffer(0, w.posBuf);
          pass.setVertexBuffer(1, w.uvBuf);
          pass.draw(w.vertexCount);
        }
      }

      encodeCameraPlanes(pass, true, excludeCtx);
      encodeDynamicLayer(pass, "scene", dynSceneBindGroup, exMeshes, "bg");
      encodeDynamicLayer(pass, "scene", dynSceneBindGroup, exMeshes, "fg");
      encodeDynamicQuads(pass, "scene", exQuads);
      encodeCameraPlanes(pass, false, excludeCtx);
    }

    function renderCameraPlanes(force) {
      if (!force && camPlanesFreshThisTurn) return;
      if (cameraPlanes.size === 0) return;
      for (const [slotId, entry] of cameraPlanes.entries()) {
        if (!entry.enabled || entry.alpha <= 0.001 || !entry.colorView || !entry.depthView) continue;
        const proj = window.H2Math.mat4PerspectiveZeroToOne(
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
        writeSceneUniforms(mvp, entry.position);

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: entry.colorView,
              clearValue: { r: 0.043, g: 0.055, b: 0.078, a: 1.0 },
              loadOp: "clear",
              storeOp: "store"
            }
          ],
          depthStencilAttachment: {
            view: entry.depthView,
            depthClearValue: 1.0,
            depthLoadOp: "clear",
            depthStoreOp: "store"
          }
        });
        pass.setViewport(0, 0, entry.texW, entry.texH, 0, 1);
        pass.setScissorRect(0, 0, entry.texW, entry.texH);
        encodeSceneDraws(pass, {
          cameraPlaneId: slotId,
          ignoreAllCameraPlanes: entry.ignoreOtherCameraPlanes,
          meshSlots: entry.excludeMeshSlots,
          quadSlots: entry.excludeQuadSlots
        });
        pass.end();
        device.queue.submit([encoder.finish()]);
      }
      camPlanesFreshThisTurn = true;
      Promise.resolve().then(() => { camPlanesFreshThisTurn = false; });
    }

    function render(camera) {
      const aspect = ensureSize();
      camera.aspect = aspect;

      renderCameraPlanes(false);

      const proj = window.H2Math.mat4PerspectiveZeroToOne(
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

      writeSceneUniforms(mvp, pose.position);

      const encoder = device.createCommandEncoder();
      const pass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: context.getCurrentTexture().createView(),
            clearValue: { r: 0.043, g: 0.055, b: 0.078, a: 1.0 },
            loadOp: "clear",
            storeOp: "store"
          }
        ],
        depthStencilAttachment: {
          view: depthTextureView || depthTexture.createView(),
          depthClearValue: 1.0,
          depthLoadOp: "clear",
          depthStoreOp: "store"
        }
      });

      encodeSceneDraws(pass, null, Boolean(camera && camera.viewMode === "top"));

      for (let i = 0; i < overlayDrawers.length; i++) {
        try {
          overlayDrawers[i]({ device, pass, mvp, view, proj, camera });
        } catch (_) {}
      }

      pass.end();
      device.queue.submit([encoder.finish()]);
    }

    let upackColorTex = null;
    let upackDepthTex = null;
    let upackReadBuf = null;
    let upackW = 0;
    let upackH = 0;
    let upackBytesPerRow = 0;
    let upackImgData = null;

    let cubeColorTex = null;
    let cubeDepthTex = null;
    let cubeFaceSz = 0;
    let eqBindGroup = null;

    const eqWgslCode = [
      "struct EqUniforms {",
      "  yawOffset: f32,",
      "  halfTexel: f32,",
      "  pad0: f32,",
      "  pad1: f32,",
      "};",
      "@group(0) @binding(0) var<uniform> u: EqUniforms;",
      "@group(0) @binding(1) var cubeSampler: sampler;",
      "@group(0) @binding(2) var cubeTex: texture_2d<f32>;",
      "struct EqVsOut {",
      "  @builtin(position) pos: vec4<f32>,",
      "  @location(0) uv: vec2<f32>,",
      "};",
      "@vertex",
      "fn vsEq(@builtin(vertex_index) vid: u32) -> EqVsOut {",
      "  var p = array<vec2<f32>, 6>(",
      "    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0),",
      "    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, 1.0), vec2<f32>(-1.0, 1.0)",
      "  );",
      "  var uvs = array<vec2<f32>, 6>(",
      "    vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 1.0), vec2<f32>(1.0, 0.0),",
      "    vec2<f32>(0.0, 1.0), vec2<f32>(1.0, 0.0), vec2<f32>(0.0, 0.0)",
      "  );",
      "  var out: EqVsOut;",
      "  out.pos = vec4<f32>(p[vid], 0.0, 1.0);",
      "  out.uv = uvs[vid];",
      "  return out;",
      "}",
      "@fragment",
      "fn fsEq(in: EqVsOut) -> @location(0) vec4<f32> {",
      "  let theta = (in.uv.x - 0.5) * 6.283185307179586 + u.yawOffset;",
      "  let phi = (0.5 - in.uv.y) * 3.141592653589793;",
      "  let cp = cos(phi);",
      "  let d = normalize(vec3<f32>(cp * sin(theta), sin(phi), -cp * cos(theta)));",
      "  let ad = abs(d);",
      "  var faceIdx: f32 = 0.0;",
      "  var luv = vec2<f32>(0.5);",
      "  if (ad.x >= ad.y && ad.x >= ad.z) {",
      "    if (d.x > 0.0) { faceIdx = 0.0; luv = vec2<f32>(0.5 + 0.5 * (d.z / ad.x), 0.5 - 0.5 * (d.y / ad.x)); }",
      "    else { faceIdx = 1.0; luv = vec2<f32>(0.5 + 0.5 * (-d.z / ad.x), 0.5 - 0.5 * (d.y / ad.x)); }",
      "  } else if (ad.y >= ad.x && ad.y >= ad.z) {",
      "    if (d.y > 0.0) { faceIdx = 2.0; luv = vec2<f32>(0.5 + 0.5 * (d.x / ad.y), 0.5 - 0.5 * (d.z / ad.y)); }",
      "    else { faceIdx = 3.0; luv = vec2<f32>(0.5 + 0.5 * (d.x / ad.y), 0.5 + 0.5 * (d.z / ad.y)); }",
      "  } else {",
      "    if (d.z < 0.0) { faceIdx = 4.0; luv = vec2<f32>(0.5 + 0.5 * (d.x / ad.z), 0.5 - 0.5 * (d.y / ad.z)); }",
      "    else { faceIdx = 5.0; luv = vec2<f32>(0.5 + 0.5 * (-d.x / ad.z), 0.5 - 0.5 * (d.y / ad.z)); }",
      "  }",
      "  luv = clamp(luv, vec2<f32>(u.halfTexel), vec2<f32>(1.0 - u.halfTexel));",
      "  let col = faceIdx % 3.0;",
      "  let row = floor(faceIdx / 3.0);",
      "  let auv = vec2<f32>((col + luv.x) / 3.0, (row + luv.y) / 2.0);",
      "  let c = textureSampleLevel(cubeTex, cubeSampler, auv, 0.0);",
      "  return vec4<f32>(c.rgb, 1.0);",
      "}"
    ].join("\n");

    const eqShaderModule = device.createShaderModule({ code: eqWgslCode });
    const eqPipeline = device.createRenderPipeline({
      layout: "auto",
      vertex: { module: eqShaderModule, entryPoint: "vsEq" },
      fragment: { module: eqShaderModule, entryPoint: "fsEq", targets: [{ format }] },
      primitive: { topology: "triangle-list", cullMode: "none" }
    });
    const eqUniformData = new Float32Array(4);
    const eqUniformBuffer = device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST
    });
    const cubeSampler = device.createSampler({
      magFilter: "linear",
      minFilter: "linear",
      addressModeU: "clamp-to-edge",
      addressModeV: "clamp-to-edge"
    });

    function ensureCubeResources(faceSz) {
      if (cubeColorTex && cubeFaceSz === faceSz) return;
      if (cubeColorTex) cubeColorTex.destroy();
      if (cubeDepthTex) cubeDepthTex.destroy();
      cubeFaceSz = faceSz;
      const cw = faceSz * 3;
      const ch = faceSz * 2;
      cubeColorTex = device.createTexture({
        size: [cw, ch, 1],
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING
      });
      cubeDepthTex = device.createTexture({
        size: [cw, ch, 1],
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT
      });
      eqBindGroup = device.createBindGroup({
        layout: eqPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: eqUniformBuffer } },
          { binding: 1, resource: cubeSampler },
          { binding: 2, resource: cubeColorTex.createView() }
        ]
      });
    }

    function ensureUpackResources(w, h) {
      if (upackColorTex && upackW === w && upackH === h) return;
      if (upackColorTex) upackColorTex.destroy();
      if (upackDepthTex) upackDepthTex.destroy();
      if (upackReadBuf) upackReadBuf.destroy();

      upackW = w;
      upackH = h;
      upackBytesPerRow = Math.ceil((w * 4) / 256) * 256;
      upackColorTex = device.createTexture({
        size: [w, h, 1],
        format,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
      });
      upackDepthTex = device.createTexture({
        size: [w, h, 1],
        format: "depth24plus",
        usage: GPUTextureUsage.RENDER_ATTACHMENT
      });
      upackReadBuf = device.createBuffer({
        size: upackBytesPerRow * h,
        usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ
      });
      upackImgData = null;
    }

    async function renderUpackToCanvas(eyePos, targetCanvas, outW, outH, options) {
      const maxTex = (device.limits && device.limits.maxTextureDimension2D) || 8192;
      if (outW > maxTex || outH > maxTex) {
        throw new Error(`Résolution ${outW}×${outH} supérieure à la limite GPU WebGPU (${maxTex} px).`);
      }

      const layout = (options && options.layout) || "upack";
      const transparentBg = Boolean(options && options.transparent);
      ensureUpackResources(outW, outH);
      renderCameraPlanes(false);
      const colorView = upackColorTex.createView();
      const depthView = upackDepthTex.createView();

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
        ensureCubeResources(faceSz);
        const cubeColorView = cubeColorTex.createView();
        const cubeDepthView = cubeDepthTex.createView();
        const faces = window.H2Math.computeCubemapFaceMvps(eyePos, 0.05, 150.0, true);

        for (let f = 0; f < 6; f++) {
          const col = f % 3;
          const row = Math.floor(f / 3);
          const vx = col * faceSz;
          const vy = row * faceSz;
          writeSceneUniforms(faces[f].mvp);

          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: cubeColorView,
                clearValue: { r: 0.043, g: 0.055, b: 0.078, a: 1.0 },
                loadOp: f === 0 ? "clear" : "load",
                storeOp: "store"
              }
            ],
            depthStencilAttachment: {
              view: cubeDepthView,
              depthClearValue: 1.0,
              depthLoadOp: "clear",
              depthStoreOp: "store"
            }
          });
          pass.setViewport(vx, vy, faceSz, faceSz, 0, 1);
          pass.setScissorRect(vx, vy, faceSz, faceSz);
          encodeSceneDraws(pass, null, false);
          pass.end();
          device.queue.submit([encoder.finish()]);
        }

        eqUniformData[0] = layout === "equirect_jar_back"
          ? window.H2Room.getEquirectJarBackYawOffset(eyePos, roomCfg)
          : 0.0;
        eqUniformData[1] = 0.5 / faceSz;
        device.queue.writeBuffer(eqUniformBuffer, 0, eqUniformData);

        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: colorView,
              clearValue: { r: 0.0, g: 0.0, b: 0.0, a: 1.0 },
              loadOp: "clear",
              storeOp: "store"
            }
          ]
        });
        pass.setViewport(0, 0, outW, outH, 0, 1);
        pass.setScissorRect(0, 0, outW, outH);
        pass.setPipeline(eqPipeline);
        pass.setBindGroup(0, eqBindGroup);
        pass.draw(6);
        pass.end();
        encoder.copyTextureToBuffer(
          { texture: upackColorTex },
          { buffer: upackReadBuf, bytesPerRow: upackBytesPerRow, rowsPerImage: outH },
          [outW, outH, 1]
        );
        device.queue.submit([encoder.finish()]);
      } else {
        const layoutCfg = window.H2Room.getWallLayoutConfig(layout);
        const rects = layoutCfg.rects;
        const masterW = layoutCfg.masterW;
        const masterH = layoutCfg.masterH;
        const sx = outW / masterW;
        const sy = outH / masterH;

        for (let i = 0; i < 7; i++) {
          const r = rects[i];
          const x0 = Math.round(r.x * sx);
          const y0 = Math.round(r.y * sy);
          const x1 = Math.round((r.x + r.w) * sx);
          const y1 = Math.round((r.y + r.h) * sy);
          const rw = Math.max(1, x1 - x0);
          const rh = Math.max(1, y1 - y0);

          const quadPts = window.H2Room.getRotatedQuadPoints(walls[i].quadPoints, r.rot || 0);
          const camM = window.H2Math.computeWallOffAxisMvp(eyePos, quadPts, 0.05, 150.0, true);
          writeSceneUniforms(camM.mvp);

          const encoder = device.createCommandEncoder();
          const pass = encoder.beginRenderPass({
            colorAttachments: [
              {
                view: colorView,
                clearValue: transparentBg
                  ? { r: 0.0, g: 0.0, b: 0.0, a: 0.0 }
                  : { r: 0.0, g: 0.0, b: 0.0, a: 1.0 },
                loadOp: i === 0 ? "clear" : "load",
                storeOp: "store"
              }
            ],
            depthStencilAttachment: {
              view: depthView,
              depthClearValue: 1.0,
              depthLoadOp: "clear",
              depthStoreOp: "store"
            }
          });
          pass.setViewport(x0, y0, rw, rh, 0, 1);
          pass.setScissorRect(x0, y0, rw, rh);
          encodeSceneDraws(pass, null, false);
          pass.end();

          if (i === 6) {
            encoder.copyTextureToBuffer(
              { texture: upackColorTex },
              { buffer: upackReadBuf, bytesPerRow: upackBytesPerRow, rowsPerImage: outH },
              [outW, outH, 1]
            );
          }
          device.queue.submit([encoder.finish()]);
        }
      }

      } finally {
        if (transparentBg) {
          state.wallAlpha = prevWallAlpha;
          state.overlayAlpha = prevOverlayAlpha;
          state.passAlpha = prevPassAlpha;
          state.showSkySphere = prevShowSky;
          state.skyAlpha = prevSkyAlpha;
        }
      }

      await upackReadBuf.mapAsync(GPUMapMode.READ);
      const mapped = new Uint8Array(upackReadBuf.getMappedRange());

      if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
        targetCanvas.width = outW;
        targetCanvas.height = outH;
      }
      const ctx2d = targetCanvas.getContext("2d");
      if (!upackImgData || upackImgData.width !== outW || upackImgData.height !== outH) {
        upackImgData = ctx2d.createImageData(outW, outH);
      }
      const dst = upackImgData.data;
      const isBgra = format === "bgra8unorm";
      const rowBytes = outW * 4;
      for (let y = 0; y < outH; y++) {
        const srcOff = y * upackBytesPerRow;
        const dstOff = y * rowBytes;
        if (isBgra) {
          for (let x = 0; x < outW; x++) {
            const s = srcOff + x * 4;
            const d = dstOff + x * 4;
            const a = mapped[s + 3];
            if (transparentBg && a > 0 && a < 255) {
              const inv = 255.0 / a;
              dst[d] = Math.min(255, Math.round(mapped[s + 2] * inv));
              dst[d + 1] = Math.min(255, Math.round(mapped[s + 1] * inv));
              dst[d + 2] = Math.min(255, Math.round(mapped[s] * inv));
              dst[d + 3] = a;
            } else {
              dst[d] = mapped[s + 2];
              dst[d + 1] = mapped[s + 1];
              dst[d + 2] = mapped[s];
              dst[d + 3] = a;
            }
          }
        } else if (transparentBg) {
          for (let x = 0; x < outW; x++) {
            const s = srcOff + x * 4;
            const d = dstOff + x * 4;
            const a = mapped[s + 3];
            if (a > 0 && a < 255) {
              const inv = 255.0 / a;
              dst[d] = Math.min(255, Math.round(mapped[s] * inv));
              dst[d + 1] = Math.min(255, Math.round(mapped[s + 1] * inv));
              dst[d + 2] = Math.min(255, Math.round(mapped[s + 2] * inv));
              dst[d + 3] = a;
            } else {
              dst[d] = mapped[s];
              dst[d + 1] = mapped[s + 1];
              dst[d + 2] = mapped[s + 2];
              dst[d + 3] = a;
            }
          }
        } else {
          dst.set(mapped.subarray(srcOff, srcOff + rowBytes), dstOff);
        }
      }
      upackReadBuf.unmap();
      ctx2d.putImageData(upackImgData, 0, 0);
    }

    async function renderCameraToCanvas(camPose, targetCanvas, outW, outH, options) {
      const maxTex = (device.limits && device.limits.maxTextureDimension2D) || 8192;
      if (outW > maxTex || outH > maxTex) {
        throw new Error(`Résolution ${outW}×${outH} supérieure à la limite GPU WebGPU (${maxTex} px).`);
      }

      const pose = camPose || {};
      const pos = Array.isArray(pose.position) && pose.position.length >= 3 ? pose.position : [0.0, 0.6, 0.0];
      const dir = Array.isArray(pose.direction) && pose.direction.length >= 3 ? pose.direction : [0.0, 0.0, -1.0];
      const up = Array.isArray(pose.up) && pose.up.length >= 3 ? pose.up : [0.0, 1.0, 0.0];
      const fov = Number.isFinite(Number(pose.fov)) ? Number(pose.fov) : 75.0;
      const near = Number.isFinite(Number(pose.near)) ? Number(pose.near) : 0.05;
      const far = Number.isFinite(Number(pose.far)) ? Number(pose.far) : 150.0;
      const aspect = outW / Math.max(1, outH);

      ensureUpackResources(outW, outH);
      renderCameraPlanes(false);

      const proj = window.H2Math.mat4PerspectiveZeroToOne(window.H2Math.degToRad(fov), aspect, near, far);
      targetTmp[0] = pos[0] + dir[0];
      targetTmp[1] = pos[1] + dir[1];
      targetTmp[2] = pos[2] + dir[2];
      const view = window.H2Math.mat4LookAt(pos, targetTmp, up);
      const mvp = window.H2Math.mat4Multiply(proj, view);
      writeSceneUniforms(mvp, pos);

      const prevShowRoof = state.showRoof;
      const hasRoofOverride = Boolean(options && typeof options.showRoof === "boolean");
      try {
        if (hasRoofOverride) state.showRoof = options.showRoof;
        const encoder = device.createCommandEncoder();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view: upackColorTex.createView(),
              clearValue: { r: 0.043, g: 0.055, b: 0.078, a: 1.0 },
              loadOp: "clear",
              storeOp: "store"
            }
          ],
          depthStencilAttachment: {
            view: upackDepthTex.createView(),
            depthClearValue: 1.0,
            depthLoadOp: "clear",
            depthStoreOp: "store"
          }
        });
        pass.setViewport(0, 0, outW, outH, 0, 1);
        pass.setScissorRect(0, 0, outW, outH);
        encodeSceneDraws(pass, null, false);
        pass.end();
        encoder.copyTextureToBuffer(
          { texture: upackColorTex },
          { buffer: upackReadBuf, bytesPerRow: upackBytesPerRow, rowsPerImage: outH },
          [outW, outH, 1]
        );
        device.queue.submit([encoder.finish()]);
      } finally {
        // Restaurer state.showRoof de façon synchrone avant le await mapAsync()
        state.showRoof = prevShowRoof;
      }

      await upackReadBuf.mapAsync(GPUMapMode.READ);
      const mapped = new Uint8Array(upackReadBuf.getMappedRange());

      if (targetCanvas.width !== outW || targetCanvas.height !== outH) {
        targetCanvas.width = outW;
        targetCanvas.height = outH;
      }
      const ctx2d = targetCanvas.getContext("2d");
      if (!upackImgData || upackImgData.width !== outW || upackImgData.height !== outH) {
        upackImgData = ctx2d.createImageData(outW, outH);
      }
      const dst = upackImgData.data;
      const isBgra = format === "bgra8unorm";
      const rowBytes = outW * 4;
      for (let y = 0; y < outH; y++) {
        const srcOff = y * upackBytesPerRow;
        const dstOff = y * rowBytes;
        if (isBgra) {
          for (let x = 0; x < outW; x++) {
            const s = srcOff + x * 4;
            const d = dstOff + x * 4;
            dst[d] = mapped[s + 2];
            dst[d + 1] = mapped[s + 1];
            dst[d + 2] = mapped[s];
            dst[d + 3] = mapped[s + 3];
          }
        } else {
          dst.set(mapped.subarray(srcOff, srcOff + rowBytes), dstOff);
        }
      }
      upackReadBuf.unmap();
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
      for (const slotId of Array.from(cameraPlanes.keys())) setCameraPlane(slotId, null);
      try {
        if (skyFluidTex && typeof skyFluidTex.destroy === "function") skyFluidTex.destroy();
        if (packedVideoTex && typeof packedVideoTex.destroy === "function") packedVideoTex.destroy();
        for (let i = 0; i < packedWallUvBufs.length; i++) {
          if (packedWallUvBufs[i] && typeof packedWallUvBufs[i].destroy === "function") packedWallUvBufs[i].destroy();
        }
        packedWallUvBufs = [];
        if (depthTexture && typeof depthTexture.destroy === "function") depthTexture.destroy();
        if (upackColorTex && typeof upackColorTex.destroy === "function") upackColorTex.destroy();
        if (upackDepthTex && typeof upackDepthTex.destroy === "function") upackDepthTex.destroy();
        if (upackReadBuf && typeof upackReadBuf.destroy === "function") upackReadBuf.destroy();
        if (cubeColorTex && typeof cubeColorTex.destroy === "function") cubeColorTex.destroy();
        if (cubeDepthTex && typeof cubeDepthTex.destroy === "function") cubeDepthTex.destroy();
        if (device && typeof device.destroy === "function") device.destroy();
      } catch (_) {}
      packedVideoTex = null;
      depthTexture = null;
      upackColorTex = null;
      upackDepthTex = null;
      upackReadBuf = null;
      cubeColorTex = null;
      cubeDepthTex = null;
      overlayDrawers.length = 0;
    }

    function updateWallGeometry(newWalls) {
      if (!Array.isArray(newWalls)) return;
      const count = Math.min(gpuWalls.length, newWalls.length);
      for (let i = 0; i < count; i++) {
        const w = newWalls[i];
        if (!w || !w.positions || !w.uvs) continue;
        const nextPosBuf = makeVertexBuffer(w.positions);
        const nextUvBuf = makeVertexBuffer(w.uvs);
        const prevPosBuf = gpuWalls[i].posBuf;
        const prevUvBuf = gpuWalls[i].uvBuf;
        gpuWalls[i].posBuf = nextPosBuf;
        gpuWalls[i].uvBuf = nextUvBuf;
        gpuWalls[i].vertexCount = w.vertexCount;
        if (gpuOverlayWalls[i]) {
          gpuOverlayWalls[i].posBuf = nextPosBuf;
          gpuOverlayWalls[i].uvBuf = nextUvBuf;
          gpuOverlayWalls[i].vertexCount = w.vertexCount;
        }
        if (gpuPassWalls[i]) {
          gpuPassWalls[i].posBuf = nextPosBuf;
          gpuPassWalls[i].uvBuf = nextUvBuf;
          gpuPassWalls[i].vertexCount = w.vertexCount;
        }
        if (prevPosBuf && typeof prevPosBuf.destroy === "function") prevPosBuf.destroy();
        if (prevUvBuf && typeof prevUvBuf.destroy === "function") prevUvBuf.destroy();
      }
      if (packedVideoActive && lastPackedRects && packedVideoW > 0 && packedVideoH > 0) {
        rebuildPackedWallUvBuffers(lastPackedRects, lastPackedMasterW, lastPackedMasterH, packedVideoW, packedVideoH);
      }
      if (window.H2Room && typeof window.H2Room.getRoomShaderBounds === "function") {
        const b = window.H2Room.getRoomShaderBounds(newWalls);
        roomGeoBounds.set(b);
        wallRippleUniformData.set(b.subarray(0, 4), 24);
        wallRippleUniformData.set(b.subarray(4, 8), 28);
      }
    }

    return {
      engineId: "webgpu",
      engineLabel: "WebGPU",
      device,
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
