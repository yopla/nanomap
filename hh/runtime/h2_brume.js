// Moteur de simulation fluide « spinWarp 360 » (Navier-Stokes 2D UV-warp équirectangulaire seamless).
// Inspiré de H2SkyVaporEffect (camproj).
(function () {
  const STORAGE_KEY = "h2_spinwarp360_params_v1";

  const RESOLUTIONS = {
    "64x32": { w: 64, h: 32 },
    "128x64": { w: 128, h: 64 },
    "256x128": { w: 256, h: 128 }
  };

  const DEFAULT_PARAMS = {
    enabled: false,
    useCloudBw: false,
    resolution: "128x64",
    viscosityDamping: 0.985,
    returnSpeed: 0.018,
    distortionScale: 0.16,
    forcePower: 1.8,
    brushRadius: 5,
    curlIntensity: 0.35,
    solverIterations: 6,
    autoTurbulence: false,
    turbulenceSpeed: 1.0
  };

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

  // Table de permutation déterministe pour bruit Perlin 3D (nuage 360° seamless)
  const PERM_BASE = [
    151, 160, 137, 91, 90, 15, 131, 13, 201, 95, 96, 53, 194, 233, 7, 225,
    140, 36, 103, 30, 69, 142, 8, 99, 37, 240, 21, 10, 23, 190, 6, 148,
    247, 120, 234, 75, 0, 26, 197, 62, 94, 252, 219, 203, 117, 35, 11, 32,
    57, 177, 33, 88, 237, 149, 56, 87, 174, 20, 125, 136, 171, 168, 68, 175,
    74, 165, 71, 134, 139, 48, 27, 166, 77, 146, 158, 231, 83, 111, 229, 122,
    60, 211, 133, 230, 220, 105, 92, 41, 55, 46, 245, 40, 244, 102, 143, 54,
    65, 25, 63, 161, 1, 216, 80, 73, 209, 76, 132, 187, 208, 89, 18, 169,
    200, 196, 135, 130, 116, 188, 159, 86, 164, 100, 109, 198, 173, 186, 3, 64,
    52, 217, 226, 250, 124, 123, 5, 202, 38, 147, 118, 126, 255, 82, 85, 212,
    207, 206, 59, 227, 47, 16, 58, 17, 182, 189, 28, 42, 223, 183, 170, 213,
    119, 248, 152, 2, 44, 154, 163, 70, 221, 153, 101, 155, 167, 43, 172, 9,
    129, 22, 39, 253, 19, 98, 108, 110, 79, 113, 224, 232, 178, 185, 112, 104,
    218, 246, 97, 228, 251, 34, 242, 193, 238, 210, 144, 12, 191, 179, 162, 241,
    81, 51, 145, 235, 249, 14, 239, 107, 49, 192, 214, 31, 181, 199, 106, 157,
    184, 84, 204, 176, 115, 121, 50, 45, 127, 4, 150, 254, 138, 236, 205, 93,
    222, 114, 67, 29, 24, 72, 243, 141, 128, 195, 78, 66, 215, 61, 156, 180
  ];
  const PERM = new Uint8Array(512);
  for (let i = 0; i < 512; i++) PERM[i] = PERM_BASE[i & 255];

  function fade(t) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  function grad3(hash, x, y, z) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : (h === 12 || h === 14 ? x : z);
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  function perlin3(x, y, z) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const zf = z - Math.floor(z);
    const u = fade(xf);
    const v = fade(yf);
    const w = fade(zf);

    const A = PERM[X] + Y;
    const AA = PERM[A] + Z;
    const AB = PERM[A + 1] + Z;
    const B = PERM[X + 1] + Y;
    const BA = PERM[B] + Z;
    const BB = PERM[B + 1] + Z;

    const x1 = (1 - u) * grad3(PERM[AA], xf, yf, zf) + u * grad3(PERM[BA], xf - 1, yf, zf);
    const x2 = (1 - u) * grad3(PERM[AB], xf, yf - 1, zf) + u * grad3(PERM[BB], xf - 1, yf - 1, zf);
    const y1 = (1 - v) * x1 + v * x2;

    const x3 = (1 - u) * grad3(PERM[AA + 1], xf, yf, zf - 1) + u * grad3(PERM[BA + 1], xf - 1, yf, zf - 1);
    const x4 = (1 - u) * grad3(PERM[AB + 1], xf, yf - 1, zf - 1) + u * grad3(PERM[BB + 1], xf - 1, yf - 1, zf - 1);
    const y2 = (1 - v) * x3 + v * x4;

    return 0.5 + 0.5 * ((1 - w) * y1 + w * y2);
  }

  function generateCloudBwCanvas(width, height) {
    const w = width || 1024;
    const h = height || 512;
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    const imgData = ctx.createImageData(w, h);
    const data = imgData.data;

    const baseRadius = 1.65;
    for (let y = 0; y < h; y++) {
      const v = (y + 0.5) / h;
      const theta = v * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const rowOff = y * w * 4;

      for (let x = 0; x < w; x++) {
        const u = x / w;
        const phi = u * Math.PI * 2.0;
        const sx = sinT * Math.cos(phi) * baseRadius;
        const sy = cosT * baseRadius;
        const sz = sinT * Math.sin(phi) * baseRadius;

        let val = 0.0;
        let amp = 1.0;
        let freq = 1.0;
        let maxVal = 0.0;
        for (let o = 0; o < 4; o++) {
          val += perlin3(sx * freq + 11.3, sy * freq + 5.7, sz * freq + 2.9) * amp;
          maxVal += amp;
          amp *= 0.5;
          freq *= 2.05;
        }
        val /= maxVal;

        // Contraste net noir & blanc type volutes de nuages
        let norm = clamp((val - 0.28) / 0.44, 0.0, 1.0);
        norm = norm * norm * (3.0 - 2.0 * norm);
        norm = Math.pow(norm, 1.15);

        const lum = Math.round(norm * 255.0);
        const idx = rowOff + x * 4;
        data[idx] = lum;
        data[idx + 1] = lum;
        data[idx + 2] = lum;
        data[idx + 3] = 255;
      }
    }

    ctx.putImageData(imgData, 0, 0);
    return canvas;
  }

  function normalizeResolution(resKey) {
    return Object.prototype.hasOwnProperty.call(RESOLUTIONS, resKey) ? resKey : "128x64";
  }

  window.createH2Brume = function createH2Brume(renderer, initialCfg) {
    const stored = loadStoredParams();
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const params = Object.assign({}, DEFAULT_PARAMS, cfg, stored);
    params.resolution = normalizeResolution(String(params.resolution || "128x64"));
    params.enabled = Boolean(cfg.enabled);
    params.useCloudBw = Boolean(params.useCloudBw);
    params.autoTurbulence = Boolean(params.autoTurbulence);
    params.viscosityDamping = clamp(Number(params.viscosityDamping) || DEFAULT_PARAMS.viscosityDamping, 0.9, 0.999);
    params.returnSpeed = clamp(Number(params.returnSpeed) || DEFAULT_PARAMS.returnSpeed, 0.002, 0.08);
    params.distortionScale = clamp(Number(params.distortionScale) || DEFAULT_PARAMS.distortionScale, 0.005, 0.35);
    params.forcePower = clamp(Number(params.forcePower) || DEFAULT_PARAMS.forcePower, 0.2, 5.0);
    params.brushRadius = Math.round(clamp(Number(params.brushRadius) || DEFAULT_PARAMS.brushRadius, 1, 14));
    params.curlIntensity = clamp(Number.isFinite(Number(params.curlIntensity)) ? Number(params.curlIntensity) : DEFAULT_PARAMS.curlIntensity, 0.0, 1.5);
    params.solverIterations = Math.round(clamp(Number(params.solverIterations) || DEFAULT_PARAMS.solverIterations, 2, 14));
    params.turbulenceSpeed = clamp(Number(params.turbulenceSpeed) || DEFAULT_PARAMS.turbulenceSpeed, 0.2, 3.0);

    let gridW = 128;
    let gridH = 64;
    let totalCells = gridW * gridH;

    let u = null;
    let v = null;
    let uPrev = null;
    let vPrev = null;
    let dispX = null;
    let dispY = null;
    let dispXPrev = null;
    let dispYPrev = null;
    let p = null;
    let div = null;
    let curl = null;
    let density = null;
    let rgbaBuffer = null;

    let simTime = 0.0;
    let hasMotion = false;
    let neutralSent = false;
    let prevUv = null;
    let cachedCloudCanvas = null;

    function getCloudBwCanvas() {
      if (!cachedCloudCanvas) {
        cachedCloudCanvas = generateCloudBwCanvas(1024, 512);
      }
      return cachedCloudCanvas;
    }

    function fillNeutralBuffer() {
      for (let i = 0; i < totalCells; i++) {
        const b = i * 4;
        rgbaBuffer[b] = 128;
        rgbaBuffer[b + 1] = 128;
        rgbaBuffer[b + 2] = 128;
        rgbaBuffer[b + 3] = 0;
      }
    }

    function zeroFields() {
      u.fill(0.0);
      v.fill(0.0);
      uPrev.fill(0.0);
      vPrev.fill(0.0);
      dispX.fill(0.0);
      dispY.fill(0.0);
      dispXPrev.fill(0.0);
      dispYPrev.fill(0.0);
      p.fill(0.0);
      div.fill(0.0);
      curl.fill(0.0);
      density.fill(0.0);
      fillNeutralBuffer();
    }

    function allocateGrid(resKey) {
      const norm = normalizeResolution(resKey);
      const spec = RESOLUTIONS[norm];
      gridW = spec.w;
      gridH = spec.h;
      totalCells = gridW * gridH;

      u = new Float32Array(totalCells);
      v = new Float32Array(totalCells);
      uPrev = new Float32Array(totalCells);
      vPrev = new Float32Array(totalCells);
      dispX = new Float32Array(totalCells);
      dispY = new Float32Array(totalCells);
      dispXPrev = new Float32Array(totalCells);
      dispYPrev = new Float32Array(totalCells);
      p = new Float32Array(totalCells);
      div = new Float32Array(totalCells);
      curl = new Float32Array(totalCells);
      density = new Float32Array(totalCells);
      rgbaBuffer = new Uint8Array(totalCells * 4);

      fillNeutralBuffer();
      hasMotion = false;
      neutralSent = false;
    }

    function syncToRenderer(distortionOverride, curlOverride) {
      if (!renderer || typeof renderer.setSkyFluidData !== "function") return;
      const dist = typeof distortionOverride === "number"
        ? distortionOverride
        : (params.enabled ? params.distortionScale : 0.0);
      const cInt = typeof curlOverride === "number"
        ? curlOverride
        : (params.enabled ? params.curlIntensity : 0.0);
      renderer.setSkyFluidData(gridW, gridH, rgbaBuffer, dist, cInt);
    }

    function addForceAtCell(cx, cy, fx, fy, radius) {
      const r = Math.max(1, radius | 0);
      const rSq = r * r;
      for (let dy = -r; dy <= r; dy++) {
        const y = clamp(cy + dy, 0, gridH - 1);
        const row = y * gridW;
        for (let dx = -r; dx <= r; dx++) {
          const distSq = dx * dx + dy * dy;
          if (distSq <= rSq) {
            let x = (cx + dx) % gridW;
            if (x < 0) x += gridW;
            const w = 1.0 - Math.sqrt(distSq) / (r + 1);
            const idx = row + x;
            u[idx] = clamp(u[idx] + fx * w, -4.0, 4.0);
            v[idx] = clamp(v[idx] + fy * w, -4.0, 4.0);
            density[idx] = Math.min(1.0, density[idx] + 0.3 * w);
          }
        }
      }
      hasMotion = true;
      neutralSent = false;
    }

    function addForceAtUv(uCoord, vCoord, fx, fy, radius) {
      const uWrapped = ((uCoord % 1.0) + 1.0) % 1.0;
      const vClamped = clamp(vCoord, 0.0, 1.0);
      const cx = Math.floor(uWrapped * (gridW - 1) + 0.5);
      const cy = Math.floor(vClamped * (gridH - 1) + 0.5);
      addForceAtCell(
        cx,
        cy,
        fx * params.forcePower,
        fy * params.forcePower,
        typeof radius === "number" ? radius : params.brushRadius
      );
    }

    function addVortexSplash(uCoord, vCoord, strength) {
      const r = Math.max(2, params.brushRadius * 2);
      const uWrapped = ((uCoord % 1.0) + 1.0) % 1.0;
      const vClamped = clamp(vCoord, 0.0, 1.0);
      const cx = Math.floor(uWrapped * (gridW - 1) + 0.5);
      const cy = Math.floor(vClamped * (gridH - 1) + 0.5);
      const str = typeof strength === "number" ? strength : 0.9;

      for (let dy = -r; dy <= r; dy++) {
        const y = clamp(cy + dy, 1, gridH - 2);
        const row = y * gridW;
        for (let dx = -r; dx <= r; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist > 0.1 && dist <= r) {
            let x = (cx + dx) % gridW;
            if (x < 0) x += gridW;
            const falloff = Math.sin((dist / r) * Math.PI) * str * params.forcePower;
            const tangX = -dy / dist;
            const tangY = dx / dist;
            const idx = row + x;
            u[idx] = clamp(u[idx] + tangX * falloff, -4.0, 4.0);
            v[idx] = clamp(v[idx] + tangY * falloff, -4.0, 4.0);
            dispX[idx] = clamp(dispX[idx] + tangX * falloff * 0.12, -1.2, 1.2);
            dispY[idx] = clamp(dispY[idx] + tangY * falloff * 0.12, -1.2, 1.2);
            density[idx] = Math.min(1.0, density[idx] + 0.25 * (1.0 - dist / (r + 1)));
          }
        }
      }
      hasMotion = true;
      neutralSent = false;
    }

    function advectVelocity(dt) {
      uPrev.set(u);
      vPrev.set(v);
      const maxY = gridH - 1.5;

      for (let j = 1; j < gridH - 1; j++) {
        const row = j * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          let px = i - uPrev[idx] * dt * gridW * 0.5;
          let py = j - vPrev[idx] * dt * gridH * 0.5;

          px = ((px % gridW) + gridW) % gridW;
          py = clamp(py, 0.5, maxY);

          const x0 = Math.floor(px);
          const x1 = (x0 + 1) % gridW;
          const y0 = Math.floor(py);
          const y1 = y0 + 1;
          const s1 = px - x0;
          const s0 = 1.0 - s1;
          const t1 = py - y0;
          const t0 = 1.0 - t1;

          const row0 = y0 * gridW;
          const row1 = y1 * gridW;

          u[idx] =
            s0 * (t0 * uPrev[row0 + x0] + t1 * uPrev[row1 + x0]) +
            s1 * (t0 * uPrev[row0 + x1] + t1 * uPrev[row1 + x1]);
          v[idx] =
            s0 * (t0 * vPrev[row0 + x0] + t1 * vPrev[row1 + x0]) +
            s1 * (t0 * vPrev[row0 + x1] + t1 * vPrev[row1 + x1]);
        }
      }
    }

    function project() {
      for (let j = 1; j < gridH - 1; j++) {
        const row = j * gridW;
        const rowUp = (j - 1) * gridW;
        const rowDn = (j + 1) * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          const iLeft = (i - 1 + gridW) % gridW;
          const iRight = (i + 1) % gridW;
          div[idx] = -0.5 * (u[row + iRight] - u[row + iLeft] + v[rowDn + i] - v[rowUp + i]);
          p[idx] = 0.0;
        }
      }

      const iters = Math.round(clamp(params.solverIterations, 2, 14));
      for (let iter = 0; iter < iters; iter++) {
        for (let j = 1; j < gridH - 1; j++) {
          const row = j * gridW;
          const rowUp = (j - 1) * gridW;
          const rowDn = (j + 1) * gridW;
          for (let i = 0; i < gridW; i++) {
            const idx = row + i;
            const iLeft = (i - 1 + gridW) % gridW;
            const iRight = (i + 1) % gridW;
            p[idx] = (div[idx] + p[row + iLeft] + p[row + iRight] + p[rowUp + i] + p[rowDn + i]) * 0.25;
          }
        }
      }

      for (let j = 1; j < gridH - 1; j++) {
        const row = j * gridW;
        const rowUp = (j - 1) * gridW;
        const rowDn = (j + 1) * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          const iLeft = (i - 1 + gridW) % gridW;
          const iRight = (i + 1) % gridW;
          u[idx] = clamp(u[idx] - 0.5 * (p[row + iRight] - p[row + iLeft]), -4.0, 4.0);
          v[idx] = clamp(v[idx] - 0.5 * (p[rowDn + i] - p[rowUp + i]), -4.0, 4.0);
        }
      }
    }

    function advectDisplacement(dt) {
      dispXPrev.set(dispX);
      dispYPrev.set(dispY);
      const maxY = gridH - 1.5;

      for (let j = 1; j < gridH - 1; j++) {
        const row = j * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          let px = i - u[idx] * dt * gridW * 0.5;
          let py = j - v[idx] * dt * gridH * 0.5;

          px = ((px % gridW) + gridW) % gridW;
          py = clamp(py, 0.5, maxY);

          const x0 = Math.floor(px);
          const x1 = (x0 + 1) % gridW;
          const y0 = Math.floor(py);
          const y1 = y0 + 1;
          const s1 = px - x0;
          const s0 = 1.0 - s1;
          const t1 = py - y0;
          const t0 = 1.0 - t1;

          const row0 = y0 * gridW;
          const row1 = y1 * gridW;

          const dxAdv =
            s0 * (t0 * dispXPrev[row0 + x0] + t1 * dispXPrev[row1 + x0]) +
            s1 * (t0 * dispXPrev[row0 + x1] + t1 * dispXPrev[row1 + x1]);
          const dyAdv =
            s0 * (t0 * dispYPrev[row0 + x0] + t1 * dispYPrev[row1 + x0]) +
            s1 * (t0 * dispYPrev[row0 + x1] + t1 * dispYPrev[row1 + x1]);

          dispX[idx] = clamp(dxAdv + u[idx] * dt * 0.25, -1.2, 1.2);
          dispY[idx] = clamp(dyAdv + v[idx] * dt * 0.25, -1.2, 1.2);
        }
      }
    }

    function reconstituteAndDamp(dt) {
      const damp = Math.pow(clamp(params.viscosityDamping, 0.85, 0.999), dt * 60.0);
      const restore = clamp(1.0 - params.returnSpeed * dt * 60.0, 0.0, 1.0);
      let maxEnergy = 0.0;

      for (let j = 1; j < gridH - 1; j++) {
        const row = j * gridW;
        const rowUp = (j - 1) * gridW;
        const rowDn = (j + 1) * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          const ui = clamp(u[idx] * damp, -4.0, 4.0);
          const vi = clamp(v[idx] * damp, -4.0, 4.0);
          const dx = clamp(dispX[idx] * restore, -1.2, 1.2);
          const dy = clamp(dispY[idx] * restore, -1.2, 1.2);
          const d = density[idx] * restore;

          u[idx] = ui;
          v[idx] = vi;
          dispX[idx] = dx;
          dispY[idx] = dy;
          density[idx] = d;

          const iLeft = (i - 1 + gridW) % gridW;
          const iRight = (i + 1) % gridW;
          const duDy = (u[rowDn + i] - u[rowUp + i]) * 0.5;
          const dvDx = (v[row + iRight] - v[row + iLeft]) * 0.5;
          curl[idx] = dvDx - duDy;

          const e = Math.max(Math.abs(ui), Math.abs(vi), Math.abs(dx), Math.abs(dy), d);
          if (e > maxEnergy) maxEnergy = e;
        }
      }

      return maxEnergy;
    }

    function updateRgbaBuffer() {
      for (let i = 0; i < totalCells; i++) {
        const b = i * 4;
        const dxVal = clamp(dispX[i] * 2.0, -1.0, 1.0);
        const dyVal = clamp(dispY[i] * 2.0, -1.0, 1.0);
        const curlVal = clamp(curl[i] * 1.5, -1.0, 1.0);
        const densVal = clamp(density[i], 0.0, 1.0);

        rgbaBuffer[b] = Math.round(clamp((dxVal * 0.5 + 0.5) * 255.0, 0, 255));
        rgbaBuffer[b + 1] = Math.round(clamp((dyVal * 0.5 + 0.5) * 255.0, 0, 255));
        rgbaBuffer[b + 2] = Math.round(clamp((curlVal * 0.5 + 0.5) * 255.0, 0, 255));
        rgbaBuffer[b + 3] = Math.round(densVal * 255.0);
      }
    }

    function applyAutoTurbulence() {
      const t = simTime * params.turbulenceSpeed * 1.5;
      const tx = Math.floor((Math.sin(t * 0.7) * 0.5 + 0.5) * (gridW - 1));
      const ty = Math.floor((Math.cos(t * 0.9) * 0.35 + 0.5) * (gridH - 1));
      const fx = Math.cos(t * 1.2) * (params.forcePower * 0.4);
      const fy = Math.sin(t * 0.8) * (params.forcePower * 0.4);
      addForceAtCell(tx, ty, fx, fy, params.brushRadius);
    }

    function step(rawDt) {
      if (!params.enabled) {
        if (!neutralSent) {
          zeroFields();
          syncToRenderer(0.0, 0.0);
          neutralSent = true;
        }
        return;
      }

      if (!params.autoTurbulence && !hasMotion) {
        if (!neutralSent) {
          fillNeutralBuffer();
          syncToRenderer(params.distortionScale, params.curlIntensity);
          neutralSent = true;
        }
        return;
      }

      const dt = clamp(Number(rawDt) || 0.016, 0.001, 0.05);
      simTime += dt;

      if (params.autoTurbulence) {
        applyAutoTurbulence();
      }

      advectVelocity(dt);
      project();
      advectDisplacement(dt);
      const maxEnergy = reconstituteAndDamp(dt);

      if (!params.autoTurbulence && maxEnergy < 1e-4) {
        zeroFields();
        syncToRenderer(params.distortionScale, params.curlIntensity);
        hasMotion = false;
        neutralSent = true;
        return;
      }

      updateRgbaBuffer();
      syncToRenderer(params.distortionScale, params.curlIntensity);
      neutralSent = false;
    }

    function screenToSkyUv(clientX, clientY, canvas, camera) {
      if (!canvas || !camera || !window.H2Math) return null;
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, rect.width || window.innerWidth || 1);
      const h = Math.max(1, rect.height || window.innerHeight || 1);
      const ndcX = ((clientX - rect.left) / w) * 2.0 - 1.0;
      const ndcY = 1.0 - ((clientY - rect.top) / h) * 2.0;

      const ray = window.H2Math.rayFromNdc(ndcX, ndcY, camera);
      const dir = ray.dir;

      const skyYawDeg = renderer && renderer.state && typeof renderer.state.skyYawDeg === "number"
        ? renderer.state.skyYawDeg
        : 0.0;
      const yawRad = window.H2Math.degToRad(skyYawDeg);
      const c = Math.cos(yawRad);
      const s = Math.sin(yawRad);

      const lx = c * dir[0] - s * dir[2];
      const ly = dir[1];
      const lz = s * dir[0] + c * dir[2];

      const phi = Math.asin(clamp(ly, -1.0, 1.0));
      const vCoord = clamp(0.5 - phi / Math.PI, 0.0, 1.0);
      const theta = Math.atan2(lx, -lz);
      const uCoord = ((0.5 + theta / (2.0 * Math.PI)) % 1.0 + 1.0) % 1.0;

      return {
        u: uCoord,
        v: vCoord,
        cosPhi: Math.max(0.18, Math.cos(phi))
      };
    }

    function onPointerDown(clientX, clientY, canvas, camera) {
      if (!params.enabled) return;
      const uv = screenToSkyUv(clientX, clientY, canvas, camera);
      if (!uv) return;
      addVortexSplash(uv.u, uv.v, 0.9);
      prevUv = uv;
    }

    function onPointerMove(clientX, clientY, canvas, camera) {
      if (!params.enabled) {
        prevUv = null;
        return;
      }
      const uv = screenToSkyUv(clientX, clientY, canvas, camera);
      if (!uv) return;
      if (!prevUv) {
        addVortexSplash(uv.u, uv.v, 0.7);
        prevUv = uv;
        return;
      }

      let du = uv.u - prevUv.u;
      if (du > 0.5) du -= 1.0;
      else if (du < -0.5) du += 1.0;
      const dv = uv.v - prevUv.v;

      const distCells = Math.hypot(du * gridW, dv * gridH);
      if (distCells > 0.02) {
        const steps = Math.max(1, Math.min(8, Math.ceil(distCells * 0.75)));
        const fx = du * uv.cosPhi * 42.0;
        const fy = dv * 42.0;
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          const su = ((prevUv.u + du * t) % 1.0 + 1.0) % 1.0;
          const sv = clamp(prevUv.v + dv * t, 0.0, 1.0);
          addForceAtUv(su, sv, fx / steps, fy / steps);
        }
      }
      prevUv = uv;
    }

    function onPointerUp() {
      prevUv = null;
    }

    function pulse() {
      if (!params.enabled) return;
      for (let k = 0; k < 5; k++) {
        const ru = Math.random();
        const rv = 0.2 + Math.random() * 0.6;
        const fx = (Math.random() * 2.0 - 1.0) * 1.6;
        const fy = (Math.random() * 2.0 - 1.0) * 1.1;
        addForceAtUv(ru, rv, fx, fy);
      }
    }

    function reset() {
      zeroFields();
      hasMotion = false;
      neutralSent = false;
      syncToRenderer(params.enabled ? params.distortionScale : 0.0, params.enabled ? params.curlIntensity : 0.0);
      neutralSent = true;
    }

    function setResolution(resKey) {
      const norm = normalizeResolution(String(resKey || "128x64"));
      params.resolution = norm;
      allocateGrid(norm);
      syncToRenderer(params.enabled ? params.distortionScale : 0.0, params.enabled ? params.curlIntensity : 0.0);
      neutralSent = true;
      saveStoredParams(params);
    }

    function setParam(key, value) {
      if (key === "resolution") {
        setResolution(value);
        return;
      }
      if (key === "enabled") {
        params.enabled = Boolean(value);
        if (!params.enabled) {
          zeroFields();
          hasMotion = false;
          syncToRenderer(0.0, 0.0);
          neutralSent = true;
        } else {
          neutralSent = false;
          syncToRenderer(params.distortionScale, params.curlIntensity);
        }
      } else if (key === "useCloudBw") {
        params.useCloudBw = Boolean(value);
      } else if (key === "autoTurbulence") {
        params.autoTurbulence = Boolean(value);
        if (params.autoTurbulence) {
          hasMotion = true;
          neutralSent = false;
        }
      } else if (key === "viscosityDamping") {
        params.viscosityDamping = clamp(Number(value) || DEFAULT_PARAMS.viscosityDamping, 0.9, 0.999);
      } else if (key === "returnSpeed") {
        params.returnSpeed = clamp(Number(value) || DEFAULT_PARAMS.returnSpeed, 0.002, 0.08);
      } else if (key === "distortionScale") {
        params.distortionScale = clamp(Number(value) || DEFAULT_PARAMS.distortionScale, 0.005, 0.35);
        syncToRenderer(params.enabled ? params.distortionScale : 0.0, params.enabled ? params.curlIntensity : 0.0);
      } else if (key === "forcePower") {
        params.forcePower = clamp(Number(value) || DEFAULT_PARAMS.forcePower, 0.2, 5.0);
      } else if (key === "brushRadius") {
        params.brushRadius = Math.round(clamp(Number(value) || DEFAULT_PARAMS.brushRadius, 1, 14));
      } else if (key === "curlIntensity") {
        params.curlIntensity = clamp(Number.isFinite(Number(value)) ? Number(value) : DEFAULT_PARAMS.curlIntensity, 0.0, 1.5);
        syncToRenderer(params.enabled ? params.distortionScale : 0.0, params.enabled ? params.curlIntensity : 0.0);
      } else if (key === "solverIterations") {
        params.solverIterations = Math.round(clamp(Number(value) || DEFAULT_PARAMS.solverIterations, 2, 14));
      } else if (key === "turbulenceSpeed") {
        params.turbulenceSpeed = clamp(Number(value) || DEFAULT_PARAMS.turbulenceSpeed, 0.2, 3.0);
      }
      saveStoredParams(params);
    }

    allocateGrid(params.resolution);
    syncToRenderer(params.enabled ? params.distortionScale : 0.0, params.enabled ? params.curlIntensity : 0.0);
    neutralSent = true;

    return {
      params,
      step,
      reset,
      pulse,
      setParam,
      setResolution,
      getCloudBwCanvas,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      syncToRenderer
    };
  };
})();
