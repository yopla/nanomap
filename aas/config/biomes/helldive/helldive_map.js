// Générateur de terrain, hub (petit cratère de volcan + télescope) et carte procédurale de mission
// avec trous (crevasses volcaniques) et blocs rocheux tactiques façon Helldivers 1.
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});

  const HUB_RADIUS = 385;
  const TELESCOPE_POS = { x: 185, y: -145, r: 30 };

  // Sprites de dégradés pré-rendus (évite createLinearGradient/createRadialGradient à chaque frame)
  let _lavaPitStrip = null;
  let _fireZoneSprite = null;
  let _arkBeamStrip = null;
  const _beaconStripCache = new Map();

  function getLavaPitStrip() {
    if (_lavaPitStrip || typeof document === "undefined") return _lavaPitStrip;
    const cv = document.createElement("canvas");
    cv.width = 1; cv.height = 64;
    const g = cv.getContext("2d");
    if (!g) return null;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "rgba(18, 6, 10, 0.95)");
    grad.addColorStop(0.58, "rgba(180, 40, 12, 0.72)");
    grad.addColorStop(1, "rgba(255, 120, 20, 0.90)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1, 64);
    _lavaPitStrip = cv;
    return cv;
  }

  function getFireZoneSprite() {
    if (_fireZoneSprite || typeof document === "undefined") return _fireZoneSprite;
    const sz = 96, half = sz * 0.5;
    const cv = document.createElement("canvas");
    cv.width = sz; cv.height = sz;
    const g = cv.getContext("2d");
    if (!g) return null;
    const gr = g.createRadialGradient(half, half, 2, half, half, half);
    gr.addColorStop(0, "rgba(255, 220, 80, 0.60)");
    gr.addColorStop(0.6, "rgba(251, 86, 7, 0.48)");
    gr.addColorStop(1, "rgba(251, 86, 7, 0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, sz, sz);
    _fireZoneSprite = cv;
    return cv;
  }

  function getArkBeamStrip() {
    if (_arkBeamStrip || typeof document === "undefined") return _arkBeamStrip;
    const cv = document.createElement("canvas");
    cv.width = 1; cv.height = 64;
    const g = cv.getContext("2d");
    if (!g) return null;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "rgba(56, 224, 209, 0)");
    grad.addColorStop(0.6, "rgba(56, 224, 209, 0.65)");
    grad.addColorStop(1, "rgba(255, 224, 102, 0.75)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1, 64);
    _arkBeamStrip = cv;
    return cv;
  }

  function getBeaconStrip(color) {
    const key = String(color || "#ff4d6d");
    if (_beaconStripCache.has(key)) return _beaconStripCache.get(key);
    if (typeof document === "undefined") return null;
    const cv = document.createElement("canvas");
    cv.width = 1; cv.height = 64;
    const g = cv.getContext("2d");
    if (!g) return null;
    const grad = g.createLinearGradient(0, 0, 0, 64);
    grad.addColorStop(0, "rgba(255,255,255,0)");
    grad.addColorStop(1, key);
    g.fillStyle = grad;
    g.fillRect(0, 0, 1, 64);
    _beaconStripCache.set(key, cv);
    return cv;
  }

  function createInitialState() {
    return {
      mode: "hub", // "hub" | "training" | "mission"
      hubSeed: 707197,
      selectedWeaponId: H.data.WEAPONS[0].id,
      selectedWeaponIds: [
        H.data.WEAPONS[0].id,
        H.data.WEAPONS[1].id,
      ],
      activeWeaponIdx: 0,
      selectedStratagemIds: [
        H.data.STRATAGEMS[0].id,
        H.data.STRATAGEMS[1].id,
        H.data.STRATAGEMS[2].id,
        H.data.STRATAGEMS[3].id,
      ],
      missionBatch: H.data.generateMissionBatch((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0),
      selectedMissionId: "",
      mission: null,
      world: null,
      dropZone: null,
      monsters: [],
      companion: null,
      trainingRocks: [],
      trainingRespawnQueue: [],
      trainingDestroyed: 0,
      trainingRockSeq: 1,
      turrets: [],
      shieldDomes: [],
      fireZones: [],
      beacons: [],
      orbitalEffects: [],
      playerProjectiles: [],
      laserBeams: [],
      combat: null,
      shuttle: null,
      hubDropoff: null,
      minimapOpen: false,
      telescopeOpen: false,
      loadoutOpen: false,
      debriefOpen: false,
      manualPaused: false,
      armedStratagemIdx: -1,
      stratagemBuffer: [],
      extractionCode: [],
      extractionKeypad: [],
      stratagemReadyIdx: -1, // -1 none, 0..3 loadout slot, 99 extraction
      hoveredTelescope: false,
      highlightedStepId: "",
      stats: { kills: 0, objectivesDone: 0, deaths: 0, startTimeSec: 0 },
    };
  }

  function getMissionSeed(state) {
    return (state && state.mode === "mission" && state.mission)
      ? state.mission.seed
      : (state ? state.hubSeed : 707197);
  }

  function getGroundPalette(state) {
    if (state && state.mode === "mission" && state.mission && state.mission.terrainStyle) {
      return state.mission.terrainStyle;
    }
    return {
      id: "crater_hub",
      name: "Cratère d'Origine",
      groundA: [42, 24, 22],
      groundB: [66, 36, 26],
      groundC: [26, 18, 26],
      accent: "#ffb703",
    };
  }

  function sampleRimRadius(angle, baseR, seed) {
    const n1 = Math.sin(angle * 3 + (seed % 17)) * 0.045;
    const n2 = Math.cos(angle * 7 - (seed % 31)) * 0.025;
    return baseR * (1 + n1 + n2);
  }

  function sampleElev(wx, wy, state) {
    const seed = getMissionSeed(state);
    return H.fbm(wx * 0.0022, wy * 0.0022, seed + 17, 3);
  }

  function sampleBiome(wx, wy, state) {
    const seed = getMissionSeed(state);
    return H.fbm(wx * 0.001, wy * 0.001, seed + 101, 2);
  }

  function sampleDetail(wx, wy, state) {
    const seed = getMissionSeed(state);
    return H.valueNoise2D(wx * 0.016, wy * 0.016, seed + 202);
  }

  function sampleGroundColor(wx, wy, state) {
    const pal = getGroundPalette(state);
    const seed = getMissionSeed(state);
    const elev = sampleElev(wx, wy, state);
    const detail = sampleDetail(wx, wy, state);

    if (state && state.mode === "mission" && state.world) {
      const inward = signedDistInsideArena(state.world, wx, wy);
      if (inward < -55) {
        const pulse = 0.5 + 0.5 * Math.sin(wx * 0.012 + wy * 0.012 + seed * 0.001);
        return H.rgbStr(H.mixRGB([175, 36, 12], [250, 120, 20], pulse * 0.75 + detail * 0.25));
      }
      if (inward < 12) {
        const t = H.smoothstep(12, -55, inward);
        return H.rgbStr(H.mixRGB([26, 18, 22], [115, 28, 12], t));
      }
      let col = elev < -0.1
        ? H.mixRGB(pal.groundC, pal.groundA, H.smoothstep(-0.5, -0.1, elev))
        : H.mixRGB(pal.groundA, pal.groundB, H.clamp(elev * 1.35, 0, 1));
      col = H.shadeRGB(col, detail * 0.08);
      const dz = (state.world && state.world.dropZone) || state.dropZone || { x: 0, y: 0 };
      const dzDist = Math.hypot(wx - dz.x, wy - dz.y);
      if (dzDist < 110) {
        col = H.mixRGB(col, [58, 52, 58], H.clamp(1 - dzDist / 110, 0, 1) * 0.4);
      }
      return H.rgbStr(col);
    }

    // Hub volcano crater
    const dist = Math.hypot(wx, wy);
    const ang = Math.atan2(wy, wx);
    const rimR = sampleRimRadius(ang, HUB_RADIUS, seed);
    if (dist > rimR + 75) {
      const pulse = 0.5 + 0.5 * Math.sin(wx * 0.014 + wy * 0.014 + seed * 0.001);
      return H.rgbStr(H.mixRGB([195, 42, 12], [255, 138, 22], pulse * 0.8 + detail * 0.2));
    }
    if (dist > rimR - 18) {
      const t = H.smoothstep(rimR - 18, rimR + 75, dist);
      return H.rgbStr(H.shadeRGB(H.mixRGB([28, 16, 18], [130, 32, 14], t), detail * 0.08));
    }
    let col = elev < -0.1
      ? H.mixRGB(pal.groundC, pal.groundA, H.smoothstep(-0.5, -0.1, elev))
      : H.mixRGB(pal.groundA, pal.groundB, H.clamp(elev * 1.4, 0, 1));
    col = H.shadeRGB(col, detail * 0.08);
    if (dist < 140) {
      col = H.mixRGB(col, [58, 52, 58], H.clamp(1 - dist / 140, 0, 1) * 0.45);
    }
    return H.rgbStr(col);
  }

  // --- Géométrie de polygones convexes (arène, blocs basaltiques, crevasses) ---
  function buildConvexHull(rawPts) {
    const pts = rawPts.map((p) => ({ x: p.x, y: p.y }));
    if (pts.length <= 3) return pts;
    pts.sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
    const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
    const lower = [];
    for (const p of pts) {
      while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
        lower.pop();
      }
      lower.push(p);
    }
    const upper = [];
    for (let i = pts.length - 1; i >= 0; i--) {
      const p = pts[i];
      while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
        upper.pop();
      }
      upper.push(p);
    }
    lower.pop();
    upper.pop();
    return lower.concat(upper);
  }

  function buildPolygonObject(rawPts, inwardNormals) {
    const pts = buildConvexHull(rawPts);
    let cx = 0, cy = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const p of pts) {
      cx += p.x;
      cy += p.y;
      if (p.x < minX) minX = p.x;
      if (p.x > maxX) maxX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const n = Math.max(1, pts.length);
    cx /= n;
    cy /= n;

    const edges = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy);
      if (len < 0.0001) continue;
      let nx = -dy / len;
      let ny = dx / len;
      const dotCenter = (cx - a.x) * nx + (cy - a.y) * ny;
      if (inwardNormals ? dotCenter < 0 : dotCenter > 0) {
        nx = -nx;
        ny = -ny;
      }
      edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, nx, ny, len });
    }
    return { pts, edges, cx, cy, minX, maxX, minY, maxY };
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0.0001 ? H.clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1) : 0;
    return { x: x1 + dx * t, y: y1 + dy * t };
  }

  function createArenaPolygon(halfSize, rng) {
    const sides = 7 + Math.floor(rng() * 4); // 7 à 10 côtés (polygone irrégulier convexe)
    const rot0 = rng() * Math.PI * 2;
    const rawPts = [];
    for (let i = 0; i < sides; i++) {
      const a = rot0 + (i / sides) * Math.PI * 2 + (rng() - 0.5) * (Math.PI / sides) * 0.24;
      const r = halfSize * (0.86 + rng() * 0.14);
      rawPts.push({ x: Math.round(Math.cos(a) * r), y: Math.round(Math.sin(a) * r) });
    }
    return buildPolygonObject(rawPts, true);
  }

  function createBeveledVolcanicPoly(rect, rng) {
    const { x, y, w, h } = rect;
    const minDim = Math.min(w, h);
    const b = () => minDim * (0.18 + rng() * 0.16);
    const bTLx = b(), bTLy = b();
    const bTRx = b(), bTRy = b();
    const bBRx = b(), bBRy = b();
    const bBLx = b(), bBLy = b();
    const rawPts = [
      { x: Math.round(x + bTLx), y: Math.round(y + rng() * 4) },
      { x: Math.round(x + w - bTRx), y: Math.round(y + rng() * 4) },
      { x: Math.round(x + w - rng() * 4), y: Math.round(y + bTRy) },
      { x: Math.round(x + w - rng() * 4), y: Math.round(y + h - bBRy) },
      { x: Math.round(x + w - bBRx), y: Math.round(y + h - rng() * 4) },
      { x: Math.round(x + bBLx), y: Math.round(y + h - rng() * 4) },
      { x: Math.round(x + rng() * 4), y: Math.round(y + h - bBLy) },
      { x: Math.round(x + rng() * 4), y: Math.round(y + bTLy) },
    ];
    const poly = buildPolygonObject(rawPts, false);
    return Object.assign({}, rect, poly);
  }

  function signedDistInsideArena(world, wx, wy) {
    const arena = world && world.arena;
    if (!arena || !arena.edges || arena.edges.length === 0) {
      const hs = (world && world.halfSize) || 1200;
      return hs - Math.max(Math.abs(wx), Math.abs(wy));
    }
    let minIn = Infinity;
    for (const e of arena.edges) {
      const d = (wx - e.x1) * e.nx + (wy - e.y1) * e.ny;
      if (d < minIn) minIn = d;
    }
    if (minIn >= 0) return minIn;
    let bestOut = Infinity;
    for (const e of arena.edges) {
      const cp = closestPointOnSegment(wx, wy, e.x1, e.y1, e.x2, e.y2);
      const dist = Math.hypot(wx - cp.x, wy - cp.y);
      if (dist < bestOut) bestOut = dist;
    }
    return -bestOut;
  }

  function isInsideArena(world, wx, wy, pad = 0) {
    const arena = world && world.arena;
    if (!arena || !arena.edges || arena.edges.length === 0) {
      const lim = ((world && world.halfSize) || 1200) - pad;
      return Math.abs(wx) <= lim && Math.abs(wy) <= lim;
    }
    if (wx < arena.minX + pad || wx > arena.maxX - pad || wy < arena.minY + pad || wy > arena.maxY - pad) {
      return false;
    }
    for (const e of arena.edges) {
      if ((wx - e.x1) * e.nx + (wy - e.y1) * e.ny < pad) return false;
    }
    return true;
  }

  function clampEntityToArena(ent, world, pad) {
    const arena = world && world.arena;
    if (!arena || !arena.edges || arena.edges.length === 0) {
      const lim = ((world && world.halfSize) || 1200) - pad;
      ent.x = H.clamp(ent.x, -lim, lim);
      ent.y = H.clamp(ent.y, -lim, lim);
      return;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (const e of arena.edges) {
        const d = (ent.x - e.x1) * e.nx + (ent.y - e.y1) * e.ny;
        if (d < pad) {
          ent.x += e.nx * (pad - d);
          ent.y += e.ny * (pad - d);
        }
      }
    }
  }

  function pointNearPoly(poly, wx, wy, pad = 0) {
    if (!poly || !poly.edges) {
      return wx + pad > poly.x && wx - pad < poly.x + poly.w && wy + pad > poly.y && wy - pad < poly.y + poly.h;
    }
    if (wx + pad < poly.minX || wx - pad > poly.maxX || wy + pad < poly.minY || wy - pad > poly.maxY) {
      return false;
    }
    let maxOut = -Infinity;
    for (const e of poly.edges) {
      const d = (wx - e.x1) * e.nx + (wy - e.y1) * e.ny;
      if (d > pad) return false;
      if (d > maxOut) maxOut = d;
    }
    if (maxOut <= 0) return true;
    for (const e of poly.edges) {
      const cp = closestPointOnSegment(wx, wy, e.x1, e.y1, e.x2, e.y2);
      if (Math.hypot(wx - cp.x, wy - cp.y) <= pad) return true;
    }
    return false;
  }

  function pushOutOfPoly(ent, poly, pad) {
    if (!poly || !poly.edges) return false;
    if (ent.x + pad < poly.minX || ent.x - pad > poly.maxX || ent.y + pad < poly.minY || ent.y - pad > poly.maxY) {
      return false;
    }
    let maxOut = -Infinity;
    let bestEdge = null;
    for (const e of poly.edges) {
      const d = (ent.x - e.x1) * e.nx + (ent.y - e.y1) * e.ny;
      if (d >= pad) return false;
      if (d > maxOut) {
        maxOut = d;
        bestEdge = e;
      }
    }
    if (maxOut <= 0 && bestEdge) {
      ent.x += bestEdge.nx * (pad - maxOut);
      ent.y += bestEdge.ny * (pad - maxOut);
      return true;
    }
    let bestDist = Infinity;
    let bestCp = null;
    for (const e of poly.edges) {
      const cp = closestPointOnSegment(ent.x, ent.y, e.x1, e.y1, e.x2, e.y2);
      const dist = Math.hypot(ent.x - cp.x, ent.y - cp.y);
      if (dist < bestDist) {
        bestDist = dist;
        bestCp = cp;
      }
    }
    if (bestCp && bestDist < pad) {
      if (bestDist > 0.001) {
        const push = pad - bestDist;
        ent.x += ((ent.x - bestCp.x) / bestDist) * push;
        ent.y += ((ent.y - bestCp.y) / bestDist) * push;
      } else if (bestEdge) {
        ent.x += bestEdge.nx * pad;
        ent.y += bestEdge.ny * pad;
      }
      return true;
    }
    return false;
  }

  function tracePolyPath(ctx, pts, offsetX = 0, offsetY = 0) {
    if (!Array.isArray(pts) || pts.length < 3) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + offsetX, pts[0].y + offsetY);
    for (let i = 1; i < pts.length; i++) {
      ctx.lineTo(pts[i].x + offsetX, pts[i].y + offsetY);
    }
    ctx.closePath();
  }

  function pointHitsBlock(world, wx, wy, r = 0) {
    if (!world) return false;
    for (const blk of world.blocks) {
      if (pointNearPoly(blk, wx, wy, r)) return true;
    }
    for (const rock of world.rocks) {
      if (Math.hypot(wx - rock.x, wy - rock.y) <= rock.r + r) return true;
    }
    return false;
  }

  function isValidDropZone(world, wx, wy) {
    if (!world) return false;
    if (!isInsideArena(world, wx, wy, 56)) return false;
    for (const blk of world.blocks) {
      if (pointNearPoly(blk, wx, wy, 24)) return false;
    }
    for (const pit of world.pits) {
      if (pointNearPoly(pit, wx, wy, 20)) return false;
    }
    for (const rock of world.rocks) {
      if (Math.hypot(wx - rock.x, wy - rock.y) < rock.r + 22) return false;
    }
    if (Array.isArray(world.objectives)) {
      for (const obj of world.objectives) {
        if (Math.hypot(wx - obj.x, wy - obj.y) < (obj.r || 30) + 18) return false;
      }
    }
    return true;
  }

  function isWalkable(wx, wy, state) {
    if (state && state.mode === "mission" && state.world) {
      const w = state.world;
      if (!isInsideArena(w, wx, wy, 20)) return false;
      for (const blk of w.blocks) {
        if (pointNearPoly(blk, wx, wy, 10)) return false;
      }
      for (const pit of w.pits) {
        if (pointNearPoly(pit, wx, wy, 6)) return false;
      }
      for (const rock of w.rocks) {
        if (Math.hypot(wx - rock.x, wy - rock.y) < rock.r + 8) return false;
      }
      return true;
    }
    const seed = getMissionSeed(state);
    const rimR = sampleRimRadius(Math.atan2(wy, wx), HUB_RADIUS, seed);
    return Math.hypot(wx, wy) <= rimR - 20;
  }

  function resolveEntityMapCollision(ent, state, opts = null) {
    if (!ent || !state) return;
    const r = (opts && opts.radius) || 14;
    const flying = Boolean(opts && opts.flying);

    if (state.mode === "hub" || state.mode === "training") {
      const ang = Math.atan2(ent.y, ent.x);
      const rimR = sampleRimRadius(ang, HUB_RADIUS, state.hubSeed) - 22;
      const d = Math.hypot(ent.x, ent.y);
      if (d > rimR && d > 0.001) {
        ent.x = (ent.x / d) * rimR;
        ent.y = (ent.y / d) * rimR;
      }
      const dx = ent.x - TELESCOPE_POS.x;
      const dy = ent.y - TELESCOPE_POS.y;
      const dt = Math.hypot(dx, dy);
      const minD = TELESCOPE_POS.r + r;
      if (dt < minD && dt > 0.001) {
        ent.x = TELESCOPE_POS.x + (dx / dt) * minD;
        ent.y = TELESCOPE_POS.y + (dy / dt) * minD;
      }
      if (state.mode === "training" && Array.isArray(state.trainingRocks)) {
        for (const rock of state.trainingRocks) {
          const rdx = ent.x - rock.x;
          const rdy = ent.y - rock.y;
          const dr = Math.hypot(rdx, rdy);
          const rockMinD = rock.r + r;
          if (dr < rockMinD && dr > 0.001) {
            ent.x = rock.x + (rdx / dr) * rockMinD;
            ent.y = rock.y + (rdy / dr) * rockMinD;
          }
        }
      }
      return;
    }

    if (state.mode === "mission" && state.world) {
      const w = state.world;
      clampEntityToArena(ent, w, r + 8);

      // Solid rock blocks ("blocs") block everyone
      for (const blk of w.blocks) {
        pushOutOfPoly(ent, blk, r);
      }
      // Abyssal pits ("trous") block non-flying units
      if (!flying) {
        for (const pit of w.pits) {
          pushOutOfPoly(ent, pit, Math.max(6, r - 4));
        }
      }
      // Small cover rocks
      for (const rock of w.rocks) {
        const dx = ent.x - rock.x;
        const dy = ent.y - rock.y;
        const dr = Math.hypot(dx, dy);
        const minD = rock.r + r;
        if (dr < minD && dr > 0.001) {
          ent.x = rock.x + (dx / dr) * minD;
          ent.y = rock.y + (dy / dr) * minD;
        }
      }
      // Re-clamp to polygon perimeter after obstacle push-out
      clampEntityToArena(ent, w, r + 8);
    }
  }

  function resolveTerrainConstraint(alien, _prevX, _prevY, state) {
    if (state && state.combat && (state.combat.phase === "liftoff" || state.combat.phase === "victory")) {
      return;
    }
    if (state && state.hubDropoff && state.hubDropoff.active && state.hubDropoff.timer < state.hubDropoff.dropStart) {
      return;
    }
    resolveEntityMapCollision(alien, state, { radius: 14, flying: false });
  }

  function generateChunk(cx, cy, env, state) {
    const CHUNK_SIZE = env.CHUNK_SIZE || 512;
    const TILE_COUNT = env.TILE_COUNT || 8;
    const subCount = TILE_COUNT * 2;
    const subSize = CHUNK_SIZE / subCount;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const tiles = new Array(subCount * subCount);

    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        const wx = ox + (tx + 0.5) * subSize;
        const wy = oy + (ty + 0.5) * subSize;
        tiles[ty * subCount + tx] = sampleGroundColor(wx, wy, state);
      }
    }

    const colliders = [];
    if (state && state.mode === "mission" && state.world) {
      for (const rock of state.world.rocks) {
        if (rock.x >= ox - 40 && rock.x <= ox + CHUNK_SIZE + 40 && rock.y >= oy - 40 && rock.y <= oy + CHUNK_SIZE + 40) {
          colliders.push({ x: rock.x, y: rock.y, r: rock.r });
        }
      }
    }

    return {
      cx, cy, ox, oy,
      generator: "helldive/biome_helldive",
      theme: "volcanic",
      accent: [255, 183, 3],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [], pickups: [], colliders,
    };
  }

  function drawChunk(ctx, ch, _env) {
    const subCount = ch.subCount || 16;
    const subSize = ch.subSize || 32;
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        ctx.fillStyle = ch.tiles[ty * subCount + tx];
        ctx.fillRect(ch.ox + tx * subSize, ch.oy + ty * subSize, subSize + 0.7, subSize + 0.7);
      }
    }
  }

  // --- Génération de carte tactique Helldivers (Arène polygonale avec Blocs + Trous + Couloirs garantis) ---
  function generateMissionWorld(mission, rockDensityMult = 1.0) {
    const rng = H.mulberry32(mission.seed + 77);
    const gridN = 17; // 17x17 tactical grid
    const cellSize = 132 + mission.difficulty * 8;
    const halfSize = Math.round((gridN * cellSize) * 0.5);
    const originX = -halfSize;
    const originY = -halfSize;

    const arena = createArenaPolygon(halfSize, rng);
    const arenaWrap = { halfSize, arena };

    const cellCenter = (gx, gy) => ({
      x: Math.round(originX + (gx + 0.5) * cellSize),
      y: Math.round(originY + (gy + 0.5) * cellSize),
    });

    const cellInsideArena = (gx, gy, pad = cellSize * 0.52) => {
      const c = cellCenter(gx, gy);
      return isInsideArena(arenaWrap, c.x, c.y, pad);
    };

    // -1 = outside polygon, 0 = walkable, 1 = block (bloc rocheux), 2 = pit (trou/crevasse), 3 = carved safe path
    const grid = Array.from({ length: gridN }, (_, gy) =>
      Array.from({ length: gridN }, (_, gx) => (cellInsideArena(gx, gy, cellSize * 0.48) ? 0 : -1))
    );
    const centerIdx = Math.floor(gridN / 2);

    const clearArea = (gx, gy, rad) => {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = gx + dx, ny = gy + dy;
          if (nx >= 0 && nx < gridN && ny >= 0 && ny < gridN && grid[ny][nx] !== -1) {
            grid[ny][nx] = 3;
          }
        }
      }
    };

    const carveCorridor = (ax, ay, bx, by) => {
      let cx = ax, cy = ay;
      if (grid[cy][cx] !== -1) grid[cy][cx] = 3;
      const horizFirst = rng() < 0.5;
      const stepX = () => {
        while (cx !== bx) {
          cx += cx < bx ? 1 : -1;
          if (grid[cy][cx] !== -1) grid[cy][cx] = 3;
          if (cy + 1 < gridN - 1 && grid[cy + 1][cx] !== -1) grid[cy + 1][cx] = 3;
        }
      };
      const stepY = () => {
        while (cy !== by) {
          cy += cy < by ? 1 : -1;
          if (grid[cy][cx] !== -1) grid[cy][cx] = 3;
          if (cx + 1 < gridN - 1 && grid[cy][cx + 1] !== -1) grid[cy][cx + 1] = 3;
        }
      };
      if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    };

    // Place key POIs in distinct quadrants inside the polygonal arena
    const usedCells = [{ gx: centerIdx, gy: centerIdx }];
    clearArea(centerIdx, centerIdx, 1);

    const pickPoiCell = (minDistCells) => {
      for (let att = 0; att < 180; att++) {
        const gx = 2 + Math.floor(rng() * (gridN - 4));
        const gy = 2 + Math.floor(rng() * (gridN - 4));
        if (!cellInsideArena(gx, gy, cellSize * 0.92)) continue;
        let ok = true;
        for (const u of usedCells) {
          if (Math.hypot(gx - u.gx, gy - u.gy) < minDistCells) { ok = false; break; }
        }
        if (ok) {
          usedCells.push({ gx, gy });
          clearArea(gx, gy, 1);
          return { gx, gy };
        }
      }
      // Fallback: pick any interior cell furthest from used cells
      let best = { gx: centerIdx + 2, gy: centerIdx };
      let bestScore = -1;
      for (let gy = 2; gy < gridN - 2; gy++) {
        for (let gx = 2; gx < gridN - 2; gx++) {
          if (!cellInsideArena(gx, gy, cellSize * 0.78)) continue;
          let minD = Infinity;
          for (const u of usedCells) {
            const d = Math.hypot(gx - u.gx, gy - u.gy);
            if (d < minD) minD = d;
          }
          if (minD > bestScore) {
            bestScore = minD;
            best = { gx, gy };
          }
        }
      }
      usedCells.push(best);
      clearArea(best.gx, best.gy, 1);
      return best;
    };

    const extCell = pickPoiCell(5);
    const extPos = cellCenter(extCell.gx, extCell.gy);
    carveCorridor(centerIdx, centerIdx, extCell.gx, extCell.gy);

    const placedObjectives = mission.objectives.map((obj) => Object.assign({}, obj));
    for (let i = 0; i < placedObjectives.length; i++) {
      const obj = placedObjectives[i];
      const cell = pickPoiCell(4);
      const pos = cellCenter(cell.gx, cell.gy);
      obj.x = pos.x;
      obj.y = pos.y;
      obj.r = (obj.type === "seal_fissure" || obj.type === "destroy_nests")
        ? 38
        : ((obj.type === "destroy_geyser" || obj.type === "sabotage_turret" || obj.type === "protect_nest") ? 32 : 28);
      carveCorridor(centerIdx, centerIdx, cell.gx, cell.gy);
      if (i > 0) {
        const prev = usedCells[usedCells.length - 2];
        carveCorridor(prev.gx, prev.gy, cell.gx, cell.gy);
      }
    }

    // Populate non-carved interior cells with clusters of BLOCS (1) and TROUS (2)
    const blockClusters = 8 + Math.round(mission.difficulty * 1.4);
    const pitClusters = 7 + Math.round(mission.difficulty * 1.2);

    const stampCluster = (kind, count) => {
      for (let c = 0; c < count; c++) {
        const gx0 = 1 + Math.floor(rng() * (gridN - 2));
        const gy0 = 1 + Math.floor(rng() * (gridN - 2));
        const w = 1 + Math.floor(rng() * 3); // 1..3 cells wide
        const h = 1 + Math.floor(rng() * 3); // 1..3 cells tall
        for (let dy = 0; dy < h; dy++) {
          for (let dx = 0; dx < w; dx++) {
            const gx = gx0 + dx;
            const gy = gy0 + dy;
            if (gx <= 0 || gx >= gridN - 1 || gy <= 0 || gy >= gridN - 1) continue;
            if (grid[gy][gx] !== 0) continue;
            if (!cellInsideArena(gx, gy, cellSize * 0.65)) continue;
            if (rng() < 0.85) grid[gy][gx] = kind;
          }
        }
      }
    };
    stampCluster(1, blockClusters);
    stampCluster(2, pitClusters);

    // Convert grid cells into beveled polygonal rock blocks & volcanic pits
    const blocks = [];
    const pits = [];
    const visited = Array.from({ length: gridN }, () => new Array(gridN).fill(false));

    for (let gy = 0; gy < gridN; gy++) {
      for (let gx = 0; gx < gridN; gx++) {
        const val = grid[gy][gx];
        if ((val !== 1 && val !== 2) || visited[gy][gx]) continue;
        let mw = 1;
        while (gx + mw < gridN && grid[gy][gx + mw] === val && !visited[gy][gx + mw]) mw++;
        let mh = 1;
        outer: while (gy + mh < gridN) {
          for (let k = 0; k < mw; k++) {
            if (grid[gy + mh][gx + k] !== val || visited[gy + mh][gx + k]) break outer;
          }
          mh++;
        }
        for (let dy = 0; dy < mh; dy++) {
          for (let dx = 0; dx < mw; dx++) visited[gy + dy][gx + dx] = true;
        }
        const inset = val === 1 ? 6 : 8;
        const rect = {
          x: Math.round(originX + gx * cellSize + inset),
          y: Math.round(originY + gy * cellSize + inset),
          w: Math.round(mw * cellSize - inset * 2),
          h: Math.round(mh * cellSize - inset * 2),
          phase: rng() * Math.PI * 2,
        };
        const polyObj = createBeveledVolcanicPoly(rect, rng);
        if (val === 1) blocks.push(polyObj);
        else pits.push(polyObj);
      }
    }

    // Small cover rocks on walkable interior cells
    const rocks = [];
    const rockTarget = Math.round((12 + mission.difficulty * 2) * H.clamp(rockDensityMult, 0.4, 2.0));
    for (let att = 0; att < rockTarget * 6 && rocks.length < rockTarget; att++) {
      const wx = (rng() * 2 - 1) * (halfSize - 90);
      const wy = (rng() * 2 - 1) * (halfSize - 90);
      if (!isInsideArena(arenaWrap, wx, wy, 90)) continue;
      if (Math.hypot(wx, wy) < 170) continue;
      if (Math.hypot(wx - extPos.x, wy - extPos.y) < 150) continue;
      let bad = false;
      for (const obj of placedObjectives) {
        if (Math.hypot(wx - obj.x, wy - obj.y) < 130) { bad = true; break; }
      }
      if (bad) continue;
      for (const blk of blocks) {
        if (pointNearPoly(blk, wx, wy, 32)) { bad = true; break; }
      }
      if (bad) continue;
      for (const pit of pits) {
        if (pointNearPoly(pit, wx, wy, 32)) { bad = true; break; }
      }
      if (bad) continue;
      const r = 16 + rng() * 14;
      const sides = 5 + Math.floor(rng() * 3);
      const pts = [];
      for (let s = 0; s < sides; s++) {
        const a = (Math.PI * 2 * s) / sides + (rng() - 0.5) * 0.25;
        const rr = r * (0.8 + rng() * 0.3);
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      rocks.push({ x: Math.round(wx), y: Math.round(wy), r, pts });
    }

    return {
      halfSize,
      mapRadius: halfSize,
      arena,
      arenaPoly: arena.pts,
      gridN,
      cellSize,
      dropZone: { x: 0, y: 0 },
      extraction: {
        x: extPos.x,
        y: extPos.y,
        r: 92,
      },
      objectives: placedObjectives,
      blocks,
      pits,
      lavaPools: [], // kept empty for legacy compatibility
      rocks,
    };
  }

  function spawnMissionMonsters(state) {
    const actorMod = window.AssemblageActors && window.AssemblageActors["helldive_monstres"];
    if (!actorMod || !state.mission || !state.world) return;
    state.monsters.length = 0;
    if (
      state.mission.noMobs ||
      !Array.isArray(state.mission.monsterIds) ||
      state.mission.monsterIds.length === 0
    ) {
      return;
    }

    const isCheat = Boolean(state.mission.isCheat || state.mission.difficulty === 0);
    const rng = H.mulberry32(state.mission.seed + 919);
    const roster = state.mission.monsterIds || ["hd_scarabee", "hd_eclaireur"];
    const nonBossRoster = roster.filter((id) => id !== "hd_titan");
    const patrolRoster = nonBossRoster.length > 0 ? nonBossRoster : roster;

    const trySpawn = (x, y, opts) => {
      const m = actorMod.create(x, y, rng, opts);
      resolveEntityMapCollision(m, state, { radius: m.radius, flying: m.actorId === "hd_sentinelle" });
      state.monsters.push(m);
      return m;
    };

    if (isCheat) {
      // Mission Cheat 0★ : très peu de mobs (1 garde par objectif + 2 petites patrouilles de 1-2 mobs)
      for (const obj of state.world.objectives) {
        const ga = rng() * Math.PI * 2;
        const gd = 75 + rng() * 65;
        const gid = patrolRoster[Math.floor(rng() * patrolRoster.length)];
        trySpawn(obj.x + Math.cos(ga) * gd, obj.y + Math.sin(ga) * gd, { actorId: gid });
      }
      const hs = state.world.halfSize - 130;
      const dz = state.world.dropZone || state.dropZone || { x: 0, y: 0 };
      for (let s = 0; s < 2; s++) {
        let sx = 0, sy = 0;
        for (let att = 0; att < 30; att++) {
          sx = (rng() * 2 - 1) * hs;
          sy = (rng() * 2 - 1) * hs;
          if (Math.hypot(sx - dz.x, sy - dz.y) > 300 && isWalkable(sx, sy, state)) break;
        }
        const squadSize = 1 + Math.floor(rng() * 2);
        for (let m = 0; m < squadSize; m++) {
          const gid = patrolRoster[Math.floor(rng() * patrolRoster.length)];
          trySpawn(sx + (rng() - 0.5) * 48, sy + (rng() - 0.5) * 48, { actorId: gid });
        }
      }
      return;
    }

    for (const obj of state.world.objectives) {
      if (obj.type === "kill_boss") {
        const boss = trySpawn(obj.x, obj.y, {
          actorId: "hd_titan",
          isBoss: true,
          hp: 320 + state.mission.difficulty * 60,
        });
        boss.linkedObjectiveId = obj.id;
        for (let g = 0; g < 2 + Math.floor(state.mission.difficulty / 2); g++) {
          const ga = rng() * Math.PI * 2;
          const gd = 70 + rng() * 55;
          const gid = patrolRoster[Math.floor(rng() * patrolRoster.length)];
          trySpawn(obj.x + Math.cos(ga) * gd, obj.y + Math.sin(ga) * gd, { actorId: gid });
        }
      } else {
        const guardCount = 3 + Math.floor(state.mission.difficulty * 0.7);
        for (let g = 0; g < guardCount; g++) {
          const ga = rng() * Math.PI * 2;
          const gd = 60 + rng() * 85;
          const gid = patrolRoster[Math.floor(rng() * patrolRoster.length)];
          trySpawn(obj.x + Math.cos(ga) * gd, obj.y + Math.sin(ga) * gd, { actorId: gid });
        }
      }
    }

    const squadCount = 5 + state.mission.difficulty * 2;
    const hs = state.world.halfSize - 130;
    const dz = state.world.dropZone || state.dropZone || { x: 0, y: 0 };
    for (let s = 0; s < squadCount; s++) {
      let sx = 0, sy = 0;
      for (let att = 0; att < 30; att++) {
        sx = (rng() * 2 - 1) * hs;
        sy = (rng() * 2 - 1) * hs;
        if (Math.hypot(sx - dz.x, sy - dz.y) > 260 && isWalkable(sx, sy, state)) break;
      }
      const squadSize = 2 + Math.floor(rng() * 3);
      for (let m = 0; m < squadSize; m++) {
        const mid = roster[Math.floor(rng() * roster.length)];
        const chosenId = (mid === "hd_titan" && state.mission.difficulty < 4)
          ? patrolRoster[Math.floor(rng() * patrolRoster.length)]
          : mid;
        trySpawn(sx + (rng() - 0.5) * 64, sy + (rng() - 0.5) * 64, { actorId: chosenId });
      }
    }
  }

  const TRAINING_ROCK_TIERS = [
    { size: "small", label: "Petit", minR: 14, maxR: 17, minHp: 45, maxHp: 60, fill: "#5a4d55", bevel: "#74646f", rim: "#a596a1" },
    { size: "medium", label: "Moyen", minR: 21, maxR: 25, minHp: 120, maxHp: 155, fill: "#4a3d47", bevel: "#62525f", rim: "#978393" },
    { size: "large", label: "Gros", minR: 29, maxR: 34, minHp: 260, maxHp: 320, fill: "#382f3c", bevel: "#4e4254", rim: "#ffb703" },
    { size: "giant", label: "Colosse", minR: 39, maxR: 43, minHp: 500, maxHp: 600, fill: "#2a202d", bevel: "#423247", rim: "#ff6a2b" },
  ];

  function createTrainingRock(state, tier, x, y, rng = Math.random) {
    const r = Math.round(tier.minR + rng() * (tier.maxR - tier.minR));
    const maxHp = Math.round((tier.minHp + rng() * (tier.maxHp - tier.minHp)) / 5) * 5;
    const sides = 7 + (tier.size === "giant" ? 2 : (tier.size === "large" ? 1 : 0));
    const pts = [];
    for (let s = 0; s < sides; s++) {
      const a = (Math.PI * 2 * s) / sides + (rng() - 0.5) * 0.24;
      const rr = r * (0.82 + rng() * 0.24);
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    const cracks = [];
    const crackCount = tier.size === "small" ? 2 : (tier.size === "giant" ? 4 : 3);
    for (let c = 0; c < crackCount; c++) {
      const a0 = (Math.PI * 2 * c) / crackCount + (rng() - 0.5) * 0.4;
      const midR = r * (0.32 + rng() * 0.18);
      const endR = r * (0.72 + rng() * 0.14);
      const aMid = a0 + (rng() - 0.5) * 0.35;
      cracks.push({
        x1: Math.cos(a0) * (r * 0.12),
        y1: Math.sin(a0) * (r * 0.12),
        xm: Math.cos(aMid) * midR,
        ym: Math.sin(aMid) * midR,
        x2: Math.cos(a0 + (rng() - 0.5) * 0.25) * endR,
        y2: Math.sin(a0 + (rng() - 0.5) * 0.25) * endR,
      });
    }
    state.trainingRockSeq = (state.trainingRockSeq || 1);
    return {
      id: `trock_${state.trainingRockSeq++}`,
      x: Math.round(x),
      y: Math.round(y),
      r,
      size: tier.size,
      label: tier.label,
      hp: maxHp,
      maxHp,
      fill: tier.fill,
      bevel: tier.bevel,
      rim: tier.rim,
      pts,
      cracks,
      hitFlash: 0,
      shakeTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      burnTickCd: 0,
    };
  }

  function findTrainingRockSpot(state, r, env, rng = Math.random) {
    const alien = env && env.alien ? env.alien : { x: 115, y: 70 };
    const maxRim = HUB_RADIUS - r - 28;
    for (let att = 0; att < 120; att++) {
      const ang = rng() * Math.PI * 2;
      const dist = 120 + rng() * Math.max(40, maxRim - 120);
      const wx = Math.cos(ang) * dist;
      const wy = Math.sin(ang) * dist;
      const rimAtAng = sampleRimRadius(ang, HUB_RADIUS, state.hubSeed) - r - 26;
      if (Math.hypot(wx, wy) > rimAtAng) continue;
      if (Math.hypot(wx, wy) < 115 + r) continue;
      if (Math.hypot(wx - TELESCOPE_POS.x, wy - TELESCOPE_POS.y) < 75 + r) continue;
      if (Math.hypot(wx + 175, wy + 110) < 65 + r) continue;
      if (Math.hypot(wx - alien.x, wy - alien.y) < 68 + r) continue;
      let overlap = false;
      for (const other of state.trainingRocks) {
        if (Math.hypot(wx - other.x, wy - other.y) < other.r + r + 24) {
          overlap = true;
          break;
        }
      }
      if (!overlap) return { x: wx, y: wy };
    }
    return null;
  }

  function spawnSingleTrainingRock(state, tierOrSize, env, rng = Math.random) {
    if (!state) return null;
    if (!Array.isArray(state.trainingRocks)) state.trainingRocks = [];
    const tier = typeof tierOrSize === "string"
      ? (TRAINING_ROCK_TIERS.find((t) => t.size === tierOrSize) || TRAINING_ROCK_TIERS[0])
      : (tierOrSize || TRAINING_ROCK_TIERS[0]);
    const approxR = (tier.minR + tier.maxR) * 0.5;
    const spot = findTrainingRockSpot(state, approxR, env, rng);
    if (!spot) return null;
    const rk = createTrainingRock(state, tier, spot.x, spot.y, rng);
    state.trainingRocks.push(rk);
    return rk;
  }

  function spawnTrainingRocks(state, env) {
    if (!state) return;
    if (!Array.isArray(state.trainingRocks)) state.trainingRocks = [];
    if (!Array.isArray(state.trainingRespawnQueue)) state.trainingRespawnQueue = [];
    state.trainingRocks.length = 0;
    state.trainingRespawnQueue.length = 0;
    const counts = ["giant", "large", "large", "medium", "medium", "medium", "small", "small", "small"];
    for (const sz of counts) {
      spawnSingleTrainingRock(state, sz, env, Math.random);
    }
  }

  function drawHubProps(ctx, timeSec, state, env) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2);

    ctx.save();
    ctx.strokeStyle = "rgba(255, 120, 40, 0.35)";
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, HUB_RADIUS - 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = "rgba(255, 183, 3, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 118, 0, Math.PI * 2);
    ctx.stroke();

    // Armory rack prop
    ctx.fillStyle = "#2b2d42";
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 2;
    ctx.fillRect(-198, -126, 46, 32);
    ctx.strokeRect(-198, -126, 46, 32);
    ctx.fillStyle = "#ffe599";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ARMURERIE", -175, -80);

    // Telescope
    const tx = TELESCOPE_POS.x;
    const ty = TELESCOPE_POS.y;
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
    const nearTele = Math.hypot(alien.x - tx, alien.y - ty) <= 95;

    ctx.strokeStyle = (nearTele || state.hoveredTelescope)
      ? `rgba(255, 183, 3, ${(0.65 + 0.35 * pulse).toFixed(3)})`
      : "rgba(255, 183, 3, 0.35)";
    ctx.lineWidth = nearTele ? 3 : 2;
    ctx.beginPath();
    ctx.arc(tx, ty, 44 + pulse * 4, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(tx + 4, ty + 8, 28, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#3a3545";
    ctx.beginPath(); ctx.arc(tx, ty, 22, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#adb5bd";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.strokeStyle = "#8d99ae";
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.4;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx + Math.cos(a) * 20, ty + Math.sin(a) * 20);
      ctx.stroke();
    }

    const aim = -0.7 + Math.sin(timeSec * 0.45) * 0.28;
    ctx.save();
    ctx.translate(tx, ty - 6);
    ctx.rotate(aim);
    ctx.fillStyle = "#edf2f4";
    ctx.fillRect(-10, -7, 36, 14);
    ctx.fillStyle = "#ffb703";
    ctx.fillRect(20, -8, 8, 16);
    ctx.fillStyle = "#00f5d4";
    ctx.beginPath(); ctx.arc(28, 0, 5.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();

    ctx.fillStyle = "rgba(15, 12, 18, 0.82)";
    ctx.fillRect(tx - 62, ty - 58, 124, 22);
    ctx.strokeStyle = "#ffb703";
    ctx.lineWidth = 1.2;
    ctx.strokeRect(tx - 62, ty - 58, 124, 22);
    ctx.fillStyle = "#ffd166";
    ctx.font = "800 12px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("🔭 TÉLESCOPE", tx, ty - 43);

    ctx.restore();
  }

  function drawMissionGround(ctx, timeSec, state) {
    const w = state.world;
    if (!w) return;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);

    ctx.save();
    // Polygonal tactical arena border
    if (Array.isArray(w.arenaPoly) && w.arenaPoly.length >= 3) {
      ctx.strokeStyle = "rgba(255, 120, 40, 0.62)";
      ctx.lineWidth = 6;
      ctx.lineJoin = "round";
      tracePolyPath(ctx, w.arenaPoly);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 183, 3, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([16, 12]);
      tracePolyPath(ctx, w.arenaPoly);
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      ctx.strokeStyle = "rgba(255, 120, 40, 0.55)";
      ctx.lineWidth = 5;
      ctx.strokeRect(-w.halfSize, -w.halfSize, w.halfSize * 2, w.halfSize * 2);
    }

    // TROUS (Deep volcanic abyssal polygonal pits / chasms)
    for (const pit of w.pits) {
      const p = 0.5 + 0.5 * Math.sin(timeSec * 2.2 + pit.phase);
      if (Array.isArray(pit.pts) && pit.pts.length >= 3) {
        // Outer scorched lip
        ctx.save();
        ctx.lineJoin = "round";
        ctx.strokeStyle = "#191114";
        ctx.lineWidth = 8;
        tracePolyPath(ctx, pit.pts);
        ctx.stroke();
        // Deep chasm base
        ctx.fillStyle = "#070408";
        ctx.fill();
        // Clip inside pit polygon for drop cliff + glowing lava fissure
        ctx.save();
        tracePolyPath(ctx, pit.pts);
        ctx.clip();
        const pitH = Math.max(12, pit.maxY - pit.minY);
        const cliffH = Math.min(20, pitH * 0.32);
        ctx.fillStyle = "#26171a";
        ctx.fillRect(pit.minX - 4, pit.minY - 4, (pit.maxX - pit.minX) + 8, cliffH + 4);
        const innerY = pit.minY + cliffH;
        const innerH = Math.max(8, pitH - cliffH);
        const lavaStrip = getLavaPitStrip();
        if (lavaStrip) {
          ctx.globalAlpha = 0.85 + 0.15 * p;
          ctx.drawImage(lavaStrip, pit.minX, innerY, pit.maxX - pit.minX, innerH);
          ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = "rgba(180, 40, 12, 0.72)";
          ctx.fillRect(pit.minX, innerY, pit.maxX - pit.minX, innerH);
        }
        ctx.restore();
        // Hazard rim outline
        ctx.strokeStyle = "rgba(255, 106, 43, 0.65)";
        ctx.lineWidth = 2.2;
        tracePolyPath(ctx, pit.pts);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = "#070408";
        ctx.fillRect(pit.x, pit.y, pit.w, pit.h);
      }
    }

    // Drop zone stencil at chosen dropZone
    const dz = w.dropZone || state.dropZone || { x: 0, y: 0 };
    ctx.strokeStyle = "rgba(128, 237, 153, 0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.arc(dz.x, dz.y, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(128, 237, 153, 0.78)";
    ctx.font = "700 11px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ZONE DE LARGAGE", dz.x, dz.y + 78);

    // Extraction Pad
    const ex = w.extraction;
    const allDone = w.objectives.every((o) => o.completed);
    ctx.fillStyle = "rgba(28, 34, 46, 0.94)";
    ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = allDone ? "#38e0d1" : "#6c757d";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = allDone ? `rgba(56, 224, 209, ${(0.5 + 0.5 * pulse).toFixed(3)})` : "rgba(255,255,255,0.18)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r - 16, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = allDone ? "#38e0d1" : "#adb5bd";
    ctx.font = "900 18px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("E", ex.x, ex.y + 6);
    ctx.font = "800 11px sans-serif";
    ctx.fillText(allDone ? "🦅 EXTRACTION PRÊTE" : "🔒 EXTRACTION", ex.x, ex.y - ex.r - 10);

    drawFireZones(ctx, state);

    ctx.restore();
  }

  function drawFireZones(ctx, state) {
    if (!state || !Array.isArray(state.fireZones)) return;
    ctx.save();
    // Napalm Fire Zones
    const fireSprite = getFireZoneSprite();
    for (const fz of state.fireZones) {
      const a = H.clamp(fz.life / fz.maxLife, 0, 1);
      if (fireSprite) {
        ctx.globalAlpha = a;
        ctx.drawImage(fireSprite, fz.x - fz.r, fz.y - fz.r, fz.r * 2, fz.r * 2);
      } else {
        ctx.fillStyle = `rgba(251, 86, 7, ${(0.48 * a).toFixed(3)})`;
        ctx.beginPath(); ctx.arc(fz.x, fz.y, fz.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawMissionPropsAndStructures(ctx, timeSec, state) {
    const w = state.world;
    if (!w) return;
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);

    ctx.save();
    // BLOCS (Tall solid polygonal basalt/volcanic rock formations with 3D cliff faces)
    for (const blk of w.blocks) {
      const wallH = 22;
      if (Array.isArray(blk.pts) && blk.pts.length >= 3) {
        ctx.save();
        ctx.lineJoin = "round";
        // Drop shadow
        ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
        tracePolyPath(ctx, blk.pts, 8, 10);
        ctx.fill();
        // Base footprint
        ctx.fillStyle = "#241d24";
        tracePolyPath(ctx, blk.pts);
        ctx.fill();
        // South-facing 3D cliff facets
        if (Array.isArray(blk.edges)) {
          for (const e of blk.edges) {
            if (e.ny <= 0.05) continue;
            ctx.fillStyle = e.nx > 0.25 ? "#1d171e" : (e.nx < -0.25 ? "#2e2530" : "#241d24");
            ctx.beginPath();
            ctx.moveTo(e.x1, e.y1);
            ctx.lineTo(e.x2, e.y2);
            ctx.lineTo(e.x2, e.y2 - wallH);
            ctx.lineTo(e.x1, e.y1 - wallH);
            ctx.closePath();
            ctx.fill();
          }
        }
        // Raised top plateau
        ctx.fillStyle = "#3f3640";
        tracePolyPath(ctx, blk.pts, 0, -wallH);
        ctx.fill();
        // Inner bevel highlight
        ctx.save();
        ctx.translate(blk.cx, blk.cy - wallH);
        ctx.scale(0.84, 0.84);
        ctx.translate(-blk.cx, -blk.cy);
        ctx.fillStyle = "#4d434f";
        tracePolyPath(ctx, blk.pts);
        ctx.fill();
        ctx.restore();
        // Crisp tactical outline
        ctx.strokeStyle = "#6c5f6e";
        ctx.lineWidth = 2;
        tracePolyPath(ctx, blk.pts, 0, -wallH);
        ctx.stroke();
        ctx.restore();
      } else {
        ctx.fillStyle = "#3f3640";
        ctx.fillRect(blk.x, blk.y - 6, blk.w, blk.h + 6);
      }
    }

    // Small cover rocks
    for (const rock of w.rocks) {
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath(); ctx.ellipse(rock.x + 4, rock.y + 6, rock.r * 0.98, rock.r * 0.72, 0, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.translate(rock.x, rock.y);
      ctx.fillStyle = "#332c36";
      ctx.beginPath();
      for (let i = 0; i < rock.pts.length; i++) {
        const pt = rock.pts[i];
        if (i === 0) ctx.moveTo(pt[0], pt[1]); else ctx.lineTo(pt[0], pt[1]);
      }
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#645768";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Helper: draw cute animated vector dinosaur for rescue objectives
    const drawVectorDino = (x, y, species, t, liftOffset) => {
      const bob = Math.sin(t * 5.2 + x * 0.03) * 2.2;
      const tailWag = Math.sin(t * 7 + y * 0.04) * 4;
      ctx.save();
      ctx.translate(x, y + bob - (liftOffset || 0));
      // Ground shadow (stays below if lifting)
      ctx.fillStyle = "rgba(0,0,0,0.38)";
      ctx.beginPath();
      ctx.ellipse(2, 16 + (liftOffset || 0) - bob, 18, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      if (species === "bronto") {
        // Long-necked blue-teal Brontosaurus
        ctx.strokeStyle = "#1d8a99";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(-22, 4 + tailWag * 0.5, -26, -2 + tailWag); ctx.stroke();
        ctx.fillStyle = "#2bb3c0";
        ctx.beginPath(); ctx.ellipse(0, 4, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#2bb3c0";
        ctx.lineWidth = 6.5;
        ctx.beginPath(); ctx.moveTo(9, 1); ctx.quadraticCurveTo(15, -10, 12, -21); ctx.stroke();
        ctx.fillStyle = "#38d9e5";
        ctx.beginPath(); ctx.ellipse(15, -22, 7.5, 5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(18, -23, 1.8, 0, Math.PI * 2); ctx.fill();
      } else if (species === "stego") {
        // Armored Stegosaurus with golden dorsal plates
        ctx.fillStyle = "#f4a261";
        for (let p = -1; p <= 1; p++) {
          ctx.beginPath();
          ctx.moveTo(p * 8 - 4, -5); ctx.lineTo(p * 8, -16); ctx.lineTo(p * 8 + 4, -5);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "#2a9d8f";
        ctx.beginPath(); ctx.ellipse(0, 3, 16, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#2a9d8f"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-13, 4); ctx.lineTo(-24, 1 + tailWag * 0.6); ctx.stroke();
        ctx.fillStyle = "#38b09d";
        ctx.beginPath(); ctx.ellipse(16, 1, 7, 5, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(19, 0, 1.7, 0, Math.PI * 2); ctx.fill();
      } else if (species === "rex_baby") {
        // Plucky little orange-red Baby T-Rex
        ctx.strokeStyle = "#e76f51"; ctx.lineWidth = 5.5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-22, 2 + tailWag * 0.6); ctx.stroke();
        ctx.fillStyle = "#f4845f";
        ctx.beginPath(); ctx.ellipse(-1, 4, 12, 9.5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffba08";
        ctx.beginPath(); ctx.ellipse(1, 7, 8, 5, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f4845f";
        ctx.beginPath(); ctx.ellipse(11, -8, 10, 7.5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(14, -10, 2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(14.7, -10.6, 0.7, 0, Math.PI * 2); ctx.fill();
      } else {
        // Triceratops with frill and 3 horns
        ctx.strokeStyle = "#52b788"; ctx.lineWidth = 5; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(-12, 4); ctx.lineTo(-23, 2 + tailWag * 0.5); ctx.stroke();
        ctx.fillStyle = "#52b788";
        ctx.beginPath(); ctx.ellipse(-2, 4, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
        // Frill
        ctx.fillStyle = "#40916c";
        ctx.strokeStyle = "#b7e4c7"; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.ellipse(10, -2, 6, 11, -0.25, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Head & horns
        ctx.fillStyle = "#74c69d";
        ctx.beginPath(); ctx.ellipse(15, 1, 8, 6, 0.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f8f9fa";
        ctx.beginPath();
        ctx.moveTo(18, -3); ctx.lineTo(26, -8); ctx.lineTo(20, 0);
        ctx.moveTo(21, 0); ctx.lineTo(27, -2); ctx.lineTo(21, 3);
        ctx.fill();
        ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(17, -1, 1.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    };

    // Helper: draw speckled dinosaur egg
    const drawDinoEgg = (x, y, rx, ry, rot, baseCol, spotCol) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle = baseCol || "#fefae0";
      ctx.strokeStyle = "#606c38";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = spotCol || "#52b788";
      ctx.beginPath();
      ctx.arc(-rx * 0.25, -ry * 0.25, rx * 0.26, 0, Math.PI * 2);
      ctx.arc(rx * 0.28, ry * 0.15, rx * 0.22, 0, Math.PI * 2);
      ctx.arc(-rx * 0.1, ry * 0.35, rx * 0.18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Objectives (End of the Dinosaurs Rescue & Volcanic Threats)
    for (const obj of w.objectives) {
      if (obj.type === "kill_boss") continue;

      if (obj.type === "seal_fissure" || obj.type === "destroy_nests") {
        // Volcanic Magma Fissure (destructible)
        ctx.fillStyle = obj.completed ? "#1d1a1f" : "#2c1410";
        ctx.beginPath(); ctx.arc(obj.x, obj.y, obj.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = obj.completed ? "#555" : "#ff6b35";
        ctx.lineWidth = 3;
        ctx.stroke();
        if (!obj.completed) {
          // Glowing magma core + animated fire licks
          ctx.fillStyle = `rgba(255, 95, 15, ${(0.72 + 0.28 * pulse).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(obj.x, obj.y, obj.r * 0.56, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffea00";
          ctx.beginPath(); ctx.arc(obj.x, obj.y, obj.r * 0.28 + pulse * 3, 0, Math.PI * 2); ctx.fill();
          for (let f = 0; f < 4; f++) {
            const fa = timeSec * 1.6 + (f * Math.PI) / 2;
            const fx = obj.x + Math.cos(fa) * (obj.r * 0.35);
            const fy = obj.y + Math.sin(fa) * (obj.r * 0.35);
            ctx.fillStyle = "rgba(255, 165, 0, 0.78)";
            ctx.beginPath();
            ctx.moveTo(fx - 5, fy); ctx.lineTo(fx, fy - 14 - pulse * 7); ctx.lineTo(fx + 5, fy);
            ctx.closePath(); ctx.fill();
          }
          const bw = 58;
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.fillRect(obj.x - bw * 0.5, obj.y - obj.r - 14, bw, 6);
          ctx.fillStyle = "#ff5400";
          ctx.fillRect(obj.x - bw * 0.5, obj.y - obj.r - 14, bw * H.clamp(obj.hp / obj.maxHp, 0, 1), 6);
        }
      } else if (obj.type === "destroy_geyser" || obj.type === "sabotage_turret") {
        // Hovering Meteoric Obelisk (destructible)
        const hov = obj.completed ? 0 : Math.sin(timeSec * 4 + obj.x) * 3.5;
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.beginPath(); ctx.ellipse(obj.x, obj.y + 16, obj.r * 0.85, obj.r * 0.45, 0, 0, Math.PI * 2); ctx.fill();
        ctx.save();
        ctx.translate(obj.x, obj.y + hov);
        ctx.fillStyle = obj.completed ? "#252129" : "#2f1b28";
        ctx.strokeStyle = obj.completed ? "#555" : "#ff5400";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(0, -obj.r); ctx.lineTo(obj.r * 0.72, -obj.r * 0.15);
        ctx.lineTo(obj.r * 0.55, obj.r * 0.75); ctx.lineTo(-obj.r * 0.55, obj.r * 0.75);
        ctx.lineTo(-obj.r * 0.72, -obj.r * 0.15);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        if (!obj.completed) {
          ctx.fillStyle = "#ff4800";
          ctx.beginPath(); ctx.arc(0, 0, 10 + pulse * 3.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = "#ffea00";
          ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
        if (!obj.completed) {
          const bw = 58;
          ctx.fillStyle = "rgba(0,0,0,0.75)";
          ctx.fillRect(obj.x - bw * 0.5, obj.y - obj.r - 16, bw, 6);
          ctx.fillStyle = "#ff4d6d";
          ctx.fillRect(obj.x - bw * 0.5, obj.y - obj.r - 16, bw * H.clamp(obj.hp / obj.maxHp, 0, 1), 6);
        }
      } else if (obj.type === "rescue_dino" || obj.type === "activate_terminal") {
        // Trapped Dinosaur Rescue Ring + Animated Vector Dino
        const ringR = 88;
        const done = obj.completed;
        const pct = H.clamp((obj.progress || 0) / (obj.duration || 5), 0, 1);
        ctx.strokeStyle = done ? "rgba(128, 237, 153, 0.75)" : `rgba(56, 224, 209, ${(0.45 + 0.4 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(obj.x, obj.y, ringR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Volcanic rubble ring trapping the dino
        if (!done) {
          ctx.fillStyle = "#3a2520";
          ctx.strokeStyle = "#ff6d00";
          ctx.lineWidth = 1.5;
          for (let k = 0; k < 5; k++) {
            const ra = (k * Math.PI * 2) / 5 + 0.4;
            const rx = obj.x + Math.cos(ra) * 32;
            const ry = obj.y + Math.sin(ra) * 24;
            ctx.beginPath(); ctx.arc(rx, ry, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          }
          drawVectorDino(obj.x, obj.y, obj.species || "triceratops", timeSec, pct * 28);
          if (pct > 0.02) {
            // Cyan-gold Ark teleportation beam!
            const arkStrip = getArkBeamStrip();
            if (arkStrip) {
              ctx.save();
              ctx.globalAlpha = 0.55 + pct * 0.45;
              ctx.drawImage(arkStrip, obj.x - 22, obj.y - 140, 44, 158);
              ctx.restore();
            }
          } else {
            // Pulsing SOS bubble
            ctx.fillStyle = "rgba(15, 12, 20, 0.84)";
            ctx.fillRect(obj.x - 22, obj.y - 44, 44, 16);
            ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.2;
            ctx.strokeRect(obj.x - 22, obj.y - 44, 44, 16);
            ctx.fillStyle = "#ffd166"; ctx.font = "900 10px sans-serif"; ctx.textAlign = "center";
            ctx.fillText("SOS!", obj.x, obj.y - 32);
          }
        } else {
          // Rescued safe teleport pad
          ctx.fillStyle = "rgba(128, 237, 153, 0.2)";
          ctx.beginPath(); ctx.arc(obj.x, obj.y, 26, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#80ed99"; ctx.lineWidth = 2.2; ctx.stroke();
        }

        if (!done && pct > 0) {
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fillRect(obj.x - 34, obj.y - 42, 68, 7);
          ctx.fillStyle = "#38e0d1";
          ctx.fillRect(obj.x - 34, obj.y - 42, 68 * pct, 7);
        }
      } else if (obj.type === "protect_nest" || obj.type === "geological_drill") {
        // Dinosaur Egg Nest + Thermal Shield Dome
        const ringR = obj.started ? 115 : 88;
        const done = obj.completed;
        const pct = H.clamp((obj.progress || 0) / (obj.duration || 13), 0, 1);
        ctx.strokeStyle = done ? "rgba(128, 237, 153, 0.8)" : `rgba(255, 183, 3, ${(0.45 + 0.4 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(obj.x, obj.y, ringR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        // Woven twig/moss nest rim
        ctx.fillStyle = "#5c3d2e";
        ctx.strokeStyle = "#8d6346";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.ellipse(obj.x, obj.y + 4, 30, 22, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#3d281e";
        ctx.beginPath(); ctx.ellipse(obj.x, obj.y + 4, 21, 14, 0, 0, Math.PI * 2); ctx.fill();
        // 3 speckled dino eggs gently wiggling inside
        const wig = Math.sin(timeSec * 6 + obj.x) * 0.12;
        drawDinoEgg(obj.x - 10, obj.y + 2, 7.5, 10, -0.25 + wig, "#fefae0", "#52b788");
        drawDinoEgg(obj.x + 10, obj.y + 3, 7.5, 10, 0.25 - wig, "#fff3b0", "#e76f51");
        drawDinoEgg(obj.x, obj.y - 2, 8.2, 11, wig * 0.8, "#e9f5db", "#2a9d8f");

        // Protective thermal dome when started or completed
        if (obj.started || done) {
          ctx.fillStyle = done ? "rgba(128, 237, 153, 0.22)" : `rgba(56, 224, 209, ${(0.16 + 0.1 * pulse).toFixed(3)})`;
          ctx.strokeStyle = done ? "#80ed99" : "#38e0d1";
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(obj.x, obj.y, 40, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        if (!done && pct > 0) {
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fillRect(obj.x - 36, obj.y - 46, 72, 7);
          ctx.fillStyle = "#00f5d4";
          ctx.fillRect(obj.x - 36, obj.y - 46, 72 * pct, 7);
        }
      } else if (obj.type === "egg_deliver" || obj.type === "black_box_deliver") {
        // Ark Evacuation Capsule
        const ringR = 88;
        const done = obj.completed;
        const pct = H.clamp((obj.progress || 0) / 3.0, 0, 1);
        ctx.strokeStyle = done ? "rgba(128, 237, 153, 0.75)" : `rgba(56, 224, 209, ${(0.45 + 0.4 * pulse).toFixed(3)})`;
        ctx.lineWidth = 2.4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.arc(obj.x, obj.y, ringR, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = done ? "#1b4332" : "#1d3557";
        ctx.strokeStyle = done ? "#80ed99" : "#38e0d1";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(obj.x, obj.y, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = done ? "#80ed99" : "#ffd166";
        ctx.beginPath(); ctx.arc(obj.x, obj.y, 8 + pulse * 2.5, 0, Math.PI * 2); ctx.fill();
        if (!done && pct > 0) {
          ctx.fillStyle = "rgba(0,0,0,0.82)";
          ctx.fillRect(obj.x - 34, obj.y - 38, 68, 7);
          ctx.fillStyle = "#38e0d1";
          ctx.fillRect(obj.x - 34, obj.y - 38, 68 * pct, 7);
        }
      } else if (obj.type === "egg_pickup" || obj.type === "black_box_pickup") {
        // Royal Golden T-Rex Egg in crater nest
        if (!obj.pickedUp) {
          ctx.strokeStyle = `rgba(255, 209, 102, ${(0.55 + 0.4 * pulse).toFixed(3)})`;
          ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(obj.x, obj.y, 44, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "#4a3228";
          ctx.beginPath(); ctx.ellipse(obj.x, obj.y + 6, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
          drawDinoEgg(obj.x, obj.y - 2 + Math.sin(timeSec * 4) * 1.5, 12, 16, Math.sin(timeSec * 3) * 0.1, "#ffe66d", "#2a9d8f");
        }
      }

      ctx.font = "800 12px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = obj.completed ? "#80ed99" : "#ffd166";
      ctx.fillText(`${obj.icon} ${obj.completed ? "SAUVÉ !" : obj.label}`, obj.x, obj.y + obj.r + 18);
    }

    drawStratagemDeployables(ctx, state);

    ctx.restore();
  }

  function drawStratagemDeployables(ctx, state) {
    if (!state) return;
    ctx.save();
    // Gatling Turrets
    for (const tr of state.turrets) {
      ctx.fillStyle = "#2b2d42";
      ctx.beginPath(); ctx.arc(tr.x, tr.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#4cc9f0";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.save();
      ctx.translate(tr.x, tr.y);
      ctx.rotate(tr.angle);
      ctx.fillStyle = "#adb5bd";
      ctx.fillRect(0, -4, 22, 8);
      ctx.restore();
    }

    // Beacons & sky beams
    for (const bc of state.beacons) {
      const p = H.clamp(bc.timer / bc.maxTimer, 0, 1);
      ctx.strokeStyle = bc.color || "#ff4d6d";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bc.x, bc.y, 12 + (1 - p) * 28, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = bc.color || "#ff4d6d";
      ctx.beginPath(); ctx.arc(bc.x, bc.y, 6, 0, Math.PI * 2); ctx.fill();
      const beaconStrip = getBeaconStrip(bc.color || "#ff4d6d");
      if (beaconStrip) {
        ctx.drawImage(beaconStrip, bc.x - 2, bc.y - 260, 4, 260);
      }
    }

    // Shield Domes
    for (const sd of state.shieldDomes) {
      ctx.fillStyle = "rgba(72, 202, 228, 0.14)";
      ctx.strokeStyle = "rgba(72, 202, 228, 0.78)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(sd.x, sd.y, sd.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    ctx.restore();
  }

  function drawSingleTrainingRock(ctx, rk, timeSec) {
    if (!rk) return;
    const hpRatio = H.clamp(rk.hp / Math.max(1, rk.maxHp), 0, 1);
    const sx = rk.shakeTimer > 0 ? Math.sin((timeSec || 0) * 90 + rk.x) * 2.5 : 0;
    const sy = rk.shakeTimer > 0 ? Math.cos((timeSec || 0) * 85 + rk.y) * 2.0 : 0;

    ctx.save();
    // Ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.beginPath();
    ctx.ellipse(rk.x + 5, rk.y + 7, rk.r * 1.02, rk.r * 0.76, 0, 0, Math.PI * 2);
    ctx.fill();

    // Burning aura
    if (rk.burnTimer > 0) {
      const pulse = 0.5 + 0.5 * Math.sin((timeSec || 0) * 14);
      ctx.fillStyle = `rgba(255, 110, 20, ${(0.22 + 0.16 * pulse).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(rk.x + sx, rk.y + sy, rk.r + 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rock polygon
    ctx.save();
    ctx.translate(rk.x + sx, rk.y + sy);
    ctx.fillStyle = rk.fill || "#4a3d47";
    ctx.beginPath();
    for (let i = 0; i < rk.pts.length; i++) {
      const pt = rk.pts[i];
      if (i === 0) ctx.moveTo(pt[0], pt[1]);
      else ctx.lineTo(pt[0], pt[1]);
    }
    ctx.closePath();
    ctx.fill();

    // Inner bevel highlight
    ctx.save();
    ctx.scale(0.68, 0.68);
    ctx.translate(-rk.r * 0.12, -rk.r * 0.14);
    ctx.fillStyle = rk.bevel || "#62525f";
    ctx.fill();
    ctx.restore();

    // Progressive cracks
    if (hpRatio < 0.78 && Array.isArray(rk.cracks)) {
      ctx.strokeStyle = hpRatio < 0.4 ? "#ff9f1c" : "rgba(18, 12, 16, 0.85)";
      ctx.lineWidth = hpRatio < 0.4 ? 2.2 : 1.6;
      const showCount = hpRatio < 0.4 ? rk.cracks.length : Math.max(1, Math.ceil(rk.cracks.length * 0.5));
      for (let i = 0; i < showCount; i++) {
        const cr = rk.cracks[i];
        ctx.beginPath();
        ctx.moveTo(cr.x1, cr.y1);
        ctx.lineTo(cr.xm, cr.ym);
        ctx.lineTo(cr.x2, cr.y2);
        ctx.stroke();
      }
    }

    // Hit flash overlay
    if (rk.hitFlash > 0) {
      ctx.fillStyle = `rgba(255, 224, 150, ${H.clamp(rk.hitFlash * 4.2, 0, 0.65).toFixed(3)})`;
      ctx.fill();
    }

    ctx.strokeStyle = rk.hitFlash > 0 ? "#ffffff" : (rk.rim || "#978393");
    ctx.lineWidth = rk.size === "giant" ? 2.6 : 2;
    ctx.stroke();
    ctx.restore();

    // HP Bar + numeric value above rock
    const bw = Math.max(38, rk.r * 1.45);
    const bh = 6;
    const bx = rk.x - bw * 0.5;
    const by = rk.y - rk.r - 16;
    ctx.fillStyle = "rgba(8, 8, 14, 0.86)";
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
    ctx.fillStyle = hpRatio > 0.5 ? "#ffb703" : (hpRatio > 0.25 ? "#fb8500" : "#ff4d6d");
    ctx.fillRect(bx, by, bw * hpRatio, bh);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
    ctx.lineWidth = 1;
    ctx.strokeRect(bx - 1, by - 1, bw + 2, bh + 2);

    ctx.font = "800 10.5px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillStyle = "rgba(0, 0, 0, 0.85)";
    const hpLabel = `${Math.ceil(rk.hp)}/${rk.maxHp}`;
    ctx.fillText(hpLabel, rk.x + 1, by - 2);
    ctx.fillStyle = "#ffe8b3";
    ctx.fillText(hpLabel, rk.x, by - 3);

    ctx.restore();
  }

  function drawTrainingRocks(ctx, timeSec, state) {
    if (!state || !Array.isArray(state.trainingRocks)) return;
    for (const rk of state.trainingRocks) {
      drawSingleTrainingRock(ctx, rk, timeSec);
    }
  }

  H.map = {
    HUB_RADIUS,
    TELESCOPE_POS,
    TRAINING_ROCK_TIERS,
    createInitialState,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    isValidDropZone,
    isWalkable,
    pointHitsBlock,
    resolveEntityMapCollision,
    resolveTerrainConstraint,
    generateChunk,
    drawChunk,
    generateMissionWorld,
    spawnMissionMonsters,
    spawnTrainingRocks,
    spawnSingleTrainingRock,
    drawHubProps,
    drawMissionGround,
    drawMissionPropsAndStructures,
    drawFireZones,
    drawStratagemDeployables,
    drawSingleTrainingRock,
    drawTrainingRocks,
  };
})();
