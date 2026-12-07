// Bestiole Poulpes (inspirée de PoulpeLayer.cpp / patch-319b) :
// Nage glissée à inertie + 8 tentacules multi-segments à ondulation organique + évitement collider optionnel.
(function () {
  const G = window.H2CreatureGeom;
  const {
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

  const STORAGE_KEY = "h2_poulpe_params_v1";
  const SLOT_ID = "poulpe";
  const MAX_POULPES = 4;
  const TENTACLE_COUNT = 8;
  const TENTACLE_SEGS = 18;
  const MAX_VERTS_PER_POULPE = 3700;
  const FEEDBACK_MAX_VERTS = 420;

  const DEFAULT_PARAMS = {
    enabled: false,
    support: "scene", // "scene" | "sky"
    compensation: "simple",
    count: 1,
    size: 1.0,
    speed: 0.60,
    undulation: 1.0,
    avoidColliders: false,
    color: "#d95cff",
    clickMode: "proche", // "libre" | "proche" | "autonome"
    showClickFeedback: true,
    persistFeedback: false
  };

  function createPoulpeUnit(idx, planes, getSkyConfig, getIsSky, collider) {
    const p = {
      idx,
      pos: [0, 0, 0],
      u: [0, 0, -1],
      wallIdx: 0,
      normal: [0, 0, 1],
      forward: [1, 0, 0],
      right: [0, -1, 0],
      curSpeed: 0.25,
      targetPos: [0, 0, -1],
      targetDir: [0, 0, -1],
      nearTargetPos: [0, 0, -1],
      nearTargetDir: [0, 0, -1],
      nearTimer: 0.0,
      wanderTimer: 0.4 + idx * 0.9,
      goingToClick: false,
      clickTargetPos: [0, 0, -1],
      clickTargetDir: [0, 0, -1],
      clickArriveTimer: 0.0,
      phase: idx * 1.9,
      tentacles: []
    };

    for (let t = 0; t < TENTACLE_COUNT; t++) {
      const nodes = [];
      for (let j = 0; j < TENTACLE_SEGS; j++) {
        nodes.push({
          pos: [0, 0, 0],
          normal: [0, 0, 1],
          wallIdx: 0,
          u: [0, 0, -1]
        });
      }
      p.tentacles.push({
        angleOffset: (Math.PI * 2.0 * t) / TENTACLE_COUNT,
        phaseOffset: t * 0.78 + idx * 1.3,
        nodes
      });
    }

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

    function resetTentacles(params) {
      const isSky = getIsSky();
      const cfg = getSkyConfig();
      const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
      const kHead = getScaleKAt(p.pos, p.u);
      const effScale = size * kHead;
      const rHead = 0.042 * effScale;
      const segLen = 0.019 * effScale;

      for (let t = 0; t < p.tentacles.length; t++) {
        const tent = p.tentacles[t];
        const ca = Math.cos(tent.angleOffset);
        const sa = Math.sin(tent.angleOffset);
        const outDir = vNorm([
          p.forward[0] * ca + p.right[0] * sa,
          p.forward[1] * ca + p.right[1] * sa,
          p.forward[2] * ca + p.right[2] * sa
        ]);

        let curPos = p.pos.slice();
        let curWall = p.wallIdx;
        let curU = p.u.slice();
        let curFwd = outDir.slice();

        for (let j = 0; j < tent.nodes.length; j++) {
          const stepDist = j === 0 ? rHead * 0.8 : segLen;
          const res = advanceSurface(curPos, curWall, curU, curFwd, stepDist, cfg, isSky);
          curPos = res.pos;
          curFwd = res.forward;
          if (isSky) curU = res.u;
          else curWall = res.wallIdx;

          tent.nodes[j].pos = curPos.slice();
          tent.nodes[j].normal = res.normal.slice();
          tent.nodes[j].wallIdx = isSky ? 0 : curWall;
          tent.nodes[j].u = isSky ? curU.slice() : [0, 0, -1];
        }
      }
    }

    function resetPose(params) {
      const isSky = getIsSky();
      const cfg = getSkyConfig();
      p.goingToClick = false;
      p.clickArriveTimer = 0.0;
      p.nearTimer = 0.0;

      if (isSky) {
        const yawOffset = (idx - 0.5 * (Math.max(1, params.count) - 1)) * 0.6;
        p.u = vNorm([Math.sin(yawOffset), -0.04 + (idx % 2) * 0.14, -Math.cos(yawOffset)]);
        p.pos = [p.u[0] * cfg.walkRadius, p.u[1] * cfg.walkRadius, p.u[2] * cfg.walkRadius];
        p.normal = [-p.u[0], -p.u[1], -p.u[2]];
        const cr = vCross([0, 1, 0], p.u);
        p.forward = vNorm(projectToPlane(cr.every((c) => Math.abs(c) < 1e-4) ? [1, 0, 0] : cr, p.u));
        p.right = vNorm(vCross(p.forward, p.normal));
        p.targetDir = vNorm([Math.sin(yawOffset + 0.9), 0.12, -Math.cos(yawOffset + 0.9)]);
      } else {
        const startWall = idx % Math.min(5, planes.length);
        const pl = planes[startWall];
        p.wallIdx = startWall;
        p.pos = pl.center.slice();
        p.normal = pl.normal.slice();
        p.forward = vNorm(projectToPlane(vSub(pl.quad[1], pl.quad[0]), p.normal));
        p.right = vNorm(vCross(p.forward, p.normal));
        p.targetPos = pickRandomPointOnWall(planes[(startWall + 1) % Math.min(5, planes.length)]);
      }
      resetTentacles(params);
    }

    function pickNearClickTarget(clickAnchor, effScale, cfg, isSky) {
      const ang = Math.random() * Math.PI * 2.0;
      const dist = (0.14 + Math.random() * 0.24) * effScale;
      if (isSky) {
        const tangA = buildAnyTangent(clickAnchor.u);
        const tangB = vNorm(vCross(tangA, clickAnchor.u));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        p.nearTargetDir = walkOnSphere(clickAnchor.u, tangA, mv, cfg.walkRadius).u.slice();
      } else {
        const tangA = buildAnyTangent(clickAnchor.normal);
        const tangB = vNorm(vCross(tangA, clickAnchor.normal));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        p.nearTargetPos = walkOnRoom(clickAnchor.pos, clickAnchor.wallIdx, tangA, mv, planes, cfg.showRoof).pos.slice();
      }
      p.nearTimer = 1.1 + Math.random() * 0.9;
    }

    function step(dt, params, clickAnchor) {
      const isSky = getIsSky();
      const cfg = getSkyConfig();
      const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
      const speed = clamp(Number(params.speed) || 0.60, 0.1, 2.0);
      const undul = clamp(Number(params.undulation) || 1.0, 0.0, 2.0);
      const kHead = getScaleKAt(p.pos, p.u);
      const effScale = size * kHead;
      const clickMode = params.clickMode || "proche";

      // 1. Cible de nage (libre / proche / autonome)
      let activeGoalPos = p.targetPos;
      let activeGoalDir = p.targetDir;

      if (clickMode === "autonome") {
        p.goingToClick = false;
      } else if (clickMode === "proche" && clickAnchor && clickAnchor.active) {
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(p.u, clickAnchor.u), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist > 0.36 * effScale) {
            activeGoalDir = clickAnchor.u;
            p.nearTimer = 0.0;
          } else {
            p.nearTimer -= dt;
            if (p.nearTimer <= 0.0) pickNearClickTarget(clickAnchor, effScale, cfg, isSky);
            activeGoalDir = p.nearTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            clickAnchor.pos[0] - p.pos[0],
            clickAnchor.pos[1] - p.pos[1],
            clickAnchor.pos[2] - p.pos[2]
          );
          if (dClick > 0.36 * effScale) {
            activeGoalPos = clickAnchor.pos;
            p.nearTimer = 0.0;
          } else {
            p.nearTimer -= dt;
            if (p.nearTimer <= 0.0) pickNearClickTarget(clickAnchor, effScale, cfg, isSky);
            activeGoalPos = p.nearTargetPos;
          }
        }
      } else if (clickMode === "libre" && p.goingToClick) {
        p.clickArriveTimer += dt;
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(p.u, p.clickTargetDir), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist < 0.22 * effScale || p.clickArriveTimer > 5.0) {
            p.goingToClick = false;
            p.wanderTimer = 0.0;
          } else {
            activeGoalDir = p.clickTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            p.clickTargetPos[0] - p.pos[0],
            p.clickTargetPos[1] - p.pos[1],
            p.clickTargetPos[2] - p.pos[2]
          );
          if (dClick < 0.22 * effScale || p.clickArriveTimer > 5.0) {
            p.goingToClick = false;
            p.wanderTimer = 0.0;
          } else {
            activeGoalPos = p.clickTargetPos;
          }
        }
      }

      if (clickMode === "autonome" || (clickMode === "libre" && !p.goingToClick) || (clickMode === "proche" && (!clickAnchor || !clickAnchor.active))) {
        p.wanderTimer -= dt;
        if (p.wanderTimer <= 0.0) {
          p.wanderTimer = 2.6 + Math.random() * 2.8;
          if (isSky) {
            const theta = Math.random() * Math.PI * 2.0;
            const phi = (Math.random() - 0.5) * 1.8;
            p.targetDir = vNorm([Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)]);
            activeGoalDir = p.targetDir;
          } else {
            const maxWalls = cfg.showRoof ? planes.length : Math.min(5, planes.length);
            p.targetPos = pickRandomPointOnWall(planes[Math.floor(Math.random() * maxWalls)]);
            activeGoalPos = p.targetPos;
          }
        }
      }

      let desiredDir;
      let distGoal = 1.0;
      if (isSky) {
        desiredDir = projectToPlane(activeGoalDir, p.u);
        distGoal = Math.acos(clamp(vDot(p.u, activeGoalDir), -1.0, 1.0)) * cfg.walkRadius;
      } else {
        const toTarget = vSub(activeGoalPos, p.pos);
        distGoal = Math.hypot(toTarget[0], toTarget[1], toTarget[2]);
        if (distGoal < 0.24 && !p.goingToClick && clickMode !== "proche") {
          p.wanderTimer = 0.0;
        }
        desiredDir = projectToPlane(toTarget, p.normal);
      }
      const dl = Math.hypot(desiredDir[0], desiredDir[1], desiredDir[2]);
      desiredDir = dl > 1e-5 ? [desiredDir[0] / dl, desiredDir[1] / dl, desiredDir[2] / dl] : p.forward;

      // Évitement collider doux optionnel
      const avoidActive = Boolean(params.avoidColliders && collider && collider.hasAnyCollider());
      const inColNow = avoidActive && collider.samplePoint(isSky, p.pos, p.wallIdx, p.u, cfg.yawDeg);
      if (avoidActive && !inColNow) {
        const probeDist = Math.max(0.10, 0.20 * effScale);
        const pC = advanceSurface(p.pos, p.wallIdx, p.u, p.forward, probeDist, cfg, isSky);
        if (collider.samplePoint(isSky, pC.pos, pC.wallIdx, pC.u, cfg.yawDeg)) {
          const dL = vNorm(rotateAroundAxis(p.forward, p.normal, 0.7));
          const dR = vNorm(rotateAroundAxis(p.forward, p.normal, -0.7));
          const pL = advanceSurface(p.pos, p.wallIdx, p.u, dL, probeDist, cfg, isSky);
          const pR = advanceSurface(p.pos, p.wallIdx, p.u, dR, probeDist, cfg, isSky);
          const hitL = collider.samplePoint(isSky, pL.pos, pL.wallIdx, pL.u, cfg.yawDeg);
          const hitR = collider.samplePoint(isSky, pR.pos, pR.wallIdx, pR.u, cfg.yawDeg);
          const ang = (!hitL && hitR) ? 1.35 : (hitL && !hitR) ? -1.35 : (idx % 2 === 0 ? 1.45 : -1.45);
          desiredDir = vNorm(projectToPlane(rotateAroundAxis(p.forward, p.normal, ang), p.normal));
        }
      }

      const sinAng = vDot(vCross(p.forward, desiredDir), p.normal);
      const cosAng = clamp(vDot(p.forward, desiredDir), -1.0, 1.0);
      const turnRate = 3.0;
      const dAng = clamp(Math.atan2(sinAng, cosAng), -turnRate * dt, turnRate * dt);
      p.forward = vNorm(projectToPlane(rotateAroundAxis(p.forward, p.normal, dAng), p.normal));
      p.right = vNorm(vCross(p.forward, p.normal));

      // Nage pulsée avec inertie (comme PoulpeLayer.cpp)
      const pulse = 0.72 + 0.38 * Math.max(0.0, Math.sin(p.phase * 1.4));
      const targetSpeed = speed * pulse * clamp(distGoal * 2.0, 0.35, 1.15);
      p.curSpeed += (targetSpeed - p.curSpeed) * Math.min(1.0, dt * 5.0);
      let stepDist = p.curSpeed * dt * kHead;

      let res = advanceSurface(p.pos, p.wallIdx, p.u, p.forward, stepDist, cfg, isSky);
      if (avoidActive && !inColNow && collider.samplePoint(isSky, res.pos, res.wallIdx, res.u, cfg.yawDeg)) {
        const sgn = idx % 2 === 0 ? 1.0 : -1.0;
        const slideDir = vNorm(projectToPlane(rotateAroundAxis(p.forward, p.normal, 1.05 * sgn), p.normal));
        const resS = advanceSurface(p.pos, p.wallIdx, p.u, slideDir, stepDist, cfg, isSky);
        if (!collider.samplePoint(isSky, resS.pos, resS.wallIdx, resS.u, cfg.yawDeg)) {
          res = resS;
        } else {
          stepDist = 0.0;
          p.forward = vNorm(projectToPlane(rotateAroundAxis(p.forward, p.normal, sgn * 4.5 * dt), p.normal));
          p.right = vNorm(vCross(p.forward, p.normal));
          res = null;
        }
      }

      if (res) {
        if (isSky) p.u = res.u;
        else p.wallIdx = res.wallIdx;
        p.pos = res.pos;
        p.normal = res.normal;
        p.forward = res.forward;
        p.right = vNorm(vCross(p.forward, p.normal));
      }

      p.phase += dt * (2.6 + speed * 2.5) * (0.6 + undul * 0.4);

      // 2. Mise à jour des 8 tentacules multi-segments (easing + ondulation organique)
      const rHead = 0.042 * effScale;
      const segLen = 0.019 * effScale;
      const segEase = Math.min(1.0, dt * 16.0);

      for (let t = 0; t < p.tentacles.length; t++) {
        const tent = p.tentacles[t];
        const baseOrbit = tent.angleOffset + Math.sin(p.phase * 0.55 + tent.phaseOffset) * 0.14 * undul;
        const ca = Math.cos(baseOrbit);
        const sa = Math.sin(baseOrbit);
        const baseDir = vNorm([
          p.forward[0] * ca + p.right[0] * sa,
          p.forward[1] * ca + p.right[1] * sa,
          p.forward[2] * ca + p.right[2] * sa
        ]);

        const res0 = advanceSurface(p.pos, p.wallIdx, p.u, baseDir, rHead * 0.80, cfg, isSky);
        tent.nodes[0].pos = res0.pos;
        tent.nodes[0].normal = res0.normal;
        tent.nodes[0].wallIdx = isSky ? 0 : res0.wallIdx;
        tent.nodes[0].u = isSky ? res0.u : [0, 0, -1];

        for (let j = 1; j < tent.nodes.length; j++) {
          const prev = tent.nodes[j - 1];
          const cur = tent.nodes[j];
          // Onde organique double fréquence (équivalent bruit Perlin de PoulpeLayer.cpp)
          const waveA = Math.sin(p.phase * 1.4 - j * 0.42 + tent.phaseOffset);
          const waveB = Math.cos(p.phase * 0.85 - j * 0.25 + tent.phaseOffset * 1.7) * 0.5;
          const wave = (waveA + waveB) * 0.28 * undul;

          const rawDir = vSub(cur.pos, prev.pos);
          const tangDir = projectToPlane(rawDir, prev.normal);
          const tdLen = Math.hypot(tangDir[0], tangDir[1], tangDir[2]);
          const followDir = tdLen > 1e-5
            ? [tangDir[0] / tdLen, tangDir[1] / tdLen, tangDir[2] / tdLen]
            : baseDir;
          const latDir = vNorm(vCross(followDir, prev.normal));
          const targetDir = vNorm([
            followDir[0] + latDir[0] * wave + baseDir[0] * 0.10,
            followDir[1] + latDir[1] * wave + baseDir[1] * 0.10,
            followDir[2] + latDir[2] * wave + baseDir[2] * 0.10
          ]);

          const resSeg = advanceSurface(prev.pos, prev.wallIdx, prev.u, targetDir, segLen, cfg, isSky);
          // Easing souple vers la position cible projetée sur surface
          const blendedPos = [
            cur.pos[0] + (resSeg.pos[0] - cur.pos[0]) * segEase,
            cur.pos[1] + (resSeg.pos[1] - cur.pos[1]) * segEase,
            cur.pos[2] + (resSeg.pos[2] - cur.pos[2]) * segEase
          ];
          if (isSky) {
            const bU = vNorm(blendedPos);
            cur.u = bU;
            cur.pos = [bU[0] * cfg.walkRadius, bU[1] * cfg.walkRadius, bU[2] * cfg.walkRadius];
            cur.normal = [-bU[0], -bU[1], -bU[2]];
            cur.wallIdx = 0;
          } else {
            const pl = planes[resSeg.wallIdx];
            const sd = vDot(pl.normal, blendedPos) - pl.d;
            cur.pos = clampInsidePlanes(vAddScaled(blendedPos, pl.normal, -sd), planes);
            cur.normal = pl.normal;
            cur.wallIdx = resSeg.wallIdx;
          }
        }
      }

      return kHead;
    }

    resetPose({ size: 1.0, count: 1 });

    return {
      p,
      step,
      resetPose,
      getScaleKAt
    };
  }

  function emitPoulpeUnit(em, poulpeObj, params) {
    const p = poulpeObj.p;
    const size = clamp(Number(params.size) || 1.0, 0.3, 3.0);
    const kHead = poulpeObj.getScaleKAt(p.pos, p.u);
    const k = size * kHead;
    const baseRgb = hexToRgb01(params.color);
    const darkRgb = [baseRgb[0] * 0.52, baseRgb[1] * 0.52, baseRgb[2] * 0.52];
    const crestRgb = [
      Math.min(1.0, baseRgb[0] * 1.25 + 0.16),
      Math.min(1.0, baseRgb[1] * 1.25 + 0.16),
      Math.min(1.0, baseRgb[2] * 1.25 + 0.16)
    ];

    const fwd = p.forward;
    const right = p.right;
    const norm = p.normal;

    // 1. Tentacules (contour sombre + cœur coloré + disque d'articulation comme PoulpeLayer.cpp)
    for (let t = 0; t < p.tentacles.length; t++) {
      const nodes = p.tentacles[t].nodes;
      for (let j = 0; j < nodes.length - 1; j++) {
        const n0 = nodes[j];
        const n1 = nodes[j + 1];
        const frac0 = 1.0 - j / nodes.length;
        const frac1 = 1.0 - (j + 1) / nodes.length;
        const w0 = (0.002 + 0.013 * frac0) * k;
        const w1 = (0.002 + 0.013 * frac1) * k;
        const d = vSub(n1.pos, n0.pos);
        const sideC = vCross(d, n0.normal);
        const side = Math.hypot(sideC[0], sideC[1], sideC[2]) > 1e-5 ? vNorm(sideC) : right;

        // Passe contour sombre / ombre
        em.emitSegmentRibbon(
          n0.pos, n0.normal, [side[0] * w0 * 1.32, side[1] * w0 * 1.32, side[2] * w0 * 1.32],
          n1.pos, n1.normal, [side[0] * w1 * 1.32, side[1] * w1 * 1.32, side[2] * w1 * 1.32],
          0.03, 0.03, 0.05, 0.52, 0.002 * k
        );

        // Passe cœur coloré
        em.emitSegmentRibbon(
          n0.pos, n0.normal, [side[0] * w0, side[1] * w0, side[2] * w0],
          n1.pos, n1.normal, [side[0] * w1, side[1] * w1, side[2] * w1],
          darkRgb[0] * (0.65 + 0.35 * frac0),
          darkRgb[1] * (0.65 + 0.35 * frac0),
          darkRgb[2] * (0.65 + 0.35 * frac0),
          0.98, 0.005 * k
        );

        // Articulation ronde à chaque nœud
        const jPos = vAddScaled(n1.pos, n1.normal, 0.0055 * k);
        const dNorm = Math.hypot(d[0], d[1], d[2]) > 1e-5 ? vNorm(projectToPlane(d, n1.normal)) : fwd;
        const jSide = vNorm(vCross(dNorm, n1.normal));
        em.emitDisk(jPos, n1.normal, jSide, dNorm, w1 * 1.05, w1 * 1.05, 4, baseRgb[0], baseRgb[1], baseRgb[2], 0.96);
      }
    }

    // 2. Tête bulbeuse + anneau + 2 grands yeux
    const headC = vAddScaled(p.pos, norm, 0.014 * k);
    const R = 0.048 * k;
    em.emitDisk(vAddScaled(p.pos, norm, 0.002 * k), norm, right, fwd, R * 1.15, R * 1.15, 14, 0, 0, 0, 0.25);
    em.emitDisk(headC, norm, right, fwd, R, R, 14, baseRgb[0], baseRgb[1], baseRgb[2], 1.0);
    em.emitRing(vAddScaled(headC, norm, 0.002 * k), norm, right, fwd, R * 0.84, R * 1.04, 14, crestRgb[0], crestRgb[1], crestRgb[2], 1.0);

    for (let side = -1; side <= 1; side += 2) {
      const ePos = [
        headC[0] + fwd[0] * (0.017 * k) + right[0] * (0.017 * side * k) + norm[0] * (0.005 * k),
        headC[1] + fwd[1] * (0.017 * k) + right[1] * (0.017 * side * k) + norm[1] * (0.005 * k),
        headC[2] + fwd[2] * (0.017 * k) + right[2] * (0.017 * side * k) + norm[2] * (0.005 * k)
      ];
      em.emitDisk(ePos, norm, right, fwd, 0.011 * k, 0.011 * k, 8, 1.0, 1.0, 1.0, 1.0);
      em.emitDisk(vAddScaled(ePos, norm, 0.002 * k), norm, right, fwd, 0.0055 * k, 0.0055 * k, 6, 0.04, 0.05, 0.08, 1.0);
    }
  }

  window.createH2Poulpe = function createH2Poulpe(renderer, walls, collider, initialCfg) {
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
    params.count = clamp(Math.round(Number(params.count) || DEFAULT_PARAMS.count), 1, MAX_POULPES);
    params.size = clamp(Number(params.size) || DEFAULT_PARAMS.size, 0.3, 3.0);
    params.speed = clamp(Number(params.speed) || DEFAULT_PARAMS.speed, 0.1, 2.0);
    params.undulation = clamp(
      Number.isFinite(Number(params.undulation)) ? Number(params.undulation) : DEFAULT_PARAMS.undulation,
      0.0,
      2.0
    );
    params.avoidColliders = Boolean(params.avoidColliders);
    params.color = typeof params.color === "string" && /^#[0-9a-fA-F]{6}$/.test(params.color.trim())
      ? params.color.trim()
      : DEFAULT_PARAMS.color;
    params.clickMode = (params.clickMode === "libre" || params.clickMode === "autonome") ? params.clickMode : "proche";
    params.showClickFeedback = params.showClickFeedback !== false;
    params.persistFeedback = Boolean(params.persistFeedback);

    const planes = buildRoomPlanes(walls);
    const emitter = MeshEmitter(MAX_POULPES * MAX_VERTS_PER_POULPE + FEEDBACK_MAX_VERTS);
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
        const u = createPoulpeUnit(units.length, planes, getSkyConfig, isSkyMode, collider);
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
        emitPoulpeUnit(emitter, units[i], params);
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
          units[i].p.goingToClick = true;
          units[i].p.clickArriveTimer = 0.0;
          units[i].p.clickTargetDir = localDir.slice();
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
            units[i].p.goingToClick = true;
            units[i].p.clickArriveTimer = 0.0;
            units[i].p.clickTargetPos = pt.slice();
          }
        }
      }
    }

    function persist() {
      saveStored(STORAGE_KEY, Object.assign({}, params, { _clickModeDefaultVer: 2 }));
    }

    return {
      params,
      units,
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
        } else if (key === "count") {
          params.count = clamp(Math.round(Number(value) || 1), 1, MAX_POULPES);
          ensureCount(params.count);
        } else if (key === "size") {
          params.size = clamp(Number(value) || 1.0, 0.3, 3.0);
        } else if (key === "speed") {
          params.speed = clamp(Number(value) || 0.60, 0.1, 2.0);
        } else if (key === "undulation") {
          params.undulation = clamp(Number(value), 0.0, 2.0);
        } else if (key === "avoidColliders") {
          params.avoidColliders = Boolean(value);
        } else if (key === "color") {
          const s = String(value || "").trim();
          if (/^#[0-9a-fA-F]{6}$/.test(s)) params.color = s;
        } else if (key === "clickMode") {
          const m = String(value || "proche");
          params.clickMode = (m === "libre" || m === "autonome") ? m : "proche";
          if (params.clickMode === "autonome") {
            for (let i = 0; i < units.length; i++) units[i].p.goingToClick = false;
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
