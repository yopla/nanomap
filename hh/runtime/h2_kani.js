// Bestiole Kani (inspirée de KaniLayer.cpp / patch-319b) :
// Corps flottant + 8 pattes IK 2 segments qui ne s'ancrent QUE sur les pixels blancs du Pass Collider.
(function () {
  const G = window.H2CreatureGeom;
  const {
    AVG_WALL_DISTANCE,
    clamp,
    hexToRgb01,
    loadStored,
    saveStored,
    vDot,
    vCross,
    vNorm,
    vSub,
    vAddScaled,
    projectToPlane,
    buildAnyTangent,
    rotateAroundAxis,
    buildRoomPlanes,
    clampInsidePlanes,
    rayRoomDistance,
    walkOnRoom,
    walkOnSphere,
    worldDirToSkyLocal,
    pickRandomPointOnWall,
    computeScaleK,
    rayFromClient,
    MeshEmitter
  } = G;

  const STORAGE_KEY = "h2_kani_params_v1";
  const SLOT_ID = "kani";
  const MAX_KANIS = 6;
  const MAX_VERTS_PER_KANI = 3000;
  const FEEDBACK_MAX_VERTS = 420;

  const DEFAULT_PARAMS = {
    enabled: false,
    support: "scene", // "scene" | "sky"
    compensation: "simple",
    limbMode: "pattes", // "pattes" | "tentacules"
    count: 1,
    size: 1.0,
    speed: 0.55,
    legReach: 0.42,
    color: "#ff6b4a",
    clickMode: "proche", // "libre" | "proche" | "autonome"
    showClickFeedback: true,
    persistFeedback: false
  };

  // 8 pattes réparties autour de la carapace (4 gauche, 4 droite)
  const LEG_SPECS = [
    { side: -1, fwdBias: 0.85, latBias: -0.65, bendBias: -0.6 },
    { side: -1, fwdBias: 0.32, latBias: -0.95, bendBias: -0.25 },
    { side: -1, fwdBias: -0.32, latBias: -0.95, bendBias: 0.25 },
    { side: -1, fwdBias: -0.85, latBias: -0.65, bendBias: 0.6 },
    { side: 1, fwdBias: 0.85, latBias: 0.65, bendBias: -0.6 },
    { side: 1, fwdBias: 0.32, latBias: 0.95, bendBias: -0.25 },
    { side: 1, fwdBias: -0.32, latBias: 0.95, bendBias: 0.25 },
    { side: 1, fwdBias: -0.85, latBias: 0.65, bendBias: 0.6 }
  ];

  function createKaniUnit(idx, planes, getSkyConfig, getIsSky, collider) {
    const kani = {
      idx,
      pos: [0, 0, 0],
      u: [0, 0, -1],
      wallIdx: 0,
      normal: [0, 0, 1],
      forward: [1, 0, 0],
      right: [0, -1, 0],
      velLen: 0.0,
      targetPos: [0, 0, -1],
      targetDir: [0, 0, -1],
      nearTargetPos: [0, 0, -1],
      nearTargetDir: [0, 0, -1],
      nearTimer: 0.0,
      wanderTimer: 0.4 + idx * 0.8,
      goingToClick: false,
      clickTargetPos: [0, 0, -1],
      clickTargetDir: [0, 0, -1],
      clickArriveTimer: 0.0,
      phase: idx * 1.4,
      moveCooldown: 0.0,
      legs: LEG_SPECS.map((spec, lIdx) => ({
        spec,
        lIdx,
        grounded: false,
        targetGrounded: false,
        extendBlend: 0.0,
        moving: false,
        moveT: 1.0,
        pos: [0, 0, 0],
        normal: [0, 0, 1],
        wallIdx: 0,
        u: [0, 0, -1],
        startPos: [0, 0, 0],
        startNormal: [0, 0, 1],
        targetPos: [0, 0, 0],
        targetNormal: [0, 0, 1],
        targetWallIdx: 0,
        targetU: [0, 0, -1],
        shoulderPos: [0, 0, 0],
        kneePos: [0, 0, 0],
        footRenderPos: [0, 0, 0]
      }))
    };

    function getScaleKAt(pos, uVec) {
      return computeScaleK(getIsSky(), pos, uVec, planes, getSkyConfig());
    }

    function advanceSurface(startPos, startWall, startU, dirVec, dist, cfg, isSky) {
      const mv = [dirVec[0] * dist, dirVec[1] * dist, dirVec[2] * dist];
      if (isSky) {
        return walkOnSphere(startU, dirVec, mv, cfg.walkRadius);
      }
      return walkOnRoom(startPos, startWall, dirVec, mv, planes, cfg.showRoof);
    }

    function castRaySurface(startPos, startWall, startU, dirVec, minDist, maxDist, idealDist, cfg, isSky, effScale) {
      if (!collider || !collider.hasAnyCollider()) return null;
      if (maxDist <= minDist + 1e-4) return null;

      // Si l'origine minDist est déjà sur un collider plein, avancer jusqu'à idealDist tant qu'on reste dessus
      const res0 = advanceSurface(startPos, startWall, startU, dirVec, minDist, cfg, isSky);
      if (collider.samplePoint(isSky, res0.pos, res0.wallIdx, res0.u, cfg.yawDeg)) {
        const spanEnd = Math.min(maxDist, Math.max(minDist, idealDist));
        let bestInside = res0;
        const innerSteps = 8;
        for (let s = 1; s <= innerSteps; s++) {
          const d = minDist + ((spanEnd - minDist) * s) / innerSteps;
          const rIn = advanceSurface(startPos, startWall, startU, dirVec, d, cfg, isSky);
          if (collider.samplePoint(isSky, rIn.pos, rIn.wallIdx, rIn.u, cfg.yawDeg)) {
            bestInside = rIn;
          } else {
            break;
          }
        }
        return bestInside;
      }

      // Pas fin adaptatif pour ne pas sauter au-dessus des contours fins (2 px)
      const stepSize = Math.max(0.008, 0.014 * effScale);
      const steps = clamp(Math.ceil((maxDist - minDist) / stepSize), 14, 36);
      const stepD = (maxDist - minDist) / steps;
      let prevD = minDist;
      for (let s = 1; s <= steps; s++) {
        const d = minDist + s * stepD;
        const res = advanceSurface(startPos, startWall, startU, dirVec, d, cfg, isSky);
        if (collider.samplePoint(isSky, res.pos, res.wallIdx, res.u, cfg.yawDeg)) {
          // Affinement binaire (5 itérations) pour coller au bord exact du collider
          let lo = prevD;
          let hi = d;
          let bestRes = res;
          for (let b = 0; b < 5; b++) {
            const mid = (lo + hi) * 0.5;
            const mRes = advanceSurface(startPos, startWall, startU, dirVec, mid, cfg, isSky);
            if (collider.samplePoint(isSky, mRes.pos, mRes.wallIdx, mRes.u, cfg.yawDeg)) {
              hi = mid;
              bestRes = mRes;
            } else {
              lo = mid;
            }
          }
          return bestRes;
        }
        prevD = d;
      }
      return null;
    }

    const SEARCH_ANGLES = [0.0, 0.20, -0.20, 0.42, -0.42, 0.68, -0.68, 0.96, -0.96];

    function findColliderHold(basePos, baseWall, baseU, baseNorm, legDir, maxReach, effScale, cfg, isSky, originPos) {
      if (!collider || !collider.hasAnyCollider()) return null;

      const minDist = 0.048 * effScale;
      const scanMax = Math.max(minDist + 0.02 * effScale, maxReach * 0.94);
      const idealDist = maxReach * 0.62;
      const maxEuclidean = maxReach * 0.98;
      const refOrigin = originPos || basePos;

      for (let i = 0; i < SEARCH_ANGLES.length; i++) {
        const ang = SEARCH_ANGLES[i];
        const rayDir = ang === 0.0
          ? legDir
          : vNorm(projectToPlane(rotateAroundAxis(legDir, baseNorm, ang), baseNorm));
        const hit = castRaySurface(basePos, baseWall, baseU, rayDir, minDist, scanMax, idealDist, cfg, isSky, effScale);
        if (hit) {
          const dEucl = Math.hypot(
            hit.pos[0] - refOrigin[0],
            hit.pos[1] - refOrigin[1],
            hit.pos[2] - refOrigin[2]
          );
          if (dEucl <= maxEuclidean) {
            return hit;
          }
        }
      }
      return null;
    }

    function getLegDir(leg) {
      const f = kani.forward;
      const r = kani.right;
      return vNorm([
        f[0] * leg.spec.fwdBias + r[0] * leg.spec.latBias,
        f[1] * leg.spec.fwdBias + r[1] * leg.spec.latBias,
        f[2] * leg.spec.fwdBias + r[2] * leg.spec.latBias
      ]);
    }

    function solveLegIK(leg, reachMeters, effScale) {
      const lDir = getLegDir(leg);
      const shoulder = [
        kani.pos[0] + lDir[0] * (0.040 * effScale) + kani.normal[0] * (0.014 * effScale),
        kani.pos[1] + lDir[1] * (0.040 * effScale) + kani.normal[1] * (0.014 * effScale),
        kani.pos[2] + lDir[2] * (0.040 * effScale) + kani.normal[2] * (0.014 * effScale)
      ];
      leg.shoulderPos = shoulder;

      const L1Ext = Math.max(0.05 * effScale, reachMeters * 0.60);
      const L2Ext = Math.max(0.05 * effScale, reachMeters * 0.62);
      const L1Fold = 0.048 * effScale;
      const L2Fold = 0.048 * effScale;
      const activeBlend = (leg.grounded || (leg.moving && leg.targetGrounded)) ? 1.0 : leg.extendBlend;
      const L1 = L1Fold + (L1Ext - L1Fold) * activeBlend;
      const L2 = L2Fold + (L2Ext - L2Fold) * activeBlend;
      const maxR = (L1 + L2) * 0.975;
      const minR = 0.02 * effScale;

      const footSurface = leg.grounded
        ? vAddScaled(leg.pos, leg.normal, 0.003 * effScale)
        : leg.pos;
      let toFoot = vSub(footSurface, shoulder);
      let dist = Math.hypot(toFoot[0], toFoot[1], toFoot[2]);
      if (dist < minR) {
        toFoot = [lDir[0] * minR, lDir[1] * minR, lDir[2] * minR];
        dist = minR;
      } else if (dist > maxR) {
        const s = maxR / dist;
        toFoot = [toFoot[0] * s, toFoot[1] * s, toFoot[2] * s];
        dist = maxR;
      }

      const dirIK = [toFoot[0] / dist, toFoot[1] / dist, toFoot[2] / dist];
      leg.footRenderPos = vAddScaled(shoulder, dirIK, dist);

      const legNorm = vNorm([
        kani.normal[0] + leg.normal[0],
        kani.normal[1] + leg.normal[1],
        kani.normal[2] + leg.normal[2]
      ]);

      let bend = vCross(legNorm, dirIK);
      if (Math.hypot(bend[0], bend[1], bend[2]) < 1e-4) {
        bend = projectToPlane(kani.right, dirIK);
      }
      bend = vNorm(bend);
      const pref = [
        kani.forward[0] * leg.spec.bendBias + legNorm[0] * 0.55,
        kani.forward[1] * leg.spec.bendBias + legNorm[1] * 0.55,
        kani.forward[2] * leg.spec.bendBias + legNorm[2] * 0.55
      ];
      if (vDot(bend, pref) < 0.0) {
        bend = [-bend[0], -bend[1], -bend[2]];
      }
      const bendDir = vNorm([
        bend[0] * 0.65 + legNorm[0] * 0.75,
        bend[1] * 0.65 + legNorm[1] * 0.75,
        bend[2] * 0.65 + legNorm[2] * 0.75
      ]);

      const cosLaw = clamp((L1 * L1 + dist * dist - L2 * L2) / (2.0 * L1 * dist), -1.0, 1.0);
      const d1 = L1 * cosLaw;
      const h = Math.sqrt(Math.max(0.0, L1 * L1 - d1 * d1));
      leg.kneePos = [
        shoulder[0] + dirIK[0] * d1 + bendDir[0] * h,
        shoulder[1] + dirIK[1] * d1 + bendDir[1] * h,
        shoulder[2] + dirIK[2] * d1 + bendDir[2] * h
      ];
    }

    function resetPose(params) {
      const isSky = getIsSky();
      const cfg = getSkyConfig();
      kani.goingToClick = false;
      kani.clickArriveTimer = 0.0;
      kani.nearTimer = 0.0;

      if (isSky) {
        const yawOffset = (idx - 0.5 * (Math.max(1, params.count) - 1)) * 0.55;
        kani.u = vNorm([Math.sin(yawOffset), -0.05 + (idx % 2) * 0.16, -Math.cos(yawOffset)]);
        kani.pos = [kani.u[0] * cfg.walkRadius, kani.u[1] * cfg.walkRadius, kani.u[2] * cfg.walkRadius];
        kani.normal = [-kani.u[0], -kani.u[1], -kani.u[2]];
        const up = [0, 1, 0];
        const cr = vCross(up, kani.u);
        kani.forward = vNorm(projectToPlane(cr.every((c) => Math.abs(c) < 1e-4) ? [1, 0, 0] : cr, kani.u));
        kani.right = vNorm(vCross(kani.forward, kani.normal));
        kani.targetDir = vNorm([Math.sin(yawOffset + 0.8), 0.1, -Math.cos(yawOffset + 0.8)]);
      } else {
        const startWall = idx % Math.min(5, planes.length);
        const pl = planes[startWall];
        kani.wallIdx = startWall;
        kani.pos = pl.center.slice();
        kani.normal = pl.normal.slice();
        kani.forward = vNorm(projectToPlane(vSub(pl.quad[1], pl.quad[0]), kani.normal));
        kani.right = vNorm(vCross(kani.forward, kani.normal));
        kani.targetPos = pickRandomPointOnWall(planes[(startWall + 1) % Math.min(5, planes.length)]);
      }

      const kHead = getScaleKAt(kani.pos, kani.u);
      const effScale = (Number(params.size) || 1.0) * kHead;
      const reach = (Number(params.legReach) || 0.42) * effScale;

      for (let i = 0; i < kani.legs.length; i++) {
        const leg = kani.legs[i];
        const lDir = getLegDir(leg);
        const hold = findColliderHold(kani.pos, kani.wallIdx, kani.u, kani.normal, lDir, reach, effScale, cfg, isSky, kani.pos);
        if (hold) {
          leg.grounded = true;
          leg.targetGrounded = true;
          leg.extendBlend = 1.0;
          leg.pos = hold.pos.slice();
          leg.normal = hold.normal.slice();
          leg.wallIdx = isSky ? 0 : hold.wallIdx;
          leg.u = isSky ? hold.u.slice() : [0, 0, -1];
        } else {
          leg.grounded = false;
          leg.targetGrounded = false;
          leg.extendBlend = 0.0;
          const foldRes = advanceSurface(kani.pos, kani.wallIdx, kani.u, lDir, 0.068 * effScale, cfg, isSky);
          leg.pos = vAddScaled(foldRes.pos, foldRes.normal, 0.024 * effScale);
          leg.normal = foldRes.normal.slice();
          leg.wallIdx = isSky ? 0 : foldRes.wallIdx;
          leg.u = isSky ? foldRes.u.slice() : [0, 0, -1];
        }
        leg.moving = false;
        leg.moveT = 1.0;
        leg.targetPos = leg.pos.slice();
        leg.targetNormal = leg.normal.slice();
        leg.targetWallIdx = leg.wallIdx;
        leg.targetU = leg.u.slice();
        solveLegIK(leg, reach, effScale);
      }
    }

    function pickNearClickTarget(clickAnchor, effScale, cfg, isSky) {
      const ang = Math.random() * Math.PI * 2.0;
      const dist = (0.14 + Math.random() * 0.22) * effScale;
      if (isSky) {
        const tangA = buildAnyTangent(clickAnchor.u);
        const tangB = vNorm(vCross(tangA, clickAnchor.u));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        kani.nearTargetDir = walkOnSphere(clickAnchor.u, tangA, mv, cfg.walkRadius).u.slice();
      } else {
        const tangA = buildAnyTangent(clickAnchor.normal);
        const tangB = vNorm(vCross(tangA, clickAnchor.normal));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        kani.nearTargetPos = walkOnRoom(clickAnchor.pos, clickAnchor.wallIdx, tangA, mv, planes, cfg.showRoof).pos.slice();
      }
      kani.nearTimer = 1.0 + Math.random() * 0.8;
    }

    function step(dt, params, clickAnchor) {
      const isSky = getIsSky();
      const cfg = getSkyConfig();
      const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
      const speed = clamp(Number(params.speed) || 0.55, 0.1, 2.0);
      const kHead = getScaleKAt(kani.pos, kani.u);
      const effScale = size * kHead;
      const reach = clamp(Number(params.legReach) || 0.42, 0.15, 1.0) * effScale;
      const clickMode = params.clickMode || "proche";

      // 1. Mouvement fluide du corps
      let activeGoalPos = kani.targetPos;
      let activeGoalDir = kani.targetDir;

      if (clickMode === "autonome") {
        kani.goingToClick = false;
      } else if (clickMode === "proche" && clickAnchor && clickAnchor.active) {
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(kani.u, clickAnchor.u), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist > 0.36 * effScale) {
            activeGoalDir = clickAnchor.u;
            kani.nearTimer = 0.0;
          } else {
            kani.nearTimer -= dt;
            if (kani.nearTimer <= 0.0) pickNearClickTarget(clickAnchor, effScale, cfg, isSky);
            activeGoalDir = kani.nearTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            clickAnchor.pos[0] - kani.pos[0],
            clickAnchor.pos[1] - kani.pos[1],
            clickAnchor.pos[2] - kani.pos[2]
          );
          if (dClick > 0.36 * effScale) {
            activeGoalPos = clickAnchor.pos;
            kani.nearTimer = 0.0;
          } else {
            kani.nearTimer -= dt;
            if (kani.nearTimer <= 0.0) pickNearClickTarget(clickAnchor, effScale, cfg, isSky);
            activeGoalPos = kani.nearTargetPos;
          }
        }
      } else if (clickMode === "libre" && kani.goingToClick) {
        kani.clickArriveTimer += dt;
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(kani.u, kani.clickTargetDir), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist < 0.22 * effScale || kani.clickArriveTimer > 5.0) {
            kani.goingToClick = false;
            kani.wanderTimer = 0.0;
          } else {
            activeGoalDir = kani.clickTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            kani.clickTargetPos[0] - kani.pos[0],
            kani.clickTargetPos[1] - kani.pos[1],
            kani.clickTargetPos[2] - kani.pos[2]
          );
          if (dClick < 0.22 * effScale || kani.clickArriveTimer > 5.0) {
            kani.goingToClick = false;
            kani.wanderTimer = 0.0;
          } else {
            activeGoalPos = kani.clickTargetPos;
          }
        }
      }

      if (clickMode === "autonome" || (clickMode === "libre" && !kani.goingToClick) || (clickMode === "proche" && (!clickAnchor || !clickAnchor.active))) {
        kani.wanderTimer -= dt;
        if (kani.wanderTimer <= 0.0) {
          kani.wanderTimer = 2.5 + Math.random() * 2.5;
          if (isSky) {
            const theta = Math.random() * Math.PI * 2.0;
            const phi = (Math.random() - 0.5) * 1.7;
            kani.targetDir = vNorm([Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)]);
            activeGoalDir = kani.targetDir;
          } else {
            const maxWalls = cfg.showRoof ? planes.length : Math.min(5, planes.length);
            kani.targetPos = pickRandomPointOnWall(planes[Math.floor(Math.random() * maxWalls)]);
            activeGoalPos = kani.targetPos;
          }
        }
      }

      let desiredDir;
      let distToGoal = 1.0;
      if (isSky) {
        desiredDir = projectToPlane(activeGoalDir, kani.u);
        distToGoal = Math.acos(clamp(vDot(kani.u, activeGoalDir), -1.0, 1.0)) * cfg.walkRadius;
      } else {
        const toTarget = vSub(activeGoalPos, kani.pos);
        distToGoal = Math.hypot(toTarget[0], toTarget[1], toTarget[2]);
        if (distToGoal < 0.22 && !kani.goingToClick && clickMode !== "proche") {
          kani.wanderTimer = 0.0;
        }
        desiredDir = projectToPlane(toTarget, kani.normal);
      }
      const dl = Math.hypot(desiredDir[0], desiredDir[1], desiredDir[2]);
      desiredDir = dl > 1e-5 ? [desiredDir[0] / dl, desiredDir[1] / dl, desiredDir[2] / dl] : kani.forward;

      const sinAng = vDot(vCross(kani.forward, desiredDir), kani.normal);
      const cosAng = clamp(vDot(kani.forward, desiredDir), -1.0, 1.0);
      const dAng = clamp(Math.atan2(sinAng, cosAng), -3.2 * dt, 3.2 * dt);
      kani.forward = vNorm(projectToPlane(rotateAroundAxis(kani.forward, kani.normal, dAng), kani.normal));
      kani.right = vNorm(vCross(kani.forward, kani.normal));

      const stepDist = speed * dt * kHead * clamp(distToGoal * 2.2, 0.25, 1.0);
      kani.velLen = stepDist / Math.max(1e-4, dt);
      const mv = [kani.forward[0] * stepDist, kani.forward[1] * stepDist, kani.forward[2] * stepDist];
      if (isSky) {
        const res = walkOnSphere(kani.u, kani.forward, mv, cfg.walkRadius);
        kani.u = res.u;
        kani.pos = res.pos;
        kani.normal = res.normal;
        kani.forward = res.forward;
        kani.right = vNorm(vCross(kani.forward, kani.normal));
      } else {
        const res = walkOnRoom(kani.pos, kani.wallIdx, kani.forward, mv, planes, cfg.showRoof);
        kani.pos = res.pos;
        kani.wallIdx = res.wallIdx;
        kani.normal = res.normal;
        kani.forward = res.forward;
        kani.right = vNorm(vCross(kani.forward, kani.normal));
      }
      kani.phase += dt * (3.5 + speed * 3.0);

      // 2. Planificateur de pattes par priorité (ancrage STRICT sur collider uniquement)
      const hasCol = Boolean(collider && collider.hasAnyCollider());
      if (!hasCol) {
        for (let i = 0; i < kani.legs.length; i++) {
          kani.legs[i].grounded = false;
          kani.legs[i].targetGrounded = false;
          kani.legs[i].moving = false;
        }
      }

      const stepThreshold = 0.20 * effScale;
      const candidates = [];

      for (let i = 0; i < kani.legs.length; i++) {
        const leg = kani.legs[i];
        if (leg.moving) {
          if (leg.targetGrounded && (!hasCol || !collider.samplePoint(isSky, leg.targetPos, leg.targetWallIdx, leg.targetU, cfg.yawDeg))) {
            leg.moving = false;
            leg.targetGrounded = false;
            leg.grounded = false;
          }
          continue;
        }
        if (!hasCol) continue;

        const lDir = getLegDir(leg);
        const idealDist = reach * 0.62;
        const idealAnchor = advanceSurface(kani.pos, kani.wallIdx, kani.u, lDir, idealDist, cfg, isSky);
        const distFromIdeal = Math.hypot(
          idealAnchor.pos[0] - leg.pos[0],
          idealAnchor.pos[1] - leg.pos[1],
          idealAnchor.pos[2] - leg.pos[2]
        );
        const distFromBody = Math.hypot(
          kani.pos[0] - leg.pos[0],
          kani.pos[1] - leg.pos[1],
          kani.pos[2] - leg.pos[2]
        );

        let priority = 0.0;
        let urgent = false;
        let cachedHold = null;
        if (leg.grounded) {
          // Perte de prise collider ?
          if (!collider.samplePoint(isSky, leg.pos, leg.wallIdx, leg.u, cfg.yawDeg)) {
            priority = 10000.0;
            urgent = true;
          } else if (distFromBody > reach * 1.06) {
            priority = 9000.0 + distFromBody;
            urgent = true;
          } else if (distFromIdeal > stepThreshold) {
            priority = distFromIdeal;
          }
        } else {
          // Patte repliée : opportunité d'attraper un collider à portée ?
          const opp = findColliderHold(kani.pos, kani.wallIdx, kani.u, kani.normal, lDir, reach, effScale, cfg, isSky, kani.pos);
          if (opp) {
            priority = 5000.0;
            cachedHold = opp;
          }
        }

        if (priority > 0.0) {
          candidates.push({ index: i, priority, urgent, cachedHold });
        }
      }

      kani.moveCooldown -= dt;
      if (candidates.length > 0) {
        candidates.sort((a, b) => b.priority - a.priority);
        const maxGroup = 3;
        let nonUrgentTriggered = 0;
        for (let c = 0; c < candidates.length; c++) {
          const cand = candidates[c];
          if (!cand.urgent && (kani.moveCooldown > 0.0 || nonUrgentTriggered >= maxGroup)) {
            continue;
          }
          const leg = kani.legs[cand.index];
          const lDir = getLegDir(leg);
          // Légère anticipation du corps dans la direction de marche
          const pred = advanceSurface(kani.pos, kani.wallIdx, kani.u, kani.forward, stepDist * 4.0, cfg, isSky);
          const predDir = vNorm(projectToPlane(lDir, pred.normal));
          let hold = findColliderHold(pred.pos, pred.wallIdx, pred.u, pred.normal, predDir, reach, effScale, cfg, isSky, kani.pos);
          if (!hold) {
            hold = cand.cachedHold || findColliderHold(kani.pos, kani.wallIdx, kani.u, kani.normal, lDir, reach, effScale, cfg, isSky, kani.pos);
          }

          if (hold) {
            leg.moving = true;
            leg.moveT = 0.0;
            leg.grounded = false;
            leg.targetGrounded = true;
            leg.startPos = leg.pos.slice();
            leg.startNormal = leg.normal.slice();
            leg.targetPos = hold.pos.slice();
            leg.targetNormal = hold.normal.slice();
            leg.targetWallIdx = isSky ? 0 : hold.wallIdx;
            leg.targetU = isSky ? hold.u.slice() : [0, 0, -1];
            if (!cand.urgent) nonUrgentTriggered++;
          } else if (cand.urgent) {
            // Plus aucun collider à portée : décoller proprement la patte
            leg.grounded = false;
            leg.targetGrounded = false;
            leg.moving = false;
          }
        }
        if (nonUrgentTriggered > 0) kani.moveCooldown = 0.075;
      }

      // 3. Animation des pattes + IK
      const stepDur = clamp(0.16 / Math.max(0.3, speed * 1.2), 0.07, 0.26);
      const retractBlendRate = 1.0 - Math.exp(-12.0 * dt);
      const foldFollowRate = 1.0 - Math.exp(-10.0 * dt);
      for (let i = 0; i < kani.legs.length; i++) {
        const leg = kani.legs[i];
        if (leg.moving) {
          leg.moveT += dt / stepDur;
          if (leg.moveT >= 1.0) {
            leg.moving = false;
            leg.moveT = 1.0;
            leg.pos = leg.targetPos.slice();
            leg.normal = leg.targetNormal.slice();
            leg.wallIdx = leg.targetWallIdx;
            leg.u = leg.targetU.slice();
            leg.grounded = Boolean(
              hasCol &&
              leg.targetGrounded &&
              collider.samplePoint(isSky, leg.pos, leg.wallIdx, leg.u, cfg.yawDeg)
            );
            if (!leg.grounded) leg.targetGrounded = false;
          } else {
            const t = leg.moveT;
            const s = t * t * (3.0 - 2.0 * t);
            const lift = Math.sin(t * Math.PI) * 0.032 * effScale;
            const nb = vNorm([
              leg.startNormal[0] + (leg.targetNormal[0] - leg.startNormal[0]) * s,
              leg.startNormal[1] + (leg.targetNormal[1] - leg.startNormal[1]) * s,
              leg.startNormal[2] + (leg.targetNormal[2] - leg.startNormal[2]) * s
            ]);
            leg.normal = nb;
            leg.pos = [
              leg.startPos[0] + (leg.targetPos[0] - leg.startPos[0]) * s + nb[0] * lift,
              leg.startPos[1] + (leg.targetPos[1] - leg.startPos[1]) * s + nb[1] * lift,
              leg.startPos[2] + (leg.targetPos[2] - leg.startPos[2]) * s + nb[2] * lift
            ];
          }
        } else if (!leg.grounded) {
          // Flottement doux des pattes repliées EN SUSPENSION quand aucun collider n'est à portée
          const lDir = getLegDir(leg);
          const sway = Math.sin(kani.phase * 1.3 + i * 0.9) * 0.012 * effScale;
          const foldDist = (0.068 + Math.cos(kani.phase + i) * 0.010) * effScale;
          const hoverLift = (0.024 + Math.sin(kani.phase * 1.1 + i * 0.7) * 0.005) * effScale;
          const fRes = advanceSurface(kani.pos, kani.wallIdx, kani.u, lDir, foldDist, cfg, isSky);
          const side = vNorm(vCross(lDir, kani.normal));
          const goalPos = vAddScaled(vAddScaled(fRes.pos, side, sway), fRes.normal, hoverLift);
          leg.pos = [
            leg.pos[0] + (goalPos[0] - leg.pos[0]) * foldFollowRate,
            leg.pos[1] + (goalPos[1] - leg.pos[1]) * foldFollowRate,
            leg.pos[2] + (goalPos[2] - leg.pos[2]) * foldFollowRate
          ];
          leg.normal = fRes.normal;
          leg.wallIdx = isSky ? 0 : fRes.wallIdx;
          leg.u = isSky ? fRes.u : [0, 0, -1];
        }
        const targetExt = (leg.grounded || (leg.moving && leg.targetGrounded)) ? 1.0 : 0.0;
        leg.extendBlend += (targetExt - leg.extendBlend) * retractBlendRate;
        solveLegIK(leg, reach, effScale);
      }

      return kHead;
    }

    resetPose({ size: 1.0, count: 1, legReach: 0.42 });

    return {
      k: kani,
      step,
      resetPose,
      getScaleKAt
    };
  }

  function emitKaniUnit(em, kaniObj, params) {
    const k = kaniObj.k;
    const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
    const kHead = kaniObj.getScaleKAt(k.pos, k.u);
    const s = size * kHead;
    const baseRgb = hexToRgb01(params.color);
    const darkRgb = [baseRgb[0] * 0.52, baseRgb[1] * 0.52, baseRgb[2] * 0.52];
    const crestRgb = [
      Math.min(1.0, baseRgb[0] * 1.25 + 0.16),
      Math.min(1.0, baseRgb[1] * 1.25 + 0.16),
      Math.min(1.0, baseRgb[2] * 1.25 + 0.16)
    ];

    const fwd = k.forward;
    const right = k.right;
    const norm = k.normal;

    // 1. Ombre portée sous la carapace
    em.emitDisk(vAddScaled(k.pos, norm, 0.002 * s), norm, right, fwd, 0.056 * s, 0.068 * s, 12, 0, 0, 0, 0.25);

    // 2. 8 membres : mode "pattes" (IK 2 segments) ou mode "tentacules" (rubans souples)
    const isTentacle = params.limbMode === "tentacules";
    const TENT_SEGS = 9;
    for (let i = 0; i < k.legs.length; i++) {
      const leg = k.legs[i];
      const sh = leg.shoulderPos;
      const kn = leg.kneePos;
      const ft = leg.footRenderPos;
      const legNorm = vNorm([norm[0] + leg.normal[0], norm[1] + leg.normal[1], norm[2] + leg.normal[2]]);
      const jDir = buildAnyTangent(legNorm);
      const jSide = vNorm(vCross(jDir, legNorm));
      const reaching = Boolean(leg.grounded || (leg.moving && leg.targetGrounded));

      if (isTentacle) {
        const lDir = vNorm([
          fwd[0] * leg.spec.fwdBias + right[0] * leg.spec.latBias,
          fwd[1] * leg.spec.fwdBias + right[1] * leg.spec.latBias,
          fwd[2] * leg.spec.fwdBias + right[2] * leg.spec.latBias
        ]);
        const pts = [];
        const pNorms = [];
        if (reaching) {
          const chordVec = vSub(ft, sh);
          const chordLen = Math.max(0.02 * s, Math.hypot(chordVec[0], chordVec[1], chordVec[2]));
          const chordDir = [chordVec[0] / chordLen, chordVec[1] / chordLen, chordVec[2] / chordLen];
          const latCross = vCross(chordDir, legNorm);
          const latAxis = Math.hypot(latCross[0], latCross[1], latCross[2]) > 1e-5 ? vNorm(latCross) : right;
          const c1 = vAddScaled(vAddScaled(sh, lDir, chordLen * 0.36), legNorm, 0.032 * s);
          const c2 = vAddScaled(vAddScaled(ft, lDir, -chordLen * 0.18), leg.normal, 0.024 * s);

          for (let j = 0; j <= TENT_SEGS; j++) {
            const t = j / TENT_SEGS;
            const mt = 1.0 - t;
            const b0 = mt * mt * mt;
            const b1 = 3.0 * mt * mt * t;
            const b2 = 3.0 * mt * t * t;
            const b3 = t * t * t;
            const wave = Math.sin(k.phase * 1.4 - t * 4.2 + i * 0.85) * Math.sin(t * Math.PI) * 0.016 * s;
            pts.push([
              b0 * sh[0] + b1 * c1[0] + b2 * c2[0] + b3 * ft[0] + latAxis[0] * wave,
              b0 * sh[1] + b1 * c1[1] + b2 * c2[1] + b3 * ft[1] + latAxis[1] * wave,
              b0 * sh[2] + b1 * c1[2] + b2 * c2[2] + b3 * ft[2] + latAxis[2] * wave
            ]);
            pNorms.push(vNorm([
              norm[0] * (1.0 - t) + leg.normal[0] * t,
              norm[1] * (1.0 - t) + leg.normal[1] * t,
              norm[2] * (1.0 - t) + leg.normal[2] * t
            ]));
          }
        } else {
          // Tentacule libre et recourbé en suspension au-dessus du mur
          const sideAxis = vNorm(vCross(lDir, norm));
          const freeLen = 0.088 * s;
          for (let j = 0; j <= TENT_SEGS; j++) {
            const t = j / TENT_SEGS;
            const reachOut = t * freeLen * (1.0 - 0.25 * t);
            const sway = Math.sin(k.phase * 1.65 - j * 0.55 + i * 0.9) * (0.008 + 0.022 * t) * s;
            const lift = (0.014 + 0.026 * t + 0.008 * Math.sin(k.phase * 1.2 + i + t * 2.4)) * s;
            pts.push([
              sh[0] + lDir[0] * reachOut + sideAxis[0] * sway + norm[0] * lift,
              sh[1] + lDir[1] * reachOut + sideAxis[1] * sway + norm[1] * lift,
              sh[2] + lDir[2] * reachOut + sideAxis[2] * sway + norm[2] * lift
            ]);
            pNorms.push(norm);
          }
        }

        const mainAlpha = leg.grounded ? 0.98 : (reaching ? 0.92 : 0.78);
        const shadowAlpha = leg.grounded ? 0.50 : 0.34;
        for (let j = 0; j < TENT_SEGS; j++) {
          const p0 = pts[j];
          const p1 = pts[j + 1];
          const n0 = pNorms[j];
          const n1 = pNorms[j + 1];
          const frac0 = 1.0 - j / TENT_SEGS;
          const frac1 = 1.0 - (j + 1) / TENT_SEGS;
          const w0 = (0.0022 + 0.011 * frac0) * s;
          const w1 = (0.0022 + 0.011 * frac1) * s;
          const d = vSub(p1, p0);
          const sideC = vCross(d, n0);
          const side = Math.hypot(sideC[0], sideC[1], sideC[2]) > 1e-5 ? vNorm(sideC) : right;

          em.emitSegmentRibbon(
            p0, n0, [side[0] * w0 * 1.32, side[1] * w0 * 1.32, side[2] * w0 * 1.32],
            p1, n1, [side[0] * w1 * 1.32, side[1] * w1 * 1.32, side[2] * w1 * 1.32],
            0.03, 0.03, 0.05, shadowAlpha, 0.0015 * s
          );

          const shade = leg.grounded ? (0.65 + 0.35 * frac0) : (0.45 + 0.25 * frac0);
          em.emitSegmentRibbon(
            p0, n0, [side[0] * w0, side[1] * w0, side[2] * w0],
            p1, n1, [side[0] * w1, side[1] * w1, side[2] * w1],
            darkRgb[0] * shade,
            darkRgb[1] * shade,
            darkRgb[2] * shade,
            mainAlpha, 0.003 * s
          );

          const dNorm = Math.hypot(d[0], d[1], d[2]) > 1e-5 ? vNorm(projectToPlane(d, n1)) : fwd;
          const jS = vNorm(vCross(dNorm, n1));
          const jCol = leg.grounded ? baseRgb : [baseRgb[0] * 0.65, baseRgb[1] * 0.65, baseRgb[2] * 0.65];
          em.emitDisk(vAddScaled(p1, n1, 0.0035 * s), n1, jS, dNorm, w1 * 1.05, w1 * 1.05, 4, jCol[0], jCol[1], jCol[2], mainAlpha);
        }

        if (leg.grounded) {
          // Ventouse lumineuse + anneau d'ancrage pile sur le collider
          em.emitDisk(vAddScaled(ft, leg.normal, 0.002 * s), leg.normal, jSide, jDir, 0.009 * s, 0.009 * s, 8, 1.0, 0.95, 0.72, 1.0);
          em.emitRing(vAddScaled(ft, leg.normal, 0.0025 * s), leg.normal, jSide, jDir, 0.011 * s, 0.015 * s, 10, crestRgb[0], crestRgb[1], crestRgb[2], 0.92);
        }
      } else {
        const w1 = 0.010 * s;
        const w2 = 0.007 * s;
        const w3 = 0.0045 * s;

        const d1 = vSub(kn, sh);
        const s1C = vCross(d1, norm);
        const s1 = Math.hypot(s1C[0], s1C[1], s1C[2]) > 1e-5 ? vNorm(s1C) : right;
        const d2 = vSub(ft, kn);
        const s2C = vCross(d2, leg.normal);
        let s2 = Math.hypot(s2C[0], s2C[1], s2C[2]) > 1e-5 ? vNorm(s2C) : s1.slice();
        if (vDot(s1, s2) < 0.0) s2 = [-s2[0], -s2[1], -s2[2]];
        const sK = vNorm([s1[0] + s2[0], s1[1] + s2[1], s1[2] + s2[2]]);

        const dim = leg.grounded ? 1.0 : (reaching ? 0.82 : 0.55);
        const limbAlpha = leg.grounded ? 0.98 : (reaching ? 0.92 : 0.72);
        const colU = [darkRgb[0] * dim, darkRgb[1] * dim, darkRgb[2] * dim];
        const colL = [baseRgb[0] * dim, baseRgb[1] * dim, baseRgb[2] * dim];

        em.quad(
          vAddScaled(sh, s1, -w1), vAddScaled(sh, s1, w1),
          vAddScaled(kn, sK, w2), vAddScaled(kn, sK, -w2),
          colU[0], colU[1], colU[2], limbAlpha
        );
        em.quad(
          vAddScaled(kn, sK, -w2), vAddScaled(kn, sK, w2),
          vAddScaled(ft, s2, w3), vAddScaled(ft, s2, -w3),
          colL[0], colL[1], colL[2], limbAlpha
        );

        // Articulation + bout de patte (disque + anneau uniquement si ancré sur un collider !)
        const jointCol = leg.grounded ? crestRgb : [crestRgb[0] * 0.65, crestRgb[1] * 0.65, crestRgb[2] * 0.65];
        em.emitDisk(kn, legNorm, jSide, jDir, w2 * 1.15, w2 * 1.15, 6, jointCol[0], jointCol[1], jointCol[2], limbAlpha);
        if (leg.grounded) {
          em.emitDisk(ft, leg.normal, jSide, jDir, w2 * 1.35, w2 * 1.35, 8, 1.0, 0.95, 0.72, 1.0);
          em.emitRing(vAddScaled(ft, leg.normal, 0.001 * s), leg.normal, jSide, jDir, w2 * 1.55, w2 * 2.1, 10, crestRgb[0], crestRgb[1], crestRgb[2], 0.90);
        } else {
          em.emitDisk(ft, leg.normal, jSide, jDir, w3 * 1.05, w3 * 1.05, 6, colL[0], colL[1], colL[2], limbAlpha);
        }
      }
    }

    // 3. Carapace large de crabe + bordure + nervure
    const bodyC = vAddScaled(k.pos, norm, 0.020 * s);
    em.emitDisk(vAddScaled(bodyC, norm, -0.002 * s), norm, right, fwd, 0.044 * s, 0.056 * s, 14, crestRgb[0], crestRgb[1], crestRgb[2], 1.0);
    em.emitDisk(bodyC, norm, right, fwd, 0.038 * s, 0.050 * s, 14, baseRgb[0], baseRgb[1], baseRgb[2], 1.0);
    em.emitDisk(vAddScaled(bodyC, norm, 0.003 * s), norm, right, fwd, 0.020 * s, 0.028 * s, 10, darkRgb[0], darkRgb[1], darkRgb[2], 0.9);

    // 4. Pinces avant + 2 yeux sur pédoncules
    for (let side = -1; side <= 1; side += 2) {
      const pBase = [
        bodyC[0] + fwd[0] * (0.036 * s) + right[0] * (0.024 * side * s) + norm[0] * (0.002 * s),
        bodyC[1] + fwd[1] * (0.036 * s) + right[1] * (0.024 * side * s) + norm[1] * (0.002 * s),
        bodyC[2] + fwd[2] * (0.036 * s) + right[2] * (0.024 * side * s) + norm[2] * (0.002 * s)
      ];
      em.emitDisk(pBase, norm, right, fwd, 0.013 * s, 0.010 * s, 8, crestRgb[0], crestRgb[1], crestRgb[2], 1.0);

      const ePos = [
        bodyC[0] + fwd[0] * (0.030 * s) + right[0] * (0.015 * side * s) + norm[0] * (0.009 * s),
        bodyC[1] + fwd[1] * (0.030 * s) + right[1] * (0.015 * side * s) + norm[1] * (0.009 * s),
        bodyC[2] + fwd[2] * (0.030 * s) + right[2] * (0.015 * side * s) + norm[2] * (0.009 * s)
      ];
      em.emitDisk(ePos, norm, right, fwd, 0.008 * s, 0.008 * s, 8, 1.0, 1.0, 1.0, 1.0);
      em.emitDisk(vAddScaled(ePos, norm, 0.002 * s), norm, right, fwd, 0.004 * s, 0.004 * s, 6, 0.05, 0.06, 0.1, 1.0);
    }
  }

  window.createH2Kani = function createH2Kani(renderer, walls, collider, initialCfg) {
    const stored = loadStored(STORAGE_KEY);
    if (stored && stored._clickModeDefaultVer !== 2) {
      delete stored.clickMode;
    }
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const params = Object.assign({}, DEFAULT_PARAMS, cfg, stored);

    params.enabled = Boolean(cfg.enabled);
    params.support = params.support === "sky" ? "sky" : "scene";
    const comp = String(params.compensation || "simple");
    params.compensation = (comp === "exact" || comp === "sans") ? comp : "simple";
    params.limbMode = params.limbMode === "tentacules" ? "tentacules" : "pattes";
    params.count = clamp(Math.round(Number(params.count) || DEFAULT_PARAMS.count), 1, MAX_KANIS);
    params.size = clamp(Number(params.size) || DEFAULT_PARAMS.size, 0.3, 3.0);
    params.speed = clamp(Number(params.speed) || DEFAULT_PARAMS.speed, 0.1, 2.0);
    params.legReach = clamp(Number(params.legReach) || DEFAULT_PARAMS.legReach, 0.15, 1.0);
    params.color = typeof params.color === "string" && /^#[0-9a-fA-F]{6}$/.test(params.color.trim())
      ? params.color.trim()
      : DEFAULT_PARAMS.color;
    params.clickMode = (params.clickMode === "libre" || params.clickMode === "autonome") ? params.clickMode : "proche";
    params.showClickFeedback = params.showClickFeedback !== false;
    params.persistFeedback = Boolean(params.persistFeedback);

    const planes = buildRoomPlanes(walls);
    const emitter = MeshEmitter(MAX_KANIS * MAX_VERTS_PER_KANI + FEEDBACK_MAX_VERTS);
    const units = [];
    let wasEnabled = false;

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

    function ensureCount(targetCount) {
      while (units.length < targetCount) {
        const u = createKaniUnit(units.length, planes, getSkyConfig, isSkyMode, collider);
        u.resetPose(params);
        units.push(u);
      }
      if (units.length > targetCount) {
        units.length = targetCount;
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

      emitter.reset();
      for (let i = 0; i < units.length; i++) {
        units[i].step(dt, params, clickAnchor);
        emitKaniUnit(emitter, units[i], params);
      }
      if (units.length > 0) {
        emitter.emitClickFeedback(clickAnchor, params, units[0].getScaleKAt);
      }
      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(SLOT_ID, emitter.pos, emitter.col, emitter.getCount(), currentLayer());
      }
    }

    function pointToTarget(clientX, clientY, canvas, camera) {
      if (!params.enabled || params.clickMode === "autonome") return;
      const ray = rayFromClient(clientX, clientY, canvas, camera);
      if (!ray) return;
      const scfg = getSkyConfig();
      if (isSkyMode()) {
        const localDir = worldDirToSkyLocal(ray.dir, scfg.yawDeg);
        clickAnchor.active = true;
        clickAnchor.age = 0.0;
        clickAnchor.u = localDir.slice();
        clickAnchor.pos = [localDir[0] * scfg.walkRadius, localDir[1] * scfg.walkRadius, localDir[2] * scfg.walkRadius];
        clickAnchor.normal = [-localDir[0], -localDir[1], -localDir[2]];
        clickAnchor.wallIdx = 0;
        for (let i = 0; i < units.length; i++) {
          units[i].k.goingToClick = true;
          units[i].k.clickArriveTimer = 0.0;
          units[i].k.clickTargetDir = localDir.slice();
        }
      } else {
        const hit = rayRoomDistance(ray.origin, ray.dir, planes);
        if (hit.hit) {
          const pt = clampInsidePlanes(hit.point, planes);
          clickAnchor.active = true;
          clickAnchor.age = 0.0;
          clickAnchor.pos = pt.slice();
          clickAnchor.normal = planes[hit.wallIdx].normal.slice();
          clickAnchor.wallIdx = hit.wallIdx;
          for (let i = 0; i < units.length; i++) {
            units[i].k.goingToClick = true;
            units[i].k.clickArriveTimer = 0.0;
            units[i].k.clickTargetPos = pt.slice();
          }
        }
      }
    }

    function persist() {
      saveStored(STORAGE_KEY, Object.assign({}, params, { _clickModeDefaultVer: 2 }));
    }

    function getColliderStats() {
      const hasCol = Boolean(collider && typeof collider.hasAnyCollider === "function" && collider.hasAnyCollider());
      const solidPixels = collider && typeof collider.getSolidCount === "function" ? collider.getSolidCount() : 0;
      let groundedLegs = 0;
      let totalLegs = 0;
      for (let i = 0; i < units.length; i++) {
        const legs = units[i] && units[i].k ? units[i].k.legs : [];
        totalLegs += legs.length;
        for (let j = 0; j < legs.length; j++) {
          if (legs[j].grounded) groundedLegs++;
        }
      }
      return {
        hasCollider: hasCol,
        solidPixels,
        groundedLegs,
        totalLegs
      };
    }

    return {
      params,
      units,
      getColliderStats,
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
            for (let i = 0; i < units.length; i++) units[i].resetPose(params);
          }
        } else if (key === "compensation") {
          const c = String(value || "simple");
          params.compensation = (c === "exact" || c === "sans") ? c : "simple";
        } else if (key === "limbMode") {
          params.limbMode = value === "tentacules" ? "tentacules" : "pattes";
        } else if (key === "count") {
          params.count = clamp(Math.round(Number(value) || 1), 1, MAX_KANIS);
          ensureCount(params.count);
        } else if (key === "size") {
          params.size = clamp(Number(value) || 1.0, 0.3, 3.0);
        } else if (key === "speed") {
          params.speed = clamp(Number(value) || 0.55, 0.1, 2.0);
        } else if (key === "legReach") {
          params.legReach = clamp(Number(value) || 0.42, 0.15, 1.0);
        } else if (key === "color") {
          const s = String(value || "").trim();
          if (/^#[0-9a-fA-F]{6}$/.test(s)) params.color = s;
        } else if (key === "clickMode") {
          const m = String(value || "proche");
          params.clickMode = (m === "libre" || m === "autonome") ? m : "proche";
          if (params.clickMode === "autonome") {
            for (let i = 0; i < units.length; i++) units[i].k.goingToClick = false;
          }
        } else if (key === "showClickFeedback") {
          params.showClickFeedback = Boolean(value);
        } else if (key === "persistFeedback") {
          params.persistFeedback = Boolean(value);
        }
        persist();
      },
      recenter() {
        clickAnchor.active = false;
        for (let i = 0; i < units.length; i++) units[i].resetPose(params);
      },
      reset() {
        const wasOn = params.enabled;
        const prevLayer = currentLayer();
        Object.assign(params, DEFAULT_PARAMS);
        params.enabled = wasOn;
        if (prevLayer !== currentLayer()) flushEmpty(prevLayer);
        clickAnchor.active = false;
        ensureCount(params.count);
        for (let i = 0; i < units.length; i++) units[i].resetPose(params);
        persist();
      },
      step,
      onPointerDown(clientX, clientY, canvas, camera) {
        pointToTarget(clientX, clientY, canvas, camera);
      },
      onPointerMove(clientX, clientY, canvas, camera) {
        pointToTarget(clientX, clientY, canvas, camera);
      },
      onPointerUp() {}
    };
  };
})();
