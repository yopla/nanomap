// Pass Collider (masque N&B maître Déplié uPack synchronisé 360° + dessin 3D + extraction contours).
(function () {
  const G = window.H2CreatureGeom;
  const PARAMS_STORAGE_KEY = "h2_collider_params_v1";
  const MASK_STORAGE_KEY = "h2_collider_mask_v1";

  const MASTER_W = 1256; // 5024 / 4
  const MASTER_H = 1328; // 5312 / 4

  const DEFAULT_PARAMS = {
    visible: false,
    opacity: 0.55,
    color: "#ff3b5c",
    editMode: false,
    tool: "brush",
    brushRadius: 0.12,
    extractSource: "auto",
    extractThreshold: 55,
    extractThickness: 2,
    ioFormat: "auto"
  };

  function getWallRects() {
    const src = (window.H2Room && Array.isArray(window.H2Room.UPACK_WALL_RECTS))
      ? window.H2Room.UPACK_WALL_RECTS
      : [
          { name: "FRONT", x: 0, y: 0, w: 2400, h: 1472 },
          { name: "BACK", x: 0, y: 1472, w: 2400, h: 1472 },
          { name: "COUR", x: 2400, y: 1008, w: 2624, h: 1072 },
          { name: "JAR", x: 2400, y: 3680, w: 2624, h: 784 },
          { name: "SOL", x: 0, y: 2944, w: 2400, h: 2368 },
          { name: "TOP_COUR", x: 2400, y: 0, w: 2624, h: 1008 },
          { name: "TOP_JAR", x: 2400, y: 2080, w: 2624, h: 1600 }
        ];
    return src.map((r) => ({
      name: r.name,
      x: (r.x / 4) | 0,
      y: (r.y / 4) | 0,
      w: (r.w / 4) | 0,
      h: (r.h / 4) | 0
    }));
  }

  function hexToRgb255(hex) {
    const rgb = G.hexToRgb01(hex);
    return [
      Math.round(rgb[0] * 255) & 255,
      Math.round(rgb[1] * 255) & 255,
      Math.round(rgb[2] * 255) & 255
    ];
  }

  window.createH2Collider = function createH2Collider(renderer, walls, deps) {
    const planes = G.buildRoomPlanes(walls);
    const rects = getWallRects();
    const getActiveWallSources = deps && typeof deps.getActiveWallSources === "function" ? deps.getActiveWallSources : null;
    const getActiveSkySource = deps && typeof deps.getActiveSkySource === "function" ? deps.getActiveSkySource : null;
    const showToast = deps && typeof deps.showToast === "function" ? deps.showToast : function () {};

    const stored = G.loadStored(PARAMS_STORAGE_KEY);
    const params = Object.assign({}, DEFAULT_PARAMS, stored);
    params.editMode = false; // Toujours démarrer hors mode dessin pour ne pas bloquer la caméra/action

    const mask = new Uint8Array(MASTER_W * MASTER_H);
    let solidCount = 0;
    let revision = 0;
    const changeListeners = [];
    let dragging = false;
    let lastHitPos = null;
    let saveTimer = null;

    function notifyChange() {
      for (let i = 0; i < changeListeners.length; i++) {
        try {
          changeListeners[i](revision, solidCount);
        } catch (_) {}
      }
    }

    const wallCanvases = [];
    const wallCtxs = [];
    const wallImageDatas = [];
    const dirtyWalls = new Array(rects.length).fill(false);
    let colorRgb = hexToRgb255(params.color);

    for (let i = 0; i < rects.length; i++) {
      const r = rects[i];
      const c = document.createElement("canvas");
      c.width = r.w;
      c.height = r.h;
      const ctx = c.getContext("2d");
      const imgData = ctx ? ctx.createImageData(r.w, r.h) : null;
      wallCanvases.push(c);
      wallCtxs.push(ctx);
      wallImageDatas.push(imgData);
    }

    function getSkyCenter() {
      const st = renderer && renderer.state;
      return st && Array.isArray(st.skyCenter) ? st.skyCenter : [0.0, 0.6, 0.0];
    }

    function getSkyYawDeg() {
      const st = renderer && renderer.state;
      return st && typeof st.skyYawDeg === "number" ? st.skyYawDeg : 0.0;
    }

    function syncRendererAlpha() {
      if (renderer && renderer.state) {
        renderer.state.passAlpha = params.visible ? G.clamp(Number(params.opacity) || 0.55, 0.0, 1.0) : 0.0;
      }
    }

    function recomputeSolidCount() {
      let cnt = 0;
      for (let i = 0; i < mask.length; i++) {
        if (mask[i] > 0) cnt++;
      }
      solidCount = cnt;
    }

    function markAllWallsDirty() {
      for (let i = 0; i < dirtyWalls.length; i++) dirtyWalls[i] = true;
    }

    function flushWallTextures(forceAll) {
      let uploaded = false;
      for (let i = 0; i < rects.length; i++) {
        if (!forceAll && !dirtyWalls[i]) continue;
        dirtyWalls[i] = false;
        const r = rects[i];
        const ctx = wallCtxs[i];
        const imgData = wallImageDatas[i];
        if (ctx && imgData) {
          const data = imgData.data;
          const cr = colorRgb[0];
          const cg = colorRgb[1];
          const cb = colorRgb[2];
          for (let ly = 0; ly < r.h; ly++) {
            const mRow = (r.y + ly) * MASTER_W + r.x;
            let dst = ly * r.w * 4;
            for (let lx = 0; lx < r.w; lx++) {
              const on = mask[mRow + lx] > 0;
              data[dst] = cr;
              data[dst + 1] = cg;
              data[dst + 2] = cb;
              data[dst + 3] = on ? 255 : 0;
              dst += 4;
            }
          }
          ctx.putImageData(imgData, 0, 0);
        }
        if (renderer && typeof renderer.setPassWallTextureSource === "function") {
          renderer.setPassWallTextureSource(i, wallCanvases[i]);
          uploaded = true;
        }
      }
      return uploaded;
    }

    function persistParams() {
      G.saveStored(PARAMS_STORAGE_KEY, {
        visible: Boolean(params.visible),
        opacity: params.opacity,
        color: params.color,
        tool: params.tool,
        brushRadius: params.brushRadius,
        extractSource: params.extractSource,
        extractThreshold: params.extractThreshold,
        extractThickness: params.extractThickness,
        ioFormat: params.ioFormat
      });
    }

    function scheduleMaskSave() {
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(() => {
        saveTimer = null;
        try {
          if (typeof localStorage === "undefined") return;
          if (solidCount === 0) {
            localStorage.removeItem(MASK_STORAGE_KEY);
            return;
          }
          const c = document.createElement("canvas");
          c.width = MASTER_W;
          c.height = MASTER_H;
          const ctx = c.getContext("2d");
          if (!ctx || typeof ctx.createImageData !== "function" || typeof c.toDataURL !== "function") return;
          const img = ctx.createImageData(MASTER_W, MASTER_H);
          const d = img.data;
          for (let i = 0; i < mask.length; i++) {
            const v = mask[i] > 0 ? 255 : 0;
            const o = i * 4;
            d[o] = v;
            d[o + 1] = v;
            d[o + 2] = v;
            d[o + 3] = 255;
          }
          ctx.putImageData(img, 0, 0);
          localStorage.setItem(MASK_STORAGE_KEY, c.toDataURL("image/png"));
        } catch (_) {}
      }, 450);
    }

    function restoreMaskFromStorage() {
      try {
        if (typeof localStorage === "undefined" || typeof Image === "undefined") return;
        const dataUrl = localStorage.getItem(MASK_STORAGE_KEY);
        if (!dataUrl) return;
        const img = new Image();
        img.onload = () => {
          try {
            const c = document.createElement("canvas");
            c.width = MASTER_W;
            c.height = MASTER_H;
            const ctx = c.getContext("2d");
            if (!ctx) return;
            ctx.drawImage(img, 0, 0, MASTER_W, MASTER_H);
            const raw = ctx.getImageData(0, 0, MASTER_W, MASTER_H).data;
            let cnt = 0;
            for (let i = 0; i < mask.length; i++) {
              const v = raw[i * 4] > 128 ? 255 : 0;
              mask[i] = v;
              if (v) cnt++;
            }
            solidCount = cnt;
            revision++;
            markAllWallsDirty();
            flushWallTextures(true);
            syncRendererAlpha();
            notifyChange();
          } catch (_) {}
        };
        img.src = dataUrl;
      } catch (_) {}
    }

    // --- Requêtes rapides ---
    function isWallAtWallUV(wallIdx, u, v) {
      if (solidCount <= 0) return false;
      const r = rects[wallIdx];
      if (!r) return false;
      const cu = G.clamp(u, 0.0, 1.0);
      const cv = G.clamp(v, 0.0, 1.0);
      const lx = Math.min(r.w - 1, Math.max(0, Math.floor(cu * r.w)));
      const ly = Math.min(r.h - 1, Math.max(0, Math.floor(cv * r.h)));
      return mask[(r.y + ly) * MASTER_W + (r.x + lx)] > 0;
    }

    function isWallAtRoomPos(pos, wallIdx) {
      if (solidCount <= 0) return false;
      const pl = planes[wallIdx];
      if (!pl) return false;
      const uv = G.pointToWallUV(pos, pl, true);
      return isWallAtWallUV(wallIdx, uv.u, uv.v);
    }

    function isWallAtWorldDir(worldDir) {
      if (solidCount <= 0) return false;
      const hit = G.rayRoomDistance(getSkyCenter(), worldDir, planes);
      if (!hit.hit) return false;
      return isWallAtWallUV(hit.wallIdx, hit.u, hit.v);
    }

    function isWallAtSkyDir(localDir, yawDeg) {
      if (solidCount <= 0) return false;
      const yDeg = typeof yawDeg === "number" ? yawDeg : getSkyYawDeg();
      const worldDir = G.skyLocalToWorldDir(localDir, yDeg);
      return isWallAtWorldDir(worldDir);
    }

    function samplePoint(isSky, pos, wallIdx, uVec, yawDeg) {
      if (solidCount <= 0) return false;
      if (isSky) {
        return isWallAtSkyDir(uVec || G.vNorm(pos), yawDeg);
      }
      return isWallAtRoomPos(pos, wallIdx);
    }

    // --- Peinture 3D ---
    function paintAtPoint3D(hitPos, radiusMeters, isErase) {
      const r = G.clamp(Number(radiusMeters) || 0.12, 0.02, 0.6);
      const rSq = r * r;
      const val = isErase ? 0 : 255;
      let changed = 0;

      for (let i = 0; i < planes.length; i++) {
        const pl = planes[i];
        const rect = rects[i];
        if (!pl || !rect) continue;
        const dPlane = G.vDot(pl.normal, [
          hitPos[0] - pl.p0[0],
          hitPos[1] - pl.p0[1],
          hitPos[2] - pl.p0[2]
        ]);
        if (Math.abs(dPlane) > r) continue;

        const uv = G.pointToWallUV(hitPos, pl, false);
        const radU = pl.lenU > 1e-4 ? r / pl.lenU : 1.0;
        const radV = pl.lenV > 1e-4 ? r / pl.lenV : 1.0;
        if (uv.u < -radU || uv.u > 1.0 + radU || uv.v < -radV || uv.v > 1.0 + radV) continue;

        const x0 = Math.max(0, Math.floor((uv.u - radU) * rect.w));
        const x1 = Math.min(rect.w - 1, Math.ceil((uv.u + radU) * rect.w));
        const y0 = Math.max(0, Math.floor((uv.v - radV) * rect.h));
        const y1 = Math.min(rect.h - 1, Math.ceil((uv.v + radV) * rect.h));

        const p0x = pl.p0[0], p0y = pl.p0[1], p0z = pl.p0[2];
        const ux = pl.edgeU[0], uy = pl.edgeU[1], uz = pl.edgeU[2];
        const vx = pl.edgeV[0], vy = pl.edgeV[1], vz = pl.edgeV[2];
        const hx = hitPos[0], hy = hitPos[1], hz = hitPos[2];
        const invW = 1.0 / rect.w;
        const invH = 1.0 / rect.h;
        let wallModified = false;

        for (let ly = y0; ly <= y1; ly++) {
          const fv = (ly + 0.5) * invH;
          const bx = p0x + vx * fv;
          const by = p0y + vy * fv;
          const bz = p0z + vz * fv;
          const mRow = (rect.y + ly) * MASTER_W + rect.x;
          for (let lx = x0; lx <= x1; lx++) {
            const fu = (lx + 0.5) * invW;
            const px = bx + ux * fu - hx;
            const py = by + uy * fu - hy;
            const pz = bz + uz * fu - hz;
            if (px * px + py * py + pz * pz <= rSq) {
              const idx = mRow + lx;
              if (mask[idx] !== val) {
                if (val > 0 && mask[idx] === 0) solidCount++;
                else if (val === 0 && mask[idx] > 0) solidCount--;
                mask[idx] = val;
                wallModified = true;
                changed++;
              }
            }
          }
        }
        if (wallModified) {
          dirtyWalls[i] = true;
        }
      }

      if (changed > 0) {
        revision++;
        notifyChange();
      }
      return changed;
    }

    function paintSegment3D(a, b) {
      const isErase = params.tool === "erase";
      const r = params.brushRadius;
      const dist = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const stepDist = Math.max(0.015, r * 0.35);
      const steps = Math.max(1, Math.min(48, Math.ceil(dist / stepDist)));
      let total = 0;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const pt = [
          a[0] + (b[0] - a[0]) * t,
          a[1] + (b[1] - a[1]) * t,
          a[2] + (b[2] - a[2]) * t
        ];
        total += paintAtPoint3D(pt, r, isErase);
      }
      return total;
    }

    function hitRoomFromPointer(clientX, clientY, canvas, camera) {
      const ray = G.rayFromClient(clientX, clientY, canvas, camera);
      if (!ray) return null;
      const hit = G.rayRoomDistance(ray.origin, ray.dir, planes);
      if (!hit.hit) return null;
      return G.clampInsidePlanes(hit.point, planes);
    }

    function onPointerDown(clientX, clientY, canvas, camera) {
      if (!params.editMode) return false;
      const pt = hitRoomFromPointer(clientX, clientY, canvas, camera);
      if (!pt) return true;
      dragging = true;
      lastHitPos = pt;
      if (!params.visible) {
        params.visible = true;
        syncRendererAlpha();
      }
      paintAtPoint3D(pt, params.brushRadius, params.tool === "erase");
      return true;
    }

    function onPointerMove(clientX, clientY, canvas, camera) {
      if (!params.editMode || !dragging) return false;
      const pt = hitRoomFromPointer(clientX, clientY, canvas, camera);
      if (!pt) return true;
      if (lastHitPos) {
        paintSegment3D(lastHitPos, pt);
      } else {
        paintAtPoint3D(pt, params.brushRadius, params.tool === "erase");
      }
      lastHitPos = pt;
      return true;
    }

    function onPointerUp() {
      if (!dragging) return;
      dragging = false;
      lastHitPos = null;
      flushWallTextures(false);
      scheduleMaskSave();
    }

    function step() {
      flushWallTextures(false);
    }

    // --- Conversion 360° <-> Déplié ---
    function importFromSkyPixels(rgba, w, h, yawDeg, thresh) {
      const sc = getSkyCenter();
      const scx = sc[0], scy = sc[1], scz = sc[2];
      const yaw = ((typeof yawDeg === "number" ? yawDeg : getSkyYawDeg()) * Math.PI) / 180.0;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);
      const inv2Pi = 1.0 / (Math.PI * 2.0);
      const invPi = 1.0 / Math.PI;
      const cut = typeof thresh === "number" ? thresh : 128;

      let cnt = 0;
      for (let i = 0; i < rects.length; i++) {
        const pl = planes[i];
        const rect = rects[i];
        if (!pl || !rect) continue;
        const p0x = pl.p0[0], p0y = pl.p0[1], p0z = pl.p0[2];
        const ux = pl.edgeU[0], uy = pl.edgeU[1], uz = pl.edgeU[2];
        const vx = pl.edgeV[0], vy = pl.edgeV[1], vz = pl.edgeV[2];
        const invW = 1.0 / rect.w;
        const invH = 1.0 / rect.h;

        for (let ly = 0; ly < rect.h; ly++) {
          const fv = (ly + 0.5) * invH;
          const bx = p0x + vx * fv - scx;
          const by = p0y + vy * fv - scy;
          const bz = p0z + vz * fv - scz;
          const mRow = (rect.y + ly) * MASTER_W + rect.x;
          for (let lx = 0; lx < rect.w; lx++) {
            const fu = (lx + 0.5) * invW;
            const dx = bx + ux * fu;
            const dy = by + uy * fu;
            const dz = bz + uz * fu;
            const len = Math.hypot(dx, dy, dz) || 1.0;
            const ndx = dx / len;
            const ndy = dy / len;
            const ndz = dz / len;

            // worldDirToSkyLocal
            const ldx = cosY * ndx - sinY * ndz;
            const ldy = ndy;
            const ldz = sinY * ndx + cosY * ndz;

            const theta = Math.atan2(ldx, -ldz);
            const phi = Math.asin(Math.max(-1.0, Math.min(1.0, ldy)));
            let u360 = theta * inv2Pi + 0.5;
            if (u360 < 0.0) u360 += 1.0;
            if (u360 >= 1.0) u360 -= 1.0;
            const v360 = Math.max(0.0, Math.min(1.0, 0.5 - phi * invPi));

            const sx = Math.min(w - 1, Math.max(0, (u360 * w) | 0));
            const sy = Math.min(h - 1, Math.max(0, (v360 * h) | 0));
            const pOff = (sy * w + sx) * 4;
            const lum = rgba[pOff] * 0.299 + rgba[pOff + 1] * 0.587 + rgba[pOff + 2] * 0.114;
            const on = lum > cut ? 255 : 0;
            mask[mRow + lx] = on;
            if (on) cnt++;
          }
        }
      }
      solidCount = cnt;
      revision++;
      markAllWallsDirty();
      flushWallTextures(true);
      scheduleMaskSave();
      notifyChange();
    }

    function exportToSkyCanvas(outW, outH) {
      const w = outW || 2048;
      const h = outH || 1024;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return canvas;
      const imgData = ctx.createImageData(w, h);
      const out = imgData.data;

      const sc = getSkyCenter();
      const scx = sc[0], scy = sc[1], scz = sc[2];
      const yaw = (getSkyYawDeg() * Math.PI) / 180.0;
      const cosY = Math.cos(yaw);
      const sinY = Math.sin(yaw);

      // Précalcul rapide des plans
      const nP = planes.length;
      const nx = new Float64Array(nP), ny = new Float64Array(nP), nz = new Float64Array(nP), pd = new Float64Array(nP);
      const p0x = new Float64Array(nP), p0y = new Float64Array(nP), p0z = new Float64Array(nP);
      const ux = new Float64Array(nP), uy = new Float64Array(nP), uz = new Float64Array(nP), iu2 = new Float64Array(nP);
      const vx = new Float64Array(nP), vy = new Float64Array(nP), vz = new Float64Array(nP), iv2 = new Float64Array(nP);
      const rx = new Int32Array(nP), ry = new Int32Array(nP), rw = new Int32Array(nP), rh = new Int32Array(nP);

      for (let i = 0; i < nP; i++) {
        const pl = planes[i];
        const r = rects[i];
        nx[i] = pl.normal[0]; ny[i] = pl.normal[1]; nz[i] = pl.normal[2];
        pd[i] = pl.d - (nx[i] * scx + ny[i] * scy + nz[i] * scz);
        p0x[i] = pl.p0[0]; p0y[i] = pl.p0[1]; p0z[i] = pl.p0[2];
        ux[i] = pl.edgeU[0]; uy[i] = pl.edgeU[1]; uz[i] = pl.edgeU[2]; iu2[i] = pl.invU2;
        vx[i] = pl.edgeV[0]; vy[i] = pl.edgeV[1]; vz[i] = pl.edgeV[2]; iv2[i] = pl.invV2;
        rx[i] = r.x; ry[i] = r.y; rw[i] = r.w; rh[i] = r.h;
      }

      const cosThetas = new Float64Array(w);
      const sinThetas = new Float64Array(w);
      for (let x = 0; x < w; x++) {
        const theta = ((x + 0.5) / w - 0.5) * Math.PI * 2.0;
        cosThetas[x] = Math.cos(theta);
        sinThetas[x] = Math.sin(theta);
      }

      for (let y = 0; y < h; y++) {
        const phi = (0.5 - (y + 0.5) / h) * Math.PI;
        const cosPhi = Math.cos(phi);
        const sinPhi = Math.sin(phi);
        const rowOff = y * w * 4;
        for (let x = 0; x < w; x++) {
          const ldx = cosPhi * sinThetas[x];
          const ldy = sinPhi;
          const ldz = -cosPhi * cosThetas[x];

          // skyLocalToWorldDir
          const dx = cosY * ldx + sinY * ldz;
          const dy = ldy;
          const dz = -sinY * ldx + cosY * ldz;

          let bestT = 1e9;
          let bestWall = -1;
          for (let i = 0; i < nP; i++) {
            const denom = nx[i] * dx + ny[i] * dy + nz[i] * dz;
            if (denom < -1e-6) {
              const t = pd[i] / denom;
              if (t > 1e-4 && t < bestT) {
                bestT = t;
                bestWall = i;
              }
            }
          }

          let val = 0;
          if (bestWall >= 0) {
            const px = scx + dx * bestT - p0x[bestWall];
            const py = scy + dy * bestT - p0y[bestWall];
            const pz = scz + dz * bestT - p0z[bestWall];
            let fu = (px * ux[bestWall] + py * uy[bestWall] + pz * uz[bestWall]) * iu2[bestWall];
            let fv = (px * vx[bestWall] + py * vy[bestWall] + pz * vz[bestWall]) * iv2[bestWall];
            if (fu < 0) fu = 0; else if (fu > 1) fu = 1;
            if (fv < 0) fv = 0; else if (fv > 1) fv = 1;
            const lx = Math.min(rw[bestWall] - 1, (fu * rw[bestWall]) | 0);
            const ly = Math.min(rh[bestWall] - 1, (fv * rh[bestWall]) | 0);
            if (mask[(ry[bestWall] + ly) * MASTER_W + (rx[bestWall] + lx)] > 0) {
              val = 255;
            }
          }
          const o = rowOff + x * 4;
          out[o] = val;
          out[o + 1] = val;
          out[o + 2] = val;
          out[o + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return canvas;
    }

    // --- Extraction auto (Sobel + dilatation) ---
    function sobelAndDilateBinary(rgba, w, h, threshold, thickness) {
      const gray = new Float32Array(w * h);
      for (let i = 0; i < gray.length; i++) {
        const o = i * 4;
        gray[i] = rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114;
      }
      const edges = new Uint8Array(w * h);
      const cut = Math.max(10, Number(threshold) || 55) * 2.0;
      for (let y = 1; y < h - 1; y++) {
        const r0 = (y - 1) * w;
        const r1 = y * w;
        const r2 = (y + 1) * w;
        for (let x = 1; x < w - 1; x++) {
          const tl = gray[r0 + x - 1], tc = gray[r0 + x], tr = gray[r0 + x + 1];
          const ml = gray[r1 + x - 1],                   mr = gray[r1 + x + 1];
          const bl = gray[r2 + x - 1], bc = gray[r2 + x], br = gray[r2 + x + 1];
          const gx = (tr + 2 * mr + br) - (tl + 2 * ml + bl);
          const gy = (bl + 2 * bc + br) - (tl + 2 * tc + tr);
          if (Math.abs(gx) + Math.abs(gy) >= cut) {
            edges[r1 + x] = 255;
          }
        }
      }
      const rad = Math.max(0, (Math.round(Number(thickness) || 2) - 1) | 0);
      if (rad <= 0) return edges;

      // Dilatation séparable rapide (H puis V)
      const tmp = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        const r = y * w;
        for (let x = 0; x < w; x++) {
          const x0 = Math.max(0, x - rad);
          const x1 = Math.min(w - 1, x + rad);
          let hit = 0;
          for (let k = x0; k <= x1; k++) {
            if (edges[r + k]) { hit = 255; break; }
          }
          tmp[r + x] = hit;
        }
      }
      const out = new Uint8Array(w * h);
      for (let y = 0; y < h; y++) {
        const y0 = Math.max(0, y - rad);
        const y1 = Math.min(h - 1, y + rad);
        const r = y * w;
        for (let x = 0; x < w; x++) {
          let hit = 0;
          for (let ky = y0; ky <= y1; ky++) {
            if (tmp[ky * w + x]) { hit = 255; break; }
          }
          out[r + x] = hit;
        }
      }
      return out;
    }

    function extractFromActiveTexture() {
      const st = (renderer && renderer.state) || {};
      let srcMode = params.extractSource || "auto";
      if (srcMode === "auto") {
        srcMode = (st.showSkySphere && st.skyAlpha > 0.15 && st.wallAlpha < 0.25) ? "sky" : "upack";
      }

      if (srcMode === "sky") {
        const skySrc = getActiveSkySource ? getActiveSkySource() : null;
        if (!skySrc) {
          showToast("Aucune texture 360° active à analyser.");
          return false;
        }
        const w = 1024;
        const h = 512;
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        const ctx = c.getContext("2d");
        if (!ctx) return false;
        ctx.drawImage(skySrc, 0, 0, w, h);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        const bin = sobelAndDilateBinary(rgba, w, h, params.extractThreshold, params.extractThickness);
        const edgeRgba = new Uint8ClampedArray(w * h * 4);
        for (let i = 0; i < bin.length; i++) {
          const v = bin[i];
          const o = i * 4;
          edgeRgba[o] = v;
          edgeRgba[o + 1] = v;
          edgeRgba[o + 2] = v;
          edgeRgba[o + 3] = 255;
        }
        importFromSkyPixels(edgeRgba, w, h, getSkyYawDeg(), 128);
      } else {
        const sources = getActiveWallSources ? getActiveWallSources() : null;
        if (!sources || !sources.length) {
          showToast("Aucune texture 7 murs active à analyser.");
          return false;
        }
        mask.fill(0);
        let cnt = 0;
        const tmpCanvas = document.createElement("canvas");
        const tmpCtx = tmpCanvas.getContext("2d");
        if (!tmpCtx) return false;

        for (let i = 0; i < rects.length; i++) {
          const src = sources[i];
          const r = rects[i];
          if (!src || !r) continue;
          tmpCanvas.width = r.w;
          tmpCanvas.height = r.h;
          tmpCtx.clearRect(0, 0, r.w, r.h);
          tmpCtx.drawImage(src, 0, 0, r.w, r.h);
          const rgba = tmpCtx.getImageData(0, 0, r.w, r.h).data;
          const bin = sobelAndDilateBinary(rgba, r.w, r.h, params.extractThreshold, params.extractThickness);
          for (let ly = 0; ly < r.h; ly++) {
            const mRow = (r.y + ly) * MASTER_W + r.x;
            const bRow = ly * r.w;
            for (let lx = 0; lx < r.w; lx++) {
              const v = bin[bRow + lx];
              mask[mRow + lx] = v;
              if (v) cnt++;
            }
          }
        }
        solidCount = cnt;
        revision++;
        markAllWallsDirty();
        flushWallTextures(true);
        scheduleMaskSave();
        notifyChange();
      }

      params.visible = true;
      syncRendererAlpha();
      persistParams();
      const pct = ((solidCount / mask.length) * 100).toFixed(1);
      showToast("Collider extrait (" + srcMode.toUpperCase() + ") : " + pct + "%");
      return true;
    }

    function loadFromFile(file) {
      if (!file) return Promise.resolve(false);
      return new Promise((resolve) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          const w = img.naturalWidth || img.width || 0;
          const h = img.naturalHeight || img.height || 0;
          if (!w || !h) {
            resolve(false);
            return;
          }
          let fmt = params.ioFormat || "auto";
          if (fmt === "auto") {
            fmt = (w / h) >= 1.65 ? "sky" : "upack";
          }

          if (fmt === "sky") {
            const sw = Math.min(2048, w);
            const sh = Math.min(1024, h);
            const c = document.createElement("canvas");
            c.width = sw;
            c.height = sh;
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, sw, sh);
              const rgba = ctx.getImageData(0, 0, sw, sh).data;
              importFromSkyPixels(rgba, sw, sh, getSkyYawDeg(), 128);
            }
          } else {
            const c = document.createElement("canvas");
            c.width = MASTER_W;
            c.height = MASTER_H;
            const ctx = c.getContext("2d");
            if (ctx) {
              ctx.drawImage(img, 0, 0, MASTER_W, MASTER_H);
              const rgba = ctx.getImageData(0, 0, MASTER_W, MASTER_H).data;
              let cnt = 0;
              for (let i = 0; i < mask.length; i++) {
                const o = i * 4;
                const lum = rgba[o] * 0.299 + rgba[o + 1] * 0.587 + rgba[o + 2] * 0.114;
                const on = lum > 128 ? 255 : 0;
                mask[i] = on;
                if (on) cnt++;
              }
              solidCount = cnt;
              revision++;
              markAllWallsDirty();
              flushWallTextures(true);
              scheduleMaskSave();
              notifyChange();
            }
          }

          params.visible = true;
          syncRendererAlpha();
          persistParams();
          showToast("Collider chargé (" + (fmt === "sky" ? "360°" : "Déplié") + ") : " + file.name);
          resolve(true);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          showToast("Impossible de lire l'image collider.");
          resolve(false);
        };
        img.src = url;
      });
    }

    function exportUpackCanvas() {
      const mCanvas = document.createElement("canvas");
      mCanvas.width = MASTER_W;
      mCanvas.height = MASTER_H;
      const mCtx = mCanvas.getContext("2d");
      if (mCtx) {
        const imgData = mCtx.createImageData(MASTER_W, MASTER_H);
        const d = imgData.data;
        for (let i = 0; i < mask.length; i++) {
          const v = mask[i] > 0 ? 255 : 0;
          const o = i * 4;
          d[o] = v;
          d[o + 1] = v;
          d[o + 2] = v;
          d[o + 3] = 255;
        }
        mCtx.putImageData(imgData, 0, 0);
      }

      const outCanvas = document.createElement("canvas");
      outCanvas.width = MASTER_W * 2;
      outCanvas.height = MASTER_H * 2;
      const outCtx = outCanvas.getContext("2d");
      if (outCtx) {
        outCtx.imageSmoothingEnabled = false;
        outCtx.drawImage(mCanvas, 0, 0, outCanvas.width, outCanvas.height);
      }
      return outCanvas;
    }

    function savePng() {
      const isSkyOut = params.ioFormat === "sky";
      const canvas = isSkyOut ? exportToSkyCanvas(2048, 1024) : exportUpackCanvas();
      const fname = isSkyOut ? "h2_collider_360.png" : "h2_collider_upack.png";
      if (typeof canvas.toBlob === "function") {
        canvas.toBlob((blob) => {
          if (!blob) return;
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = fname;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }, "image/png");
      } else if (typeof canvas.toDataURL === "function") {
        const a = document.createElement("a");
        a.href = canvas.toDataURL("image/png");
        a.download = fname;
        a.click();
      }
      showToast("Collider sauvé : " + fname);
    }

    function clear() {
      mask.fill(0);
      solidCount = 0;
      revision++;
      markAllWallsDirty();
      flushWallTextures(true);
      scheduleMaskSave();
      notifyChange();
      showToast("Collider effacé.");
    }

    function invert() {
      let cnt = 0;
      for (let i = 0; i < mask.length; i++) {
        const v = mask[i] > 0 ? 0 : 255;
        mask[i] = v;
        if (v) cnt++;
      }
      solidCount = cnt;
      revision++;
      markAllWallsDirty();
      flushWallTextures(true);
      scheduleMaskSave();
      params.visible = true;
      syncRendererAlpha();
      persistParams();
      notifyChange();
    }

    function setParam(key, value) {
      if (key === "visible") {
        params.visible = Boolean(value);
        syncRendererAlpha();
      } else if (key === "opacity") {
        params.opacity = G.clamp(Number(value) || 0.55, 0.05, 1.0);
        syncRendererAlpha();
      } else if (key === "color") {
        const s = String(value || "").trim();
        if (/^#[0-9a-fA-F]{6}$/.test(s)) {
          params.color = s;
          colorRgb = hexToRgb255(s);
          markAllWallsDirty();
          flushWallTextures(true);
        }
      } else if (key === "editMode") {
        params.editMode = Boolean(value);
        if (params.editMode && !params.visible) {
          params.visible = true;
          syncRendererAlpha();
        }
      } else if (key === "tool") {
        params.tool = value === "erase" ? "erase" : "brush";
      } else if (key === "brushRadius") {
        params.brushRadius = G.clamp(Number(value) || 0.12, 0.03, 0.45);
      } else if (key === "extractSource") {
        params.extractSource = (value === "upack" || value === "sky") ? value : "auto";
      } else if (key === "extractThreshold") {
        params.extractThreshold = G.clamp(Math.round(Number(value) || 55), 15, 200);
      } else if (key === "extractThickness") {
        params.extractThickness = G.clamp(Math.round(Number(value) || 2), 1, 6);
      } else if (key === "ioFormat") {
        params.ioFormat = (value === "upack" || value === "sky") ? value : "auto";
      }
      persistParams();
    }

    syncRendererAlpha();
    markAllWallsDirty();
    flushWallTextures(true);
    restoreMaskFromStorage();

    return {
      MASTER_W,
      MASTER_H,
      rects,
      planes,
      params,
      setParam,
      isEditActive() {
        return Boolean(params.editMode);
      },
      hasAnyCollider() {
        return solidCount > 0;
      },
      getSolidCount() {
        return solidCount;
      },
      getRevision() {
        return revision;
      },
      onChange(cb) {
        if (typeof cb === "function") changeListeners.push(cb);
        return () => {
          const idx = changeListeners.indexOf(cb);
          if (idx >= 0) changeListeners.splice(idx, 1);
        };
      },
      isWallAtWallUV,
      isWallAtRoomPos,
      isWallAtWorldDir,
      isWallAtSkyDir,
      samplePoint,
      paintAtPoint3D,
      importFromSkyPixels,
      exportToSkyCanvas,
      exportUpackCanvas,
      extractFromActiveTexture,
      loadFromFile,
      savePng,
      clear,
      invert,
      step,
      onPointerDown,
      onPointerMove,
      onPointerUp
    };
  };
})();
