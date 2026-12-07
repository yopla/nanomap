// Moteur de simulation fluide « brumePatch 360 » (Navier-Stokes advection directe RGBA).
// Fidèle à FluidFloorLayer / FluidRing (patch-319b) : advection des couleurs + vitesse + projection + régénération.
(function () {
  const STORAGE_KEY = "h2_brumepatch360_params_v1";

  const RESOLUTIONS = {
    "128x64": { w: 128, h: 64 },
    "256x128": { w: 256, h: 128 },
    "512x256": { w: 512, h: 256 }
  };

  const DEFAULT_PARAMS = {
    enabled: false,
    resolution: "256x128",
    viscosityDamping: 0.990,
    returnSpeed: 0.010,
    forcePower: 5.0,
    brushRadius: 7,
    vorticity: 0.25,
    solverIterations: 8,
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

  function normalizeResolution(resKey) {
    return Object.prototype.hasOwnProperty.call(RESOLUTIONS, resKey) ? resKey : "256x128";
  }

  window.createH2BrumePatch = function createH2BrumePatch(renderer, opts) {
    const configObj = opts && typeof opts === "object" ? opts : {};
    const initialCfg = configObj.initialCfg && typeof configObj.initialCfg === "object" ? configObj.initialCfg : {};
    const onRestoreHdSky = typeof configObj.onRestoreHdSky === "function" ? configObj.onRestoreHdSky : null;

    const stored = loadStoredParams();
    const params = Object.assign({}, DEFAULT_PARAMS, initialCfg, stored);
    params.resolution = normalizeResolution(String(params.resolution || "256x128"));
    params.enabled = Boolean(initialCfg.enabled);
    params.autoTurbulence = Boolean(params.autoTurbulence);
    params.viscosityDamping = clamp(Number(params.viscosityDamping) || DEFAULT_PARAMS.viscosityDamping, 0.9, 0.999);
    params.returnSpeed = clamp(Number(params.returnSpeed) || DEFAULT_PARAMS.returnSpeed, 0.001, 0.06);
    params.forcePower = clamp(Number(params.forcePower) || DEFAULT_PARAMS.forcePower, 0.5, 12.0);
    params.brushRadius = Math.round(clamp(Number(params.brushRadius) || DEFAULT_PARAMS.brushRadius, 2, 20));
    params.vorticity = clamp(Number.isFinite(Number(params.vorticity)) ? Number(params.vorticity) : DEFAULT_PARAMS.vorticity, 0.0, 1.5);
    params.solverIterations = Math.round(clamp(Number(params.solverIterations) || DEFAULT_PARAMS.solverIterations, 2, 16));
    params.turbulenceSpeed = clamp(Number(params.turbulenceSpeed) || DEFAULT_PARAMS.turbulenceSpeed, 0.2, 3.0);

    let gridW = 256;
    let gridH = 128;
    let totalCells = gridW * gridH;

    let vx = null;
    let vy = null;
    let vxPrev = null;
    let vyPrev = null;

    let r = null;
    let g = null;
    let b = null;
    let a = null;
    let rPrev = null;
    let gPrev = null;
    let bPrev = null;
    let aPrev = null;

    let initR = null;
    let initG = null;
    let initB = null;
    let initA = null;

    let div = null;
    let p = null;
    let curlTmp = null;
    let rgbaOut = null;

    let sampleCanvas = null;
    let sampleCtx = null;
    let lastSource = null;

    let simTime = 0.0;
    let hasMotion = false;
    let usingFluidTex = false;
    let prevGridPos = null;

    function allocateGrid(resKey) {
      const norm = normalizeResolution(resKey);
      const spec = RESOLUTIONS[norm];
      gridW = spec.w;
      gridH = spec.h;
      totalCells = gridW * gridH;

      vx = new Float32Array(totalCells);
      vy = new Float32Array(totalCells);
      vxPrev = new Float32Array(totalCells);
      vyPrev = new Float32Array(totalCells);

      r = new Float32Array(totalCells);
      g = new Float32Array(totalCells);
      b = new Float32Array(totalCells);
      a = new Float32Array(totalCells);
      rPrev = new Float32Array(totalCells);
      gPrev = new Float32Array(totalCells);
      bPrev = new Float32Array(totalCells);
      aPrev = new Float32Array(totalCells);

      initR = new Float32Array(totalCells);
      initG = new Float32Array(totalCells);
      initB = new Float32Array(totalCells);
      initA = new Float32Array(totalCells);

      div = new Float32Array(totalCells);
      p = new Float32Array(totalCells);
      curlTmp = new Float32Array(totalCells);
      rgbaOut = new Uint8Array(totalCells * 4);

      for (let i = 0; i < totalCells; i++) {
        initR[i] = 20;
        initG[i] = 28;
        initB[i] = 42;
        initA[i] = 255;
        r[i] = 20;
        g[i] = 28;
        b[i] = 42;
        a[i] = 255;
      }

      hasMotion = false;
      usingFluidTex = false;
    }

    function resetToSourceColors() {
      vx.fill(0.0);
      vy.fill(0.0);
      vxPrev.fill(0.0);
      vyPrev.fill(0.0);
      r.set(initR);
      g.set(initG);
      b.set(initB);
      a.set(initA);
      hasMotion = false;
      if (usingFluidTex) {
        usingFluidTex = false;
        if (onRestoreHdSky) onRestoreHdSky();
      }
    }

    function setSourceImage(imgOrCanvas, resetFluid) {
      if (!imgOrCanvas) return;
      lastSource = imgOrCanvas;
      if (typeof document === "undefined") return;
      if (!sampleCanvas) {
        sampleCanvas = document.createElement("canvas");
      }
      if (sampleCanvas.width !== gridW || sampleCanvas.height !== gridH) {
        sampleCanvas.width = gridW;
        sampleCanvas.height = gridH;
        sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      }
      if (!sampleCtx) {
        sampleCtx = sampleCanvas.getContext("2d", { willReadFrequently: true });
      }
      if (!sampleCtx) return;

      let pixels = null;
      try {
        sampleCtx.clearRect(0, 0, gridW, gridH);
        sampleCtx.drawImage(imgOrCanvas, 0, 0, gridW, gridH);
        pixels = sampleCtx.getImageData(0, 0, gridW, gridH).data;
      } catch (_) {
        return;
      }
      for (let i = 0; i < totalCells; i++) {
        const off = i * 4;
        initR[i] = pixels[off];
        initG[i] = pixels[off + 1];
        initB[i] = pixels[off + 2];
        initA[i] = pixels[off + 3];
      }
      if (!hasMotion || resetFluid) {
        resetToSourceColors();
      }
    }

    function setSourcePixels(rgbaPixels, w, h, resetFluid) {
      if (!rgbaPixels || w !== gridW || h !== gridH) return;
      for (let i = 0; i < totalCells; i++) {
        const off = i * 4;
        initR[i] = rgbaPixels[off];
        initG[i] = rgbaPixels[off + 1];
        initB[i] = rgbaPixels[off + 2];
        initA[i] = rgbaPixels[off + 3];
      }
      if (!hasMotion || resetFluid) {
        resetToSourceColors();
      }
    }

    function addGridForce(cx, cy, fx, fy, radius) {
      const rPx = Math.max(2, Math.round(radius || params.brushRadius));
      const rSq = rPx * rPx;
      const icx = Math.round(cx);
      const icy = Math.round(cy);

      for (let dy = -rPx; dy <= rPx; dy++) {
        const y = icy + dy;
        if (y < 0 || y >= gridH) continue;
        const row = y * gridW;
        for (let dx = -rPx; dx <= rPx; dx++) {
          const distSq = dx * dx + dy * dy;
          if (distSq <= rSq) {
            let x = (icx + dx) % gridW;
            if (x < 0) x += gridW;
            const dist = Math.sqrt(distSq);
            const falloff = 1.0 - dist / rPx;
            const idx = row + x;
            vx[idx] = clamp(vx[idx] + fx * falloff, -18.0, 18.0);
            vy[idx] = clamp(vy[idx] + fy * falloff, -18.0, 18.0);
          }
        }
      }
      hasMotion = true;
    }

    function addVortexSplash(cx, cy, strength) {
      const rPx = Math.max(3, Math.round(params.brushRadius * 1.6));
      const icx = Math.round(cx);
      const icy = Math.round(cy);
      const str = typeof strength === "number" ? strength : 0.85;

      for (let dy = -rPx; dy <= rPx; dy++) {
        const y = icy + dy;
        if (y < 1 || y >= gridH - 1) continue;
        const row = y * gridW;
        for (let dx = -rPx; dx <= rPx; dx++) {
          const dist = Math.hypot(dx, dy);
          if (dist > 0.25 && dist <= rPx) {
            let x = (icx + dx) % gridW;
            if (x < 0) x += gridW;
            const falloff = Math.sin((dist / rPx) * Math.PI) * str * (params.forcePower * 0.28);
            const idx = row + x;
            vx[idx] = clamp(vx[idx] + (-dy / dist) * falloff, -18.0, 18.0);
            vy[idx] = clamp(vy[idx] + (dx / dist) * falloff, -18.0, 18.0);
          }
        }
      }
      hasMotion = true;
    }

    function applyVorticityConfinement(dtScale) {
      const eps = params.vorticity;
      if (eps <= 0.001) return;
      const wMinus1 = gridW - 1;
      const hMinus1 = gridH - 1;

      for (let j = 0; j < gridH; j++) {
        const row = j * gridW;
        const rowUp = (j > 0 ? j - 1 : 0) * gridW;
        const rowDn = (j < hMinus1 ? j + 1 : hMinus1) * gridW;
        for (let i = 0; i < gridW; i++) {
          const iL = i > 0 ? i - 1 : wMinus1;
          const iR = i < wMinus1 ? i + 1 : 0;
          const dvDx = (vy[row + iR] - vy[row + iL]) * 0.5;
          const duDy = (vx[rowDn + i] - vx[rowUp + i]) * 0.5;
          curlTmp[row + i] = dvDx - duDy;
        }
      }

      const scale = eps * 0.035 * dtScale;
      for (let j = 1; j < hMinus1; j++) {
        const row = j * gridW;
        const rowUp = (j - 1) * gridW;
        const rowDn = (j + 1) * gridW;
        for (let i = 0; i < gridW; i++) {
          const c = curlTmp[row + i];
          if (c > -0.005 && c < 0.005) continue;
          const iL = i > 0 ? i - 1 : wMinus1;
          const iR = i < wMinus1 ? i + 1 : 0;
          const dwDx = (Math.abs(curlTmp[row + iR]) - Math.abs(curlTmp[row + iL])) * 0.5;
          const dwDy = (Math.abs(curlTmp[rowDn + i]) - Math.abs(curlTmp[rowUp + i])) * 0.5;
          const len = Math.hypot(dwDx, dwDy);
          if (len > 1e-5) {
            const nx = dwDx / len;
            const ny = dwDy / len;
            const idx = row + i;
            vx[idx] = clamp(vx[idx] + ny * c * scale, -18.0, 18.0);
            vy[idx] = clamp(vy[idx] - nx * c * scale, -18.0, 18.0);
          }
        }
      }
    }

    function advect(dtScale) {
      let tmp = vx; vx = vxPrev; vxPrev = tmp;
      tmp = vy; vy = vyPrev; vyPrev = tmp;
      tmp = r; r = rPrev; rPrev = tmp;
      tmp = g; g = gPrev; gPrev = tmp;
      tmp = b; b = bPrev; bPrev = tmp;
      tmp = a; a = aPrev; aPrev = tmp;

      const damp = Math.pow(clamp(params.viscosityDamping, 0.85, 0.999), dtScale);
      const hMax = gridH - 1.001;
      const wFloat = gridW;

      for (let j = 0; j < gridH; j++) {
        const row = j * gridW;
        for (let i = 0; i < gridW; i++) {
          const idx = row + i;
          let px = i - vxPrev[idx] * dtScale;
          let py = j - vyPrev[idx] * dtScale;

          if (px < 0.0) {
            px = (px % wFloat) + wFloat;
            if (px >= wFloat) px -= wFloat;
          } else if (px >= wFloat) {
            px = px % wFloat;
          }
          if (py < 0.0) py = 0.0;
          else if (py > hMax) py = hMax;

          const x0 = px | 0;
          const x1 = x0 + 1 < gridW ? x0 + 1 : 0;
          const y0 = py | 0;
          const y1 = y0 + 1;
          const dx = px - x0;
          const dy = py - y0;
          const ox = 1.0 - dx;
          const oy = 1.0 - dy;

          const w00 = ox * oy;
          const w10 = dx * oy;
          const w01 = ox * dy;
          const w11 = dx * dy;

          const row0 = y0 * gridW;
          const row1 = y1 * gridW;
          const i00 = row0 + x0;
          const i10 = row0 + x1;
          const i01 = row1 + x0;
          const i11 = row1 + x1;

          vx[idx] = (w00 * vxPrev[i00] + w10 * vxPrev[i10] + w01 * vxPrev[i01] + w11 * vxPrev[i11]) * damp;
          vy[idx] = (w00 * vyPrev[i00] + w10 * vyPrev[i10] + w01 * vyPrev[i01] + w11 * vyPrev[i11]) * damp;

          r[idx] = w00 * rPrev[i00] + w10 * rPrev[i10] + w01 * rPrev[i01] + w11 * rPrev[i11];
          g[idx] = w00 * gPrev[i00] + w10 * gPrev[i10] + w01 * gPrev[i01] + w11 * gPrev[i11];
          b[idx] = w00 * bPrev[i00] + w10 * bPrev[i10] + w01 * bPrev[i01] + w11 * bPrev[i11];
          a[idx] = w00 * aPrev[i00] + w10 * aPrev[i10] + w01 * aPrev[i01] + w11 * aPrev[i11];
        }
      }
    }

    function project() {
      const wMinus1 = gridW - 1;
      const hMinus1 = gridH - 1;

      for (let j = 0; j < gridH; j++) {
        const row = j * gridW;
        const rowUp = (j > 0 ? j - 1 : 0) * gridW;
        const rowDn = (j < hMinus1 ? j + 1 : hMinus1) * gridW;
        const atTop = j === 0;
        const atBot = j === hMinus1;
        for (let i = 0; i < gridW; i++) {
          const iL = i > 0 ? i - 1 : wMinus1;
          const iR = i < wMinus1 ? i + 1 : 0;
          const vT = atTop ? 0.0 : vy[rowUp + i];
          const vB = atBot ? 0.0 : vy[rowDn + i];
          const idx = row + i;
          div[idx] = -0.5 * (vx[row + iR] - vx[row + iL] + vB - vT);
          p[idx] = 0.0;
        }
      }

      const iters = Math.round(clamp(params.solverIterations, 2, 16));
      for (let k = 0; k < iters; k++) {
        for (let j = 0; j < gridH; j++) {
          const row = j * gridW;
          const rowUp = (j > 0 ? j - 1 : 0) * gridW;
          const rowDn = (j < hMinus1 ? j + 1 : hMinus1) * gridW;
          for (let i = 0; i < gridW; i++) {
            const iL = i > 0 ? i - 1 : wMinus1;
            const iR = i < wMinus1 ? i + 1 : 0;
            const idx = row + i;
            p[idx] = (div[idx] + p[row + iL] + p[row + iR] + p[rowUp + i] + p[rowDn + i]) * 0.25;
          }
        }
      }

      for (let j = 0; j < gridH; j++) {
        const row = j * gridW;
        const rowUp = (j > 0 ? j - 1 : 0) * gridW;
        const rowDn = (j < hMinus1 ? j + 1 : hMinus1) * gridW;
        const atPole = j === 0 || j === hMinus1;
        for (let i = 0; i < gridW; i++) {
          const iL = i > 0 ? i - 1 : wMinus1;
          const iR = i < wMinus1 ? i + 1 : 0;
          const idx = row + i;
          vx[idx] = clamp(vx[idx] - 0.5 * (p[row + iR] - p[row + iL]), -18.0, 18.0);
          vy[idx] = atPole ? 0.0 : clamp(vy[idx] - 0.5 * (p[rowDn + i] - p[rowUp + i]), -18.0, 18.0);
        }
      }
    }

    function regenerateAndPack(dtScale) {
      const rate = 1.0 - Math.pow(1.0 - clamp(params.returnSpeed, 0.001, 0.08), dtScale);
      let maxVel = 0.0;
      let maxColorDiff = 0.0;

      for (let i = 0; i < totalCells; i++) {
        const dr = initR[i] - r[i];
        const dg = initG[i] - g[i];
        const db = initB[i] - b[i];
        const da = initA[i] - a[i];

        const nr = r[i] + dr * rate;
        const ng = g[i] + dg * rate;
        const nb = b[i] + db * rate;
        const na = a[i] + da * rate;

        r[i] = nr;
        g[i] = ng;
        b[i] = nb;
        a[i] = na;

        const off = i * 4;
        rgbaOut[off] = nr <= 0 ? 0 : (nr >= 255 ? 255 : (nr + 0.5) | 0);
        rgbaOut[off + 1] = ng <= 0 ? 0 : (ng >= 255 ? 255 : (ng + 0.5) | 0);
        rgbaOut[off + 2] = nb <= 0 ? 0 : (nb >= 255 ? 255 : (nb + 0.5) | 0);
        rgbaOut[off + 3] = na <= 0 ? 0 : (na >= 255 ? 255 : (na + 0.5) | 0);

        const avx = Math.abs(vx[i]);
        const avy = Math.abs(vy[i]);
        if (avx > maxVel) maxVel = avx;
        if (avy > maxVel) maxVel = avy;

        const cDiff = Math.max(Math.abs(dr), Math.abs(dg), Math.abs(db), Math.abs(da));
        if (cDiff > maxColorDiff) maxColorDiff = cDiff;
      }

      return { maxVel, maxColorDiff };
    }

    function applyAutoTurbulence(dtScale) {
      const t = simTime * params.turbulenceSpeed * 1.25;
      const cx = (Math.sin(t * 0.55) * 0.5 + 0.5) * (gridW - 1);
      const cy = (Math.cos(t * 0.72) * 0.34 + 0.5) * (gridH - 1);
      const fx = Math.cos(t * 1.1) * params.forcePower * 0.45 * dtScale;
      const fy = Math.sin(t * 0.85) * params.forcePower * 0.45 * dtScale;
      addGridForce(cx, cy, fx, fy, params.brushRadius);
    }

    function step(rawDt) {
      if (!params.enabled) {
        if (usingFluidTex) {
          resetToSourceColors();
        }
        return;
      }

      if (!params.autoTurbulence && !hasMotion) {
        return;
      }

      const dt = clamp(Number(rawDt) || 0.016, 0.001, 0.05);
      const dtScale = clamp(dt * 60.0, 0.06, 2.5);
      simTime += dt;

      if (params.autoTurbulence) {
        applyAutoTurbulence(dtScale);
      }

      applyVorticityConfinement(dtScale);
      advect(dtScale);
      project();
      const stats = regenerateAndPack(dtScale);

      if (!params.autoTurbulence && stats.maxVel < 0.008 && stats.maxColorDiff < 0.6) {
        resetToSourceColors();
        return;
      }

      if (renderer && typeof renderer.setSkyTextureBytes === "function") {
        renderer.setSkyTextureBytes(gridW, gridH, rgbaOut);
        usingFluidTex = true;
      }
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
        cosPhi: Math.max(0.2, Math.cos(phi))
      };
    }

    function onPointerDown(clientX, clientY, canvas, camera) {
      if (!params.enabled) return;
      const uv = screenToSkyUv(clientX, clientY, canvas, camera);
      if (!uv) return;
      const gx = uv.u * gridW;
      const gy = uv.v * gridH;
      addVortexSplash(gx, gy, 0.9);
      prevGridPos = { gx, gy, cosPhi: uv.cosPhi };
    }

    function onPointerMove(clientX, clientY, canvas, camera) {
      if (!params.enabled) {
        prevGridPos = null;
        return;
      }
      const uv = screenToSkyUv(clientX, clientY, canvas, camera);
      if (!uv) return;
      const gx = uv.u * gridW;
      const gy = uv.v * gridH;

      if (!prevGridPos) {
        addVortexSplash(gx, gy, 0.7);
        prevGridPos = { gx, gy, cosPhi: uv.cosPhi };
        return;
      }

      let dx = gx - prevGridPos.gx;
      if (dx > gridW * 0.5) dx -= gridW;
      else if (dx < -gridW * 0.5) dx += gridW;
      const dy = gy - prevGridPos.gy;

      const dist = Math.hypot(dx, dy);
      if (dist > 0.05) {
        const steps = Math.max(1, Math.min(10, Math.ceil(dist * 0.5)));
        const forceScale = params.forcePower * 0.42;
        const fx = clamp(dx * uv.cosPhi * forceScale, -14.0, 14.0);
        const fy = clamp(dy * forceScale, -14.0, 14.0);
        for (let s = 1; s <= steps; s++) {
          const t = s / steps;
          let sx = (prevGridPos.gx + dx * t) % gridW;
          if (sx < 0) sx += gridW;
          const sy = clamp(prevGridPos.gy + dy * t, 0.0, gridH - 1.0);
          addGridForce(sx, sy, fx / steps, fy / steps, params.brushRadius);
        }
      }
      prevGridPos = { gx, gy, cosPhi: uv.cosPhi };
    }

    function onPointerUp() {
      prevGridPos = null;
    }

    function pulse() {
      if (!params.enabled) return;
      for (let k = 0; k < 6; k++) {
        const cx = Math.random() * (gridW - 1);
        const cy = (0.18 + Math.random() * 0.64) * (gridH - 1);
        const fx = (Math.random() * 2.0 - 1.0) * params.forcePower * 1.4;
        const fy = (Math.random() * 2.0 - 1.0) * params.forcePower * 1.1;
        addGridForce(cx, cy, fx, fy, Math.round(params.brushRadius * 1.3));
      }
    }

    function reset() {
      resetToSourceColors();
    }

    function setResolution(resKey) {
      const norm = normalizeResolution(String(resKey || "256x128"));
      params.resolution = norm;
      allocateGrid(norm);
      if (lastSource) setSourceImage(lastSource, true);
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
          resetToSourceColors();
        } else if (params.autoTurbulence) {
          hasMotion = true;
        }
      } else if (key === "autoTurbulence") {
        params.autoTurbulence = Boolean(value);
        if (params.autoTurbulence && params.enabled) {
          hasMotion = true;
        }
      } else if (key === "viscosityDamping") {
        params.viscosityDamping = clamp(Number(value) || DEFAULT_PARAMS.viscosityDamping, 0.9, 0.999);
      } else if (key === "returnSpeed") {
        params.returnSpeed = clamp(Number(value) || DEFAULT_PARAMS.returnSpeed, 0.001, 0.06);
      } else if (key === "forcePower") {
        params.forcePower = clamp(Number(value) || DEFAULT_PARAMS.forcePower, 0.5, 12.0);
      } else if (key === "brushRadius") {
        params.brushRadius = Math.round(clamp(Number(value) || DEFAULT_PARAMS.brushRadius, 2, 20));
      } else if (key === "vorticity") {
        params.vorticity = clamp(Number.isFinite(Number(value)) ? Number(value) : DEFAULT_PARAMS.vorticity, 0.0, 1.5);
      } else if (key === "solverIterations") {
        params.solverIterations = Math.round(clamp(Number(value) || DEFAULT_PARAMS.solverIterations, 2, 16));
      } else if (key === "turbulenceSpeed") {
        params.turbulenceSpeed = clamp(Number(value) || DEFAULT_PARAMS.turbulenceSpeed, 0.2, 3.0);
      }
      saveStoredParams(params);
    }

    allocateGrid(params.resolution);

    return {
      params,
      get size() {
        return { w: gridW, h: gridH };
      },
      step,
      reset,
      pulse,
      setParam,
      setResolution,
      setSourceImage,
      setSourcePixels,
      onPointerDown,
      onPointerMove,
      onPointerUp
    };
  };
})();
