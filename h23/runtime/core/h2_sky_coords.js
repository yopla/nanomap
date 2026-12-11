// Système de coordonnées canonique relatif à la SkySphere (repère unifié SkySphere + 7 murs)
// et HUD léger activable depuis le menu Paramètres.
//
// Convention strictement alignée sur H2Room.buildSkySphere / h2_creature_geom.js :
// - Origine : skyCenter (par défaut [0.0, 0.6, 0.0])
// - Rotation : skyYawDeg (inclut l'offset skySeamJarBack si actif)
// - Direction locale SkySphere [lx, ly, lz] unitaire :
//     theta = atan2(lx, -lz)      -> azDeg in [-180°, +180°] (0° FRONT -Z, +90° COUR +X, -90° JAR -X, ±180° BACK +Z)
//     phi   = asin(clamp(ly,-1,1))-> elDeg in [-90°, +90°]   (0° horizon, +90° zénith +Y, -90° nadir -Y)
//     u     = wrap01(theta / 2π + 0.5) in [0, 1)
//     v     = clamp(0.5 - phi / π, 0, 1) in [0, 1]
(function () {
  const DEFAULT_SKY_CENTER = [0.0, 0.6, 0.0];
  const DEFAULT_SKY_RADIUS = 7.0;
  const RAD_TO_DEG = 180.0 / Math.PI;
  const DEG_TO_RAD = Math.PI / 180.0;
  const INV_TWO_PI = 1.0 / (Math.PI * 2.0);
  const INV_PI = 1.0 / Math.PI;

  function clamp(val, minVal, maxVal) {
    return Math.max(minVal, Math.min(maxVal, val));
  }

  function vNorm(v) {
    const x = Number(v && v[0]) || 0.0;
    const y = Number(v && v[1]) || 0.0;
    const z = Number(v && v[2]) || 0.0;
    const len = Math.hypot(x, y, z);
    if (len < 1e-9) return [0.0, 0.0, -1.0];
    return [x / len, y / len, z / len];
  }

  function normalizeAngleDeg(deg) {
    let a = ((Number(deg) || 0.0) + 180.0) % 360.0;
    if (a < 0.0) a += 360.0;
    a -= 180.0;
    if (Object.is(a, -0) || Math.abs(a) < 1e-9) a = 0.0;
    return a;
  }

  function resolveSkyCenter(skyCenter) {
    if (Array.isArray(skyCenter) && skyCenter.length >= 3) {
      return [
        Number(skyCenter[0]) || 0.0,
        Number(skyCenter[1]) || 0.0,
        Number(skyCenter[2]) || 0.0
      ];
    }
    return DEFAULT_SKY_CENTER.slice();
  }

  function worldDirToSkyLocal(worldDir, skyYawDeg) {
    const d = vNorm(worldDir);
    const yaw = (Number(skyYawDeg) || 0.0) * DEG_TO_RAD;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return vNorm([
      c * d[0] - s * d[2],
      d[1],
      s * d[0] + c * d[2]
    ]);
  }

  function skyLocalToWorldDir(localDir, skyYawDeg) {
    const d = vNorm(localDir);
    const yaw = (Number(skyYawDeg) || 0.0) * DEG_TO_RAD;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    return vNorm([
      c * d[0] + s * d[2],
      d[1],
      -s * d[0] + c * d[2]
    ]);
  }

  function skyLocalDirToCoords(localDir) {
    const d = vNorm(localDir);
    const theta = Math.atan2(d[0], -d[2]); // [-PI, PI]
    const phi = Math.asin(clamp(d[1], -1.0, 1.0)); // [-PI/2, PI/2]
    let u = theta * INV_TWO_PI + 0.5;
    if (u < 0.0) u += 1.0;
    if (u >= 1.0) u -= 1.0;
    const v = clamp(0.5 - phi * INV_PI, 0.0, 1.0);
    return {
      azDeg: normalizeAngleDeg(theta * RAD_TO_DEG),
      elDeg: clamp(phi * RAD_TO_DEG, -90.0, 90.0),
      u,
      v,
      dir: d
    };
  }

  function coordsToSkyLocalDir(coords) {
    const c = coords || {};
    let theta;
    let phi;
    if (typeof c.azDeg === "number" && typeof c.elDeg === "number") {
      theta = c.azDeg * DEG_TO_RAD;
      phi = clamp(c.elDeg, -90.0, 90.0) * DEG_TO_RAD;
    } else if (typeof c.u === "number" && typeof c.v === "number") {
      theta = (c.u - 0.5) * Math.PI * 2.0;
      phi = (0.5 - clamp(c.v, 0.0, 1.0)) * Math.PI;
    } else if (Array.isArray(c.dir) && c.dir.length >= 3) {
      return vNorm(c.dir);
    } else {
      return [0.0, 0.0, -1.0];
    }
    const cosPhi = Math.cos(phi);
    return vNorm([
      cosPhi * Math.sin(theta),
      Math.sin(phi),
      -cosPhi * Math.cos(theta)
    ]);
  }

  function worldPointToSkyCoords(worldPos, skyCenter, skyYawDeg) {
    const sc = resolveSkyCenter(skyCenter);
    const px = Number(worldPos && worldPos[0]) || 0.0;
    const py = Number(worldPos && worldPos[1]) || 0.0;
    const pz = Number(worldPos && worldPos[2]) || 0.0;
    const dx = px - sc[0];
    const dy = py - sc[1];
    const dz = pz - sc[2];
    const dist = Math.hypot(dx, dy, dz);
    const localDir = worldDirToSkyLocal([dx, dy, dz], skyYawDeg);
    const coords = skyLocalDirToCoords(localDir);
    coords.dist = dist;
    coords.worldPos = [px, py, pz];
    return coords;
  }

  function rayTriangleIntersect(orig, dir, v0, v1, v2) {
    if (window.H2Math && typeof window.H2Math.rayTriangleIntersect === "function") {
      return window.H2Math.rayTriangleIntersect(orig, dir, v0, v1, v2);
    }
    const eps = 1e-6;
    const e1x = v1[0] - v0[0], e1y = v1[1] - v0[1], e1z = v1[2] - v0[2];
    const e2x = v2[0] - v0[0], e2y = v2[1] - v0[1], e2z = v2[2] - v0[2];
    const px = dir[1] * e2z - dir[2] * e2y;
    const py = dir[2] * e2x - dir[0] * e2z;
    const pz = dir[0] * e2y - dir[1] * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (Math.abs(det) < eps) return null;
    const invDet = 1.0 / det;
    const tx = orig[0] - v0[0], ty = orig[1] - v0[1], tz = orig[2] - v0[2];
    const u = (tx * px + ty * py + tz * pz) * invDet;
    if (u < 0.0 || u > 1.0) return null;
    const qx = ty * e1z - tz * e1y;
    const qy = tz * e1x - tx * e1z;
    const qz = tx * e1y - ty * e1x;
    const v = (dir[0] * qx + dir[1] * qy + dir[2] * qz) * invDet;
    if (v < 0.0 || u + v > 1.0) return null;
    const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
    if (t <= eps) return null;
    return { t, u, v };
  }

  function raycastWalls(origin, dir, walls, opts) {
    if (!Array.isArray(walls) || walls.length === 0) return null;
    const showRoof = !opts || opts.showRoof !== false;
    const d = vNorm(dir);
    let best = null;

    for (let wi = 0; wi < walls.length; wi++) {
      const w = walls[wi];
      if (!w || (!showRoof && w.isRoof)) continue;
      const pos = w.positions;
      const uvs = w.uvs;
      const vCount = w.vertexCount || (pos ? Math.floor(pos.length / 3) : 0);
      if (!pos || vCount < 3) continue;

      for (let i = 0; i + 2 < vCount; i += 3) {
        const p0 = i * 3;
        const p1 = (i + 1) * 3;
        const p2 = (i + 2) * 3;
        const hit = rayTriangleIntersect(
          origin,
          d,
          [pos[p0], pos[p0 + 1], pos[p0 + 2]],
          [pos[p1], pos[p1 + 1], pos[p1 + 2]],
          [pos[p2], pos[p2 + 1], pos[p2 + 2]]
        );
        if (!hit) continue;
        if (best && hit.t >= best.dist) continue;

        let wallU = 0.0;
        let wallV = 0.0;
        if (uvs && uvs.length >= (i + 3) * 2) {
          const w0 = 1.0 - hit.u - hit.v;
          const u0 = i * 2;
          const u1 = (i + 1) * 2;
          const u2 = (i + 2) * 2;
          wallU = w0 * uvs[u0] + hit.u * uvs[u1] + hit.v * uvs[u2];
          wallV = w0 * uvs[u0 + 1] + hit.u * uvs[u1 + 1] + hit.v * uvs[u2 + 1];
        }

        best = {
          wallIdx: typeof w.index === "number" ? w.index : wi,
          wallName: w.name || (window.H2Room && window.H2Room.WALL_NAMES ? window.H2Room.WALL_NAMES[wi] : "WALL_" + wi),
          wallU: clamp(wallU, 0.0, 1.0),
          wallV: clamp(wallV, 0.0, 1.0),
          dist: hit.t,
          worldPos: [
            origin[0] + d[0] * hit.t,
            origin[1] + d[1] * hit.t,
            origin[2] + d[2] * hit.t
          ]
        };
      }
    }

    return best;
  }

  function intersectSkySphere(origin, dir, skyCenter, skyRadius) {
    const sc = resolveSkyCenter(skyCenter);
    const r = typeof skyRadius === "number" && skyRadius > 0 ? skyRadius : DEFAULT_SKY_RADIUS;
    const d = vNorm(dir);
    const ocx = origin[0] - sc[0];
    const ocy = origin[1] - sc[1];
    const ocz = origin[2] - sc[2];
    const b = ocx * d[0] + ocy * d[1] + ocz * d[2];
    const c = (ocx * ocx + ocy * ocy + ocz * ocz) - r * r;
    const disc = b * b - c;
    if (disc < 0.0) return null;
    const sqrtDisc = Math.sqrt(disc);
    let t = -b + sqrtDisc;
    if (t <= 1e-5) t = -b - sqrtDisc;
    if (t <= 1e-5) return null;
    return {
      dist: t,
      worldPos: [
        origin[0] + d[0] * t,
        origin[1] + d[1] * t,
        origin[2] + d[2] * t
      ]
    };
  }

  function rayToSkyCoords(origin, dir, walls, skyCenter, skyYawDeg, opts) {
    const o = opts || {};
    const sc = resolveSkyCenter(skyCenter);
    const d = vNorm(dir);

    if (o.includeWalls !== false && Array.isArray(walls) && walls.length > 0) {
      const wallHit = raycastWalls(origin, d, walls, o);
      if (wallHit) {
        const coords = worldPointToSkyCoords(wallHit.worldPos, sc, skyYawDeg);
        return {
          azDeg: coords.azDeg,
          elDeg: coords.elDeg,
          u: coords.u,
          v: coords.v,
          dir: coords.dir,
          dist: wallHit.dist,
          worldPos: wallHit.worldPos,
          wallIdx: wallHit.wallIdx,
          wallName: wallHit.wallName,
          wallU: wallHit.wallU,
          wallV: wallHit.wallV,
          source: "wall"
        };
      }
    }

    const skyHit = intersectSkySphere(origin, d, sc, o.skyRadius);
    if (skyHit) {
      const coords = worldPointToSkyCoords(skyHit.worldPos, sc, skyYawDeg);
      return {
        azDeg: coords.azDeg,
        elDeg: coords.elDeg,
        u: coords.u,
        v: coords.v,
        dir: coords.dir,
        dist: skyHit.dist,
        worldPos: skyHit.worldPos,
        wallIdx: -1,
        wallName: null,
        wallU: null,
        wallV: null,
        source: "sky"
      };
    }

    const localDir = worldDirToSkyLocal(d, skyYawDeg);
    const coords = skyLocalDirToCoords(localDir);
    return {
      azDeg: coords.azDeg,
      elDeg: coords.elDeg,
      u: coords.u,
      v: coords.v,
      dir: coords.dir,
      dist: null,
      worldPos: null,
      wallIdx: -1,
      wallName: null,
      wallU: null,
      wallV: null,
      source: "sky"
    };
  }

  function wallUVToSkyCoords(wallIdx, wallU, wallV, walls, skyCenter, skyYawDeg) {
    if (!Array.isArray(walls) || wallIdx < 0 || wallIdx >= walls.length) return null;
    const w = walls[wallIdx];
    if (!w || !Array.isArray(w.quadPoints) || w.quadPoints.length < 4) return null;
    const q = w.quadPoints;
    const u = clamp(Number(wallU) || 0.0, 0.0, 1.0);
    const v = clamp(Number(wallV) || 0.0, 0.0, 1.0);
    // q = [TL, TR, BR, BL], u: 0..1 gauche->droite, v: 0..1 haut->bas
    const topX = q[0][0] + (q[1][0] - q[0][0]) * u;
    const topY = q[0][1] + (q[1][1] - q[0][1]) * u;
    const topZ = q[0][2] + (q[1][2] - q[0][2]) * u;
    const botX = q[3][0] + (q[2][0] - q[3][0]) * u;
    const botY = q[3][1] + (q[2][1] - q[3][1]) * u;
    const botZ = q[3][2] + (q[2][2] - q[3][2]) * u;
    const worldPos = [
      topX + (botX - topX) * v,
      topY + (botY - topY) * v,
      topZ + (botZ - topZ) * v
    ];
    const coords = worldPointToSkyCoords(worldPos, skyCenter, skyYawDeg);
    return {
      azDeg: coords.azDeg,
      elDeg: coords.elDeg,
      u: coords.u,
      v: coords.v,
      dir: coords.dir,
      dist: coords.dist,
      worldPos,
      wallIdx: typeof w.index === "number" ? w.index : wallIdx,
      wallName: w.name || null,
      wallU: u,
      wallV: v,
      source: "wall"
    };
  }

  function skyCoordsToWallHit(coords, walls, skyCenter, skyYawDeg, opts) {
    const sc = resolveSkyCenter(skyCenter);
    const localDir = coordsToSkyLocalDir(coords);
    const worldDir = skyLocalToWorldDir(localDir, skyYawDeg);
    const hit = raycastWalls(sc, worldDir, walls, opts);
    if (!hit) return null;
    const canon = skyLocalDirToCoords(localDir);
    return {
      azDeg: canon.azDeg,
      elDeg: canon.elDeg,
      u: canon.u,
      v: canon.v,
      dir: canon.dir,
      dist: hit.dist,
      worldPos: hit.worldPos,
      wallIdx: hit.wallIdx,
      wallName: hit.wallName,
      wallU: hit.wallU,
      wallV: hit.wallV,
      source: "wall"
    };
  }

  function formatSignedDeg(val) {
    const n = Number(val) || 0.0;
    const absFixed = Math.abs(n).toFixed(1);
    if (absFixed === "0.0") return "+0.0°";
    return (n < 0 ? "-" : "+") + absFixed + "°";
  }

  function formatCoords(coords, opts) {
    if (!coords) return "—";
    const o = opts || {};
    let str = "Az " + formatSignedDeg(coords.azDeg)
      + "  El " + formatSignedDeg(coords.elDeg)
      + "  •  UV " + (Number(coords.u) || 0).toFixed(3) + ", " + (Number(coords.v) || 0).toFixed(3);
    if (coords.wallName) {
      str += "  •  " + coords.wallName;
      if (o.includeWallUv && typeof coords.wallU === "number" && typeof coords.wallV === "number") {
        str += " (" + coords.wallU.toFixed(2) + ", " + coords.wallV.toFixed(2) + ")";
      }
    } else if (coords.source === "sky") {
      str += "  •  SKY";
    }
    return str;
  }

  window.H2SkyCoords = {
    DEFAULT_SKY_CENTER,
    DEFAULT_SKY_RADIUS,
    normalizeAngleDeg,
    worldDirToSkyLocal,
    skyLocalToWorldDir,
    skyLocalDirToCoords,
    coordsToSkyLocalDir,
    worldPointToSkyCoords,
    raycastWalls,
    intersectSkySphere,
    rayToSkyCoords,
    wallUVToSkyCoords,
    skyCoordsToWallHit,
    formatSignedDeg,
    formatCoords
  };

  window.initH2SkyCoordsHud = function initH2SkyCoordsHud(camera, renderer, walls, canvas, initialVisible, showToast) {
    const badge = document.getElementById("h2-sky-coords-badge");
    const reticle = document.getElementById("h2-sky-coords-reticle");
    let visible = initialVisible === true;
    let lastUpdateMs = 0;
    let lastRenderedText = "";
    let lastCenterCoords = null;
    let lastPointerCoords = null;
    let pointerActive = false;
    let pointerClientX = 0;
    let pointerClientY = 0;

    function isTextEditingTarget(target) {
      if (!target || typeof target !== "object") return false;
      const tag = String(target.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
      if (target.isContentEditable) return true;
      if (typeof target.closest === "function") {
        return Boolean(target.closest("input, textarea, select, [contenteditable='true']"));
      }
      return false;
    }

    function copyTextToClipboard(text) {
      if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        try {
          const res = navigator.clipboard.writeText(text);
          if (res && typeof res.catch === "function") {
            res.catch(() => fallbackCopyText(text));
          }
          return true;
        } catch (_) {}
      }
      return fallbackCopyText(text);
    }

    function fallbackCopyText(text) {
      if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
        return false;
      }
      try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        ta.style.pointerEvents = "none";
        document.body.appendChild(ta);
        ta.select();
        const ok = typeof document.execCommand === "function" ? document.execCommand("copy") : false;
        document.body.removeChild(ta);
        return Boolean(ok);
      } catch (_) {
        return false;
      }
    }

    function getSkyCenter() {
      const st = renderer && renderer.state;
      return st && Array.isArray(st.skyCenter) ? st.skyCenter : DEFAULT_SKY_CENTER;
    }

    function getSkyYawDeg() {
      const st = renderer && renderer.state;
      return st && typeof st.skyYawDeg === "number" ? st.skyYawDeg : 0.0;
    }

    function getShowRoof() {
      const st = renderer && renderer.state;
      return !(st && st.showRoof === false);
    }

    function syncReticlePosition() {
      if (!reticle || !visible) return;
      if (canvas && typeof canvas.getBoundingClientRect === "function") {
        const rect = canvas.getBoundingClientRect();
        if (rect.width > 1 && rect.height > 1) {
          reticle.style.left = (rect.left + rect.width * 0.5).toFixed(1) + "px";
          reticle.style.top = (rect.top + rect.height * 0.5).toFixed(1) + "px";
        }
      }
    }

    function sampleCenter() {
      if (!camera || !window.H2Math || typeof window.H2Math.rayFromNdc !== "function") return null;
      const ray = window.H2Math.rayFromNdc(0.0, 0.0, camera);
      return rayToSkyCoords(ray.origin, ray.dir, walls, getSkyCenter(), getSkyYawDeg(), {
        showRoof: getShowRoof()
      });
    }

    function samplePointer() {
      if (!pointerActive || !canvas || !camera || !window.H2Math || typeof window.H2Math.rayFromNdc !== "function") {
        return null;
      }
      const rect = canvas.getBoundingClientRect();
      if (rect.width <= 1 || rect.height <= 1) return null;
      if (
        pointerClientX < rect.left || pointerClientX > rect.right ||
        pointerClientY < rect.top || pointerClientY > rect.bottom
      ) {
        return null;
      }
      const ndcX = ((pointerClientX - rect.left) / rect.width) * 2.0 - 1.0;
      const ndcY = 1.0 - ((pointerClientY - rect.top) / rect.height) * 2.0;
      const ray = window.H2Math.rayFromNdc(ndcX, ndcY, camera);
      return rayToSkyCoords(ray.origin, ray.dir, walls, getSkyCenter(), getSkyYawDeg(), {
        showRoof: getShowRoof()
      });
    }

    function renderHud(force) {
      if (badge) badge.classList.toggle("hidden", !visible);
      if (reticle) reticle.classList.toggle("hidden", !visible);
      if (!visible) return;

      syncReticlePosition();
      lastCenterCoords = sampleCenter();
      lastPointerCoords = samplePointer();

      const lines = [];
      lines.push("SKY VISÉE  " + formatCoords(lastCenterCoords, { includeWallUv: false }));
      if (lastPointerCoords) {
        lines.push("POINTEUR   " + formatCoords(lastPointerCoords, { includeWallUv: true }));
      }
      const yawDeg = getSkyYawDeg();
      if (Math.abs(yawDeg) > 0.05) {
        lines.push("REPÈRE SKY Yaw " + formatSignedDeg(normalizeAngleDeg(yawDeg)) + "  •  [A] copier");
      } else {
        lines.push("[A] copier la coordonnée");
      }
      const nextText = lines.join("\n");
      if (badge && (force || nextText !== lastRenderedText)) {
        lastRenderedText = nextText;
        badge.textContent = nextText;
      }
    }

    function onPointerMove(ev) {
      if (!visible) return;
      if (!ev || ev.pointerType === "touch") return;
      pointerActive = true;
      pointerClientX = ev.clientX;
      pointerClientY = ev.clientY;
    }

    function onPointerLeave() {
      pointerActive = false;
      lastPointerCoords = null;
    }

    function copyCurrentCoords() {
      const targetCoords = samplePointer() || sampleCenter();
      if (!targetCoords) return null;
      const formatted = formatCoords(targetCoords, { includeWallUv: Boolean(targetCoords.wallName) });
      copyTextToClipboard(formatted);
      if (typeof showToast === "function") {
        showToast("Coordonnée copiée : " + formatted);
      }
      return formatted;
    }

    function onKeyDown(ev) {
      if (!visible || !ev) return;
      if (ev.metaKey || ev.ctrlKey || ev.altKey || ev.repeat) return;
      if (ev.key !== "a" && ev.key !== "A") return;
      if (isTextEditingTarget(ev.target)) return;
      const setOverlay = typeof document !== "undefined" ? document.getElementById("settings-overlay") : null;
      if (setOverlay && setOverlay.classList && setOverlay.classList.contains("open")) return;
      ev.preventDefault();
      if (typeof ev.stopPropagation === "function") ev.stopPropagation();
      copyCurrentCoords();
    }

    if (canvas && typeof canvas.addEventListener === "function") {
      canvas.addEventListener("pointermove", onPointerMove, { passive: true });
      canvas.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("keydown", onKeyDown);
    }

    function tick(now) {
      if (!visible) return;
      if (now - lastUpdateMs < 50) return;
      lastUpdateMs = now;
      renderHud(false);
    }

    function setVisible(nextVisible) {
      visible = Boolean(nextVisible);
      if (!visible) {
        pointerActive = false;
        lastPointerCoords = null;
        lastRenderedText = "";
      }
      renderHud(true);
    }

    function isVisible() {
      return visible;
    }

    function getCenterCoords() {
      return lastCenterCoords || sampleCenter();
    }

    function getPointerCoords() {
      return lastPointerCoords || samplePointer();
    }

    function dispose() {
      if (canvas && typeof canvas.removeEventListener === "function") {
        canvas.removeEventListener("pointermove", onPointerMove);
        canvas.removeEventListener("pointerleave", onPointerLeave);
      }
      if (typeof window !== "undefined" && typeof window.removeEventListener === "function") {
        window.removeEventListener("keydown", onKeyDown);
      }
    }

    renderHud(true);

    return {
      tick,
      setVisible,
      isVisible,
      getCenterCoords,
      getPointerCoords,
      copyCurrentCoords,
      dispose
    };
  };
})();
