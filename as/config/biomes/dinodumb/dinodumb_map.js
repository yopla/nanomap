// Générateur de terrain volcanique fusionné avec Dino Ways to Die (config/biomes/dinodumb/dinodumb_map.js)
(function () {
  const D = (window.DinoDumbBiome = window.DinoDumbBiome || {});
  const GENERATOR_ID = "dinodumb/biome_dinodumb";
  const DINO_COLORS = ["#4ade80", "#38bdf8", "#fbbf24", "#f472b6", "#fb923c"];

  const ROCK_PALETTES = [
    // Dark charcoal basalt
    {
      colBase: "#1e161a",
      colSideDark: "#241b20",
      colSideMid: "#2e2329",
      colSideLit: "#3a2c32",
      colTop: "#44363c",
      colCrown: "#56454b",
      colOutline: "#705960",
      colRidge: "rgba(24, 15, 18, 0.55)",
      colEmber: "rgba(255, 122, 43, 0.85)",
    },
    // Obsidian slate
    {
      colBase: "#181620",
      colSideDark: "#1d1b28",
      colSideMid: "#262334",
      colSideLit: "#322e42",
      colTop: "#3c374e",
      colCrown: "#4c4762",
      colOutline: "#6a6282",
      colRidge: "rgba(16, 14, 24, 0.58)",
      colEmber: "rgba(255, 154, 58, 0.85)",
    },
    // Scorched ironstone
    {
      colBase: "#241514",
      colSideDark: "#2c1917",
      colSideMid: "#39211d",
      colSideLit: "#472923",
      colTop: "#52322b",
      colCrown: "#654037",
      colOutline: "#865446",
      colRidge: "rgba(28, 12, 10, 0.55)",
      colEmber: "rgba(255, 96, 36, 0.88)",
    },
  ];

  const BIG_ROCKS_CACHE_MAX = 256;
  const bigRocksCache = new Map();

  function clearCache() {
    bigRocksCache.clear();
  }

  function getBaseGen() {
    const gens = window.AssemblageBiomeGenerators;
    return (gens && gens.biome_base) || null;
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeVolcanicEnv(env) {
    const base = env || {};
    return Object.assign({}, base, {
      theme: "volcanic",
      groundColA: base.groundColA || [38, 22, 20],
      groundColB: base.groundColB || [61, 30, 20],
      groundColC: base.groundColC || [28, 26, 36],
      accentRgb: base.accentRgb || [255, 106, 43],
    });
  }

  function hash2(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  // --- Géométrie de polygones convexes (gros rochers volcaniques) ---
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

  function buildPolygonObject(rawPts) {
    const pts = buildConvexHull(rawPts);
    let cx = 0;
    let cy = 0;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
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

    let maxR = 0;
    for (const p of pts) {
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d > maxR) maxR = d;
    }

    const edges = [];
    let inscribedR = Infinity;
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
      if (dotCenter > 0) {
        nx = -nx;
        ny = -ny;
      }
      const distIn = -((cx - a.x) * nx + (cy - a.y) * ny);
      if (distIn < inscribedR) inscribedR = distIn;
      edges.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, nx, ny, len });
    }
    if (!Number.isFinite(inscribedR)) inscribedR = 0;
    return { pts, edges, cx, cy, minX, maxX, minY, maxY, maxR, inscribedR };
  }

  function closestPointOnSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0.0001 ? clamp(((px - x1) * dx + (py - y1) * dy) / lenSq, 0, 1) : 0;
    return { x: x1 + dx * t, y: y1 + dy * t };
  }

  function pointNearPoly(poly, wx, wy, pad = 0) {
    if (!poly || !poly.edges || poly.edges.length === 0) return false;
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
    if (!ent || !poly || !poly.edges || poly.edges.length === 0) return false;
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

  function getSmallRockRadius(r) {
    if (!r || !Array.isArray(r.pts) || r.pts.length === 0) return 18;
    let maxD = 0;
    for (const pt of r.pts) {
      if (!pt) continue;
      const d = Math.hypot(Number(pt[0]) || 0, Number(pt[1]) || 0);
      if (d > maxD) maxD = d;
    }
    return maxD > 0 ? maxD : 18;
  }

  function getChunkBigRocks(cx, cy, env, state) {
    const vEnv = env || {};
    const CHUNK_SIZE = Number(vEnv.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = Number(vEnv.LANDING_CLEAR_RADIUS) || 230;
    const seed = Number(vEnv.worldSeed || (state && state.seed) || 849463);
    const rockDensity = clamp(Number(vEnv.rockDensity ?? 1.3), 0, 2.5);
    const cacheKey = `${seed}|${rockDensity.toFixed(2)}|${CHUNK_SIZE}|${LANDING_CLEAR_RADIUS}|${cx},${cy}`;
    if (bigRocksCache.has(cacheKey)) {
      return bigRocksCache.get(cacheKey);
    }

    if (bigRocksCache.size >= BIG_ROCKS_CACHE_MAX) {
      const oldest = bigRocksCache.keys().next().value;
      if (oldest !== undefined) bigRocksCache.delete(oldest);
    }

    if (rockDensity <= 0) {
      const empty = [];
      bigRocksCache.set(cacheKey, empty);
      return empty;
    }

    const chunkSeed = (Math.imul(seed, 73856093) ^ Math.imul(cx, 19349663) ^ Math.imul(cy, 83492791) ^ 0x4f1bbcdc) >>> 0;
    const rng = mulberry32(chunkSeed);
    const randRange = (a, b) => a + rng() * (b - a);
    const randInt = (a, b) => Math.floor(a + rng() * (b - a + 1));

    const targetCount = Math.min(
      4,
      Math.max(1, Math.round((0.9 + rng() * 1.45) * clamp(rockDensity, 0.35, 2.2)))
    );

    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const bigRocks = [];

    for (let b = 0; b < targetCount; b++) {
      for (let attempt = 0; attempt < 10; attempt++) {
        const rBase = randRange(38, 72);
        const aspectX = randRange(0.84, 1.28);
        const aspectY = randRange(0.76, 1.12);
        const rot = randRange(0, Math.PI * 2);
        const sides = randInt(5, 8);
        const estMaxR = rBase * Math.max(aspectX, aspectY) * 1.12;
        const margin = Math.min(CHUNK_SIZE * 0.44, Math.max(88, Math.ceil(estMaxR + 14)));
        if (margin * 2 >= CHUNK_SIZE - 8) continue;

        const wx = ox + randRange(margin, CHUNK_SIZE - margin);
        const wy = oy + randRange(margin, CHUNK_SIZE - margin);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS + estMaxR + 44) continue;

        const cosR = Math.cos(rot);
        const sinR = Math.sin(rot);
        const rawPts = [];
        for (let s = 0; s < sides; s++) {
          const step = (Math.PI * 2) / sides;
          const ang = step * s + randRange(-0.22, 0.22) * step;
          const rad = rBase * randRange(0.76, 1.12);
          const lx = Math.cos(ang) * rad * aspectX;
          const ly = Math.sin(ang) * rad * aspectY;
          rawPts.push({
            x: Math.round(wx + lx * cosR - ly * sinR),
            y: Math.round(wy + lx * sinR + ly * cosR),
          });
        }

        const poly = buildPolygonObject(rawPts);
        if (poly.pts.length < 4 || poly.inscribedR < 16) continue;
        if (Math.hypot(poly.cx, poly.cy) < LANDING_CLEAR_RADIUS + poly.maxR + 38) continue;
        if (poly.minX < ox + 8 || poly.maxX > ox + CHUNK_SIZE - 8 ||
            poly.minY < oy + 8 || poly.maxY > oy + CHUNK_SIZE - 8) {
          continue;
        }

        let tooClose = false;
        for (const other of bigRocks) {
          if (Math.hypot(poly.cx - other.cx, poly.cy - other.cy) < poly.maxR + other.maxR + 58) {
            tooClose = true;
            break;
          }
        }
        if (tooClose) continue;

        const wallH = Math.round(clamp(poly.maxR * 0.42, 18, 34));
        const topWorldPts = poly.pts.map((pt) => ({
          x: poly.cx + (pt.x - poly.cx) * 0.88,
          y: poly.cy + (pt.y - poly.cy) * 0.88,
        }));
        const crownWorldPts = poly.pts.map((pt) => ({
          x: poly.cx + (pt.x - poly.cx) * 0.55 - 2.5,
          y: poly.cy + (pt.y - poly.cy) * 0.55 - 2.0,
        }));
        const topPts2D = topWorldPts.map((pt) => ({ x: pt.x, y: pt.y - wallH }));
        const crownPts2D = crownWorldPts.map((pt) => ({ x: pt.x, y: pt.y - wallH - 1.5 }));

        const palette = ROCK_PALETTES[Math.floor(rng() * ROCK_PALETTES.length) % ROCK_PALETTES.length];
        const hasEmberVein = rng() < 0.40;
        const veinEdgeIdx = Math.floor(rng() * poly.pts.length) % poly.pts.length;

        bigRocks.push(Object.assign(poly, {
          wallH,
          topWorldPts,
          crownWorldPts,
          topPts2D,
          crownPts2D,
          colBase: palette.colBase,
          colSideDark: palette.colSideDark,
          colSideMid: palette.colSideMid,
          colSideLit: palette.colSideLit,
          colTop: palette.colTop,
          colCrown: palette.colCrown,
          colOutline: palette.colOutline,
          colRidge: palette.colRidge,
          colEmber: palette.colEmber,
          hasEmberVein,
          veinEdgeIdx,
        }));
        break;
      }
    }

    bigRocksCache.set(cacheKey, bigRocks);
    return bigRocks;
  }

  function createInitialState() {
    return {
      seed: 849463,
      launchPending: false,
      rescuesAttempted: 0,
      rescuesWon: 0,
      rescuesFailed: 0,
      unloaded: false,
    };
  }

  function sampleElev(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleElev === "function") {
      return baseGen.sampleElev(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.002, wy * 0.002, seed + 13) * 2 - 1;
  }

  function sampleBiome(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleBiome === "function") {
      return baseGen.sampleBiome(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.001, wy * 0.001, seed + 41) * 2 - 1;
  }

  function sampleDetail(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleDetail === "function") {
      return baseGen.sampleDetail(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.012, wy * 0.012, seed + 97) * 2 - 1;
  }

  function sampleGroundColor(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleGroundColor === "function") {
      return baseGen.sampleGroundColor(wx, wy, makeVolcanicEnv(env));
    }
    const d = sampleDetail(wx, wy, state, env);
    return d > 0.1 ? "#3d1e14" : (d < -0.1 ? "#1c1a24" : "#261614");
  }

  function generateChunk(cx, cy, env, state) {
    const vEnv = makeVolcanicEnv(env);
    const CHUNK_SIZE = Number(vEnv.CHUNK_SIZE) || 512;
    const TILE_COUNT = Number(vEnv.TILE_COUNT) || 8;
    const TILE_SIZE = Number(vEnv.TILE_SIZE) || CHUNK_SIZE / TILE_COUNT;
    const LANDING_CLEAR_RADIUS = Number(vEnv.LANDING_CLEAR_RADIUS) || 230;
    const baseGen = getBaseGen();
    let ch;
    if (baseGen && typeof baseGen.generateChunk === "function") {
      ch = baseGen.generateChunk(cx, cy, vEnv);
    } else {
      const ox = cx * CHUNK_SIZE;
      const oy = cy * CHUNK_SIZE;
      const tiles = [];
      for (let ty = 0; ty < TILE_COUNT; ty++) {
        for (let tx = 0; tx < TILE_COUNT; tx++) {
          tiles.push(sampleGroundColor(ox + (tx + 0.5) * TILE_SIZE, oy + (ty + 0.5) * TILE_SIZE, state, vEnv));
        }
      }
      ch = {
        cx,
        cy,
        ox,
        oy,
        generator: GENERATOR_ID,
        theme: "volcanic",
        accent: vEnv.accentRgb || [255, 106, 43],
        tiles,
        craters: [],
        rocks: [],
        crystals: [],
        flora: [],
        pickups: [],
        colliders: [],
      };
    }

    ch.generator = GENERATOR_ID;
    ch.theme = "volcanic";
    ch._staticCanvas = null;
    ch._staticCanvasTag = "";

    const bigRocks = getChunkBigRocks(cx, cy, vEnv, state);
    ch.bigRocks = bigRocks;

    if (bigRocks.length > 0) {
      const overlapsBigRock = (x, y, pad) => {
        for (let k = 0; k < bigRocks.length; k++) {
          if (pointNearPoly(bigRocks[k], x, y, pad)) return true;
        }
        return false;
      };

      if (Array.isArray(ch.craters)) {
        ch.craters = ch.craters.filter((c) => !overlapsBigRock(c.x, c.y, (c.r || 24) * 0.65));
      }
      if (Array.isArray(ch.flora)) {
        ch.flora = ch.flora.filter((f) => !overlapsBigRock(f.x, f.y, (f.r || 6) + 10));
      }
      if (Array.isArray(ch.rocks)) {
        ch.rocks = ch.rocks.filter((r) => !overlapsBigRock(r.x, r.y, getSmallRockRadius(r) + 10));
      }
      if (Array.isArray(ch.crystals)) {
        ch.crystals = ch.crystals.filter((cr) => !overlapsBigRock(cr.x, cr.y, 16 * (cr.sc || 1)));
      }
      if (Array.isArray(ch.colliders)) {
        ch.colliders = ch.colliders.filter((col) => !overlapsBigRock(col.x, col.y, (col.r || 12) * 0.65));
      } else {
        ch.colliders = [];
      }

      for (const rock of bigRocks) {
        ch.colliders.push({
          x: rock.cx,
          y: rock.cy,
          r: Math.max(12, Math.floor(rock.inscribedR * 0.92)),
          _isBigRock: true,
        });
      }
    }

    if (Array.isArray(ch.pickups)) {
      const seed = Number(vEnv.worldSeed || (state && state.seed) || 849463);
      const smallRocks = Array.isArray(ch.rocks) ? ch.rocks : [];
      const smallRockRadii = smallRocks.map((r) => getSmallRockRadius(r));
      const colliders = Array.isArray(ch.colliders) ? ch.colliders : [];

      const isPickupSpotClear = (wx, wy, placedPickups) => {
        if (wx < ch.ox + 48 || wx > ch.ox + CHUNK_SIZE - 48 ||
            wy < ch.oy + 48 || wy > ch.oy + CHUNK_SIZE - 48) {
          return false;
        }
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 20) return false;

        for (let k = 0; k < bigRocks.length; k++) {
          const rock = bigRocks[k];
          if (pointNearPoly(rock, wx, wy, 44)) return false;
          if (pointNearPoly(rock, wx, wy + rock.wallH, 30)) return false;
        }
        for (let k = 0; k < smallRocks.length; k++) {
          const r = smallRocks[k];
          if (Math.hypot(wx - r.x, wy - r.y) < smallRockRadii[k] + 34) return false;
        }
        for (let k = 0; k < colliders.length; k++) {
          const col = colliders[k];
          if (Math.hypot(wx - col.x, wy - col.y) < (col.r || 14) + 30) return false;
        }
        for (let k = 0; k < placedPickups.length; k++) {
          const other = placedPickups[k];
          if (Math.hypot(wx - other.x, wy - other.y) < 68) return false;
        }
        return true;
      };

      const validPickups = [];
      for (let i = 0; i < ch.pickups.length; i++) {
        const p = ch.pickups[i];
        if (!p) continue;

        let ok = isPickupSpotClear(p.x, p.y, validPickups);
        if (!ok) {
          const pSeed = (Math.imul(seed, 2654435761) ^ Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263) ^ Math.imul((p.index ?? i) + 1, 2246822519)) >>> 0;
          const pRng = mulberry32(pSeed);
          for (let attempt = 0; attempt < 36; attempt++) {
            const candX = ch.ox + 48 + pRng() * (CHUNK_SIZE - 96);
            const candY = ch.oy + 48 + pRng() * (CHUNK_SIZE - 96);
            if (isPickupSpotClear(candX, candY, validPickups)) {
              p.x = candX;
              p.y = candY;
              ok = true;
              break;
            }
          }
        }
        if (!ok) continue;

        const h = hash2(cx * 31 + i, cy * 17 + (p.index || 0), seed);
        p._dinoColor = DINO_COLORS[Math.floor(h * DINO_COLORS.length) % DINO_COLORS.length];
        p._dinoPhase = h * Math.PI * 2;

        // Place the mini-dino away from the closest nearby rock if any
        let nearestRockDx = null;
        let nearestRockDist = 110;
        for (const rock of bigRocks) {
          const d = Math.hypot(rock.cx - p.x, rock.cy - p.y);
          if (d < nearestRockDist) {
            nearestRockDist = d;
            nearestRockDx = rock.cx - p.x;
          }
        }
        for (const r of smallRocks) {
          const d = Math.hypot(r.x - p.x, r.y - p.y);
          if (d < nearestRockDist) {
            nearestRockDist = d;
            nearestRockDx = r.x - p.x;
          }
        }
        p._dinoFlip = nearestRockDx !== null ? nearestRockDx > 0 : (h > 0.5);

        validPickups.push(p);
      }
      ch.pickups = validPickups;
    }

    return ch;
  }

  function isWalkable(wx, wy, state, env) {
    const vEnv = env || {};
    const CHUNK_SIZE = Number(vEnv.CHUNK_SIZE) || 512;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const chunkKey = cx + "," + cy;
    const ch = vEnv.chunks && typeof vEnv.chunks.get === "function" ? vEnv.chunks.get(chunkKey) : null;
    const bigRocks = (ch && Array.isArray(ch.bigRocks)) ? ch.bigRocks : getChunkBigRocks(cx, cy, vEnv, state);
    for (let i = 0; i < bigRocks.length; i++) {
      if (pointNearPoly(bigRocks[i], wx, wy, 16)) return false;
    }
    return true;
  }

  function resolveTerrainConstraint(alien, _prevX, _prevY, state, env) {
    if (!alien) return;
    const vEnv = env || {};
    const CHUNK_SIZE = Number(vEnv.CHUNK_SIZE) || 512;
    const pad = 15;
    const acx = Math.floor(alien.x / CHUNK_SIZE);
    const acy = Math.floor(alien.y / CHUNK_SIZE);
    for (let pass = 0; pass < 2; pass++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = acx + dx;
          const cy = acy + dy;
          const ch = vEnv.chunks && typeof vEnv.chunks.get === "function"
            ? vEnv.chunks.get(cx + "," + cy)
            : null;
          const bigRocks = (ch && Array.isArray(ch.bigRocks))
            ? ch.bigRocks
            : getChunkBigRocks(cx, cy, vEnv, state);
          for (let i = 0; i < bigRocks.length; i++) {
            pushOutOfPoly(alien, bigRocks[i], pad);
          }
        }
      }
    }
  }

  function drawBigRock2D(ctx, rock) {
    if (!ctx || !rock || !Array.isArray(rock.pts) || rock.pts.length < 3) return;
    const n = rock.pts.length;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Drop shadow
    ctx.fillStyle = "rgba(6, 3, 5, 0.44)";
    tracePolyPath(ctx, rock.pts, 7, 9);
    ctx.fill();

    // Subtle volcanic ember ground rim
    ctx.strokeStyle = "rgba(255, 106, 43, 0.14)";
    ctx.lineWidth = 2;
    tracePolyPath(ctx, rock.pts);
    ctx.stroke();

    // Base footprint
    ctx.fillStyle = rock.colBase;
    ctx.fill();

    // South-facing 3D polygonal cliff quads
    for (let i = 0; i < rock.edges.length; i++) {
      const e = rock.edges[i];
      if (e.ny <= 0.04) continue;
      const j = (i + 1) % n;
      const tA = rock.topPts2D[i];
      const tB = rock.topPts2D[j];
      ctx.fillStyle = e.nx < -0.25 ? rock.colSideLit : (e.nx > 0.25 ? rock.colSideDark : rock.colSideMid);
      ctx.beginPath();
      ctx.moveTo(e.x1, e.y1);
      ctx.lineTo(e.x2, e.y2);
      ctx.lineTo(tB.x, tB.y);
      ctx.lineTo(tA.x, tA.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(12, 8, 12, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Raised polygonal top plateau
    ctx.fillStyle = rock.colTop;
    tracePolyPath(ctx, rock.topPts2D);
    ctx.fill();

    // Inner bevelled crown polygon
    ctx.fillStyle = rock.colCrown;
    tracePolyPath(ctx, rock.crownPts2D);
    ctx.fill();

    // Faceted polygonal ridge lines
    ctx.strokeStyle = rock.colRidge;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      ctx.moveTo(rock.topPts2D[i].x, rock.topPts2D[i].y);
      ctx.lineTo(rock.crownPts2D[i].x, rock.crownPts2D[i].y);
    }
    ctx.stroke();

    // Optional volcanic ember vein
    if (rock.hasEmberVein) {
      const vi = rock.veinEdgeIdx % n;
      ctx.strokeStyle = rock.colEmber;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rock.crownPts2D[vi].x, rock.crownPts2D[vi].y);
      ctx.lineTo(rock.topPts2D[vi].x, rock.topPts2D[vi].y);
      ctx.stroke();
    }

    // Crisp polygonal outline on top plateau
    ctx.strokeStyle = rock.colOutline;
    ctx.lineWidth = 1.8;
    tracePolyPath(ctx, rock.topPts2D);
    ctx.stroke();

    ctx.restore();
  }

  function drawBigRock25D(ctx, rock, projectPoint) {
    if (!ctx || !rock || typeof projectPoint !== "function" || !Array.isArray(rock.pts) || rock.pts.length < 3) return;
    const n = rock.pts.length;
    const shadowPts = new Array(n);
    const basePts = new Array(n);
    const topPts = new Array(n);
    const crownPts = new Array(n);

    const zTop = rock.wallH * 1.2;
    const zCrown = rock.wallH * 1.42;

    for (let i = 0; i < n; i++) {
      const bp = rock.pts[i];
      const tp = rock.topWorldPts[i];
      const cp = rock.crownWorldPts[i];
      shadowPts[i] = projectPoint(bp.x + 7, bp.y + 9, 0);
      basePts[i] = projectPoint(bp.x, bp.y, 0);
      topPts[i] = projectPoint(tp.x, tp.y, zTop);
      crownPts[i] = projectPoint(cp.x, cp.y, zCrown);
    }

    const sc = topPts[0].scale || 1;
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Shadow
    ctx.fillStyle = "rgba(6, 3, 5, 0.44)";
    tracePolyPath(ctx, shadowPts);
    ctx.fill();

    // Base footprint + subtle volcanic ground rim
    ctx.fillStyle = rock.colBase;
    tracePolyPath(ctx, basePts);
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 106, 43, 0.14)";
    ctx.lineWidth = Math.max(1, 1.8 * (basePts[0].scale || 1));
    ctx.stroke();

    // All side quads sorted back-to-front by screen Y
    const quads = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const e = rock.edges[i];
      const b1 = basePts[i];
      const b2 = basePts[j];
      const t2 = topPts[j];
      const t1 = topPts[i];
      const depth = (b1.y + b2.y) * 0.5;
      const col = e && e.nx < -0.25
        ? rock.colSideLit
        : (e && e.nx > 0.25 ? rock.colSideDark : rock.colSideMid);
      quads.push({ depth, b1, b2, t2, t1, col });
    }
    quads.sort((a, b) => a.depth - b.depth);

    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      ctx.fillStyle = q.col;
      ctx.beginPath();
      ctx.moveTo(q.b1.x, q.b1.y);
      ctx.lineTo(q.b2.x, q.b2.y);
      ctx.lineTo(q.t2.x, q.t2.y);
      ctx.lineTo(q.t1.x, q.t1.y);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "rgba(12, 8, 12, 0.55)";
      ctx.lineWidth = Math.max(0.9, 1.1 * sc);
      ctx.stroke();
    }

    // Raised top plateau
    ctx.fillStyle = rock.colTop;
    tracePolyPath(ctx, topPts);
    ctx.fill();

    // Inner bevelled crown
    ctx.fillStyle = rock.colCrown;
    tracePolyPath(ctx, crownPts);
    ctx.fill();

    // Faceted ridge lines
    ctx.strokeStyle = rock.colRidge;
    ctx.lineWidth = Math.max(0.9, 1.2 * sc);
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      ctx.moveTo(topPts[i].x, topPts[i].y);
      ctx.lineTo(crownPts[i].x, crownPts[i].y);
    }
    ctx.stroke();

    // Optional volcanic ember vein
    if (rock.hasEmberVein) {
      const vi = rock.veinEdgeIdx % n;
      ctx.strokeStyle = rock.colEmber;
      ctx.lineWidth = Math.max(1, 1.5 * sc);
      ctx.beginPath();
      ctx.moveTo(crownPts[vi].x, crownPts[vi].y);
      ctx.lineTo(topPts[vi].x, topPts[vi].y);
      ctx.stroke();
    }

    // Crisp polygonal outline
    ctx.strokeStyle = rock.colOutline;
    ctx.lineWidth = Math.max(1.1, 1.8 * sc);
    tracePolyPath(ctx, topPts);
    ctx.stroke();

    ctx.restore();
  }

  function drawWorldBigRocksFallback(ctx, env) {
    if (!ctx || !env || !env.chunks) return;
    const cam = env.cam;
    const zoom = Math.max(0.2, Number(env.currentZoom) || 1);
    const viewW = Number(env.viewW) || 1280;
    const viewH = Number(env.viewH) || 720;
    const visRadius = (Math.hypot(viewW, viewH) * 0.5) / zoom + 260;

    const visible = [];
    for (const ch of env.chunks.values()) {
      if (!ch || !Array.isArray(ch.bigRocks) || ch.bigRocks.length === 0) continue;
      for (const rock of ch.bigRocks) {
        if (cam && Math.hypot(rock.cx - cam.x, rock.cy - cam.y) > visRadius) continue;
        visible.push(rock);
      }
    }
    if (visible.length === 0) return;
    visible.sort((a, b) => a.cy - b.cy);
    for (let i = 0; i < visible.length; i++) {
      drawBigRock2D(ctx, visible[i]);
    }
  }

  function drawMiniCartoonDino(ctx, x, y, color, bounce, flipX, scale = 1) {
    ctx.save();
    ctx.translate(x, y - bounce);
    ctx.scale((flipX ? -1 : 1) * scale, scale);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#1e1b2e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -22, 32, 40, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(4, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1e1b2e";
    ctx.beginPath();
    ctx.arc(5, -10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChunk(ctx, ch, env) {
    const vEnv = makeVolcanicEnv(env);
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.drawChunk === "function") {
      baseGen.drawChunk(ctx, ch, vEnv);
    } else {
      const TILE_COUNT = vEnv.TILE_COUNT || 8;
      const TILE_SIZE = vEnv.TILE_SIZE || 64;
      for (let ty = 0; ty < TILE_COUNT; ty++) {
        for (let tx = 0; tx < TILE_COUNT; tx++) {
          ctx.fillStyle = ch.tiles[ty * TILE_COUNT + tx] || "#261614";
          ctx.fillRect(ch.ox + tx * TILE_SIZE, ch.oy + ty * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
        }
      }
    }

    if (!Array.isArray(ch.pickups) || ch.pickups.length === 0) return;
    const timeSec = Number(vEnv.timeSec || (typeof performance !== "undefined" ? performance.now() * 0.001 : 0));

    for (const p of ch.pickups) {
      if (!p || p.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2 + (p._dinoPhase || 0));

      ctx.save();

      // Halo de détresse autour du loot volcanique
      ctx.strokeStyle = pulse > 0.5 ? "rgba(255, 107, 107, 0.85)" : "rgba(253, 224, 71, 0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 21 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      // Mini dino en danger à côté du loot
      const dx = p.x + (p._dinoFlip ? -20 : 20);
      const dy = p.y - 10;
      const bounce = Math.abs(Math.sin(timeSec * 6.5 + (p._dinoPhase || 0))) * 4.5;
      drawMiniCartoonDino(ctx, dx, dy, p._dinoColor || "#4ade80", bounce, p._dinoFlip, 0.58);

      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff8f0";
      ctx.strokeStyle = "#1e1b2e";
      ctx.lineWidth = 3;
      ctx.strokeText("🆘", dx, dy - bounce - 17);
      ctx.fillText("🆘", dx, dy - bounce - 17);
      ctx.restore();
    }
  }

  function drawWorldGround() {}
  function drawWorldProps() {}

  D.map = {
    createInitialState,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldGround,
    drawWorldProps,
    isWalkable,
    resolveTerrainConstraint,
    drawBigRock2D,
    drawBigRock25D,
    drawWorldBigRocksFallback,
    clearCache,
    pointNearPoly,
  };
})();
