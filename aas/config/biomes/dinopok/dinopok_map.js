// Générateur de carte variée pour Dino Capture :
// 4 zones (Prairie, Badlands Ambre, Lagune, Ruines Fossiles), trous/gouffres, blocs solides,
// ponts de bois, hautes herbes, Camp Soin et peuplement des 20 espèces de dinosaures.
(function () {
  const D = (window.DinopokBiome = window.DinopokBiome || {});

  const CAMP_POS = { x: -135, y: -95, r: 34 };
  const SAVANT_POS = { x: -162, y: 78, r: 34 };

  const ZONES = {
    prairie: { id: "prairie", name: "Prairie Fougère", icon: "🌿", colA: [46, 84, 52], colB: [72, 118, 60], colC: [30, 58, 42] },
    ambre:   { id: "ambre",   name: "Badlands d'Ambre", icon: "🪨", colA: [108, 66, 36], colB: [148, 92, 42], colC: [68, 42, 28] },
    lagune:  { id: "lagune",  name: "Lagune Turquoise", icon: "💧", colA: [32, 92, 98], colB: [176, 154, 102], colC: [20, 62, 74] },
    ruines:  { id: "ruines",  name: "Ruines Néon-Fossiles", icon: "🔮", colA: [46, 38, 72], colB: [74, 52, 108], colC: [28, 24, 48] },
  };

  function createInitialState() {
    return {
      seed: 202607,
      started: false,
      starterOpen: false,
      dinodexOpen: false,
      pauseTarget: null, // null | { kind: "alien" } | { kind: "ally", uid } | { kind: "wild", uid }
      bubbleTarget: null, // null | { uid } (3 bulles de modes + ? au-dessus du dino)
      defeatTransition: null, // transition fondu/retour vaisseau quand toute l'équipe est KO
      recruitPrompt: null,
      world: null,
      team: [],       // illimité : tous les dinos capturés directement accessibles
      box: [],        // héritage (inutilisé, conservé pour compatibilité)
      seenIds: new Set(),
      capturedIds: new Set(),
      deployedDinos: [],
      wildDinos: [],
      projectiles: [],
      beams: [],
      aoeWaves: [],
      attackFx: [],
      bossExplosions: [],
      particles: [],
      floatingTexts: [],
      capsules: [],
      combat: null,
      bossIndex: 0,
      pendingBossSpawn: null,
      bossFlashTimer: 0,
      bossFlashColor: "#fde047",
      bossBannerTimer: 0,
      bossBannerText: "",
      bossBannerColor: "#fde047",
      bossDefeatedCounts: {},
      campCooldown: 0,
      healPulseTimer: 0,
      shakeTimer: 0,
      shakeIntensity: 0,
      nextUid: 1,
      stats: { wins: 0, captures: 0, koCount: 0, bossWins: 0 },
      respawnTimer: 0,
    };
  }

  function getZoneAt(wx, wy, seed = 202607) {
    const dist = Math.hypot(wx, wy);
    if (dist < 420) return ZONES.prairie;
    const n = D.fbm(wx * 0.0011, wy * 0.0011, seed + 55, 2) * 260;
    const x = wx + n;
    const y = wy - n * 0.7;
    if (x >= 0 && y < 0) return ZONES.ambre;
    if (x >= 0 && y >= 0) return ZONES.lagune;
    if (x < 0 && y >= 0) return ZONES.ruines;
    return ZONES.prairie;
  }

  function sampleElev(wx, wy, state) {
    const seed = state ? state.seed : 202607;
    return D.fbm(wx * 0.0024, wy * 0.0024, seed + 17, 3);
  }

  function sampleBiome(wx, wy, state) {
    const seed = state ? state.seed : 202607;
    return D.fbm(wx * 0.0012, wy * 0.0012, seed + 101, 2);
  }

  function sampleDetail(wx, wy, state) {
    const seed = state ? state.seed : 202607;
    return D.valueNoise2D(wx * 0.018, wy * 0.018, seed + 202);
  }

  function sampleGroundColor(wx, wy, state) {
    const seed = state ? state.seed : 202607;
    const zone = getZoneAt(wx, wy, seed);
    const elev = sampleElev(wx, wy, state);
    const detail = sampleDetail(wx, wy, state);

    if (state && state.world) {
      const hs = state.world.halfSize;
      const edgeDist = Math.max(Math.abs(wx), Math.abs(wy));
      if (edgeDist > hs + 36) {
        return D.rgbStr(D.shadeRGB([24, 18, 22], detail * 0.08));
      }
      if (edgeDist > hs - 20) {
        const t = D.smoothstep(hs - 20, hs + 36, edgeDist);
        return D.rgbStr(D.mixRGB(zone.colC, [34, 24, 24], t));
      }
    }

    let col = elev < -0.08
      ? D.mixRGB(zone.colC, zone.colA, D.smoothstep(-0.5, -0.08, elev))
      : D.mixRGB(zone.colA, zone.colB, D.clamp(elev * 1.4, 0, 1));
    col = D.shadeRGB(col, detail * 0.08);

    // Clairière centrale douce
    const d0 = Math.hypot(wx, wy);
    if (d0 < 190) {
      col = D.mixRGB(col, [78, 122, 74], D.clamp(1 - d0 / 190, 0, 1) * 0.45);
    }
    return D.rgbStr(col);
  }

  function pushOutOfRect(ent, rect, pad) {
    const minX = rect.x - pad;
    const maxX = rect.x + rect.w + pad;
    const minY = rect.y - pad;
    const maxY = rect.y + rect.h + pad;
    if (ent.x > minX && ent.x < maxX && ent.y > minY && ent.y < maxY) {
      const dL = ent.x - minX;
      const dR = maxX - ent.x;
      const dT = ent.y - minY;
      const dB = maxY - ent.y;
      const m = Math.min(dL, dR, dT, dB);
      if (m === dL) ent.x = minX;
      else if (m === dR) ent.x = maxX;
      else if (m === dT) ent.y = minY;
      else ent.y = maxY;
      return true;
    }
    return false;
  }

  function isOnBridge(world, wx, wy) {
    if (!world || !world.bridges) return false;
    for (const br of world.bridges) {
      if (wx >= br.x && wx <= br.x + br.w && wy >= br.y && wy <= br.y + br.h) {
        return true;
      }
    }
    return false;
  }

  function pointHitsBlock(world, wx, wy, r = 0) {
    if (!world) return false;
    for (const blk of world.blocks) {
      if (wx + r > blk.x && wx - r < blk.x + blk.w && wy + r > blk.y && wy - r < blk.y + blk.h) {
        return true;
      }
    }
    return false;
  }

  function segmentHitsBlock(world, x1, y1, x2, y2) {
    if (!world) return false;
    const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 28));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (pointHitsBlock(world, px, py, 6)) return true;
    }
    return false;
  }

  function isWalkable(wx, wy, state, opts = null) {
    if (!state || !state.world) return true;
    const w = state.world;
    const r = (opts && opts.radius) || 10;
    const flying = Boolean(opts && opts.flying);
    const lim = w.halfSize - r - 12;
    if (Math.abs(wx) > lim || Math.abs(wy) > lim) return false;
    if (pointHitsBlock(w, wx, wy, r)) return false;
    if (!flying && !isOnBridge(w, wx, wy)) {
      for (const pit of w.pits) {
        if (wx + r * 0.6 > pit.x && wx - r * 0.6 < pit.x + pit.w && wy + r * 0.6 > pit.y && wy - r * 0.6 < pit.y + pit.h) {
          return false;
        }
      }
    }
    return true;
  }

  function resolveEntityMapCollision(ent, state, opts = null) {
    if (!ent || !state || !state.world) return;
    const w = state.world;
    const r = (opts && opts.radius) || 14;
    const flying = Boolean(opts && opts.flying);
    const lim = w.halfSize - r - 8;
    ent.x = D.clamp(ent.x, -lim, lim);
    ent.y = D.clamp(ent.y, -lim, lim);

    for (const blk of w.blocks) {
      pushOutOfRect(ent, blk, r);
    }
    if (!flying && !isOnBridge(w, ent.x, ent.y)) {
      for (const pit of w.pits) {
        pushOutOfRect(ent, pit, Math.max(6, r - 4));
      }
    }
  }

  function resolveTerrainConstraint(alien, _prevX, _prevY, state) {
    resolveEntityMapCollision(alien, state, { radius: 14, flying: false });
  }

  // --- Pathfinding léger (grille A* + lissage ligne de vue) ---
  const NAV_SUB = 3;
  const NAV_DIRS = [
    [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
    [1, 1, 1.41421356], [1, -1, 1.41421356], [-1, 1, 1.41421356], [-1, -1, 1.41421356],
  ];

  function hasClearPath(state, x1, y1, x2, y2, opts = null) {
    if (!state || !state.world) return true;
    const dist = Math.hypot(x2 - x1, y2 - y1);
    if (dist < 4) return true;
    const stepLen = 18;
    const steps = Math.max(2, Math.ceil(dist / stepLen));
    const r = (opts && opts.radius) || 18;
    const flying = Boolean(opts && opts.flying);
    const checkOpts = { radius: r, flying };
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const px = x1 + (x2 - x1) * t;
      const py = y1 + (y2 - y1) * t;
      if (!isWalkable(px, py, state, checkOpts)) return false;
    }
    return true;
  }

  function ensureNavGrid(world) {
    if (!world) return null;
    if (world._navGrid) return world._navGrid;
    const n = world.gridN * NAV_SUB;
    const cell = world.cellSize / NAV_SUB;
    const origin = -world.halfSize;
    const total = n * n;
    const ground = new Uint8Array(total);
    const flying = new Uint8Array(total);
    const fakeState = { world };

    for (let gy = 0; gy < n; gy++) {
      const wy = origin + (gy + 0.5) * cell;
      for (let gx = 0; gx < n; gx++) {
        const wx = origin + (gx + 0.5) * cell;
        const idx = gy * n + gx;
        ground[idx] = isWalkable(wx, wy, fakeState, { radius: 20, flying: false }) ? 1 : 0;
        flying[idx] = isWalkable(wx, wy, fakeState, { radius: 20, flying: true }) ? 1 : 0;
      }
    }

    world._navGrid = {
      n,
      cell,
      origin,
      ground,
      flying,
      gScore: new Float32Array(total),
      parent: new Int32Array(total),
      visitedStamp: new Uint32Array(total),
      closedStamp: new Uint32Array(total),
      curStamp: 0,
      heapIdx: new Int32Array(total),
      heapF: new Float32Array(total),
    };
    return world._navGrid;
  }

  function findNearestWalkableCell(grid, n, gx, gy, maxRad = 5) {
    gx = D.clamp(gx, 0, n - 1);
    gy = D.clamp(gy, 0, n - 1);
    if (grid[gy * n + gx]) return { gx, gy };
    let best = null;
    let bestD2 = Infinity;
    for (let rad = 1; rad <= maxRad; rad++) {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          if (Math.abs(dx) !== rad && Math.abs(dy) !== rad) continue;
          const nx = gx + dx;
          const ny = gy + dy;
          if (nx < 0 || nx >= n || ny < 0 || ny >= n) continue;
          if (grid[ny * n + nx]) {
            const d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
              bestD2 = d2;
              best = { gx: nx, gy: ny };
            }
          }
        }
      }
      if (best) return best;
    }
    return null;
  }

  function findPath(state, startX, startY, goalX, goalY, opts = null) {
    if (!state || !state.world) return [{ x: goalX, y: goalY }];
    const radius = (opts && opts.radius) || 20;
    const flying = Boolean(opts && opts.flying);
    const checkR = Math.max(14, radius * 0.88);
    if (hasClearPath(state, startX, startY, goalX, goalY, { radius: checkR, flying })) {
      return [{ x: goalX, y: goalY }];
    }

    const nav = ensureNavGrid(state.world);
    const n = nav.n;
    const cell = nav.cell;
    const origin = nav.origin;
    const grid = flying ? nav.flying : nav.ground;

    const rawStartX = Math.floor((startX - origin) / cell);
    const rawStartY = Math.floor((startY - origin) / cell);
    const rawGoalX = Math.floor((goalX - origin) / cell);
    const rawGoalY = Math.floor((goalY - origin) / cell);

    const startCell = findNearestWalkableCell(grid, n, rawStartX, rawStartY, 5);
    const goalCell = findNearestWalkableCell(grid, n, rawGoalX, rawGoalY, 5);
    if (!startCell || !goalCell) {
      return [{ x: goalX, y: goalY }];
    }

    const startIdx = startCell.gy * n + startCell.gx;
    const goalIdx = goalCell.gy * n + goalCell.gx;
    if (startIdx === goalIdx) {
      return [{ x: goalX, y: goalY }];
    }

    nav.curStamp += 1;
    if (nav.curStamp >= 0xfffffff0) {
      nav.visitedStamp.fill(0);
      nav.closedStamp.fill(0);
      nav.curStamp = 1;
    }
    const stamp = nav.curStamp;
    const gScore = nav.gScore;
    const parent = nav.parent;
    const visitedStamp = nav.visitedStamp;
    const closedStamp = nav.closedStamp;
    const heapIdx = nav.heapIdx;
    const heapF = nav.heapF;
    let heapSize = 0;

    const heapPush = (idx, f) => {
      let i = heapSize++;
      heapIdx[i] = idx;
      heapF[i] = f;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heapF[p] <= heapF[i]) break;
        const ti = heapIdx[p]; heapIdx[p] = heapIdx[i]; heapIdx[i] = ti;
        const tf = heapF[p]; heapF[p] = heapF[i]; heapF[i] = tf;
        i = p;
      }
    };

    const heapPop = () => {
      const top = heapIdx[0];
      heapSize -= 1;
      if (heapSize > 0) {
        heapIdx[0] = heapIdx[heapSize];
        heapF[0] = heapF[heapSize];
        let i = 0;
        while (true) {
          const l = (i << 1) + 1;
          const r = l + 1;
          let smallest = i;
          if (l < heapSize && heapF[l] < heapF[smallest]) smallest = l;
          if (r < heapSize && heapF[r] < heapF[smallest]) smallest = r;
          if (smallest === i) break;
          const ti = heapIdx[i]; heapIdx[i] = heapIdx[smallest]; heapIdx[smallest] = ti;
          const tf = heapF[i]; heapF[i] = heapF[smallest]; heapF[smallest] = tf;
          i = smallest;
        }
      }
      return top;
    };

    const octile = (ax, ay, bx, by) => {
      const dx = Math.abs(ax - bx);
      const dy = Math.abs(ay - by);
      return (dx + dy) + (1.41421356 - 2) * Math.min(dx, dy);
    };

    visitedStamp[startIdx] = stamp;
    gScore[startIdx] = 0;
    parent[startIdx] = -1;
    const h0 = octile(startCell.gx, startCell.gy, goalCell.gx, goalCell.gy);
    heapPush(startIdx, h0);

    let bestNode = startIdx;
    let bestH = h0;
    let reached = false;
    let expanded = 0;
    const maxExpanded = 1400;

    while (heapSize > 0 && expanded < maxExpanded) {
      const cur = heapPop();
      if (closedStamp[cur] === stamp) continue;
      closedStamp[cur] = stamp;
      expanded += 1;

      if (cur === goalIdx) {
        bestNode = cur;
        reached = true;
        break;
      }

      const cx = cur % n;
      const cy = (cur - cx) / n;
      const curG = gScore[cur];

      for (let d = 0; d < 8; d++) {
        const dir = NAV_DIRS[d];
        const nx = cx + dir[0];
        const ny = cy + dir[1];
        if (nx < 0 || nx >= n || ny < 0 || ny >= n) continue;
        const nIdx = ny * n + nx;
        if (!grid[nIdx] || closedStamp[nIdx] === stamp) continue;

        // Interdire de couper les coins en diagonale
        if (dir[0] !== 0 && dir[1] !== 0) {
          if (!grid[cy * n + nx] || !grid[ny * n + cx]) continue;
        }

        const tentativeG = curG + dir[2];
        if (visitedStamp[nIdx] !== stamp || tentativeG < gScore[nIdx]) {
          visitedStamp[nIdx] = stamp;
          gScore[nIdx] = tentativeG;
          parent[nIdx] = cur;
          const h = octile(nx, ny, goalCell.gx, goalCell.gy);
          if (h < bestH) {
            bestH = h;
            bestNode = nIdx;
          }
          heapPush(nIdx, tentativeG + h);
        }
      }
    }

    if (bestNode === startIdx) {
      return [{ x: goalX, y: goalY }];
    }

    const rawPts = [];
    let trace = bestNode;
    while (trace !== -1 && trace !== startIdx) {
      const tx = trace % n;
      const ty = (trace - tx) / n;
      rawPts.push({
        x: origin + (tx + 0.5) * cell,
        y: origin + (ty + 0.5) * cell,
      });
      trace = parent[trace];
    }
    rawPts.reverse();

    if (reached && isWalkable(goalX, goalY, state, { radius: checkR, flying })) {
      rawPts.push({ x: goalX, y: goalY });
    }

    // Lissage glouton par ligne de vue pour des déplacements fluides autour des coins
    const smooth = [];
    let anchorX = startX;
    let anchorY = startY;
    let i = 0;
    const smoothOpts = { radius: checkR, flying };
    while (i < rawPts.length) {
      let far = i;
      const maxLook = Math.min(rawPts.length - 1, i + 10);
      for (let j = maxLook; j > i; j--) {
        if (hasClearPath(state, anchorX, anchorY, rawPts[j].x, rawPts[j].y, smoothOpts)) {
          far = j;
          break;
        }
      }
      smooth.push(rawPts[far]);
      anchorX = rawPts[far].x;
      anchorY = rawPts[far].y;
      i = far + 1;
    }

    return smooth.length > 0 ? smooth : [{ x: goalX, y: goalY }];
  }

  function getSteerTarget(ent, goalX, goalY, state, dt, opts = null) {
    if (!ent || !state || !state.world) {
      return { x: goalX, y: goalY, direct: true };
    }
    const radius = (opts && opts.radius) || ent.radius || 20;
    const flying = Boolean(opts && opts.flying);
    const checkR = Math.max(14, radius * 0.88);
    const pathOpts = { radius: checkR, flying };

    if (!ent._nav) {
      ent._nav = {
        waypoints: [],
        idx: 0,
        repathTimer: 0,
        lastGoalX: goalX,
        lastGoalY: goalY,
        stuckTimer: 0,
        lastX: ent.x,
        lastY: ent.y,
      };
    }
    const nav = ent._nav;

    // Trajet direct libre : pas besoin d'A*
    if (hasClearPath(state, ent.x, ent.y, goalX, goalY, pathOpts)) {
      nav.waypoints.length = 0;
      nav.idx = 0;
      nav.stuckTimer = 0;
      nav.lastX = ent.x;
      nav.lastY = ent.y;
      return { x: goalX, y: goalY, direct: true };
    }

    const moved = Math.hypot(ent.x - nav.lastX, ent.y - nav.lastY);
    nav.lastX = ent.x;
    nav.lastY = ent.y;
    if (dt > 0 && moved < 22 * dt) {
      nav.stuckTimer += dt;
    } else {
      nav.stuckTimer = Math.max(0, nav.stuckTimer - dt * 2);
    }

    nav.repathTimer = Math.max(0, nav.repathTimer - (dt || 0));
    const goalMoved = Math.hypot(goalX - nav.lastGoalX, goalY - nav.lastGoalY);
    const needRepath =
      nav.waypoints.length === 0 ||
      nav.idx >= nav.waypoints.length ||
      (nav.repathTimer <= 0 && goalMoved > 26) ||
      nav.stuckTimer >= 0.35;

    if (needRepath) {
      nav.waypoints = findPath(state, ent.x, ent.y, goalX, goalY, { radius, flying });
      nav.idx = 0;
      nav.repathTimer = 0.28;
      nav.lastGoalX = goalX;
      nav.lastGoalY = goalY;
      nav.stuckTimer = 0;
    }

    // Avancer les waypoints déjà atteints ou raccourcir si le suivant est en vue directe
    while (nav.idx < nav.waypoints.length - 1) {
      const wp = nav.waypoints[nav.idx];
      const nextWp = nav.waypoints[nav.idx + 1];
      if (Math.hypot(wp.x - ent.x, wp.y - ent.y) < 28 ||
          hasClearPath(state, ent.x, ent.y, nextWp.x, nextWp.y, pathOpts)) {
        nav.idx += 1;
      } else {
        break;
      }
    }

    const curWp = nav.waypoints[nav.idx];
    if (!curWp) {
      return { x: goalX, y: goalY, direct: true };
    }
    return { x: curWp.x, y: curWp.y, direct: false };
  }

  function generateWorld(seed, rockDensityMult = 1.0) {
    const rng = D.mulberry32(seed + 911);
    const gridN = 29;
    const cellSize = 160;
    const halfSize = Math.round((gridN * cellSize) * 0.5);
    const originX = -halfSize;
    const originY = -halfSize;

    const cellCenter = (gx, gy) => ({
      x: Math.round(originX + (gx + 0.5) * cellSize),
      y: Math.round(originY + (gy + 0.5) * cellSize),
    });

    // 0 = normal, 1 = bloc solide, 2 = trou/gouffre, 3 = couloir/clairière libre
    const grid = Array.from({ length: gridN }, () => new Array(gridN).fill(0));
    const mid = Math.floor(gridN / 2);

    const clearArea = (gx, gy, rad) => {
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) {
          const nx = gx + dx, ny = gy + dy;
          if (nx >= 1 && nx < gridN - 1 && ny >= 1 && ny < gridN - 1) {
            grid[ny][nx] = 3;
          }
        }
      }
    };

    const carveCorridor = (ax, ay, bx, by) => {
      let cx = ax, cy = ay;
      grid[cy][cx] = 3;
      const horizFirst = rng() < 0.5;
      const stepX = () => {
        while (cx !== bx) {
          cx += cx < bx ? 1 : -1;
          grid[cy][cx] = 3;
          if (cy + 1 < gridN - 1) grid[cy + 1][cx] = 3;
        }
      };
      const stepY = () => {
        while (cy !== by) {
          cy += cy < by ? 1 : -1;
          grid[cy][cx] = 3;
          if (cx + 1 < gridN - 1) grid[cy][cx + 1] = 3;
        }
      };
      if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    };

    clearArea(mid, mid, 2);

    // 4 arènes dans les 4 zones + 2 clairières intermédiaires
    const arenas = [
      { gx: 5, gy: 5 },
      { gx: gridN - 6, gy: 5 },
      { gx: gridN - 6, gy: gridN - 6 },
      { gx: 5, gy: gridN - 6 },
      { gx: mid, gy: 5 },
      { gx: mid, gy: gridN - 6 },
    ];
    for (const ar of arenas) {
      clearArea(ar.gx, ar.gy, 1);
      carveCorridor(mid, mid, ar.gx, ar.gy);
    }
    carveCorridor(arenas[0].gx, arenas[0].gy, arenas[1].gx, arenas[1].gy);
    carveCorridor(arenas[2].gx, arenas[2].gy, arenas[3].gx, arenas[3].gy);

    const blocks = [];
    const pits = [];
    const bridges = [];
    const tallGrass = [];
    const props = [];

    const blockChance = D.clamp(0.16 * rockDensityMult, 0.08, 0.28);
    const pitChance = 0.13;

    for (let gy = 1; gy < gridN - 1; gy++) {
      for (let gx = 1; gx < gridN - 1; gx++) {
        if (grid[gy][gx] === 3) continue;
        const c = cellCenter(gx, gy);
        const zone = getZoneAt(c.x, c.y, seed);
        const roll = rng();

        if (roll < blockChance) {
          grid[gy][gx] = 1;
          const bw = cellSize * (0.64 + rng() * 0.24);
          const bh = cellSize * (0.62 + rng() * 0.24);
          blocks.push({
            x: Math.round(c.x - bw * 0.5),
            y: Math.round(c.y - bh * 0.5),
            w: Math.round(bw),
            h: Math.round(bh),
            zone: zone.id,
            seed: Math.floor(rng() * 9999),
          });
        } else if (roll < blockChance + pitChance) {
          grid[gy][gx] = 2;
          const pw = cellSize * (0.68 + rng() * 0.2);
          const ph = cellSize * (0.66 + rng() * 0.2);
          const pit = {
            x: Math.round(c.x - pw * 0.5),
            y: Math.round(c.y - ph * 0.5),
            w: Math.round(pw),
            h: Math.round(ph),
            zone: zone.id,
            seed: Math.floor(rng() * 9999),
          };
          pits.push(pit);
          // Quelques ponts de bois traversant certains trous
          if (rng() < 0.22) {
            const horiz = rng() < 0.5;
            bridges.push(horiz
              ? { x: pit.x - 10, y: Math.round(c.y - 22), w: pit.w + 20, h: 44 }
              : { x: Math.round(c.x - 22), y: pit.y - 10, w: 44, h: pit.h + 20 }
            );
          }
        } else if (rng() < 0.34) {
          // Touffes d'herbes hautes animées
          tallGrass.push({
            x: c.x + (rng() - 0.5) * 44,
            y: c.y + (rng() - 0.5) * 44,
            r: 34 + rng() * 22,
            zone: zone.id,
            phase: rng() * Math.PI * 2,
          });
        } else if (rng() < 0.22) {
          // Décor varié non-bloquant
          const kinds = zone.id === "ruines" ? ["crystal", "pillar"]
            : zone.id === "ambre" ? ["fossil", "geyser"]
            : zone.id === "lagune" ? ["lily", "shell"]
            : ["fern", "flower"];
          props.push({
            x: c.x + (rng() - 0.5) * 52,
            y: c.y + (rng() - 0.5) * 52,
            kind: kinds[Math.floor(rng() * kinds.length)],
            scale: 0.8 + rng() * 0.5,
            phase: rng() * Math.PI * 2,
          });
        }
      }
    }

    return { seed, gridN, cellSize, halfSize, blocks, pits, bridges, tallGrass, props, arenas };
  }

  function isFarFromWildDinos(state, wx, wy, minActorDist) {
    if (!minActorDist || minActorDist <= 0 || !state || !state.wildDinos) return true;
    for (const other of state.wildDinos) {
      if (Math.hypot(other.x - wx, other.y - wy) < minActorDist) {
        return false;
      }
    }
    return true;
  }

  function findFreePoint(state, rng, minCenterDist = 520, maxCenterDist = 2120, flying = false, minActorDist = 0) {
    const w = state.world;
    if (!w) return { x: 560, y: 160 };
    const safeMax = Math.min(maxCenterDist, w.halfSize - 140);
    const safeMin = Math.min(minCenterDist, Math.max(240, safeMax - 120));
    for (let att = 0; att < 180; att++) {
      const ang = rng() * Math.PI * 2;
      // Distribution uniforme en surface pour bien étaler les acteurs loin du centre
      const dist = Math.sqrt(D.lerp(safeMin * safeMin, safeMax * safeMax, rng()));
      const wx = Math.round(Math.cos(ang) * dist);
      const wy = Math.round(Math.sin(ang) * dist);
      if (isWalkable(wx, wy, state, { radius: 28, flying }) && isFarFromWildDinos(state, wx, wy, minActorDist)) {
        return { x: wx, y: wy };
      }
    }
    if (minActorDist > 0) {
      return findFreePoint(state, rng, safeMin, safeMax, flying, Math.floor(minActorDist * 0.65));
    }
    return { x: 560, y: 0 };
  }

  function createWildDinoInstance(state, speciesId, x, y, rng) {
    const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    const sp = actorsMod && actorsMod.DINO_BY_ID[speciesId];
    if (!sp) return null;
    const isBoss = Boolean(sp.isBoss);
    const dist = Math.hypot(x, y);
    const level = isBoss
      ? (6 + (state.stats && state.stats.bossWins ? Math.min(4, state.stats.bossWins) : 0))
      : D.clamp(1 + Math.floor(dist / 480) + (sp.rare ? 2 : 0), 1, 8);
    const hpScale = isBoss ? (1 + Math.max(0, level - 6) * 0.1) : (1 + (level - 1) * 0.14);
    const maxHp = Math.round(sp.hp * hpScale);
    return {
      uid: state.nextUid++,
      actorId: sp.id,
      speciesId: sp.id,
      isAlly: false,
      isBoss,
      uncapturable: Boolean(sp.uncapturable || isBoss),
      level,
      x,
      y,
      homeX: x,
      homeY: y,
      roamTargetX: x,
      roamTargetY: y,
      roamTimer: 0.4,
      stepFxTimer: 0,
      vx: 0,
      vy: 0,
      angle: rng() * Math.PI * 2,
      radius: sp.radius,
      collisionRadius: isBoss ? 24 : sp.radius,
      hp: maxHp,
      maxHp,
      speed: sp.speed,
      shieldHp: 0,
      buffPower: 1,
      buffSpeed: 1,
      buffTimer: 0,
      slowTimer: 0,
      animTimer: 0,
      animType: "",
      hitFlash: 0,
      walkPhase: rng() * 10,
      seed: rng() * 100,
      cooldowns: [0, 0, 0],
      moveCursor: 0,
      patrolTimer: rng() * 2,
      patrolAngle: rng() * Math.PI * 2,
      fleeCool: 0,
      telegraphTimer: 0,
      pendingMoveIdx: -1,
      defeated: false,
    };
  }

  function findFarBossPoint(state, rng, avoidPts = []) {
    const w = state && state.world;
    if (!w) return { x: 1050, y: -620 };
    const maxDist = Math.max(1050, w.halfSize - 210);
    const thresholds = [1150, 900, 680, 460];
    for (const minAvoid of thresholds) {
      for (let att = 0; att < 90; att++) {
        const pt = findFreePoint(state, rng, 620, maxDist, false, 240);
        let ok = true;
        for (const ap of avoidPts) {
          if (ap && Math.hypot(pt.x - ap.x, pt.y - ap.y) < minAvoid) {
            ok = false;
            break;
          }
        }
        if (ok) return pt;
      }
    }
    return findFreePoint(state, rng, 720, maxDist, false, 180);
  }

  function spawnRoamingBoss(state, bossIdx = 0, avoidPts = [], rngFn = Math.random) {
    const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    const bosses = actorsMod && actorsMod.BOSS_SPECIES;
    if (!bosses || !bosses.length || !state.world) return null;
    const idx = ((bossIdx % bosses.length) + bosses.length) % bosses.length;
    const sp = bosses[idx];
    const pt = findFarBossPoint(state, rngFn, avoidPts);
    const boss = createWildDinoInstance(state, sp.id, pt.x, pt.y, rngFn);
    if (!boss) return null;
    const firstDest = findFreePoint(state, rngFn, 260, Math.max(960, state.world.halfSize - 220), false, 0);
    boss.roamTargetX = firstDest.x;
    boss.roamTargetY = firstDest.y;
    boss.roamTimer = 14;
    state.bossIndex = idx;
    state.wildDinos.push(boss);
    return boss;
  }

  function spawnInitialWildDinos(state) {
    const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    if (!actorsMod || !state.world) return;
    state.wildDinos.length = 0;

    const rng = D.mulberry32(state.seed + 303);
    const capturable = actorsMod.DINO_SPECIES;
    const maxDist = Math.max(960, state.world.halfSize - 170);

    // Garantir la présence des 20 espèces capturables (starters inclus) bien espacées sur la carte
    for (const sp of capturable) {
      let bestPt = null;
      for (let att = 0; att < 36; att++) {
        const pt = findFreePoint(state, rng, 520, maxDist, Boolean(sp.flying), 480);
        const z = getZoneAt(pt.x, pt.y, state.seed);
        bestPt = pt;
        if (z.id === sp.zone) break;
      }
      if (bestPt) {
        const wd = createWildDinoInstance(state, sp.id, bestPt.x, bestPt.y, rng);
        if (wd) state.wildDinos.push(wd);
      }
    }

    // Faire apparaître le 1er grand Boss errant : Godzilla Atomique !
    spawnRoamingBoss(state, 0, [{ x: 0, y: 0 }], rng);
  }

  function maintainWildPopulation(state, dt, env) {
    if (!state.world || (state.combat && state.combat.active)) return;
    state.respawnTimer += dt;
    if (state.respawnTimer < 10.0) return;
    state.respawnTimer = 0;
    const regularCount = state.wildDinos.filter((w) => !w.isBoss).length;
    if (regularCount >= 20) return;

    const actorsMod = window.AssemblageActors && window.AssemblageActors["dinopok_dinos"];
    if (!actorsMod) return;
    const allCapturable = actorsMod.DINO_SPECIES;
    const missing = allCapturable.filter((s) => !state.capturedIds.has(s.id) && !state.wildDinos.some((w) => w.speciesId === s.id));
    const pool = missing.length > 0 ? missing : allCapturable;
    const sp = pool[Math.floor(Math.random() * pool.length)];
    const alien = env && env.alien ? env.alien : { x: 0, y: 0 };
    const maxDist = Math.max(960, state.world.halfSize - 170);

    for (let att = 0; att < 24; att++) {
      const pt = findFreePoint(state, Math.random, 520, maxDist, Boolean(sp.flying), 460);
      if (Math.hypot(pt.x - alien.x, pt.y - alien.y) > 620) {
        const wd = createWildDinoInstance(state, sp.id, pt.x, pt.y, Math.random);
        if (wd) state.wildDinos.push(wd);
        break;
      }
    }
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

    return {
      cx, cy, ox, oy,
      generator: "dinopok/biome_dinopok",
      theme: "dinopok",
      accent: [74, 222, 128],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [], pickups: [], colliders: [],
    };
  }

  function drawChunk(ctx, ch) {
    const subCount = ch.subCount || 16;
    const subSize = ch.subSize || 32;
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        ctx.fillStyle = ch.tiles[ty * subCount + tx];
        ctx.fillRect(ch.ox + tx * subSize, ch.oy + ty * subSize, subSize + 0.7, subSize + 0.7);
      }
    }
  }

  function drawWorldGround(ctx, timeSec, state) {
    const w = state && state.world;
    if (!w) return;

    // Bordure canyon du monde
    ctx.save();
    ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(-w.halfSize, -w.halfSize, w.halfSize * 2, w.halfSize * 2);
    ctx.restore();

    // Trous / Gouffres préhistoriques
    for (const pit of w.pits) {
      ctx.save();
      ctx.fillStyle = pit.zone === "lagune" ? "#0b2e3b" : "#110d16";
      ctx.beginPath();
      ctx.roundRect(pit.x, pit.y, pit.w, pit.h, 18);
      ctx.fill();

      // Strate intermédiaire de profondeur
      ctx.fillStyle = pit.zone === "lagune" ? "#061b24" : "#07050a";
      ctx.beginPath();
      ctx.roundRect(pit.x + 10, pit.y + 14, Math.max(8, pit.w - 20), Math.max(8, pit.h - 22), 12);
      ctx.fill();

      // Rebord rocheux
      ctx.strokeStyle = pit.zone === "ambre" ? "#b07d4f" : (pit.zone === "ruines" ? "#7e5bef" : "#4b5563");
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(pit.x, pit.y, pit.w, pit.h, 18);
      ctx.stroke();

      // Côtes fossiles dans le gouffre
      ctx.strokeStyle = "rgba(229, 231, 235, 0.18)";
      ctx.lineWidth = 2;
      const cx = pit.x + pit.w * 0.5;
      const cy = pit.y + pit.h * 0.56;
      for (let r = -1; r <= 1; r++) {
        ctx.beginPath();
        ctx.arc(cx + r * 14, cy, 10, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Ponts de bois au-dessus des trous
    for (const br of w.bridges) {
      ctx.save();
      ctx.fillStyle = "#7c4a26";
      ctx.strokeStyle = "#3f220f";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(br.x, br.y, br.w, br.h, 6);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = "rgba(255, 224, 178, 0.35)";
      const horiz = br.w > br.h;
      const count = Math.floor((horiz ? br.w : br.h) / 14);
      for (let i = 1; i < count; i++) {
        ctx.beginPath();
        if (horiz) {
          ctx.moveTo(br.x + i * 14, br.y + 3);
          ctx.lineTo(br.x + i * 14, br.y + br.h - 3);
        } else {
          ctx.moveTo(br.x + 3, br.y + i * 14);
          ctx.lineTo(br.x + br.w - 3, br.y + i * 14);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Hautes herbes frémissantes
    for (const tg of w.tallGrass) {
      ctx.save();
      ctx.fillStyle = tg.zone === "ruines" ? "rgba(167, 139, 250, 0.24)"
        : tg.zone === "ambre" ? "rgba(245, 158, 11, 0.24)"
        : "rgba(74, 222, 128, 0.24)";
      ctx.beginPath();
      ctx.ellipse(tg.x, tg.y, tg.r, tg.r * 0.72, 0, 0, Math.PI * 2);
      ctx.fill();
      const sway = Math.sin(timeSec * 3.1 + tg.phase) * 3.5;
      ctx.strokeStyle = tg.zone === "ruines" ? "#c084fc" : (tg.zone === "ambre" ? "#fbbf24" : "#86efac");
      ctx.lineWidth = 2;
      for (let i = -2; i <= 2; i++) {
        const bx = tg.x + i * 9;
        const by = tg.y + (i % 2) * 5;
        ctx.beginPath();
        ctx.moveTo(bx, by + 6);
        ctx.quadraticCurveTo(bx + sway * 0.6, by - 4, bx + sway, by - 12);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Camp Soin Dino près de la clairière centrale
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5);
    ctx.save();
    ctx.fillStyle = `rgba(74, 222, 128, ${(0.14 + pulse * 0.12).toFixed(2)})`;
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(CAMP_POS.x, CAMP_POS.y, CAMP_POS.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Croix de soin + icône
    ctx.fillStyle = "#ecfdf5";
    ctx.fillRect(CAMP_POS.x - 4, CAMP_POS.y - 13, 8, 26);
    ctx.fillRect(CAMP_POS.x - 13, CAMP_POS.y - 4, 26, 8);
    ctx.font = "bold 11px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#bbf7d0";
    ctx.fillText("Camp Soin Dino", CAMP_POS.x, CAMP_POS.y + CAMP_POS.r + 14);
    ctx.restore();
  }

  function drawWorldProps(ctx, timeSec, state) {
    const w = state && state.world;
    if (!w) return;

    // Props décoratifs
    for (const pr of w.props) {
      ctx.save();
      ctx.translate(pr.x, pr.y);
      ctx.scale(pr.scale, pr.scale);
      if (pr.kind === "crystal") {
        const g = 0.7 + 0.3 * Math.sin(timeSec * 3 + pr.phase);
        ctx.fillStyle = `rgba(192, 132, 252, ${g.toFixed(2)})`;
        ctx.strokeStyle = "#2e1065";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(0, -18); ctx.lineTo(10, 4); ctx.lineTo(0, 10); ctx.lineTo(-10, 4);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
      } else if (pr.kind === "geyser") {
        ctx.fillStyle = "rgba(251, 146, 60, 0.32)";
        ctx.beginPath();
        ctx.ellipse(0, 0, 18, 12, 0, 0, Math.PI * 2);
        ctx.fill();
        const r = 6 + ((timeSec * 14 + pr.phase * 5) % 12);
        ctx.strokeStyle = "rgba(254, 215, 170, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pr.kind === "fossil") {
        ctx.strokeStyle = "#e7e5e4";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0, Math.PI * 1.7);
        ctx.stroke();
      } else if (pr.kind === "lily") {
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.arc(0, 0, 12, 0.3, Math.PI * 2 - 0.3);
        ctx.lineTo(0, 0);
        ctx.fill();
        ctx.fillStyle = "#f472b6";
        ctx.beginPath();
        ctx.arc(3, -2, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // fern / flower / pillar
        ctx.fillStyle = pr.kind === "flower" ? "#fde047" : (pr.kind === "pillar" ? "#6d28d9" : "#22c55e");
        ctx.beginPath();
        ctx.arc(0, 0, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Blocs solides biseautés 2.5D
    for (const blk of w.blocks) {
      ctx.save();
      // Ombre
      ctx.fillStyle = "rgba(0,0,0,0.34)";
      ctx.beginPath();
      ctx.roundRect(blk.x + 6, blk.y + 8, blk.w, blk.h, 12);
      ctx.fill();

      const baseCol = blk.zone === "ambre" ? "#9a5b25"
        : blk.zone === "lagune" ? "#2f6f76"
        : blk.zone === "ruines" ? "#4c3575"
        : "#475569";
      const topCol = blk.zone === "ambre" ? "#d98a3c"
        : blk.zone === "lagune" ? "#52a3ab"
        : blk.zone === "ruines" ? "#7b52ab"
        : "#64748b";

      // Face avant
      ctx.fillStyle = baseCol;
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(blk.x, blk.y, blk.w, blk.h, 12);
      ctx.fill();
      ctx.stroke();

      // Plateau supérieur biseauté
      ctx.fillStyle = topCol;
      ctx.beginPath();
      ctx.roundRect(blk.x + 6, blk.y + 5, Math.max(8, blk.w - 12), Math.max(8, blk.h - 18), 9);
      ctx.fill();

      // Motifs gravés ou fissures
      ctx.strokeStyle = "rgba(255,255,255,0.18)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(blk.x + blk.w * 0.28, blk.y + blk.h * 0.3);
      ctx.lineTo(blk.x + blk.w * 0.55, blk.y + blk.h * 0.45);
      ctx.lineTo(blk.x + blk.w * 0.72, blk.y + blk.h * 0.36);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawProp25D(ctx, pr, projectPoint, eased, timeSec) {
    const base = projectPoint(pr.x, pr.y, 0);
    const sc = base.scale * (pr.scale || 1);
    const pitchY = 1 - 0.38 * (eased || 0);

    ctx.save();
    if (pr.kind === "crystal") {
      const top = projectPoint(pr.x, pr.y, 24 * (pr.scale || 1));
      const g = 0.72 + 0.28 * Math.sin(timeSec * 3 + pr.phase);
      ctx.fillStyle = "rgba(14, 10, 22, 0.28)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2 * sc, base.y + 2 * sc, 12 * sc, 7 * sc * pitchY, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(192, 132, 252, ${g.toFixed(2)})`;
      ctx.strokeStyle = "#1b1424";
      ctx.lineWidth = Math.max(0.9, 1.2 * sc);
      ctx.beginPath();
      ctx.moveTo(top.x, top.y - 6 * sc);
      ctx.lineTo(base.x + 10 * sc, base.y);
      ctx.lineTo(base.x, base.y + 5 * sc * pitchY);
      ctx.lineTo(base.x - 10 * sc, base.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (pr.kind === "geyser") {
      ctx.fillStyle = "rgba(251, 146, 60, 0.32)";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, 18 * sc, 12 * sc * pitchY, 0, 0, Math.PI * 2);
      ctx.fill();
      const r = (6 + ((timeSec * 14 + pr.phase * 5) % 12)) * sc;
      ctx.strokeStyle = "rgba(254, 215, 170, 0.58)";
      ctx.lineWidth = Math.max(1, 1.4 * sc);
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, r, r * pitchY, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (pr.kind === "fossil") {
      ctx.strokeStyle = "#e7e5e4";
      ctx.lineWidth = Math.max(1.2, 2.2 * sc);
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, 12 * sc, 12 * sc * pitchY, 0, 0, Math.PI * 1.7);
      ctx.stroke();
    } else if (pr.kind === "lily") {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.ellipse(base.x, base.y, 12 * sc, 12 * sc * pitchY, 0, 0.3, Math.PI * 2 - 0.3);
      ctx.lineTo(base.x, base.y);
      ctx.fill();
      const top = projectPoint(pr.x + 3, pr.y - 2, 4);
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(top.x, top.y, 4 * sc, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // fern / flower / pillar dressés en papier découpé
      const h = pr.kind === "pillar" ? 26 : 13;
      const top = projectPoint(pr.x, pr.y, h * (pr.scale || 1));
      ctx.fillStyle = "rgba(14, 10, 22, 0.25)";
      ctx.beginPath();
      ctx.ellipse(base.x + 2 * sc, base.y + 2 * sc, 10 * sc, 6 * sc * pitchY, 0, 0, Math.PI * 2);
      ctx.fill();
      if (pr.kind === "pillar") {
        ctx.fillStyle = "#5b21b6";
        ctx.strokeStyle = "#1b1424";
        ctx.lineWidth = Math.max(0.9, 1.2 * sc);
        ctx.beginPath();
        ctx.moveTo(base.x - 8 * sc, base.y);
        ctx.lineTo(top.x - 6 * sc, top.y);
        ctx.lineTo(top.x + 6 * sc, top.y);
        ctx.lineTo(base.x + 8 * sc, base.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      ctx.fillStyle = pr.kind === "flower" ? "#fde047" : (pr.kind === "pillar" ? "#8b5cf6" : "#22c55e");
      ctx.strokeStyle = "#1b1424";
      ctx.lineWidth = Math.max(0.9, 1.1 * sc);
      ctx.beginPath();
      ctx.arc(top.x, top.y, 8.5 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlock25D(ctx, blk, projectPoint, eased) {
    const x0 = blk.x;
    const y0 = blk.y;
    const x1 = blk.x + blk.w;
    const y1 = blk.y + blk.h;
    const hZ = 28;

    const bTL = projectPoint(x0, y0, 0);
    const bTR = projectPoint(x1, y0, 0);
    const bBR = projectPoint(x1, y1, 0);
    const bBL = projectPoint(x0, y1, 0);

    const tTL = projectPoint(x0, y0, hZ);
    const tTR = projectPoint(x1, y0, hZ);
    const tBR = projectPoint(x1, y1, hZ);
    const tBL = projectPoint(x0, y1, hZ);

    const sideCol = blk.zone === "ambre" ? "#7c4519"
      : blk.zone === "lagune" ? "#215359"
      : blk.zone === "ruines" ? "#3b275e"
      : "#334155";
    const baseCol = blk.zone === "ambre" ? "#9a5b25"
      : blk.zone === "lagune" ? "#2f6f76"
      : blk.zone === "ruines" ? "#4c3575"
      : "#475569";
    const topCol = blk.zone === "ambre" ? "#d98a3c"
      : blk.zone === "lagune" ? "#52a3ab"
      : blk.zone === "ruines" ? "#7b52ab"
      : "#64748b";

    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    // Ombre portée au sol
    ctx.fillStyle = "rgba(10, 8, 18, 0.34)";
    ctx.beginPath();
    ctx.moveTo(bTL.x + 7 * bTL.scale, bTL.y + 7 * bTL.scale);
    ctx.lineTo(bTR.x + 7 * bTR.scale, bTR.y + 7 * bTR.scale);
    ctx.lineTo(bBR.x + 7 * bBR.scale, bBR.y + 7 * bBR.scale);
    ctx.lineTo(bBL.x + 7 * bBL.scale, bBL.y + 7 * bBL.scale);
    ctx.closePath();
    ctx.fill();

    // Parois extrudées en 2.5D (faces avant/latérales selon projection)
    if ((eased || 0) > 0.02) {
      const faces = [
        [bBL, bBR, tBR, tBL, baseCol],
        [bBR, bTR, tTR, tBR, sideCol],
        [bTL, bBL, tBL, tTL, sideCol],
        [bTR, bTL, tTL, tTR, sideCol],
      ];
      for (const [p0, p1, p2, p3, col] of faces) {
        // Test simple d'orientation écran (face visible vers le bas/avant)
        const cross = (p1.x - p0.x) * (p3.y - p0.y) - (p1.y - p0.y) * (p3.x - p0.x);
        if (cross > 0) continue;
        ctx.fillStyle = col;
        ctx.strokeStyle = "#161020";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p3.x, p3.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Plateau supérieur papier découpé
    ctx.fillStyle = topCol;
    ctx.strokeStyle = "#161020";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(tTL.x, tTL.y);
    ctx.lineTo(tTR.x, tTR.y);
    ctx.lineTo(tBR.x, tBR.y);
    ctx.lineTo(tBL.x, tBL.y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Liseré tranche claire + fissure fine
    ctx.strokeStyle = "rgba(255, 250, 240, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(tBL.x, tBL.y);
    ctx.lineTo(tTL.x, tTL.y);
    ctx.lineTo(tTR.x, tTR.y);
    ctx.stroke();

    const c1 = projectPoint(x0 + blk.w * 0.28, y0 + blk.h * 0.3, hZ);
    const c2 = projectPoint(x0 + blk.w * 0.55, y0 + blk.h * 0.45, hZ);
    const c3 = projectPoint(x0 + blk.w * 0.72, y0 + blk.h * 0.36, hZ);
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(c1.x, c1.y);
    ctx.lineTo(c2.x, c2.y);
    ctx.lineTo(c3.x, c3.y);
    ctx.stroke();

    ctx.restore();
  }

  function drawFallbackSavantAt(ctx, x, y, sc, timeSec, showStarterBadge) {
    const s = Math.max(0.4, sc || 1);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.8);
    ctx.save();
    // Halo au sol / autour du PNJ
    ctx.fillStyle = `rgba(74, 222, 128, ${(0.14 + pulse * 0.1).toFixed(2)})`;
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = Math.max(1.4, 2.2 * s);
    ctx.beginPath();
    ctx.arc(x, y + 6 * s, 26 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const vis = window.AssemblageVisuals;
    let drawn = false;
    if (vis) {
      if (typeof vis.ensureAnimation === "function") vis.ensureAnimation("savant_dino_anime");
      if (typeof vis.ensureVisual === "function") vis.ensureVisual("savant_dino_visuel");
      if (typeof vis.drawAnimation === "function") {
        drawn = Boolean(vis.drawAnimation(ctx, "savant_dino_anime", x, y, timeSec, { scale: s, tint: "#4ade80", alpha: 1 }));
      }
      if (!drawn && typeof vis.drawVisual === "function") {
        drawn = Boolean(vis.drawVisual(ctx, "savant_dino_visuel", x, y, { scale: s, tint: "#4ade80", alpha: 1 }));
      }
    }
    if (!drawn) {
      ctx.font = `${Math.round(30 * s)}px system-ui, -apple-system, 'Apple Color Emoji', 'Segoe UI Emoji', sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffffff";
      ctx.fillText("🔭", x, y);
    }

    // Badge d'appel "🦖 1er Dino !" avant le choix du starter
    if (showStarterBadge) {
      const bob = Math.sin(timeSec * 4.2) * 3 * s;
      const by = y - 42 * s + bob;
      const txt = "🦖 1er Dino !";
      ctx.font = `900 ${Math.round(12 * s)}px system-ui, sans-serif`;
      const tw = ctx.measureText(txt).width;
      const bw = tw + 18 * s;
      const bh = 22 * s;
      ctx.fillStyle = "rgba(12, 26, 20, 0.95)";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = Math.max(1.4, 2 * s);
      ctx.beginPath();
      ctx.roundRect(x - bw * 0.5, by - bh * 0.5, bw, bh, 999);
      ctx.fill();
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(txt, x, by + 0.5 * s);
    }

    // Étiquette nom
    const lbl = "🔭 Savant Dino";
    ctx.font = `800 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
    const lw = ctx.measureText(lbl).width + 14 * s;
    const lh = 20 * s;
    const ly = y + 36 * s;
    ctx.fillStyle = "rgba(10, 18, 22, 0.9)";
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = Math.max(1, 1.5 * s);
    ctx.beginPath();
    ctx.roundRect(x - lw * 0.5, ly - lh * 0.5, lw, lh, 999);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ecfdf5";
    ctx.fillText(lbl, x, ly + 0.5 * s);
    ctx.restore();
  }

  function drawFallbackSavant25D(ctx, state, projectPoint, timeSec) {
    const pt = projectPoint(SAVANT_POS.x, SAVANT_POS.y, 22);
    const bob = Math.sin(timeSec * 2.6) * 2.5 * pt.scale;
    drawFallbackSavantAt(ctx, pt.x, pt.y + bob, pt.scale, timeSec, Boolean(state && !state.started));
  }

  D.map = {
    CAMP_POS,
    SAVANT_POS,
    ZONES,
    createInitialState,
    getZoneAt,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    pointHitsBlock,
    segmentHitsBlock,
    isWalkable,
    hasClearPath,
    findPath,
    getSteerTarget,
    resolveEntityMapCollision,
    resolveTerrainConstraint,
    generateWorld,
    findFreePoint,
    findFarBossPoint,
    createWildDinoInstance,
    spawnRoamingBoss,
    spawnInitialWildDinos,
    maintainWildPopulation,
    generateChunk,
    drawChunk,
    drawWorldGround,
    drawWorldProps,
    drawProp25D,
    drawBlock25D,
    drawFallbackSavantAt,
    drawFallbackSavant25D,
  };
})();
