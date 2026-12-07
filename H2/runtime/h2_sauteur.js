// Bestiole Sauteurs (inspirée de SauteursLayer.cpp & SurSauteurLayer.cpp / patch-319b) :
// Gravité, sauts autonomes/interactifs, rebonds et appuis sur les plateformes du Pass Collider.
(function () {
  const G = window.H2CreatureGeom;
  const {
    AVG_WALL_DISTANCE,
    clamp,
    hexToRgb01,
    loadStored,
    saveStored,
    vDot,
    vNorm,
    vAddScaled,
    buildRoomPlanes,
    pointToWallUV,
    wallUVToPoint,
    rayRoomDistance,
    worldDirToSkyLocal,
    equirectUVToSkyLocalDir,
    skyLocalDirToEquirectUV,
    computeScaleK,
    rayFromClient,
    MeshEmitter
  } = G;

  const STORAGE_KEY = "h2_sauteur_params_v1";
  const SLOT_ID = "sauteur";
  const MAX_SAUTEURS = 40;
  const MAX_VERTS_PER_SAUTEUR = 120;
  const FEEDBACK_MAX_VERTS = 420;

  // Ordre cyclique continu des 4 parois verticales : FRONT(0) -> COUR(2) -> BACK(1) -> JAR(3)
  const LOOP_WALL_ORDER = [0, 2, 1, 3];

  const DEFAULT_PARAMS = {
    enabled: false,
    support: "scene", // "scene" | "sky"
    compensation: "simple",
    count: 12,
    size: 1.0,
    gravity: 1.0,
    jumpPower: 1.0,
    color: "#ffe033",
    clickMode: "impulsion", // "impulsion" | "attirer" | "autonome"
    showClickFeedback: true,
    persistFeedback: false
  };

  window.createH2Sauteur = function createH2Sauteur(renderer, walls, collider, initialCfg) {
    const stored = loadStored(STORAGE_KEY);
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const params = Object.assign({}, DEFAULT_PARAMS, cfg, stored);

    params.enabled = Boolean(cfg.enabled);
    params.support = params.support === "sky" ? "sky" : "scene";
    const comp = String(params.compensation || "simple");
    params.compensation = (comp === "exact" || comp === "sans") ? comp : "simple";
    params.count = clamp(Math.round(Number(params.count) || DEFAULT_PARAMS.count), 1, MAX_SAUTEURS);
    params.size = clamp(Number(params.size) || DEFAULT_PARAMS.size, 0.3, 3.0);
    params.gravity = clamp(Number(params.gravity) || DEFAULT_PARAMS.gravity, 0.2, 2.5);
    params.jumpPower = clamp(Number(params.jumpPower) || DEFAULT_PARAMS.jumpPower, 0.3, 2.2);
    params.color = typeof params.color === "string" && /^#[0-9a-fA-F]{6}$/.test(params.color.trim())
      ? params.color.trim()
      : DEFAULT_PARAMS.color;
    params.clickMode = (params.clickMode === "attirer" || params.clickMode === "autonome")
      ? params.clickMode
      : "impulsion";
    params.showClickFeedback = params.showClickFeedback !== false;
    params.persistFeedback = Boolean(params.persistFeedback);

    const planes = buildRoomPlanes(walls);
    const emitter = MeshEmitter(MAX_SAUTEURS * MAX_VERTS_PER_SAUTEUR + FEEDBACK_MAX_VERTS);
    const sauteurs = [];
    let wasEnabled = false;

    // Précalcul du périmètre continu des 4 parois verticales
    const loopSegs = [];
    let roomPerim = 0.0;
    for (let i = 0; i < LOOP_WALL_ORDER.length; i++) {
      const wIdx = LOOP_WALL_ORDER[i];
      const pl = planes[wIdx];
      if (!pl) continue;
      loopSegs.push({
        wallIdx: wIdx,
        pl,
        sStart: roomPerim,
        sEnd: roomPerim + pl.lenU,
        lenU: pl.lenU
      });
      roomPerim += pl.lenU;
    }
    if (roomPerim < 1e-4) roomPerim = 10.0;

    // Paramètres sphère en coordonnées virtuelles (mètres normalisés autour d'un sol bas)
    const SKY_LAT_MIN = -0.36 * Math.PI;
    const SKY_LAT_MAX = 0.38 * Math.PI;
    const SKY_WORLD_W = Math.PI * 2.0 * AVG_WALL_DISTANCE;
    const SKY_WORLD_H = (SKY_LAT_MAX - SKY_LAT_MIN) * AVG_WALL_DISTANCE;

    function isSkyMode() {
      return params.support === "sky";
    }

    function currentLayer() {
      return isSkyMode() ? "sky" : "scene";
    }

    function getSkyConfig() {
      const st = (renderer && renderer.state) || {};
      const skyRadius = Number(cfg.radius) || 7.0;
      return {
        walkRadius: Math.max(2.0, skyRadius - 0.08),
        skyCenter: Array.isArray(st.skyCenter) ? st.skyCenter : [0.0, 0.6, 0.0],
        yawDeg: Number(st.skyYawDeg) || 0.0,
        compensation: params.compensation || "simple",
        showRoof: st.showRoof !== false
      };
    }

    const clickAnchor = {
      active: false,
      pos: [0, 0, -1],
      normal: [0, 0, 1],
      wallIdx: 0,
      u: [0, 0, -1],
      age: 0.0
    };

    function wrapX(x, w) {
      let r = x % w;
      if (r < 0) r += w;
      return r;
    }

    function shortestDeltaX(fromX, toX, w) {
      let d = toX - fromX;
      if (d > w * 0.5) d -= w;
      else if (d < -w * 0.5) d += w;
      return d;
    }

    function roomXYToPose(x, y) {
      const sx = wrapX(x, roomPerim);
      let seg = loopSegs[0];
      for (let i = 0; i < loopSegs.length; i++) {
        if (sx >= loopSegs[i].sStart && sx <= loopSegs[i].sEnd) {
          seg = loopSegs[i];
          break;
        }
      }
      const pl = seg.pl;
      const u = clamp((sx - seg.sStart) / Math.max(1e-5, seg.lenU), 0.0, 1.0);
      const basePt = wallUVToPoint(u, 1.0, pl); // Point au sol (y=0)

      // Hauteur max imposée par la hauteur du mur et les deux pans de toit
      let maxY = pl.lenV;
      for (let r = 5; r <= 6; r++) {
        const rp = planes[r];
        if (rp && rp.normal[1] < -1e-4) {
          const yRoof = (rp.d - rp.normal[0] * basePt[0] - rp.normal[2] * basePt[2]) / rp.normal[1];
          if (yRoof < maxY) maxY = yRoof;
        }
      }
      const cy = clamp(y, 0.0, Math.max(0.15, maxY));
      const v = clamp(1.0 - cy / Math.max(1e-5, pl.lenV), 0.0, 1.0);
      const pos = wallUVToPoint(u, v, pl);
      return {
        pos,
        wallIdx: seg.wallIdx,
        uWall: u,
        vWall: v,
        maxY,
        normal: pl.normal,
        right: vNorm(pl.edgeU),
        up: [0, 1, 0],
        uVec: [0, 0, -1]
      };
    }

    function skyXYToPose(x, y, scfg) {
      const sx = wrapX(x, SKY_WORLD_W);
      const u360 = sx / SKY_WORLD_W;
      const cy = clamp(y, 0.0, SKY_WORLD_H);
      const lat = SKY_LAT_MIN + (cy / SKY_WORLD_H) * (SKY_LAT_MAX - SKY_LAT_MIN);
      const v360 = clamp(0.5 - lat / Math.PI, 0.02, 0.98);
      const localDir = equirectUVToSkyLocalDir(u360, v360);
      const theta = (u360 - 0.5) * Math.PI * 2.0;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const cosL = Math.cos(lat);
      const sinL = Math.sin(lat);
      const right = [cosT, 0.0, sinT];
      const up = [-sinL * sinT, cosL, sinL * cosT];
      const rWalk = scfg.walkRadius;
      return {
        pos: [localDir[0] * rWalk, localDir[1] * rWalk, localDir[2] * rWalk],
        wallIdx: 0,
        u360,
        v360,
        maxY: SKY_WORLD_H,
        normal: [-localDir[0], -localDir[1], -localDir[2]],
        right,
        up,
        uVec: localDir
      };
    }

    function isColliderSolidAt(x, y, isSky, scfg) {
      if (!collider || !collider.hasAnyCollider()) return false;
      if (isSky) {
        const pose = skyXYToPose(x, y, scfg);
        return collider.isWallAtSkyDir(pose.uVec, scfg.yawDeg);
      }
      const pose = roomXYToPose(x, y);
      return collider.isWallAtWallUV(pose.wallIdx, pose.uWall, pose.vWall);
    }

    function makeSauteur(i) {
      const w = isSkyMode() ? SKY_WORLD_W : roomPerim;
      return {
        idx: i,
        x: ((i + 0.5) / Math.max(1, params.count)) * w,
        y: 0.25 + (i % 4) * 0.14,
        vx: 0.0,
        vy: 0.0,
        waitTimer: Math.random() * 0.55,
        grounded: false,
        squash: 1.0,
        facing: (i % 2 === 0) ? 1.0 : -1.0,
        goalX: null,
        goalTimer: 0.0,
        lastPose: null
      };
    }

    function ensureCount(targetCount) {
      while (sauteurs.length < targetCount) {
        sauteurs.push(makeSauteur(sauteurs.length));
      }
      if (sauteurs.length > targetCount) {
        sauteurs.length = targetCount;
      }
    }

    function resetAll() {
      const w = isSkyMode() ? SKY_WORLD_W : roomPerim;
      for (let i = 0; i < sauteurs.length; i++) {
        const s = sauteurs[i];
        s.x = ((i + 0.5) / Math.max(1, sauteurs.length)) * w;
        s.y = 0.28 + (i % 5) * 0.12;
        s.vx = 0.0;
        s.vy = 0.0;
        s.waitTimer = Math.random() * 0.5;
        s.grounded = false;
        s.squash = 1.0;
        s.goalX = null;
        s.goalTimer = 0.0;
      }
    }

    ensureCount(params.count);

    function flushEmpty(layerOverride) {
      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(SLOT_ID, null, null, 0, layerOverride || currentLayer());
      }
    }

    function step(dt) {
      if (!params.enabled) {
        if (wasEnabled) {
          flushEmpty();
          wasEnabled = false;
        }
        return;
      }
      wasEnabled = true;
      ensureCount(params.count);

      if (clickAnchor.active) clickAnchor.age += dt;

      const isSky = isSkyMode();
      const scfg = getSkyConfig();
      const worldW = isSky ? SKY_WORLD_W : roomPerim;
      const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
      const grav = 4.6 * clamp(Number(params.gravity) || 1.0, 0.2, 2.5);
      const jumpPow = clamp(Number(params.jumpPower) || 1.0, 0.3, 2.2);

      // Rayon physique en mètres (dans l'espace 2D déroulé)
      const rad = 0.042 * size;
      const maxFall = -4.2;

      for (let i = 0; i < sauteurs.length; i++) {
        const s = sauteurs[i];
        if (s.goalTimer > 0.0) {
          s.goalTimer -= dt;
          if (s.goalTimer <= 0.0) s.goalX = null;
        }

        // 1. Gravité
        s.vy = Math.max(maxFall, s.vy - grav * dt);

        // 2. Détection sol (collider sous les pieds ou sol de sécurité y <= rad)
        const onFloor = s.y <= rad + 0.006;
        const onCollider = isColliderSolidAt(s.x, s.y - rad - 0.014, isSky, scfg);
        s.grounded = (onFloor || onCollider) && s.vy <= 0.15;

        if (s.grounded) {
          s.waitTimer += dt;
          s.vx *= Math.pow(0.80, dt * 60.0);
          // Écrasement progressif en préparation du saut
          const prepFrac = clamp(s.waitTimer / 0.55, 0.0, 1.0);
          s.squash = 1.0 - 0.32 * prepFrac * prepFrac;
        } else {
          // Étirement selon vitesse verticale
          s.squash = clamp(1.0 + Math.abs(s.vy) * 0.12, 0.8, 1.45);
        }

        // 3. Impulsion de saut (fidèle à SauteursLayer.cpp : s.w >= 32 à 60Hz ≈ 0.53 s)
        if (s.grounded && s.waitTimer >= 0.45 + (i % 5) * 0.06) {
          s.waitTimer = 0.0;
          let dirSign = (Math.random() - 0.5) * 2.0;
          if (params.clickMode === "attirer" && s.goalX !== null) {
            const dx = shortestDeltaX(s.x, s.goalX, worldW);
            if (Math.abs(dx) > 0.06) {
              dirSign = clamp(dx * 1.4, -1.0, 1.0);
            }
          }
          s.vx = dirSign * (0.95 + Math.random() * 0.85) * jumpPow;
          s.vy = (1.65 + Math.random() * 0.95) * jumpPow;
          if (Math.abs(s.vx) > 0.05) s.facing = s.vx >= 0 ? 1.0 : -1.0;

          // Rebond immédiat si un mur collider bloque à droite/gauche
          if (s.vx > 0 && isColliderSolidAt(s.x + rad + 0.015, s.y, isSky, scfg)) s.vx = -s.vx;
          else if (s.vx < 0 && isColliderSolidAt(s.x - rad - 0.015, s.y, isSky, scfg)) s.vx = -s.vx;
          s.squash = 1.38;
        }

        // 4. Collisions prédictives contre le Pass Collider
        const dxStep = s.vx * dt;
        const dyStep = s.vy * dt;

        if (dyStep < 0 && isColliderSolidAt(s.x, s.y - rad + dyStep, isSky, scfg)) {
          s.vy = 0.0;
        } else if (dyStep > 0 && isColliderSolidAt(s.x, s.y + rad + dyStep, isSky, scfg)) {
          s.vy = -s.vy * 0.35;
        }

        if (dxStep > 0 && isColliderSolidAt(s.x + rad + dxStep, s.y, isSky, scfg)) {
          s.vx = -s.vx * 0.55;
          s.facing = -1.0;
        } else if (dxStep < 0 && isColliderSolidAt(s.x - rad + dxStep, s.y, isSky, scfg)) {
          s.vx = -s.vx * 0.55;
          s.facing = 1.0;
        }

        // 5. Intégration du mouvement + wrapping cyclique X
        s.x = wrapX(s.x + s.vx * dt, worldW);
        s.y += s.vy * dt;

        // 6. Anti-pénétration douce si peint dedans
        if (isColliderSolidAt(s.x, s.y, isSky, scfg)) {
          s.y += 1.2 * dt;
          if (s.vy < 0) s.vy = 0.0;
        }

        // 7. Bornes verticales (sol et plafond)
        if (s.y < rad) {
          s.y = rad;
          if (s.vy < 0) s.vy = 0.0;
        }
        const pose = isSky ? skyXYToPose(s.x, s.y, scfg) : roomXYToPose(s.x, s.y);
        if (s.y > pose.maxY - rad) {
          s.y = Math.max(rad, pose.maxY - rad);
          if (s.vy > 0) s.vy = -s.vy * 0.3;
        }
        s.lastPose = pose;
      }

      // 8. Répulsion élastique douce entre sauteurs (inspirée de SurSauteurLayer.cpp)
      const minSep = rad * 2.1;
      for (let i = 0; i < sauteurs.length; i++) {
        for (let j = i + 1; j < sauteurs.length; j++) {
          const a = sauteurs[i];
          const b = sauteurs[j];
          const dx = shortestDeltaX(b.x, a.x, worldW);
          const dy = a.y - b.y;
          const dSq = dx * dx + dy * dy;
          if (dSq > 1e-7 && dSq < minSep * minSep) {
            const d = Math.sqrt(dSq);
            const nx = dx / d;
            const ny = dy / d;
            const push = (minSep - d) * 0.5;
            a.x = wrapX(a.x + nx * push, worldW);
            a.y += ny * push;
            b.x = wrapX(b.x - nx * push, worldW);
            b.y -= ny * push;
          }
        }
      }

      // 9. Émission géométrie 3D
      emitter.reset();
      const baseRgb = hexToRgb01(params.color);
      const darkRgb = [baseRgb[0] * 0.45, baseRgb[1] * 0.45, baseRgb[2] * 0.45];

      for (let i = 0; i < sauteurs.length; i++) {
        const s = sauteurs[i];
        const pose = s.lastPose || (isSky ? skyXYToPose(s.x, s.y, scfg) : roomXYToPose(s.x, s.y));
        const k = computeScaleK(isSky, pose.pos, pose.uVec, planes, scfg);
        const r = rad * k;
        const wHalf = r / Math.sqrt(s.squash);
        const hHalf = r * s.squash;
        const center = vAddScaled(pose.pos, pose.normal, 0.012 * size * k);
        const n = pose.normal;
        const rt = pose.right;
        const up = pose.up;

        // Ombre portée
        emitter.emitDisk(vAddScaled(pose.pos, n, 0.002 * k), n, rt, up, hHalf * 0.85, wHalf * 1.05, 8, 0, 0, 0, 0.24);
        // Contour sombre + corps coloré
        emitter.emitDisk(vAddScaled(center, n, -0.001 * k), n, rt, up, hHalf * 1.18, wHalf * 1.18, 10, darkRgb[0], darkRgb[1], darkRgb[2], 1.0);
        emitter.emitDisk(center, n, rt, up, hHalf, wHalf, 10, baseRgb[0], baseRgb[1], baseRgb[2], 1.0);

        // Deux petits yeux expressifs
        const eyeY = hHalf * 0.25;
        const eyeX = s.facing * wHalf * 0.28;
        for (let e = -1; e <= 1; e += 2) {
          const ePos = [
            center[0] + up[0] * eyeY + rt[0] * (eyeX + e * wHalf * 0.28) + n[0] * (0.003 * k),
            center[1] + up[1] * eyeY + rt[1] * (eyeX + e * wHalf * 0.28) + n[1] * (0.003 * k),
            center[2] + up[2] * eyeY + rt[2] * (eyeX + e * wHalf * 0.28) + n[2] * (0.003 * k)
          ];
          emitter.emitDisk(ePos, n, rt, up, r * 0.24, r * 0.24, 6, 1.0, 1.0, 1.0, 1.0);
          emitter.emitDisk(vAddScaled(ePos, n, 0.001 * k), n, rt, up, r * 0.12, r * 0.12, 6, 0.05, 0.06, 0.09, 1.0);
        }
      }

      if (sauteurs.length > 0) {
        emitter.emitClickFeedback(clickAnchor, params, (pos, uVec) => computeScaleK(isSky, pos, uVec, planes, scfg));
      }

      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(SLOT_ID, emitter.pos, emitter.col, emitter.getCount(), currentLayer());
      }
    }

    function pointToXY(clientX, clientY, canvas, camera) {
      const ray = rayFromClient(clientX, clientY, canvas, camera);
      if (!ray) return null;
      const scfg = getSkyConfig();
      if (isSkyMode()) {
        const localDir = worldDirToSkyLocal(ray.dir, scfg.yawDeg);
        const uv = skyLocalDirToEquirectUV(localDir);
        const lat = (0.5 - uv.v) * Math.PI;
        const y = clamp((lat - SKY_LAT_MIN) / (SKY_LAT_MAX - SKY_LAT_MIN), 0.0, 1.0) * SKY_WORLD_H;
        const x = uv.u * SKY_WORLD_W;
        clickAnchor.active = true;
        clickAnchor.age = 0.0;
        clickAnchor.u = localDir.slice();
        clickAnchor.pos = [localDir[0] * scfg.walkRadius, localDir[1] * scfg.walkRadius, localDir[2] * scfg.walkRadius];
        clickAnchor.normal = [-localDir[0], -localDir[1], -localDir[2]];
        return { x, y, worldW: SKY_WORLD_W };
      }

      const hit = rayRoomDistance(ray.origin, ray.dir, planes);
      if (!hit.hit) return null;
      clickAnchor.active = true;
      clickAnchor.age = 0.0;
      clickAnchor.pos = hit.point.slice();
      clickAnchor.normal = planes[hit.wallIdx].normal.slice();
      clickAnchor.wallIdx = hit.wallIdx;

      for (let i = 0; i < loopSegs.length; i++) {
        if (loopSegs[i].wallIdx === hit.wallIdx) {
          const x = loopSegs[i].sStart + hit.u * loopSegs[i].lenU;
          const y = (1.0 - hit.v) * loopSegs[i].pl.lenV;
          return { x, y, worldW: roomPerim };
        }
      }
      // Si clic sur SOL ou toit, mapper vers le segment le plus proche via la direction horizontale
      const theta = Math.atan2(hit.point[0], -hit.point[2]);
      const uApprox = ((theta / (Math.PI * 2.0)) + 1.0) % 1.0;
      return { x: uApprox * roomPerim, y: hit.point[1], worldW: roomPerim };
    }

    function applyClickAction(clientX, clientY, canvas, camera) {
      if (!params.enabled || params.clickMode === "autonome") return;
      const target = pointToXY(clientX, clientY, canvas, camera);
      if (!target) return;
      const jumpPow = clamp(Number(params.jumpPower) || 1.0, 0.3, 2.2);

      if (params.clickMode === "attirer") {
        for (let i = 0; i < sauteurs.length; i++) {
          sauteurs[i].goalX = target.x;
          sauteurs[i].goalTimer = 2.8;
          if (sauteurs[i].grounded) sauteurs[i].waitTimer = 1.0;
        }
      } else {
        // Mode "impulsion" : explosion/rebond radial autour du point cliqué
        const burstR = 1.35;
        for (let i = 0; i < sauteurs.length; i++) {
          const s = sauteurs[i];
          const dx = shortestDeltaX(target.x, s.x, target.worldW);
          const dy = s.y - target.y;
          const d = Math.hypot(dx, dy);
          if (d < burstR) {
            const falloff = 1.0 - d / burstR;
            const signX = Math.abs(dx) > 0.02 ? (dx > 0 ? 1.0 : -1.0) : ((i % 2 === 0) ? 1.0 : -1.0);
            s.vx += signX * (1.2 + 1.8 * falloff) * jumpPow;
            s.vy = Math.max(s.vy, (1.8 + 1.6 * falloff) * jumpPow);
            s.grounded = false;
          }
        }
      }
    }

    function persist() {
      saveStored(STORAGE_KEY, params);
    }

    return {
      params,
      sauteurs,
      isColliderSolidAt,
      setParam(key, value) {
        if (key === "enabled") {
          params.enabled = Boolean(value);
          if (!params.enabled) {
            flushEmpty();
            wasEnabled = false;
          }
        } else if (key === "support") {
          const next = value === "sky" ? "sky" : "scene";
          if (next !== params.support) {
            flushEmpty(currentLayer());
            params.support = next;
            clickAnchor.active = false;
            resetAll();
          }
        } else if (key === "compensation") {
          const c = String(value || "simple");
          params.compensation = (c === "exact" || c === "sans") ? c : "simple";
        } else if (key === "count") {
          params.count = clamp(Math.round(Number(value) || 1), 1, MAX_SAUTEURS);
          ensureCount(params.count);
        } else if (key === "size") {
          params.size = clamp(Number(value) || 1.0, 0.3, 3.0);
        } else if (key === "gravity") {
          params.gravity = clamp(Number(value) || 1.0, 0.2, 2.5);
        } else if (key === "jumpPower") {
          params.jumpPower = clamp(Number(value) || 1.0, 0.3, 2.2);
        } else if (key === "color") {
          const s = String(value || "").trim();
          if (/^#[0-9a-fA-F]{6}$/.test(s)) params.color = s;
        } else if (key === "clickMode") {
          params.clickMode = (value === "attirer" || value === "autonome") ? value : "impulsion";
        } else if (key === "showClickFeedback") {
          params.showClickFeedback = Boolean(value);
        } else if (key === "persistFeedback") {
          params.persistFeedback = Boolean(value);
        }
        persist();
      },
      recenter() {
        clickAnchor.active = false;
        resetAll();
      },
      reset() {
        const wasOn = params.enabled;
        const prevLayer = currentLayer();
        Object.assign(params, DEFAULT_PARAMS);
        params.enabled = wasOn;
        if (prevLayer !== currentLayer()) flushEmpty(prevLayer);
        clickAnchor.active = false;
        ensureCount(params.count);
        resetAll();
        persist();
      },
      step,
      onPointerDown(clientX, clientY, canvas, camera) {
        applyClickAction(clientX, clientY, canvas, camera);
      },
      onPointerMove(clientX, clientY, canvas, camera) {
        if (params.clickMode === "attirer") {
          applyClickAction(clientX, clientY, canvas, camera);
        }
      },
      onPointerUp() {}
    };
  };
})();
