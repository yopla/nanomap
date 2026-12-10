// Moteur des créatures marcheuses 3D (« bébête ») :
// Unifié 7 murs (« scene ») / SkySphere 360° (« sky »), avec évitement optionnel du Pass Collider.
// Types disponibles : lizard, geko, tripod, walker.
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
    skyLocalToWorldDir,
    pickRandomPointOnWall
  } = G;

  const DEFAULT_UNIFIED_PARAMS = {
    enabled: false,
    support: "scene", // "scene" | "sky"
    compensation: "simple", // "simple" | "exact" | "sans"
    creatureType: "lizard",
    avoidColliders: false,
    avoidOthers: true,
    count: 5,
    size: 1.0,
    speed: 0.65,
    stepScale: 1.0,
    undulation: 1.0,
    turnRadius: 1.0,
    variation: 0.35,
    color: "#46f0a8",
    clickMode: "libre", // "libre" | "proche" | "autonome"
    renderStyle: "inherit", // "inherit" | "fill" | "cutout" | "doodle"
    showClickFeedback: true,
    persistFeedback: false
  };

  // Traits individuels déterministes en [-1..1] pour diversifier plusieurs bébêtes
  // (la première reste la référence nominale pour préserver un comportement identique quand count === 1)
  const WALKER_TRAITS = [
    { size: 0.00, hue: 0.00, lightness: 0.00, speed: 0.00, stepScale: 0.00, undulation: 0.00 },
    { size: -0.78, hue: 0.72, lightness: -0.45, speed: 0.82, stepScale: -0.52, undulation: 0.62 },
    { size: 0.68, hue: -0.66, lightness: 0.55, speed: -0.58, stepScale: 0.88, undulation: -0.84 },
    { size: -0.38, hue: 0.38, lightness: 0.85, speed: -0.92, stepScale: 0.42, undulation: 0.94 },
    { size: 0.96, hue: -0.95, lightness: -0.75, speed: 0.44, stepScale: -0.86, undulation: -0.40 },
    { size: -0.95, hue: 0.98, lightness: 0.30, speed: 0.96, stepScale: 0.64, undulation: -0.96 }
  ];

  function rgbToHsl(r, g, b) {
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) * 0.5;
    let h = 0.0;
    let s = 0.0;
    const d = max - min;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2.0 - max - min) : d / (max + min);
      if (max === r) {
        h = (g - b) / d + (g < b ? 6.0 : 0.0);
      } else if (max === g) {
        h = (b - r) / d + 2.0;
      } else {
        h = (r - g) / d + 4.0;
      }
      h /= 6.0;
    }
    return [h, s, l];
  }

  function hslToRgb(h, s, l) {
    const hh = ((h % 1.0) + 1.0) % 1.0;
    if (s <= 1e-6) return [l, l, l];
    const q = l < 0.5 ? l * (1.0 + s) : l + s - l * s;
    const p = 2.0 * l - q;
    function hue2rgb(t) {
      let tt = t;
      if (tt < 0.0) tt += 1.0;
      if (tt > 1.0) tt -= 1.0;
      if (tt < 1.0 / 6.0) return p + (q - p) * 6.0 * tt;
      if (tt < 0.5) return q;
      if (tt < 2.0 / 3.0) return p + (q - p) * (2.0 / 3.0 - tt) * 6.0;
      return p;
    }
    return [hue2rgb(hh + 1.0 / 3.0), hue2rgb(hh), hue2rgb(hh - 1.0 / 3.0)];
  }

  function varyRgb(baseRgb, hueShift, satShift, lightShift) {
    if (Math.abs(hueShift) < 1e-5 && Math.abs(satShift) < 1e-5 && Math.abs(lightShift) < 1e-5) {
      return baseRgb;
    }
    const hsl = rgbToHsl(baseRgb[0], baseRgb[1], baseRgb[2]);
    const h = hsl[0] + hueShift;
    const s = hsl[1] > 0.04 ? clamp(hsl[1] + satShift, 0.12, 1.0) : hsl[1];
    const l = clamp(hsl[2] + lightShift, 0.08, 0.94);
    return hslToRgb(h, s, l);
  }

  function getWalkerEffectiveParams(idx, params) {
    const count = Math.max(1, Math.round(Number(params && params.count) || 1));
    const rawVar = params && Number.isFinite(Number(params.variation)) ? Number(params.variation) : 0.0;
    const v = count > 1 ? clamp(rawVar, 0.0, 1.0) : 0.0;
    const t = WALKER_TRAITS[idx % WALKER_TRAITS.length];
    const baseSize = clamp(Number(params && params.size) || 1.0, 0.3, 3.0);
    const baseSpeed = clamp(Number(params && params.speed) || 0.65, 0.05, 3.0);
    const baseStep = clamp(Number(params && params.stepScale) || 1.0, 0.4, 2.5);
    const baseUndul = clamp(
      params && Number.isFinite(Number(params.undulation)) ? Number(params.undulation) : 1.0,
      0.0,
      2.5
    );
    return {
      size: clamp(baseSize * (1.0 + t.size * 0.42 * v), 0.22, 3.8),
      speed: clamp(baseSpeed * (1.0 + t.speed * 0.48 * v), 0.06, 4.0),
      stepScale: clamp(baseStep * (1.0 + t.stepScale * 0.45 * v), 0.35, 2.8),
      undulation: clamp(baseUndul * (1.0 + t.undulation * 0.55 * v), 0.0, 2.8),
      hueShift: t.hue * 0.16 * v,
      lightShift: t.lightness * 0.14 * v,
      satShift: -t.lightness * 0.08 * v
    };
  }

  const CREATURE_TYPES = ["lizard", "geko", "tripod", "walker"];

  const CREATURE_DEFS = {
    lizard: {
      gait: "pair",
      legs: [
        { spineIdx: 3, rootFwd: 0.0, rootLat: -0.0317, side: -1, fwdBias: 0.036, latBias: -0.105, bendFwd: -1.0, upper: 0.068, lower: 0.072, pair: 0 },
        { spineIdx: 3, rootFwd: 0.0, rootLat: 0.0317, side: 1, fwdBias: 0.036, latBias: 0.105, bendFwd: -1.0, upper: 0.068, lower: 0.072, pair: 1 },
        { spineIdx: 7, rootFwd: 0.0, rootLat: -0.0288, side: -1, fwdBias: -0.018, latBias: -0.108, bendFwd: 1.0, upper: 0.072, lower: 0.076, pair: 1 },
        { spineIdx: 7, rootFwd: 0.0, rootLat: 0.0288, side: 1, fwdBias: -0.018, latBias: 0.108, bendFwd: 1.0, upper: 0.072, lower: 0.076, pair: 0 }
      ]
    },
    geko: {
      gait: "single",
      legs: (function () {
        const anglesDeg = [-50, 50, -130, 130];
        return anglesDeg.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180.0;
          const cf = Math.cos(rad);
          const sl = Math.sin(rad);
          return {
            spineIdx: 1,
            rootFwd: cf * 0.028,
            rootLat: sl * 0.028,
            side: sl >= 0 ? 1 : -1,
            fwdBias: cf * 0.095,
            latBias: sl * 0.095,
            bendFwd: cf >= 0 ? -0.7 : 0.7,
            upper: 0.068,
            lower: 0.072,
            pair: idx % 2
          };
        });
      })()
    },
    tripod: {
      gait: "single",
      legs: (function () {
        const anglesDeg = [0, 125, -125];
        return anglesDeg.map((deg, idx) => {
          const rad = (deg * Math.PI) / 180.0;
          const cf = Math.cos(rad);
          const sl = Math.sin(rad);
          return {
            spineIdx: 1,
            rootFwd: cf * 0.036,
            rootLat: sl * 0.036,
            side: sl >= 0 ? 1 : -1,
            fwdBias: cf * 0.135,
            latBias: sl * 0.135,
            bendFwd: Math.abs(sl) < 0.2 ? 0.0 : (cf >= 0 ? -0.6 : 0.6),
            upper: 0.092,
            lower: 0.098,
            pair: idx % 2
          };
        });
      })()
    },
    walker: {
      gait: "pair",
      legs: [
        { spineIdx: 1, rootFwd: 0.018, rootLat: -0.026, side: -1, fwdBias: 0.044, latBias: -0.096, bendFwd: -0.85, upper: 0.078, lower: 0.084, pair: 0 },
        { spineIdx: 1, rootFwd: 0.018, rootLat: 0.026, side: 1, fwdBias: 0.044, latBias: 0.096, bendFwd: -0.85, upper: 0.078, lower: 0.084, pair: 1 },
        { spineIdx: 1, rootFwd: -0.018, rootLat: -0.026, side: -1, fwdBias: -0.044, latBias: -0.096, bendFwd: 0.85, upper: 0.078, lower: 0.084, pair: 1 },
        { spineIdx: 1, rootFwd: -0.018, rootLat: 0.026, side: 1, fwdBias: -0.044, latBias: 0.096, bendFwd: 0.85, upper: 0.078, lower: 0.084, pair: 0 }
      ]
    }
  };

  const SPINE_COUNT = 16;
  const TRAIL_MAX = 240;
  const MAX_WALKERS = 6;
  const MAX_VERTS_PER_WALKER = 1300;
  const FEEDBACK_MAX_VERTS = 480;

  // Profil longitudinal [0..1] (0 = museau, 1 = bout de queue) : largeur et hauteur relatives
  const SPINE_WIDTHS = [
    0.022, 0.036, 0.028, 0.044, 0.052, 0.054, 0.048, 0.040,
    0.031, 0.024, 0.018, 0.014, 0.010, 0.007, 0.004, 0.0015
  ];
  const SPINE_HEIGHTS = [
    0.016, 0.028, 0.024, 0.036, 0.042, 0.044, 0.038, 0.032,
    0.024, 0.018, 0.014, 0.010, 0.007, 0.005, 0.003, 0.0012
  ];
  const SPINE_SEG_LENS = [
    0.030, 0.032, 0.034, 0.038, 0.040, 0.040, 0.038, 0.038,
    0.038, 0.038, 0.038, 0.038, 0.038, 0.036, 0.034
  ];

  // --- Classe d'un marcheur articulé (partagée Murs 3D / SkySphere) ---
  function createWalker(getIsSky, idx, planes, getSkyConfig, collider) {
    const w = {
      idx,
      creatureType: "lizard",
      pos: [0, 0, 0],
      u: [0, 0, -1],
      wallIdx: 0,
      normal: [0, 0, 1],
      forward: [1, 0, 0],
      right: [0, -1, 0],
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
      phase: idx * 1.7,
      distAccum: 0.0,
      trail: [],
      spine: new Array(SPINE_COUNT),
      legs: []
    };

    for (let i = 0; i < SPINE_COUNT; i++) {
      w.spine[i] = {
        pos: [0, 0, 0],
        normal: [0, 0, 1],
        right: [1, 0, 0],
        wallIdx: 0,
        scaleK: 1.0
      };
    }

    function buildLimbsForType(typeName) {
      const resolved = CREATURE_DEFS[typeName] ? typeName : "lizard";
      w.creatureType = resolved;
      const def = CREATURE_DEFS[resolved];
      w.legs.length = 0;

      for (let i = 0; i < def.legs.length; i++) {
        const ld = def.legs[i];
        w.legs.push({
          def: ld,
          footPos: [0, 0, 0],
          footNormal: [0, 0, 1],
          footWallIdx: 0,
          startPos: [0, 0, 0],
          startNormal: [0, 0, 1],
          targetPos: [0, 0, 0],
          targetNormal: [0, 0, 1],
          targetWallIdx: 0,
          stepping: false,
          stepT: 0.0,
          shoulderPos: [0, 0, 0],
          dispPos: [0, 0, 0],
          dispNormal: [0, 0, 1],
          footRenderPos: [0, 0, 0],
          kneePos: [0, 0, 0],
          boneL1: ld.upper,
          boneL2: ld.lower
        });
      }
    }

    function getScaleKAt(pos, uVec) {
      if (!getIsSky()) return 1.0;
      const cfg = getSkyConfig();
      if (cfg.compensation === "sans") return 1.0;
      if (cfg.compensation === "simple") return cfg.walkRadius / AVG_WALL_DISTANCE;
      const worldDir = skyLocalToWorldDir(uVec, cfg.yawDeg);
      const hit = rayRoomDistance(cfg.skyCenter, worldDir, planes);
      return clamp(cfg.walkRadius / Math.max(0.25, hit.dist), 1.8, 15.0);
    }

    function cfgAllowRoof() {
      if (getIsSky()) return true;
      const cfg = getSkyConfig();
      return Boolean(cfg.showRoof);
    }

    function getShoulderPos(leg, kSeg) {
      const hip = w.spine[leg.def.spineIdx];
      const segFwd = vNorm(vCross(hip.normal, hip.right));
      const liftOffset = 0.010 * kSeg;
      return [
        hip.pos[0] + segFwd[0] * (leg.def.rootFwd * kSeg) + hip.right[0] * (leg.def.rootLat * kSeg) + hip.normal[0] * liftOffset,
        hip.pos[1] + segFwd[1] * (leg.def.rootFwd * kSeg) + hip.right[1] * (leg.def.rootLat * kSeg) + hip.normal[1] * liftOffset,
        hip.pos[2] + segFwd[2] * (leg.def.rootFwd * kSeg) + hip.right[2] * (leg.def.rootLat * kSeg) + hip.normal[2] * liftOffset
      ];
    }

    function computeIdealFoot(leg, size, leadDist) {
      const def = leg.def;
      const anchor = w.spine[def.spineIdx];
      const kSeg = anchor.scaleK * size;
      const dFwd = (def.fwdBias + leadDist) * kSeg;
      const dLat = def.latBias * kSeg;
      const segFwd = vNorm(vCross(anchor.normal, anchor.right));
      const move = [
        segFwd[0] * dFwd + anchor.right[0] * dLat,
        segFwd[1] * dFwd + anchor.right[1] * dLat,
        segFwd[2] * dFwd + anchor.right[2] * dLat
      ];
      if (getIsSky()) {
        const cfg = getSkyConfig();
        const uAnchor = vNorm(anchor.pos);
        const res = walkOnSphere(uAnchor, segFwd, move, cfg.walkRadius);
        return { pos: res.pos, normal: res.normal, wallIdx: 0 };
      }
      const wallI = clamp(anchor.wallIdx | 0, 0, Math.max(0, planes.length - 1));
      const pl = planes[wallI];
      const sd = vDot(pl.normal, anchor.pos) - pl.d;
      const startPt = clampInsidePlanes(vAddScaled(anchor.pos, pl.normal, -sd), planes);
      const res = walkOnRoom(startPt, wallI, segFwd, move, planes, cfgAllowRoof());
      return { pos: res.pos, normal: res.normal, wallIdx: res.wallIdx };
    }

    function solveLegIK(leg, size) {
      const hip = w.spine[leg.def.spineIdx];
      const kSeg = hip.scaleK * size;
      const shoulderPos = getShoulderPos(leg, kSeg);
      leg.shoulderPos = shoulderPos;

      const L1 = leg.def.upper * kSeg;
      const L2 = leg.def.lower * kSeg;
      leg.boneL1 = L1;
      leg.boneL2 = L2;
      const maxReach = (L1 + L2) * 0.94;
      const minReach = Math.max(Math.abs(L1 - L2) + 0.002 * kSeg, (L1 + L2) * 0.04);

      let toFoot = vSub(leg.dispPos, shoulderPos);
      let dist = Math.hypot(toFoot[0], toFoot[1], toFoot[2]);
      if (dist < 1e-5) {
        const fallbackDir = vNorm([hip.right[0] * leg.def.side, hip.right[1] * leg.def.side, hip.right[2] * leg.def.side]);
        leg.dispPos = vAddScaled(shoulderPos, fallbackDir, minReach);
        toFoot = vSub(leg.dispPos, shoulderPos);
        dist = minReach;
      } else if (dist > maxReach) {
        const inv = maxReach / dist;
        leg.dispPos = [
          shoulderPos[0] + toFoot[0] * inv,
          shoulderPos[1] + toFoot[1] * inv,
          shoulderPos[2] + toFoot[2] * inv
        ];
        if (!leg.stepping) {
          leg.footPos = leg.dispPos.slice();
        }
        toFoot = vSub(leg.dispPos, shoulderPos);
        dist = maxReach;
      }

      const dirToFoot = [toFoot[0] / dist, toFoot[1] / dist, toFoot[2] / dist];
      const footRenderPos = vAddScaled(leg.dispPos, leg.dispNormal, 0.003 * kSeg);
      leg.footRenderPos = footRenderPos;

      const toRender = vSub(footRenderPos, shoulderPos);
      const rDist = Math.max(1e-5, Math.hypot(toRender[0], toRender[1], toRender[2]));
      const dirIK = rDist > maxReach ? dirToFoot : [toRender[0] / rDist, toRender[1] / rDist, toRender[2] / rDist];
      const dIK = clamp(rDist, minReach, maxReach);
      if (rDist > maxReach) {
        leg.footRenderPos = vAddScaled(shoulderPos, dirIK, maxReach);
      }

      const legNorm = vNorm([
        hip.normal[0] + leg.dispNormal[0],
        hip.normal[1] + leg.dispNormal[1],
        hip.normal[2] + leg.dispNormal[2]
      ]);

      let bendTang = vCross(legNorm, dirIK);
      if (Math.hypot(bendTang[0], bendTang[1], bendTang[2]) < 1e-4) {
        bendTang = projectToPlane(hip.right, dirIK);
      }
      bendTang = vNorm(bendTang);

      const segFwd = vNorm(vCross(hip.normal, hip.right));
      const prefDir = [
        segFwd[0] * leg.def.bendFwd + hip.right[0] * (0.28 * leg.def.side),
        segFwd[1] * leg.def.bendFwd + hip.right[1] * (0.28 * leg.def.side),
        segFwd[2] * leg.def.bendFwd + hip.right[2] * (0.28 * leg.def.side)
      ];
      if (vDot(bendTang, prefDir) < 0.0) {
        bendTang = [-bendTang[0], -bendTang[1], -bendTang[2]];
      }

      const liftOrthoRaw = projectToPlane(legNorm, dirIK);
      const liftOrthoLen = Math.hypot(liftOrthoRaw[0], liftOrthoRaw[1], liftOrthoRaw[2]);
      const bendDir = liftOrthoLen > 1e-4
        ? vNorm([
            bendTang[0] + (liftOrthoRaw[0] / liftOrthoLen) * 0.16,
            bendTang[1] + (liftOrthoRaw[1] / liftOrthoLen) * 0.16,
            bendTang[2] + (liftOrthoRaw[2] / liftOrthoLen) * 0.16
          ])
        : bendTang;

      const cosLaw = clamp((L1 * L1 + dIK * dIK - L2 * L2) / (2.0 * L1 * dIK), -1.0, 1.0);
      const d1 = L1 * cosLaw;
      const h = Math.sqrt(Math.max(0.0, L1 * L1 - d1 * d1));

      leg.kneePos = [
        shoulderPos[0] + dirIK[0] * d1 + bendDir[0] * h,
        shoulderPos[1] + dirIK[1] * d1 + bendDir[1] * h,
        shoulderPos[2] + dirIK[2] * d1 + bendDir[2] * h
      ];
    }

    function updateSpineFromTrail(effScale, phase, undulAmp) {
      const isSky = getIsSky();
      let targetS = w.distAccum;
      let ti = w.trail.length - 1;
      for (let i = 0; i < SPINE_COUNT; i++) {
        while (ti > 0 && w.trail[ti - 1].s > targetS) {
          ti--;
        }
        const a = w.trail[Math.max(0, ti - 1)];
        const b = w.trail[ti];
        let pt = b;
        let ptWall = b ? (b.wallIdx | 0) : w.wallIdx;
        if (a && b && Math.abs(b.s - a.s) > 1e-6) {
          const alpha = clamp((targetS - a.s) / (b.s - a.s), 0.0, 1.0);
          ptWall = alpha < 0.5 ? (a.wallIdx | 0) : (b.wallIdx | 0);
          const pos = [
            a.pos[0] + (b.pos[0] - a.pos[0]) * alpha,
            a.pos[1] + (b.pos[1] - a.pos[1]) * alpha,
            a.pos[2] + (b.pos[2] - a.pos[2]) * alpha
          ];
          const normal = vNorm([
            a.normal[0] + (b.normal[0] - a.normal[0]) * alpha,
            a.normal[1] + (b.normal[1] - a.normal[1]) * alpha,
            a.normal[2] + (b.normal[2] - a.normal[2]) * alpha
          ]);
          const right = vNorm(projectToPlane([
            a.right[0] + (b.right[0] - a.right[0]) * alpha,
            a.right[1] + (b.right[1] - a.right[1]) * alpha,
            a.right[2] + (b.right[2] - a.right[2]) * alpha
          ], normal));
          pt = { pos, normal, right, u: isSky ? vNorm(pos) : [0, 0, -1], wallIdx: ptWall };
        }
        const kSeg = getScaleKAt(pt.pos, pt.u || w.u);
        const segScale = (effScale / Math.max(0.01, w.spine[0].scaleK || kSeg)) * kSeg;
        const swayFactor = w.creatureType === "lizard" ? (0.010 + (i / SPINE_COUNT) * 0.028) : 0.004;
        const sway = Math.sin(phase - i * 0.58) * swayFactor * segScale * undulAmp;
        const n = pt.normal;
        const r = pt.right;
        w.spine[i].pos = [
          pt.pos[0] + r[0] * sway,
          pt.pos[1] + r[1] * sway,
          pt.pos[2] + r[2] * sway
        ];
        w.spine[i].normal = n;
        w.spine[i].right = r;
        w.spine[i].wallIdx = isSky ? 0 : ptWall;
        w.spine[i].scaleK = kSeg;

        if (i < SPINE_COUNT - 1) {
          targetS -= SPINE_SEG_LENS[i] * segScale;
        }
      }
    }

    function rebuildTrailFromCurrentHead(params) {
      const isSky = getIsSky();
      const wp = getWalkerEffectiveParams(w.idx, params);
      const sc = wp.size;
      const kHead = getScaleKAt(w.pos, w.u);
      const effScale = sc * kHead;

      w.trail.length = 0;
      const totalSpineLen = SPINE_SEG_LENS.reduce((a, b) => a + b, 0) * effScale;
      const trailStep = Math.max(0.004, totalSpineLen / 60);
      for (let t = 60; t >= 0; t--) {
        const backOffset = t * trailStep;
        let ptPos;
        let ptNorm = w.normal.slice();
        let ptRight = w.right.slice();
        let ptU = w.u.slice();
        let ptWall = w.wallIdx;
        if (isSky) {
          const cfg = getSkyConfig();
          const res = walkOnSphere(w.u, w.forward, vAddScaled([0, 0, 0], w.forward, -backOffset), cfg.walkRadius);
          ptPos = res.pos;
          ptNorm = res.normal;
          ptU = res.u;
          ptRight = vNorm(vCross(res.forward, res.normal));
        } else {
          const res = walkOnRoom(w.pos, w.wallIdx, w.forward, vAddScaled([0, 0, 0], w.forward, -backOffset), planes, cfgAllowRoof());
          ptPos = res.pos;
          ptNorm = res.normal;
          ptWall = res.wallIdx;
          ptRight = vNorm(vCross(res.forward, res.normal));
        }
        w.trail.push({
          pos: ptPos,
          normal: ptNorm,
          right: ptRight,
          u: ptU,
          wallIdx: ptWall,
          s: -backOffset
        });
      }
      w.distAccum = 0.0;
      w.spine[0].scaleK = kHead;
      updateSpineFromTrail(effScale, w.phase, wp.undulation);

      const def = CREATURE_DEFS[w.creatureType] || CREATURE_DEFS.lizard;
      for (let i = 0; i < w.legs.length; i++) {
        const leg = w.legs[i];
        const ideal = computeIdealFoot(leg, sc, 0.0);
        leg.footPos = ideal.pos.slice();
        leg.footNormal = ideal.normal.slice();
        leg.footWallIdx = ideal.wallIdx;
        leg.dispPos = ideal.pos.slice();
        leg.dispNormal = ideal.normal.slice();
        leg.stepping = false;
        leg.stepT = 0.0;
        solveLegIK(leg, sc);
      }
    }

    function resetPose(params) {
      const isSky = getIsSky();
      w.goingToClick = false;
      w.clickArriveTimer = 0.0;
      w.nearTimer = 0.0;
      if (isSky) {
        const cfg = getSkyConfig();
        const rWalk = cfg.walkRadius;
        const yawOffset = (idx - 0.5 * (Math.max(1, params.count) - 1)) * 0.45;
        w.u = vNorm([Math.sin(yawOffset), -0.08 + (idx % 2) * 0.18, -Math.cos(yawOffset)]);
        w.pos = [w.u[0] * rWalk, w.u[1] * rWalk, w.u[2] * rWalk];
        w.normal = [-w.u[0], -w.u[1], -w.u[2]];
        const upGuess = [0, 1, 0];
        w.forward = vNorm(projectToPlane(
          vCross(upGuess, w.u).every((c) => Math.abs(c) < 1e-4) ? [1, 0, 0] : vCross(upGuess, w.u),
          w.u
        ));
        w.right = vNorm(vCross(w.forward, w.normal));
        w.targetDir = vNorm([Math.sin(yawOffset + 0.7), 0.15, -Math.cos(yawOffset + 0.7)]);
      } else {
        const startWall = idx % Math.min(5, planes.length);
        const pl = planes[startWall];
        w.wallIdx = startWall;
        w.pos = pl.center.slice();
        w.normal = pl.normal.slice();
        w.forward = vNorm(projectToPlane(vSub(pl.quad[1], pl.quad[0]), w.normal));
        w.right = vNorm(vCross(w.forward, w.normal));
        w.targetPos = pickRandomPointOnWall(planes[(startWall + 1) % Math.min(5, planes.length)]);
      }
      rebuildTrailFromCurrentHead(params);
    }

    function rescaleInPlace(params) {
      rebuildTrailFromCurrentHead(params);
    }

    function configureCreatureType(typeName, params) {
      buildLimbsForType(typeName);
      rebuildTrailFromCurrentHead(params);
    }

    function pickNearClickTarget(clickAnchor, effScale, cfg, minTurnRadius) {
      const isSky = getIsSky();
      const ang = Math.random() * Math.PI * 2.0;
      const baseDist = (0.14 + Math.random() * 0.22) * effScale;
      const minDist = (minTurnRadius || 0.0) * (0.95 + Math.random() * 0.55);
      const dist = Math.max(baseDist, minDist);
      if (isSky) {
        const tangA = buildAnyTangent(clickAnchor.u);
        const tangB = vNorm(vCross(tangA, clickAnchor.u));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        const res = walkOnSphere(clickAnchor.u, tangA, mv, cfg.walkRadius);
        w.nearTargetDir = res.u.slice();
      } else {
        const tangA = buildAnyTangent(clickAnchor.normal);
        const tangB = vNorm(vCross(tangA, clickAnchor.normal));
        const mv = [
          (tangA[0] * Math.cos(ang) + tangB[0] * Math.sin(ang)) * dist,
          (tangA[1] * Math.cos(ang) + tangB[1] * Math.sin(ang)) * dist,
          (tangA[2] * Math.cos(ang) + tangB[2] * Math.sin(ang)) * dist
        ];
        const res = walkOnRoom(clickAnchor.pos, clickAnchor.wallIdx, tangA, mv, planes, cfgAllowRoof());
        w.nearTargetPos = res.pos.slice();
      }
      w.nearTimer = 1.0 + Math.random() * 0.9;
    }

    function stepSurfaceMove(dirVec, dist, cfg, isSky) {
      const mv = [dirVec[0] * dist, dirVec[1] * dist, dirVec[2] * dist];
      if (isSky) {
        return walkOnSphere(w.u, dirVec, mv, cfg.walkRadius);
      }
      return walkOnRoom(w.pos, w.wallIdx, dirVec, mv, planes, cfgAllowRoof());
    }

    function getSelfAvoidRadius(effScale) {
      if (w.creatureType === "tripod") return 0.145 * effScale;
      return 0.115 * effScale;
    }

    function forEachOtherBodySample(allWalkers, params, fn) {
      for (let i = 0; i < allWalkers.length; i++) {
        const other = allWalkers[i];
        if (!other || other.w === w) continue;
        const ow = other.w;
        const ok = (ow.spine && ow.spine[0] && ow.spine[0].scaleK) ? ow.spine[0].scaleK : 1.0;
        const oSize = getWalkerEffectiveParams(ow.idx, params).size;
        const oScale = oSize * ok;
        if (ow.creatureType === "lizard") {
          fn(ow, ow.spine[0].pos, 0.070 * oScale);
          fn(ow, ow.spine[3].pos, 0.125 * oScale);
          fn(ow, ow.spine[7].pos, 0.125 * oScale);
          fn(ow, ow.spine[11].pos, 0.055 * oScale);
          fn(ow, ow.spine[14].pos, 0.035 * oScale);
        } else {
          const r = ow.creatureType === "tripod" ? 0.150 * oScale : 0.120 * oScale;
          fn(ow, ow.spine[1].pos, r);
        }
      }
    }

    function evalOtherClearance(candPos, selfRadius, allWalkers, params) {
      let minClear = Infinity;
      forEachOtherBodySample(allWalkers, params, (ow, samplePos, sampleR) => {
        const dx = candPos[0] - samplePos[0];
        const dy = candPos[1] - samplePos[1];
        const dz = candPos[2] - samplePos[2];
        const clear = Math.hypot(dx, dy, dz) - (selfRadius + sampleR);
        if (clear < minClear) minClear = clear;
      });
      return minClear;
    }

    function step(dt, params, clickAnchor, allWalkers) {
      const isSky = getIsSky();
      const wp = getWalkerEffectiveParams(w.idx, params);
      const size = wp.size;
      const speed = wp.speed;
      const stepScale = wp.stepScale;
      const undul = wp.undulation;
      const clickMode = params.clickMode || "libre";

      const cfg = getSkyConfig();
      const kHead = getScaleKAt(w.pos, w.u);
      const effScale = size * kHead;
      const turnRadiusParam = clamp(
        Number.isFinite(Number(params.turnRadius)) ? Number(params.turnRadius) : DEFAULT_UNIFIED_PARAMS.turnRadius,
        0.0,
        2.0
      );
      const bodyRefLen = (w.creatureType === "lizard" ? 0.48 : 0.20) * effScale;
      const minTurnRadius = turnRadiusParam * bodyRefLen;
      const nearOuterDist = Math.max(0.36 * effScale, minTurnRadius * 1.45);
      const nearArriveDist = Math.max(0.08 * effScale, minTurnRadius * 0.45);
      const clickArriveDist = Math.max(0.22 * effScale, minTurnRadius * 0.75);
      const wanderArriveDist = Math.max(0.25, minTurnRadius * 1.25);

      // 1. Choix de direction (mode libre / proche / autonome)
      let activeGoalPos = w.targetPos;
      let activeGoalDir = w.targetDir;

      if (clickMode === "autonome") {
        w.goingToClick = false;
      } else if (clickMode === "proche" && clickAnchor && clickAnchor.active) {
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(w.u, clickAnchor.u), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist > nearOuterDist) {
            activeGoalDir = clickAnchor.u;
            w.nearTimer = 0.0;
          } else {
            w.nearTimer -= dt;
            if (w.nearTimer <= 0.0) {
              pickNearClickTarget(clickAnchor, effScale, cfg, minTurnRadius);
            }
            activeGoalDir = w.nearTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            clickAnchor.pos[0] - w.pos[0],
            clickAnchor.pos[1] - w.pos[1],
            clickAnchor.pos[2] - w.pos[2]
          );
          if (dClick > nearOuterDist) {
            activeGoalPos = clickAnchor.pos;
            w.nearTimer = 0.0;
          } else {
            w.nearTimer -= dt;
            const dNear = Math.hypot(
              w.nearTargetPos[0] - w.pos[0],
              w.nearTargetPos[1] - w.pos[1],
              w.nearTargetPos[2] - w.pos[2]
            );
            if (w.nearTimer <= 0.0 || dNear < nearArriveDist) {
              pickNearClickTarget(clickAnchor, effScale, cfg, minTurnRadius);
            }
            activeGoalPos = w.nearTargetPos;
          }
        }
      } else if (clickMode === "libre" && w.goingToClick) {
        w.clickArriveTimer += dt;
        if (isSky) {
          const arcDist = Math.acos(clamp(vDot(w.u, w.clickTargetDir), -1.0, 1.0)) * cfg.walkRadius;
          if (arcDist < clickArriveDist || w.clickArriveTimer > 5.0) {
            w.goingToClick = false;
            w.wanderTimer = 0.0;
          } else {
            activeGoalDir = w.clickTargetDir;
          }
        } else {
          const dClick = Math.hypot(
            w.clickTargetPos[0] - w.pos[0],
            w.clickTargetPos[1] - w.pos[1],
            w.clickTargetPos[2] - w.pos[2]
          );
          if (dClick < clickArriveDist || w.clickArriveTimer > 5.0) {
            w.goingToClick = false;
            w.wanderTimer = 0.0;
          } else {
            activeGoalPos = w.clickTargetPos;
          }
        }
      }

      if (clickMode === "autonome" || (clickMode === "libre" && !w.goingToClick) || (clickMode === "proche" && (!clickAnchor || !clickAnchor.active))) {
        w.wanderTimer -= dt;
        if (w.wanderTimer <= 0.0) {
          w.wanderTimer = 2.4 + Math.random() * 2.8;
          if (isSky) {
            const theta = Math.random() * Math.PI * 2.0;
            const phi = (Math.random() - 0.5) * 1.9;
            w.targetDir = vNorm([Math.cos(phi) * Math.sin(theta), Math.sin(phi), -Math.cos(phi) * Math.cos(theta)]);
            activeGoalDir = w.targetDir;
          } else {
            const allowR = cfgAllowRoof();
            const maxWalls = allowR ? planes.length : Math.min(5, planes.length);
            const pick = Math.floor(Math.random() * maxWalls);
            w.targetPos = pickRandomPointOnWall(planes[pick]);
            activeGoalPos = w.targetPos;
          }
        }
      }

      // Direction désirée dans le plan tangent
      let desiredDir;
      if (isSky) {
        desiredDir = projectToPlane(activeGoalDir, w.u);
        const dl = Math.hypot(desiredDir[0], desiredDir[1], desiredDir[2]);
        desiredDir = dl > 1e-5 ? [desiredDir[0] / dl, desiredDir[1] / dl, desiredDir[2] / dl] : w.forward;
      } else {
        const toTarget = vSub(activeGoalPos, w.pos);
        const dTarget = Math.hypot(toTarget[0], toTarget[1], toTarget[2]);
        if (dTarget < wanderArriveDist && !w.goingToClick && clickMode !== "proche") {
          w.wanderTimer = 0.0;
        }
        desiredDir = projectToPlane(toTarget, w.normal);
        const dl = Math.hypot(desiredDir[0], desiredDir[1], desiredDir[2]);
        desiredDir = dl > 1e-5 ? [desiredDir[0] / dl, desiredDir[1] / dl, desiredDir[2] / dl] : w.forward;
      }

      // Évitement entre bébêtes (répulsion douce + passage latéral)
      const avoidOthersActive = Boolean(params.avoidOthers && allWalkers && allWalkers.length > 1);
      const selfAvoidRadius = getSelfAvoidRadius(effScale);
      let otherRepelDir = null;
      let otherMaxProx = 0.0;
      if (avoidOthersActive) {
        let rx = 0.0;
        let ry = 0.0;
        let rz = 0.0;
        forEachOtherBodySample(allWalkers, params, (ow, samplePos, sampleR) => {
          const reqDist = selfAvoidRadius + sampleR;
          const detectDist = reqDist * 2.05;
          const away = [
            w.pos[0] - samplePos[0],
            w.pos[1] - samplePos[1],
            w.pos[2] - samplePos[2]
          ];
          const dist = Math.hypot(away[0], away[1], away[2]);
          if (dist >= detectDist) return;

          let awayTang = projectToPlane(away, w.normal);
          const awayLen = Math.hypot(awayTang[0], awayTang[1], awayTang[2]);
          let awayDir;
          if (awayLen > 1e-4) {
            awayDir = [awayTang[0] / awayLen, awayTang[1] / awayLen, awayTang[2] / awayLen];
          } else {
            const ang = (w.idx > ow.idx ? 1.0 : -1.0) * 1.5708;
            awayDir = vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, ang), w.normal));
          }

          const prox = clamp((detectDist - dist) / Math.max(1e-4, detectDist - reqDist * 0.7), 0.0, 2.0);
          if (prox > otherMaxProx) otherMaxProx = prox;
          const weight = prox * prox;

          // Légère déviation latérale cohérente (règle de la main droite) pour éviter les face-à-face
          const headOn = -vDot(w.forward, awayDir);
          const sideVec = vNorm(vCross(w.normal, awayDir));
          const sideBias = headOn > 0.2 ? 0.55 * headOn : 0.15;

          rx += (awayDir[0] + sideVec[0] * sideBias) * weight;
          ry += (awayDir[1] + sideVec[1] * sideBias) * weight;
          rz += (awayDir[2] + sideVec[2] * sideBias) * weight;
        });

        const rLen = Math.hypot(rx, ry, rz);
        if (rLen > 1e-4) {
          otherRepelDir = [rx / rLen, ry / rLen, rz / rLen];
          const blend = otherMaxProx >= 0.85 ? 0.96 : clamp(otherMaxProx * 0.85, 0.0, 0.92);
          const mixed = [
            desiredDir[0] * (1.0 - blend) + otherRepelDir[0] * blend,
            desiredDir[1] * (1.0 - blend) + otherRepelDir[1] * blend,
            desiredDir[2] * (1.0 - blend) + otherRepelDir[2] * blend
          ];
          const mLen = Math.hypot(mixed[0], mixed[1], mixed[2]);
          desiredDir = mLen > 1e-4 ? [mixed[0] / mLen, mixed[1] / mLen, mixed[2] / mLen] : otherRepelDir;
        }
      }

      // Évitement du Pass Collider (3 palpeurs : centre, avant-gauche, avant-droite)
      const avoidActive = Boolean(params.avoidColliders && collider && collider.hasAnyCollider());
      const inColNow = avoidActive && collider.samplePoint(isSky, w.pos, w.wallIdx, w.u, cfg.yawDeg);
      let colliderAvoidTriggered = false;
      if (avoidActive && !inColNow) {
        const probeDist = Math.max(0.08, 0.18 * effScale);
        const dirCenter = w.forward;
        const dirLeft = vNorm(rotateAroundAxis(w.forward, w.normal, 0.66));
        const dirRight = vNorm(rotateAroundAxis(w.forward, w.normal, -0.66));
        const pC = stepSurfaceMove(dirCenter, probeDist, cfg, isSky);
        const hitC = collider.samplePoint(isSky, pC.pos, pC.wallIdx, pC.u, cfg.yawDeg);
        if (hitC) {
          colliderAvoidTriggered = true;
          const pL = stepSurfaceMove(dirLeft, probeDist, cfg, isSky);
          const pR = stepSurfaceMove(dirRight, probeDist, cfg, isSky);
          const hitL = collider.samplePoint(isSky, pL.pos, pL.wallIdx, pL.u, cfg.yawDeg);
          const hitR = collider.samplePoint(isSky, pR.pos, pR.wallIdx, pR.u, cfg.yawDeg);
          let avoidAng = 0.0;
          if (!hitL && hitR) {
            avoidAng = 1.31; // +75°
          } else if (hitL && !hitR) {
            avoidAng = -1.31; // -75°
          } else if (!hitL && !hitR) {
            avoidAng = (w.idx % 2 === 0 ? 1.31 : -1.31);
          } else {
            avoidAng = (w.idx % 2 === 0 ? 2.35 : -2.35); // ±135°
            w.wanderTimer = 0.0;
          }
          desiredDir = vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, avoidAng), w.normal));
        }
      }

      // Virage doux autour de la normale (limité par le rayon de braquage minimal)
      let turnRate = (w.goingToClick || (clickMode === "proche" && clickAnchor && clickAnchor.active)) ? 4.2 : 3.2;
      if (otherRepelDir) {
        turnRate = Math.max(turnRate, 4.5 + Math.min(otherMaxProx, 1.5) * 2.2);
      }
      if (minTurnRadius > 1e-4) {
        const urgentAvoid = colliderAvoidTriggered || otherMaxProx > 0.75;
        const effMinRadius = urgentAvoid ? (minTurnRadius * 0.72) : minTurnRadius;
        const linSpeed = speed * kHead;
        const maxTurnFromRadius = linSpeed / Math.max(0.02, effMinRadius);
        turnRate = Math.min(turnRate, maxTurnFromRadius);
      }
      const sinAng = vDot(vCross(w.forward, desiredDir), w.normal);
      const cosAng = clamp(vDot(w.forward, desiredDir), -1.0, 1.0);
      const angDiff = Math.atan2(sinAng, cosAng);
      const maxTurn = turnRate * dt;
      const dAng = clamp(angDiff, -maxTurn, maxTurn);
      w.forward = vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, dAng), w.normal));
      w.right = vNorm(vCross(w.forward, w.normal));

      // 2. Avancée le long de la surface (avec glissement tangentiel si collision collider ou autre bébête)
      let stepDist = speed * dt * kHead;
      const currOtherClear = avoidOthersActive ? evalOtherClearance(w.pos, selfAvoidRadius, allWalkers, params) : Infinity;

      function isMoveBlocked(cand) {
        if (avoidActive && !inColNow && collider.samplePoint(isSky, cand.pos, cand.wallIdx, cand.u, cfg.yawDeg)) {
          return true;
        }
        if (avoidOthersActive) {
          const nextClear = evalOtherClearance(cand.pos, selfAvoidRadius, allWalkers, params);
          if (nextClear < 0.0 && nextClear <= currOtherClear + 1e-4) {
            return true;
          }
        }
        return false;
      }

      let res = stepSurfaceMove(w.forward, stepDist, cfg, isSky);
      if (isMoveBlocked(res)) {
        const slideSign = (w.idx % 2 === 0) ? 1.0 : -1.0;
        const candidates = [];
        if (otherRepelDir) {
          candidates.push(otherRepelDir);
        }
        candidates.push(
          vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, 1.047 * slideSign), w.normal)),
          vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, -1.047 * slideSign), w.normal)),
          vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, 1.832 * slideSign), w.normal)),
          vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, -1.832 * slideSign), w.normal))
        );

        let found = null;
        for (let ci = 0; ci < candidates.length; ci++) {
          const candRes = stepSurfaceMove(candidates[ci], stepDist, cfg, isSky);
          if (!isMoveBlocked(candRes)) {
            found = candRes;
            break;
          }
        }

        if (found) {
          res = found;
        } else {
          // Bloqué : pivoter sur place sans avancer dans l'obstacle / l'autre bébête
          stepDist = 0.0;
          const pivotSign = otherRepelDir
            ? (vDot(vCross(w.forward, otherRepelDir), w.normal) >= 0.0 ? 1.0 : -1.0)
            : slideSign;
          w.forward = vNorm(projectToPlane(rotateAroundAxis(w.forward, w.normal, pivotSign * turnRate * 3.0 * dt), w.normal));
          w.right = vNorm(vCross(w.forward, w.normal));
          res = null;
        }
      }

      if (res) {
        if (isSky) w.u = res.u;
        else w.wallIdx = res.wallIdx;
        w.pos = res.pos;
        w.normal = res.normal;
        w.forward = res.forward;
        w.right = vNorm(vCross(w.forward, w.normal));
      }

      w.distAccum += stepDist;
      w.phase += dt * (4.2 + speed * 4.0) * (0.6 + undul * 0.4);

      const lastTrail = w.trail[w.trail.length - 1];
      const minSpacing = Math.max(0.005, 0.010 * effScale);
      if (!lastTrail || (w.distAccum - lastTrail.s) >= minSpacing) {
        w.trail.push({
          pos: w.pos.slice(),
          normal: w.normal.slice(),
          right: w.right.slice(),
          u: w.u.slice(),
          wallIdx: isSky ? 0 : w.wallIdx,
          s: w.distAccum
        });
        if (w.trail.length > TRAIL_MAX) {
          w.trail.shift();
        }
      }

      // 3. Colonne vertébrale
      w.spine[0].scaleK = kHead;
      updateSpineFromTrail(effScale, w.phase, undul);

      // 4. Pattes IK
      const cDef = CREATURE_DEFS[w.creatureType] || CREATURE_DEFS.lizard;
      const stepDur = clamp(0.14 / Math.max(0.35, speed * 1.15), 0.06, 0.28);
      const isSingleGait = cDef.gait === "single";

      let anyMoving = false;
      let pair0Moving = false;
      let pair1Moving = false;
      for (let i = 0; i < w.legs.length; i++) {
        if (w.legs[i].stepping) {
          anyMoving = true;
          if (w.legs[i].def.pair === 0) pair0Moving = true;
          else pair1Moving = true;
        }
      }

      // Pour le mode single (Geko / Tripod), on identifie la patte la plus en retard
      let bestSingleIdx = -1;
      let bestSingleErr = 0.0;
      const ideals = new Array(w.legs.length);
      for (let i = 0; i < w.legs.length; i++) {
        const leg = w.legs[i];
        const ideal = computeIdealFoot(leg, size, 0.040 * stepScale);
        ideals[i] = ideal;
        if (!leg.stepping) {
          const err = Math.hypot(
            ideal.pos[0] - leg.footPos[0],
            ideal.pos[1] - leg.footPos[1],
            ideal.pos[2] - leg.footPos[2]
          );
          if (err > bestSingleErr) {
            bestSingleErr = err;
            bestSingleIdx = i;
          }
        }
      }

      for (let i = 0; i < w.legs.length; i++) {
        const leg = w.legs[i];
        const hip = w.spine[leg.def.spineIdx];
        const kSeg = hip.scaleK * size;
        const reachThresh = 0.048 * kSeg * stepScale;
        const stepHeight = 0.024 * kSeg * stepScale;
        const maxReach = (leg.def.upper + leg.def.lower) * kSeg * 0.94;
        const ideal = ideals[i];

        if (leg.stepping) {
          if (leg.stepT < 0.6) {
            leg.targetPos = ideal.pos.slice();
            leg.targetNormal = ideal.normal.slice();
            leg.targetWallIdx = ideal.wallIdx;
          }
          leg.stepT += dt / stepDur;
          if (leg.stepT >= 1.0) {
            leg.stepping = false;
            leg.stepT = 1.0;
            leg.footPos = leg.targetPos.slice();
            leg.footNormal = leg.targetNormal.slice();
            leg.footWallIdx = leg.targetWallIdx;
            leg.dispPos = leg.footPos.slice();
            leg.dispNormal = leg.footNormal.slice();
          } else {
            const s = leg.stepT * leg.stepT * (3.0 - 2.0 * leg.stepT);
            const lift = Math.sin(leg.stepT * Math.PI) * stepHeight;
            const nBlend = vNorm([
              leg.startNormal[0] + (leg.targetNormal[0] - leg.startNormal[0]) * s,
              leg.startNormal[1] + (leg.targetNormal[1] - leg.startNormal[1]) * s,
              leg.startNormal[2] + (leg.targetNormal[2] - leg.startNormal[2]) * s
            ]);
            leg.dispNormal = nBlend;
            leg.dispPos = [
              leg.startPos[0] + (leg.targetPos[0] - leg.startPos[0]) * s + nBlend[0] * lift,
              leg.startPos[1] + (leg.targetPos[1] - leg.startPos[1]) * s + nBlend[1] * lift,
              leg.startPos[2] + (leg.targetPos[2] - leg.startPos[2]) * s + nBlend[2] * lift
            ];
          }
        } else {
          const err = Math.hypot(
            ideal.pos[0] - leg.footPos[0],
            ideal.pos[1] - leg.footPos[1],
            ideal.pos[2] - leg.footPos[2]
          );
          const oppBusy = isSingleGait
            ? (anyMoving || i !== bestSingleIdx)
            : (leg.def.pair === 0 ? pair1Moving : pair0Moving);
          if (err > maxReach * 1.55) {
            leg.footPos = ideal.pos.slice();
            leg.footNormal = ideal.normal.slice();
            leg.footWallIdx = ideal.wallIdx;
          } else if (err > reachThresh * 1.75 || (err > reachThresh && !oppBusy)) {
            leg.stepping = true;
            leg.stepT = 0.0;
            leg.startPos = leg.footPos.slice();
            leg.startNormal = leg.footNormal.slice();
            leg.targetPos = ideal.pos.slice();
            leg.targetNormal = ideal.normal.slice();
            leg.targetWallIdx = ideal.wallIdx;
            anyMoving = true;
            if (leg.def.pair === 0) pair0Moving = true;
            else pair1Moving = true;
          }
          leg.dispPos = leg.footPos.slice();
          leg.dispNormal = leg.footNormal.slice();
        }

        solveLegIK(leg, size);
      }

      return kHead;
    }

    buildLimbsForType("lizard");
    resetPose({ size: 1.0, count: 1, undulation: 1.0 });

    return {
      w,
      step,
      resetPose,
      rescaleInPlace,
      configureCreatureType,
      getScaleKAt
    };
  }

  // --- Construction de la géométrie triangle-list RGBA (ordre peintre) ---
  function MeshEmitter(maxVerts) {
    const base = G.MeshEmitter(maxVerts);
    const { pos, col, reset, tri, quad, emitSegmentRibbon, emitDisk, emitRing, emitClickFeedback, getCount } = base;

    function emitLegsSet(w, size, style) {
      const spine = w.spine;
      const rgb = style.baseRgb;
      const darkR = style.darkRgb[0];
      const darkG = style.darkRgb[1];
      const darkB = style.darkRgb[2];
      const baseR = rgb[0];
      const baseG = rgb[1];
      const baseB = rgb[2];
      const crestR = style.crestRgb[0];
      const crestG = style.crestRgb[1];
      const crestB = style.crestRgb[2];

      // Ombres sous les pieds
      for (let i = 0; i < w.legs.length; i++) {
        const leg = w.legs[i];
        const hip = spine[leg.def.spineIdx];
        const kSeg = hip.scaleK * size;
        const fRadius = (leg.stepping ? 0.011 : 0.015) * kSeg;
        const n = leg.dispNormal;
        const fRef = projectToPlane(vSub(leg.dispPos, leg.kneePos), n);
        const f = Math.hypot(fRef[0], fRef[1], fRef[2]) > 1e-5 ? vNorm(fRef) : vNorm(projectToPlane(vCross(n, hip.right), n));
        const r = vNorm(vCross(f, n));
        const c = vAddScaled(leg.dispPos, n, 0.0015 * kSeg);
        emitDisk(c, n, r, f, fRadius, fRadius, 6, 0, 0, 0, leg.stepping ? 0.16 : 0.25);
      }

      // Pattes IK
      for (let i = 0; i < w.legs.length; i++) {
        const leg = w.legs[i];
        const hip = spine[leg.def.spineIdx];
        const kSeg = hip.scaleK * size;
        const hipPos = leg.shoulderPos;
        const kneePos = leg.kneePos;
        const footPos = leg.footRenderPos;
        const legNorm = vNorm([
          hip.normal[0] + leg.dispNormal[0],
          hip.normal[1] + leg.dispNormal[1],
          hip.normal[2] + leg.dispNormal[2]
        ]);

        const wScale = style.limbWidthScale || 1.0;
        const limbW1 = 0.0115 * kSeg * wScale;
        const limbW2 = 0.0085 * kSeg * wScale;
        const limbW3 = 0.0060 * kSeg * wScale;

        const dirUpper = vSub(kneePos, hipPos);
        const sideUCand = vCross(dirUpper, hip.normal);
        const sideU = Math.hypot(sideUCand[0], sideUCand[1], sideUCand[2]) > 1e-5
          ? vNorm(sideUCand)
          : vNorm(projectToPlane(hip.right, hip.normal));

        const dirLower = vSub(footPos, kneePos);
        const sideLCand = vCross(dirLower, leg.dispNormal);
        let sideL = Math.hypot(sideLCand[0], sideLCand[1], sideLCand[2]) > 1e-5
          ? vNorm(sideLCand)
          : sideU.slice();
        if (vDot(sideU, sideL) < 0.0) {
          sideL = [-sideL[0], -sideL[1], -sideL[2]];
        }

        const kneeSum = [sideU[0] + sideL[0], sideU[1] + sideL[1], sideU[2] + sideL[2]];
        const sideK = Math.hypot(kneeSum[0], kneeSum[1], kneeSum[2]) > 1e-5 ? vNorm(kneeSum) : sideU;

        const useRedStep = Boolean(style.redWhenStepping && leg.stepping);
        const uR = useRedStep ? 0.96 : darkR;
        const uG = useRedStep ? 0.34 : darkG;
        const uB = useRedStep ? 0.34 : darkB;
        const lR = useRedStep ? 1.00 : baseR;
        const lG = useRedStep ? 0.42 : baseG;
        const lB = useRedStep ? 0.42 : baseB;

        const hL = vAddScaled(hipPos, sideU, -limbW1);
        const hR = vAddScaled(hipPos, sideU, limbW1);
        const kL = vAddScaled(kneePos, sideK, -limbW2);
        const kR = vAddScaled(kneePos, sideK, limbW2);
        quad(hL, hR, kR, kL, uR, uG, uB, 0.98);

        const fL = vAddScaled(footPos, sideL, -limbW3);
        const fR = vAddScaled(footPos, sideL, limbW3);
        quad(kL, kR, fR, fL, lR, lG, lB, 0.98);

        // Articulation genou
        const jDir = vNorm(projectToPlane(dirUpper, legNorm));
        const jSide = vNorm(vCross(jDir, legNorm));
        const jR = limbW2 * (style.redJoints ? 1.45 : 1.15);
        const jCol = style.redJoints ? [0.85, 0.25, 0.25] : [lR * 0.85, lG * 0.85, lB * 0.85];
        emitDisk(kneePos, legNorm, jSide, jDir, jR, jR, 6, jCol[0], jCol[1], jCol[2], 0.98);

        // Pied (rond ou griffes)
        const fProj = projectToPlane(dirLower, leg.dispNormal);
        const fDir = Math.hypot(fProj[0], fProj[1], fProj[2]) > 1e-5
          ? vNorm(fProj)
          : vNorm(projectToPlane(vCross(leg.dispNormal, hip.right), leg.dispNormal));
        const fSide = vNorm(vCross(fDir, leg.dispNormal));
        if (style.roundFoot) {
          const fCol = style.redJoints ? [0.85, 0.25, 0.25] : [crestR, crestG, crestB];
          emitDisk(footPos, leg.dispNormal, fSide, fDir, limbW2 * 1.35, limbW2 * 1.35, 6, fCol[0], fCol[1], fCol[2], 0.98);
        } else {
          const pawLen = 0.016 * kSeg;
          const pawW = 0.013 * kSeg;
          const pTip = vAddScaled(footPos, fDir, pawLen);
          const pL = vAddScaled(vAddScaled(footPos, fDir, pawLen * 0.35), fSide, -pawW);
          const pR = vAddScaled(vAddScaled(footPos, fDir, pawLen * 0.35), fSide, pawW);
          tri(footPos, pL, pTip, crestR, crestG, crestB, 0.98);
          tri(footPos, pTip, pR, crestR, crestG, crestB, 0.98);
        }
      }
    }

    function emitLizard(w, size, baseRgb, darkRgb, crestRgb) {
      const spine = w.spine;
      const baseR = baseRgb[0], baseG = baseRgb[1], baseB = baseRgb[2];
      const darkR = darkRgb[0], darkG = darkRgb[1], darkB = darkRgb[2];
      const crestR = crestRgb[0], crestG = crestRgb[1], crestB = crestRgb[2];

      for (let i = 0; i < SPINE_COUNT - 1; i++) {
        const s0 = spine[i];
        const s1 = spine[i + 1];
        const w0 = SPINE_WIDTHS[i] * size * s0.scaleK * 1.22;
        const w1 = SPINE_WIDTHS[i + 1] * size * s1.scaleK * 1.22;
        emitSegmentRibbon(
          s0.pos, s0.normal, [s0.right[0] * w0, s0.right[1] * w0, s0.right[2] * w0],
          s1.pos, s1.normal, [s1.right[0] * w1, s1.right[1] * w1, s1.right[2] * w1],
          0.0, 0.0, 0.0, 0.28, 0.002 * size * s0.scaleK
        );
      }

      emitLegsSet(w, size, {
        baseRgb,
        darkRgb,
        crestRgb,
        limbWidthScale: 1.0,
        redWhenStepping: false,
        redJoints: false,
        roundFoot: false
      });

      for (let i = 0; i < SPINE_COUNT - 1; i++) {
        const s0 = spine[i];
        const s1 = spine[i + 1];
        const k0 = size * s0.scaleK;
        const k1 = size * s1.scaleK;
        const w0 = SPINE_WIDTHS[i] * k0;
        const w1 = SPINE_WIDTHS[i + 1] * k1;
        const h0 = SPINE_HEIGHTS[i] * k0;
        const h1 = SPINE_HEIGHTS[i + 1] * k1;
        const lift0 = 0.004 * k0;
        const lift1 = 0.004 * k1;

        const l0 = [s0.pos[0] - s0.right[0] * w0 + s0.normal[0] * lift0, s0.pos[1] - s0.right[1] * w0 + s0.normal[1] * lift0, s0.pos[2] - s0.right[2] * w0 + s0.normal[2] * lift0];
        const r0 = [s0.pos[0] + s0.right[0] * w0 + s0.normal[0] * lift0, s0.pos[1] + s0.right[1] * w0 + s0.normal[1] * lift0, s0.pos[2] + s0.right[2] * w0 + s0.normal[2] * lift0];
        const c0 = [s0.pos[0] + s0.normal[0] * (h0 + lift0), s0.pos[1] + s0.normal[1] * (h0 + lift0), s0.pos[2] + s0.normal[2] * (h0 + lift0)];

        const l1 = [s1.pos[0] - s1.right[0] * w1 + s1.normal[0] * lift1, s1.pos[1] - s1.right[1] * w1 + s1.normal[1] * lift1, s1.pos[2] - s1.right[2] * w1 + s1.normal[2] * lift1];
        const r1 = [s1.pos[0] + s1.right[0] * w1 + s1.normal[0] * lift1, s1.pos[1] + s1.right[1] * w1 + s1.normal[1] * lift1, s1.pos[2] + s1.right[2] * w1 + s1.normal[2] * lift1];
        const c1 = [s1.pos[0] + s1.normal[0] * (h1 + lift1), s1.pos[1] + s1.normal[1] * (h1 + lift1), s1.pos[2] + s1.normal[2] * (h1 + lift1)];

        const stripe = (i % 2 === 0) ? 1.0 : 0.86;
        quad(l0, c0, c1, l1, baseR * stripe, baseG * stripe, baseB * stripe, 1.0);
        quad(c0, r0, r1, c1, darkR * stripe, darkG * stripe, darkB * stripe, 1.0);

        if (i >= 2 && i <= 9) {
          const fin0 = vAddScaled(c0, s0.normal, 0.008 * k0);
          const fin1 = vAddScaled(c1, s1.normal, 0.008 * k1);
          quad(c0, fin0, fin1, c1, crestR, crestG, crestB, 0.95);
        }
      }

      const head = spine[1];
      const snout = spine[0];
      const kh = size * head.scaleK;
      const eyeR = 0.0085 * kh;
      const eyeForward = vNorm(vSub(snout.pos, head.pos));
      for (let side = -1; side <= 1; side += 2) {
        const eCenter = [
          head.pos[0] + head.right[0] * (0.024 * side * kh) + head.normal[0] * (0.025 * kh) + eyeForward[0] * (0.008 * kh),
          head.pos[1] + head.right[1] * (0.024 * side * kh) + head.normal[1] * (0.025 * kh) + eyeForward[1] * (0.008 * kh),
          head.pos[2] + head.right[2] * (0.024 * side * kh) + head.normal[2] * (0.025 * kh) + eyeForward[2] * (0.008 * kh)
        ];
        emitDisk(eCenter, head.normal, head.right, eyeForward, eyeR, eyeR, 6, 0.98, 0.96, 0.85, 1.0);
        const pCenter = vAddScaled(eCenter, head.normal, 0.003 * kh);
        emitDisk(pCenter, head.normal, head.right, eyeForward, eyeR * 0.52, eyeR * 0.52, 6, 0.05, 0.06, 0.08, 1.0);
      }
    }

    function emitGeko(w, size, baseRgb, darkRgb, crestRgb) {
      const head = w.spine[1];
      const k = size * head.scaleK;
      const fwd = vNorm(vCross(head.normal, head.right));
      const shadowPos = vAddScaled(head.pos, head.normal, 0.002 * k);
      emitDisk(shadowPos, head.normal, head.right, fwd, 0.062 * k, 0.042 * k, 14, 0, 0, 0, 0.25);

      emitLegsSet(w, size, {
        baseRgb: [0.92, 0.95, 0.94],
        darkRgb: [0.76, 0.82, 0.80],
        crestRgb,
        limbWidthScale: 0.95,
        redWhenStepping: true,
        redJoints: false,
        roundFoot: true
      });

      const bodyCenter = vAddScaled(head.pos, head.normal, 0.015 * k);
      emitDisk(bodyCenter, head.normal, head.right, fwd, 0.056 * k, 0.036 * k, 16, baseRgb[0], baseRgb[1], baseRgb[2], 1.0);
      const dorsalCenter = vAddScaled(bodyCenter, head.normal, 0.006 * k);
      emitDisk(dorsalCenter, head.normal, head.right, fwd, 0.040 * k, 0.022 * k, 12, crestRgb[0], crestRgb[1], crestRgb[2], 0.85);

      for (let side = -1; side <= 1; side += 2) {
        const ePos = [
          bodyCenter[0] + fwd[0] * (0.032 * k) + head.right[0] * (0.016 * side * k) + head.normal[0] * (0.009 * k),
          bodyCenter[1] + fwd[1] * (0.032 * k) + head.right[1] * (0.016 * side * k) + head.normal[1] * (0.009 * k),
          bodyCenter[2] + fwd[2] * (0.032 * k) + head.right[2] * (0.016 * side * k) + head.normal[2] * (0.009 * k)
        ];
        emitDisk(ePos, head.normal, head.right, fwd, 0.0085 * k, 0.0085 * k, 8, 0.04, 0.05, 0.06, 1.0);
      }
    }

    function emitTripod(w, size, baseRgb, darkRgb, crestRgb) {
      const head = w.spine[1];
      const k = size * head.scaleK;
      const fwd = vNorm(vCross(head.normal, head.right));
      const shadowPos = vAddScaled(head.pos, head.normal, 0.002 * k);
      emitDisk(shadowPos, head.normal, head.right, fwd, 0.066 * k, 0.066 * k, 14, 0, 0, 0, 0.25);

      emitLegsSet(w, size, {
        baseRgb: [0.46, 0.48, 0.54],
        darkRgb: [0.30, 0.32, 0.38],
        crestRgb,
        limbWidthScale: 1.05,
        redWhenStepping: false,
        redJoints: true,
        roundFoot: true
      });

      const eyeCenter = vAddScaled(head.pos, head.normal, 0.018 * k);
      const R = 0.056 * k;
      emitDisk(eyeCenter, head.normal, head.right, fwd, R, R, 16, 0.98, 0.98, 0.99, 1.0);
      emitRing(vAddScaled(eyeCenter, head.normal, 0.002 * k), head.normal, head.right, fwd, R * 0.90, R * 1.04, 16, 0.06, 0.07, 0.09, 1.0);

      // Iris + pupille orientés dans la direction d'avance
      const irisCenter = vAddScaled(vAddScaled(eyeCenter, fwd, 0.016 * k), head.normal, 0.004 * k);
      emitDisk(irisCenter, head.normal, head.right, fwd, R * 0.46, R * 0.46, 12, baseRgb[0], baseRgb[1], baseRgb[2], 1.0);
      const pupilCenter = vAddScaled(irisCenter, head.normal, 0.002 * k);
      emitDisk(pupilCenter, head.normal, head.right, fwd, R * 0.24, R * 0.24, 10, 0.04, 0.05, 0.07, 1.0);
      const glintCenter = [
        pupilCenter[0] - fwd[0] * (0.008 * k) - head.right[0] * (0.008 * k) + head.normal[0] * (0.002 * k),
        pupilCenter[1] - fwd[1] * (0.008 * k) - head.right[1] * (0.008 * k) + head.normal[1] * (0.002 * k),
        pupilCenter[2] - fwd[2] * (0.008 * k) - head.right[2] * (0.008 * k) + head.normal[2] * (0.002 * k)
      ];
      emitDisk(glintCenter, head.normal, head.right, fwd, R * 0.11, R * 0.11, 6, 1.0, 1.0, 1.0, 1.0);
    }

    function emitWalker(walkerObj, params) {
      const w = walkerObj.w;
      const wp = getWalkerEffectiveParams(w.idx, params);
      const size = wp.size;
      const baseRgb = varyRgb(hexToRgb01(params.color), wp.hueShift, wp.satShift, wp.lightShift);
      const darkRgb = [baseRgb[0] * 0.56, baseRgb[1] * 0.56, baseRgb[2] * 0.56];
      const crestRgb = [
        Math.min(1.0, baseRgb[0] * 1.25 + 0.14),
        Math.min(1.0, baseRgb[1] * 1.25 + 0.14),
        Math.min(1.0, baseRgb[2] * 1.25 + 0.14)
      ];

      switch (w.creatureType) {
        case "geko":
          emitGeko(w, size, baseRgb, darkRgb, crestRgb);
          break;
        case "tripod":
          emitTripod(w, size, baseRgb, darkRgb, crestRgb);
          break;
        case "walker":
          emitWalkerChar(w, size, baseRgb, darkRgb, crestRgb);
          break;
        default:
          emitLizard(w, size, baseRgb, darkRgb, crestRgb);
          break;
      }
    }

    return {
      pos,
      col,
      reset,
      emitWalker,
      emitClickFeedback,
      getCount
    };
  }

  function createUnifiedBebeteSystem(renderer, walls, collider, initialCfg) {
    const storageKey = "h2_bebete_params_v2";
    const slotId = "bebete";
    const cfg = initialCfg && typeof initialCfg === "object" ? initialCfg : {};
    const stored = cfg.userMode ? null : loadStored(storageKey);
    if (stored && stored._defaultsVer !== 3) {
      delete stored.count;
      delete stored.avoidOthers;
      delete stored.clickMode;
      delete stored.variation;
    }
    const params = Object.assign({}, DEFAULT_UNIFIED_PARAMS, cfg, stored);

    params.enabled = Boolean(cfg.enabled);
    params.support = params.support === "sky" ? "sky" : "scene";
    params.creatureType = CREATURE_TYPES.indexOf(String(params.creatureType)) >= 0
      ? String(params.creatureType)
      : DEFAULT_UNIFIED_PARAMS.creatureType;
    params.avoidColliders = Boolean(params.avoidColliders);
    params.avoidOthers = params.avoidOthers !== false;
    params.count = clamp(Math.round(Number(params.count) || DEFAULT_UNIFIED_PARAMS.count), 1, MAX_WALKERS);
    params.size = clamp(Number(params.size) || DEFAULT_UNIFIED_PARAMS.size, 0.3, 3.0);
    params.speed = clamp(Number(params.speed) || DEFAULT_UNIFIED_PARAMS.speed, 0.1, 2.5);
    params.stepScale = clamp(Number(params.stepScale) || DEFAULT_UNIFIED_PARAMS.stepScale, 0.5, 2.0);
    params.undulation = clamp(
      Number.isFinite(Number(params.undulation)) ? Number(params.undulation) : DEFAULT_UNIFIED_PARAMS.undulation,
      0.0,
      2.0
    );
    params.turnRadius = clamp(
      Number.isFinite(Number(params.turnRadius)) ? Number(params.turnRadius) : DEFAULT_UNIFIED_PARAMS.turnRadius,
      0.0,
      2.0
    );
    params.variation = clamp(
      Number.isFinite(Number(params.variation)) ? Number(params.variation) : DEFAULT_UNIFIED_PARAMS.variation,
      0.0,
      1.0
    );
    params.color = typeof params.color === "string" && /^#[0-9a-fA-F]{6}$/.test(params.color.trim())
      ? params.color.trim()
      : DEFAULT_UNIFIED_PARAMS.color;
    params.clickMode = (params.clickMode === "proche" || params.clickMode === "autonome") ? params.clickMode : "libre";
    params.renderStyle = (params.renderStyle === "fill" || params.renderStyle === "cutout" || params.renderStyle === "doodle") ? params.renderStyle : "inherit";
    params.showClickFeedback = params.showClickFeedback !== false;
    params.persistFeedback = Boolean(params.persistFeedback);
    const comp = String(params.compensation || "simple");
    params.compensation = (comp === "exact" || comp === "sans") ? comp : "simple";

    const planes = buildRoomPlanes(walls);
    const emitter = MeshEmitter(MAX_WALKERS * MAX_VERTS_PER_WALKER + FEEDBACK_MAX_VERTS);
    const walkers = [];
    let wasEnabled = false;
    let lastHeadScaleK = 1.0;
    let lastDistWall = AVG_WALL_DISTANCE;

    function isSkyMode() {
      return params.support === "sky";
    }

    function currentLayer() {
      return isSkyMode() ? "sky" : "scene";
    }

    const clickAnchor = {
      active: false,
      pos: [0, 0, -1],
      normal: [0, 0, 1],
      wallIdx: 0,
      u: [0, 0, -1],
      age: 0.0
    };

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

    function ensureWalkerCount(targetCount) {
      while (walkers.length < targetCount) {
        const wk = createWalker(isSkyMode, walkers.length, planes, getSkyConfig, collider);
        wk.configureCreatureType(params.creatureType, params);
        wk.resetPose(params);
        walkers.push(wk);
      }
      if (walkers.length > targetCount) {
        walkers.length = targetCount;
      }
    }

    ensureWalkerCount(params.count);

    function flushEmpty(layerOverride) {
      if (!renderer) return;
      if (typeof renderer.removeSlot === "function") {
        renderer.removeSlot(slotId);
      } else if (typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(slotId, null, null, 0, layerOverride || currentLayer());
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
      ensureWalkerCount(params.count);

      if (clickAnchor.active) {
        clickAnchor.age += dt;
      }
      if (clickAnchor.forceTimer > 0) {
        clickAnchor.forceTimer = Math.max(0, clickAnchor.forceTimer - dt);
      }
      const stepParams = (clickAnchor.forceTimer > 0 && params.clickMode === "autonome")
        ? Object.assign({}, params, { clickMode: "proche" })
        : params;

      emitter.reset();
      if (typeof emitter.setStyle === "function") emitter.setStyle(params.renderStyle || "inherit");
      for (let i = 0; i < walkers.length; i++) {
        const k = walkers[i].step(dt, stepParams, clickAnchor, walkers);
        if (i === 0) {
          lastHeadScaleK = k;
          const scfg = getSkyConfig();
          lastDistWall = scfg.walkRadius / Math.max(0.01, k);
        }
        emitter.emitWalker(walkers[i], params);
      }

      if (walkers.length > 0) {
        emitter.emitClickFeedback(clickAnchor, params, walkers[0].getScaleKAt);
      }

      if (renderer && typeof renderer.setDynamicMesh === "function") {
        renderer.setDynamicMesh(slotId, emitter.pos, emitter.col, emitter.getCount(), currentLayer());
      }
    }

    function applyRayTarget(origin, rawDir, opts) {
      if (!params.enabled || !rawDir) return;
      const o = opts || {};
      const dir = (o.mode === "repousser") ? [-rawDir[0], -rawDir[1], -rawDir[2]] : rawDir;
      const scfg = getSkyConfig();
      if (o.force && params.clickMode === "autonome") {
        clickAnchor.forceTimer = 2.6;
      }
      if (isSkyMode()) {
        const localDir = worldDirToSkyLocal(dir, scfg.yawDeg);
        clickAnchor.active = true;
        clickAnchor.age = 0.0;
        clickAnchor.u = localDir.slice();
        clickAnchor.pos = [
          localDir[0] * scfg.walkRadius,
          localDir[1] * scfg.walkRadius,
          localDir[2] * scfg.walkRadius
        ];
        clickAnchor.normal = [-localDir[0], -localDir[1], -localDir[2]];
        clickAnchor.wallIdx = 0;

        for (let i = 0; i < walkers.length; i++) {
          walkers[i].w.goingToClick = true;
          walkers[i].w.clickArriveTimer = 0.0;
          walkers[i].w.clickTargetDir = localDir.slice();
        }
      } else {
        const hit = rayRoomDistance(origin, dir, planes);
        if (hit.hit) {
          const pt = clampInsidePlanes(hit.point, planes);
          clickAnchor.active = true;
          clickAnchor.age = 0.0;
          clickAnchor.pos = pt.slice();
          clickAnchor.normal = planes[hit.wallIdx].normal.slice();
          clickAnchor.wallIdx = hit.wallIdx;

          for (let i = 0; i < walkers.length; i++) {
            walkers[i].w.goingToClick = true;
            walkers[i].w.clickArriveTimer = 0.0;
            walkers[i].w.clickTargetPos = pt.slice();
          }
        }
      }
    }

    function pointToTarget(clientX, clientY, canvas, camera) {
      if (!params.enabled || params.clickMode === "autonome") return;
      const ray = G.rayFromClient(clientX, clientY, canvas, camera);
      if (!ray) return;
      applyRayTarget(ray.origin, ray.dir, null);
    }

    function setWorldTarget(pos3D, opts) {
      if (!params.enabled) return;
      const o = opts || {};
      const origin = [0, 0.6, 0];
      let dir = o.dir3D;
      if (!dir && Array.isArray(pos3D)) {
        const dx = pos3D[0] - origin[0];
        const dy = pos3D[1] - origin[1];
        const dz = pos3D[2] - origin[2];
        const len = Math.hypot(dx, dy, dz) || 1.0;
        dir = [dx / len, dy / len, dz / len];
      }
      if (!dir) return;
      applyRayTarget(origin, dir, o);
    }

    function persist() {
      saveStored(storageKey, Object.assign({}, params, { _defaultsVer: 3, _clickModeDefaultVer: 2 }));
    }

    return {
      params,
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
            for (let i = 0; i < walkers.length; i++) {
              walkers[i].resetPose(params);
            }
          }
        } else if (key === "creatureType") {
          const t = String(value || "lizard");
          if (CREATURE_TYPES.indexOf(t) >= 0) {
            params.creatureType = t;
            for (let i = 0; i < walkers.length; i++) {
              walkers[i].configureCreatureType(t, params);
            }
          }
        } else if (key === "avoidColliders") {
          params.avoidColliders = Boolean(value);
        } else if (key === "avoidOthers") {
          params.avoidOthers = Boolean(value);
        } else if (key === "count") {
          params.count = clamp(Math.round(Number(value) || 1), 1, MAX_WALKERS);
          ensureWalkerCount(params.count);
        } else if (key === "size") {
          params.size = clamp(Number(value) || 1.0, 0.3, 3.0);
          for (let i = 0; i < walkers.length; i++) {
            walkers[i].rescaleInPlace(params);
          }
        } else if (key === "speed") {
          params.speed = clamp(Number(value) || 0.65, 0.1, 2.5);
        } else if (key === "stepScale") {
          params.stepScale = clamp(Number(value) || 1.0, 0.5, 2.0);
        } else if (key === "undulation") {
          params.undulation = clamp(Number(value), 0.0, 2.0);
        } else if (key === "turnRadius") {
          params.turnRadius = clamp(
            Number.isFinite(Number(value)) ? Number(value) : DEFAULT_UNIFIED_PARAMS.turnRadius,
            0.0,
            2.0
          );
        } else if (key === "variation") {
          params.variation = clamp(Number.isFinite(Number(value)) ? Number(value) : 0.0, 0.0, 1.0);
          for (let i = 0; i < walkers.length; i++) {
            walkers[i].rescaleInPlace(params);
          }
        } else if (key === "color") {
          const s = String(value || "").trim();
          if (/^#[0-9a-fA-F]{6}$/.test(s)) params.color = s;
        } else if (key === "clickMode") {
          const m = String(value || "libre");
          params.clickMode = (m === "proche" || m === "autonome") ? m : "libre";
          if (params.clickMode === "autonome") {
            for (let i = 0; i < walkers.length; i++) {
              walkers[i].w.goingToClick = false;
            }
          }
        } else if (key === "showClickFeedback") {
          params.showClickFeedback = Boolean(value);
        } else if (key === "renderStyle") {
          const rs = String(value || "inherit");
          params.renderStyle = (rs === "fill" || rs === "cutout" || rs === "doodle") ? rs : "inherit";
        } else if (key === "persistFeedback") {
          params.persistFeedback = Boolean(value);
        } else if (key === "compensation") {
          const c = String(value || "simple");
          params.compensation = (c === "exact" || c === "sans") ? c : "simple";
          for (let i = 0; i < walkers.length; i++) {
            walkers[i].rescaleInPlace(params);
          }
        }
        persist();
      },
      recenter() {
        clickAnchor.active = false;
        for (let i = 0; i < walkers.length; i++) {
          walkers[i].resetPose(params);
        }
      },
      reset() {
        const wasOn = params.enabled;
        const prevLayer = currentLayer();
        Object.assign(params, DEFAULT_UNIFIED_PARAMS);
        params.enabled = wasOn;
        if (prevLayer !== currentLayer()) {
          flushEmpty(prevLayer);
        }
        clickAnchor.active = false;
        ensureWalkerCount(params.count);
        for (let i = 0; i < walkers.length; i++) {
          walkers[i].configureCreatureType(params.creatureType, params);
          walkers[i].resetPose(params);
        }
        persist();
      },
      step,
      setWorldTarget,
      onPointerDown(clientX, clientY, canvas, camera) {
        pointToTarget(clientX, clientY, canvas, camera);
      },
      onPointerMove(clientX, clientY, canvas, camera) {
        pointToTarget(clientX, clientY, canvas, camera);
      },
      onPointerUp() {},
      getEffectiveScaleInfo() {
        return {
          mode: isSkyMode() ? params.compensation : "walls",
          factor: lastHeadScaleK,
          wallDistance: lastDistWall
        };
      }
    };
  }

  window.createH2Bebete = createUnifiedBebeteSystem;
  window.createH2BebeteScene = function createH2BebeteScene(renderer, walls, initialCfg) {
    return createUnifiedBebeteSystem(renderer, walls, null, Object.assign({ support: "scene" }, initialCfg || {}));
  };
  window.createH2BebeteSky = function createH2BebeteSky(renderer, walls, initialCfg) {
    return createUnifiedBebeteSystem(renderer, walls, null, Object.assign({ support: "sky" }, initialCfg || {}));
  };
})();
