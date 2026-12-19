// Moteur partagé de déformation Marionnette Vectorielle (Moving Least Squares 2D : Rigide, Similitude, Affine)
// Partagé entre H2Visuals (Studio Visuels + scène 3D) et DinoAlienVisuals (mini-jeux).
(function (rootScope) {
  "use strict";

  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  let _scratchCtrlCap = 0;
  let _scratchWeights = new Float64Array(0);
  let _scratchReachIdx = new Int32Array(0);
  let _scratchReachW = new Float64Array(0);
  const _bindOut = { triIdx: -1, v0: -1, v1: -1, v2: -1, b0: 1, b1: 0, b2: 0 };

  function ensureScratch(n) {
    if (n <= _scratchCtrlCap) return;
    _scratchCtrlCap = Math.max(32, n * 2);
    _scratchWeights = new Float64Array(_scratchCtrlCap);
    _scratchReachIdx = new Int32Array(_scratchCtrlCap);
    _scratchReachW = new Float64Array(_scratchCtrlCap);
  }

  function easeValue(t, mode) {
    if (mode === "hold") return 0;
    if (mode === "easeOut") return 1 - (1 - t) * (1 - t);
    if (mode === "easeInOut") return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) * 0.5;
    return t;
  }

  function subdividePolyline(pts, closed, maxSegLen) {
    if (!Array.isArray(pts) || pts.length === 0) return [];
    const step = Math.max(3, Number(maxSegLen) || 7);
    const out = [];
    const n = pts.length;
    if (n < 2) return pts.map((p) => [Number(p[0] || 0), Number(p[1] || 0)]);
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      const ax = Array.isArray(a) ? Number(a[0] || 0) : Number(a.x || 0);
      const ay = Array.isArray(a) ? Number(a[1] || 0) : Number(a.y || 0);
      const bx = Array.isArray(b) ? Number(b[0] || 0) : Number(b.x || 0);
      const by = Array.isArray(b) ? Number(b[1] || 0) : Number(b.y || 0);
      const dist = Math.hypot(bx - ax, by - ay);
      const divs = Math.max(1, Math.ceil(dist / step));
      for (let s = 0; s < divs; s++) {
        const t = s / divs;
        out.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
      }
    }
    if (!closed) {
      const last = pts[n - 1];
      out.push([
        Array.isArray(last) ? Number(last[0] || 0) : Number(last.x || 0),
        Array.isArray(last) ? Number(last[1] || 0) : Number(last.y || 0)
      ]);
    }
    return out;
  }

  function ellipsePoints(rx, ry, stepLen) {
    const arx = Math.max(1, Number(rx) || 20);
    const ary = Math.max(1, Number(ry) || 20);
    const step = Math.max(3, Number(stepLen) || 7);
    const perim = Math.PI * (3 * (arx + ary) - Math.sqrt((3 * arx + ary) * (arx + 3 * ary)));
    const segs = clamp(Math.ceil(perim / step), 16, 120);
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      pts.push([Math.cos(a) * arx, Math.sin(a) * ary]);
    }
    return pts;
  }

  function transformPoints(pts, tr) {
    if (!Array.isArray(pts)) return [];
    const tx = Number((tr && tr.x) || 0);
    const ty = Number((tr && tr.y) || 0);
    const rotRad = (Number((tr && tr.rot) || 0) * Math.PI) / 180;
    const sx = tr && tr.sx !== undefined ? Number(tr.sx) : 1;
    const sy = tr && tr.sy !== undefined ? Number(tr.sy) : 1;
    const ca = Math.cos(rotRad);
    const sa = Math.sin(rotRad);
    const out = new Array(pts.length);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const lx = (Array.isArray(p) ? Number(p[0] || 0) : Number(p.x || 0)) * sx;
      const ly = (Array.isArray(p) ? Number(p[1] || 0) : Number(p.y || 0)) * sy;
      out[i] = [
        tx + lx * ca - ly * sa,
        ty + lx * sa + ly * ca
      ];
    }
    return out;
  }

  function expandPins(pins) {
    if (!Array.isArray(pins)) return [];
    const controls = [];
    const MICRO_D = 10;
    for (let i = 0; i < pins.length; i++) {
      const pin = pins[i];
      if (!pin) continue;
      const rx = Number(pin.rx || 0);
      const ry = Number(pin.ry || 0);
      const x = pin.x !== undefined ? Number(pin.x) : rx;
      const y = pin.y !== undefined ? Number(pin.y) : ry;
      const w = clamp(Number(pin.weight !== undefined ? pin.weight : 1), 0.1, 8.0);
      controls.push({ rx, ry, x, y, w, pinIdx: i, isMicro: false, parentRx: rx, parentRy: ry });

      const rotRad = pin.rot !== undefined
        ? Number(pin.rot)
        : (Number(pin.rotDeg || 0) * Math.PI) / 180;
      const scl = Number(pin.scale !== undefined ? pin.scale : 1);
      if (Math.abs(rotRad) > 1e-4 || Math.abs(scl - 1) > 1e-4) {
        const c = Math.cos(rotRad) * scl * MICRO_D;
        const s = Math.sin(rotRad) * scl * MICRO_D;
        const mw = w * 0.45;
        controls.push({ rx: rx + MICRO_D, ry, x: x + c, y: y + s, w: mw, pinIdx: i, isMicro: true, parentRx: rx, parentRy: ry });
        controls.push({ rx, ry: ry + MICRO_D, x: x - s, y: y + c, w: mw, pinIdx: i, isMicro: true, parentRx: rx, parentRy: ry });
      }
    }
    return controls;
  }

  function evalMLS(vx, vy, controls, mode, alpha) {
    const n = controls ? controls.length : 0;
    if (n === 0) return [vx, vy];
    if (n === 1) {
      const c0 = controls[0];
      return [vx + (c0.x - c0.rx), vy + (c0.y - c0.ry)];
    }

    const exp = Number(alpha !== undefined ? alpha : 1.4);
    ensureScratch(n);
    const weights = _scratchWeights;
    let wSum = 0;
    let pStarX = 0;
    let pStarY = 0;
    let qStarX = 0;
    let qStarY = 0;

    for (let i = 0; i < n; i++) {
      const c = controls[i];
      const dx = vx - c.rx;
      const dy = vy - c.ry;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1e-6) {
        return [c.x, c.y];
      }
      const wi = c.w / Math.pow(d2, exp);
      weights[i] = wi;
      wSum += wi;
      pStarX += wi * c.rx;
      pStarY += wi * c.ry;
      qStarX += wi * c.x;
      qStarY += wi * c.y;
    }

    if (wSum <= 1e-12) return [vx, vy];
    pStarX /= wSum;
    pStarY /= wSum;
    qStarX /= wSum;
    qStarY /= wSum;

    const relX = vx - pStarX;
    const relY = vy - pStarY;

    if (mode === "affine") {
      let p00 = 0, p01 = 0, p11 = 0;
      let q00 = 0, q01 = 0, q10 = 0, q11 = 0;
      for (let i = 0; i < n; i++) {
        const c = controls[i];
        const wi = weights[i];
        const px = c.rx - pStarX;
        const py = c.ry - pStarY;
        const qx = c.x - qStarX;
        const qy = c.y - qStarY;
        p00 += wi * px * px;
        p01 += wi * px * py;
        p11 += wi * py * py;
        q00 += wi * px * qx;
        q01 += wi * px * qy;
        q10 += wi * py * qx;
        q11 += wi * py * qy;
      }
      // Regularize diagonal towards identity so rest pose is exact and collinear pins stay stable
      const reg = 1e-3 * wSum + 1e-6;
      p00 += reg;
      p11 += reg;
      q00 += reg;
      q11 += reg;
      const det = p00 * p11 - p01 * p01;
      if (Math.abs(det) < 1e-10) {
        return [relX + qStarX, relY + qStarY];
      }
      const inv00 = p11 / det;
      const inv01 = -p01 / det;
      const inv11 = p00 / det;
      const ux = relX * inv00 + relY * inv01;
      const uy = relX * inv01 + relY * inv11;
      const fx = ux * q00 + uy * q10 + qStarX;
      const fy = ux * q01 + uy * q11 + qStarY;
      return [
        Number.isFinite(fx) ? fx : vx,
        Number.isFinite(fy) ? fy : vy
      ];
    }

    let mu = 0;
    let a = 0;
    let b = 0;
    for (let i = 0; i < n; i++) {
      const c = controls[i];
      const wi = weights[i];
      const px = c.rx - pStarX;
      const py = c.ry - pStarY;
      const qx = c.x - qStarX;
      const qy = c.y - qStarY;
      mu += wi * (px * px + py * py);
      a += wi * (px * qx + py * qy);
      b += wi * (px * qy - py * qx);
    }

    if (mode === "similarity") {
      if (mu < 1e-8) return [relX + qStarX, relY + qStarY];
      return [
        (a * relX - b * relY) / mu + qStarX,
        (b * relX + a * relY) / mu + qStarY
      ];
    }

    // Default: "rigid" (As-Rigid-As-Possible)
    const norm = Math.sqrt(a * a + b * b);
    if (norm < 1e-8) {
      return [relX + qStarX, relY + qStarY];
    }
    const ca = a / norm;
    const sb = b / norm;
    return [
      ca * relX - sb * relY + qStarX,
      sb * relX + ca * relY + qStarY
    ];
  }

  function deformPoints(pts, controls, mode, alpha) {
    if (!Array.isArray(pts)) return [];
    if (!controls || controls.length === 0) return pts.slice();
    const out = new Array(pts.length);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = Array.isArray(p) ? Number(p[0] || 0) : Number(p.x || 0);
      const py = Array.isArray(p) ? Number(p[1] || 0) : Number(p.y || 0);
      out[i] = evalMLS(px, py, controls, mode || "rigid", alpha);
    }
    return out;
  }

  function inverseMap(targetX, targetY, controls, mode, alpha) {
    if (!controls || controls.length === 0) return [targetX, targetY];
    const m = mode || "rigid";
    let rx = targetX;
    let ry = targetY;
    const h = 0.5;
    for (let iter = 0; iter < 10; iter++) {
      const mapped = evalMLS(rx, ry, controls, m, alpha);
      const errX = targetX - mapped[0];
      const errY = targetY - mapped[1];
      if (errX * errX + errY * errY < 1e-6) break;
      const mx = evalMLS(rx + h, ry, controls, m, alpha);
      const my = evalMLS(rx, ry + h, controls, m, alpha);
      const j00 = (mx[0] - mapped[0]) / h;
      const j10 = (mx[1] - mapped[1]) / h;
      const j01 = (my[0] - mapped[0]) / h;
      const j11 = (my[1] - mapped[1]) / h;
      const det = j00 * j11 - j01 * j10;
      if (Math.abs(det) > 1e-5) {
        const dx = (j11 * errX - j01 * errY) / det;
        const dy = (-j10 * errX + j00 * errY) / det;
        rx += clamp(dx, -60, 60);
        ry += clamp(dy, -60, 60);
      } else {
        rx += errX * 0.5;
        ry += errY * 0.5;
      }
    }
    return [rx, ry];
  }

  // ===========================================================================
  // MAILLAGE TRIANGULAIRE INTERNE & DÉFORMATION GÉODÉSIQUE
  // ===========================================================================

  function pointInPolygon(px, py, poly) {
    if (!Array.isArray(poly) || poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > py) !== (yj > py)) &&
        (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-9) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distToPolylineSq(px, py, pts, closed) {
    if (!Array.isArray(pts) || pts.length === 0) return Infinity;
    if (pts.length === 1) {
      const dx = px - pts[0][0], dy = py - pts[0][1];
      return dx * dx + dy * dy;
    }
    let bestSq = Infinity;
    const count = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < count; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy;
      let d2;
      if (l2 < 1e-8) {
        d2 = (px - a[0]) * (px - a[0]) + (py - a[1]) * (py - a[1]);
      } else {
        const t = clamp(((px - a[0]) * dx + (py - a[1]) * dy) / l2, 0, 1);
        const qx = a[0] + t * dx;
        const qy = a[1] + t * dy;
        d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);
      }
      if (d2 < bestSq) bestSq = d2;
    }
    return bestSq;
  }

  function isInsideLayersMatter(px, py, layerGeoms, pad) {
    const p = Number(pad) || 0;
    for (let i = 0; i < layerGeoms.length; i++) {
      const g = layerGeoms[i];
      if (!g || !Array.isArray(g.pts) || g.pts.length < 2) continue;
      const hasFill = g.closed !== false && g.fill && g.fill !== "none" && g.fill !== "transparent";
      const sw = Number(g.strokeW || 0);
      const hasStroke = g.stroke && g.stroke !== "none" && sw > 0;
      if (hasFill && pointInPolygon(px, py, g.pts)) {
        return true;
      }
      if (hasStroke || !hasFill) {
        const rad = Math.max(sw * 0.55, 5) + p;
        if (distToPolylineSq(px, py, g.pts, g.closed !== false) <= rad * rad) {
          return true;
        }
      } else if (p > 0 && hasFill) {
        if (distToPolylineSq(px, py, g.pts, true) <= p * p) {
          return true;
        }
      }
    }
    return false;
  }

  function buildInternalMesh(layerGeoms, opts) {
    if (!Array.isArray(layerGeoms) || layerGeoms.length === 0) {
      return { verts: [], triangles: [], adj: [], compId: new Int32Array(0), componentCount: 0, cellSize: 12 };
    }
    let cellSize = clamp(Number((opts && opts.cellSize) || 12), 6, 28);

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < layerGeoms.length; i++) {
      const g = layerGeoms[i];
      if (!g || !Array.isArray(g.pts)) continue;
      const extra = Math.max(Number(g.strokeW || 0) * 0.6, 6);
      for (let k = 0; k < g.pts.length; k++) {
        const pt = g.pts[k];
        if (pt[0] - extra < minX) minX = pt[0] - extra;
        if (pt[0] + extra > maxX) maxX = pt[0] + extra;
        if (pt[1] - extra < minY) minY = pt[1] - extra;
        if (pt[1] + extra > maxY) maxY = pt[1] + extra;
      }
    }
    if (!Number.isFinite(minX)) {
      return { verts: [], triangles: [], adj: [], compId: new Int32Array(0), componentCount: 0, cellSize };
    }

    minX -= cellSize;
    minY -= cellSize;
    maxX += cellSize;
    maxY += cellSize;

    const spanX = Math.max(cellSize * 2, maxX - minX);
    const spanY = Math.max(cellSize * 2, maxY - minY);
    let dx = cellSize;
    let dy = cellSize * Math.sqrt(3) * 0.5;
    let cols = Math.ceil(spanX / dx) + 1;
    let rows = Math.ceil(spanY / dy) + 1;
    if (cols * rows > 4500) {
      cellSize = clamp(cellSize * Math.sqrt((cols * rows) / 4500), 6, 48);
      dx = cellSize;
      dy = cellSize * Math.sqrt(3) * 0.5;
      cols = Math.ceil(spanX / dx) + 1;
      rows = Math.ceil(spanY / dy) + 1;
    }

    const gridPts = new Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const y = minY + r * dy;
      const xOff = (r % 2 === 1) ? dx * 0.5 : 0;
      for (let c = 0; c < cols; c++) {
        gridPts[r * cols + c] = [minX + c * dx + xOff, y];
      }
    }

    const pad = Math.min(2.2, cellSize * 0.18);
    const rawTris = [];
    const numCells = Math.max(0, (rows - 1) * (cols - 1));
    const rawCellTri0 = new Int32Array(numCells);
    const rawCellTri1 = new Int32Array(numCells);
    rawCellTri0.fill(-1);
    rawCellTri1.fill(-1);
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const i00 = r * cols + c;
        const i01 = r * cols + (c + 1);
        const i10 = (r + 1) * cols + c;
        const i11 = (r + 1) * cols + (c + 1);
        const cellIdx = r * (cols - 1) + c;
        const candidates = (r % 2 === 0)
          ? [[i00, i01, i10], [i01, i11, i10]]
          : [[i00, i01, i11], [i00, i11, i10]];
        for (let t = 0; t < 2; t++) {
          const tri = candidates[t];
          const a = gridPts[tri[0]];
          const b = gridPts[tri[1]];
          const p = gridPts[tri[2]];
          const cx = (a[0] + b[0] + p[0]) / 3;
          const cy = (a[1] + b[1] + p[1]) / 3;
          if (!isInsideLayersMatter(cx, cy, layerGeoms, pad)) continue;
          if (!isInsideLayersMatter((a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, layerGeoms, pad)) continue;
          if (!isInsideLayersMatter((b[0] + p[0]) * 0.5, (b[1] + p[1]) * 0.5, layerGeoms, pad)) continue;
          if (!isInsideLayersMatter((p[0] + a[0]) * 0.5, (p[1] + a[1]) * 0.5, layerGeoms, pad)) continue;
          const triIdx = rawTris.length;
          rawTris.push(tri);
          if (t === 0) rawCellTri0[cellIdx] = triIdx;
          else rawCellTri1[cellIdx] = triIdx;
        }
      }
    }

    const remap = new Int32Array(gridPts.length);
    remap.fill(-1);
    const verts = [];
    const triangles = [];
    for (let i = 0; i < rawTris.length; i++) {
      const rt = rawTris[i];
      const outTri = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const gIdx = rt[k];
        if (remap[gIdx] === -1) {
          remap[gIdx] = verts.length;
          verts.push(gridPts[gIdx]);
        }
        outTri[k] = remap[gIdx];
      }
      triangles.push(outTri);
    }

    const adj = new Array(verts.length);
    for (let i = 0; i < verts.length; i++) adj[i] = [];
    const edgeSeen = new Set();
    function addEdge(u, v) {
      const a = u < v ? u : v;
      const b = u < v ? v : u;
      const key = a * 100000 + b;
      if (edgeSeen.has(key)) return;
      edgeSeen.add(key);
      const len = Math.hypot(verts[b][0] - verts[a][0], verts[b][1] - verts[a][1]);
      adj[a].push({ to: b, len });
      adj[b].push({ to: a, len });
    }
    for (let i = 0; i < triangles.length; i++) {
      const t = triangles[i];
      addEdge(t[0], t[1]);
      addEdge(t[1], t[2]);
      addEdge(t[2], t[0]);
    }

    const compId = new Int32Array(verts.length);
    compId.fill(-1);
    let componentCount = 0;
    const queue = [];
    for (let i = 0; i < verts.length; i++) {
      if (compId[i] !== -1) continue;
      const cid = componentCount++;
      compId[i] = cid;
      queue.push(i);
      let head = 0;
      while (head < queue.length) {
        const u = queue[head++];
        const nb = adj[u];
        for (let k = 0; k < nb.length; k++) {
          const v = nb[k].to;
          if (compId[v] === -1) {
            compId[v] = cid;
            queue.push(v);
          }
        }
      }
      queue.length = 0;
    }

    return {
      verts,
      triangles,
      adj,
      compId,
      componentCount,
      cellSize,
      grid: {
        minX,
        minY,
        dx,
        dy,
        cols,
        rows,
        cellTri0: rawCellTri0,
        cellTri1: rawCellTri1
      }
    };
  }

  function tryTriangleBary(x, y, verts, t, triIdx, out) {
    const a = verts[t[0]], b = verts[t[1]], c = verts[t[2]];
    const denom = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(denom) < 1e-8) return false;
    const b0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denom;
    if (b0 < -1e-4) return false;
    const b1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denom;
    if (b1 < -1e-4) return false;
    const b2 = 1 - b0 - b1;
    if (b2 < -1e-4) return false;
    out.triIdx = triIdx;
    out.v0 = t[0];
    out.v1 = t[1];
    out.v2 = t[2];
    out.b0 = b0 > 0 ? b0 : 0;
    out.b1 = b1 > 0 ? b1 : 0;
    out.b2 = b2 > 0 ? b2 : 0;
    return true;
  }

  function bindPointToMeshInto(x, y, mesh, out) {
    if (!mesh || !mesh.verts || mesh.verts.length === 0) {
      out.triIdx = -1; out.v0 = -1; out.v1 = -1; out.v2 = -1;
      out.b0 = 1; out.b1 = 0; out.b2 = 0;
      return out;
    }
    const verts = mesh.verts;
    const tris = mesh.triangles;
    const g = mesh.grid;
    if (g && g.rows > 1 && g.cols > 1) {
      const r0 = Math.floor((y - g.minY) / g.dy);
      const c0 = Math.floor((x - g.minX) / g.dx);
      const rLo = Math.max(0, r0 - 1);
      const rHi = Math.min(g.rows - 2, r0 + 1);
      const cLo = Math.max(0, c0 - 1);
      const cHi = Math.min(g.cols - 2, c0 + 1);
      const cellCols = g.cols - 1;
      for (let r = rLo; r <= rHi; r++) {
        const rowOff = r * cellCols;
        for (let c = cLo; c <= cHi; c++) {
          const ci = rowOff + c;
          const t0 = g.cellTri0[ci];
          if (t0 >= 0 && tryTriangleBary(x, y, verts, tris[t0], t0, out)) return out;
          const t1 = g.cellTri1[ci];
          if (t1 >= 0 && tryTriangleBary(x, y, verts, tris[t1], t1, out)) return out;
        }
      }
    } else {
      for (let i = 0; i < tris.length; i++) {
        if (tryTriangleBary(x, y, verts, tris[i], i, out)) return out;
      }
    }

    let bestV = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < verts.length; i++) {
      const dx = x - verts[i][0];
      const dy = y - verts[i][1];
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestV = i;
      }
    }
    out.triIdx = -1;
    out.v0 = bestV;
    out.v1 = bestV;
    out.v2 = bestV;
    out.b0 = 1;
    out.b1 = 0;
    out.b2 = 0;
    return out;
  }

  function bindPointToMesh(x, y, mesh) {
    const out = { triIdx: -1, v0: -1, v1: -1, v2: -1, b0: 1, b1: 0, b2: 0 };
    return bindPointToMeshInto(x, y, mesh, out);
  }

  function computeGeodesicPinTable(mesh, pins) {
    const nVerts = mesh && mesh.verts ? mesh.verts.length : 0;
    const nPins = Array.isArray(pins) ? pins.length : 0;
    const compHasPin = new Uint8Array(Math.max(1, (mesh && mesh.componentCount) || 1));
    const pinComp = new Int32Array(nPins);
    pinComp.fill(-1);
    if (nVerts === 0 || nPins === 0) {
      return { dists: [], pinComp, compHasPin };
    }

    const verts = mesh.verts;
    const adj = mesh.adj;
    const dists = new Array(nPins);
    const seedRadius = mesh.cellSize * 1.15;

    for (let k = 0; k < nPins; k++) {
      const p = pins[k];
      const distArr = new Float32Array(nVerts);
      distArr.fill(Infinity);
      dists[k] = distArr;
      if (!p) continue;

      const rx = Number(p.rx || 0);
      const ry = Number(p.ry || 0);
      let nearest = 0;
      let nearestD2 = Infinity;
      for (let i = 0; i < nVerts; i++) {
        const d2 = (rx - verts[i][0]) * (rx - verts[i][0]) + (ry - verts[i][1]) * (ry - verts[i][1]);
        if (d2 < nearestD2) {
          nearestD2 = d2;
          nearest = i;
        }
      }

      const cid = mesh.compId[nearest];
      pinComp[k] = cid;
      if (cid >= 0 && cid < compHasPin.length) compHasPin[cid] = 1;

      // Binary min-heap Dijkstra
      const heapIdx = [];
      const heapDist = [];
      function heapPush(v, d) {
        heapIdx.push(v);
        heapDist.push(d);
        let cur = heapIdx.length - 1;
        while (cur > 0) {
          const par = (cur - 1) >> 1;
          if (heapDist[par] <= heapDist[cur]) break;
          const ti = heapIdx[par], td = heapDist[par];
          heapIdx[par] = heapIdx[cur]; heapDist[par] = heapDist[cur];
          heapIdx[cur] = ti; heapDist[cur] = td;
          cur = par;
        }
      }
      function heapPop() {
        const topV = heapIdx[0];
        const topD = heapDist[0];
        const lastV = heapIdx.pop();
        const lastD = heapDist.pop();
        if (heapIdx.length > 0) {
          heapIdx[0] = lastV;
          heapDist[0] = lastD;
          let cur = 0;
          const len = heapIdx.length;
          while (true) {
            let best = cur;
            const l = cur * 2 + 1;
            const r = cur * 2 + 2;
            if (l < len && heapDist[l] < heapDist[best]) best = l;
            if (r < len && heapDist[r] < heapDist[best]) best = r;
            if (best === cur) break;
            const ti = heapIdx[cur], td = heapDist[cur];
            heapIdx[cur] = heapIdx[best]; heapDist[cur] = heapDist[best];
            heapIdx[best] = ti; heapDist[best] = td;
            cur = best;
          }
        }
        return [topV, topD];
      }

      for (let i = 0; i < nVerts; i++) {
        if (mesh.compId[i] !== cid) continue;
        const d = Math.hypot(rx - verts[i][0], ry - verts[i][1]);
        if (i === nearest || d <= seedRadius) {
          distArr[i] = d;
          heapPush(i, d);
        }
      }

      while (heapIdx.length > 0) {
        const popped = heapPop();
        const u = popped[0];
        const du = popped[1];
        if (du > distArr[u] + 1e-6) continue;
        const nb = adj[u];
        for (let i = 0; i < nb.length; i++) {
          const e = nb[i];
          const nd = du + e.len;
          if (nd < distArr[e.to]) {
            distArr[e.to] = nd;
            heapPush(e.to, nd);
          }
        }
      }
    }

    return { dists, pinComp, compHasPin };
  }

  function evalGeodesicMLS(vx, vy, mesh, geoTable, controls, mode, alpha, binding) {
    if (!controls || controls.length === 0) return [vx, vy];
    if (!mesh || !mesh.verts || mesh.verts.length === 0 || !geoTable || !geoTable.dists) {
      return evalMLS(vx, vy, controls, mode, alpha);
    }

    const b = binding || bindPointToMeshInto(vx, vy, mesh, _bindOut);
    const comp = (b.v0 >= 0 && b.v0 < mesh.compId.length) ? mesh.compId[b.v0] : -1;
    if (comp < 0 || !geoTable.compHasPin[comp]) {
      return evalMLS(vx, vy, controls, mode, alpha);
    }

    const exp = Number(alpha !== undefined ? alpha : 1.4);
    const localSnapRad = mesh.cellSize * 0.85;
    ensureScratch(controls.length);
    const reachIdx = _scratchReachIdx;
    const weights = _scratchReachW;
    let reachCount = 0;
    let wSum = 0;
    let pStarX = 0;
    let pStarY = 0;
    let qStarX = 0;
    let qStarY = 0;

    for (let i = 0; i < controls.length; i++) {
      const c = controls[i];
      const dx = vx - c.rx;
      const dy = vy - c.ry;
      const dEuc = Math.sqrt(dx * dx + dy * dy);
      if (dEuc < 1e-3) {
        return [c.x, c.y];
      }

      const pinIdx = c.pinIdx !== undefined ? c.pinIdx : i;
      const dk = geoTable.dists[pinIdx];
      let dGeo = Infinity;
      if (dk) {
        if (b.triIdx >= 0) {
          const d0 = dk[b.v0], d1 = dk[b.v1], d2 = dk[b.v2];
          let wB = 0, sB = 0;
          if (Number.isFinite(d0)) { sB += b.b0 * d0; wB += b.b0; }
          if (Number.isFinite(d1)) { sB += b.b1 * d1; wB += b.b1; }
          if (Number.isFinite(d2)) { sB += b.b2 * d2; wB += b.b2; }
          if (wB > 1e-4) dGeo = sB / wB;
        } else if (b.v0 >= 0) {
          dGeo = dk[b.v0];
        }
      }
      if (!Number.isFinite(dGeo)) continue;

      let dEff;
      if (!c.isMicro) {
        dEff = dEuc < localSnapRad ? dEuc : Math.max(dGeo, dEuc);
      } else {
        const pdx = vx - c.parentRx;
        const pdy = vy - c.parentRy;
        const dParentEuc = Math.sqrt(pdx * pdx + pdy * pdy);
        const baseGeo = dParentEuc < localSnapRad ? dParentEuc : Math.max(dGeo, dParentEuc);
        dEff = Math.max(1e-3, baseGeo + (dEuc - dParentEuc));
      }

      const wi = c.w / Math.pow(dEff * dEff, exp);
      reachIdx[reachCount] = i;
      weights[reachCount] = wi;
      reachCount++;
      wSum += wi;
      pStarX += wi * c.rx;
      pStarY += wi * c.ry;
      qStarX += wi * c.x;
      qStarY += wi * c.y;
    }

    if (reachCount === 0 || wSum <= 1e-12) {
      return evalMLS(vx, vy, controls, mode, alpha);
    }
    if (reachCount === 1) {
      const c0 = controls[reachIdx[0]];
      return [vx + (c0.x - c0.rx), vy + (c0.y - c0.ry)];
    }

    pStarX /= wSum;
    pStarY /= wSum;
    qStarX /= wSum;
    qStarY /= wSum;
    const relX = vx - pStarX;
    const relY = vy - pStarY;

    if (mode === "affine") {
      let p00 = 0, p01 = 0, p11 = 0;
      let q00 = 0, q01 = 0, q10 = 0, q11 = 0;
      for (let i = 0; i < reachCount; i++) {
        const c = controls[reachIdx[i]];
        const wi = weights[i];
        const px = c.rx - pStarX;
        const py = c.ry - pStarY;
        const qx = c.x - qStarX;
        const qy = c.y - qStarY;
        p00 += wi * px * px;
        p01 += wi * px * py;
        p11 += wi * py * py;
        q00 += wi * px * qx;
        q01 += wi * px * qy;
        q10 += wi * py * qx;
        q11 += wi * py * qy;
      }
      const reg = 1e-3 * wSum + 1e-6;
      p00 += reg;
      p11 += reg;
      q00 += reg;
      q11 += reg;
      const det = p00 * p11 - p01 * p01;
      if (Math.abs(det) < 1e-10) {
        return [relX + qStarX, relY + qStarY];
      }
      const inv00 = p11 / det;
      const inv01 = -p01 / det;
      const inv11 = p00 / det;
      const ux = relX * inv00 + relY * inv01;
      const uy = relX * inv01 + relY * inv11;
      const fx = ux * q00 + uy * q10 + qStarX;
      const fy = ux * q01 + uy * q11 + qStarY;
      return [
        Number.isFinite(fx) ? fx : vx,
        Number.isFinite(fy) ? fy : vy
      ];
    }

    let mu = 0;
    let a = 0;
    let bTerm = 0;
    for (let i = 0; i < reachCount; i++) {
      const c = controls[reachIdx[i]];
      const wi = weights[i];
      const px = c.rx - pStarX;
      const py = c.ry - pStarY;
      const qx = c.x - qStarX;
      const qy = c.y - qStarY;
      mu += wi * (px * px + py * py);
      a += wi * (px * qx + py * qy);
      bTerm += wi * (px * qy - py * qx);
    }

    if (mode === "similarity") {
      if (mu < 1e-8) return [relX + qStarX, relY + qStarY];
      return [
        (a * relX - bTerm * relY) / mu + qStarX,
        (bTerm * relX + a * relY) / mu + qStarY
      ];
    }

    const norm = Math.sqrt(a * a + bTerm * bTerm);
    if (norm < 1e-8) return [relX + qStarX, relY + qStarY];
    const ca = a / norm;
    const sb = bTerm / norm;
    return [
      ca * relX - sb * relY + qStarX,
      sb * relX + ca * relY + qStarY
    ];
  }

  function deformPointsWithMesh(pts, mesh, geoTable, controls, mode, alpha, bindings) {
    if (!Array.isArray(pts)) return [];
    if (!controls || controls.length === 0) return pts.slice();
    const m = mode || "rigid";
    const out = new Array(pts.length);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      const px = Array.isArray(p) ? Number(p[0] || 0) : Number(p.x || 0);
      const py = Array.isArray(p) ? Number(p[1] || 0) : Number(p.y || 0);
      const bind = bindings && bindings[i] ? bindings[i] : null;
      out[i] = evalGeodesicMLS(px, py, mesh, geoTable, controls, m, alpha, bind);
    }
    return out;
  }

  function deformMeshVertices(mesh, geoTable, controls, mode, alpha) {
    if (!mesh || !Array.isArray(mesh.verts)) return [];
    const verts = mesh.verts;
    if (!controls || controls.length === 0) return verts.slice();
    const m = mode || "rigid";
    const out = new Array(verts.length);
    for (let i = 0; i < verts.length; i++) {
      const v = verts[i];
      out[i] = evalGeodesicMLS(v[0], v[1], mesh, geoTable, controls, m, alpha, {
        triIdx: -1,
        v0: i,
        v1: i,
        v2: i,
        b0: 1,
        b1: 0,
        b2: 0
      });
    }
    return out;
  }

  function prepareMeshDeformer(mesh, geoTable, restPins, alpha) {
    const verts = mesh && Array.isArray(mesh.verts) ? mesh.verts : [];
    const nVerts = verts.length;
    const nPins = Array.isArray(restPins) ? restPins.length : 0;
    const exp = Number(alpha !== undefined ? alpha : 1.4);
    const localSnapRad = (mesh ? mesh.cellSize : 12) * 0.85;
    const MICRO_D = 10;

    const pinBaseW = new Float64Array(nPins);
    const pinRestX = new Float64Array(nPins * 3);
    const pinRestY = new Float64Array(nPins * 3);
    for (let k = 0; k < nPins; k++) {
      const p = restPins[k] || {};
      const rx = Number(p.rx || 0);
      const ry = Number(p.ry || 0);
      pinBaseW[k] = clamp(Number(p.weight !== undefined ? p.weight : 1), 0.1, 8.0);
      pinRestX[k * 3] = rx;
      pinRestY[k * 3] = ry;
      pinRestX[k * 3 + 1] = rx + MICRO_D;
      pinRestY[k * 3 + 1] = ry;
      pinRestX[k * 3 + 2] = rx;
      pinRestY[k * 3 + 2] = ry + MICRO_D;
    }

    const vertX = new Float64Array(nVerts);
    const vertY = new Float64Array(nVerts);
    const compOk = new Uint8Array(nVerts);
    const snapSlot = new Int32Array(nVerts);
    snapSlot.fill(-1);
    const weights = new Float64Array(nVerts * nPins * 3);
    const activeMicro = new Uint8Array(nPins);
    const liveX = new Float64Array(nPins * 3);
    const liveY = new Float64Array(nPins * 3);

    const hasGeo = Boolean(geoTable && geoTable.dists && geoTable.compHasPin && mesh && mesh.compId);

    for (let v = 0; v < nVerts; v++) {
      const vx = verts[v][0];
      const vy = verts[v][1];
      vertX[v] = vx;
      vertY[v] = vy;

      const comp = hasGeo && v < mesh.compId.length ? mesh.compId[v] : -1;
      const ok = hasGeo && comp >= 0 && Boolean(geoTable.compHasPin[comp]);
      compOk[v] = ok ? 1 : 0;

      const rowOff = v * nPins * 3;
      let anyWeight = false;
      for (let pass = 0; pass < 2; pass++) {
        const useGeoPass = ok && pass === 0;
        for (let k = 0; k < nPins; k++) {
          const s0 = k * 3;
          const rx = pinRestX[s0];
          const ry = pinRestY[s0];
          const dx = vx - rx;
          const dy = vy - ry;
          const dParentEuc = Math.sqrt(dx * dx + dy * dy);
          if (dParentEuc < 1e-3) {
            snapSlot[v] = s0;
            anyWeight = true;
            break;
          }

          let dGeo = Infinity;
          if (useGeoPass) {
            const dk = geoTable.dists[k];
            dGeo = dk ? dk[v] : Infinity;
            if (!Number.isFinite(dGeo)) continue;
          }

          const wMain = pinBaseW[k];
          const wMicro = wMain * 0.45;
          const dEff0 = useGeoPass
            ? (dParentEuc < localSnapRad ? dParentEuc : Math.max(dGeo, dParentEuc))
            : dParentEuc;
          weights[rowOff + s0] = wMain / Math.pow(dEff0 * dEff0, exp);
          anyWeight = true;

          for (let m = 1; m <= 2; m++) {
            const sm = s0 + m;
            const mdx = vx - pinRestX[sm];
            const mdy = vy - pinRestY[sm];
            const dEuc = Math.sqrt(mdx * mdx + mdy * mdy);
            if (dEuc < 1e-3) {
              snapSlot[v] = sm;
              break;
            }
            const dEffM = useGeoPass
              ? Math.max(1e-3, dEff0 + (dEuc - dParentEuc))
              : dEuc;
            weights[rowOff + sm] = wMicro / Math.pow(dEffM * dEffM, exp);
          }
          if (snapSlot[v] >= 0) break;
        }
        if (anyWeight || !useGeoPass) break;
      }
    }

    return {
      nVerts,
      nPins,
      MICRO_D,
      vertX,
      vertY,
      compOk,
      snapSlot,
      pinRestX,
      pinRestY,
      weights,
      activeMicro,
      liveX,
      liveY
    };
  }

  function deformMeshVerticesFast(deformer, livePins, mode, outX, outY) {
    if (!deformer || !outX || !outY) return;
    const nVerts = deformer.nVerts;
    const nPins = deformer.nPins;
    const vertX = deformer.vertX;
    const vertY = deformer.vertY;
    if (!livePins || livePins.length !== nPins) {
      for (let v = 0; v < nVerts; v++) {
        outX[v] = vertX[v];
        outY[v] = vertY[v];
      }
      return;
    }

    const MICRO_D = deformer.MICRO_D;
    const activeMicro = deformer.activeMicro;
    const liveX = deformer.liveX;
    const liveY = deformer.liveY;
    const pinRestX = deformer.pinRestX;
    const pinRestY = deformer.pinRestY;
    const snapSlot = deformer.snapSlot;
    const weights = deformer.weights;
    const mMode = mode || "rigid";

    for (let k = 0; k < nPins; k++) {
      const pin = livePins[k];
      const s0 = k * 3;
      if (!pin) {
        liveX[s0] = pinRestX[s0];
        liveY[s0] = pinRestY[s0];
        activeMicro[k] = 0;
        continue;
      }
      const x = pin.x !== undefined ? Number(pin.x) : pinRestX[s0];
      const y = pin.y !== undefined ? Number(pin.y) : pinRestY[s0];
      liveX[s0] = x;
      liveY[s0] = y;
      const rotRad = pin.rot !== undefined
        ? Number(pin.rot)
        : (Number(pin.rotDeg || 0) * Math.PI) / 180;
      const scl = Number(pin.scale !== undefined ? pin.scale : 1);
      if (Math.abs(rotRad) > 1e-4 || Math.abs(scl - 1) > 1e-4) {
        const c = Math.cos(rotRad) * scl * MICRO_D;
        const s = Math.sin(rotRad) * scl * MICRO_D;
        liveX[s0 + 1] = x + c;
        liveY[s0 + 1] = y + s;
        liveX[s0 + 2] = x - s;
        liveY[s0 + 2] = y + c;
        activeMicro[k] = 1;
      } else {
        activeMicro[k] = 0;
      }
    }

    const stride = nPins * 3;
    for (let v = 0; v < nVerts; v++) {
      const vx = vertX[v];
      const vy = vertY[v];
      const snap = snapSlot[v];
      if (snap >= 0) {
        const snapPin = (snap / 3) | 0;
        if (snap === snapPin * 3 || activeMicro[snapPin]) {
          outX[v] = liveX[snap];
          outY[v] = liveY[snap];
          continue;
        }
      }

      const rowOff = v * stride;
      let wSum = 0;
      let pStarX = 0;
      let pStarY = 0;
      let qStarX = 0;
      let qStarY = 0;
      let reachCount = 0;
      let onlySlot = 0;

      for (let k = 0; k < nPins; k++) {
        const s0 = k * 3;
        const w0 = weights[rowOff + s0];
        if (w0 > 0) {
          reachCount++;
          onlySlot = s0;
          wSum += w0;
          pStarX += w0 * pinRestX[s0];
          pStarY += w0 * pinRestY[s0];
          qStarX += w0 * liveX[s0];
          qStarY += w0 * liveY[s0];
          if (activeMicro[k]) {
            const s1 = s0 + 1;
            const w1 = weights[rowOff + s1];
            if (w1 > 0) {
              reachCount++;
              wSum += w1;
              pStarX += w1 * pinRestX[s1];
              pStarY += w1 * pinRestY[s1];
              qStarX += w1 * liveX[s1];
              qStarY += w1 * liveY[s1];
            }
            const s2 = s0 + 2;
            const w2 = weights[rowOff + s2];
            if (w2 > 0) {
              reachCount++;
              wSum += w2;
              pStarX += w2 * pinRestX[s2];
              pStarY += w2 * pinRestY[s2];
              qStarX += w2 * liveX[s2];
              qStarY += w2 * liveY[s2];
            }
          }
        }
      }

      if (reachCount === 0 || wSum <= 1e-12) {
        outX[v] = vx;
        outY[v] = vy;
        continue;
      }
      if (reachCount === 1) {
        outX[v] = vx + (liveX[onlySlot] - pinRestX[onlySlot]);
        outY[v] = vy + (liveY[onlySlot] - pinRestY[onlySlot]);
        continue;
      }

      pStarX /= wSum;
      pStarY /= wSum;
      qStarX /= wSum;
      qStarY /= wSum;
      const relX = vx - pStarX;
      const relY = vy - pStarY;

      if (mMode === "affine") {
        let p00 = 0, p01 = 0, p11 = 0;
        let q00 = 0, q01 = 0, q10 = 0, q11 = 0;
        for (let k = 0; k < nPins; k++) {
          const s0 = k * 3;
          const w0 = weights[rowOff + s0];
          if (w0 <= 0) continue;
          const px0 = pinRestX[s0] - pStarX;
          const py0 = pinRestY[s0] - pStarY;
          const qx0 = liveX[s0] - qStarX;
          const qy0 = liveY[s0] - qStarY;
          p00 += w0 * px0 * px0;
          p01 += w0 * px0 * py0;
          p11 += w0 * py0 * py0;
          q00 += w0 * px0 * qx0;
          q01 += w0 * px0 * qy0;
          q10 += w0 * py0 * qx0;
          q11 += w0 * py0 * qy0;
          if (activeMicro[k]) {
            for (let m = 1; m <= 2; m++) {
              const sm = s0 + m;
              const wm = weights[rowOff + sm];
              if (wm <= 0) continue;
              const pxm = pinRestX[sm] - pStarX;
              const pym = pinRestY[sm] - pStarY;
              const qxm = liveX[sm] - qStarX;
              const qym = liveY[sm] - qStarY;
              p00 += wm * pxm * pxm;
              p01 += wm * pxm * pym;
              p11 += wm * pym * pym;
              q00 += wm * pxm * qxm;
              q01 += wm * pxm * qym;
              q10 += wm * pym * qxm;
              q11 += wm * pym * qym;
            }
          }
        }
        const reg = 1e-3 * wSum + 1e-6;
        p00 += reg;
        p11 += reg;
        q00 += reg;
        q11 += reg;
        const det = p00 * p11 - p01 * p01;
        if (Math.abs(det) < 1e-10) {
          outX[v] = relX + qStarX;
          outY[v] = relY + qStarY;
        } else {
          const inv00 = p11 / det;
          const inv01 = -p01 / det;
          const inv11 = p00 / det;
          const ux = relX * inv00 + relY * inv01;
          const uy = relX * inv01 + relY * inv11;
          const fx = ux * q00 + uy * q10 + qStarX;
          const fy = ux * q01 + uy * q11 + qStarY;
          outX[v] = Number.isFinite(fx) ? fx : vx;
          outY[v] = Number.isFinite(fy) ? fy : vy;
        }
        continue;
      }

      let mu = 0;
      let a = 0;
      let bTerm = 0;
      for (let k = 0; k < nPins; k++) {
        const s0 = k * 3;
        const w0 = weights[rowOff + s0];
        if (w0 <= 0) continue;
        const px0 = pinRestX[s0] - pStarX;
        const py0 = pinRestY[s0] - pStarY;
        const qx0 = liveX[s0] - qStarX;
        const qy0 = liveY[s0] - qStarY;
        mu += w0 * (px0 * px0 + py0 * py0);
        a += w0 * (px0 * qx0 + py0 * qy0);
        bTerm += w0 * (px0 * qy0 - py0 * qx0);
        if (activeMicro[k]) {
          for (let m = 1; m <= 2; m++) {
            const sm = s0 + m;
            const wm = weights[rowOff + sm];
            if (wm <= 0) continue;
            const pxm = pinRestX[sm] - pStarX;
            const pym = pinRestY[sm] - pStarY;
            const qxm = liveX[sm] - qStarX;
            const qym = liveY[sm] - qStarY;
            mu += wm * (pxm * pxm + pym * pym);
            a += wm * (pxm * qxm + pym * qym);
            bTerm += wm * (pxm * qym - pym * qxm);
          }
        }
      }

      if (mMode === "similarity") {
        if (mu < 1e-8) {
          outX[v] = relX + qStarX;
          outY[v] = relY + qStarY;
        } else {
          outX[v] = (a * relX - bTerm * relY) / mu + qStarX;
          outY[v] = (bTerm * relX + a * relY) / mu + qStarY;
        }
        continue;
      }

      const norm = Math.sqrt(a * a + bTerm * bTerm);
      if (norm < 1e-8) {
        outX[v] = relX + qStarX;
        outY[v] = relY + qStarY;
      } else {
        const ca = a / norm;
        const sb = bTerm / norm;
        outX[v] = ca * relX - sb * relY + qStarX;
        outY[v] = sb * relX + ca * relY + qStarY;
      }
    }
  }

  function deformPolylineViaMesh(pts, mesh, geoTable, defX, defY, controls, mode, alpha) {
    if (!Array.isArray(pts)) return [];
    if (!controls || controls.length === 0) return pts.slice();
    const n = pts.length;
    const out = new Array(n);
    const m = mode || "rigid";
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const px = Array.isArray(p) ? Number(p[0] || 0) : Number(p.x || 0);
      const py = Array.isArray(p) ? Number(p[1] || 0) : Number(p.y || 0);
      bindPointToMeshInto(px, py, mesh, _bindOut);
      if (_bindOut.triIdx >= 0) {
        const v0 = _bindOut.v0, v1 = _bindOut.v1, v2 = _bindOut.v2;
        const b0 = _bindOut.b0, b1 = _bindOut.b1, b2 = _bindOut.b2;
        out[i] = [
          b0 * defX[v0] + b1 * defX[v1] + b2 * defX[v2],
          b0 * defY[v0] + b1 * defY[v1] + b2 * defY[v2]
        ];
      } else {
        out[i] = evalGeodesicMLS(px, py, mesh, geoTable, controls, m, alpha, _bindOut);
      }
    }
    return out;
  }

  function drawInternalMesh(ctx, deformedVerts, triangles, opts) {
    if (!ctx || !Array.isArray(deformedVerts) || !Array.isArray(triangles) || triangles.length === 0) return;
    const options = opts || {};
    const heatDists = options.heatDists || null;
    const heatRange = Math.max(20, Number(options.heatRange) || 140);
    const wireColor = options.wireColor || "rgba(126, 224, 255, 0.34)";
    const lineWidth = Number(options.lineWidth || 0.8);

    ctx.save();
    if (heatDists) {
      for (let i = 0; i < triangles.length; i++) {
        const t = triangles[i];
        const d0 = heatDists[t[0]], d1 = heatDists[t[1]], d2 = heatDists[t[2]];
        if (!Number.isFinite(d0) || !Number.isFinite(d1) || !Number.isFinite(d2)) continue;
        const dAvg = (d0 + d1 + d2) / 3;
        const f = clamp(1 - dAvg / heatRange, 0, 1);
        if (f <= 0.01) continue;
        const a = deformedVerts[t[0]], b = deformedVerts[t[1]], c = deformedVerts[t[2]];
        ctx.fillStyle = "rgba(56, 189, 248, " + (0.06 + 0.42 * f * f).toFixed(3) + ")";
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (options.showWire !== false) {
      ctx.strokeStyle = wireColor;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (let i = 0; i < triangles.length; i++) {
        const t = triangles[i];
        const a = deformedVerts[t[0]], b = deformedVerts[t[1]], c = deformedVerts[t[2]];
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.closePath();
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function inverseMapWithMesh(targetX, targetY, mesh, geoTable, controls, mode, alpha) {
    if (!controls || controls.length === 0) return [targetX, targetY];
    if (!mesh || !mesh.verts || mesh.verts.length === 0 || !geoTable) {
      return inverseMap(targetX, targetY, controls, mode, alpha);
    }
    const m = mode || "rigid";
    let rx = targetX;
    let ry = targetY;
    const h = 0.5;
    for (let iter = 0; iter < 10; iter++) {
      const mapped = evalGeodesicMLS(rx, ry, mesh, geoTable, controls, m, alpha);
      const errX = targetX - mapped[0];
      const errY = targetY - mapped[1];
      if (errX * errX + errY * errY < 1e-6) break;
      const mx = evalGeodesicMLS(rx + h, ry, mesh, geoTable, controls, m, alpha);
      const my = evalGeodesicMLS(rx, ry + h, mesh, geoTable, controls, m, alpha);
      const j00 = (mx[0] - mapped[0]) / h;
      const j10 = (mx[1] - mapped[1]) / h;
      const j01 = (my[0] - mapped[0]) / h;
      const j11 = (my[1] - mapped[1]) / h;
      const det = j00 * j11 - j01 * j10;
      if (Math.abs(det) > 1e-5) {
        const dx = (j11 * errX - j01 * errY) / det;
        const dy = (-j10 * errX + j00 * errY) / det;
        rx += clamp(dx, -60, 60);
        ry += clamp(dy, -60, 60);
      } else {
        rx += errX * 0.5;
        ry += errY * 0.5;
      }
    }
    return [rx, ry];
  }

  function computeLocalScale(vx, vy, controls, mode, alpha) {
    if (!controls || controls.length === 0) return 1.0;
    const eps = 2.0;
    const p0 = evalMLS(vx, vy, controls, mode || "rigid", alpha);
    const px = evalMLS(vx + eps, vy, controls, mode || "rigid", alpha);
    const py = evalMLS(vx, vy + eps, controls, mode || "rigid", alpha);
    const sx = Math.hypot(px[0] - p0[0], px[1] - p0[1]) / eps;
    const sy = Math.hypot(py[0] - p0[0], py[1] - p0[1]) / eps;
    return clamp((sx + sy) * 0.5, 0.45, 2.6);
  }

  function traceSmoothPath(ctx, pts, closed, smooth) {
    const n = Array.isArray(pts) ? pts.length : 0;
    if (n === 0) return;
    const useSmooth = smooth !== false && n >= 3 && typeof ctx.bezierCurveTo === "function";
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (!useSmooth) {
      for (let i = 1; i < n; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (closed) ctx.closePath();
      return;
    }
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[closed ? (i + 1) % n : i + 1];
      const p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1]);
    }
    if (closed) ctx.closePath();
  }

  function ptsToSvgPathD(pts, closed, smooth) {
    const n = Array.isArray(pts) ? pts.length : 0;
    if (n === 0) return "";
    const f = (v) => Number(v || 0).toFixed(2);
    if (smooth === false || n < 3) {
      let d = "M " + f(pts[0][0]) + " " + f(pts[0][1]);
      for (let i = 1; i < n; i++) {
        d += " L " + f(pts[i][0]) + " " + f(pts[i][1]);
      }
      if (closed) d += " Z";
      return d;
    }
    let d = "M " + f(pts[0][0]) + " " + f(pts[0][1]);
    const count = closed ? n : n - 1;
    for (let i = 0; i < count; i++) {
      const p0 = pts[closed ? (i - 1 + n) % n : Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[closed ? (i + 1) % n : i + 1];
      const p3 = pts[closed ? (i + 2) % n : Math.min(n - 1, i + 2)];
      const c1x = p1[0] + (p2[0] - p0[0]) / 6;
      const c1y = p1[1] + (p2[1] - p0[1]) / 6;
      const c2x = p2[0] - (p3[0] - p1[0]) / 6;
      const c2y = p2[1] - (p3[1] - p1[1]) / 6;
      d += " C " + f(c1x) + " " + f(c1y) + ", " + f(c2x) + " " + f(c2y) + ", " + f(p2[0]) + " " + f(p2[1]);
    }
    if (closed) d += " Z";
    return d;
  }

  function exportDeformedSvg(deformedLayers, opts) {
    const smooth = !opts || opts.smooth !== false;
    const viewBox = (opts && opts.viewBox) || "-140 -140 280 280";
    const lines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + viewBox + '" width="560" height="560">'
    ];
    for (let i = 0; i < (deformedLayers ? deformedLayers.length : 0); i++) {
      const layer = deformedLayers[i];
      if (!layer || !Array.isArray(layer.pts) || layer.pts.length === 0) continue;
      const d = ptsToSvgPathD(layer.pts, layer.closed !== false, smooth);
      if (!d) continue;
      const fill = layer.fill && layer.fill !== "none" && layer.fill !== "transparent" ? layer.fill : "none";
      const stroke = layer.stroke && layer.stroke !== "none" ? layer.stroke : "none";
      const sw = Number(layer.effectiveStrokeW !== undefined ? layer.effectiveStrokeW : (layer.strokeW || 0));
      const op = layer.alpha !== undefined ? clamp(Number(layer.alpha), 0, 1) : 1;
      lines.push(
        '  <path d="' + d + '" fill="' + fill + '" stroke="' + stroke +
        '" stroke-width="' + sw.toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round" opacity="' + op.toFixed(2) + '" />'
      );
    }
    lines.push("</svg>");
    return lines.join("\n");
  }

  function samplePinState(pin, frame) {
    const base = {
      x: pin.x !== undefined ? Number(pin.x) : Number(pin.rx || 0),
      y: pin.y !== undefined ? Number(pin.y) : Number(pin.ry || 0),
      rotDeg: Number(pin.rotDeg || 0),
      scale: pin.scale !== undefined ? Number(pin.scale) : 1
    };
    const keys = Array.isArray(pin.keys) ? pin.keys : [];
    if (!keys.length) return base;
    const sorted = keys.slice().sort((a, b) => Number(a.f || 0) - Number(b.f || 0));
    if (sorted.length === 1 || frame <= Number(sorted[0].f || 0)) {
      const k = sorted[0];
      return {
        x: k.x !== undefined ? Number(k.x) : base.x,
        y: k.y !== undefined ? Number(k.y) : base.y,
        rotDeg: k.rotDeg !== undefined ? Number(k.rotDeg) : base.rotDeg,
        scale: k.scale !== undefined ? Number(k.scale) : base.scale
      };
    }
    const last = sorted[sorted.length - 1];
    if (frame >= Number(last.f || 0)) {
      return {
        x: last.x !== undefined ? Number(last.x) : base.x,
        y: last.y !== undefined ? Number(last.y) : base.y,
        rotDeg: last.rotDeg !== undefined ? Number(last.rotDeg) : base.rotDeg,
        scale: last.scale !== undefined ? Number(last.scale) : base.scale
      };
    }
    let prev = sorted[0];
    let next = last;
    for (let i = 0; i < sorted.length - 1; i++) {
      const fa = Number(sorted[i].f || 0);
      const fb = Number(sorted[i + 1].f || 0);
      if (frame >= fa && frame <= fb) {
        prev = sorted[i];
        next = sorted[i + 1];
        break;
      }
    }
    const span = Math.max(0.0001, Number(next.f || 0) - Number(prev.f || 0));
    const rawT = clamp((frame - Number(prev.f || 0)) / span, 0, 1);
    const t = easeValue(rawT, prev.ease || "easeInOut");
    const lerp = (a, b) => a + (b - a) * t;
    return {
      x: lerp(prev.x !== undefined ? Number(prev.x) : base.x, next.x !== undefined ? Number(next.x) : base.x),
      y: lerp(prev.y !== undefined ? Number(prev.y) : base.y, next.y !== undefined ? Number(next.y) : base.y),
      rotDeg: lerp(prev.rotDeg !== undefined ? Number(prev.rotDeg) : base.rotDeg, next.rotDeg !== undefined ? Number(next.rotDeg) : base.rotDeg),
      scale: lerp(prev.scale !== undefined ? Number(prev.scale) : base.scale, next.scale !== undefined ? Number(next.scale) : base.scale)
    };
  }

  function sampleSketchTrack(track, tLoop) {
    if (!Array.isArray(track) || track.length === 0) return null;
    if (track.length === 1) return track[0];
    let prev = track[0];
    let next = track[track.length - 1];
    for (let i = 0; i < track.length - 1; i++) {
      if (tLoop >= track[i].t && tLoop <= track[i + 1].t) {
        prev = track[i];
        next = track[i + 1];
        break;
      }
    }
    if (tLoop > next.t) return next;
    const span = Math.max(0.0001, next.t - prev.t);
    const u = clamp((tLoop - prev.t) / span, 0, 1);
    return {
      dx: (prev.dx || 0) + ((next.dx || 0) - (prev.dx || 0)) * u,
      dy: (prev.dy || 0) + ((next.dy || 0) - (prev.dy || 0)) * u,
      rotDeg: (prev.rotDeg || 0) + ((next.rotDeg || 0) - (prev.rotDeg || 0)) * u
    };
  }

  function stepJellyState(jellyState, pins, dt) {
    if (!jellyState || !Array.isArray(pins)) return;
    const stepDt = clamp(Number(dt) || 0.016, 0.001, 0.05);
    const stiffness = 95;
    const damping = 5.2;
    const gravity = 90;
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      if (!p || !p.id) continue;
      let st = jellyState[p.id];
      const baseX = p.x !== undefined ? Number(p.x) : Number(p.rx || 0);
      const baseY = p.y !== undefined ? Number(p.y) : Number(p.ry || 0);
      if (!st) {
        st = { x: baseX, y: baseY, vx: 0, vy: 0 };
        jellyState[p.id] = st;
      }
      if (p.locked) {
        st.x = Number(p.rx || 0);
        st.y = Number(p.ry || 0);
        st.vx = 0;
        st.vy = 0;
        continue;
      }
      const ax = (baseX - st.x) * stiffness - st.vx * damping;
      const ay = (baseY - st.y) * stiffness - st.vy * damping + gravity;
      st.vx += ax * stepDt;
      st.vy += ay * stepDt;
      st.x += st.vx * stepDt;
      st.y += st.vy * stepDt;
    }
  }

  function impulseJellyState(jellyState, pins, strength) {
    if (!jellyState || !Array.isArray(pins)) return;
    const power = Number(strength || 360);
    for (let i = 0; i < pins.length; i++) {
      const p = pins[i];
      if (!p || !p.id || p.locked) continue;
      const baseX = p.x !== undefined ? Number(p.x) : Number(p.rx || 0);
      const baseY = p.y !== undefined ? Number(p.y) : Number(p.ry || 0);
      if (!jellyState[p.id]) {
        jellyState[p.id] = { x: baseX, y: baseY, vx: 0, vy: 0 };
      }
      const ang = (i * 2.17 + 0.45) % (Math.PI * 2);
      const mag = power * (0.75 + (i % 3) * 0.25);
      jellyState[p.id].vx += Math.cos(ang) * mag;
      jellyState[p.id].vy += Math.sin(ang) * mag - power * 0.35;
    }
  }

  function evaluatePuppetPins(puppet, timeSec, frame, opts) {
    if (!puppet || !Array.isArray(puppet.pins)) return [];
    const options = opts || {};
    const animMode = options.disableAnim ? "none" : (puppet.animMode || "none");
    const amp = clamp(Number(puppet.animAmp !== undefined ? puppet.animAmp : 1.0), 0, 3);
    const spd = clamp(Number(puppet.animSpeed !== undefined ? puppet.animSpeed : 1.0), 0.1, 5);
    const t = Math.max(0, Number(timeSec) || 0) * spd;
    const f = Number(frame || 0);
    const overridePin = options.overridePin || null;
    const jellyState = options.jellyState || null;
    const sketchDur = Math.max(0.5, Number(puppet.sketchDuration || 3.0));
    const sketchTracks = puppet.sketchTracks || {};

    const out = new Array(puppet.pins.length);
    for (let i = 0; i < puppet.pins.length; i++) {
      const p = puppet.pins[i];
      const rx = Number(p.rx || 0);
      const ry = Number(p.ry || 0);
      const weight = clamp(Number(p.weight !== undefined ? p.weight : 1), 0.1, 8.0);
      const locked = Boolean(p.locked);

      if (overridePin && overridePin.id === p.id) {
        out[i] = {
          id: p.id,
          label: p.label,
          rx,
          ry,
          x: Number(overridePin.x),
          y: Number(overridePin.y),
          rotDeg: Number(overridePin.rotDeg || 0),
          scale: overridePin.scale !== undefined ? Number(overridePin.scale) : 1,
          weight,
          locked
        };
        continue;
      }

      const sampled = samplePinState(p, f);
      let x = sampled.x;
      let y = sampled.y;
      let rotDeg = sampled.rotDeg;
      let scale = sampled.scale;

      if (!locked && animMode !== "none") {
        if (animMode === "jelly") {
          if (jellyState && jellyState[p.id]) {
            x = jellyState[p.id].x;
            y = jellyState[p.id].y;
          } else {
            const ph = t * 5.4 + i * 1.1;
            x += Math.sin(ph) * 6 * amp;
            y += Math.cos(ph * 1.15) * 8 * amp;
          }
        } else if (animMode === "sketch") {
          const track = p.id ? sketchTracks[p.id] : null;
          if (Array.isArray(track) && track.length > 0) {
            const sample = sampleSketchTrack(track, t % sketchDur);
            if (sample) {
              x = rx + (sample.dx || 0);
              y = ry + (sample.dy || 0);
              rotDeg += sample.rotDeg || 0;
            }
          }
        } else if (animMode === "breathe") {
          const ph = t * 2.4 + i * 0.85;
          const dir = Math.atan2(ry, rx);
          const radial = 5.5 * Math.sin(ph) * amp;
          x += Math.cos(dir) * radial + Math.sin(t * 1.4 + i) * 2.5 * amp;
          y += Math.sin(dir) * radial + Math.cos(t * 1.8 + i) * 3.0 * amp;
        } else if (animMode === "wave") {
          const ph = t * 3.8 + i * 0.85;
          x += Math.sin(ph) * 14 * amp;
          y += Math.cos(ph * 0.9) * 10 * amp;
          rotDeg += Math.sin(ph) * 8 * amp;
        } else if (animMode === "groove") {
          const beat = t * 5.2;
          const bounce = Math.abs(Math.sin(beat));
          const sway = Math.sin(beat * 0.5);
          x += sway * 16 * amp * (1 - ry / 140);
          y += ((bounce - 0.5) * 18 - Math.sign(ry) * bounce * 7) * amp;
          rotDeg += sway * 10 * amp;
        }
      }

      out[i] = {
        id: p.id,
        label: p.label,
        rx,
        ry,
        x,
        y,
        rotDeg,
        scale,
        weight,
        locked
      };
    }
    return out;
  }

  function autoGeneratePinsFromPoints(layerPointLists, maxPins) {
    const limit = clamp(Math.round(maxPins || 8), 2, 16);
    const candidates = [];
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (let i = 0; i < (layerPointLists ? layerPointLists.length : 0); i++) {
      const pts = layerPointLists[i];
      if (!Array.isArray(pts) || pts.length === 0) continue;
      for (let k = 0; k < pts.length; k++) {
        const px = pts[k][0];
        const py = pts[k][1];
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      candidates.push(pts[0]);
      if (pts.length > 3) candidates.push(pts[Math.floor(pts.length * 0.33)]);
      if (pts.length > 5) candidates.push(pts[Math.floor(pts.length * 0.66)]);
      candidates.push(pts[pts.length - 1]);
    }

    if (!Number.isFinite(minX)) {
      return [
        { id: "pin_1", label: "Centre", rx: 0, ry: 0, x: 0, y: 0, rotDeg: 0, scale: 1, weight: 1, locked: true },
        { id: "pin_2", label: "Haut", rx: 0, ry: -55, x: 0, y: -55, rotDeg: 0, scale: 1, weight: 1, locked: false },
        { id: "pin_3", label: "Gauche", rx: -55, ry: 20, x: -55, y: 20, rotDeg: 0, scale: 1, weight: 1, locked: false },
        { id: "pin_4", label: "Droite", rx: 55, ry: 20, x: 55, y: 20, rotDeg: 0, scale: 1, weight: 1, locked: false }
      ];
    }

    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const span = Math.max(24, Math.hypot(maxX - minX, maxY - minY));
    const minSpacing = clamp(span * 0.18, 22, 46);

    const pins = [
      {
        id: "pin_1",
        label: "Ancrage",
        rx: Math.round(cx * 10) / 10,
        ry: Math.round(cy * 10) / 10,
        x: Math.round(cx * 10) / 10,
        y: Math.round(cy * 10) / 10,
        rotDeg: 0,
        scale: 1,
        weight: 1.2,
        locked: true
      }
    ];

    // Sort candidates by distance from center (extremities first)
    const sorted = candidates
      .slice()
      .sort((a, b) => Math.hypot(b[0] - cx, b[1] - cy) - Math.hypot(a[0] - cx, a[1] - cy));

    for (let i = 0; i < sorted.length && pins.length < limit; i++) {
      const c = sorted[i];
      let tooClose = false;
      for (let j = 0; j < pins.length; j++) {
        if (Math.hypot(c[0] - pins[j].rx, c[1] - pins[j].ry) < minSpacing) {
          tooClose = true;
          break;
        }
      }
      if (!tooClose) {
        const idx = pins.length + 1;
        pins.push({
          id: "pin_" + idx,
          label: "Épingle " + idx,
          rx: Math.round(c[0] * 10) / 10,
          ry: Math.round(c[1] * 10) / 10,
          x: Math.round(c[0] * 10) / 10,
          y: Math.round(c[1] * 10) / 10,
          rotDeg: 0,
          scale: 1,
          weight: 1.0,
          locked: false
        });
      }
    }
    return pins;
  }

  const api = {
    subdividePolyline,
    ellipsePoints,
    transformPoints,
    expandPins,
    evalMLS,
    deformPoints,
    inverseMap,
    pointInPolygon,
    distToPolylineSq,
    isInsideLayersMatter,
    buildInternalMesh,
    bindPointToMesh,
    computeGeodesicPinTable,
    evalGeodesicMLS,
    deformPointsWithMesh,
    deformMeshVertices,
    prepareMeshDeformer,
    deformMeshVerticesFast,
    deformPolylineViaMesh,
    drawInternalMesh,
    inverseMapWithMesh,
    computeLocalScale,
    traceSmoothPath,
    ptsToSvgPathD,
    exportDeformedSvg,
    samplePinState,
    sampleSketchTrack,
    stepJellyState,
    impulseJellyState,
    evaluatePuppetPins,
    autoGeneratePinsFromPoints
  };

  if (typeof window !== "undefined") window.H2PuppetMLS = api;
  if (typeof rootScope !== "undefined") rootScope.H2PuppetMLS = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
