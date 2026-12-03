// Générateur de terrain Assemblage : biome_archipel (config/biomes/biome_archipel.html)
// Archipel lunaire procédural composé d'îlots cratérisés reliés par des ponts d'argent,
// mer nocturne étoilée, collisions côtières fluides et météo céleste générative.
(function () {
  const GENERATOR_ID = "biome_archipel";
  if (window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators[GENERATOR_ID]) return;

  // --- Utilitaires déterministes ---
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

  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1;
  }

  function hash2u(ix, iy, seed) {
    return (hash2(ix, iy, seed) + 1) * 0.5;
  }

  function valueNoise2D(x, y, seed) {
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
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, seed, octaves) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise2D(x * freq, y * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function mixRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }
  function shadeRGB(c, amount) {
    if (amount >= 0) {
      return [lerp(c[0], 255, amount), lerp(c[1], 255, amount), lerp(c[2], 255, amount)];
    }
    const f = 1 + amount;
    return [c[0] * f, c[1] * f, c[2] * f];
  }
  function rgbStr(c, a = 1) {
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  }

  // --- Architecture de l'archipel : réseau triangulaire pivoté, îles irrégulières & ponts non-orthogonaux ---
  const BASE_CELL_SIZE = 790;
  const BRIDGE_HALF_WIDTH = 28;
  const LAND_THRESHOLD = 0.04;
  const SQRT3_2 = 0.8660254037844386;
  const HEX_DIRS = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
    [1, -1],
    [-1, 1],
  ];
  // 3 arêtes canoniques sortantes par cellule (chaque arête non orientée est visitée exactement une fois)
  const CANONICAL_EDGE_DIRS = [
    [1, 0],
    [0, 1],
    [1, -1],
  ];

  let archipelCacheSeed = -1;
  let archipelCacheCellSize = -1;
  let archipelLatticeCache = null;
  const islandCellCache = new Map();
  const bridgeEdgeCache = new Map();

  function getCellSize(env) {
    const sc = clamp(Number(env && env.biomeScale) || 1.0, 0.5, 2.2);
    return BASE_CELL_SIZE * (0.72 + sc * 0.28);
  }

  function ensureArchipelCache(env) {
    const seed = (env && env.worldSeed) || 482913;
    const cellSize = getCellSize(env);
    if (archipelCacheSeed !== seed || archipelCacheCellSize !== cellSize || !archipelLatticeCache) {
      archipelCacheSeed = seed;
      archipelCacheCellSize = cellSize;
      islandCellCache.clear();
      bridgeEdgeCache.clear();
      // Rotation globale choisie dans [11°, 19°] ou [41°, 49°] pour qu'aucun des 3 axes
      // (θ, θ+60°, θ+120°) ne soit proche de 0° ou 90° (orientations non-orthogonales)
      const branch = hash2u(13, 29, seed + 5) < 0.5 ? 11 : 41;
      const deg = branch + hash2u(37, 61, seed + 11) * 8;
      const angle = deg * (Math.PI / 180);
      const cosT = Math.cos(angle);
      const sinT = Math.sin(angle);
      archipelLatticeCache = {
        seed,
        cellSize,
        cosT,
        sinT,
        e1x: cosT * cellSize,
        e1y: sinT * cellSize,
        e2x: (0.5 * cosT - SQRT3_2 * sinT) * cellSize,
        e2y: (0.5 * sinT + SQRT3_2 * cosT) * cellSize,
      };
    }
    return archipelLatticeCache;
  }

  function worldToGrid(wx, wy, basis) {
    const rx = wx * basis.cosT + wy * basis.sinT;
    const ry = -wx * basis.sinT + wy * basis.cosT;
    const fgy = ry / (basis.cellSize * SQRT3_2);
    const fgx = rx / basis.cellSize - 0.5 * fgy;
    return { fgx, fgy };
  }

  function hexDistance(gx, gy) {
    return Math.max(Math.abs(gx), Math.abs(gy), Math.abs(gx + gy));
  }

  function getIslandForCell(gx, gy, env) {
    const basis = ensureArchipelCache(env);
    const cacheKey = (gx + 32768) * 65536 + (gy + 32768);
    const cached = islandCellCache.get(cacheKey);
    if (cached) return cached;

    const seed = basis.seed;
    const cellSize = basis.cellSize;

    if (gx === 0 && gy === 0) {
      const rot = 0.45 + hash2u(0, 0, seed + 199) * Math.PI * 2;
      const elong = 1.07;
      const scaleX0 = Math.sqrt(elong);
      const scaleY0 = 1 / scaleX0;
      const r0 = Math.max(295, cellSize * 0.37);
      const maxInf0 = Math.max(40, r0 * (1.0 + 0.10 + 0.045 + 0.22)) * scaleX0 * 2.05;
      const isl0 = {
        gx: 0,
        gy: 0,
        x: 0,
        y: 0,
        r: r0,
        phase: 0.7,
        phase2: 2.1,
        lobes: 3,
        lobes2: 5,
        amp1: 0.10,
        amp2: 0.045,
        rot,
        cosRot: Math.cos(rot),
        sinRot: Math.sin(rot),
        scaleX: scaleX0,
        scaleY: scaleY0,
        invScaleX: 1 / scaleX0,
        invScaleY: 1 / scaleY0,
        maxInfR: maxInf0,
        maxInfR2: maxInf0 * maxInf0,
        exists: true,
      };
      islandCellCache.set(cacheKey, isl0);
      return isl0;
    }

    const existsRoll = hash2u(gx, gy, seed + 17);
    const distFromOrigin = hexDistance(gx, gy);
    // ~80% des cellules contiennent une île (légèrement plus autour du spawn pour garantir l'accès)
    const exists = distFromOrigin === 1 ? (existsRoll > 0.10) : (existsRoll > 0.20);

    // Tailles d'îles très variées : minuscules îlots, petites/moyennes, grandes et îles majeures
    const sizeTier = hash2u(gx, gy, seed + 79);
    const sizeSub = hash2u(gx, gy, seed + 83);
    let rNorm;
    if (sizeTier < 0.24) {
      // Petit îlot / récif
      rNorm = 0.11 + sizeSub * 0.055;
    } else if (sizeTier < 0.58) {
      // Île petite à moyenne
      rNorm = 0.175 + sizeSub * 0.085;
    } else if (sizeTier < 0.85) {
      // Île moyenne-grande
      rNorm = 0.27 + sizeSub * 0.095;
    } else {
      // Grande île / massif
      rNorm = 0.37 + sizeSub * 0.10;
    }
    const r = cellSize * rNorm;

    // Fort décalage irrégulier dans un disque (plus ample pour les petits îlots, maîtrisé pour les grandes îles)
    const maxJitter = cellSize * (rNorm > 0.34 ? 0.24 : 0.33);
    const jAng = hash2u(gx, gy, seed + 31) * Math.PI * 2;
    const jRad = Math.sqrt(hash2u(gx, gy, seed + 53)) * maxJitter;
    const jx = Math.cos(jAng) * jRad;
    const jy = Math.sin(jAng) * jRad;

    const baseX = gx * basis.e1x + gy * basis.e2x;
    const baseY = gx * basis.e1y + gy * basis.e2y;

    // Silhouette organique : élongation anisotrope + 2 harmoniques de lobes
    const rot = hash2u(gx, gy, seed + 199) * Math.PI * 2;
    const elongRoll = hash2u(gx, gy, seed + 157);
    const elong = 1.0 + Math.pow(elongRoll, 1.35) * 0.48;
    const phase = hash2u(gx, gy, seed + 107) * Math.PI * 2;
    const phase2 = hash2u(gx, gy, seed + 113) * Math.PI * 2;
    const lobes = 2 + Math.floor(hash2u(gx, gy, seed + 131) * 4);
    const lobes2 = lobes + 2 + Math.floor(hash2u(gx, gy, seed + 139) * 3);
    const amp1 = 0.09 + hash2u(gx, gy, seed + 163) * 0.13;
    const amp2 = 0.04 + hash2u(gx, gy, seed + 173) * 0.075;

    const scaleX = Math.sqrt(elong);
    const scaleY = 1 / scaleX;
    const maxInfR = Math.max(40, r * (1.0 + amp1 + amp2 + 0.22)) * scaleX * 2.05;
    const isl = {
      gx,
      gy,
      x: baseX + jx,
      y: baseY + jy,
      r,
      phase,
      phase2,
      lobes,
      lobes2,
      amp1,
      amp2,
      rot,
      cosRot: Math.cos(rot),
      sinRot: Math.sin(rot),
      scaleX,
      scaleY,
      invScaleX: 1 / scaleX,
      invScaleY: 1 / scaleY,
      maxInfR,
      maxInfR2: maxInfR * maxInfR,
      exists,
    };
    islandCellCache.set(cacheKey, isl);
    return isl;
  }

  function canonicalizeEdge(ax, ay, bx, by) {
    let x0 = ax, y0 = ay, x1 = bx, y1 = by;
    if (x1 < x0 || (x1 === x0 && y1 < y0)) {
      x0 = bx; y0 = by; x1 = ax; y1 = ay;
    }
    const dx = x1 - x0;
    const dy = y1 - y0;
    let dirId = 0;
    if (dx === 1 && dy === 0) dirId = 1;
    else if (dx === 0 && dy === 1) dirId = 2;
    else if (dx === 1 && dy === -1) dirId = 3;
    return { x0, y0, x1, y1, dirId };
  }

  function hasBridgeBetween(ax, ay, bx, by, env) {
    const basis = ensureArchipelCache(env);
    const edge = canonicalizeEdge(ax, ay, bx, by);
    if (edge.dirId === 0) return false;

    const islA = getIslandForCell(edge.x0, edge.y0, env);
    const islB = getIslandForCell(edge.x1, edge.y1, env);
    if (!islA.exists || !islB.exists) return false;

    const seed = basis.seed;
    // Autour de l'île d'atterrissage (0,0) : garantit plusieurs départs asymétriques sans étoile rigide
    if ((ax === 0 && ay === 0) || (bx === 0 && by === 0)) {
      const ox = (ax === 0 && ay === 0) ? bx : ax;
      const oy = (ax === 0 && ay === 0) ? by : ay;
      return hash2u(ox * 5 + 3, oy * 7 + 1, seed + 419) > 0.22;
    }

    const keyX = edge.x0 * 5 + edge.dirId;
    const keyY = edge.y0 * 5 + edge.dirId * 3;
    // ~54% des arêtes triangulaires -> degré moyen ~2.6 ponts/île, réseau organique et non-orthogonal
    return hash2u(keyX, keyY, seed + 409) > 0.46;
  }

  function sampleSingleIslandHeight(wx, wy, isl, seed, coastNoisePrecomputed) {
    const rx = wx - isl.x;
    const ry = wy - isl.y;
    if (rx * rx + ry * ry > isl.maxInfR2) return -1.0;
    const lx = rx * isl.cosRot + ry * isl.sinRot;
    const ly = -rx * isl.sinRot + ry * isl.cosRot;
    const ex = lx * isl.invScaleX;
    const ey = ly * isl.invScaleY;
    const d = Math.hypot(ex, ey);
    const angle = Math.atan2(ey, ex);
    const coastNoise = coastNoisePrecomputed !== undefined
      ? coastNoisePrecomputed
      : fbm(wx * 0.0044, wy * 0.0044, seed + 223, 3);
    const lobeMod =
      isl.amp1 * Math.sin(angle * isl.lobes + isl.phase) +
      isl.amp2 * Math.sin(angle * isl.lobes2 + isl.phase2);
    const organicR = isl.r * (1.0 + lobeMod + 0.21 * coastNoise);
    return 1.0 - d / Math.max(40, organicR);
  }

  function getIslandsInBounds(minX, minY, maxX, maxY, env) {
    const basis = ensureArchipelCache(env);
    const pad = basis.cellSize * 1.65;
    const c0 = worldToGrid(minX - pad, minY - pad, basis);
    const c1 = worldToGrid(maxX + pad, minY - pad, basis);
    const c2 = worldToGrid(minX - pad, maxY + pad, basis);
    const c3 = worldToGrid(maxX + pad, maxY + pad, basis);

    const gx0 = Math.floor(Math.min(c0.fgx, c1.fgx, c2.fgx, c3.fgx)) - 2;
    const gx1 = Math.ceil(Math.max(c0.fgx, c1.fgx, c2.fgx, c3.fgx)) + 2;
    const gy0 = Math.floor(Math.min(c0.fgy, c1.fgy, c2.fgy, c3.fgy)) - 2;
    const gy1 = Math.ceil(Math.max(c0.fgy, c1.fgy, c2.fgy, c3.fgy)) + 2;

    const list = [];
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        const isl = getIslandForCell(gx, gy, env);
        if (!isl.exists) continue;
        // Rejet rapide par boîte englobante du rayon d'influence maximal de l'île
        if (isl.x + isl.maxInfR < minX || isl.x - isl.maxInfR > maxX ||
            isl.y + isl.maxInfR < minY || isl.y - isl.maxInfR > maxY) {
          continue;
        }
        list.push(isl);
      }
    }
    return list;
  }

  function sampleIslandHeightFromList(wx, wy, islands, seed) {
    if (!islands || islands.length === 0) return -1.0;
    let maxH = -1.0;
    let coastNoise;
    for (let i = 0; i < islands.length; i++) {
      const isl = islands[i];
      const rx = wx - isl.x;
      const ry = wy - isl.y;
      if (rx * rx + ry * ry > isl.maxInfR2) continue;
      if (coastNoise === undefined) {
        coastNoise = fbm(wx * 0.0044, wy * 0.0044, seed + 223, 3);
      }
      const lx = rx * isl.cosRot + ry * isl.sinRot;
      const ly = -rx * isl.sinRot + ry * isl.cosRot;
      const ex = lx * isl.invScaleX;
      const ey = ly * isl.invScaleY;
      const d = Math.hypot(ex, ey);
      const angle = Math.atan2(ey, ex);
      const lobeMod =
        isl.amp1 * Math.sin(angle * isl.lobes + isl.phase) +
        isl.amp2 * Math.sin(angle * isl.lobes2 + isl.phase2);
      const organicR = isl.r * (1.0 + lobeMod + 0.21 * coastNoise);
      const h = 1.0 - d / Math.max(40, organicR);
      if (h > maxH) maxH = h;
    }
    return maxH;
  }

  function pointOnBridgeList(wx, wy, bridges, extraPad = 0) {
    if (!bridges || bridges.length === 0) return false;
    for (let i = 0; i < bridges.length; i++) {
      const br = bridges[i];
      const rx = wx - br.x1;
      const ry = wy - br.y1;
      const proj = rx * br.ux + ry * br.uy;
      if (proj < -12 || proj > br.len + 12) continue;
      const perp = Math.abs(rx * br.px + ry * br.py);
      if (perp <= br.halfW + extraPad) return true;
    }
    return false;
  }

  function getBridgeForEdge(ax, ay, bx, by, env) {
    const basis = ensureArchipelCache(env);
    const edge = canonicalizeEdge(ax, ay, bx, by);
    if (edge.dirId === 0) return null;

    const cacheKey = `${edge.x0},${edge.y0},${edge.dirId}`;
    if (bridgeEdgeCache.has(cacheKey)) {
      return bridgeEdgeCache.get(cacheKey);
    }

    if (!hasBridgeBetween(edge.x0, edge.y0, edge.x1, edge.y1, env)) {
      bridgeEdgeCache.set(cacheKey, null);
      return null;
    }

    const a = getIslandForCell(edge.x0, edge.y0, env);
    const b = getIslandForCell(edge.x1, edge.y1, env);
    const br = buildBridgeSegment(a, b, basis.seed);
    bridgeEdgeCache.set(cacheKey, br);
    return br;
  }

  function getBridgesInBounds(minX, minY, maxX, maxY, env) {
    const basis = ensureArchipelCache(env);
    const pad = basis.cellSize * 1.45;
    const c0 = worldToGrid(minX - pad, minY - pad, basis);
    const c1 = worldToGrid(maxX + pad, minY - pad, basis);
    const c2 = worldToGrid(minX - pad, maxY + pad, basis);
    const c3 = worldToGrid(maxX + pad, maxY + pad, basis);

    const gx0 = Math.floor(Math.min(c0.fgx, c1.fgx, c2.fgx, c3.fgx)) - 1;
    const gx1 = Math.ceil(Math.max(c0.fgx, c1.fgx, c2.fgx, c3.fgx)) + 1;
    const gy0 = Math.floor(Math.min(c0.fgy, c1.fgy, c2.fgy, c3.fgy)) - 1;
    const gy1 = Math.ceil(Math.max(c0.fgy, c1.fgy, c2.fgy, c3.fgy)) + 1;

    const bridges = [];
    for (let gy = gy0; gy <= gy1; gy++) {
      for (let gx = gx0; gx <= gx1; gx++) {
        for (let d = 0; d < CANONICAL_EDGE_DIRS.length; d++) {
          const nx = gx + CANONICAL_EDGE_DIRS[d][0];
          const ny = gy + CANONICAL_EDGE_DIRS[d][1];
          const br = getBridgeForEdge(gx, gy, nx, ny, env);
          if (br && segmentIntersectsRect(br, minX - 48, minY - 48, maxX + 48, maxY + 48)) {
            bridges.push(br);
          }
        }
      }
    }
    return bridges;
  }

  function buildBridgeSegment(a, b, seed) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) return null;
    const baseUx = dx / dist;
    const baseUy = dy / dist;
    const basePx = -baseUy;
    const basePy = baseUx;

    // Légère excentricité latérale sur les points d'ancrage pour varier encore davantage l'orientation des ponts
    const aIsOrigin = (a.gx === 0 && a.gy === 0);
    const bIsOrigin = (b.gx === 0 && b.gy === 0);
    const latA = aIsOrigin ? 0 : (hash2u(a.gx * 11 + b.gx, a.gy * 11 + b.gy, seed + 521) - 0.5) * 2 * Math.min(a.r * 0.24, 46);
    const latB = bIsOrigin ? 0 : (hash2u(b.gx * 11 + a.gx, b.gy * 11 + a.gy, seed + 547) - 0.5) * 2 * Math.min(b.r * 0.24, 46);

    const ax1 = a.x + basePx * latA;
    const ay1 = a.y + basePy * latA;
    const bx1 = b.x + basePx * latB;
    const by1 = b.y + basePy * latB;

    const rdx = bx1 - ax1;
    const rdy = by1 - ay1;
    const rdist = Math.hypot(rdx, rdy);
    if (rdist < 10) return null;
    const ux = rdx / rdist;
    const uy = rdy / rdist;

    // Recherche précise du rivage réel de chaque île (même très allongée ou lobée) pour un ancrage sans faille
    const STEPS = 28;
    const shoreThreshold = 0.11;
    let tStart = 0;
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      const sx = ax1 + rdx * t;
      const sy = ay1 + rdy * t;
      if (sampleSingleIslandHeight(sx, sy, a, seed) >= shoreThreshold) {
        tStart = t;
      } else if (t > 0.08) {
        break;
      }
    }
    let tEnd = 1;
    for (let i = STEPS; i >= 0; i--) {
      const t = i / STEPS;
      const sx = ax1 + rdx * t;
      const sy = ay1 + rdy * t;
      if (sampleSingleIslandHeight(sx, sy, b, seed) >= shoreThreshold) {
        tEnd = t;
      } else if (t < 0.92) {
        break;
      }
    }

    // Si les deux îles se rejoignent déjà à pied sec, pas besoin de pont (fusion naturelle d'îles)
    if (tStart >= tEnd - 0.015) return null;

    // Enfonce légèrement les deux extrémités dans la plage pour garantir la continuité marchable
    const embed = Math.min(24 / rdist, (tStart) * 0.45);
    const embedEnd = Math.min(24 / rdist, (1 - tEnd) * 0.45);
    const s0 = Math.max(0, tStart - embed);
    const s1 = Math.min(1, tEnd + embedEnd);

    const x1 = ax1 + rdx * s0;
    const y1 = ay1 + rdy * s0;
    const x2 = ax1 + rdx * s1;
    const y2 = ay1 + rdy * s1;
    const len = Math.hypot(x2 - x1, y2 - y1);
    if (len < 18) return null;

    // Largeur légèrement adaptée aux très petits îlots pour rester harmonieuse
    const minR = Math.min(a.r, b.r);
    const halfW = minR < 115 ? Math.max(22, BRIDGE_HALF_WIDTH - 4) : BRIDGE_HALF_WIDTH;

    return {
      x1, y1, x2, y2,
      ux, uy,
      px: -uy, py: ux,
      len,
      halfW,
    };
  }

  function segmentIntersectsRect(br, minX, minY, maxX, maxY) {
    const bx0 = Math.min(br.x1, br.x2) - br.halfW;
    const bx1 = Math.max(br.x1, br.x2) + br.halfW;
    const by0 = Math.min(br.y1, br.y2) - br.halfW;
    const by1 = Math.max(br.y1, br.y2) + br.halfW;
    return !(bx1 < minX || bx0 > maxX || by1 < minY || by0 > maxY);
  }

  function pointOnBridge(wx, wy, env, extraPad = 0) {
    const bridges = getBridgesInBounds(wx - 40, wy - 40, wx + 40, wy + 40, env);
    for (const br of bridges) {
      const rx = wx - br.x1;
      const ry = wy - br.y1;
      const proj = rx * br.ux + ry * br.uy;
      if (proj < -12 || proj > br.len + 12) continue;
      const perp = Math.abs(rx * br.px + ry * br.py);
      if (perp <= br.halfW + extraPad) return true;
    }
    return false;
  }

  function sampleIslandInfo(wx, wy, env) {
    const basis = ensureArchipelCache(env);
    const seed = basis.seed;
    const { fgx, fgy } = worldToGrid(wx, wy, basis);
    const gx0 = Math.round(fgx);
    const gy0 = Math.round(fgy);
    let maxH = -1.0;
    let bestGx = gx0;
    let bestGy = gy0;
    let bestIsl = null;

    const coastNoise = fbm(wx * 0.0044, wy * 0.0044, seed + 223, 3);

    // Parcours de l'anneau hexagonal de rayon 2 (19 cellules) pour couvrir sans coupure les grandes îles décalées
    for (let dy = -2; dy <= 2; dy++) {
      const dxMin = Math.max(-2, -2 - dy);
      const dxMax = Math.min(2, 2 - dy);
      for (let dx = dxMin; dx <= dxMax; dx++) {
        const cx = gx0 + dx;
        const cy = gy0 + dy;
        const isl = getIslandForCell(cx, cy, env);
        if (!isl.exists) continue;
        const h = sampleSingleIslandHeight(wx, wy, isl, seed, coastNoise);
        if (h > maxH) {
          maxH = h;
          bestGx = cx;
          bestGy = cy;
          bestIsl = isl;
        }
      }
    }
    return { h: maxH, gx: bestGx, gy: bestGy, island: bestIsl };
  }

  function sampleIslandHeight(wx, wy, env) {
    return sampleIslandInfo(wx, wy, env).h;
  }

  let reachableCellsCacheKey = "";
  let reachableCellsCacheSet = new Set();

  function getReachableIslandCells(env, maxRadiusCells = 8) {
    const seed = (env && env.worldSeed) || 482913;
    const cellSize = getCellSize(env);
    const rad = Math.max(8, Math.min(20, Math.ceil(maxRadiusCells)));
    const key = `${seed}|${cellSize.toFixed(2)}|${rad}`;
    if (reachableCellsCacheKey === key) {
      return reachableCellsCacheSet;
    }

    const visited = new Set(["0,0"]);
    const queue = [[0, 0]];
    let head = 0;

    while (head < queue.length) {
      const [gx, gy] = queue[head++];
      for (let i = 0; i < HEX_DIRS.length; i++) {
        const nx = gx + HEX_DIRS[i][0];
        const ny = gy + HEX_DIRS[i][1];
        if (hexDistance(nx, ny) > rad) continue;
        const nk = `${nx},${ny}`;
        if (visited.has(nk)) continue;
        if (hasBridgeBetween(gx, gy, nx, ny, env)) {
          visited.add(nk);
          queue.push([nx, ny]);
        }
      }
    }

    reachableCellsCacheKey = key;
    reachableCellsCacheSet = visited;
    return visited;
  }

  function isCellReachableFromOrigin(gx, gy, env) {
    const neededRad = Math.max(8, hexDistance(gx, gy) + 2);
    const set = getReachableIslandCells(env, neededRad);
    return set.has(`${gx},${gy}`);
  }

  function isAnchorValid(wx, wy, env) {
    // Évite le centre du vaisseau spatial
    if (Math.hypot(wx, wy) < 110) return false;
    const info = sampleIslandInfo(wx, wy, env);
    // Doit être franchement sur la terre ferme (hors eau et bord immédiat du rivage)
    if (!info.island || info.h < 0.10) return false;
    // Évite d'obstruer les ponts en bois
    if (pointOnBridge(wx, wy, env, 14)) return false;
    // L'île doit être joignable à pied depuis l'île d'atterrissage (0, 0) via les ponts
    if (!isCellReachableFromOrigin(info.gx, info.gy, env)) return false;
    // Vérifie une petite marge marchable autour de l'ancre pour que le joueur puisse en faire le tour
    const pad = 18;
    if (!isWalkable(wx + pad, wy, env) || !isWalkable(wx - pad, wy, env) ||
        !isWalkable(wx, wy + pad, env) || !isWalkable(wx, wy - pad, env)) {
      return false;
    }
    return true;
  }

  function findNearestValidAnchorPos(wx, wy, env, opts = {}) {
    if (isAnchorValid(wx, wy, env)) {
      return { x: wx, y: wy };
    }
    const cellSize = getCellSize(env);
    const placedPx = Array.isArray(opts.placedPx) ? opts.placedPx : [];
    const minSepPx = Math.max(0, Number(opts.minSepPx) || 0);
    const neededRad = Math.max(8, Math.ceil(Math.hypot(wx, wy) / cellSize) + 3);
    const reachable = getReachableIslandCells(env, neededRad);

    const islands = [];
    for (const key of reachable) {
      const parts = key.split(",");
      const gx = Number(parts[0]);
      const gy = Number(parts[1]);
      const isl = getIslandForCell(gx, gy, env);
      if (!isl.exists) continue;
      islands.push({ isl, dist: Math.hypot(isl.x - wx, isl.y - wy) });
    }
    islands.sort((a, b) => a.dist - b.dist);

    let bestOk = null;
    let bestOkDist = Infinity;
    let bestFallback = null;
    let bestFallbackScore = -Infinity;

    const maxIslandsToCheck = Math.min(islands.length, 14);
    for (let i = 0; i < maxIslandsToCheck; i++) {
      const isl = islands[i].isl;
      const rings = [0.0, 0.28, 0.52, 0.72];
      for (let rIdx = 0; rIdx < rings.length; rIdx++) {
        const rad = isl.r * rings[rIdx];
        const steps = rIdx === 0 ? 1 : (8 + rIdx * 6);
        for (let s = 0; s < steps; s++) {
          const ang = (Math.PI * 2 * s) / steps + isl.phase * 0.3;
          const px = isl.x + Math.cos(ang) * rad;
          const py = isl.y + Math.sin(ang) * rad;
          if (!isAnchorValid(px, py, env)) continue;

          const dTarget = Math.hypot(px - wx, py - wy);
          let sepOk = true;
          let worstClearance = 1e9;
          for (let j = 0; j < placedPx.length; j++) {
            const other = placedPx[j];
            const req = Math.max(minSepPx, Number(other.minSepPx) || 0);
            if (req <= 0) continue;
            const dOther = Math.hypot(px - other.x, py - other.y);
            const cl = dOther - req;
            if (cl < worstClearance) worstClearance = cl;
            if (dOther < req) sepOk = false;
          }

          if (sepOk) {
            if (dTarget < bestOkDist) {
              bestOkDist = dTarget;
              bestOk = { x: px, y: py };
            }
          } else {
            const score = worstClearance * 4 - dTarget * 0.15;
            if (score > bestFallbackScore) {
              bestFallbackScore = score;
              bestFallback = { x: px, y: py };
            }
          }
        }
      }
      // Dès qu'on a trouvé une position valide respectant la séparation sur une île proche, on peut arrêter si les îles suivantes sont plus loin
      if (bestOk && i + 1 < maxIslandsToCheck && islands[i + 1].dist - islands[i + 1].isl.r > bestOkDist) {
        break;
      }
    }

    if (bestOk) return bestOk;
    if (bestFallback) return bestFallback;
    // Ultime repli garanti sur l'île d'atterrissage (0, 0) hors vaisseau
    return { x: 150, y: 0 };
  }

  function hashStringSeed(seed, str) {
    let h = (2166136261 ^ (seed >>> 0)) >>> 0;
    const s = String(str || "");
    for (let i = 0; i < s.length; i++) {
      h = (h ^ s.charCodeAt(i)) >>> 0;
      h = Math.imul(h, 16777619) >>> 0;
    }
    return h >>> 0;
  }

  function shuffleInPlace(arr, rng) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function pickValidPointOnIsland(isl, env, seed) {
    const rings = [0.0, 0.14, 0.28, 0.42, 0.56, 0.68];
    const baseAng = hash2u(isl.gx, isl.gy, seed + 911) * Math.PI * 2;
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const rad = isl.r * rings[rIdx];
      const steps = rIdx === 0 ? 1 : 8;
      for (let s = 0; s < steps; s++) {
        const ang = baseAng + (Math.PI * 2 * s) / steps;
        const px = isl.x + Math.cos(ang) * rad;
        const py = isl.y + Math.sin(ang) * rad;
        if (isAnchorValid(px, py, env)) {
          return { x: px, y: py };
        }
      }
    }
    return null;
  }

  function distributeAnchors(anchors, env, opts = {}) {
    if (!Array.isArray(anchors) || anchors.length === 0) return {};
    const count = anchors.length;
    const seed = (env && env.worldSeed) || 482913;
    const pxPerM = Math.max(1, Number(opts && opts.ANCHOR_PIXELS_PER_METER) || 18);
    const rng = mulberry32(hashStringSeed(seed, "archipel_anchor_dist_v1"));

    const minValidTarget = Math.max(count, Math.ceil(count * 1.58));
    let candidates = [];
    for (let rad = 6; rad <= 14; rad += 2) {
      const reachable = getReachableIslandCells(env, rad);
      const list = [];
      for (const key of reachable) {
        const parts = key.split(",");
        const gx = Number(parts[0]);
        const gy = Number(parts[1]);
        if (gx === 0 && gy === 0) continue;
        const isl = getIslandForCell(gx, gy, env);
        if (!isl.exists) continue;
        const pt = pickValidPointOnIsland(isl, env, seed);
        if (!pt) continue;
        const distM = Math.hypot(pt.x, pt.y) / pxPerM;
        const angle = (Math.atan2(pt.y, pt.x) + Math.PI * 2) % (Math.PI * 2);
        const octant = Math.floor(angle / (Math.PI / 4)) % 8;
        list.push({
          key,
          gx,
          gy,
          x: pt.x,
          y: pt.y,
          distM,
          angle,
          octant,
          manhattan: hexDistance(gx, gy),
        });
      }
      candidates = list;
      if (candidates.length >= minValidTarget) break;
    }

    if (candidates.length === 0) return {};

    candidates.sort((a, b) => a.distM - b.distM);
    const poolSize = Math.min(candidates.length, Math.max(count, Math.ceil(count * 1.58)));
    const activePool = candidates.slice(0, poolSize);

    const selected = [];
    const selectedKeys = new Set();
    const octantCounts = new Array(8).fill(0);

    const pushSelected = (cand) => {
      selected.push(cand);
      selectedKeys.add(cand.key);
      octantCounts[cand.octant]++;
    };

    const hasMinSep = (cand, minSepM) => {
      const minSepPx = minSepM * pxPerM;
      for (let i = 0; i < selected.length; i++) {
        if (Math.hypot(cand.x - selected[i].x, cand.y - selected[i].y) < minSepPx) {
          return false;
        }
      }
      return true;
    };

    // 1. Proximité immédiate garantie sur les îles voisines de (0, 0)
    const nearPool = shuffleInPlace(activePool.filter((c) => c.manhattan === 1), rng);
    const nearTarget = Math.min(nearPool.length, count >= 8 ? 3 : Math.min(2, count));
    for (let i = 0; i < nearTarget; i++) {
      pushSelected(nearPool[i]);
    }

    // 2. Répartition stratifiée sur 4 bandes radiales × 8 octants angulaires
    const restPool = activePool.filter((c) => !selectedKeys.has(c.key));
    const numBands = 4;
    const perBandQuota = [];
    const remainingTotal = Math.max(0, count - selected.length);
    const baseQuota = Math.floor(remainingTotal / numBands);
    let extraQuota = remainingTotal % numBands;
    for (let b = 0; b < numBands; b++) {
      perBandQuota.push(baseQuota + (extraQuota-- > 0 ? 1 : 0));
    }

    for (let b = 0; b < numBands && selected.length < count; b++) {
      const i0 = Math.floor((b * restPool.length) / numBands);
      const i1 = Math.floor(((b + 1) * restPool.length) / numBands);
      const bandSlice = restPool.slice(i0, i1);
      const buckets = Array.from({ length: 8 }, () => []);
      for (const cand of bandSlice) {
        buckets[cand.octant].push(cand);
      }
      for (let o = 0; o < 8; o++) shuffleInPlace(buckets[o], rng);

      let bandNeeded = Math.min(perBandQuota[b], count - selected.length);
      const octOrder = shuffleInPlace([0, 1, 2, 3, 4, 5, 6, 7], rng);
      let progress = true;
      while (bandNeeded > 0 && progress) {
        progress = false;
        for (let oi = 0; oi < octOrder.length && bandNeeded > 0; oi++) {
          const oct = octOrder[oi];
          const bucket = buckets[oct];
          if (!bucket || bucket.length === 0) continue;
          let pickIdx = bucket.findIndex((c) => !selectedKeys.has(c.key) && hasMinSep(c, 22));
          if (pickIdx === -1) {
            pickIdx = bucket.findIndex((c) => !selectedKeys.has(c.key));
          }
          if (pickIdx !== -1) {
            const picked = bucket.splice(pickIdx, 1)[0];
            pushSelected(picked);
            bandNeeded--;
            progress = true;
          }
        }
      }
    }

    // 3. Complément éventuel si une bande était creuse, en privilégiant les octants les moins peuplés
    if (selected.length < count) {
      const leftover = shuffleInPlace(
        activePool.filter((c) => !selectedKeys.has(c.key)),
        rng
      ).concat(
        shuffleInPlace(candidates.slice(poolSize).filter((c) => !selectedKeys.has(c.key)), rng)
      );
      leftover.sort((a, b) => octantCounts[a.octant] - octantCounts[b.octant]);
      for (const cand of leftover) {
        if (selected.length >= count) break;
        if (!selectedKeys.has(cand.key)) {
          pushSelected(cand);
        }
      }
    }

    // 4. Tri par votes (les plus populaires au plus proche du vaisseau) avec léger aléa,
    //    ou mélange aléatoire déterministe s'il n'y a aucune donnée de score MiniGD.
    const sortedAnchors = anchors.slice().sort((a, b) => {
      const ida = String((a && a.id) || "");
      const idb = String((b && b.id) || "");
      return ida < idb ? -1 : (ida > idb ? 1 : 0);
    });

    const anchorScores = opts && opts.anchorScores && typeof opts.anchorScores === "object"
      ? opts.anchorScores
      : null;
    const hasScoreData = Boolean(
      anchorScores && sortedAnchors.some((a) => {
        const aid = String((a && a.id) || "").trim();
        return Boolean(aid && Object.prototype.hasOwnProperty.call(anchorScores, aid));
      })
    );

    let orderedAnchors = sortedAnchors;
    let orderedSlots = selected;

    if (hasScoreData) {
      const layoutRng = mulberry32(
        hashStringSeed(seed, "archipel_votes_layout_v1_" + String((opts && opts.layoutNoiseSalt) || 0))
      );

      orderedSlots = selected.slice().sort((a, b) => a.distM - b.distM);
      let nearRingEnd = 0;
      while (nearRingEnd < orderedSlots.length && orderedSlots[nearRingEnd].manhattan === 1) {
        nearRingEnd++;
      }
      if (nearRingEnd > 1) {
        const nearSlice = shuffleInPlace(orderedSlots.slice(0, nearRingEnd), layoutRng);
        for (let i = 0; i < nearRingEnd; i++) {
          orderedSlots[i] = nearSlice[i];
        }
      }

      const ranked = sortedAnchors.map((anchor) => {
        const aid = String((anchor && anchor.id) || "").trim();
        const sc = (aid && anchorScores[aid]) || null;
        return {
          anchor,
          score: sc ? Number(sc.score || 0) : 0,
          total: sc ? Number(sc.total || 0) : 0,
          tie: layoutRng(),
          effRank: 0,
        };
      });

      ranked.sort((a, b) => (b.score - a.score) || (a.tie - b.tie));

      let minScore = Infinity;
      let maxScore = -Infinity;
      for (let i = 0; i < ranked.length; i++) {
        if (ranked[i].score < minScore) minScore = ranked[i].score;
        if (ranked[i].score > maxScore) maxScore = ranked[i].score;
      }

      if (maxScore !== minScore) {
        const jitterRadius = Math.min(4, Math.max(1.5, ranked.length * 0.08));
        for (let i = 0; i < ranked.length; i++) {
          ranked[i].effRank = i + ((layoutRng() + layoutRng()) - 1) * jitterRadius;
        }
        ranked.sort((a, b) => a.effRank - b.effRank);

        if (ranked.length >= 6) {
          let positiveCount = 0;
          for (let i = 0; i < ranked.length; i++) {
            if (ranked[i].score > 0) positiveCount++;
          }
          if (positiveCount >= 3) {
            const maxIdx = Math.min(ranked.length - 1, 28);
            const discCandidates = [];
            for (let i = 3; i <= maxIdx; i++) {
              if (ranked[i].score >= 0) discCandidates.push(i);
            }
            if (discCandidates.length > 0) {
              const pickIdx = discCandidates[Math.floor(layoutRng() * discCandidates.length)];
              const tmp = ranked[2];
              ranked[2] = ranked[pickIdx];
              ranked[pickIdx] = tmp;
            }
          }
        }
      }

      orderedAnchors = ranked.map((r) => r.anchor);
    } else {
      shuffleInPlace(orderedAnchors, rng);
      shuffleInPlace(orderedSlots, rng);
    }

    const out = {};
    const pairCount = Math.min(orderedAnchors.length, orderedSlots.length);
    for (let i = 0; i < pairCount; i++) {
      const aid = String((orderedAnchors[i] && orderedAnchors[i].id) || "").trim();
      if (!aid) continue;
      out[aid] = { x: orderedSlots[i].x, y: orderedSlots[i].y };
    }
    return out;
  }

  function sampleBiome(wx, wy, env) {
    const scale = (env && env.biomeScale) || 1.0;
    const seed = (env && env.worldSeed) || 482913;
    return fbm(wx * (0.0009 / scale), wy * (0.0009 / scale), seed + 101, 2);
  }

  function sampleElev(wx, wy, env) {
    return sampleIslandHeight(wx, wy, env);
  }

  function sampleDetail(wx, wy, env) {
    const seed = (env && env.worldSeed) || 482913;
    return valueNoise2D(wx * 0.012, wy * 0.012, seed + 202);
  }

  function isWalkable(wx, wy, env) {
    if (window.AssemblageBoatSwimActive) return true;
    if (sampleIslandHeight(wx, wy, env) >= LAND_THRESHOLD - 0.03) return true;
    return pointOnBridge(wx, wy, env, 4);
  }

  function resolveTerrainConstraint(alien, prevX, prevY, env) {
    if (window.AssemblageBoatSwimActive) return;
    if (!alien) return;
    if (isWalkable(alien.x, alien.y, env)) return;
    // Glissement fluide le long des côtes ou des rambardes de pont
    if (isWalkable(alien.x, prevY, env)) {
      alien.y = prevY;
      alien.vy *= 0.25;
      return;
    }
    if (isWalkable(prevX, alien.y, env)) {
      alien.x = prevX;
      alien.vx *= 0.25;
      return;
    }
    if (isWalkable(prevX, prevY, env)) {
      alien.x = prevX;
      alien.y = prevY;
      alien.vx *= 0.2;
      alien.vy *= 0.2;
    }
  }

  function sampleGroundColorFromHeight(wx, wy, h, env) {
    const detail = sampleDetail(wx, wy, env);
    const lushCol = (env && env.groundColA) || [78, 86, 110];
    const sandCol = (env && env.groundColB) || [174, 184, 204];
    const waterCol = (env && env.groundColC) || [18, 27, 51];
    const deepWater = shadeRGB(waterCol, -0.52);
    const shallowWater = mixRGB(waterCol, [118, 168, 224], 0.36);

    let col;
    if (h < -0.22) {
      const t = smoothstep(-0.75, -0.22, h);
      col = mixRGB(deepWater, waterCol, t);
    } else if (h < 0.0) {
      const t = smoothstep(-0.22, 0.0, h);
      col = mixRGB(waterCol, shallowWater, t);
    } else if (h < 0.14) {
      // Rivage de cendre humide -> régolithe argenté
      const t = smoothstep(0.0, 0.14, h);
      col = mixRGB(shadeRGB(sandCol, -0.18), sandCol, t);
    } else if (h < 0.26) {
      // Transition régolithe argenté -> hauts plateaux lunaires
      const t = smoothstep(0.14, 0.26, h);
      col = mixRGB(sandCol, lushCol, t);
    } else {
      // Intérieur lunaire cratérisé éclairé par la lune
      const t = smoothstep(0.26, 0.78, h);
      col = mixRGB(lushCol, shadeRGB(lushCol, 0.22), t);
    }

    col = shadeRGB(col, detail * 0.065);

    const dist = Math.hypot(wx, wy);
    if (dist < env.LANDING_CLEAR_RADIUS) {
      const t = clamp(1 - dist / env.LANDING_CLEAR_RADIUS, 0, 1);
      col = mixRGB(col, [42, 48, 68], t * 0.55);
    }
    return rgbStr(col);
  }

  function sampleGroundColor(wx, wy, env) {
    return sampleGroundColorFromHeight(wx, wy, sampleIslandHeight(wx, wy, env), env);
  }

  // --- Génération d'un chunk ---
  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = env.CHUNK_SIZE;
    const TILE_COUNT = env.TILE_COUNT;
    const TILE_SIZE = env.TILE_SIZE;
    const LANDING_CLEAR_RADIUS = env.LANDING_CLEAR_RADIUS;
    const WORLD_SEED = env.worldSeed;
    const ROCK_DENSITY = env.rockDensity;
    const CRYSTAL_DENSITY = env.crystalDensity;
    const activeBiomeTheme = env.theme || "archipel";
    const activeBiomeId = env.biomeId;
    const accentRgb = env.accentRgb || [156, 198, 255];
    const activeLevel1Elements = Array.isArray(env.spawnableElements) ? env.spawnableElements : [];

    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const tiles = [];
    const foamDots = [];

    // Pré-filtre une seule fois les îles et ponts influençant ce chunk
    const basis = ensureArchipelCache(env);
    const chunkIslands = getIslandsInBounds(ox, oy, ox + CHUNK_SIZE, oy + CHUNK_SIZE, env);
    const bridges = getBridgesInBounds(ox, oy, ox + CHUNK_SIZE, oy + CHUNK_SIZE, env);

    // Résolution 2x plus fine sur les tuiles (16x16) pour des côtes organiques nettes
    const subCount = TILE_COUNT * 2;
    const subSize = CHUNK_SIZE / subCount;
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        const wx = ox + (tx + 0.5) * subSize;
        const wy = oy + (ty + 0.5) * subSize;
        const h = sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed);
        tiles.push(sampleGroundColorFromHeight(wx, wy, h, env));
        if (h > -0.045 && h < 0.025 && !pointOnBridgeList(wx, wy, bridges, 4)) {
          foamDots.push({ x: wx, y: wy, r: subSize * 0.56 });
        }
      }
    }

    const hSeed = ((WORLD_SEED * 73856093) ^ (cx * 19349663) ^ (cy * 83492791)) >>> 0;
    const rng = mulberry32(hSeed);
    const randRange = (a, b) => a + rng() * (b - a);
    const randInt = (a, b) => Math.floor(a + rng() * (b - a + 1));

    const craters = [];
    const seaStars = [];
    const rocks = [];
    const crystals = [];
    const flora = [];
    const pickups = [];
    const colliders = [];

    // Cratères lunaires sur les îles (hors zone d'atterrissage et hors ponts)
    const craterCount = randInt(3, 7);
    for (let i = 0; i < craterCount; i++) {
      const wx = ox + randRange(36, CHUNK_SIZE - 36);
      const wy = oy + randRange(36, CHUNK_SIZE - 36);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const elev = sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed);
      if (elev < 0.14 || pointOnBridgeList(wx, wy, bridges, 26)) continue;
      const r = clamp(randRange(10, 32), 10, Math.max(10, (elev - 0.10) * 85));
      craters.push({ x: wx, y: wy, r });
    }

    // Reflets stellaires et lunaires sur la mer nocturne
    const seaStarCount = randInt(10, 18);
    for (let i = 0; i < seaStarCount; i++) {
      const wx = ox + randRange(14, CHUNK_SIZE - 14);
      const wy = oy + randRange(14, CHUNK_SIZE - 14);
      if (sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed) >= -0.08) continue;
      if (pointOnBridgeList(wx, wy, bridges, 6)) continue;
      seaStars.push({
        x: wx,
        y: wy,
        r: randRange(1.0, 2.6),
        phase: randRange(0, Math.PI * 2),
        bucket: i % 3,
        streak: rng() < 0.35,
      });
    }

    // Rochers de basalte lunaire & pierre de lune (uniquement sur les îles et hors ponts)
    const rockCount = Math.round(randInt(3, 7) * ROCK_DENSITY);
    for (let i = 0; i < rockCount; i++) {
      const wx = ox + randRange(28, CHUNK_SIZE - 28);
      const wy = oy + randRange(28, CHUNK_SIZE - 28);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const elev = sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed);
      if (elev < 0.08 || pointOnBridgeList(wx, wy, bridges, 22)) continue;
      const radius = randRange(8, 20);
      const sides = randInt(5, 8);
      const pts = [];
      for (let s = 0; s < sides; s++) {
        const a = (Math.PI * 2 * s) / sides + randRange(-0.2, 0.2);
        const r = radius * randRange(0.76, 1.08);
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      const base = shadeRGB(elev < 0.22 ? [122, 130, 150] : [66, 74, 96], randRange(-0.08, 0.1));
      rocks.push({
        x: wx, y: wy, pts,
        col: rgbStr(base),
        hi: rgbStr(mixRGB(base, [224, 236, 255], 0.46)),
      });
      if (radius >= 14) {
        colliders.push({ x: wx, y: wy, r: radius * 0.78 });
      }
    }

    // Cristaux sélènes (glace lunaire, améthyste pâle, quartz argenté)
    const crystalCount = Math.round(randInt(1, 3) * CRYSTAL_DENSITY);
    for (let i = 0; i < crystalCount; i++) {
      const wx = ox + randRange(32, CHUNK_SIZE - 32);
      const wy = oy + randRange(32, CHUNK_SIZE - 32);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const elev = sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed);
      if (elev < 0.12 || pointOnBridgeList(wx, wy, bridges, 22)) continue;
      const roll = rng();
      const rgb = roll < 0.40 ? [168, 214, 255] : (roll < 0.75 ? [198, 176, 255] : [222, 238, 255]);
      const sc = randRange(0.75, 1.3);
      const rot = randRange(0, Math.PI * 2);
      crystals.push({ x: wx, y: wy, rgb, sc, rot });
      if (sc >= 1.1) {
        colliders.push({ x: wx, y: wy, r: 10.5 * sc });
      }
    }

    // Flore lunaire bioluminescente (conserve la propriété fronds pour le rendu 2.5D)
    const floraCount = randInt(5, 11);
    for (let i = 0; i < floraCount; i++) {
      const wx = ox + randRange(22, CHUNK_SIZE - 22);
      const wy = oy + randRange(22, CHUNK_SIZE - 22);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 25) continue;
      const elev = sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed);
      if (elev < 0.16 || pointOnBridgeList(wx, wy, bridges, 18)) continue;
      const roll = rng();
      const rgb = roll < 0.40 ? [130, 178, 224] : (roll < 0.75 ? [166, 152, 232] : [114, 206, 224]);
      flora.push({
        x: wx, y: wy,
        r: randRange(7, 13),
        fronds: randInt(5, 7),
        rot: randRange(0, Math.PI * 2),
        dark: rgbStr(shadeRGB(rgb, -0.25)),
        light: rgbStr(shadeRGB(rgb, 0.22)),
        glow: rgbStr(rgb, 0.14),
      });
    }

    // Ressources récoltables (uniquement sur les îles)
    if (activeLevel1Elements.length > 0) {
      let totalWeight = 0;
      for (const elW of activeLevel1Elements) {
        totalWeight += Math.max(0, Number(elW.spawnWeight ?? 100));
      }
      const pickupTarget = randInt(3, 5);
      const chunkMask = typeof env.getChunkMask === "function" ? env.getChunkMask(activeBiomeId, cx, cy) : 0;
      let placed = 0;
      for (let attempt = 0; attempt < pickupTarget * 6 && placed < pickupTarget; attempt++) {
        const wx = ox + randRange(40, CHUNK_SIZE - 40);
        const wy = oy + randRange(40, CHUNK_SIZE - 40);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 35) continue;
        if (sampleIslandHeightFromList(wx, wy, chunkIslands, basis.seed) < 0.08) continue;
        const idx = placed;
        placed++;
        let elIdx = 0;
        if (totalWeight > 0) {
          const roll = rng() * totalWeight;
          let acc = 0;
          elIdx = activeLevel1Elements.length - 1;
          for (let j = 0; j < activeLevel1Elements.length; j++) {
            acc += Math.max(0, Number(activeLevel1Elements[j].spawnWeight ?? 100));
            if (roll <= acc) { elIdx = j; break; }
          }
        } else {
          elIdx = randInt(0, activeLevel1Elements.length - 1);
        }
        const el = activeLevel1Elements[elIdx];
        if ((chunkMask & (1 << idx)) !== 0) continue;
        pickups.push({
          index: idx,
          x: wx, y: wy,
          elementId: el.id,
          icon: el.icon || "",
          color: el.color || "#9cc6ff",
          collected: false,
        });
      }
    }

    return {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: activeBiomeTheme,
      accent: accentRgb,
      subCount,
      subSize,
      tiles,
      foamDots,
      seaStars,
      bridges,
      craters,
      rocks,
      crystals,
      flora,
      pickups,
      colliders,
    };
  }

  // --- Rendu d'un chunk (cache statique offscreen + couches animées batchées) ---
  const CHUNK_CACHE_PAD = 36;

  function drawBridge(ctx, br) {
    ctx.save();
    // Ombre sur la mer lunaire
    ctx.strokeStyle = "rgba(4, 7, 18, 0.52)";
    ctx.lineWidth = br.halfW * 2 + 6;
    ctx.lineCap = "butt";
    ctx.beginPath();
    ctx.moveTo(br.x1 + 4, br.y1 + 6);
    ctx.lineTo(br.x2 + 4, br.y2 + 6);
    ctx.stroke();

    // Poutres longitudinales en ardoise lunaire
    ctx.strokeStyle = "#283046";
    ctx.lineWidth = br.halfW * 2;
    ctx.beginPath();
    ctx.moveTo(br.x1, br.y1);
    ctx.lineTo(br.x2, br.y2);
    ctx.stroke();

    // Dalles / traverses de pierre argentée (2 lots batchés par parité)
    const plankSpacing = 12;
    const count = Math.max(2, Math.floor(br.len / plankSpacing));
    const hw = br.halfW - 2;
    const pxd = br.px * hw;
    const pyd = br.py * hw;
    ctx.lineWidth = 7.5;
    for (let parity = 0; parity < 2; parity++) {
      ctx.strokeStyle = parity === 0 ? "#5d6884" : "#4c5670";
      ctx.beginPath();
      for (let i = parity; i <= count; i += 2) {
        const t = i / count;
        const cx = br.x1 + br.ux * br.len * t;
        const cy = br.y1 + br.uy * br.len * t;
        ctx.moveTo(cx - pxd, cy - pyd);
        ctx.lineTo(cx + pxd, cy + pyd);
      }
      ctx.stroke();
    }

    // Garde-corps d'argent (lot unique)
    const railOff = br.halfW - 1;
    const rpx = br.px * railOff;
    const rpy = br.py * railOff;
    ctx.strokeStyle = "#9fb2d4";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(br.x1 - rpx, br.y1 - rpy);
    ctx.lineTo(br.x2 - rpx, br.y2 - rpy);
    ctx.moveTo(br.x1 + rpx, br.y1 + rpy);
    ctx.lineTo(br.x2 + rpx, br.y2 + rpy);
    ctx.stroke();

    // Bornes à lanternes lunaires (3 lots batchés : halos, socles, coeurs)
    const postSpacing = 54;
    const postCount = Math.max(2, Math.round(br.len / postSpacing));
    const postOffX = br.px * (railOff + 1);
    const postOffY = br.py * (railOff + 1);

    ctx.fillStyle = "rgba(156, 204, 255, 0.30)";
    ctx.beginPath();
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const cx = br.x1 + br.ux * br.len * t;
      const cy = br.y1 + br.uy * br.len * t;
      const pxL = cx - postOffX, pyL = cy - postOffY;
      const pxR = cx + postOffX, pyR = cy + postOffY;
      ctx.moveTo(pxL + 8.5, pyL); ctx.arc(pxL, pyL, 8.5, 0, Math.PI * 2);
      ctx.moveTo(pxR + 8.5, pyR); ctx.arc(pxR, pyR, 8.5, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = "#232a3d";
    ctx.beginPath();
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const cx = br.x1 + br.ux * br.len * t;
      const cy = br.y1 + br.uy * br.len * t;
      const pxL = cx - postOffX, pyL = cy - postOffY;
      const pxR = cx + postOffX, pyR = cy + postOffY;
      ctx.moveTo(pxL + 4.5, pyL); ctx.arc(pxL, pyL, 4.5, 0, Math.PI * 2);
      ctx.moveTo(pxR + 4.5, pyR); ctx.arc(pxR, pyR, 4.5, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = "#dceeff";
    ctx.beginPath();
    for (let i = 0; i <= postCount; i++) {
      const t = i / postCount;
      const cx = br.x1 + br.ux * br.len * t;
      const cy = br.y1 + br.uy * br.len * t;
      const pxL = cx - postOffX, pyL = cy - postOffY;
      const pxR = cx + postOffX, pyR = cy + postOffY;
      ctx.moveTo(pxL + 2.1, pyL); ctx.arc(pxL, pyL, 2.1, 0, Math.PI * 2);
      ctx.moveTo(pxR + 2.1, pyR); ctx.arc(pxR, pyR, 2.1, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.restore();
  }

  function renderStaticChunkCanvas(ch, env) {
    if (typeof document === "undefined") return null;
    const CHUNK_SIZE = env.CHUNK_SIZE;
    const LANDING_CLEAR_RADIUS = env.LANDING_CLEAR_RADIUS;
    const subCount = ch.subCount || env.TILE_COUNT;
    const subSize = ch.subSize || env.TILE_SIZE;
    const pad = CHUNK_CACHE_PAD;

    const canvas = document.createElement("canvas");
    canvas.width = CHUNK_SIZE + pad * 2;
    canvas.height = CHUNK_SIZE + pad * 2;
    const g = canvas.getContext("2d");
    if (!g) return null;

    // Couche strictement découpée au chunk [0, CHUNK_SIZE] (tuiles, zone d'atterrissage, ponts)
    // pour éviter toute double superposition d'alpha entre chunks adjacents.
    g.save();
    g.beginPath();
    g.rect(pad, pad, CHUNK_SIZE, CHUNK_SIZE);
    g.clip();
    g.translate(pad - ch.ox, pad - ch.oy);

    // 1. Tuiles sol lunaire / mer nocturne
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        g.fillStyle = ch.tiles[ty * subCount + tx];
        g.fillRect(ch.ox + tx * subSize, ch.oy + ty * subSize, subSize + 1, subSize + 1);
      }
    }

    // 2. Cratères lunaires sur les îles
    if (ch.craters && ch.craters.length > 0) {
      for (let i = 0; i < ch.craters.length; i++) {
        const cr = ch.craters[i];
        g.fillStyle = "rgba(205, 220, 245, 0.09)";
        g.beginPath();
        g.arc(cr.x, cr.y, cr.r * 1.14, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = "rgba(10, 14, 28, 0.40)";
        g.beginPath();
        g.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2);
        g.fill();

        g.fillStyle = "rgba(28, 34, 56, 0.30)";
        g.beginPath();
        g.arc(cr.x + cr.r * 0.08, cr.y + cr.r * 0.08, cr.r * 0.78, 0, Math.PI * 2);
        g.fill();

        g.strokeStyle = "rgba(225, 238, 255, 0.36)";
        g.lineWidth = 1.8;
        g.beginPath();
        g.arc(cr.x, cr.y, cr.r, -Math.PI * 0.9, -Math.PI * 0.1);
        g.stroke();

        g.strokeStyle = "rgba(6, 10, 22, 0.32)";
        g.lineWidth = 1.4;
        g.beginPath();
        g.arc(cr.x, cr.y, cr.r, Math.PI * 0.1, Math.PI * 0.9);
        g.stroke();
      }
    }

    // 3. Zone d'atterrissage autour de (0, 0)
    if (ch.ox <= LANDING_CLEAR_RADIUS && ch.ox + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS &&
        ch.oy <= LANDING_CLEAR_RADIUS && ch.oy + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS) {
      const acc = ch.accent || env.accentRgb || [156, 198, 255];
      g.beginPath();
      g.arc(0, 0, 165, 0, Math.PI * 2);
      g.strokeStyle = rgbStr(acc, 0.25);
      g.lineWidth = 2.5;
      g.stroke();

      g.beginPath();
      g.arc(0, 0, 130, 0, Math.PI * 2);
      g.strokeStyle = rgbStr(acc, 0.16);
      g.lineWidth = 1.5;
      g.stroke();
    }

    // 4. Ponts d'argent et d'ardoise lunaire
    if (ch.bridges && ch.bridges.length > 0) {
      for (let i = 0; i < ch.bridges.length; i++) {
        drawBridge(g, ch.bridges[i]);
      }
    }

    g.restore();

    // Couche décors (peut déborder légèrement dans la marge pad)
    g.save();
    g.translate(pad - ch.ox, pad - ch.oy);

    // 5. Flore lunaire bioluminescente
    for (let fi = 0; fi < ch.flora.length; fi++) {
      const f = ch.flora[fi];
      g.fillStyle = "rgba(6, 10, 24, 0.34)";
      g.beginPath();
      g.arc(f.x + 3, f.y + 4, f.r * 1.05, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = f.glow || "rgba(150, 195, 255, 0.12)";
      g.beginPath();
      g.arc(f.x, f.y, f.r * 1.3, 0, Math.PI * 2);
      g.fill();

      const fronds = f.fronds || 6;
      g.lineWidth = 3.2;
      g.lineCap = "round";
      for (let parity = 0; parity < 2; parity++) {
        g.strokeStyle = parity === 0 ? f.dark : f.light;
        g.beginPath();
        for (let i = parity; i < fronds; i += 2) {
          const a = f.rot + (Math.PI * 2 * i) / fronds;
          g.moveTo(f.x, f.y);
          g.lineTo(f.x + Math.cos(a) * f.r, f.y + Math.sin(a) * f.r);
        }
        g.stroke();
      }

      g.fillStyle = "#d8ecff";
      g.beginPath();
      g.arc(f.x, f.y, 2.4, 0, Math.PI * 2);
      g.fill();
    }

    // 6. Rochers de basalte lunaire
    for (let ri = 0; ri < ch.rocks.length; ri++) {
      const r = ch.rocks[ri];
      const pts = r.pts;
      g.fillStyle = "rgba(4, 7, 18, 0.44)";
      g.beginPath();
      for (let idx = 0; idx < pts.length; idx++) {
        const p = pts[idx];
        if (idx === 0) g.moveTo(r.x + p[0] + 4, r.y + p[1] + 5);
        else g.lineTo(r.x + p[0] + 4, r.y + p[1] + 5);
      }
      g.closePath();
      g.fill();

      g.fillStyle = r.col;
      g.beginPath();
      for (let idx = 0; idx < pts.length; idx++) {
        const p = pts[idx];
        if (idx === 0) g.moveTo(r.x + p[0], r.y + p[1]);
        else g.lineTo(r.x + p[0], r.y + p[1]);
      }
      g.closePath();
      g.fill();

      g.fillStyle = r.hi;
      g.beginPath();
      for (let idx = 0; idx < pts.length; idx++) {
        const p = pts[idx];
        if (idx === 0) g.moveTo(r.x + p[0] * 0.55 - 2, r.y + p[1] * 0.55 - 2);
        else g.lineTo(r.x + p[0] * 0.55 - 2, r.y + p[1] * 0.55 - 2);
      }
      g.closePath();
      g.fill();
    }

    // 7. Cristaux sélènes bioluminescents
    for (let ci = 0; ci < ch.crystals.length; ci++) {
      const cr = ch.crystals[ci];
      g.fillStyle = rgbStr(cr.rgb, 0.22);
      g.beginPath();
      g.arc(cr.x, cr.y, 21 * cr.sc, 0, Math.PI * 2);
      g.fill();
      for (let i = 0; i < 3; i++) {
        const a = cr.rot + i * 2.1;
        const len = (13 - i * 2.2) * cr.sc;
        const wid = 4.2 * cr.sc;
        const dx = Math.cos(a), dy = Math.sin(a);
        const px = -dy, py = dx;
        g.fillStyle = rgbStr(shadeRGB(cr.rgb, -0.14 * i));
        g.beginPath();
        g.moveTo(cr.x - dx * 3 * cr.sc, cr.y - dy * 3 * cr.sc);
        g.lineTo(cr.x + px * wid, cr.y + py * wid);
        g.lineTo(cr.x + dx * len, cr.y + dy * len);
        g.lineTo(cr.x - px * wid, cr.y - py * wid);
        g.closePath();
        g.fill();
      }
      g.fillStyle = "rgba(240, 248, 255, 0.72)";
      g.beginPath();
      g.arc(cr.x, cr.y, 2.2 * cr.sc, 0, Math.PI * 2);
      g.fill();
    }

    g.restore();
    return canvas;
  }

  function drawChunk(ctx, ch, env) {
    const timeSec = Number(env.timeSec) || 0;
    const cacheTag = (ch.theme || "") + "|" + env.CHUNK_SIZE;
    if (!ch._archipelStaticCanvas || ch._archipelStaticTag !== cacheTag) {
      ch._archipelStaticCanvas = renderStaticChunkCanvas(ch, env);
      ch._archipelStaticTag = cacheTag;
    }

    // 1. Fond, cratères, ponts, flore, rochers et cristaux pré-rendus en un seul blit
    if (ch._archipelStaticCanvas) {
      ctx.drawImage(ch._archipelStaticCanvas, ch.ox - CHUNK_CACHE_PAD, ch.oy - CHUNK_CACHE_PAD);
    }

    // 2. Reflets stellaires sur la mer (3 lots batchés, zéro allocation de chaîne)
    if (ch.seaStars && ch.seaStars.length > 0) {
      const prevAlpha = ctx.globalAlpha;
      ctx.fillStyle = "#dcecff";
      for (let b = 0; b < 3; b++) {
        const alpha = 0.20 + 0.35 * (0.5 + 0.5 * Math.sin(timeSec * 1.9 + b * 2.094 + ch.cx * 0.37 + ch.cy * 0.53));
        ctx.globalAlpha = prevAlpha * alpha;
        ctx.beginPath();
        let hasAny = false;
        for (let i = 0; i < ch.seaStars.length; i++) {
          const st = ch.seaStars[i];
          if ((st.bucket !== undefined ? st.bucket : (i % 3)) !== b) continue;
          hasAny = true;
          ctx.moveTo(st.x + st.r, st.y);
          ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
          if (st.streak) {
            ctx.rect(st.x - st.r * 3.5, st.y, st.r * 7, 1.3);
          }
        }
        if (hasAny) ctx.fill();
      }
      ctx.globalAlpha = prevAlpha;
    }

    // 3. Écume argentée animée sur les rivages (lot unique)
    if (ch.foamDots && ch.foamDots.length > 0) {
      const prevAlpha = ctx.globalAlpha;
      const pulse = 0.15 + 0.09 * Math.sin(timeSec * 2.1 + ch.cx * 0.7 + ch.cy * 0.5);
      ctx.globalAlpha = prevAlpha * pulse;
      ctx.fillStyle = "#c4e0ff";
      ctx.beginPath();
      for (let i = 0; i < ch.foamDots.length; i++) {
        const fd = ch.foamDots[i];
        ctx.moveTo(fd.x + fd.r, fd.y);
        ctx.arc(fd.x, fd.y, fd.r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.globalAlpha = prevAlpha;
    }

    // 4. Ressources récoltables
    if (typeof env.drawPickups === "function") {
      env.drawPickups(ctx, ch);
    }
  }

  // --- Moteur de Météo Céleste & Atmosphère Lunaire (optimisé) ---
  const WEATHER_STATES = [
    { id: "clear",  icon: "🌕", label: "Pleine lune",      rain: 0.0,  mist: 0.06, tint: [18, 28, 62, 0.09], storm: 0.0 },
    { id: "breeze", icon: "🌙", label: "Brise sélène",     rain: 0.04, mist: 0.18, tint: [20, 34, 72, 0.12], storm: 0.0 },
    { id: "mist",   icon: "🌫️", label: "Brume lunaire",    rain: 0.08, mist: 0.60, tint: [32, 48, 86, 0.16], storm: 0.0 },
    { id: "rain",   icon: "🌠", label: "Pluie d'argent",   rain: 0.65, mist: 0.26, tint: [14, 22, 54, 0.19], storm: 0.0 },
    { id: "storm",  icon: "🌑", label: "Éclipse orageuse", rain: 0.95, mist: 0.38, tint: [10, 14, 38, 0.25], storm: 1.0 },
  ];

  const WEATHER_STATE_BY_ID = Object.create(null);
  for (let i = 0; i < WEATHER_STATES.length; i++) {
    WEATHER_STATE_BY_ID[WEATHER_STATES[i].id] = WEATHER_STATES[i];
  }

  const RAIN_DROP_COUNT = 110;
  const MIST_BAND_COUNT = 5;
  const LUNAR_MOTE_COUNT = 26;

  const weatherRuntime = {
    initialized: false,
    dropX: new Float32Array(RAIN_DROP_COUNT),
    dropY: new Float32Array(RAIN_DROP_COUNT),
    dropLen: new Float32Array(RAIN_DROP_COUNT),
    dropSpd: new Float32Array(RAIN_DROP_COUNT),
    moteX: new Float32Array(LUNAR_MOTE_COUNT),
    moteY: new Float32Array(LUNAR_MOTE_COUNT),
    moteR: new Float32Array(LUNAR_MOTE_COUNT),
    moteSpd: new Float32Array(LUNAR_MOTE_COUNT),
    motePhase: new Float32Array(LUNAR_MOTE_COUNT),
    mistBands: [],
    mistSprite: null,
    vignetteCanvas: null,
    vignetteKey: "",
    badgeCanvas: null,
    badgeKey: "",
    badgeW: 0,
    badgeH: 0,
    lightningAlpha: 0,
    nextLightningAt: 4,
    currentLabel: "🌕 Pleine lune",
    // Profil réutilisé sans allocation et mis en cache pour la frame courante
    profile: {
      icon: "🌕",
      label: "Pleine lune",
      rain: 0,
      mist: 0,
      storm: 0,
      tint: [0, 0, 0, 0],
      wind: 1,
    },
    cacheTimeSec: -1,
    cacheEnabled: false,
    cacheMode: "",
    cacheIntensity: -1,
    cacheCycleSec: -1,
    cacheWind: -1,
    cacheSeed: -1,
    lastTintKey: "",
    lastTintStyle: "",
    lastRainAlphaQ: -1,
    lastRainStyle: "",
  };

  function pickWeatherState(stepIdx, seed) {
    const r = hash2u(stepIdx, 7, seed + 881);
    if (r < 0.28) return WEATHER_STATES[0]; // clear
    if (r < 0.48) return WEATHER_STATES[1]; // breeze
    if (r < 0.65) return WEATHER_STATES[2]; // mist
    if (r < 0.85) return WEATHER_STATES[3]; // rain
    return WEATHER_STATES[4];               // storm
  }

  function ensureWeatherParticles() {
    if (!weatherRuntime.initialized) {
      const rng = mulberry32(90210);
      for (let i = 0; i < RAIN_DROP_COUNT; i++) {
        weatherRuntime.dropX[i] = rng();
        weatherRuntime.dropY[i] = rng();
        weatherRuntime.dropLen[i] = 10 + rng() * 16;
        weatherRuntime.dropSpd[i] = 0.55 + rng() * 0.65;
      }
      for (let i = 0; i < LUNAR_MOTE_COUNT; i++) {
        weatherRuntime.moteX[i] = rng();
        weatherRuntime.moteY[i] = rng();
        weatherRuntime.moteR[i] = 1.0 + rng() * 1.9;
        weatherRuntime.moteSpd[i] = 0.008 + rng() * 0.016;
        weatherRuntime.motePhase[i] = rng() * Math.PI * 2;
      }
      weatherRuntime.mistBands.length = 0;
      for (let i = 0; i < MIST_BAND_COUNT; i++) {
        weatherRuntime.mistBands.push({
          x: rng(),
          y: 0.08 + (i / MIST_BAND_COUNT) * 0.85,
          w: 0.36 + rng() * 0.34,
          h: 0.14 + rng() * 0.12,
          spd: 0.012 + rng() * 0.018,
        });
      }
      weatherRuntime.initialized = true;
    }
    // Pré-rendu unique du dégradé radial de brume sélène (évite createRadialGradient à chaque frame)
    if (!weatherRuntime.mistSprite && typeof document !== "undefined") {
      const size = 128;
      const cv = document.createElement("canvas");
      cv.width = size;
      cv.height = size;
      const g = cv.getContext("2d");
      if (g) {
        const c = size * 0.5;
        const grad = g.createRadialGradient(c, c, c * 0.08, c, c, c);
        grad.addColorStop(0, "rgba(190, 214, 248, 1)");
        grad.addColorStop(1, "rgba(190, 214, 248, 0)");
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
      }
      weatherRuntime.mistSprite = cv;
    }
  }

  function getCachedLunarVignette(viewW, viewH) {
    if (typeof document === "undefined" || viewW <= 0 || viewH <= 0) return null;
    // Dégradé radial très doux : rendu au quart de résolution (16x moins de bande passante GPU sur mobile)
    const w = Math.max(64, Math.round(viewW * 0.25));
    const h = Math.max(64, Math.round(viewH * 0.25));
    const key = `${w}x${h}`;
    if (weatherRuntime.vignetteCanvas && weatherRuntime.vignetteKey === key) {
      return weatherRuntime.vignetteCanvas;
    }
    const cv = weatherRuntime.vignetteCanvas || document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const g = cv.getContext("2d");
    if (!g) return null;

    g.clearRect(0, 0, w, h);
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxR = Math.hypot(cx, cy);
    const vig = g.createRadialGradient(cx, cy, maxR * 0.38, cx, cy, maxR);
    vig.addColorStop(0, "rgba(6, 10, 26, 0)");
    vig.addColorStop(1, "rgba(6, 10, 26, 0.28)");
    g.fillStyle = vig;
    g.fillRect(0, 0, w, h);

    // Lueur directionnelle de clair de lune dans le coin supérieur gauche
    const moonX = w * 0.14;
    const moonY = h * 0.14;
    const moonR = Math.max(w, h) * 0.55;
    const moonGlow = g.createRadialGradient(moonX, moonY, 0, moonX, moonY, moonR);
    moonGlow.addColorStop(0, "rgba(182, 214, 255, 0.09)");
    moonGlow.addColorStop(1, "rgba(182, 214, 255, 0)");
    g.fillStyle = moonGlow;
    g.fillRect(0, 0, w, h);

    weatherRuntime.vignetteCanvas = cv;
    weatherRuntime.vignetteKey = key;
    return cv;
  }

  function getCachedBadge(badgeText) {
    if (typeof document === "undefined") return null;
    const dpr = Math.min(2, Math.max(1, Number(window.devicePixelRatio) || 1));
    const key = `${badgeText}|${dpr}`;
    if (weatherRuntime.badgeCanvas && weatherRuntime.badgeKey === key) {
      return weatherRuntime.badgeCanvas;
    }
    const cv = weatherRuntime.badgeCanvas || document.createElement("canvas");
    const g = cv.getContext("2d");
    if (!g) return null;

    const font = '600 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    g.font = font;
    const textW = Math.ceil(g.measureText(badgeText).width);
    const bw = textW + 22;
    const bh = 28;
    const pad = 2;
    cv.width = Math.ceil((bw + pad * 2) * dpr);
    cv.height = Math.ceil((bh + pad * 2) * dpr);

    g.setTransform(dpr, 0, 0, dpr, pad * dpr, pad * dpr);
    g.fillStyle = "rgba(10, 15, 32, 0.76)";
    g.strokeStyle = "rgba(168, 206, 255, 0.50)";
    g.lineWidth = 1;
    g.beginPath();
    if (typeof g.roundRect === "function") {
      g.roundRect(0, 0, bw, bh, 14);
    } else {
      g.rect(0, 0, bw, bh);
    }
    g.fill();
    g.stroke();

    g.font = font;
    g.fillStyle = "#e6f0ff";
    g.textAlign = "left";
    g.textBaseline = "middle";
    g.fillText(badgeText, 11, bh * 0.5 + 0.5);

    weatherRuntime.badgeCanvas = cv;
    weatherRuntime.badgeKey = key;
    weatherRuntime.badgeW = bw + pad * 2;
    weatherRuntime.badgeH = bh + pad * 2;
    return cv;
  }

  function resolveWeatherProfile(timeSec, env) {
    const b = (env && env.biome) || {};
    const enabled = b.weatherEnabled !== undefined ? Boolean(b.weatherEnabled) : true;
    if (!enabled) {
      weatherRuntime.cacheEnabled = false;
      weatherRuntime.cacheTimeSec = timeSec;
      return null;
    }

    const mode = String(b.weatherMode || "generative").toLowerCase();
    const intensity = clamp(Number(b.weatherIntensity ?? 0.75), 0, 1);
    const cycleSec = clamp(Number(b.weatherCycleSec ?? 45), 10, 300);
    const wind = clamp(Number(b.weatherWind ?? 1.0), 0, 2.5);
    const seed = (env && env.worldSeed) || 482913;

    if (
      weatherRuntime.cacheEnabled &&
      weatherRuntime.cacheTimeSec === timeSec &&
      weatherRuntime.cacheMode === mode &&
      weatherRuntime.cacheIntensity === intensity &&
      weatherRuntime.cacheCycleSec === cycleSec &&
      weatherRuntime.cacheWind === wind &&
      weatherRuntime.cacheSeed === seed
    ) {
      return weatherRuntime.profile;
    }

    weatherRuntime.cacheEnabled = true;
    weatherRuntime.cacheTimeSec = timeSec;
    weatherRuntime.cacheMode = mode;
    weatherRuntime.cacheIntensity = intensity;
    weatherRuntime.cacheCycleSec = cycleSec;
    weatherRuntime.cacheWind = wind;
    weatherRuntime.cacheSeed = seed;

    const prof = weatherRuntime.profile;
    const tintMul = 0.4 + 0.6 * intensity;

    if (mode !== "generative") {
      const fixed = WEATHER_STATE_BY_ID[mode] || WEATHER_STATES[0];
      prof.icon = fixed.icon;
      prof.label = fixed.label;
      prof.rain = fixed.rain * intensity;
      prof.mist = fixed.mist * intensity;
      prof.storm = fixed.storm * intensity;
      prof.tint[0] = fixed.tint[0];
      prof.tint[1] = fixed.tint[1];
      prof.tint[2] = fixed.tint[2];
      prof.tint[3] = fixed.tint[3] * tintMul;
      prof.wind = wind;
      return prof;
    }

    // Météo générative : séquence déterministe par graine avec transitions douces
    const phaseFloat = Math.max(0, timeSec) / cycleSec;
    const idx0 = Math.floor(phaseFloat);
    const frac = phaseFloat - idx0;
    const blend = smoothstep(0.72, 1.0, frac);

    const s0 = pickWeatherState(idx0, seed);
    const s1 = pickWeatherState(idx0 + 1, seed);
    const active = blend > 0.5 ? s1 : s0;

    prof.icon = active.icon;
    prof.label = active.label;
    prof.rain = lerp(s0.rain, s1.rain, blend) * intensity;
    prof.mist = lerp(s0.mist, s1.mist, blend) * intensity;
    prof.storm = lerp(s0.storm, s1.storm, blend) * intensity;
    prof.tint[0] = lerp(s0.tint[0], s1.tint[0], blend);
    prof.tint[1] = lerp(s0.tint[1], s1.tint[1], blend);
    prof.tint[2] = lerp(s0.tint[2], s1.tint[2], blend);
    prof.tint[3] = lerp(s0.tint[3], s1.tint[3], blend) * tintMul;
    prof.wind = wind;
    return prof;
  }

  // --- Faune lunaire bioluminescente de l'archipel (espèces marines, terrestres et amphibies) ---
  const CRITTER_SPECIES = [
    // Marines
    {
      id: "poisson_corail",
      habitat: "marine",
      behavior: "flee",
      fleeSpeed: 122,
      wanderSpeed: 28,
      sizeRange: [9.5, 13.5],
      palettes: [
        { body: "#60a5fa", belly: "#dbeafe", fin: "#93c5fd", stripe: "#f0f9ff" },
        { body: "#818cf8", belly: "#e0e7ff", fin: "#a5b4fc", stripe: "#f8fafc" },
        { body: "#67e8f9", belly: "#cffafe", fin: "#c4b5fd", stripe: "#ffffff" },
      ],
    },
    {
      id: "raie_mini",
      habitat: "marine",
      behavior: "flee",
      fleeSpeed: 108,
      wanderSpeed: 26,
      sizeRange: [13, 17],
      palettes: [
        { body: "#1e293b", belly: "#64748b", fin: "#93c5fd", spot: "#e0f2fe" },
        { body: "#312e81", belly: "#6366f1", fin: "#a5b4fc", spot: "#eef2ff" },
        { body: "#1e3a5f", belly: "#60a5fa", fin: "#bae6fd", spot: "#f0f9ff" },
      ],
    },
    {
      id: "meduse_lagon",
      habitat: "marine",
      behavior: "hide",
      fleeSpeed: 0,
      wanderSpeed: 16,
      sizeRange: [10, 14],
      palettes: [
        { body: "#7dd3fc", glow: "#e0f2fe", tentacle: "#bae6fd" },
        { body: "#a78bfa", glow: "#ede9fe", tentacle: "#ddd6fe" },
        { body: "#93c5fd", glow: "#eff6ff", tentacle: "#bfdbfe" },
      ],
    },
    // Terrestres
    {
      id: "gecko_palme",
      habitat: "terrestrial",
      behavior: "flee",
      fleeSpeed: 118,
      wanderSpeed: 24,
      sizeRange: [10, 13.5],
      palettes: [
        { body: "#94a3b8", belly: "#e2e8f0", spot: "#475569" },
        { body: "#67e8f9", belly: "#cffafe", spot: "#0e7490" },
        { body: "#a78bfa", belly: "#ede9fe", spot: "#5b21b6" },
        { body: "#7dd3fc", belly: "#e0f2fe", spot: "#1e40af" },
      ],
    },
    {
      id: "oiseau_iles",
      habitat: "terrestrial",
      behavior: "flee",
      fleeSpeed: 125,
      wanderSpeed: 22,
      sizeRange: [9.5, 12.5],
      palettes: [
        { body: "#cbd5e1", wing: "#64748b", crest: "#e0f2fe", beak: "#93c5fd" },
        { body: "#93c5fd", wing: "#475569", crest: "#f8fafc", beak: "#bae6fd" },
        { body: "#c4b5fd", wing: "#6d28d9", crest: "#ede9fe", beak: "#a5f3fc" },
      ],
    },
    {
      id: "bernard_hermite",
      habitat: "terrestrial",
      behavior: "hide",
      fleeSpeed: 0,
      wanderSpeed: 18,
      sizeRange: [10, 13.5],
      palettes: [
        { shell: "#94a3b8", spiral: "#475569", body: "#7dd3fc", claw: "#bae6fd" },
        { shell: "#cbd5e1", spiral: "#64748b", body: "#a78bfa", claw: "#ddd6fe" },
        { shell: "#7c3aed", spiral: "#4c1d95", body: "#93c5fd", claw: "#dbeafe" },
      ],
    },
    {
      id: "galet_timide",
      habitat: "terrestrial",
      behavior: "hide",
      fleeSpeed: 0,
      wanderSpeed: 16,
      sizeRange: [9.5, 13],
      palettes: [
        { shell: "#64748b", moss: "#7dd3fc", body: "#e2e8f0", spot: "#334155" },
        { shell: "#7c8599", moss: "#a5b4fc", body: "#f1f5f9", spot: "#475569" },
        { shell: "#525b70", moss: "#67e8f9", body: "#dbeafe", spot: "#1e293b" },
      ],
    },
    // Amphibies
    {
      id: "grenouille_lagon",
      habitat: "amphibious",
      behavior: "flee",
      fleeSpeed: 112,
      wanderSpeed: 22,
      sizeRange: [9.5, 12.5],
      palettes: [
        { body: "#38bdf8", belly: "#e0f2fe", spot: "#1e3a8a", eye: "#e2e8f0" },
        { body: "#818cf8", belly: "#e0e7ff", spot: "#312e81", eye: "#bae6fd" },
        { body: "#94a3b8", belly: "#f1f5f9", spot: "#334155", eye: "#a5f3fc" },
      ],
    },
    {
      id: "axolotl_recif",
      habitat: "amphibious",
      behavior: "flee",
      fleeSpeed: 105,
      wanderSpeed: 24,
      sizeRange: [10.5, 14],
      palettes: [
        { body: "#dbeafe", gill: "#60a5fa", belly: "#f8fafc" },
        { body: "#ddd6fe", gill: "#a78bfa", belly: "#f5f3ff" },
        { body: "#cffafe", gill: "#22d3ee", belly: "#ecfeff" },
      ],
    },
    {
      id: "crabe_sable",
      habitat: "amphibious",
      behavior: "hide",
      fleeSpeed: 0,
      wanderSpeed: 22,
      sizeRange: [9.5, 13],
      palettes: [
        { body: "#93c5fd", shell: "#60a5fa", claw: "#dbeafe" },
        { body: "#c4b5fd", shell: "#8b5cf6", claw: "#ede9fe" },
      ],
    },
    {
      id: "tortue_mini",
      habitat: "amphibious",
      behavior: "hide",
      fleeSpeed: 0,
      wanderSpeed: 20,
      sizeRange: [11, 14.5],
      palettes: [
        { shell: "#334155", rim: "#93c5fd", skin: "#64748b" },
        { shell: "#312e81", rim: "#a5b4fc", skin: "#4f46e5" },
      ],
    },
  ];

  const CRITTER_BY_ID = Object.create(null);
  const CRITTER_BY_HABITAT = { marine: [], terrestrial: [], amphibious: [] };
  for (let i = 0; i < CRITTER_SPECIES.length; i++) {
    const sp = CRITTER_SPECIES[i];
    CRITTER_BY_ID[sp.id] = sp;
    CRITTER_BY_HABITAT[sp.habitat].push(sp);
  }

  const critterRuntime = {
    chunks: new Map(),
    seedKey: "",
    lastCcx: null,
    lastCcy: null,
    particles: [],
    nextId: 1,
  };

  function angleDiff(a, b) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return d;
  }

  function lerpAngle(a, b, t) {
    return a + angleDiff(a, b) * clamp(t, 0, 1);
  }

  function isCritterTerrainValid(habitat, wx, wy, env) {
    if (habitat !== "marine" && Math.hypot(wx, wy) < 95) return false;
    const h = sampleIslandHeight(wx, wy, env);
    if (habitat === "marine") {
      return h < -0.03;
    }
    if (habitat === "terrestrial") {
      return h >= 0.05;
    }
    // Amphibie : eau et terre ferme libres (hors noyau du vaisseau)
    return true;
  }

  function spawnCritterParticle(kind, x, y, maxR) {
    if (critterRuntime.particles.length >= 56) {
      critterRuntime.particles.shift();
    }
    critterRuntime.particles.push({
      kind, // "ripple" | "puff"
      x,
      y,
      age: 0,
      maxAge: kind === "ripple" ? 0.65 : 0.45,
      maxR: maxR || (kind === "ripple" ? 18 : 8),
      vx: kind === "puff" ? (Math.random() - 0.5) * 16 : 0,
      vy: kind === "puff" ? (Math.random() - 0.5) * 16 - 4 : 0,
    });
  }

  function generateCritterChunk(cx, cy, env) {
    const CHUNK_SIZE = env.CHUNK_SIZE || 512;
    const worldSeed = (env && env.worldSeed) || 482913;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = ((worldSeed * 2654435761) ^ (cx * 374761393) ^ (cy * 668265263) ^ 0x9e3779b9) >>> 0;
    const rng = mulberry32(seed);
    const targetCount = 5 + Math.floor(rng() * 3); // 5..7
    const list = [];

    for (let attempt = 0; attempt < 16 && list.length < targetCount; attempt++) {
      const wx = ox + 36 + rng() * (CHUNK_SIZE - 72);
      const wy = oy + 36 + rng() * (CHUNK_SIZE - 72);
      if (Math.hypot(wx, wy) < 115) continue;
      if (pointOnBridge(wx, wy, env, 16)) continue;

      let tooClose = false;
      for (let j = 0; j < list.length; j++) {
        if (Math.hypot(wx - list[j].x, wy - list[j].y) < 44) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const h = sampleIslandHeight(wx, wy, env);
      let pool = null;
      if (h < -0.07) {
        if (h >= -0.18 && rng() < 0.35) {
          pool = CRITTER_BY_HABITAT.amphibious;
        } else {
          pool = CRITTER_BY_HABITAT.marine;
        }
      } else if (h <= 0.24) {
        pool = CRITTER_BY_HABITAT.amphibious;
      } else {
        pool = CRITTER_BY_HABITAT.terrestrial;
      }
      if (!pool || pool.length === 0) continue;

      const sp = pool[Math.floor(rng() * pool.length)];
      const pal = sp.palettes[Math.floor(rng() * sp.palettes.length)];
      const size = sp.sizeRange[0] + rng() * (sp.sizeRange[1] - sp.sizeRange[0]);
      const initAngle = rng() * Math.PI * 2;
      const fleeDist = sp.behavior === "hide" ? (105 + rng() * 25) : (110 + rng() * 25);
      const unhideDist = 175 + rng() * 30;

      list.push({
        id: critterRuntime.nextId++,
        species: sp.id,
        habitat: sp.habitat,
        behavior: sp.behavior,
        x: wx,
        y: wy,
        homeX: wx,
        homeY: wy,
        vx: 0,
        vy: 0,
        angle: initAngle,
        gazeAngle: initAngle,
        size,
        palette: pal,
        phase: rng() * Math.PI * 2,
        state: "idle",
        stateTimer: 1.0 + rng() * 2.5,
        wanderAngle: initAngle,
        hideAmount: 0,
        hopPhase: 0,
        inWater: sp.habitat === "marine" ? true : (sp.habitat === "terrestrial" ? false : (h < 0.02)),
        alertLevel: 0,
        fleeDist,
        unhideDist,
        fxCooldown: 0,
        moveCheckTimer: 0,
        waterCheckTimer: 0,
        cachedMoveAng: initAngle,
      });
    }
    return { cx, cy, ox, oy, size: CHUNK_SIZE, list };
  }

  function ensureCritterChunks(env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const worldSeed = (env && env.worldSeed) || 482913;
    const scale = Number(env && env.biomeScale) || 1.0;
    const seedKey = `${worldSeed}|${scale.toFixed(3)}`;
    if (critterRuntime.seedKey !== seedKey) {
      critterRuntime.chunks.clear();
      critterRuntime.particles.length = 0;
      critterRuntime.seedKey = seedKey;
      critterRuntime.lastCcx = null;
      critterRuntime.lastCcy = null;
    }

    const focus = (env && env.cam) || (env && env.alien) || { x: 0, y: 0 };
    const ccx = Math.floor((Number(focus.x) || 0) / CHUNK_SIZE);
    const ccy = Math.floor((Number(focus.y) || 0) / CHUNK_SIZE);
    if (critterRuntime.lastCcx === ccx && critterRuntime.lastCcy === ccy) {
      return;
    }
    critterRuntime.lastCcx = ccx;
    critterRuntime.lastCcy = ccy;

    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const cx = ccx + dx;
        const cy = ccy + dy;
        const key = (cx + 32768) * 65536 + (cy + 32768);
        if (!critterRuntime.chunks.has(key)) {
          critterRuntime.chunks.set(key, generateCritterChunk(cx, cy, env));
        }
      }
    }

    for (const [key, ch] of critterRuntime.chunks.entries()) {
      if (Math.abs(ch.cx - ccx) > 4 || Math.abs(ch.cy - ccy) > 4) {
        critterRuntime.chunks.delete(key);
      }
    }
  }

  const FLEE_CANDIDATE_OFFSETS = [0, 0.5, -0.5, 1.05, -1.05, 1.6, -1.6];

  function pickValidMoveAngle(c, desiredAngle, lookDist, env) {
    for (let i = 0; i < FLEE_CANDIDATE_OFFSETS.length; i++) {
      const cand = desiredAngle + FLEE_CANDIDATE_OFFSETS[i];
      const nx = c.x + Math.cos(cand) * lookDist;
      const ny = c.y + Math.sin(cand) * lookDist;
      if (isCritterTerrainValid(c.habitat, nx, ny, env)) {
        return cand;
      }
    }
    return null;
  }

  function updateCritters(dtRaw, timeSec, env) {
    const dt = clamp(Number(dtRaw) || 0.016, 0.001, 0.05);
    ensureCritterChunks(env);

    const alien = env && env.alien ? env.alien : null;
    const hasAlien = Boolean(alien && Number.isFinite(alien.x) && Number.isFinite(alien.y));
    const ax = hasAlien ? alien.x : 0;
    const ay = hasAlien ? alien.y : 0;

    // Culling d'update : ne simule que les chunks proches de la caméra / de l'alien
    const cam = (env && env.cam) || (hasAlien ? { x: ax, y: ay } : { x: 0, y: 0 });
    const zoom = Math.max(0.25, Number(env && env.currentZoom) || 1);
    const viewW = Number((env && env.viewW) || (env && env.canvas && env.canvas.width) || 1280);
    const viewH = Number((env && env.viewH) || (env && env.canvas && env.canvas.height) || 720);
    const activeHalf = Math.max(viewW, viewH) * 0.6 / zoom + 360;
    const actMinX = cam.x - activeHalf;
    const actMaxX = cam.x + activeHalf;
    const actMinY = cam.y - activeHalf;
    const actMaxY = cam.y + activeHalf;

    for (const ch of critterRuntime.chunks.values()) {
      if (ch.ox + ch.size < actMinX || ch.ox > actMaxX || ch.oy + ch.size < actMinY || ch.oy > actMaxY) {
        continue;
      }
      const list = ch.list;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        const sp = CRITTER_BY_ID[c.species];
        if (!sp) continue;

        if (c.fxCooldown > 0) c.fxCooldown = Math.max(0, c.fxCooldown - dt);
        if (c.moveCheckTimer > 0) c.moveCheckTimer -= dt;
        if (c.habitat === "amphibious") {
          if (c.waterCheckTimer > 0) c.waterCheckTimer -= dt;
          if (c.waterCheckTimer <= 0 && (c.vx !== 0 || c.vy !== 0)) {
            c.inWater = sampleIslandHeight(c.x, c.y, env) < 0.02;
            c.waterCheckTimer = 0.16;
          }
        }

        let dist = Infinity;
        let toAlienAng = c.gazeAngle;
        if (hasAlien) {
          const dx = ax - c.x;
          const dy = ay - c.y;
          const dist2 = dx * dx + dy * dy;
          if (dist2 < 129600) { // 360 * 360
            dist = Math.sqrt(dist2);
            toAlienAng = Math.atan2(dy, dx);
          }
        }

        // Regard vers l'alien
        if (hasAlien && dist < 360) {
          c.gazeAngle = lerpAngle(c.gazeAngle, toAlienAng, dt * 8.5);
          const targetAlert = smoothstep(250, 120, dist);
          c.alertLevel = lerp(c.alertLevel, targetAlert, dt * 6);
          if (c.state === "idle") {
            c.angle = lerpAngle(c.angle, toAlienAng, dt * 2.2);
          }
        } else {
          c.gazeAngle = lerpAngle(c.gazeAngle, c.angle, dt * 4);
          c.alertLevel = lerp(c.alertLevel, 0, dt * 3);
        }

        // Logique de proximité : fuite ou camouflage sur place
        if (c.behavior === "hide") {
          if (dist < c.fleeDist) {
            if (c.state !== "hide") {
              c.state = "hide";
              c.vx = 0;
              c.vy = 0;
              if (c.fxCooldown <= 0) {
                spawnCritterParticle(c.inWater ? "ripple" : "puff", c.x, c.y, c.inWater ? 19 : 9);
                c.fxCooldown = 0.45;
              }
            }
            c.hideAmount = Math.min(1, c.hideAmount + dt * 5.5);
          } else if (c.state === "hide") {
            c.hideAmount = Math.min(1, c.hideAmount + dt * 5.5);
            if (dist > c.unhideDist) {
              c.state = "peek";
              c.stateTimer = 0.65 + (c.phase % 0.45);
            }
          } else if (c.state === "peek") {
            if (dist < c.fleeDist + 20) {
              c.state = "hide";
            } else {
              c.hideAmount = lerp(c.hideAmount, 0.38, dt * 4.5);
              c.stateTimer -= dt;
              if (c.stateTimer <= 0) {
                c.state = "idle";
                c.stateTimer = 1.8 + (c.phase % 1.5);
              }
            }
          } else {
            c.hideAmount = Math.max(0, c.hideAmount - dt * 3.8);
          }
        } else {
          // behavior === "flee"
          if (dist < c.fleeDist) {
            if (c.state !== "flee") {
              c.state = "flee";
              c.stateTimer = 1.6 + (c.phase % 1.2);
              c.moveCheckTimer = 0;
              if (c.fxCooldown <= 0) {
                spawnCritterParticle(c.inWater ? "ripple" : "puff", c.x, c.y, c.inWater ? 16 : 8);
                c.fxCooldown = 0.28;
              }
            } else {
              c.stateTimer = Math.max(c.stateTimer, 0.8);
            }
          }
        }

        // Exécution de l'état courant
        if (c.state === "flee") {
          c.stateTimer -= dt;
          if (c.moveCheckTimer <= 0) {
            const awayAng = hasAlien ? Math.atan2(c.y - ay, c.x - ax) : c.angle;
            const desired = awayAng + Math.sin(timeSec * 5 + c.phase) * 0.22;
            c.cachedMoveAng = pickValidMoveAngle(c, desired, 20, env);
            c.moveCheckTimer = 0.09;
          }
          const moveAng = c.cachedMoveAng;
          const isHopper = (c.species === "grenouille_lagon" || c.species === "oiseau_iles") && !c.inWater;
          if (moveAng !== null) {
            c.angle = lerpAngle(c.angle, moveAng, dt * 11);
            let spd = sp.fleeSpeed;
            if (isHopper) {
              c.hopPhase += dt * 11;
              const hopFactor = 0.45 + 0.85 * Math.abs(Math.sin(c.hopPhase));
              spd *= hopFactor;
            } else {
              c.hopPhase = 0;
            }
            const nx = c.x + Math.cos(c.angle) * spd * dt;
            const ny = c.y + Math.sin(c.angle) * spd * dt;
            if (isCritterTerrainValid(c.habitat, nx, ny, env)) {
              c.vx = (nx - c.x) / dt;
              c.vy = (ny - c.y) / dt;
              c.x = nx;
              c.y = ny;
            } else {
              c.vx = 0;
              c.vy = 0;
              c.moveCheckTimer = 0;
            }
            if (c.fxCooldown <= 0) {
              spawnCritterParticle(c.inWater ? "ripple" : "puff", c.x, c.y, c.inWater ? 14 : 6.5);
              c.fxCooldown = c.inWater ? 0.26 : 0.22;
            }
          } else {
            c.vx = 0;
            c.vy = 0;
          }
          if (dist > c.unhideDist + 55 || c.stateTimer <= 0) {
            c.state = "idle";
            c.stateTimer = 1.8 + (c.phase % 1.4);
            c.vx = 0;
            c.vy = 0;
            c.hopPhase = 0;
          }
        } else if (c.state === "hide" || c.state === "peek") {
          c.vx = 0;
          c.vy = 0;
          c.hopPhase = 0;
        } else if (c.state === "wander") {
          c.stateTimer -= dt;
          if (c.moveCheckTimer <= 0) {
            const dxH = c.x - c.homeX;
            const dyH = c.y - c.homeY;
            let desired = c.wanderAngle + Math.sin(timeSec * 1.8 + c.phase) * 0.35;
            if (dxH * dxH + dyH * dyH > 48400) { // 220 * 220
              desired = Math.atan2(c.homeY - c.y, c.homeX - c.x);
            }
            c.cachedMoveAng = pickValidMoveAngle(c, desired, 16, env);
            c.moveCheckTimer = 0.20;
          }
          const moveAng = c.cachedMoveAng;
          if (moveAng !== null) {
            c.angle = lerpAngle(c.angle, moveAng, dt * 5.5);
            const spd = sp.wanderSpeed;
            const nx = c.x + Math.cos(c.angle) * spd * dt;
            const ny = c.y + Math.sin(c.angle) * spd * dt;
            if (c.habitat === "amphibious" || isCritterTerrainValid(c.habitat, nx, ny, env)) {
              c.vx = (nx - c.x) / dt;
              c.vy = (ny - c.y) / dt;
              c.x = nx;
              c.y = ny;
              if (c.species === "grenouille_lagon" && !c.inWater) {
                c.hopPhase += dt * 7;
              } else {
                c.hopPhase = 0;
              }
            } else {
              c.wanderAngle += 1.4;
              c.moveCheckTimer = 0;
            }
          } else {
            c.wanderAngle += 1.7;
            c.vx = 0;
            c.vy = 0;
            c.moveCheckTimer = 0.25;
          }
          if (c.stateTimer <= 0) {
            c.state = "idle";
            c.stateTimer = 1.8 + ((Math.sin(timeSec * 3.1 + c.phase) * 0.5 + 0.5) * 2.7);
            c.vx = 0;
            c.vy = 0;
            c.hopPhase = 0;
          }
        } else {
          // idle
          c.vx = 0;
          c.vy = 0;
          c.hopPhase = 0;
          c.stateTimer -= dt;
          if (c.stateTimer <= 0) {
            c.state = "wander";
            c.stateTimer = 1.2 + ((Math.cos(timeSec * 2.3 + c.phase) * 0.5 + 0.5) * 1.4);
            c.wanderAngle = c.angle + (Math.sin(timeSec * 4.7 + c.phase) * 1.4);
            c.moveCheckTimer = 0;
          }
        }
      }
    }

    // Mise à jour des particules légères (ondes d'eau / poussière)
    for (let i = critterRuntime.particles.length - 1; i >= 0; i--) {
      const p = critterRuntime.particles[i];
      p.age += dt;
      if (p.age >= p.maxAge) {
        critterRuntime.particles.splice(i, 1);
        continue;
      }
      if (p.kind === "puff") {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    }
  }

  function drawTrackingEyes(ctx, offsets, eyeR, pupilR, localLookAngle, widen) {
    const lx = Math.cos(localLookAngle);
    const ly = Math.sin(localLookAngle);
    const r = eyeR * (1 + widen * 0.18);
    const shift = Math.max(0.4, r - pupilR * 0.95);
    const pxOff = lx * shift;
    const pyOff = ly * shift;
    const hiR = Math.max(0.55, pupilR * 0.36);
    const hiOff = pupilR * 0.35;

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < offsets.length; i++) {
      const ex = offsets[i][0];
      const ey = offsets[i][1];
      ctx.moveTo(ex + r, ey);
      ctx.arc(ex, ey, r, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    for (let i = 0; i < offsets.length; i++) {
      const px = offsets[i][0] + pxOff;
      const py = offsets[i][1] + pyOff;
      ctx.moveTo(px + pupilR, py);
      ctx.arc(px, py, pupilR, 0, Math.PI * 2);
    }
    ctx.fill();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    for (let i = 0; i < offsets.length; i++) {
      const hx = offsets[i][0] + pxOff - hiOff;
      const hy = offsets[i][1] + pyOff - hiOff;
      ctx.moveTo(hx + hiR, hy);
      ctx.arc(hx, hy, hiR, 0, Math.PI * 2);
    }
    ctx.fill();
  }

  function drawCritter(ctx, c, timeSec) {
    const s = c.size;
    const pal = c.palette;
    const hide = c.hideAmount;
    const emerge = 1 - hide;
    const speed = Math.hypot(c.vx, c.vy);
    const swimWiggle = Math.sin(timeSec * (speed > 45 ? 16 : 6.5) + c.phase);
    const lookLocal = angleDiff(c.angle, c.gazeAngle);
    const widen = c.alertLevel;
    const hopOffset = c.hopPhase > 0 ? Math.abs(Math.sin(c.hopPhase)) * 5.5 : 0;

    ctx.save();
    ctx.translate(c.x, c.y);

    // Ombre ou anneau d'eau
    if (c.inWater) {
      ctx.fillStyle = "rgba(4, 8, 22, 0.36)";
      ctx.beginPath();
      ctx.ellipse(2, 4, s * 0.85, s * 0.55, c.angle, 0, Math.PI * 2);
      ctx.fill();
      if (speed > 20 || c.species === "meduse_lagon") {
        const ringR = s * (1.05 + 0.16 * Math.sin(timeSec * 5 + c.phase));
        ctx.strokeStyle = "rgba(186, 220, 255, 0.30)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(0, 0, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      const shScale = Math.max(0.55, 1 - hopOffset * 0.06);
      ctx.fillStyle = "rgba(6, 10, 24, 0.32)";
      ctx.beginPath();
      ctx.ellipse(2, 3.5, s * 0.78 * shScale, s * 0.52 * shScale, c.angle, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(0, -hopOffset);
    ctx.rotate(c.angle);

    if (c.species === "poisson_corail") {
      // Nageoire caudale oscillante
      ctx.fillStyle = pal.fin;
      ctx.beginPath();
      ctx.moveTo(-s * 0.65, 0);
      ctx.lineTo(-s * 1.25, -s * 0.42 + swimWiggle * 2.4);
      ctx.lineTo(-s * 1.1, swimWiggle * 1.6);
      ctx.lineTo(-s * 1.25, s * 0.42 + swimWiggle * 2.4);
      ctx.closePath();
      ctx.fill();

      // Nageoires pectorales
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.48, s * 0.28, s * 0.16, -0.45 + swimWiggle * 0.18, 0, Math.PI * 2);
      ctx.ellipse(0, s * 0.48, s * 0.28, s * 0.16, 0.45 - swimWiggle * 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Corps fuselé
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.8, s * 0.44, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bande tropicale
      ctx.fillStyle = pal.stripe;
      ctx.fillRect(-s * 0.18, -s * 0.36, s * 0.22, s * 0.72);

      // Nageoire dorsale
      ctx.fillStyle = pal.fin;
      ctx.beginPath();
      ctx.ellipse(-s * 0.1, 0, s * 0.34, s * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      drawTrackingEyes(ctx, [[s * 0.42, -s * 0.18], [s * 0.42, s * 0.18]], s * 0.16, s * 0.08, lookLocal, widen);
    } else if (c.species === "raie_mini") {
      const wing = Math.sin(timeSec * (speed > 45 ? 11 : 4.5) + c.phase) * 0.18;
      // Queue fine
      ctx.strokeStyle = pal.belly;
      ctx.lineWidth = 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-s * 0.55, 0);
      ctx.quadraticCurveTo(-s * 1.0, swimWiggle * 3, -s * 1.45, swimWiggle * 4.5);
      ctx.stroke();

      // Ailes losange ondulantes
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.moveTo(s * 0.72, 0);
      ctx.quadraticCurveTo(s * 0.1, -s * (1.05 + wing), -s * 0.55, -s * 0.28);
      ctx.lineTo(-s * 0.72, 0);
      ctx.lineTo(-s * 0.55, s * 0.28);
      ctx.quadraticCurveTo(s * 0.1, s * (1.05 + wing), s * 0.72, 0);
      ctx.closePath();
      ctx.fill();

      // Taches lumineuses
      ctx.fillStyle = pal.spot;
      ctx.beginPath();
      ctx.arc(-s * 0.05, -s * 0.34, s * 0.09, 0, Math.PI * 2);
      ctx.arc(-s * 0.05, s * 0.34, s * 0.09, 0, Math.PI * 2);
      ctx.arc(-s * 0.28, -s * 0.22, s * 0.06, 0, Math.PI * 2);
      ctx.arc(-s * 0.28, s * 0.22, s * 0.06, 0, Math.PI * 2);
      ctx.fill();

      drawTrackingEyes(ctx, [[s * 0.34, -s * 0.16], [s * 0.34, s * 0.16]], s * 0.13, s * 0.065, lookLocal, widen);
    } else if (c.species === "meduse_lagon") {
      // Quand elle se cache, elle plonge : opacité réduite, taille contractée, anneau de surface
      const sc = lerp(1.0, 0.55, hide);
      const alpha = lerp(0.92, 0.24, hide);
      if (hide > 0.12) {
        ctx.strokeStyle = `rgba(186, 242, 255, ${(0.35 * hide).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(0, 0, s * (0.9 + 0.35 * Math.sin(timeSec * 4 + c.phase)), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = alpha;
      ctx.scale(sc, sc);
      const pulse = 1 + 0.08 * Math.sin(timeSec * 4.5 + c.phase);

      // Tentacules rétractables
      const tLen = s * (0.35 + 0.85 * emerge);
      ctx.strokeStyle = pal.tentacle;
      ctx.lineWidth = 1.7;
      ctx.lineCap = "round";
      for (let t = -1; t <= 1; t++) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.2, t * s * 0.24);
        ctx.quadraticCurveTo(
          -s * 0.2 - tLen * 0.5,
          t * s * 0.28 + Math.sin(timeSec * 5 + t + c.phase) * 3,
          -s * 0.2 - tLen,
          t * s * 0.22
        );
        ctx.stroke();
      }

      // Cloche translucide
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.arc(0, 0, s * 0.65 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.glow;
      ctx.beginPath();
      ctx.arc(s * 0.12, -s * 0.12, s * 0.34 * pulse, 0, Math.PI * 2);
      ctx.fill();

      if (emerge > 0.28) {
        drawTrackingEyes(ctx, [[s * 0.24, -s * 0.16], [s * 0.24, s * 0.16]], s * 0.14, s * 0.07, lookLocal, widen);
      }
    } else if (c.species === "gecko_palme") {
      // Queue ondulante en S
      ctx.strokeStyle = pal.body;
      ctx.lineWidth = s * 0.24;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, 0);
      ctx.quadraticCurveTo(-s * 0.95, swimWiggle * 4.2, -s * 1.45, -swimWiggle * 2.5);
      ctx.stroke();

      // 4 petites pattes
      ctx.strokeStyle = pal.spot;
      ctx.lineWidth = 2;
      const step = speed > 10 ? swimWiggle * 0.38 : 0;
      const legs = [
        [s * 0.25, -s * 0.25, s * 0.45 + step * 5, -s * 0.62],
        [s * 0.25, s * 0.25, s * 0.45 - step * 5, s * 0.62],
        [-s * 0.25, -s * 0.25, -s * 0.4 - step * 5, -s * 0.6],
        [-s * 0.25, s * 0.25, -s * 0.4 + step * 5, s * 0.6],
      ];
      for (let l = 0; l < legs.length; l++) {
        ctx.beginPath();
        ctx.moveTo(legs[l][0], legs[l][1]);
        ctx.lineTo(legs[l][2], legs[l][3]);
        ctx.stroke();
      }

      // Corps + tête
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(-s * 0.05, 0, s * 0.56, s * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s * 0.52, 0, s * 0.34, s * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();

      // Taches dorsales
      ctx.fillStyle = pal.spot;
      ctx.beginPath();
      ctx.arc(-s * 0.15, 0, s * 0.1, 0, Math.PI * 2);
      ctx.arc(s * 0.12, 0, s * 0.09, 0, Math.PI * 2);
      ctx.fill();

      drawTrackingEyes(ctx, [[s * 0.56, -s * 0.19], [s * 0.56, s * 0.19]], s * 0.15, s * 0.075, lookLocal, widen);
    } else if (c.species === "oiseau_iles") {
      const flap = speed > 28 ? Math.sin(timeSec * 22 + c.phase) * 0.55 : Math.sin(timeSec * 4 + c.phase) * 0.12;
      // Queue
      ctx.fillStyle = pal.wing;
      ctx.beginPath();
      ctx.moveTo(-s * 0.45, 0);
      ctx.lineTo(-s * 0.98, -s * 0.22);
      ctx.lineTo(-s * 0.98, s * 0.22);
      ctx.closePath();
      ctx.fill();

      // Ailes
      ctx.fillStyle = pal.wing;
      ctx.beginPath();
      ctx.ellipse(-s * 0.05, -s * (0.42 + Math.max(0, flap) * 0.32), s * 0.42, s * 0.22, -0.35 - flap, 0, Math.PI * 2);
      ctx.ellipse(-s * 0.05, s * (0.42 + Math.max(0, flap) * 0.32), s * 0.42, s * 0.22, 0.35 + flap, 0, Math.PI * 2);
      ctx.fill();

      // Corps dodu
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(s * 0.06, 0, s * 0.58, s * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();

      // Bec
      ctx.fillStyle = pal.beak;
      ctx.beginPath();
      ctx.moveTo(s * 0.6, -s * 0.12);
      ctx.lineTo(s * 0.95, 0);
      ctx.lineTo(s * 0.6, s * 0.12);
      ctx.closePath();
      ctx.fill();

      // Huppe
      ctx.fillStyle = pal.crest;
      ctx.beginPath();
      ctx.ellipse(s * 0.1, 0, s * 0.22, s * 0.11, 0, 0, Math.PI * 2);
      ctx.fill();

      drawTrackingEyes(ctx, [[s * 0.38, -s * 0.21], [s * 0.38, s * 0.21]], s * 0.145, s * 0.072, lookLocal, widen);
    } else if (c.species === "bernard_hermite") {
      // Pattes et pinces qui rentrent dans la coquille quand emerge -> 0
      if (emerge > 0.08) {
        const reach = emerge;
        ctx.strokeStyle = pal.body;
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        for (let side of [-1, 1]) {
          for (let k = 0; k < 2; k++) {
            const angOff = (k === 0 ? 0.55 : 0.95) * side;
            ctx.beginPath();
            ctx.moveTo(s * 0.15, side * s * 0.2);
            ctx.lineTo(s * (0.2 + Math.cos(angOff) * 0.55 * reach), Math.sin(angOff) * s * 0.62 * reach);
            ctx.stroke();
          }
          // Pince
          ctx.fillStyle = pal.claw;
          ctx.beginPath();
          ctx.arc(s * (0.25 + 0.45 * reach), side * s * (0.28 * reach), s * 0.16 * reach, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Coquille spiralée conique
      ctx.fillStyle = pal.shell;
      ctx.beginPath();
      ctx.ellipse(-s * 0.12, 0, s * 0.66, s * 0.54, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.spiral;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(-s * 0.2, 0, s * 0.32, 0.3, Math.PI * 1.7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-s * 0.24, 0, s * 0.14, 0, Math.PI * 1.5);
      ctx.stroke();

      // Yeux qui sortent pendant idle/wander/peek
      if (emerge > 0.2) {
        const eyX = s * (0.12 + 0.36 * emerge);
        drawTrackingEyes(ctx, [[eyX, -s * 0.17], [eyX, s * 0.17]], s * 0.14, s * 0.07, lookLocal, widen);
      }
    } else if (c.species === "galet_timide") {
      // En mode caché, ressemble à un petit galet moussue inerte
      ctx.fillStyle = pal.shell;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * lerp(0.68, 0.6, hide), s * lerp(0.56, 0.52, hide), 0, 0, Math.PI * 2);
      ctx.fill();

      // Mousse et petites taches minérales
      ctx.fillStyle = pal.moss;
      ctx.beginPath();
      ctx.arc(-s * 0.2, -s * 0.18, s * 0.22, 0, Math.PI * 2);
      ctx.arc(s * 0.05, s * 0.22, s * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.spot;
      ctx.beginPath();
      ctx.arc(-s * 0.28, s * 0.18, s * 0.08, 0, Math.PI * 2);
      ctx.arc(s * 0.16, -s * 0.22, s * 0.07, 0, Math.PI * 2);
      ctx.fill();

      if (emerge > 0.22) {
        // Petites antennes
        ctx.strokeStyle = pal.body;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s * 0.45, -s * 0.14);
        ctx.lineTo(s * (0.45 + 0.35 * emerge), -s * 0.28 * emerge);
        ctx.moveTo(s * 0.45, s * 0.14);
        ctx.lineTo(s * (0.45 + 0.35 * emerge), s * 0.28 * emerge);
        ctx.stroke();

        const ex = s * (0.2 + 0.28 * emerge);
        drawTrackingEyes(ctx, [[ex, -s * 0.17], [ex, s * 0.17]], s * 0.145, s * 0.072, lookLocal, widen);
      }
    } else if (c.species === "grenouille_lagon") {
      const stretch = hopOffset > 0.5 ? 1.18 : 1.0;
      ctx.scale(stretch, 1 / Math.sqrt(stretch));

      // Pattes arrière repliées / étendues
      ctx.strokeStyle = pal.spot;
      ctx.lineWidth = 2.6;
      ctx.lineCap = "round";
      const kick = hopOffset > 0.5 ? 0.45 : 0;
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(-s * 0.22, side * s * 0.3);
        ctx.lineTo(-s * (0.48 + kick * 0.4), side * s * 0.58);
        ctx.lineTo(-s * (0.65 + kick * 0.55), side * s * 0.35);
        ctx.stroke();
      }

      // Corps rebondi
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.58, s * 0.48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.spot;
      ctx.beginPath();
      ctx.arc(-s * 0.16, -s * 0.14, s * 0.1, 0, Math.PI * 2);
      ctx.arc(-s * 0.18, s * 0.15, s * 0.08, 0, Math.PI * 2);
      ctx.fill();

      // Grands yeux dorés proéminents
      ctx.fillStyle = pal.eye;
      ctx.beginPath();
      ctx.arc(s * 0.36, -s * 0.27, s * 0.2, 0, Math.PI * 2);
      ctx.arc(s * 0.36, s * 0.27, s * 0.2, 0, Math.PI * 2);
      ctx.fill();
      drawTrackingEyes(ctx, [[s * 0.37, -s * 0.27], [s * 0.37, s * 0.27]], s * 0.15, s * 0.08, lookLocal, widen);
    } else if (c.species === "axolotl_recif") {
      // Queue nageuse
      ctx.fillStyle = pal.belly;
      ctx.beginPath();
      ctx.moveTo(-s * 0.4, -s * 0.12);
      ctx.quadraticCurveTo(-s * 0.95, swimWiggle * 4, -s * 1.35, swimWiggle * 2.5);
      ctx.quadraticCurveTo(-s * 0.95, swimWiggle * 4 + s * 0.16, -s * 0.4, s * 0.12);
      ctx.closePath();
      ctx.fill();

      // 4 petites pattes
      ctx.strokeStyle = pal.body;
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      for (const side of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.15, side * s * 0.22);
        ctx.lineTo(s * 0.22 + swimWiggle * 2, side * s * 0.52);
        ctx.moveTo(-s * 0.22, side * s * 0.2);
        ctx.lineTo(-s * 0.3 - swimWiggle * 2, side * s * 0.48);
        ctx.stroke();
      }

      // Corps + tête large
      ctx.fillStyle = pal.body;
      ctx.beginPath();
      ctx.ellipse(-s * 0.06, 0, s * 0.56, s * 0.26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(s * 0.42, 0, s * 0.34, s * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3 branchies plumeuses de chaque côté
      ctx.strokeStyle = pal.gill;
      ctx.lineWidth = 2.1;
      for (const side of [-1, 1]) {
        for (let g = 0; g < 3; g++) {
          const ga = side * (1.2 + g * 0.35) + swimWiggle * 0.08;
          ctx.beginPath();
          ctx.moveTo(s * 0.3, side * s * 0.28);
          ctx.lineTo(s * 0.3 + Math.cos(ga) * s * 0.36, side * s * 0.28 + Math.sin(ga) * s * 0.34);
          ctx.stroke();
        }
      }

      drawTrackingEyes(ctx, [[s * 0.52, -s * 0.18], [s * 0.52, s * 0.18]], s * 0.13, s * 0.068, lookLocal, widen);
    } else if (c.species === "crabe_sable") {
      // Petit monticule de régolithe argenté/bulles quand il s'enfouit
      if (hide > 0.1) {
        ctx.fillStyle = c.inWater ? `rgba(186, 220, 255, ${(0.32 * hide).toFixed(2)})` : `rgba(174, 184, 204, ${(0.85 * hide).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * (0.55 + 0.35 * hide), s * (0.48 + 0.3 * hide), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const sc = lerp(1.0, 0.52, hide);
      ctx.scale(sc, sc);

      if (emerge > 0.18) {
        ctx.globalAlpha = clamp(emerge * 1.15, 0.25, 1);
        // Pattes latérales
        ctx.strokeStyle = pal.body;
        ctx.lineWidth = 1.9;
        for (const side of [-1, 1]) {
          for (let k = -1; k <= 1; k++) {
            ctx.beginPath();
            ctx.moveTo(k * s * 0.18, side * s * 0.35);
            ctx.lineTo(k * s * 0.26, side * s * 0.72);
            ctx.stroke();
          }
        }
        // Pinces vers l'avant
        ctx.fillStyle = pal.claw;
        ctx.beginPath();
        ctx.arc(s * 0.52, -s * 0.36, s * 0.19, 0, Math.PI * 2);
        ctx.arc(s * 0.52, s * 0.36, s * 0.19, 0, Math.PI * 2);
        ctx.fill();

        // Carapace large
        ctx.fillStyle = pal.shell;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.44, s * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      if (emerge > 0.22) {
        ctx.globalAlpha = 1;
        drawTrackingEyes(ctx, [[s * 0.28, -s * 0.2], [s * 0.28, s * 0.2]], s * 0.14, s * 0.07, lookLocal, widen);
      }
    } else if (c.species === "tortue_mini") {
      // Nageoires + tête qui rentrent dans la carapace à hide -> 1
      if (emerge > 0.1) {
        const fExt = emerge;
        const flap = Math.sin(timeSec * (c.inWater ? 7 : 4) + c.phase) * 0.25;
        ctx.fillStyle = pal.skin;
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 0.24 * fExt, side * s * (0.48 * fExt), s * 0.24 * fExt, s * 0.13 * fExt, side * (0.5 + flap), 0, Math.PI * 2);
          ctx.ellipse(-s * 0.3 * fExt, side * s * (0.42 * fExt), s * 0.18 * fExt, s * 0.11 * fExt, side * -0.4, 0, Math.PI * 2);
          ctx.fill();
        }
        // Tête
        ctx.beginPath();
        ctx.ellipse(s * (0.28 + 0.36 * fExt), 0, s * 0.26 * fExt, s * 0.2 * fExt, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Carapace bombée hexagonale
      ctx.fillStyle = pal.rim;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.62, s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.shell;
      ctx.beginPath();
      ctx.ellipse(0, 0, s * 0.5, s * 0.4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Motif écailles
      ctx.strokeStyle = pal.rim;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-s * 0.25, 0);
      ctx.lineTo(s * 0.25, 0);
      ctx.moveTo(0, -s * 0.28);
      ctx.lineTo(0, s * 0.28);
      ctx.stroke();

      if (emerge > 0.24) {
        const hx = s * (0.34 + 0.36 * emerge);
        drawTrackingEyes(ctx, [[hx, -s * 0.13], [hx, s * 0.13]], s * 0.125, s * 0.065, lookLocal, widen);
      }
    }

    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, env) {
    if (critterRuntime.chunks.size === 0 && critterRuntime.particles.length === 0) return;
    const cam = (env && env.cam) || { x: 0, y: 0, angle: 0 };
    const zoom = Math.max(0.2, Number(env && env.currentZoom) || 1);
    const viewW = Number((env && env.viewW) || (env && env.canvas && env.canvas.width) || 1280);
    const viewH = Number((env && env.viewH) || (env && env.canvas && env.canvas.height) || 720);
    const rawHW = (viewW * 0.5) / zoom;
    const rawHH = (viewH * 0.5) / zoom;
    let halfW, halfH;
    if (cam.angle) {
      const ac = Math.abs(Math.cos(cam.angle));
      const as = Math.abs(Math.sin(cam.angle));
      halfW = rawHW * ac + rawHH * as + 260;
      halfH = rawHW * as + rawHH * ac + 260;
    } else {
      halfW = rawHW + 260;
      halfH = rawHH + 260;
    }
    const minX = cam.x - halfW;
    const maxX = cam.x + halfW;
    const minY = cam.y - halfH;
    const maxY = cam.y + halfH;

    ctx.save();
    // 1. Particules ambiantes (ondes aquatiques / poussières de course)
    for (let i = 0; i < critterRuntime.particles.length; i++) {
      const p = critterRuntime.particles[i];
      if (p.x < minX || p.x > maxX || p.y < minY || p.y > maxY) continue;
      const t = clamp(p.age / p.maxAge, 0, 1);
      if (p.kind === "ripple") {
        const r = lerp(4, p.maxR, t);
        ctx.strokeStyle = `rgba(186, 220, 255, ${(0.55 * (1 - t)).toFixed(3)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const r = lerp(2.5, p.maxR, t);
        ctx.fillStyle = `rgba(186, 198, 224, ${(0.48 * (1 - t)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Petits êtres de l'archipel (culling par chunk puis par individu)
    const padCrit = 240;
    for (const ch of critterRuntime.chunks.values()) {
      if (ch.ox + ch.size + padCrit < minX || ch.ox - padCrit > maxX ||
          ch.oy + ch.size + padCrit < minY || ch.oy - padCrit > maxY) {
        continue;
      }
      const list = ch.list;
      for (let i = 0; i < list.length; i++) {
        const c = list[i];
        if (c.x < minX || c.x > maxX || c.y < minY || c.y > maxY) continue;
        drawCritter(ctx, c, timeSec);
      }
    }
    ctx.restore();
  }

  let archipelLootTracker = null;
  let archipelLastAx = null;
  let archipelLastAy = null;
  const archipelVisitedIslands = new Set(["0,0"]);

  function ensureArchipelLootTracker(env) {
    if (!archipelLootTracker && env && typeof env.createActivityLootTracker === "function") {
      archipelLootTracker = env.createActivityLootTracker({
        source: "archipel_explore",
        sourceId: GENERATOR_ID,
        biomeId: (env && env.biomeId) || "archipel_corallien",
        timeRate: 1.5,
        minIntervalSec: 30,
        idleTimeoutSec: 25,
        dropOnMap: true,
      });
    }
    return archipelLootTracker;
  }

  function updateArchipelActivityLoot(dt, env) {
    const tr = ensureArchipelLootTracker(env);
    if (!tr || !env || !env.alien) return;
    const ax = Number(env.alien.x) || 0;
    const ay = Number(env.alien.y) || 0;
    const moved = archipelLastAx !== null && Math.hypot(ax - archipelLastAx, ay - archipelLastAy) > 2;
    archipelLastAx = ax;
    archipelLastAy = ay;

    if (moved) {
      const info = sampleIslandInfo(ax, ay, env);
      if (info && info.island && info.h >= LAND_THRESHOLD) {
        const key = `${info.gx},${info.gy}`;
        if (!archipelVisitedIslands.has(key)) {
          archipelVisitedIslands.add(key);
          tr.recordAction(35, { x: ax, y: ay });
        }
      }
    }
    tr.tick(dt, { paused: false, moved, x: ax, y: ay });
  }

  function reset() {
    critterRuntime.chunks.clear();
    critterRuntime.particles.length = 0;
    critterRuntime.seedKey = "";
    critterRuntime.lastCcx = null;
    critterRuntime.lastCcy = null;
    archipelLootTracker = null;
    archipelLastAx = null;
    archipelLastAy = null;
    archipelVisitedIslands.clear();
    archipelVisitedIslands.add("0,0");
  }

  function update(dt, timeSec, env) {
    updateCritters(dt, timeSec, env);
    updateArchipelActivityLoot(dt, env);
    ensureWeatherParticles();

    // Poussières lunaires dérivant en faible gravité (permanentes)
    const mWind = Number(env && env.biome && env.biome.weatherWind) || 1.0;
    const mxArr = weatherRuntime.moteX;
    const myArr = weatherRuntime.moteY;
    const mSpdArr = weatherRuntime.moteSpd;
    for (let i = 0; i < LUNAR_MOTE_COUNT; i++) {
      const spd = mSpdArr[i];
      let x = mxArr[i] + dt * spd * (0.45 + mWind * 0.25);
      let y = myArr[i] - dt * spd * 0.65;
      if (y < -0.04) y += 1.08;
      if (x > 1.04) x -= 1.08;
      mxArr[i] = x;
      myArr[i] = y;
    }

    const prof = resolveWeatherProfile(timeSec, env);
    if (!prof) {
      weatherRuntime.lightningAlpha = 0;
      return;
    }
    weatherRuntime.currentLabel = `${prof.icon} ${prof.label}`;

    // Mise à jour uniquement des gouttes visibles
    if (prof.rain > 0.03) {
      const visibleCount = Math.floor(RAIN_DROP_COUNT * clamp(prof.rain, 0.1, 1));
      const windDx = 0.14 * prof.wind;
      const yFactor = dt * (0.85 + prof.rain * 0.75);
      const xFactor = dt * windDx;
      const dxArr = weatherRuntime.dropX;
      const dyArr = weatherRuntime.dropY;
      const spdArr = weatherRuntime.dropSpd;
      for (let i = 0; i < visibleCount; i++) {
        const spd = spdArr[i];
        let y = dyArr[i] + yFactor * spd;
        let x = dxArr[i] - xFactor * spd;
        if (y > 1.05) {
          y -= 1.1;
          x = (x + 1.37) % 1;
        }
        if (x < -0.05) {
          x += 1.1;
        }
        dxArr[i] = x;
        dyArr[i] = y;
      }
    }

    // Mise à jour de la brume
    if (prof.mist > 0.03) {
      const mFactor = dt * (0.5 + prof.wind * 0.6);
      const bands = weatherRuntime.mistBands;
      for (let i = 0; i < bands.length; i++) {
        const m = bands[i];
        m.x += mFactor * m.spd;
        if (m.x > 1.35) m.x = -0.35;
      }
    }

    // Éclairs d'orage
    if (weatherRuntime.lightningAlpha > 0) {
      weatherRuntime.lightningAlpha = Math.max(0, weatherRuntime.lightningAlpha - dt * 2.8);
    }
    if (prof.storm > 0.25 && timeSec >= weatherRuntime.nextLightningAt) {
      weatherRuntime.lightningAlpha = 0.35 + prof.storm * 0.35;
      const interval = lerp(7.5, 2.4, clamp(prof.storm, 0, 1));
      weatherRuntime.nextLightningAt = timeSec + interval * (0.65 + Math.random() * 0.7);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    ensureWeatherParticles();
    const prof = resolveWeatherProfile(timeSec, env);

    ctx.save();

    // 0. Voile lunaire permanent (vignette indigo + lueur de clair de lune + poussières sélènes)
    const vignette = getCachedLunarVignette(viewW, viewH);
    if (vignette) {
      ctx.drawImage(vignette, 0, 0, viewW, viewH);
    }
    const mxArr = weatherRuntime.moteX;
    const myArr = weatherRuntime.moteY;
    const mrArr = weatherRuntime.moteR;
    ctx.fillStyle = "#d2e6ff";
    for (let b = 0; b < 3; b++) {
      const twinkle = 0.16 + 0.30 * (0.5 + 0.5 * Math.sin(timeSec * 1.7 + b * 2.094));
      ctx.globalAlpha = twinkle;
      ctx.beginPath();
      for (let i = b; i < LUNAR_MOTE_COUNT; i += 3) {
        const mx = mxArr[i] * viewW;
        const my = myArr[i] * viewH;
        const mr = mrArr[i];
        ctx.moveTo(mx + mr, my);
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (!prof) {
      ctx.restore();
      return;
    }

    // 1. Teinte atmosphérique + flash d'éclair combinés en un seul fillRect plein écran
    const tintA = prof.tint[3] > 0.008 ? prof.tint[3] : 0;
    const flashA = weatherRuntime.lightningAlpha > 0.01 ? weatherRuntime.lightningAlpha : 0;
    if (tintA > 0 || flashA > 0) {
      let r, g, b, a;
      if (flashA > 0 && tintA > 0) {
        const invF = 1 - flashA;
        a = flashA + tintA * invF;
        const invA = 1 / a;
        r = (220 * flashA + prof.tint[0] * tintA * invF) * invA;
        g = (232 * flashA + prof.tint[1] * tintA * invF) * invA;
        b = (255 * flashA + prof.tint[2] * tintA * invF) * invA;
      } else if (flashA > 0) {
        r = 220; g = 232; b = 255; a = flashA;
      } else {
        r = prof.tint[0]; g = prof.tint[1]; b = prof.tint[2]; a = tintA;
      }
      const rq = Math.round(r);
      const gq = Math.round(g);
      const bq = Math.round(b);
      const aq = Math.round(a * 200);
      const tintKey = `${rq},${gq},${bq},${aq}`;
      if (weatherRuntime.lastTintKey !== tintKey) {
        weatherRuntime.lastTintKey = tintKey;
        weatherRuntime.lastTintStyle = `rgba(${rq},${gq},${bq},${(aq / 200).toFixed(3)})`;
      }
      ctx.fillStyle = weatherRuntime.lastTintStyle;
      ctx.fillRect(0, 0, viewW, viewH);
    }

    // 2. Nappes de brume dérivantes (sprite pré-rendu + culling hors écran)
    if (prof.mist > 0.03) {
      const a = clamp(prof.mist * 0.24, 0, 0.26);
      const bands = weatherRuntime.mistBands;
      const sprite = weatherRuntime.mistSprite;
      if (sprite) {
        ctx.globalAlpha = a;
        for (let i = 0; i < bands.length; i++) {
          const m = bands[i];
          const cx = m.x * viewW;
          const cy = m.y * viewH;
          const rx = m.w * viewW * 0.5;
          const ry = m.h * viewH * 0.5;
          if (cx + rx < 0 || cx - rx > viewW || cy + ry < 0 || cy - ry > viewH) continue;
          ctx.drawImage(sprite, cx - rx, cy - ry, rx * 2, ry * 2);
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = `rgba(190, 214, 248, ${(a * 0.45).toFixed(3)})`;
        for (let i = 0; i < bands.length; i++) {
          const m = bands[i];
          const cx = m.x * viewW;
          const cy = m.y * viewH;
          const rx = m.w * viewW * 0.5;
          const ry = m.h * viewH * 0.5;
          if (cx + rx < 0 || cx - rx > viewW || cy + ry < 0 || cy - ry > viewH) continue;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    // 3. Pluie d'argent inclinée par le vent (lot unique, coordonnées entières)
    if (prof.rain > 0.03) {
      const visibleCount = Math.floor(RAIN_DROP_COUNT * clamp(prof.rain, 0.1, 1));
      const slantX = -6 * prof.wind;
      const rainAlphaQ = Math.round((0.18 + prof.rain * 0.34) * 100);
      if (weatherRuntime.lastRainAlphaQ !== rainAlphaQ) {
        weatherRuntime.lastRainAlphaQ = rainAlphaQ;
        weatherRuntime.lastRainStyle = `rgba(192, 220, 255, ${(rainAlphaQ / 100).toFixed(2)})`;
      }
      ctx.strokeStyle = weatherRuntime.lastRainStyle;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      const dxArr = weatherRuntime.dropX;
      const dyArr = weatherRuntime.dropY;
      const lenArr = weatherRuntime.dropLen;
      for (let i = 0; i < visibleCount; i++) {
        const x = (dxArr[i] * viewW) | 0;
        const y = (dyArr[i] * viewH) | 0;
        ctx.moveTo(x, y);
        ctx.lineTo(x + slantX, y + lenArr[i]);
      }
      ctx.stroke();
    }

    // 4. Pastille météo pré-rendue en cache (évite measureText / emoji à chaque frame)
    const badgeText = `${prof.icon} ${prof.label}`;
    const badgeCanvas = getCachedBadge(badgeText);
    if (badgeCanvas) {
      const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
        ? window.AssemblageRuntime.getSettingsSafeZone()
        : { top: 12, clearLeft: 66 };
      ctx.drawImage(badgeCanvas, Math.max(66, safe.clearLeft), Math.max(20, safe.top + 8), weatherRuntime.badgeW, weatherRuntime.badgeH);
    }

    ctx.restore();
  }

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = {
    id: GENERATOR_ID,
    name: "Archipel Lunaire (Îlots, Ponts & Météo)",
    description: "Archipel lunaire d'îlots cratérisés reliés par des ponts d'argent, mer nocturne étoilée, collisions côtières et météo céleste générative.",
    sampleBiome,
    sampleElev,
    sampleDetail,
    sampleGroundColor,
    sampleIslandHeight,
    pointOnBridge,
    LAND_THRESHOLD,
    isWalkable,
    isAnchorValid,
    findNearestValidAnchorPos,
    distributeAnchors,
    getReachableIslandCells,
    getIslandForCell,
    pickValidPointOnIsland,
    hexDistance,
    resolveTerrainConstraint,
    generateChunk,
    drawChunk,
    drawWorldBefore,
    update,
    drawOverlay,
    reset,
    onUnload: reset,
    showLoadingDuringTransit: true,
    showLoading: (biomeObj, statusText, opts) => (
      window.ArchipelBiome && window.ArchipelBiome.loading
        ? window.ArchipelBiome.loading.show(biomeObj, statusText, opts)
        : Promise.resolve()
    ),
    updateLoading: (statusText, pct) => {
      if (window.ArchipelBiome && window.ArchipelBiome.loading) {
        window.ArchipelBiome.loading.update(statusText, pct);
      }
    },
    setLoadingProgress: (pct, statusText) => {
      if (window.ArchipelBiome && window.ArchipelBiome.loading) {
        window.ArchipelBiome.loading.setProgress(pct, statusText);
      }
    },
    hideLoading: (opts) => {
      if (window.ArchipelBiome && window.ArchipelBiome.loading) {
        window.ArchipelBiome.loading.hide(opts);
      }
    },
    waitLoadingFrame: () => (
      window.ArchipelBiome && window.ArchipelBiome.loading
        ? window.ArchipelBiome.loading.waitFrame()
        : Promise.resolve()
    ),
  };
})();
