// Boîte à outils géométrique et rendu triangle-list partagée pour Pass Collider & Bestioles.
(function () {
  const AVG_WALL_DISTANCE = 1.28;

  function clamp(v, mn, mx) {
    return Math.max(mn, Math.min(mx, v));
  }

  function hexToRgb01(hex) {
    const clean = String(hex || "").trim().replace(/^#/, "");
    if (/^[0-9a-fA-F]{6}$/.test(clean)) {
      return [
        parseInt(clean.slice(0, 2), 16) / 255.0,
        parseInt(clean.slice(2, 4), 16) / 255.0,
        parseInt(clean.slice(4, 6), 16) / 255.0
      ];
    }
    return [0.3, 0.9, 0.65];
  }

  function loadStored(key) {
    try {
      if (typeof localStorage === "undefined") return {};
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : {};
    } catch (_) {
      return {};
    }
  }

  function saveStored(key, obj) {
    try {
      if (typeof localStorage === "undefined") return;
      localStorage.setItem(key, JSON.stringify(obj));
    } catch (_) {}
  }

  function vDot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function vCross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function vNorm(v) {
    const l = Math.hypot(v[0], v[1], v[2]);
    if (l < 1e-8) return [0, 0, 1];
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function vSub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function vAddScaled(a, b, s) {
    return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  }

  function rotMinVec(v, a, b) {
    const c = clamp(vDot(a, b), -1.0, 1.0);
    if (1.0 + c < 1e-5) {
      const ortho = Math.abs(a[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
      const ax = vNorm(vCross(a, ortho));
      const d = vDot(v, ax);
      return [2 * ax[0] * d - v[0], 2 * ax[1] * d - v[1], 2 * ax[2] * d - v[2]];
    }
    const k = vCross(a, b);
    const kv = vCross(k, v);
    const kkv = vCross(k, kv);
    const inv = 1.0 / (1.0 + c);
    return [
      v[0] + kv[0] + kkv[0] * inv,
      v[1] + kv[1] + kkv[1] * inv,
      v[2] + kv[2] + kkv[2] * inv
    ];
  }

  function projectToPlane(v, n) {
    const d = vDot(v, n);
    return [v[0] - n[0] * d, v[1] - n[1] * d, v[2] - n[2] * d];
  }

  function buildAnyTangent(n) {
    const ref = Math.abs(n[1]) < 0.85 ? [0, 1, 0] : [1, 0, 0];
    return vNorm(vCross(ref, n));
  }

  function rotateAroundAxis(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const k = vCross(axis, v);
    const d = vDot(axis, v) * (1.0 - c);
    return [
      v[0] * c + k[0] * s + axis[0] * d,
      v[1] * c + k[1] * s + axis[1] * d,
      v[2] * c + k[2] * s + axis[2] * d
    ];
  }

  function buildRoomPlanes(walls) {
    const list = Array.isArray(walls) ? walls : [];
    const planes = [];
    for (let i = 0; i < list.length; i++) {
      const w = list[i];
      const pts = w && w.quadPoints;
      if (!pts || pts.length < 4) continue;
      const tl = pts[0];
      const tr = pts[1];
      const br = pts[2];
      const bl = pts[3];
      const edgeU = vSub(tr, tl);
      const edgeV = vSub(bl, tl);
      const up = [-edgeV[0], -edgeV[1], -edgeV[2]];
      const normal = vNorm(vCross(edgeU, up));
      const d = vDot(normal, tl);
      const u2 = vDot(edgeU, edgeU);
      const v2 = vDot(edgeV, edgeV);
      const center = [
        (tl[0] + tr[0] + br[0] + bl[0]) * 0.25,
        (tl[1] + tr[1] + br[1] + bl[1]) * 0.25,
        (tl[2] + tr[2] + br[2] + bl[2]) * 0.25
      ];
      planes.push({
        index: i,
        name: w.name || ("WALL_" + i),
        isRoof: Boolean(w.isRoof),
        normal,
        d,
        quad: [tl, tr, br, bl],
        p0: tl,
        edgeU,
        edgeV,
        invU2: u2 > 1e-10 ? 1.0 / u2 : 0.0,
        invV2: v2 > 1e-10 ? 1.0 / v2 : 0.0,
        lenU: Math.sqrt(u2),
        lenV: Math.sqrt(v2),
        center
      });
    }
    return planes;
  }

  function pointToWallUV(pos, pl, clamp01) {
    if (!pl) return { u: 0.5, v: 0.5 };
    const dx = pos[0] - pl.p0[0];
    const dy = pos[1] - pl.p0[1];
    const dz = pos[2] - pl.p0[2];
    let u = (dx * pl.edgeU[0] + dy * pl.edgeU[1] + dz * pl.edgeU[2]) * pl.invU2;
    let v = (dx * pl.edgeV[0] + dy * pl.edgeV[1] + dz * pl.edgeV[2]) * pl.invV2;
    if (clamp01 !== false) {
      u = clamp(u, 0.0, 1.0);
      v = clamp(v, 0.0, 1.0);
    }
    return { u, v };
  }

  function wallUVToPoint(u, v, pl) {
    return [
      pl.p0[0] + pl.edgeU[0] * u + pl.edgeV[0] * v,
      pl.p0[1] + pl.edgeU[1] * u + pl.edgeV[1] * v,
      pl.p0[2] + pl.edgeU[2] * u + pl.edgeV[2] * v
    ];
  }

  function clampInsidePlanes(pos, planes) {
    const p = [pos[0], pos[1], pos[2]];
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < planes.length; i++) {
        const pl = planes[i];
        const sd = vDot(pl.normal, p) - pl.d;
        if (sd < 0.0) {
          p[0] -= pl.normal[0] * sd;
          p[1] -= pl.normal[1] * sd;
          p[2] -= pl.normal[2] * sd;
        }
      }
    }
    return p;
  }

  function rayRoomDistance(origin, dir, planes) {
    let bestT = Infinity;
    let bestWall = -1;
    for (let i = 0; i < planes.length; i++) {
      const pl = planes[i];
      const denom = vDot(pl.normal, dir);
      if (denom < -1e-6) {
        const t = (pl.d - vDot(pl.normal, origin)) / denom;
        if (t > 1e-4 && t < bestT) {
          bestT = t;
          bestWall = i;
        }
      }
    }
    if (!Number.isFinite(bestT) || bestWall < 0) {
      return { hit: false, dist: AVG_WALL_DISTANCE, wallIdx: 0, point: [0, 0, -1], u: 0.5, v: 0.5 };
    }
    const point = vAddScaled(origin, dir, bestT);
    const uv = pointToWallUV(point, planes[bestWall], true);
    return {
      hit: true,
      dist: bestT,
      wallIdx: bestWall,
      point,
      u: uv.u,
      v: uv.v
    };
  }

  function walkOnRoom(startPos, startWallIdx, startFwd, moveVec, planes, allowRoof) {
    let curWall = clamp(startWallIdx | 0, 0, Math.max(0, planes.length - 1));
    let curPos = startPos.slice();
    let curFwd = projectToPlane(startFwd, planes[curWall].normal);
    if (Math.hypot(curFwd[0], curFwd[1], curFwd[2]) < 1e-6) {
      curFwd = buildAnyTangent(planes[curWall].normal);
    } else {
      curFwd = vNorm(curFwd);
    }

    let rem = projectToPlane(moveVec, planes[curWall].normal);

    for (let iter = 0; iter < 5; iter++) {
      const remLen = Math.hypot(rem[0], rem[1], rem[2]);
      if (remLen < 1e-6) break;

      const endPos = [curPos[0] + rem[0], curPos[1] + rem[1], curPos[2] + rem[2]];
      let bestT = 2.0;
      let bestJ = -1;

      for (let j = 0; j < planes.length; j++) {
        if (j === curWall) continue;
        const pl = planes[j];
        const sdEnd = vDot(pl.normal, endPos) - pl.d;
        if (sdEnd < -1e-6) {
          const rate = vDot(pl.normal, rem);
          if (rate < -1e-7) {
            const sdStart = Math.max(0.0, vDot(pl.normal, curPos) - pl.d);
            const tHit = clamp(sdStart / (-rate), 0.0, 1.0);
            if (tHit < bestT) {
              bestT = tHit;
              bestJ = j;
            }
          }
        }
      }

      if (bestJ < 0) {
        curPos = endPos;
        break;
      }

      curPos = [
        curPos[0] + rem[0] * bestT,
        curPos[1] + rem[1] * bestT,
        curPos[2] + rem[2] * bestT
      ];
      let leftover = [
        rem[0] * (1.0 - bestT),
        rem[1] * (1.0 - bestT),
        rem[2] * (1.0 - bestT)
      ];

      const nCur = planes[curWall].normal;
      const nNext = planes[bestJ].normal;

      if (!allowRoof && planes[bestJ].isRoof) {
        const outDot = vDot(leftover, nNext);
        if (outDot < 0) {
          leftover = vAddScaled(leftover, nNext, -1.6 * outDot);
        }
        leftover = projectToPlane(leftover, nCur);
        const fwdOut = vDot(curFwd, nNext);
        if (fwdOut < 0) {
          curFwd = vAddScaled(curFwd, nNext, -1.8 * fwdOut);
        }
        curFwd = projectToPlane(curFwd, nCur);
        if (Math.hypot(curFwd[0], curFwd[1], curFwd[2]) < 1e-6) {
          curFwd = buildAnyTangent(nCur);
        } else {
          curFwd = vNorm(curFwd);
        }
        rem = leftover;
        continue;
      }

      curFwd = rotMinVec(curFwd, nCur, nNext);
      curFwd = projectToPlane(curFwd, nNext);
      if (Math.hypot(curFwd[0], curFwd[1], curFwd[2]) < 1e-6) {
        curFwd = buildAnyTangent(nNext);
      } else {
        curFwd = vNorm(curFwd);
      }

      leftover = rotMinVec(leftover, nCur, nNext);
      rem = projectToPlane(leftover, nNext);
      curWall = bestJ;
    }

    const plFin = planes[curWall];
    const sdFin = vDot(plFin.normal, curPos) - plFin.d;
    curPos = vAddScaled(curPos, plFin.normal, -sdFin);
    curPos = clampInsidePlanes(curPos, planes);

    return {
      pos: curPos,
      wallIdx: curWall,
      normal: plFin.normal,
      forward: curFwd
    };
  }

  function walkOnSphere(u, forward, moveVec, radius) {
    const len = Math.hypot(moveVec[0], moveVec[1], moveVec[2]);
    if (len < 1e-7) {
      const n = [-u[0], -u[1], -u[2]];
      const f = vNorm(projectToPlane(forward, u));
      return { u, pos: [u[0] * radius, u[1] * radius, u[2] * radius], normal: n, forward: f };
    }
    const tang = projectToPlane(moveVec, u);
    const tLen = Math.hypot(tang[0], tang[1], tang[2]);
    if (tLen < 1e-7) {
      const n = [-u[0], -u[1], -u[2]];
      return { u, pos: [u[0] * radius, u[1] * radius, u[2] * radius], normal: n, forward };
    }
    const dirMove = [tang[0] / tLen, tang[1] / tLen, tang[2] / tLen];
    const ang = tLen / Math.max(0.5, radius);
    const cosA = Math.cos(ang);
    const sinA = Math.sin(ang);
    const uNext = vNorm([
      u[0] * cosA + dirMove[0] * sinA,
      u[1] * cosA + dirMove[1] * sinA,
      u[2] * cosA + dirMove[2] * sinA
    ]);
    let fNext = rotMinVec(forward, u, uNext);
    fNext = projectToPlane(fNext, uNext);
    if (Math.hypot(fNext[0], fNext[1], fNext[2]) < 1e-6) {
      fNext = buildAnyTangent(uNext);
    } else {
      fNext = vNorm(fNext);
    }
    return {
      u: uNext,
      pos: [uNext[0] * radius, uNext[1] * radius, uNext[2] * radius],
      normal: [-uNext[0], -uNext[1], -uNext[2]],
      forward: fNext
    };
  }

  function worldDirToSkyLocal(dir, yawDeg) {
    const yaw = (yawDeg * Math.PI) / 180.0;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return vNorm([
      c * dir[0] - s * dir[2],
      dir[1],
      s * dir[0] + c * dir[2]
    ]);
  }

  function skyLocalToWorldDir(dir, yawDeg) {
    const yaw = (yawDeg * Math.PI) / 180.0;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return vNorm([
      c * dir[0] + s * dir[2],
      dir[1],
      -s * dir[0] + c * dir[2]
    ]);
  }

  // Aligné strictement sur H2Room.buildSkySphere :
  // phi = (0.5 - v) * PI, theta = (u - 0.5) * 2*PI
  // dir = [cos(phi)*sin(theta), sin(phi), -cos(phi)*cos(theta)]
  function skyLocalDirToEquirectUV(dir) {
    const d = vNorm(dir);
    const theta = Math.atan2(d[0], -d[2]); // [-PI, PI]
    const phi = Math.asin(clamp(d[1], -1.0, 1.0)); // [-PI/2, PI/2]
    let u = theta / (Math.PI * 2.0) + 0.5;
    if (u < 0.0) u += 1.0;
    if (u >= 1.0) u -= 1.0;
    const v = clamp(0.5 - phi / Math.PI, 0.0, 1.0);
    return { u, v };
  }

  function equirectUVToSkyLocalDir(u, v) {
    const phi = (0.5 - v) * Math.PI;
    const theta = (u - 0.5) * Math.PI * 2.0;
    const cosPhi = Math.cos(phi);
    return [
      cosPhi * Math.sin(theta),
      Math.sin(phi),
      -cosPhi * Math.cos(theta)
    ];
  }

  function sampleWallUV(pl, u, vFromBottom) {
    const q = pl.quad;
    const cu = clamp(Number(u) || 0.5, 0.02, 0.98);
    const vTop = 1.0 - clamp(Number(vFromBottom) || 0.08, 0.02, 0.98);
    const a = [
      q[0][0] + (q[1][0] - q[0][0]) * cu,
      q[0][1] + (q[1][1] - q[0][1]) * cu,
      q[0][2] + (q[1][2] - q[0][2]) * cu
    ];
    const b = [
      q[3][0] + (q[2][0] - q[3][0]) * cu,
      q[3][1] + (q[2][1] - q[3][1]) * cu,
      q[3][2] + (q[2][2] - q[3][2]) * cu
    ];
    return [
      a[0] + (b[0] - a[0]) * vTop,
      a[1] + (b[1] - a[1]) * vTop,
      a[2] + (b[2] - a[2]) * vTop
    ];
  }

  function pickRandomPointOnWall(pl, rng) {
    const rand = typeof rng === "function" ? rng : Math.random;
    const q = pl.quad;
    const u = 0.16 + rand() * 0.68;
    const v = 0.16 + rand() * 0.68;
    const a = [
      q[0][0] + (q[1][0] - q[0][0]) * u,
      q[0][1] + (q[1][1] - q[0][1]) * u,
      q[0][2] + (q[1][2] - q[0][2]) * u
    ];
    const b = [
      q[3][0] + (q[2][0] - q[3][0]) * u,
      q[3][1] + (q[2][1] - q[3][1]) * u,
      q[3][2] + (q[2][2] - q[3][2]) * u
    ];
    return [
      a[0] + (b[0] - a[0]) * v,
      a[1] + (b[1] - a[1]) * v,
      a[2] + (b[2] - a[2]) * v
    ];
  }

  function computeScaleK(isSky, pos, uVec, planes, skyCfg) {
    if (!isSky) return 1.0;
    const comp = skyCfg.compensation || "simple";
    if (comp === "sans") return 1.0;
    if (comp === "exact") {
      const worldDir = skyLocalToWorldDir(uVec || vNorm(pos), skyCfg.yawDeg || 0.0);
      const hit = rayRoomDistance(skyCfg.skyCenter || [0, 0.6, 0], worldDir, planes);
      const d = clamp(hit.dist, 0.45, 3.6);
      return skyCfg.walkRadius / d;
    }
    return skyCfg.walkRadius / AVG_WALL_DISTANCE;
  }

  function rayFromClient(clientX, clientY, canvas, camera) {
    if (!canvas || !camera || !window.H2Math) return null;
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, rect.width || window.innerWidth || 1);
    const h = Math.max(1, rect.height || window.innerHeight || 1);
    const ndcX = ((clientX - rect.left) / w) * 2.0 - 1.0;
    const ndcY = 1.0 - ((clientY - rect.top) / h) * 2.0;
    return window.H2Math.rayFromNdc(ndcX, ndcY, camera);
  }

  const STYLE_STORAGE_KEY = "h2_render_style_v1";
  let globalRenderStyle = "fill";

  function normalizeStyle(s) {
    const v = String(s || "").trim().toLowerCase();
    if (v === "cutout" || v === "doodle" || v === "fill") return v;
    return "fill";
  }

  function getGlobalStyle() {
    return globalRenderStyle;
  }

  function setGlobalStyle(style, persist) {
    globalRenderStyle = normalizeStyle(style);
    if (persist) {
      try {
        if (typeof localStorage !== "undefined") {
          localStorage.setItem(STYLE_STORAGE_KEY, globalRenderStyle);
        }
      } catch (_) {}
    }
    return globalRenderStyle;
  }

  function loadStoredStyle() {
    try {
      if (typeof localStorage === "undefined") return "fill";
      const raw = localStorage.getItem(STYLE_STORAGE_KEY);
      if (raw) globalRenderStyle = normalizeStyle(raw);
    } catch (_) {}
    return globalRenderStyle;
  }

  function MeshEmitter(maxVerts) {
    const cap = Math.max(12, Math.floor(maxVerts) * 3);
    const pos = new Float32Array(cap * 3);
    const col = new Float32Array(cap * 4);
    let count = 0;
    let emitterStyle = "inherit";
    let segCounter = 0;
    let boilTick = 0;

    function resolveActiveStyle() {
      if (emitterStyle === "fill" || emitterStyle === "cutout" || emitterStyle === "doodle") {
        return emitterStyle;
      }
      return globalRenderStyle;
    }

    function setStyle(style) {
      const s = String(style || "inherit").trim().toLowerCase();
      emitterStyle = (s === "fill" || s === "cutout" || s === "doodle") ? s : "inherit";
    }

    function reset() {
      count = 0;
      segCounter = 0;
      boilTick = typeof performance !== "undefined" ? Math.floor(performance.now() * 0.012) : 0;
    }

    function pushVert(p, r, g, b, a) {
      if (count >= cap) return;
      const p3 = count * 3;
      const c4 = count * 4;
      pos[p3] = p[0];
      pos[p3 + 1] = p[1];
      pos[p3 + 2] = p[2];
      col[c4] = r;
      col[c4 + 1] = g;
      col[c4 + 2] = b;
      col[c4 + 3] = a;
      count++;
    }

    function tri(a, b, c, r, g, bl, al) {
      pushVert(a, r, g, bl, al);
      pushVert(b, r, g, bl, al);
      pushVert(c, r, g, bl, al);
    }

    function quad(a, b, c, d, r, g, bl, al) {
      tri(a, b, c, r, g, bl, al);
      tri(a, c, d, r, g, bl, al);
    }

    function emitSegmentRibbon(aPos, aNorm, aSide, bPos, bNorm, bSide, rW, gW, bW, aW, lift) {
      const st = resolveActiveStyle();
      segCounter++;
      if (st === "fill") {
        const aL = [aPos[0] - aSide[0] + aNorm[0] * lift, aPos[1] - aSide[1] + aNorm[1] * lift, aPos[2] - aSide[2] + aNorm[2] * lift];
        const aR = [aPos[0] + aSide[0] + aNorm[0] * lift, aPos[1] + aSide[1] + aNorm[1] * lift, aPos[2] + aSide[2] + aNorm[2] * lift];
        const bL = [bPos[0] - bSide[0] + bNorm[0] * lift, bPos[1] - bSide[1] + bNorm[1] * lift, bPos[2] - bSide[2] + bNorm[2] * lift];
        const bR = [bPos[0] + bSide[0] + bNorm[0] * lift, bPos[1] + bSide[1] + bNorm[1] * lift, bPos[2] + bSide[2] + bNorm[2] * lift];
        quad(aL, aR, bR, bL, rW, gW, bW, aW);
        return;
      }

      if (st === "cutout") {
        const shLift = lift * 0.35;
        const shX = aSide[0] * 0.25;
        const shY = aSide[1] * 0.25 - 0.008;
        const shZ = aSide[2] * 0.25;
        const shAL = [aPos[0] - aSide[0] * 1.16 + shX + aNorm[0] * shLift, aPos[1] - aSide[1] * 1.16 + shY + aNorm[1] * shLift, aPos[2] - aSide[2] * 1.16 + shZ + aNorm[2] * shLift];
        const shAR = [aPos[0] + aSide[0] * 1.16 + shX + aNorm[0] * shLift, aPos[1] + aSide[1] * 1.16 + shY + aNorm[1] * shLift, aPos[2] + aSide[2] * 1.16 + shZ + aNorm[2] * shLift];
        const shBL = [bPos[0] - bSide[0] * 1.16 + shX + bNorm[0] * shLift, bPos[1] - bSide[1] * 1.16 + shY + bNorm[1] * shLift, bPos[2] - bSide[2] * 1.16 + shZ + bNorm[2] * shLift];
        const shBR = [bPos[0] + bSide[0] * 1.16 + shX + bNorm[0] * shLift, bPos[1] + bSide[1] * 1.16 + shY + bNorm[1] * shLift, bPos[2] + bSide[2] * 1.16 + shZ + bNorm[2] * shLift];
        quad(shAL, shAR, shBR, shBL, 0.03, 0.04, 0.07, aW * 0.42);

        const bdLift = lift * 0.72;
        const bdAL = [aPos[0] - aSide[0] * 1.25 + aNorm[0] * bdLift, aPos[1] - aSide[1] * 1.25 + aNorm[1] * bdLift, aPos[2] - aSide[2] * 1.25 + aNorm[2] * bdLift];
        const bdAR = [aPos[0] + aSide[0] * 1.25 + aNorm[0] * bdLift, aPos[1] + aSide[1] * 1.25 + aNorm[1] * bdLift, aPos[2] + aSide[2] * 1.25 + aNorm[2] * bdLift];
        const bdBL = [bPos[0] - bSide[0] * 1.25 + bNorm[0] * bdLift, bPos[1] - bSide[1] * 1.25 + bNorm[1] * bdLift, bPos[2] - bSide[2] * 1.25 + bNorm[2] * bdLift];
        const bdBR = [bPos[0] + bSide[0] * 1.25 + bNorm[0] * bdLift, bPos[1] + bSide[1] * 1.25 + bNorm[1] * bdLift, bPos[2] + bSide[2] * 1.25 + bNorm[2] * bdLift];
        quad(bdAL, bdAR, bdBR, bdBL, 0.96, 0.94, 0.89, aW);

        const aL = [aPos[0] - aSide[0] + aNorm[0] * lift, aPos[1] - aSide[1] + aNorm[1] * lift, aPos[2] - aSide[2] + aNorm[2] * lift];
        const aR = [aPos[0] + aSide[0] + aNorm[0] * lift, aPos[1] + aSide[1] + aNorm[1] * lift, aPos[2] + aSide[2] + aNorm[2] * lift];
        const bL = [bPos[0] - bSide[0] + bNorm[0] * lift, bPos[1] - bSide[1] + bNorm[1] * lift, bPos[2] - bSide[2] + bNorm[2] * lift];
        const bR = [bPos[0] + bSide[0] + bNorm[0] * lift, bPos[1] + bSide[1] + bNorm[1] * lift, bPos[2] + bSide[2] + bNorm[2] * lift];
        quad(aL, aR, bR, bL, rW, gW, bW, aW);
        return;
      }

      // Mode "doodle" : contours latéraux vibrants à 12 fps, cœur creux
      const jA = 1.0 + 0.14 * Math.sin(boilTick * 7.3 + segCounter * 1.9);
      const jB = 1.0 + 0.14 * Math.cos(boilTick * 6.1 + segCounter * 2.7);
      const sideALen = Math.hypot(aSide[0], aSide[1], aSide[2]) || 0.01;
      const sideBLen = Math.hypot(bSide[0], bSide[1], bSide[2]) || 0.01;
      const eA = Math.min(0.45, Math.max(0.22, 0.0032 / sideALen));
      const eB = Math.min(0.45, Math.max(0.22, 0.0032 / sideBLen));
      const dLift = lift + 0.001;

      const lA0 = [aPos[0] - aSide[0] * (jA + eA) + aNorm[0] * dLift, aPos[1] - aSide[1] * (jA + eA) + aNorm[1] * dLift, aPos[2] - aSide[2] * (jA + eA) + aNorm[2] * dLift];
      const lA1 = [aPos[0] - aSide[0] * Math.max(0.08, jA - eA) + aNorm[0] * dLift, aPos[1] - aSide[1] * Math.max(0.08, jA - eA) + aNorm[1] * dLift, aPos[2] - aSide[2] * Math.max(0.08, jA - eA) + aNorm[2] * dLift];
      const lB0 = [bPos[0] - bSide[0] * (jB + eB) + bNorm[0] * dLift, bPos[1] - bSide[1] * (jB + eB) + bNorm[1] * dLift, bPos[2] - bSide[2] * (jB + eB) + bNorm[2] * dLift];
      const lB1 = [bPos[0] - bSide[0] * Math.max(0.08, jB - eB) + bNorm[0] * dLift, bPos[1] - bSide[1] * Math.max(0.08, jB - eB) + bNorm[1] * dLift, bPos[2] - bSide[2] * Math.max(0.08, jB - eB) + bNorm[2] * dLift];
      quad(lA0, lA1, lB1, lB0, rW, gW, bW, aW);

      const rA0 = [aPos[0] + aSide[0] * Math.max(0.08, jA - eA) + aNorm[0] * dLift, aPos[1] + aSide[1] * Math.max(0.08, jA - eA) + aNorm[1] * dLift, aPos[2] + aSide[2] * Math.max(0.08, jA - eA) + aNorm[2] * dLift];
      const rA1 = [aPos[0] + aSide[0] * (jA + eA) + aNorm[0] * dLift, aPos[1] + aSide[1] * (jA + eA) + aNorm[1] * dLift, aPos[2] + aSide[2] * (jA + eA) + aNorm[2] * dLift];
      const rB0 = [bPos[0] + bSide[0] * Math.max(0.08, jB - eB) + bNorm[0] * dLift, bPos[1] + bSide[1] * Math.max(0.08, jB - eB) + bNorm[1] * dLift, bPos[2] + bSide[2] * Math.max(0.08, jB - eB) + bNorm[2] * dLift];
      const rB1 = [bPos[0] + bSide[0] * (jB + eB) + bNorm[0] * dLift, bPos[1] + bSide[1] * (jB + eB) + bNorm[1] * dLift, bPos[2] + bSide[2] * (jB + eB) + bNorm[2] * dLift];
      quad(rA0, rA1, rB1, rB0, rW, gW, bW, aW);
    }

    function emitDiskRaw(center, right, fwd, rx, ry, segs, r, g, b, a) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i * Math.PI * 2.0) / segs;
        const a1 = ((i + 1) * Math.PI * 2.0) / segs;
        const p0 = [
          center[0] + fwd[0] * (Math.cos(a0) * rx) + right[0] * (Math.sin(a0) * ry),
          center[1] + fwd[1] * (Math.cos(a0) * rx) + right[1] * (Math.sin(a0) * ry),
          center[2] + fwd[2] * (Math.cos(a0) * rx) + right[2] * (Math.sin(a0) * ry)
        ];
        const p1 = [
          center[0] + fwd[0] * (Math.cos(a1) * rx) + right[0] * (Math.sin(a1) * ry),
          center[1] + fwd[1] * (Math.cos(a1) * rx) + right[1] * (Math.sin(a1) * ry),
          center[2] + fwd[2] * (Math.cos(a1) * rx) + right[2] * (Math.sin(a1) * ry)
        ];
        tri(center, p0, p1, r, g, b, a);
      }
    }

    function emitDisk(center, normal, right, fwd, rx, ry, segs, r, g, b, a) {
      const st = resolveActiveStyle();
      segCounter++;
      if (st === "fill") {
        emitDiskRaw(center, right, fwd, rx, ry, segs, r, g, b, a);
        return;
      }

      const isDarkShadow = a < 0.35 && r < 0.12 && g < 0.12 && b < 0.12;
      if (isDarkShadow) {
        return;
      }

      if (st === "cutout") {
        const shCenter = [
          center[0] + right[0] * (ry * 0.22) - fwd[0] * (rx * 0.22) - normal[0] * 0.0012,
          center[1] + right[1] * (ry * 0.22) - fwd[1] * (rx * 0.22) - normal[1] * 0.0012,
          center[2] + right[2] * (ry * 0.22) - fwd[2] * (rx * 0.22) - normal[2] * 0.0012
        ];
        emitDiskRaw(shCenter, right, fwd, rx * 1.15, ry * 1.15, segs, 0.03, 0.04, 0.07, a * 0.42);
        emitDiskRaw(center, right, fwd, rx * 1.22, ry * 1.22, segs, 0.96, 0.94, 0.89, a);
        const topCenter = [
          center[0] + normal[0] * 0.0014,
          center[1] + normal[1] * 0.0014,
          center[2] + normal[2] * 0.0014
        ];
        emitDiskRaw(topCenter, right, fwd, rx, ry, segs, r, g, b, a);
        return;
      }

      // Mode "doodle" : contour anneau creux à 12 fps
      const seed = segCounter;
      const topCenter = [
        center[0] + normal[0] * 0.0012,
        center[1] + normal[1] * 0.0012,
        center[2] + normal[2] * 0.0012
      ];
      for (let i = 0; i < segs; i++) {
        const a0 = (i * Math.PI * 2.0) / segs;
        const a1 = ((i + 1) * Math.PI * 2.0) / segs;
        const j0 = 1.0 + 0.09 * Math.sin(boilTick * 5.7 + i * 2.3 + seed);
        const j1 = 1.0 + 0.09 * Math.sin(boilTick * 5.7 + ((i + 1) % segs) * 2.3 + seed);
        const c0 = Math.cos(a0), s0 = Math.sin(a0);
        const c1 = Math.cos(a1), s1 = Math.sin(a1);
        const inR = 0.72, outR = 1.04;
        const i0 = [topCenter[0] + fwd[0] * (c0 * rx * inR * j0) + right[0] * (s0 * ry * inR * j0), topCenter[1] + fwd[1] * (c0 * rx * inR * j0) + right[1] * (s0 * ry * inR * j0), topCenter[2] + fwd[2] * (c0 * rx * inR * j0) + right[2] * (s0 * ry * inR * j0)];
        const o0 = [topCenter[0] + fwd[0] * (c0 * rx * outR * j0) + right[0] * (s0 * ry * outR * j0), topCenter[1] + fwd[1] * (c0 * rx * outR * j0) + right[1] * (s0 * ry * outR * j0), topCenter[2] + fwd[2] * (c0 * rx * outR * j0) + right[2] * (s0 * ry * outR * j0)];
        const o1 = [topCenter[0] + fwd[0] * (c1 * rx * outR * j1) + right[0] * (s1 * ry * outR * j1), topCenter[1] + fwd[1] * (c1 * rx * outR * j1) + right[1] * (s1 * ry * outR * j1), topCenter[2] + fwd[2] * (c1 * rx * outR * j1) + right[2] * (s1 * ry * outR * j1)];
        const i1 = [topCenter[0] + fwd[0] * (c1 * rx * inR * j1) + right[0] * (s1 * ry * inR * j1), topCenter[1] + fwd[1] * (c1 * rx * inR * j1) + right[1] * (s1 * ry * inR * j1), topCenter[2] + fwd[2] * (c1 * rx * inR * j1) + right[2] * (s1 * ry * inR * j1)];
        quad(i0, o0, o1, i1, r, g, b, a);
      }
    }

    function emitStyledTri(a, b, c, normal, r, g, bl, al, lift) {
      const st = resolveActiveStyle();
      const l = lift || 0;
      const aL = [a[0] + normal[0] * l, a[1] + normal[1] * l, a[2] + normal[2] * l];
      const bL = [b[0] + normal[0] * l, b[1] + normal[1] * l, b[2] + normal[2] * l];
      const cL = [c[0] + normal[0] * l, c[1] + normal[1] * l, c[2] + normal[2] * l];
      if (st === "fill") {
        tri(aL, bL, cL, r, g, bl, al);
        return;
      }
      if (st === "cutout") {
        const cx = (a[0] + b[0] + c[0]) / 3.0;
        const cy = (a[1] + b[1] + c[1]) / 3.0;
        const cz = (a[2] + b[2] + c[2]) / 3.0;
        const scalePt = (pt, sc, lf, dy) => [
          cx + (pt[0] - cx) * sc + normal[0] * lf,
          cy + (pt[1] - cy) * sc + normal[1] * lf + dy,
          cz + (pt[2] - cz) * sc + normal[2] * lf
        ];
        tri(scalePt(a, 1.18, l * 0.35, -0.006), scalePt(b, 1.18, l * 0.35, -0.006), scalePt(c, 1.18, l * 0.35, -0.006), 0.03, 0.04, 0.07, al * 0.42);
        tri(scalePt(a, 1.24, l * 0.72, 0), scalePt(b, 1.24, l * 0.72, 0), scalePt(c, 1.24, l * 0.72, 0), 0.96, 0.94, 0.89, al);
        tri(aL, bL, cL, r, g, bl, al);
        return;
      }
      // Mode "doodle" : 3 arêtes en rubans fins
      const prevStyle = emitterStyle;
      emitterStyle = "fill";
      const edges = [[aL, bL], [bL, cL], [cL, aL]];
      const wEdge = Math.max(0.0022, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 0.08);
      for (let i = 0; i < 3; i++) {
        const p0 = edges[i][0], p1 = edges[i][1];
        const dir = vNorm(vSub(p1, p0));
        const side = vCross(dir, normal);
        const sideV = [side[0] * wEdge, side[1] * wEdge, side[2] * wEdge];
        emitSegmentRibbon(p0, normal, sideV, p1, normal, sideV, r, g, bl, al, 0.001);
      }
      emitterStyle = prevStyle;
    }

    function emitRing(center, normal, right, fwd, rIn, rOut, segs, r, g, b, a) {
      for (let i = 0; i < segs; i++) {
        const a0 = (i * Math.PI * 2.0) / segs;
        const a1 = ((i + 1) * Math.PI * 2.0) / segs;
        const c0 = Math.cos(a0);
        const s0 = Math.sin(a0);
        const c1 = Math.cos(a1);
        const s1 = Math.sin(a1);
        const i0 = [center[0] + (fwd[0] * c0 + right[0] * s0) * rIn, center[1] + (fwd[1] * c0 + right[1] * s0) * rIn, center[2] + (fwd[2] * c0 + right[2] * s0) * rIn];
        const o0 = [center[0] + (fwd[0] * c0 + right[0] * s0) * rOut, center[1] + (fwd[1] * c0 + right[1] * s0) * rOut, center[2] + (fwd[2] * c0 + right[2] * s0) * rOut];
        const o1 = [center[0] + (fwd[0] * c1 + right[0] * s1) * rOut, center[1] + (fwd[1] * c1 + right[1] * s1) * rOut, center[2] + (fwd[2] * c1 + right[2] * s1) * rOut];
        const i1 = [center[0] + (fwd[0] * c1 + right[0] * s1) * rIn, center[1] + (fwd[1] * c1 + right[1] * s1) * rIn, center[2] + (fwd[2] * c1 + right[2] * s1) * rIn];
        quad(i0, o0, o1, i1, r, g, b, a);
      }
    }

    function emitClickFeedback(clickAnchor, params, getScaleKAt) {
      if (!params.showClickFeedback || !clickAnchor || !clickAnchor.active) return;
      const persist = Boolean(params.persistFeedback);
      const age = clickAnchor.age;
      if (!persist && age > 1.6) return;

      const rgb = hexToRgb01(params.color);
      const cR = Math.min(1.0, rgb[0] * 1.2 + 0.2);
      const cG = Math.min(1.0, rgb[1] * 1.2 + 0.2);
      const cB = Math.min(1.0, rgb[2] * 1.2 + 0.2);

      const k = getScaleKAt(clickAnchor.pos, clickAnchor.u);
      const n = clickAnchor.normal;
      const fwd = buildAnyTangent(n);
      const right = vNorm(vCross(fwd, n));
      const cPos = vAddScaled(clickAnchor.pos, n, 0.004 * k);

      const alphaMain = persist
        ? (0.65 + 0.25 * Math.sin(age * 4.5))
        : Math.max(0.0, 1.0 - age / 1.6);

      emitDisk(cPos, n, right, fwd, 0.014 * k, 0.014 * k, 8, cR, cG, cB, alphaMain);
      const armLen = 0.042 * k;
      const armW = 0.0045 * k;
      emitSegmentRibbon(
        vAddScaled(cPos, fwd, -armLen), n, [right[0] * armW, right[1] * armW, right[2] * armW],
        vAddScaled(cPos, fwd, armLen), n, [right[0] * armW, right[1] * armW, right[2] * armW],
        1.0, 1.0, 1.0, alphaMain * 0.85, 0.001 * k
      );
      emitSegmentRibbon(
        vAddScaled(cPos, right, -armLen), n, [fwd[0] * armW, fwd[1] * armW, fwd[2] * armW],
        vAddScaled(cPos, right, armLen), n, [fwd[0] * armW, fwd[1] * armW, fwd[2] * armW],
        1.0, 1.0, 1.0, alphaMain * 0.85, 0.001 * k
      );
      emitRing(cPos, n, right, fwd, 0.036 * k, 0.046 * k, 16, cR, cG, cB, alphaMain * 0.9);

      if (age < 0.85) {
        const t = age / 0.85;
        const rWave = (0.04 + t * 0.20) * k;
        const wThick = 0.010 * k * (1.0 - 0.5 * t);
        emitRing(cPos, n, right, fwd, rWave, rWave + wThick, 16, 1.0, 1.0, 1.0, (1.0 - t) * 0.85);
      }

      if (persist && params.clickMode === "proche") {
        const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
        const rZone = 0.32 * size * k;
        emitRing(cPos, n, right, fwd, rZone, rZone + 0.008 * k, 20, cR, cG, cB, 0.24);
      }
    }

    return {
      pos,
      col,
      reset,
      setStyle,
      pushVert,
      tri,
      quad,
      emitSegmentRibbon,
      emitDisk,
      emitRing,
      emitStyledTri,
      emitClickFeedback,
      getCount() {
        return count;
      }
    };
  }

  window.H2CreatureGeom = {
    AVG_WALL_DISTANCE,
    clamp,
    hexToRgb01,
    loadStored,
    saveStored,
    normalizeStyle,
    getGlobalStyle,
    setGlobalStyle,
    loadStoredStyle,
    vDot,
    vCross,
    vNorm,
    vSub,
    vAddScaled,
    rotMinVec,
    projectToPlane,
    buildAnyTangent,
    rotateAroundAxis,
    buildRoomPlanes,
    pointToWallUV,
    wallUVToPoint,
    clampInsidePlanes,
    rayRoomDistance,
    walkOnRoom,
    walkOnSphere,
    worldDirToSkyLocal,
    skyLocalToWorldDir,
    skyLocalDirToEquirectUV,
    equirectUVToSkyLocalDir,
    pickRandomPointOnWall,
    sampleWallUV,
    computeScaleK,
    rayFromClient,
    MeshEmitter
  };
})();
