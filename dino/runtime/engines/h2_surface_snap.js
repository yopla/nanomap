// Moteur de raycast et de snap multi-surfaces (BVH sur meshes importes + 7 murs analytiques H2).
// Partage par les marcheurs 3D (h2_mesh_walker.js, etc.).
(function () {
  const bvhCache = typeof WeakMap !== "undefined" ? new WeakMap() : null;

  function dot(ax, ay, az, bx, by, bz) {
    return ax * bx + ay * by + az * bz;
  }

  function norm3(x, y, z) {
    const l = Math.hypot(x, y, z);
    if (l < 1e-8) return [0, 1, 0];
    return [x / l, y / l, z / l];
  }

  function buildMeshBVH(rawPositions) {
    if (!rawPositions || rawPositions.length < 9) {
      return {
        rawPositions: rawPositions || new Float32Array(0),
        triCount: 0,
        triIndices: new Int32Array(0),
        nodeMin: new Float32Array(0),
        nodeMax: new Float32Array(0),
        nodeLeft: new Int32Array(0),
        nodeRight: new Int32Array(0),
        nodeStart: new Int32Array(0),
        nodeCount: new Int32Array(0),
        rootCount: 0
      };
    }

    const triCount = Math.floor(rawPositions.length / 9);
    const triIndices = new Int32Array(triCount);
    const triMinX = new Float32Array(triCount);
    const triMinY = new Float32Array(triCount);
    const triMinZ = new Float32Array(triCount);
    const triMaxX = new Float32Array(triCount);
    const triMaxY = new Float32Array(triCount);
    const triMaxZ = new Float32Array(triCount);
    const triCx = new Float32Array(triCount);
    const triCy = new Float32Array(triCount);
    const triCz = new Float32Array(triCount);

    for (let t = 0; t < triCount; t++) {
      triIndices[t] = t;
      const i = t * 9;
      const ax = rawPositions[i], ay = rawPositions[i + 1], az = rawPositions[i + 2];
      const bx = rawPositions[i + 3], by = rawPositions[i + 4], bz = rawPositions[i + 5];
      const cx = rawPositions[i + 6], cy = rawPositions[i + 7], cz = rawPositions[i + 8];
      triMinX[t] = Math.min(ax, bx, cx);
      triMinY[t] = Math.min(ay, by, cy);
      triMinZ[t] = Math.min(az, bz, cz);
      triMaxX[t] = Math.max(ax, bx, cx);
      triMaxY[t] = Math.max(ay, by, cy);
      triMaxZ[t] = Math.max(az, bz, cz);
      triCx[t] = (ax + bx + cx) / 3.0;
      triCy[t] = (ay + by + cy) / 3.0;
      triCz[t] = (az + bz + cz) / 3.0;
    }

    const maxNodes = Math.max(1, triCount * 2);
    const nodeMin = new Float32Array(maxNodes * 3);
    const nodeMax = new Float32Array(maxNodes * 3);
    const nodeLeft = new Int32Array(maxNodes);
    const nodeRight = new Int32Array(maxNodes);
    const nodeStart = new Int32Array(maxNodes);
    const nodeCount = new Int32Array(maxNodes);
    nodeLeft.fill(-1);
    nodeRight.fill(-1);

    let nextNode = 0;

    function buildNode(start, count) {
      const idx = nextNode++;
      let minX = Infinity, minY = Infinity, minZ = Infinity;
      let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      let cMinX = Infinity, cMinY = Infinity, cMinZ = Infinity;
      let cMaxX = -Infinity, cMaxY = -Infinity, cMaxZ = -Infinity;

      const end = start + count;
      for (let k = start; k < end; k++) {
        const t = triIndices[k];
        if (triMinX[t] < minX) minX = triMinX[t];
        if (triMinY[t] < minY) minY = triMinY[t];
        if (triMinZ[t] < minZ) minZ = triMinZ[t];
        if (triMaxX[t] > maxX) maxX = triMaxX[t];
        if (triMaxY[t] > maxY) maxY = triMaxY[t];
        if (triMaxZ[t] > maxZ) maxZ = triMaxZ[t];

        const cx = triCx[t], cy = triCy[t], cz = triCz[t];
        if (cx < cMinX) cMinX = cx;
        if (cy < cMinY) cMinY = cy;
        if (cz < cMinZ) cMinZ = cz;
        if (cx > cMaxX) cMaxX = cx;
        if (cy > cMaxY) cMaxY = cy;
        if (cz > cMaxZ) cMaxZ = cz;
      }

      const n3 = idx * 3;
      nodeMin[n3] = minX;
      nodeMin[n3 + 1] = minY;
      nodeMin[n3 + 2] = minZ;
      nodeMax[n3] = maxX;
      nodeMax[n3 + 1] = maxY;
      nodeMax[n3 + 2] = maxZ;

      if (count <= 6) {
        nodeStart[idx] = start;
        nodeCount[idx] = count;
        return idx;
      }

      const ex = cMaxX - cMinX;
      const ey = cMaxY - cMinY;
      const ez = cMaxZ - cMinZ;
      let cArr = triCx;
      let midVal = 0.5 * (cMinX + cMaxX);
      let span = ex;
      if (ey > span) {
        span = ey;
        cArr = triCy;
        midVal = 0.5 * (cMinY + cMaxY);
      }
      if (ez > span) {
        span = ez;
        cArr = triCz;
        midVal = 0.5 * (cMinZ + cMaxZ);
      }

      let mid = start;
      if (span > 1e-7) {
        let i = start;
        let j = end - 1;
        while (i <= j) {
          if (cArr[triIndices[i]] <= midVal) {
            i++;
          } else {
            const tmp = triIndices[i];
            triIndices[i] = triIndices[j];
            triIndices[j] = tmp;
            j--;
          }
        }
        mid = i;
      }

      if (mid <= start || mid >= end) {
        mid = start + (count >> 1);
      }

      nodeStart[idx] = -1;
      nodeCount[idx] = 0;
      nodeLeft[idx] = buildNode(start, mid - start);
      nodeRight[idx] = buildNode(mid, end - mid);
      return idx;
    }

    buildNode(0, triCount);

    return {
      rawPositions,
      triCount,
      triIndices,
      nodeMin,
      nodeMax,
      nodeLeft,
      nodeRight,
      nodeStart,
      nodeCount,
      rootCount: nextNode
    };
  }

  function getOrBuildBVH(rawPositions) {
    if (!rawPositions) return null;
    if (bvhCache) {
      let cached = bvhCache.get(rawPositions);
      if (!cached) {
        cached = buildMeshBVH(rawPositions);
        bvhCache.set(rawPositions, cached);
      }
      return cached;
    }
    return buildMeshBVH(rawPositions);
  }

  function rayAabbDist(ox, oy, oz, invDx, invDy, invDz, nodeMin, nodeMax, idx, maxDist) {
    const n3 = idx * 3;
    const t0x = (nodeMin[n3] - ox) * invDx;
    const t1x = (nodeMax[n3] - ox) * invDx;
    const t0y = (nodeMin[n3 + 1] - oy) * invDy;
    const t1y = (nodeMax[n3 + 1] - oy) * invDy;
    const t0z = (nodeMin[n3 + 2] - oz) * invDz;
    const t1z = (nodeMax[n3 + 2] - oz) * invDz;

    const tmin = Math.max(
      Math.min(t0x, t1x),
      Math.min(t0y, t1y),
      Math.min(t0z, t1z),
      0.0
    );
    const tmax = Math.min(
      Math.max(t0x, t1x),
      Math.max(t0y, t1y),
      Math.max(t0z, t1z),
      maxDist
    );
    return tmax >= tmin ? tmin : Infinity;
  }

  const STACK_BUF = new Int32Array(256);

  function raycastBVH(bvh, origin, dir, maxDist) {
    if (!bvh || bvh.triCount <= 0 || bvh.rootCount <= 0) {
      return { hit: false, dist: Infinity, point: null, normal: null, triIndex: -1 };
    }
    const ox = origin[0], oy = origin[1], oz = origin[2];
    const dx = dir[0], dy = dir[1], dz = dir[2];
    const invDx = Math.abs(dx) > 1e-10 ? 1.0 / dx : (dx >= 0 ? 1e10 : -1e10);
    const invDy = Math.abs(dy) > 1e-10 ? 1.0 / dy : (dy >= 0 ? 1e10 : -1e10);
    const invDz = Math.abs(dz) > 1e-10 ? 1.0 / dz : (dz >= 0 ? 1e10 : -1e10);

    let bestT = maxDist > 0 ? maxDist : 1e6;
    let bestTri = -1;
    let bestNx = 0, bestNy = 1, bestNz = 0;

    const { rawPositions, triIndices, nodeMin, nodeMax, nodeLeft, nodeRight, nodeStart, nodeCount } = bvh;

    if (rayAabbDist(ox, oy, oz, invDx, invDy, invDz, nodeMin, nodeMax, 0, bestT) === Infinity) {
      return { hit: false, dist: Infinity, point: null, normal: null, triIndex: -1 };
    }

    let sp = 0;
    STACK_BUF[sp++] = 0;

    while (sp > 0) {
      const nodeIdx = STACK_BUF[--sp];
      const count = nodeCount[nodeIdx];
      if (count > 0) {
        const start = nodeStart[nodeIdx];
        const end = start + count;
        for (let k = start; k < end; k++) {
          const tri = triIndices[k];
          const i = tri * 9;
          const ax = rawPositions[i], ay = rawPositions[i + 1], az = rawPositions[i + 2];
          const e1x = rawPositions[i + 3] - ax;
          const e1y = rawPositions[i + 4] - ay;
          const e1z = rawPositions[i + 5] - az;
          const e2x = rawPositions[i + 6] - ax;
          const e2y = rawPositions[i + 7] - ay;
          const e2z = rawPositions[i + 8] - az;

          // Moller-Trumbore double-face
          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-8 && det < 1e-8) continue;

          const invDet = 1.0 / det;
          const tx = ox - ax, ty = oy - ay, tz = oz - az;
          const u = (tx * px + ty * py + tz * pz) * invDet;
          if (u < -1e-5 || u > 1.00001) continue;

          const qx = ty * e1z - tz * e1y;
          const qy = tz * e1x - tx * e1z;
          const qz = tx * e1y - ty * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * invDet;
          if (v < -1e-5 || u + v > 1.00002) continue;

          const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
          if (t > 1e-5 && t < bestT) {
            bestT = t;
            bestTri = tri;
            bestNx = e1y * e2z - e1z * e2y;
            bestNy = e1z * e2x - e1x * e2z;
            bestNz = e1x * e2y - e1y * e2x;
          }
        }
      } else {
        const left = nodeLeft[nodeIdx];
        const right = nodeRight[nodeIdx];
        const dL = left >= 0 ? rayAabbDist(ox, oy, oz, invDx, invDy, invDz, nodeMin, nodeMax, left, bestT) : Infinity;
        const dR = right >= 0 ? rayAabbDist(ox, oy, oz, invDx, invDy, invDz, nodeMin, nodeMax, right, bestT) : Infinity;
        if (dL < Infinity && dR < Infinity) {
          if (dL < dR) {
            if (sp + 2 < STACK_BUF.length) {
              STACK_BUF[sp++] = right;
              STACK_BUF[sp++] = left;
            }
          } else {
            if (sp + 2 < STACK_BUF.length) {
              STACK_BUF[sp++] = left;
              STACK_BUF[sp++] = right;
            }
          }
        } else if (dL < Infinity && sp + 1 < STACK_BUF.length) {
          STACK_BUF[sp++] = left;
        } else if (dR < Infinity && sp + 1 < STACK_BUF.length) {
          STACK_BUF[sp++] = right;
        }
      }
    }

    if (bestTri < 0) {
      return { hit: false, dist: Infinity, point: null, normal: null, triIndex: -1 };
    }

    const n = norm3(bestNx, bestNy, bestNz);
    if (dot(n[0], n[1], n[2], dx, dy, dz) > 0.0) {
      n[0] = -n[0];
      n[1] = -n[1];
      n[2] = -n[2];
    }

    return {
      hit: true,
      dist: bestT,
      point: [ox + dx * bestT, oy + dy * bestT, oz + dz * bestT],
      normal: n,
      triIndex: bestTri
    };
  }

  function rotateZXY(x, y, z, rx, ry, rz) {
    const cz = Math.cos(rz), sz = Math.sin(rz);
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = x * cz - y * sz;
    const y1 = x * sz + y * cz;
    const z1 = z;
    const x2 = x1;
    const y2 = y1 * cx - z1 * sx;
    const z2 = y1 * sx + z1 * cx;
    return [
      x2 * cy + z2 * sy,
      y2,
      -x2 * sy + z2 * cy
    ];
  }

  function rotateInvZXY(x, y, z, rx, ry, rz) {
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const cz = Math.cos(rz), sz = Math.sin(rz);
    // Inverse Ry
    const x2 = x * cy - z * sy;
    const y2 = y;
    const z2 = x * sy + z * cy;
    // Inverse Rx
    const x1 = x2;
    const y1 = y2 * cx + z2 * sx;
    const z1 = -y2 * sx + z2 * cx;
    // Inverse Rz
    return [
      x1 * cz + y1 * sz,
      -x1 * sz + y1 * cz,
      z1
    ];
  }

  function raycastMeshSource(source, origin, dir, maxDist) {
    if (!source || !source.rawPositions || source.rawPositions.length < 9) {
      return { hit: false, dist: Infinity };
    }
    const bvh = getOrBuildBVH(source.rawPositions);
    if (!bvh || bvh.triCount <= 0) {
      return { hit: false, dist: Infinity };
    }
    const transforms = Array.isArray(source.transforms) && source.transforms.length
      ? source.transforms
      : [{ pos: [0, 0, 0], scale: 1.0, offset: [0, 0, 0], rotX: 0, rotY: 0, rotZ: 0 }];

    const dirN = norm3(dir[0], dir[1], dir[2]);
    const effMax = maxDist > 0 ? maxDist : 50.0;
    let best = { hit: false, dist: effMax };

    for (let i = 0; i < transforms.length; i++) {
      const tr = transforms[i];
      const sc = Number(tr.scale);
      if (!(sc > 1e-6)) continue;
      const pos = tr.pos || [0, 0, 0];
      const off = tr.offset || [0, 0, 0];
      const rx = Number(tr.rotX) || 0;
      const ry = Number(tr.rotY) || 0;
      const rz = Number(tr.rotZ) || 0;

      const wx = origin[0] - (pos[0] || 0);
      const wy = origin[1] - (pos[1] || 0);
      const wz = origin[2] - (pos[2] || 0);
      const loRot = rotateInvZXY(wx, wy, wz, rx, ry, rz);
      const invSc = 1.0 / sc;
      const localOrigin = [
        loRot[0] * invSc + (off[0] || 0),
        loRot[1] * invSc + (off[1] || 0),
        loRot[2] * invSc + (off[2] || 0)
      ];
      const localDirRaw = rotateInvZXY(dirN[0], dirN[1], dirN[2], rx, ry, rz);
      const localDir = norm3(localDirRaw[0], localDirRaw[1], localDirRaw[2]);
      const localMaxDist = best.dist * invSc;

      const hit = raycastBVH(bvh, localOrigin, localDir, localMaxDist);
      if (!hit.hit) continue;

      const worldDist = hit.dist * sc;
      if (worldDist >= best.dist) continue;

      const sx = (hit.point[0] - (off[0] || 0)) * sc;
      const sy = (hit.point[1] - (off[1] || 0)) * sc;
      const sz = (hit.point[2] - (off[2] || 0)) * sc;
      const wpRot = rotateZXY(sx, sy, sz, rx, ry, rz);
      const worldPt = [
        wpRot[0] + (pos[0] || 0),
        wpRot[1] + (pos[1] || 0),
        wpRot[2] + (pos[2] || 0)
      ];
      const wnRaw = rotateZXY(hit.normal[0], hit.normal[1], hit.normal[2], rx, ry, rz);
      const worldN = norm3(wnRaw[0], wnRaw[1], wnRaw[2]);
      if (dot(worldN[0], worldN[1], worldN[2], dirN[0], dirN[1], dirN[2]) > 0.0) {
        worldN[0] = -worldN[0];
        worldN[1] = -worldN[1];
        worldN[2] = -worldN[2];
      }

      best = {
        hit: true,
        dist: worldDist,
        point: worldPt,
        normal: worldN,
        sourceId: source.id || "mesh",
        kind: "mesh",
        instanceIndex: i,
        triIndex: hit.triIndex
      };
    }

    return best.hit ? best : { hit: false, dist: Infinity };
  }

  function raycastWalls(planes, origin, dir, maxDist) {
    if (!Array.isArray(planes) || !planes.length) {
      return { hit: false, dist: Infinity };
    }
    const G = typeof window !== "undefined" ? window.H2CreatureGeom : null;
    const dirN = norm3(dir[0], dir[1], dir[2]);
    let bestT = maxDist > 0 ? maxDist : 50.0;
    let bestHit = null;

    for (let i = 0; i < planes.length; i++) {
      const pl = planes[i];
      if (!pl || !pl.normal || !pl.p0) continue;
      const denom = dot(dirN[0], dirN[1], dirN[2], pl.normal[0], pl.normal[1], pl.normal[2]);
      if (Math.abs(denom) < 1e-6) continue;
      const t = (pl.d - dot(origin[0], origin[1], origin[2], pl.normal[0], pl.normal[1], pl.normal[2])) / denom;
      if (t <= 1e-5 || t >= bestT) continue;

      const hitPt = [
        origin[0] + dirN[0] * t,
        origin[1] + dirN[1] * t,
        origin[2] + dirN[2] * t
      ];

      let u = 0.5, v = 0.5;
      if (G && typeof G.pointToWallUV === "function") {
        const uv = G.pointToWallUV(hitPt, pl, false);
        u = uv.u;
        v = uv.v;
      } else {
        const dx = hitPt[0] - pl.p0[0];
        const dy = hitPt[1] - pl.p0[1];
        const dz = hitPt[2] - pl.p0[2];
        u = (dx * pl.edgeU[0] + dy * pl.edgeU[1] + dz * pl.edgeU[2]) * pl.invU2;
        v = (dx * pl.edgeV[0] + dy * pl.edgeV[1] + dz * pl.edgeV[2]) * pl.invV2;
      }

      if (u < -0.015 || u > 1.015 || v < -0.015 || v > 1.015) continue;

      const n = [pl.normal[0], pl.normal[1], pl.normal[2]];
      if (dot(n[0], n[1], n[2], dirN[0], dirN[1], dirN[2]) > 0.0) {
        n[0] = -n[0];
        n[1] = -n[1];
        n[2] = -n[2];
      }

      bestT = t;
      bestHit = {
        hit: true,
        dist: t,
        point: hitPt,
        normal: n,
        wallIdx: pl.index !== undefined ? pl.index : i,
        wallName: pl.name || ("WALL_" + i),
        u,
        v,
        kind: "wall"
      };
    }

    return bestHit || { hit: false, dist: Infinity };
  }

  function raycastSurfaces(scene, origin, dir, maxDist) {
    const sc = scene || {};
    const mode = sc.surfaceMode || "mesh_walls";
    const effMax = maxDist > 0 ? maxDist : 50.0;
    let best = { hit: false, dist: effMax };

    if (mode !== "walls" && Array.isArray(sc.meshSources)) {
      for (let i = 0; i < sc.meshSources.length; i++) {
        const src = sc.meshSources[i];
        if (!src) continue;
        const h = raycastMeshSource(src, origin, dir, best.dist);
        if (h.hit && h.dist < best.dist) {
          best = h;
        }
      }
    }

    if (mode !== "mesh" && Array.isArray(sc.wallPlanes) && sc.wallPlanes.length > 0) {
      const h = raycastWalls(sc.wallPlanes, origin, dir, best.dist);
      if (h.hit && h.dist < best.dist) {
        best = h;
      }
    }

    return best.hit ? best : { hit: false, dist: Infinity };
  }

  function acceptCameraFacing(hit, cameraPos, cameraFacingOnly, minCamDot) {
    if (!hit || !hit.hit) return false;
    if (!cameraFacingOnly || !cameraPos) return true;
    const toCam = norm3(
      cameraPos[0] - hit.point[0],
      cameraPos[1] - hit.point[1],
      cameraPos[2] - hit.point[2]
    );
    const minD = minCamDot !== undefined ? minCamDot : 0.0;
    return dot(hit.normal[0], hit.normal[1], hit.normal[2], toCam[0], toCam[1], toCam[2]) > minD;
  }

  function snapToSurface(scene, pt, upHint, searchDist, opts) {
    const o = opts || {};
    const sDist = searchDist > 0 ? searchDist : 1.5;
    const upLift = (o.upLift !== undefined && o.upLift > 0) ? o.upLift : sDist;
    const up = upHint ? norm3(upHint[0], upHint[1], upHint[2]) : [0, 1, 0];
    const camPos = o.cameraPos || null;
    const camOnly = Boolean(o.cameraFacingOnly);
    const minCamDot = o.minCamDot !== undefined ? o.minCamDot : 0.0;

    // 1. Sonde frontale courte pour grimper les parois / murs / arêtes à 90°
    if (o.forwardDir && o.probeDist > 0) {
      const fwd = norm3(o.forwardDir[0], o.forwardDir[1], o.forwardDir[2]);
      const pH = o.probeHeight !== undefined ? o.probeHeight : 0.08;
      const probeOrig = [pt[0] + up[0] * pH, pt[1] + up[1] * pH, pt[2] + up[2] * pH];
      const fHit = raycastSurfaces(scene, probeOrig, fwd, o.probeDist);
      if (fHit.hit && acceptCameraFacing(fHit, camPos, camOnly, minCamDot)) {
        return fHit;
      }
    }

    // 2. Rayon principal le long de -upHint
    const mainOrig = [
      pt[0] + up[0] * upLift,
      pt[1] + up[1] * upLift,
      pt[2] + up[2] * upLift
    ];
    const mainDir = [-up[0], -up[1], -up[2]];
    const mHit = raycastSurfaces(scene, mainOrig, mainDir, upLift + sDist);
    const maxAttachDrop = (o.maxAttachDrop !== undefined && o.maxAttachDrop > 0) ? o.maxAttachDrop : Infinity;
    const mHitOk = Boolean(mHit.hit && acceptCameraFacing(mHit, camPos, camOnly, minCamDot));
    if (mHitOk && (mHit.dist - upLift) <= maxAttachDrop) {
      return mHit;
    }

    // 3a. Sonde dédiée aux arêtes convexes à 90° (marches, gradins, corniches)
    if (o.forwardDir) {
      const fwd = norm3(o.forwardDir[0], o.forwardDir[1], o.forwardDir[2]);
      const drops = [0.016, 0.032];
      const adv = 0.024;
      for (let di = 0; di < drops.length; di++) {
        const dr = drops[di];
        if (mHit.hit && (mHit.dist - upLift) > 0 && dr >= (mHit.dist - upLift)) continue;
        const cOrig = [
          pt[0] - up[0] * dr + fwd[0] * adv,
          pt[1] - up[1] * dr + fwd[1] * adv,
          pt[2] - up[2] * dr + fwd[2] * adv
        ];
        const cDir = [-fwd[0], -fwd[1], -fwd[2]];
        const cHit = raycastSurfaces(scene, cOrig, cDir, adv + 0.065);
        if (
          cHit.hit &&
          acceptCameraFacing(cHit, camPos, camOnly, minCamDot) &&
          dot(cHit.normal[0], cHit.normal[1], cHit.normal[2], fwd[0], fwd[1], fwd[2]) > 0.35
        ) {
          return cHit;
        }
      }
    }

    if (mHitOk) {
      return mHit;
    }

    // 3. Sonde oblique de contournement d'arête convexe
    if (o.forwardDir) {
      const fwd = norm3(o.forwardDir[0], o.forwardDir[1], o.forwardDir[2]);
      const edgeOrig = [
        pt[0] + up[0] * Math.min(upLift * 0.5, 0.04),
        pt[1] + up[1] * Math.min(upLift * 0.5, 0.04),
        pt[2] + up[2] * Math.min(upLift * 0.5, 0.04)
      ];
      const edgeDir = norm3(
        -up[0] * 0.72 - fwd[0] * 0.68,
        -up[1] * 0.72 - fwd[1] * 0.68,
        -up[2] * 0.72 - fwd[2] * 0.68
      );
      const eHit = raycastSurfaces(scene, edgeOrig, edgeDir, Math.max(sDist * 1.4, upLift + 0.14));
      if (eHit.hit && acceptCameraFacing(eHit, camPos, camOnly, minCamDot)) {
        return eHit;
      }

      // 3b. Sonde optionnelle d'enroulement sous arête fine (banc, poutre, membre de mesh)
      if (o.wrapUnder) {
        const underDrop = Math.min(upLift * 0.55, 0.032);
        const underOrig = [
          pt[0] - up[0] * underDrop,
          pt[1] - up[1] * underDrop,
          pt[2] - up[2] * underDrop
        ];
        const underDir = norm3(
          -fwd[0] * 0.86 - up[0] * 0.50,
          -fwd[1] * 0.86 - up[1] * 0.50,
          -fwd[2] * 0.86 - up[2] * 0.50
        );
        const uHit = raycastSurfaces(scene, underOrig, underDir, Math.max(sDist * 1.1, 0.14));
        if (uHit.hit && acceptCameraFacing(uHit, camPos, camOnly, minCamDot)) {
          return uHit;
        }
      }
    }

    // 4. Rayon de secours depuis la direction caméra
    if (camPos) {
      const toCam = norm3(camPos[0] - pt[0], camPos[1] - pt[1], camPos[2] - pt[2]);
      const camOrig = [
        pt[0] + toCam[0] * (sDist * 1.3),
        pt[1] + toCam[1] * (sDist * 1.3),
        pt[2] + toCam[2] * (sDist * 1.3)
      ];
      const camDir = [-toCam[0], -toCam[1], -toCam[2]];
      const cHit = raycastSurfaces(scene, camOrig, camDir, sDist * 2.6);
      if (cHit.hit && acceptCameraFacing(cHit, camPos, camOnly, minCamDot)) {
        return cHit;
      }
    }

    return { hit: false, dist: Infinity, point: pt.slice(), normal: up };
  }

  function findSpawnPoint(scene, cameraPos) {
    const sc = scene || {};
    const mode = sc.surfaceMode || "mesh_walls";
    const cam = cameraPos || [0, 0.6, 0];

    if (mode !== "walls" && Array.isArray(sc.meshSources) && sc.meshSources.length > 0) {
      const src = sc.meshSources[0];
      if (src && src.bounds && Array.isArray(src.transforms) && src.transforms.length > 0) {
        const b = src.bounds;
        const tr = src.transforms[0];
        const scVal = Number(tr.scale) || 1.0;
        const off = tr.offset || [0, 0, 0];
        const pos = tr.pos || [0, 0, 0];
        const rx = Number(tr.rotX) || 0;
        const ry = Number(tr.rotY) || 0;
        const rz = Number(tr.rotZ) || 0;

        const lc = [
          (b.centerX - (off[0] || 0)) * scVal,
          ((b.minY + b.maxY) * 0.5 - (off[1] || 0)) * scVal,
          (b.centerZ - (off[2] || 0)) * scVal
        ];
        const wcRot = rotateZXY(lc[0], lc[1], lc[2], rx, ry, rz);
        const worldCenter = [wcRot[0] + pos[0], wcRot[1] + pos[1], wcRot[2] + pos[2]];

        const lTop = [
          (b.centerX - (off[0] || 0)) * scVal,
          (b.maxY - (off[1] || 0)) * scVal + 1.0,
          (b.centerZ - (off[2] || 0)) * scVal
        ];
        const wtRot = rotateZXY(lTop[0], lTop[1], lTop[2], rx, ry, rz);
        const worldTop = [wtRot[0] + pos[0], wtRot[1] + pos[1], wtRot[2] + pos[2]];

        const toCenter = norm3(worldCenter[0] - cam[0], worldCenter[1] - cam[1], worldCenter[2] - cam[2]);
        const camHit = raycastMeshSource(src, cam, toCenter, 25.0);
        if (camHit.hit) return camHit;

        const topHit = raycastMeshSource(src, worldTop, [0, -1, 0], 25.0);
        if (topHit.hit) return topHit;
      }
    }

    if (mode !== "mesh" && Array.isArray(sc.wallPlanes) && sc.wallPlanes.length > 0) {
      const floorHit = raycastWalls(sc.wallPlanes, [0, 0.35, 0], [0, -1, 0], 5.0);
      if (floorHit.hit) return floorHit;
      const frontHit = raycastWalls(sc.wallPlanes, [0, 0.6, 0], [0, 0, -1], 8.0);
      if (frontHit.hit) return frontHit;
    }

    return {
      hit: false,
      dist: 0,
      point: [0, 0.01, 0],
      normal: [0, 1, 0],
      kind: "fallback"
    };
  }

  window.H2SurfaceSnap = {
    buildMeshBVH,
    getOrBuildBVH,
    raycastBVH,
    raycastMeshSource,
    raycastWalls,
    raycastSurfaces,
    snapToSurface,
    findSpawnPoint
  };
})();
