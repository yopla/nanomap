// Moteur partagé StratPick — Tactique Dino inspiré de StratPick d'Assemblage (games/stratpick_dino/art.js)
(function () {
  const TEAM_PLAYER = 0;
  const TEAM_AI = 1;
  const UNIT_RADIUS = 11.5;
  const BULLET_SPEED = 410;

  const TURRET_TYPES = {
    mg: { id: "mg", short: "MITR.", hp: 130, range: 150, fireRate: 3.8, damage: 13, bulletSpeed: 460, splash: 0, color: "#38bdf8" },
    sniper: { id: "sniper", short: "SNIP.", hp: 100, range: 245, fireRate: 0.95, damage: 52, bulletSpeed: 680, splash: 0, color: "#facc15" },
    cannon: { id: "cannon", short: "CANON", hp: 155, range: 135, fireRate: 1.15, damage: 34, bulletSpeed: 330, splash: 54, color: "#fb923c" }
  };

  const TB_WEAPONS = [
    { id: "assault", short: "FUSIL", damage: 42, range: 5, opt: 3, baseAcc: 90, falloff: 8, cost: 2, color: "#38bdf8" },
    { id: "shotgun", short: "POMPE", damage: 64, range: 3, opt: 1, baseAcc: 95, falloff: 18, cost: 2, color: "#fb923c" },
    { id: "sniper", short: "SNIPER", damage: 56, range: 7, opt: 5, baseAcc: 94, falloff: 4, cost: 2, color: "#facc15" }
  ];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
  function randRange(a, b) { return a + Math.random() * (b - a); }

  function mulberry32(seed) {
    let a = (Number(seed) || 1337) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function stepAngle(cur, target, turnRate, dt) {
    const diff = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
    const maxStep = turnRate * dt;
    if (Math.abs(diff) <= maxStep) return { angle: target, aligned: true };
    return { angle: cur + Math.sign(diff) * maxStep, aligned: Math.abs(diff) - maxStep <= 0.25 };
  }

  function segmentIntersectsRect(x1, y1, x2, y2, r) {
    const dx = x2 - x1, dy = y2 - y1;
    let t0 = 0, t1 = 1;
    const checks = [[-dx, x1 - r.x], [dx, r.x + r.w - x1], [-dy, y1 - r.y], [dy, r.y + r.h - y1]];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-8) {
        if (q < 0) return false;
      } else {
        const t = q / p;
        if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; }
        else { if (t < t0) return false; if (t < t1) t1 = t; }
      }
    }
    return t0 <= t1;
  }

  function segmentIntersectsCircle(x1, y1, x2, y2, cx, cy, cr) {
    const dx = x2 - x1, dy = y2 - y1;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return dist2(x1, y1, cx, cy) <= cr * cr;
    const t = clamp(((cx - x1) * dx + (cy - y1) * dy) / len2, 0, 1);
    const px = x1 + t * dx, py = y1 + t * dy;
    return dist2(px, py, cx, cy) <= cr * cr;
  }

  function computeArena(W, H, safeTop, bottomDeck) {
    const top = Math.max(108, Number(safeTop) || 108) + 38;
    const padX = 14;
    const bot = bottomDeck || 54;
    return {
      x: padX,
      y: top,
      w: Math.max(200, W - padX * 2),
      h: Math.max(180, H - top - bot - 8)
    };
  }

  function buildWalls(pattern, arena, seed) {
    const walls = [];
    if (!pattern || pattern === "none" || pattern === "rocks_canyon") return walls;
    const addNorm = (nx, ny, nw, nh) => {
      walls.push({
        nx, ny, nw, nh,
        x: arena.x + nx * arena.w,
        y: arena.y + ny * arena.h,
        w: Math.max(10, nw * arena.w),
        h: Math.max(10, nh * arena.h)
      });
    };
    const addMirror = (nx, ny, nw, nh) => {
      addNorm(nx, ny, nw, nh);
      addNorm(1 - nx - nw, 1 - ny - nh, nw, nh);
    };
    if (pattern === "symmetrical") {
      addMirror(0.14, 0.27, 0.22, 0.035);
      addMirror(0.68, 0.25, 0.04, 0.14);
      addMirror(0.10, 0.48, 0.13, 0.035);
    } else if (pattern === "pillars") {
      const coords = [[0.22, 0.28], [0.50, 0.26], [0.78, 0.28], [0.34, 0.50], [0.66, 0.50], [0.22, 0.72], [0.50, 0.74], [0.78, 0.72]];
      for (const [cx, cy] of coords) addNorm(cx - 0.032, cy - 0.028, 0.064, 0.056);
    } else if (pattern === "bunkers") {
      addMirror(0.14, 0.30, 0.18, 0.032);
      addMirror(0.14, 0.33, 0.035, 0.09);
      addMirror(0.68, 0.32, 0.18, 0.032);
    } else if (pattern === "escort_lanes") {
      addMirror(0.10, 0.28, 0.22, 0.032);
      addMirror(0.68, 0.44, 0.22, 0.032);
    }
    return walls;
  }

  function buildRocks(arena, seed) {
    const rng = mulberry32(seed || 2026);
    const defs = [
      { nx: 0.22, ny: 0.30, nr: 0.072 },
      { nx: 0.78, ny: 0.70, nr: 0.072 },
      { nx: 0.76, ny: 0.28, nr: 0.065 },
      { nx: 0.24, ny: 0.72, nr: 0.065 },
      { nx: 0.50, ny: 0.50, nr: 0.062 },
      { nx: 0.14, ny: 0.50, nr: 0.052 },
      { nx: 0.86, ny: 0.50, nr: 0.052 }
    ];
    const rocks = [];
    for (const d of defs) {
      const nVerts = 10;
      const p1 = rng() * Math.PI * 2;
      const p2 = rng() * Math.PI * 2;
      const offs = [];
      for (let i = 0; i < nVerts; i++) {
        const th = (i / nVerts) * Math.PI * 2;
        offs.push(1 + 0.16 * Math.sin(th * 2 + p1) + 0.10 * Math.cos(th * 3 + p2));
      }
      rocks.push({ nx: d.nx, ny: d.ny, nr: d.nr, offs, x: 0, y: 0, r: 18, pts: [] });
    }
    syncRocks(rocks, arena);
    return rocks;
  }

  function syncRocks(rocks, arena) {
    const base = Math.min(arena.w, arena.h);
    for (const rk of rocks) {
      rk.x = arena.x + rk.nx * arena.w;
      rk.y = arena.y + rk.ny * arena.h;
      rk.r = Math.max(16, rk.nr * base);
      rk.pts = [];
      for (let i = 0; i < rk.offs.length; i++) {
        const th = (i / rk.offs.length) * Math.PI * 2;
        rk.pts.push({
          x: rk.x + Math.cos(th) * rk.r * rk.offs[i],
          y: rk.y + Math.sin(th) * rk.r * rk.offs[i]
        });
      }
    }
  }

  function pushOutOfObstacles(s, x, y, rad) {
    const ar = s.arena;
    const pad = rad + 4;
    let px = clamp(x, ar.x + pad, ar.x + ar.w - pad);
    let py = clamp(y, ar.y + pad, ar.y + ar.h - pad);
    for (let pass = 0; pass < 2; pass++) {
      for (const w of s.walls) {
        const cx = clamp(px, w.x, w.x + w.w);
        const cy = clamp(py, w.y, w.y + w.h);
        const dx = px - cx, dy = py - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 < rad * rad) {
          if (d2 > 1e-4) {
            const d = Math.sqrt(d2);
            px += (dx / d) * (rad - d);
            py += (dy / d) * (rad - d);
          } else {
            const dl = px - w.x, dr = w.x + w.w - px, dt = py - w.y, db = w.y + w.h - py;
            const m = Math.min(dl, dr, dt, db);
            if (m === dl) px = w.x - rad;
            else if (m === dr) px = w.x + w.w + rad;
            else if (m === dt) py = w.y - rad;
            else py = w.y + w.h + rad;
          }
        }
      }
      for (const rk of s.rocks) {
        const dx = px - rk.x, dy = py - rk.y;
        const minR = rk.r + rad;
        const d2 = dx * dx + dy * dy;
        if (d2 < minR * minR) {
          const d = Math.sqrt(d2) || 0.01;
          px = rk.x + (dx / d) * minR;
          py = rk.y + (dy / d) * minR;
        }
      }
      px = clamp(px, ar.x + pad, ar.x + ar.w - pad);
      py = clamp(py, ar.y + pad, ar.y + ar.h - pad);
    }
    return { x: px, y: py };
  }

  function hasLOS(s, x1, y1, x2, y2) {
    for (const w of s.walls) {
      if (segmentIntersectsRect(x1, y1, x2, y2, w)) return false;
    }
    for (const rk of s.rocks) {
      if (segmentIntersectsCircle(x1, y1, x2, y2, rk.x, rk.y, rk.r * 0.92)) return false;
    }
    return true;
  }

  function steerObstacles(s, u, gx, gy, rad) {
    if (gx === 0 && gy === 0) return { x: 0, y: 0 };
    const gl = Math.hypot(gx, gy) || 1;
    let nx = gx / gl, ny = gy / gl;
    const look = rad + 18;
    const px = u.x + nx * look, py = u.y + ny * look;
    for (const w of s.walls) {
      if (px >= w.x - rad && px <= w.x + w.w + rad && py >= w.y - rad && py <= w.y + w.h + rad) {
        const wcx = w.x + w.w * 0.5, wcy = w.y + w.h * 0.5;
        if (w.w >= w.h) {
          const sign = Math.abs(nx) > 0.25 ? Math.sign(nx) : (u.x <= wcx ? -1 : 1);
          return { x: sign * 1.0, y: ny * 0.15 };
        }
        const sign = Math.abs(ny) > 0.25 ? Math.sign(ny) : (u.y <= wcy ? -1 : 1);
        return { x: nx * 0.15, y: sign * 1.0 };
      }
    }
    for (const rk of s.rocks) {
      const dx = px - rk.x, dy = py - rk.y;
      const minR = rk.r + rad + 6;
      if (dx * dx + dy * dy < minR * minR) {
        const tx = -(rk.y - u.y), ty = (rk.x - u.x);
        const tl = Math.hypot(tx, ty) || 1;
        const dot = tx * nx + ty * ny;
        const sign = dot >= 0 ? 1 : -1;
        return { x: (tx / tl) * sign * 0.95 + nx * 0.25, y: (ty / tl) * sign * 0.95 + ny * 0.25 };
      }
    }
    return { x: gx, y: gy };
  }

  function spawnRing(s, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = randRange(45, 130);
      const life = randRange(0.18, 0.36);
      s.particles.push({ x, y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life, maxLife: life, r: randRange(2.4, 4.8), color });
    }
  }

  function spawnFloat(s, x, y, text, color) {
    s.floatTexts.push({ x, y, text, color, life: 0.78, maxLife: 0.78 });
  }

  function payloadPos(ar, prog) {
    const yBot = ar.y + ar.h * 0.85;
    const yTop = ar.y + ar.h * 0.15;
    return { x: ar.x + ar.w * 0.5, y: yBot + (yTop - yBot) * clamp(prog, 0, 1) };
  }

  function setupObjective(s) {
    const ar = s.arena;
    const cx = ar.x + ar.w * 0.5, cy = ar.y + ar.h * 0.5;
    s.zones = [];
    s.stars = [];
    if (s.objective === "koth" || s.objective === "duel") {
      s.zones.push({ x: cx, y: cy, r: clamp(Math.min(ar.w, ar.h) * 0.20, 44, 88), owner: -1, capture: 0, pCount: 0, aCount: 0, label: "COLLINE" });
    } else if (s.objective === "domination") {
      const r = clamp(Math.min(ar.w, ar.h) * 0.145, 34, 66);
      s.zones.push({ x: cx - ar.w * 0.23, y: ar.y + ar.h * 0.27, r, owner: -1, capture: 0, pCount: 0, aCount: 0, label: "A" });
      s.zones.push({ x: cx, y: cy, r, owner: -1, capture: 0, pCount: 0, aCount: 0, label: "B" });
      s.zones.push({ x: cx + ar.w * 0.23, y: ar.y + ar.h * 0.73, r, owner: -1, capture: 0, pCount: 0, aCount: 0, label: "C" });
    } else if (s.objective === "escort") {
      s.payloadProgress = 0.5;
      s.payloadPos = payloadPos(ar, 0.5);
    } else if (s.objective === "coin_rush") {
      s.starTimer = 0.25;
      for (let i = 0; i < 4; i++) spawnStar(s);
    }
  }

  function spawnStar(s) {
    const ar = s.arena;
    const xp = Math.min(38, ar.w * 0.14);
    const yp = Math.min(72, ar.h * 0.18);
    const p = pushOutOfObstacles(s, randRange(ar.x + xp, ar.x + ar.w - xp), randRange(ar.y + yp, ar.y + ar.h - yp), 20);
    s.stars.push({ x: p.x, y: p.y, phase: randRange(0, Math.PI * 2) });
  }

  function getBaseSpawn(s, team, idx, total, rad) {
    const ar = s.arena;
    const xMin = ar.x + 32, xMax = ar.x + ar.w - 32;
    const yBase = team === TEAM_PLAYER ? ar.y + ar.h - 36 : ar.y + 36;
    if (idx >= 0 && total > 1) {
      const cols = Math.min(total, Math.max(5, Math.floor((xMax - xMin) / (total > 10 ? 30 : 44))));
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      const t = (col + 0.5) / cols;
      const x = xMin + (xMax - xMin) * t + randRange(-5, 5);
      const yOff = row * (total > 10 ? 20 : 26) * (team === TEAM_PLAYER ? -1 : 1);
      return pushOutOfObstacles(s, x, yBase + yOff, rad || UNIT_RADIUS);
    }
    return pushOutOfObstacles(s, randRange(xMin, xMax), yBase + randRange(-12, 12), rad || UNIT_RADIUS);
  }

  function createUnit(s, team, pos, opts) {
    const o = opts || {};
    const hp = o.hp || s.unitHp;
    return {
      id: s.nextId++,
      team,
      x: pos.x,
      y: pos.y,
      vx: 0,
      vy: 0,
      hp,
      maxHp: hp,
      rad: o.rad || s.unitRad,
      fireCd: randRange(0.15, 0.55),
      aim: team === TEAM_PLAYER ? -Math.PI * 0.5 : Math.PI * 0.5,
      walk: randRange(0, Math.PI * 2),
      hitFlash: 0,
      muzzle: 0,
      pop: 1.35,
      glidePath: [],
      selected: false,
      order: null
    };
  }

  // =========================================================================
  // TURN-BASED (BLITZ GRID) SUB-ENGINE
  // =========================================================================
  function initTurnMode(s) {
    const cols = 7, rows = 7;
    const ar = s.arena;
    const tile = Math.max(28, Math.floor(Math.min(ar.w / cols, ar.h / rows)));
    const gw = tile * cols, gh = tile * rows;
    const ox = Math.floor(ar.x + (ar.w - gw) * 0.5);
    const oy = Math.floor(ar.y + (ar.h - gh) * 0.5);
    const wallCoords = [[1, 2], [5, 2], [3, 3], [1, 4], [5, 4]];
    const wallSet = new Set(wallCoords.map(([x, y]) => x + "," + y));

    const tbUnits = [];
    const pSlots = [[1, 6, 0], [3, 6, 1], [5, 6, 2]];
    const aSlots = [[1, 0, 0], [3, 0, 1], [5, 0, 2]];
    let uid = 1;
    for (const [gx, gy, wi] of pSlots) {
      tbUnits.push({
        id: uid++, team: TEAM_PLAYER, gx, gy,
        rx: ox + (gx + 0.5) * tile, ry: oy + (gy + 0.5) * tile,
        hp: 100, maxHp: 100, weapon: TB_WEAPONS[wi], alive: true, hitFlash: 0
      });
    }
    for (const [gx, gy, wi] of aSlots) {
      tbUnits.push({
        id: uid++, team: TEAM_AI, gx, gy,
        rx: ox + (gx + 0.5) * tile, ry: oy + (gy + 0.5) * tile,
        hp: 85, maxHp: 85, weapon: TB_WEAPONS[wi], alive: true, hitFlash: 0
      });
    }

    s.tb = {
      cols, rows, tile, gw, gh, ox, oy,
      walls: wallSet,
      units: tbUnits,
      phase: "player", // player | ai
      turn: 1,
      ap: 4,
      maxAp: 4,
      selId: tbUnits[0].id,
      aiTimer: 0,
      aiAp: 4,
      tracers: []
    };
  }

  function tbSyncGrid(s) {
    if (!s.tb) return;
    const tb = s.tb, ar = s.arena;
    tb.tile = Math.max(28, Math.floor(Math.min(ar.w / tb.cols, ar.h / tb.rows)));
    tb.gw = tb.tile * tb.cols;
    tb.gh = tb.tile * tb.rows;
    tb.ox = Math.floor(ar.x + (ar.w - tb.gw) * 0.5);
    tb.oy = Math.floor(ar.y + (ar.h - tb.gh) * 0.5);
    for (const u of tb.units) {
      u.rx = tb.ox + (u.gx + 0.5) * tb.tile;
      u.ry = tb.oy + (u.gy + 0.5) * tb.tile;
    }
  }

  function tbUnitAt(tb, gx, gy) {
    return tb.units.find((u) => u.alive && u.gx === gx && u.gy === gy) || null;
  }

  function tbHasLOS(tb, x0, y0, x1, y1) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 3;
    if (steps <= 0) return true;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const gx = Math.round(x0 + (x1 - x0) * t);
      const gy = Math.round(y0 + (y1 - y0) * t);
      if ((gx !== x0 || gy !== y0) && (gx !== x1 || gy !== y1) && tb.walls.has(gx + "," + gy)) {
        return false;
      }
    }
    return true;
  }

  function tbHitChance(attacker, target) {
    const d = Math.hypot(attacker.gx - target.gx, attacker.gy - target.gy);
    const w = attacker.weapon;
    const excess = Math.max(0, d - w.opt);
    return Math.round(clamp(w.baseAcc - excess * w.falloff, 25, 96));
  }

  function tbFire(s, attacker, target, api) {
    const tb = s.tb;
    const acc = tbHitChance(attacker, target);
    const hit = Math.random() * 100 <= acc;
    const ax = tb.ox + (attacker.gx + 0.5) * tb.tile;
    const ay = tb.oy + (attacker.gy + 0.5) * tb.tile;
    const tx = tb.ox + (target.gx + 0.5) * tb.tile;
    const ty = tb.oy + (target.gy + 0.5) * tb.tile;
    tb.tracers.push({ x1: ax, y1: ay, x2: tx, y2: ty, color: attacker.team === TEAM_PLAYER ? s.playerColor : s.aiColor, life: 0.25, maxLife: 0.25 });
    if (api && api.audio) api.audio.playTick();
    if (hit) {
      target.hp -= attacker.weapon.damage;
      target.hitFlash = 1;
      spawnRing(s, tx, ty, attacker.team === TEAM_PLAYER ? "#facc15" : s.aiColor, 8);
      spawnFloat(s, tx, ty - 12, "-" + attacker.weapon.damage, "#facc15");
      if (target.hp <= 0) {
        target.alive = false;
        spawnRing(s, tx, ty, target.team === TEAM_PLAYER ? s.playerColor : s.aiColor, 14);
        if (api && api.audio) api.audio.playBoom();
        if (target.team === TEAM_AI) { s.playerScore++; s.savedCount++; }
        else s.aiScore++;
      }
    } else {
      spawnFloat(s, tx, ty - 12, "RATÉ !", "#cbd5e1");
    }
  }

  function updateTurnMode(dt, s, input, api) {
    const tb = s.tb;
    for (const u of tb.units) {
      if (!u.alive) continue;
      const tx = tb.ox + (u.gx + 0.5) * tb.tile;
      const ty = tb.oy + (u.gy + 0.5) * tb.tile;
      u.rx += (tx - u.rx) * Math.min(1, dt * 16);
      u.ry += (ty - u.ry) * Math.min(1, dt * 16);
      u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
    }
    for (let i = tb.tracers.length - 1; i >= 0; i--) {
      tb.tracers[i].life -= dt;
      if (tb.tracers[i].life <= 0) tb.tracers.splice(i, 1);
    }

    const pAlive = tb.units.filter((u) => u.team === TEAM_PLAYER && u.alive);
    const aAlive = tb.units.filter((u) => u.team === TEAM_AI && u.alive);
    if (aAlive.length === 0) { api.win(s.winMsg); return; }
    if (pAlive.length === 0) { api.fail(s.failMsg); return; }

    let sel = tb.units.find((u) => u.id === tb.selId && u.alive && u.team === TEAM_PLAYER);
    if (!sel) { sel = pAlive[0]; tb.selId = sel.id; }

    if (tb.phase === "player") {
      if (input.justDown) {
        // Check End Turn button in bottom bar
        const btn = s.endTurnBtn;
        if (btn && input.x >= btn.x && input.x <= btn.x + btn.w && input.y >= btn.y && input.y <= btn.y + btn.h) {
          tb.phase = "ai";
          tb.aiAp = 3;
          tb.aiTimer = 0.25;
          if (api.audio) api.audio.playTick();
          return;
        }
        const gx = Math.floor((input.x - tb.ox) / tb.tile);
        const gy = Math.floor((input.y - tb.oy) / tb.tile);
        if (gx >= 0 && gx < tb.cols && gy >= 0 && gy < tb.rows) {
          const hitU = tbUnitAt(tb, gx, gy);
          if (hitU && hitU.team === TEAM_PLAYER) {
            tb.selId = hitU.id;
            if (api.audio) api.audio.playTick();
          } else if (hitU && hitU.team === TEAM_AI && sel) {
            const d = Math.hypot(sel.gx - hitU.gx, sel.gy - hitU.gy);
            const cost = sel.weapon.cost;
            if (tb.ap >= cost && d <= sel.weapon.range + 0.35 && tbHasLOS(tb, sel.gx, sel.gy, hitU.gx, hitU.gy)) {
              tb.ap -= cost;
              tbFire(s, sel, hitU, api);
            } else {
              spawnFloat(s, hitU.rx, hitU.ry - 14, tb.ap < cost ? "PA INS." : "HORS PORTÉE", "#fb7185");
            }
          } else if (!hitU && !tb.walls.has(gx + "," + gy) && sel) {
            const mDist = Math.max(Math.abs(gx - sel.gx), Math.abs(gy - sel.gy));
            if (mDist === 1 && tb.ap >= 1) {
              sel.gx = gx; sel.gy = gy;
              tb.ap -= 1;
              if (api.audio) api.audio.playTick();
            } else if (mDist === 2 && tb.ap >= 2) {
              const mx = Math.round((sel.gx + gx) * 0.5), my = Math.round((sel.gy + gy) * 0.5);
              if (!tb.walls.has(mx + "," + my) && !tbUnitAt(tb, mx, my)) {
                sel.gx = gx; sel.gy = gy;
                tb.ap -= 2;
                if (api.audio) api.audio.playTick();
              }
            }
          }
          if (tb.ap <= 0) {
            tb.phase = "ai";
            tb.aiAp = 3;
            tb.aiTimer = 0.28;
          }
        }
      }
    } else {
      tb.aiTimer -= dt;
      if (tb.aiTimer <= 0) {
        if (tb.aiAp <= 0) {
          tb.phase = "player";
          tb.turn++;
          tb.ap = tb.maxAp;
          return;
        }
        // Pick an AI unit to shoot or advance
        let acted = false;
        for (const au of aAlive) {
          if (tb.aiAp < au.weapon.cost) continue;
          const target = pAlive.find((pu) => Math.hypot(au.gx - pu.gx, au.gy - pu.gy) <= au.weapon.range + 0.35 && tbHasLOS(tb, au.gx, au.gy, pu.gx, pu.gy));
          if (target) {
            tb.aiAp -= au.weapon.cost;
            tbFire(s, au, target, api);
            acted = true;
            break;
          }
        }
        if (!acted && tb.aiAp >= 1) {
          const au = aAlive[Math.floor(Math.random() * aAlive.length)];
          const nearestP = pAlive[0];
          const dirs = [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, 1]];
          let best = null, bestD = Infinity;
          for (const [dx, dy] of dirs) {
            const nx = au.gx + dx, ny = au.gy + dy;
            if (nx < 0 || nx >= tb.cols || ny < 0 || ny >= tb.rows) continue;
            if (tb.walls.has(nx + "," + ny) || tbUnitAt(tb, nx, ny)) continue;
            const d = Math.hypot(nx - nearestP.gx, ny - nearestP.gy);
            if (d < bestD) { bestD = d; best = { x: nx, y: ny }; }
          }
          if (best) { au.gx = best.x; au.gy = best.y; tb.aiAp -= 1; }
          else tb.aiAp = 0;
        }
        tb.aiTimer = 0.26;
      }
    }
  }

  // =========================================================================
  // TOWER MODE SUB-ENGINE (WAVES & HYBRID DUEL)
  // =========================================================================
  function initTowerMode(s) {
    s.turrets = [];
    s.shockwaves = [];
    s.selectedTurretType = "mg";
    s.dragTurret = null;
    s.baseHp = 160;
    s.baseMaxHp = 160;
    s.waveTimer = 0.5;
    s.waveNum = 0;
    s.aiTowerTimer = 1.6;
    const ar = s.arena;
    // Start with 1 player turret deployed so action is instant
    placeTurret(s, TEAM_PLAYER, "mg", ar.x + ar.w * 0.5, ar.y + ar.h * 0.72, true);
    if (s.objective === "duel") {
      placeTurret(s, TEAM_AI, "mg", ar.x + ar.w * 0.5, ar.y + ar.h * 0.28, true);
      placeTurret(s, TEAM_AI, "sniper", ar.x + ar.w * 0.26, ar.y + ar.h * 0.22, true);
    }
  }

  function placeTurret(s, team, typeId, x, y, instant) {
    const info = TURRET_TYPES[typeId] || TURRET_TYPES.mg;
    const ar = s.arena;
    const px = clamp(x, ar.x + 22, ar.x + ar.w - 22);
    const py = clamp(y, ar.y + 26, ar.y + ar.h - 32);
    const t = {
      id: s.nextId++,
      team,
      type: info.id,
      x: px, y: py,
      hp: info.hp, maxHp: info.hp,
      range: info.range, fireRate: info.fireRate,
      damage: info.damage, bulletSpeed: info.bulletSpeed,
      splash: info.splash, color: info.color,
      fireCd: 0.12,
      aim: team === TEAM_PLAYER ? -Math.PI * 0.5 : Math.PI * 0.5,
      redeploy: instant ? 0 : 0.25,
      hitFlash: 0, muzzle: 0, pop: 1.45
    };
    s.turrets.push(t);
    spawnRing(s, px, py, team === TEAM_PLAYER ? s.playerColor : s.aiColor, 8);
    return t;
  }

  function updateTowerMode(dt, s, input, api) {
    const ar = s.arena;
    const pTurrets = s.turrets.filter((t) => t.team === TEAM_PLAYER);
    const reserve = Math.max(0, s.maxTurrets - pTurrets.length);

    // Bottom turret-type selector buttons
    const deckY = ar.y + ar.h + 8;
    const types = ["mg", "sniper", "cannon"];
    const bw = Math.min(115, (ar.w - 20) / 3);
    const startX = ar.x + (ar.w - (bw * 3 + 16)) * 0.5;
    s.towerBtns = types.map((id, i) => ({ id, x: startX + i * (bw + 8), y: deckY, w: bw, h: 38 }));

    if (input.justDown) {
      let clickedBtn = false;
      for (const b of s.towerBtns) {
        if (input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h) {
          s.selectedTurretType = b.id;
          clickedBtn = true;
          if (api.audio) api.audio.playTick();
          break;
        }
      }
      if (!clickedBtn && input.y >= ar.y && input.y <= ar.y + ar.h) {
        let near = null, nearD2 = 34 * 34;
        for (const t of pTurrets) {
          const d2 = dist2(input.x, input.y, t.x, t.y);
          if (d2 < nearD2) { nearD2 = d2; near = t; }
        }
        if (near) {
          s.dragTurret = near;
          if (api.audio) api.audio.playTick();
        } else if (reserve > 0) {
          placeTurret(s, TEAM_PLAYER, s.selectedTurretType, input.x, input.y, false);
          if (api.audio) api.audio.playCoin();
        }
      }
    }
    if (input.justUp && s.dragTurret) {
      const t = s.dragTurret;
      const nx = clamp(input.x, ar.x + 22, ar.x + ar.w - 22);
      const ny = clamp(input.y, ar.y + 26, ar.y + ar.h - 32);
      if (dist(t.x, t.y, nx, ny) > 14) {
        s.trails.push({ fx: t.x, fy: t.y, tx: nx, ty: ny, t: 0, dur: 0.25, color: s.playerColor });
        t.x = nx; t.y = ny; t.redeploy = 0.25; t.pop = 1.45;
        spawnRing(s, nx, ny, s.playerColor, 7);
        if (api.audio) api.audio.playTick();
      }
      s.dragTurret = null;
    }

    // Spawn waves or duel soldiers
    s.waveTimer -= dt;
    if (s.waveTimer <= 0) {
      s.waveNum++;
      if (s.objective === "waves") {
        const count = Math.min(6, 2 + Math.floor(s.waveNum * 0.7));
        for (let k = 0; k < count; k++) {
          const px = randRange(ar.x + 28, ar.x + ar.w - 28);
          s.units.push(createUnit(s, TEAM_AI, { x: px, y: ar.y + 18 + randRange(0, 14) }, { hp: 58 + s.waveNum * 6, rad: 9.5 }));
        }
        s.waveTimer = Math.max(2.1, 3.3 - s.waveNum * 0.12);
      } else {
        for (let k = 0; k < 2; k++) {
          s.units.push(createUnit(s, TEAM_PLAYER, { x: randRange(ar.x + 40, ar.x + ar.w - 40), y: ar.y + ar.h - 24 }, { hp: 65, rad: 9 }));
          s.units.push(createUnit(s, TEAM_AI, { x: randRange(ar.x + 40, ar.x + ar.w - 40), y: ar.y + 24 }, { hp: 65, rad: 9 }));
        }
        s.waveTimer = 3.0;
      }
    }

    // AI turret management in duel
    if (s.objective === "duel") {
      s.aiTowerTimer -= dt;
      if (s.aiTowerTimer <= 0) {
        s.aiTowerTimer = 2.6;
        const aTurrets = s.turrets.filter((t) => t.team === TEAM_AI);
        if (aTurrets.length < s.maxTurrets - 1) {
          const tIds = ["mg", "sniper", "cannon"];
          placeTurret(s, TEAM_AI, tIds[Math.floor(Math.random() * 3)], randRange(ar.x + 50, ar.x + ar.w - 50), randRange(ar.y + 40, ar.y + ar.h * 0.45), false);
        }
      }
    }

    // Update turrets
    for (const t of s.turrets) {
      t.hitFlash = Math.max(0, t.hitFlash - dt * 5);
      t.muzzle = Math.max(0, t.muzzle - dt * 10);
      t.pop += (1 - t.pop) * Math.min(dt * 12, 1);
      if (t.redeploy > 0) { t.redeploy = Math.max(0, t.redeploy - dt); continue; }
      t.fireCd -= dt;
      let target = null, bestD2 = t.range * t.range;
      for (const u of s.units) {
        if (u.team === t.team) continue;
        const d2 = dist2(t.x, t.y, u.x, u.y);
        if (d2 < bestD2) { bestD2 = d2; target = u; }
      }
      if (!target) {
        for (const ot of s.turrets) {
          if (ot.team === t.team) continue;
          const d2 = dist2(t.x, t.y, ot.x, ot.y);
          if (d2 < bestD2) { bestD2 = d2; target = ot; }
        }
      }
      if (target) {
        const rot = stepAngle(t.aim, Math.atan2(target.y - t.y, target.x - t.x), 8.5, dt);
        t.aim = rot.angle;
        if (rot.aligned && t.fireCd <= 0) {
          t.fireCd = 1 / t.fireRate;
          t.muzzle = 1;
          const dx = Math.cos(t.aim), dy = Math.sin(t.aim);
          s.bullets.push({
            team: t.team, x: t.x + dx * 16, y: t.y + dy * 16,
            vx: dx * t.bulletSpeed, vy: dy * t.bulletSpeed,
            damage: t.damage, splash: t.splash,
            life: (t.range * 1.25) / t.bulletSpeed
          });
        }
      }
    }

    // Update mobile soldiers
    for (let i = s.units.length - 1; i >= 0; i--) {
      const u = s.units[i];
      u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
      u.muzzle = Math.max(0, u.muzzle - dt * 10);
      u.pop += (1 - u.pop) * Math.min(dt * 12, 1);
      u.walk += dt * 8;
      if (s.objective === "waves") {
        // March toward bottom dino base
        const gx = (ar.x + ar.w * 0.5 - u.x) * 0.25;
        const gy = 1;
        const gl = Math.hypot(gx, gy) || 1;
        u.x += (gx / gl) * 66 * dt;
        u.y += (gy / gl) * 66 * dt;
        u.aim = Math.atan2(gy, gx);
        if (u.y >= ar.y + ar.h - 20) {
          s.baseHp = Math.max(0, s.baseHp - 24);
          spawnRing(s, u.x, u.y, "#ef4444", 10);
          spawnFloat(s, u.x, u.y - 12, "-24 BASE", "#ef4444");
          if (api.audio) api.audio.playBoom();
          s.units.splice(i, 1);
          if (s.baseHp <= 0) { api.fail(s.failMsg); return; }
        }
      } else {
        // Duel: march toward center hill & shoot enemies
        const z = s.zones[0];
        let target = null, bestD2 = 110 * 110;
        for (const o of s.units) {
          if (o.team !== u.team) {
            const d2 = dist2(u.x, u.y, o.x, o.y);
            if (d2 < bestD2) { bestD2 = d2; target = o; }
          }
        }
        if (!target) {
          for (const t of s.turrets) {
            if (t.team !== u.team) {
              const d2 = dist2(u.x, u.y, t.x, t.y);
              if (d2 < bestD2) { bestD2 = d2; target = t; }
            }
          }
        }
        const tx = target ? target.x : z.x;
        const ty = target ? target.y : z.y;
        const d = dist(u.x, u.y, tx, ty);
        if (d > (target ? 72 : 24)) {
          u.x += ((tx - u.x) / d) * 62 * dt;
          u.y += ((ty - u.y) / d) * 62 * dt;
        }
        u.aim = Math.atan2(ty - u.y, tx - u.x);
        u.fireCd -= dt;
        if (target && u.fireCd <= 0) {
          u.fireCd = 0.72;
          u.muzzle = 1;
          s.bullets.push({
            team: u.team, x: u.x + Math.cos(u.aim) * 11, y: u.y + Math.sin(u.aim) * 11,
            vx: Math.cos(u.aim) * 350, vy: Math.sin(u.aim) * 350,
            damage: 11, splash: 0, life: 0.4
          });
        }
      }
    }

    // Bullets in tower mode
    for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
      const b = s.bullets[bi];
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      let hit = b.life <= 0 || b.x < ar.x || b.x > ar.x + ar.w || b.y < ar.y || b.y > ar.y + ar.h;
      if (!hit) {
        for (let ui = s.units.length - 1; ui >= 0; ui--) {
          const u = s.units[ui];
          if (u.team === b.team) continue;
          if (dist2(b.x, b.y, u.x, u.y) <= (u.rad + 5) * (u.rad + 5)) {
            applyTowerHit(s, b, u, ui, false, api);
            hit = true;
            break;
          }
        }
      }
      if (!hit) {
        for (let ti = s.turrets.length - 1; ti >= 0; ti--) {
          const t = s.turrets[ti];
          if (t.team === b.team) continue;
          if (dist2(b.x, b.y, t.x, t.y) <= 18 * 18) {
            applyTowerHit(s, b, t, ti, true, api);
            hit = true;
            break;
          }
        }
      }
      if (hit) s.bullets.splice(bi, 1);
    }

    for (let i = s.shockwaves.length - 1; i >= 0; i--) {
      const sw = s.shockwaves[i];
      sw.life -= dt;
      if (sw.life <= 0) s.shockwaves.splice(i, 1);
    }

    if (s.objective === "duel" && s.zones.length) {
      updateZonesScore(dt, s);
      if (s.playerScore >= s.targetScore) { s.savedCount = Math.max(2, s.savedCount); api.win(s.winMsg); return; }
      if (s.aiScore >= s.targetScore) { api.fail(s.failMsg); return; }
    }
  }

  function applyTowerHit(s, b, target, idx, isTurret, api) {
    if (b.splash > 0) {
      s.shockwaves.push({ x: b.x, y: b.y, r: b.splash, life: 0.28, maxLife: 0.28, color: "#fb923c" });
      for (let ui = s.units.length - 1; ui >= 0; ui--) {
        const u = s.units[ui];
        if (u.team === b.team) continue;
        if (dist2(b.x, b.y, u.x, u.y) <= b.splash * b.splash) {
          u.hp -= b.damage; u.hitFlash = 1;
          if (u.hp <= 0) {
            const dead = s.units.splice(ui, 1)[0];
            spawnRing(s, dead.x, dead.y, dead.team === TEAM_PLAYER ? s.playerColor : s.aiColor, 8);
            if (b.team === TEAM_PLAYER) { s.playerScore++; s.savedCount++; }
          }
        }
      }
      if (api && api.audio) api.audio.playBoom();
      return;
    }
    target.hp -= b.damage;
    target.hitFlash = 1;
    spawnRing(s, b.x, b.y, b.team === TEAM_PLAYER ? "#bae6fd" : "#fda4af", 3);
    if (target.hp <= 0) {
      if (isTurret) s.turrets.splice(idx, 1);
      else s.units.splice(idx, 1);
      spawnRing(s, target.x, target.y, target.team === TEAM_PLAYER ? s.playerColor : s.aiColor, 10);
      if (b.team === TEAM_PLAYER) {
        s.playerScore += isTurret ? 3 : 1;
        s.savedCount++;
      } else {
        s.aiScore += isTurret ? 3 : 1;
      }
    }
  }

  // =========================================================================
  // REAL-TIME ARENA (PICK / GLIDE / PATHFIND)
  // =========================================================================
  function updateZonesScore(dt, s) {
    if (s.objective === "koth" || s.objective === "duel") {
      const z = s.zones[0];
      if (!z) return;
      let pc = 0, ac = 0;
      const r2 = z.r * z.r;
      for (const u of s.units) {
        if (dist2(u.x, u.y, z.x, z.y) <= r2) { if (u.team === TEAM_PLAYER) pc++; else ac++; }
      }
      if (s.turrets) {
        for (const t of s.turrets) {
          if (dist2(t.x, t.y, z.x, z.y) <= r2) { if (t.team === TEAM_PLAYER) pc += 2; else ac += 2; }
        }
      }
      z.pCount = pc; z.aCount = ac;
      if (pc > ac) { z.owner = TEAM_PLAYER; s.playerScore += dt * (2.6 + 0.35 * (pc - ac)); }
      else if (ac > pc) { z.owner = TEAM_AI; s.aiScore += dt * (2.6 + 0.35 * (ac - pc)); }
      else z.owner = -1;
    } else if (s.objective === "domination") {
      for (const z of s.zones) {
        let pc = 0, ac = 0;
        const r2 = z.r * z.r;
        for (const u of s.units) {
          if (dist2(u.x, u.y, z.x, z.y) <= r2) { if (u.team === TEAM_PLAYER) pc++; else ac++; }
        }
        z.pCount = pc; z.aCount = ac;
        if (pc > ac) z.capture = clamp(z.capture + dt * 0.72 * (pc - ac), -1, 1);
        else if (ac > pc) z.capture = clamp(z.capture - dt * 0.72 * (ac - pc), -1, 1);
        if (z.capture >= 0.99) z.owner = TEAM_PLAYER;
        else if (z.capture <= -0.99) z.owner = TEAM_AI;
        if (z.owner === TEAM_PLAYER) s.playerScore += dt * 1.9;
        else if (z.owner === TEAM_AI) s.aiScore += dt * 1.9;
      }
    }
  }

  function updateRealtime(dt, s, input, api) {
    const ar = s.arena;
    // Handle mode-specific input
    let simScale = 1.0;

    if (s.mode === "pick") {
      if (s.fullPulse > 0) s.fullPulse = Math.max(0, s.fullPulse - dt);
      if (input.justDown && input.y >= ar.y && input.y <= ar.y + ar.h) {
        let hitIdx = -1, bestD2 = 46 * 46;
        for (let i = 0; i < s.units.length; i++) {
          const u = s.units[i];
          if (u.team !== TEAM_PLAYER) continue;
          const d2 = dist2(input.x, input.y, u.x, u.y);
          if (d2 <= bestD2) { bestD2 = d2; hitIdx = i; }
        }
        if (hitIdx !== -1) {
          if (s.handUnits.length < s.handCapacity) {
            s.pickMode = 1;
            absorbUnit(s, hitIdx, input.x, input.y, api);
          } else {
            s.pickMode = 0;
            s.fullPulse = 0.4;
            spawnFloat(s, input.x, input.y - 22, "MAIN PLEINE !", "#facc15");
          }
        } else if (s.handUnits.length > 0) {
          s.pickMode = 2;
          dropUnit(s, input.x, input.y, api);
          s.dropTimer = 0.12;
          s.lastDrop = { x: input.x, y: input.y };
        }
      }
      if (input.down && s.pickMode === 1) {
        while (s.handUnits.length < s.handCapacity) {
          let hitIdx = -1, bestD2 = 58 * 58;
          for (let i = 0; i < s.units.length; i++) {
            const u = s.units[i];
            if (u.team !== TEAM_PLAYER) continue;
            const d2 = dist2(input.x, input.y, u.x, u.y);
            if (d2 <= bestD2) { bestD2 = d2; hitIdx = i; }
          }
          if (hitIdx === -1) break;
          absorbUnit(s, hitIdx, input.x, input.y, api);
        }
      } else if (input.down && s.pickMode === 2) {
        if (!s.handUnits.length) s.pickMode = 0;
        else {
          s.dropTimer -= dt;
          if (s.dropTimer <= 0 || dist(input.x, input.y, s.lastDrop.x, s.lastDrop.y) >= 32) {
            dropUnit(s, input.x, input.y, api);
            s.dropTimer = 0.12;
            s.lastDrop = { x: input.x, y: input.y };
          }
        }
      }
      if (input.justUp) s.pickMode = 0;
    } else if (s.mode === "glide") {
      if (input.justDown && input.y >= ar.y && input.y <= ar.y + ar.h) {
        s.glideDrawingIds = [];
        s.glidePathDraft = [];
        for (const u of s.units) {
          if (u.team !== TEAM_PLAYER) continue;
          if (dist2(input.x, input.y, u.x, u.y) <= 56 * 56) s.glideDrawingIds.push(u.id);
        }
        if (!s.glideDrawingIds.length) {
          let best = null, bestD2 = 105 * 105;
          for (const u of s.units) {
            if (u.team !== TEAM_PLAYER) continue;
            const d2 = dist2(input.x, input.y, u.x, u.y);
            if (d2 < bestD2) { bestD2 = d2; best = u; }
          }
          if (best) s.glideDrawingIds.push(best.id);
        }
        if (s.glideDrawingIds.length) {
          s.glidePathDraft.push(pushOutOfObstacles(s, input.x, input.y, s.unitRad + 2));
          if (api.audio) api.audio.playTick();
        }
      }
      if (input.down && s.glideDrawingIds.length) {
        simScale = 0.14; // Tactical slow-motion while drawing arrows!
        const cp = pushOutOfObstacles(s, input.x, input.y, s.unitRad + 2);
        const last = s.glidePathDraft[s.glidePathDraft.length - 1];
        if (!last || dist(last.x, last.y, cp.x, cp.y) >= 18) {
          s.glidePathDraft.push(cp);
          assignGlidePath(s);
        }
      }
      if (input.justUp && s.glideDrawingIds.length) {
        assignGlidePath(s);
        s.glideDrawingIds = [];
        s.glidePathDraft = [];
        if (api.audio) api.audio.playCoin();
      }
    } else if (s.mode === "pathfind") {
      const deckY = ar.y + ar.h + 8;
      s.pfBtns = [
        { id: "all", label: "TOUS", x: ar.x + 6, y: deckY, w: Math.min(110, ar.w * 0.34), h: 36 },
        { id: "rally", label: "ASSAUT CENTRE", x: ar.x + Math.min(110, ar.w * 0.34) + 16, y: deckY, w: Math.min(160, ar.w * 0.46), h: 36 }
      ];
      if (input.justDown) {
        let hitBtn = false;
        for (const b of s.pfBtns) {
          if (input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h) {
            hitBtn = true;
            if (b.id === "all") {
              for (const u of s.units) if (u.team === TEAM_PLAYER) u.selected = true;
              if (api.audio) api.audio.playTick();
            } else if (b.id === "rally") {
              const cx = ar.x + ar.w * 0.5, cy = ar.y + ar.h * 0.46;
              for (const u of s.units) if (u.team === TEAM_PLAYER) { u.selected = true; u.order = { x: cx + randRange(-26, 26), y: cy + randRange(-26, 26) }; }
              s.beacons.push({ x: cx, y: cy, life: 0.7, maxLife: 0.7 });
              if (api.audio) api.audio.playCoin();
            }
            break;
          }
        }
        if (!hitBtn && input.y >= ar.y && input.y <= ar.y + ar.h) {
          s.pfDragging = true;
          s.pfDragStart = { x: input.x, y: input.y };
          s.pfDragCur = { x: input.x, y: input.y };
        }
      }
      if (input.down && s.pfDragging) {
        s.pfDragCur = { x: input.x, y: input.y };
      }
      if (input.justUp && s.pfDragging) {
        s.pfDragging = false;
        const dragD = dist(s.pfDragStart.x, s.pfDragStart.y, s.pfDragCur.x, s.pfDragCur.y);
        if (dragD >= 16) {
          const x0 = Math.min(s.pfDragStart.x, s.pfDragCur.x), x1 = Math.max(s.pfDragStart.x, s.pfDragCur.x);
          const y0 = Math.min(s.pfDragStart.y, s.pfDragCur.y), y1 = Math.max(s.pfDragStart.y, s.pfDragCur.y);
          let count = 0;
          for (const u of s.units) {
            if (u.team !== TEAM_PLAYER) continue;
            u.selected = (u.x >= x0 && u.x <= x1 && u.y >= y0 && u.y <= y1);
            if (u.selected) count++;
          }
          if (count > 0 && api.audio) api.audio.playTick();
        } else {
          // Tap to order! If none selected, auto-select all friendly dinos
          let selList = s.units.filter((u) => u.team === TEAM_PLAYER && u.selected);
          if (!selList.length) {
            for (const u of s.units) if (u.team === TEAM_PLAYER) u.selected = true;
            selList = s.units.filter((u) => u.team === TEAM_PLAYER);
          }
          const dest = pushOutOfObstacles(s, input.x, input.y, s.unitRad + 4);
          selList.forEach((u, idx) => {
            const ang = (Math.PI * 2 * idx) / Math.max(1, selList.length);
            const r = selList.length > 1 ? 16 + (idx % 2) * 10 : 0;
            u.order = pushOutOfObstacles(s, dest.x + Math.cos(ang) * r, dest.y + Math.sin(ang) * r, s.unitRad + 2);
          });
          s.beacons.push({ x: dest.x, y: dest.y, life: 0.75, maxLife: 0.75 });
          if (api.audio) api.audio.playCoin();
        }
      }
      for (let i = s.beacons.length - 1; i >= 0; i--) {
        s.beacons[i].life -= dt;
        if (s.beacons[i].life <= 0) s.beacons.splice(i, 1);
      }
    }

    const sdt = dt * simScale;

    // AI Commander action
    s.aiActionTimer -= sdt;
    if (s.aiActionTimer <= 0) {
      s.aiActionTimer = randRange(1.5, 2.3);
      const aiList = s.units.filter((u) => u.team === TEAM_AI);
      if (aiList.length) {
        const tgt = chooseAiObjectivePoint(s);
        aiList.sort((a, b) => dist2(b.x, b.y, tgt.x, tgt.y) - dist2(a.x, a.y, tgt.x, tgt.y));
        const batch = Math.min(3, aiList.length);
        for (let k = 0; k < batch; k++) {
          const u = aiList[k];
          const p = pushOutOfObstacles(s, tgt.x + randRange(-26, 26), tgt.y + randRange(-26, 26), s.unitRad + 2);
          if (s.mode === "pick") {
            s.trails.push({ fx: u.x, fy: u.y, tx: p.x, ty: p.y, t: 0, dur: 0.24, color: s.aiColor });
            u.x = p.x; u.y = p.y; u.pop = 1.4;
          } else {
            u.glidePath = [p];
          }
        }
      }
    }

    // Respawn queue
    for (let i = s.respawnQueue.length - 1; i >= 0; i--) {
      s.respawnQueue[i].t -= sdt;
      if (s.respawnQueue[i].t <= 0) {
        const team = s.respawnQueue[i].team;
        const pos = getBaseSpawn(s, team, -1, 1, s.unitRad);
        s.units.push(createUnit(s, team, pos));
        spawnRing(s, pos.x, pos.y, team === TEAM_PLAYER ? s.playerColor : s.aiColor, 6);
        s.respawnQueue.splice(i, 1);
      }
    }

    // Units movement + auto-firing
    const n = s.units.length;
    for (let i = 0; i < n; i++) {
      const u = s.units[i];
      u.hitFlash = Math.max(0, u.hitFlash - dt * 5);
      u.muzzle = Math.max(0, u.muzzle - dt * 10);
      u.pop += (1 - u.pop) * Math.min(dt * 12, 1);

      let nearest = null, nearestD2 = Infinity;
      let visTarget = null, visD2 = Infinity;
      let sx = 0, sy = 0;
      const sepR = u.rad * 2.35;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const o = s.units[j];
        const dx = u.x - o.x, dy = u.y - o.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < sepR * sepR && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const f = (sepR - d) * 3.8;
          sx += (dx / d) * f;
          sy += (dy / d) * f;
        }
        if (o.team !== u.team) {
          if (d2 < nearestD2) { nearestD2 = d2; nearest = o; }
          if (d2 <= s.shootRange * s.shootRange && d2 < visD2 && hasLOS(s, u.x, u.y, o.x, o.y)) {
            visD2 = d2; visTarget = o;
          }
        }
      }

      const gRaw = computeUnitGoal(s, u, visTarget || nearest, visTarget ? visD2 : nearestD2);
      const g = steerObstacles(s, u, gRaw.x, gRaw.y, u.rad);
      let dvx = g.x * s.unitSpeed + sx;
      let dvy = g.y * s.unitSpeed + sy;
      const dl = Math.hypot(dvx, dvy);
      if (dl > s.unitSpeed * 1.4) {
        dvx = (dvx / dl) * s.unitSpeed * 1.4;
        dvy = (dvy / dl) * s.unitSpeed * 1.4;
      }
      const blend = Math.min(sdt * 8, 1);
      u.vx += (dvx - u.vx) * blend;
      u.vy += (dvy - u.vy) * blend;
      const np = pushOutOfObstacles(s, u.x + u.vx * sdt, u.y + u.vy * sdt, u.rad);
      u.x = np.x; u.y = np.y;
      const spd = Math.hypot(u.vx, u.vy);
      if (spd > 8) u.walk += sdt * (6 + spd * 0.09);

      u.fireCd -= sdt;
      if (visTarget && visD2 <= s.shootRange * s.shootRange) {
        const rot = stepAngle(u.aim, Math.atan2(visTarget.y - u.y, visTarget.x - u.x), 8.5, sdt);
        u.aim = rot.angle;
        if (rot.aligned && u.fireCd <= 0) {
          u.fireCd = (1 / s.fireRate) * randRange(0.85, 1.15);
          u.muzzle = 1;
          const ang = u.aim + randRange(-0.07, 0.07);
          s.bullets.push({
            team: u.team,
            x: u.x + Math.cos(ang) * (u.rad + 4),
            y: u.y + Math.sin(ang) * (u.rad + 4),
            vx: Math.cos(ang) * BULLET_SPEED,
            vy: Math.sin(ang) * BULLET_SPEED,
            damage: s.bulletDamage,
            life: (s.shootRange * 1.3) / BULLET_SPEED
          });
        }
      } else if (spd > 10) {
        u.aim = stepAngle(u.aim, Math.atan2(u.vy, u.vx), 7, sdt).angle;
      }
    }

    // Bullets
    for (let bi = s.bullets.length - 1; bi >= 0; bi--) {
      const b = s.bullets[bi];
      const px = b.x, py = b.y;
      b.x += b.vx * sdt; b.y += b.vy * sdt; b.life -= sdt;
      let hit = b.life <= 0 || b.x < ar.x || b.x > ar.x + ar.w || b.y < ar.y || b.y > ar.y + ar.h;
      if (!hit && !hasLOS(s, px, py, b.x, b.y)) {
        spawnRing(s, px, py, "#cbd5e1", 3);
        hit = true;
      }
      if (!hit) {
        for (let ui = s.units.length - 1; ui >= 0; ui--) {
          const u = s.units[ui];
          if (u.team === b.team) continue;
          if (dist2(b.x, b.y, u.x, u.y) <= (u.rad + 4.5) * (u.rad + 4.5)) {
            u.hp -= b.damage;
            u.hitFlash = 1;
            spawnRing(s, b.x, b.y, b.team === TEAM_PLAYER ? "#bae6fd" : "#fda4af", 3);
            if (u.hp <= 0) {
              const dead = s.units.splice(ui, 1)[0];
              spawnRing(s, dead.x, dead.y, dead.team === TEAM_PLAYER ? s.playerColor : s.aiColor, 10);
              if (b.team === TEAM_PLAYER) {
                s.playerKills++;
                if (s.objective === "elimination") { s.playerScore++; spawnFloat(s, dead.x, dead.y, "+1", s.playerColor); }
              } else {
                s.aiKills++;
                if (s.objective === "elimination") { s.aiScore++; }
              }
              if (s.respawnEnabled) s.respawnQueue.push({ team: dead.team, t: 3.4 });
            }
            hit = true;
            break;
          }
        }
      }
      if (hit) s.bullets.splice(bi, 1);
    }

    // Objectives update
    if (s.objective === "koth" || s.objective === "domination") {
      updateZonesScore(sdt, s);
      if (s.playerScore >= s.targetScore) { s.savedCount = Math.max(2, Math.round(s.playerKills * 0.4 + 2)); api.win(s.winMsg); return; }
      if (s.aiScore >= s.targetScore) { api.fail(s.failMsg); return; }
    } else if (s.objective === "escort") {
      let pc = 0, ac = 0;
      for (const u of s.units) {
        if (dist2(u.x, u.y, s.payloadPos.x, s.payloadPos.y) <= 74 * 74) {
          if (u.team === TEAM_PLAYER) pc++; else ac++;
        }
      }
      if (pc !== ac) {
        s.payloadProgress = clamp(s.payloadProgress + clamp((pc - ac) * 0.032, -0.14, 0.14) * sdt, 0, 1);
        s.payloadPos = payloadPos(ar, s.payloadProgress);
      }
      s.playerScore = Math.round(s.payloadProgress * 100);
      s.aiScore = Math.round((1 - s.payloadProgress) * 100);
      if (s.payloadProgress >= 0.85) { s.savedCount = 3; api.win(s.winMsg); return; }
      if (s.payloadProgress <= 0.15) { api.fail(s.failMsg); return; }
    } else if (s.objective === "coin_rush") {
      s.starTimer -= sdt;
      if (s.starTimer <= 0 && s.stars.length < 5) { spawnStar(s); s.starTimer = 1.4; }
      for (let si = s.stars.length - 1; si >= 0; si--) {
        const st = s.stars[si];
        let by = -1;
        for (const u of s.units) {
          if (dist2(u.x, u.y, st.x, st.y) <= 26 * 26) { by = u.team; break; }
        }
        if (by !== -1) {
          if (by === TEAM_PLAYER) { s.playerScore++; s.savedCount++; spawnFloat(s, st.x, st.y, "+1 ★", "#facc15"); if (api.audio) api.audio.playCoin(); }
          else { s.aiScore++; spawnFloat(s, st.x, st.y, "+1 ★", s.aiColor); }
          spawnRing(s, st.x, st.y, "#facc15", 9);
          s.stars.splice(si, 1);
        }
      }
      if (s.playerScore >= s.targetScore) { api.win(s.winMsg); return; }
      if (s.aiScore >= s.targetScore) { api.fail(s.failMsg); return; }
    } else if (s.objective === "elimination") {
      const aAlive = s.units.filter((u) => u.team === TEAM_AI).length;
      const pAlive = s.units.filter((u) => u.team === TEAM_PLAYER).length + s.handUnits.length;
      if (aAlive === 0) { s.savedCount = Math.max(2, pAlive); api.win(s.winMsg); return; }
      if (pAlive === 0) { api.fail(s.failMsg); return; }
    }
  }

  function absorbUnit(s, idx, tx, ty, api) {
    const u = s.units.splice(idx, 1)[0];
    s.handUnits.push(u);
    s.trails.push({ fx: u.x, fy: u.y, tx, ty, t: 0, dur: 0.16, color: s.playerColor });
    spawnRing(s, u.x, u.y, s.playerColor, 5);
    if (api && api.audio) api.audio.playTick();
  }

  function dropUnit(s, x, y, api) {
    if (!s.handUnits.length) return;
    const u = s.handUnits.pop();
    const p = pushOutOfObstacles(s, x + randRange(-8, 8), y + randRange(-8, 8), s.unitRad + 2);
    u.x = p.x; u.y = p.y; u.vx = 0; u.vy = 0; u.pop = 1.5; u.fireCd = Math.min(u.fireCd, 0.18);
    s.units.push(u);
    spawnRing(s, u.x, u.y, "#bae6fd", 7);
    if (api && api.audio) api.audio.playCoin();
  }

  function assignGlidePath(s) {
    if (!s.glideDrawingIds.length || s.glidePathDraft.length < 2) return;
    const count = s.glideDrawingIds.length;
    for (let k = 0; k < count; k++) {
      const u = s.units.find((un) => un.id === s.glideDrawingIds[k]);
      if (!u) continue;
      const ang = (Math.PI * 2 * k) / Math.max(1, count);
      const offX = count > 1 ? Math.cos(ang) * 20 : 0;
      const offY = count > 1 ? Math.sin(ang) * 20 : 0;
      const path = [];
      for (let pi = 1; pi < s.glidePathDraft.length; pi++) {
        const pt = s.glidePathDraft[pi];
        const isLast = pi === s.glidePathDraft.length - 1;
        path.push(pushOutOfObstacles(s, pt.x + (isLast ? offX : 0), pt.y + (isLast ? offY : 0), s.unitRad + 2));
      }
      u.glidePath = path;
    }
  }

  function chooseAiObjectivePoint(s) {
    const ar = s.arena;
    if (s.objective === "koth" && s.zones.length) return { x: s.zones[0].x, y: s.zones[0].y };
    if (s.objective === "domination" && s.zones.length) {
      const cands = s.zones.filter((z) => z.owner !== TEAM_AI);
      const z = (cands.length ? cands : s.zones)[Math.floor(Math.random() * (cands.length || s.zones.length))];
      return { x: z.x, y: z.y };
    }
    if (s.objective === "escort") return { x: s.payloadPos.x, y: s.payloadPos.y };
    if (s.objective === "coin_rush" && s.stars.length) {
      const st = s.stars[Math.floor(Math.random() * s.stars.length)];
      return { x: st.x, y: st.y };
    }
    const pUnits = s.units.filter((u) => u.team === TEAM_PLAYER);
    if (pUnits.length) {
      const pu = pUnits[Math.floor(Math.random() * pUnits.length)];
      return { x: pu.x, y: pu.y };
    }
    return { x: ar.x + ar.w * 0.5, y: ar.y + ar.h * 0.5 };
  }

  function computeUnitGoal(s, u, enemy, enemyD2) {
    if (u.glidePath && u.glidePath.length) {
      const wp = u.glidePath[0];
      const dx = wp.x - u.x, dy = wp.y - u.y, d = Math.hypot(dx, dy);
      if (d <= 16) { u.glidePath.shift(); }
      else return { x: (dx / d) * 1.25, y: (dy / d) * 1.25 };
    }
    if (u.order) {
      const dx = u.order.x - u.x, dy = u.order.y - u.y, d = Math.hypot(dx, dy);
      if (d <= 16) u.order = null;
      else return { x: (dx / d) * 1.2, y: (dy / d) * 1.2 };
    }
    const comfort = s.shootRange * 0.72;
    if (enemy && enemyD2 < comfort * comfort && s.objective !== "coin_rush") return { x: 0, y: 0 };
    if (s.objective === "koth" && s.zones.length) {
      const z = s.zones[0], dx = z.x - u.x, dy = z.y - u.y, d = Math.hypot(dx, dy);
      if (d > z.r * 0.72) return { x: (dx / d) * 0.7, y: (dy / d) * 0.7 };
    } else if (s.objective === "domination" && s.zones.length) {
      let bestZ = s.zones[0], bestW = Infinity;
      for (const z of s.zones) {
        const w = dist(u.x, u.y, z.x, z.y) * (z.owner === u.team ? 1.5 : 0.75);
        if (w < bestW) { bestW = w; bestZ = z; }
      }
      const dx = bestZ.x - u.x, dy = bestZ.y - u.y, d = Math.hypot(dx, dy);
      if (d > bestZ.r * 0.65) return { x: (dx / d) * 0.68, y: (dy / d) * 0.68 };
    } else if (s.objective === "escort") {
      const dx = s.payloadPos.x - u.x, dy = s.payloadPos.y - u.y, d = Math.hypot(dx, dy);
      if (d > 52) return { x: (dx / d) * 0.75, y: (dy / d) * 0.75 };
    } else if (s.objective === "coin_rush" && s.stars.length) {
      let near = s.stars[0], nearD2 = Infinity;
      for (const st of s.stars) {
        const d2 = dist2(u.x, u.y, st.x, st.y);
        if (d2 < nearD2) { nearD2 = d2; near = st; }
      }
      const d = Math.sqrt(nearD2) || 1;
      return { x: ((near.x - u.x) / d) * 0.95, y: ((near.y - u.y) / d) * 0.95 };
    }
    if (enemy) {
      const dx = enemy.x - u.x, dy = enemy.y - u.y, d = Math.hypot(dx, dy) || 1;
      return { x: (dx / d) * 0.6, y: (dy / d) * 0.6 };
    }
    return { x: 0, y: 0 };
  }

  // =========================================================================
  // RENDERING (NORMAL VISUAL MODE)
  // =========================================================================
  function drawStarShape(ctx, cx, cy, rOut, rIn, color) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI * 0.5 + (i * Math.PI) / 5;
      const r = i % 2 === 0 ? rOut : rIn;
      const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawUnit(ctx, u, s) {
    const col = u.team === TEAM_PLAYER ? s.playerColor : s.aiColor;
    const dark = u.team === TEAM_PLAYER ? "#0c4a6e" : "#881337";
    const r = u.rad;
    const bob = Math.sin(u.walk) * 1.4;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    ctx.scale(u.pop || 1, u.pop || 1);

    // Selection ring (pathfind)
    if (u.selected) {
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2); ctx.stroke();
    }

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(0, r * 0.72, r * 0.9, r * 0.42, 0, 0, Math.PI * 2); ctx.fill();

    // Gun barrel
    ctx.save();
    ctx.rotate(u.aim);
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(r * 0.2, -2.6, r * 0.95, 5.2);
    if (u.muzzle > 0.2) {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath(); ctx.arc(r * 1.25, 0, 4.5 * u.muzzle, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();

    // Body (Dino blue vs Alien red)
    ctx.fillStyle = u.hitFlash > 0.25 ? "#ffffff" : col;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Cute dino crest (blue) or alien visor (red)
    if (u.team === TEAM_PLAYER) {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.moveTo(-4, -r + 1); ctx.lineTo(0, -r - 5); ctx.lineTo(4, -r + 1);
      ctx.closePath(); ctx.fill();
    } else {
      ctx.fillStyle = "#1e1b4b";
      ctx.fillRect(-r * 0.45, -3, r * 0.9, 4.5);
    }

    // Eyes
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(-3, -1, 2.2, 0, Math.PI * 2); ctx.arc(3, -1, 2.2, 0, Math.PI * 2); ctx.fill();

    // HP bar if damaged
    if (u.hp < u.maxHp) {
      const bw = r * 2.1;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.fillRect(-bw * 0.5, -r - 9, bw, 3.5);
      ctx.fillStyle = u.team === TEAM_PLAYER ? "#4ade80" : "#fb7185";
      ctx.fillRect(-bw * 0.5, -r - 9, bw * clamp(u.hp / u.maxHp, 0, 1), 3.5);
    }
    ctx.restore();
  }

  function drawMicro(ctx, s, api) {
    const W = api.W || s.W, H = api.H || s.H;
    const ar = s.arena;

    // Background
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(1, "#1e293b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Top compact tactical scoreboard (just below safeTop)
    const sbY = ar.y - 32;
    ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(ar.x, sbY, ar.w, 28, 10); ctx.fill(); ctx.stroke();

    ctx.font = "900 13px Fredoka, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = s.playerColor;
    const pTxt = s.objective === "waves" ? ("BASE " + Math.round(s.baseHp) + " PV") : ("DINOS " + Math.round(s.playerScore));
    ctx.fillText(pTxt, ar.x + 12, sbY + 19);

    ctx.textAlign = "center";
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(s.modeLabel, ar.x + ar.w * 0.5, sbY + 19);

    ctx.textAlign = "right";
    ctx.fillStyle = s.aiColor;
    const aTxt = s.objective === "waves" ? ("KO " + Math.round(s.playerScore)) : ("ALIENS " + Math.round(s.aiScore));
    ctx.fillText(aTxt, ar.x + ar.w - 12, sbY + 19);

    // Turn-based mode has its own grid rendering
    if (s.mode === "turn") {
      drawTurnMode(ctx, s);
      drawVfx(ctx, s);
      return;
    }

    // Arena floor
    ctx.fillStyle = s.bgColor || "#1a2436";
    ctx.fillRect(ar.x, ar.y, ar.w, ar.h);

    // Base bands
    ctx.fillStyle = "rgba(251, 113, 133, 0.12)";
    ctx.fillRect(ar.x, ar.y, ar.w, 36);
    ctx.fillStyle = "rgba(56, 189, 248, 0.12)";
    ctx.fillRect(ar.x, ar.y + ar.h - 36, ar.w, 36);

    // Subtle tactical grid
    ctx.strokeStyle = "rgba(148, 163, 184, 0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let gx = ar.x + 40; gx < ar.x + ar.w; gx += 40) { ctx.moveTo(gx, ar.y); ctx.lineTo(gx, ar.y + ar.h); }
    for (let gy = ar.y + 40; gy < ar.y + ar.h; gy += 40) { ctx.moveTo(ar.x, gy); ctx.lineTo(ar.x + ar.w, gy); }
    ctx.stroke();

    // Arena border
    ctx.strokeStyle = "rgba(148, 163, 184, 0.5)";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ar.x, ar.y, ar.w, ar.h);

    // Objectives
    if (s.objective === "koth" || s.objective === "domination" || s.objective === "duel") {
      for (const z of s.zones) {
        const col = z.owner === TEAM_PLAYER ? "56, 189, 248" : z.owner === TEAM_AI ? "251, 113, 133" : "203, 213, 225";
        ctx.fillStyle = `rgba(${col}, 0.16)`;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = `rgba(${col}, 0.85)`;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke();
        if (s.objective === "domination" && Math.abs(z.capture) > 0.02) {
          ctx.strokeStyle = z.capture > 0 ? s.playerColor : s.aiColor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(z.x, z.y, z.r - 5, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.abs(z.capture));
          ctx.stroke();
        }
        ctx.fillStyle = "rgba(255,255,255,0.9)";
        ctx.font = "900 12px Fredoka, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`${z.label} ${z.pCount}-${z.aCount}`, z.x, z.y + 4);
      }
    } else if (s.objective === "escort") {
      const pTop = payloadPos(ar, 1), pBot = payloadPos(ar, 0);
      ctx.strokeStyle = "rgba(255,255,255,0.2)"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(pBot.x, pBot.y); ctx.lineTo(pTop.x, pTop.y); ctx.stroke();
      ctx.fillStyle = "rgba(56,189,248,0.12)"; ctx.strokeStyle = "rgba(56,189,248,0.45)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(s.payloadPos.x, s.payloadPos.y, 74, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#facc15"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(s.payloadPos.x - 22, s.payloadPos.y - 15, 44, 30, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "900 12px Fredoka, system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(Math.round(s.payloadProgress * 100) + "%", s.payloadPos.x, s.payloadPos.y + 4);
    } else if (s.objective === "coin_rush") {
      for (const st of s.stars) {
        const pulse = 1 + 0.14 * Math.sin(s.time * 5 + st.phase);
        ctx.fillStyle = "rgba(250, 204, 21, 0.2)";
        ctx.beginPath(); ctx.arc(st.x, st.y, 16 * pulse, 0, Math.PI * 2); ctx.fill();
        drawStarShape(ctx, st.x, st.y, 11.5 * pulse, 5.2 * pulse, "#facc15");
      }
    } else if (s.objective === "waves") {
      const ratio = clamp(s.baseHp / s.baseMaxHp, 0, 1);
      ctx.fillStyle = "rgba(56, 189, 248, 0.22)";
      ctx.fillRect(ar.x + 8, ar.y + ar.h - 24, ar.w - 16, 18);
      ctx.fillStyle = ratio > 0.4 ? "#4ade80" : "#ef4444";
      ctx.fillRect(ar.x + 8, ar.y + ar.h - 24, (ar.w - 16) * ratio, 18);
      ctx.fillStyle = "#0f172a"; ctx.font = "900 11px Fredoka, system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("BASE DINO", ar.x + ar.w * 0.5, ar.y + ar.h - 11);
    }

    // Walls
    for (const w of s.walls) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(w.x + 3, w.y + 4, w.w, w.h);
      ctx.fillStyle = s.wallColor || "#475569";
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Organic Canyon Rocks
    for (const rk of s.rocks) {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.beginPath();
      rk.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x + 4, p.y + 5) : ctx.lineTo(p.x + 4, p.y + 5));
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 2;
      ctx.beginPath();
      rk.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Glide arrows
    if (s.mode === "glide") {
      if (s.glideDrawingIds.length) {
        ctx.strokeStyle = "rgba(250, 204, 21, 0.7)";
        ctx.lineWidth = 3;
        ctx.strokeRect(ar.x + 2, ar.y + 2, ar.w - 4, ar.h - 4);
      }
      for (const u of s.units) {
        if (u.team !== TEAM_PLAYER || !u.glidePath || !u.glidePath.length) continue;
        ctx.strokeStyle = "rgba(56, 189, 248, 0.88)";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        for (const wp of u.glidePath) ctx.lineTo(wp.x, wp.y);
        ctx.stroke();
        const last = u.glidePath[u.glidePath.length - 1];
        ctx.fillStyle = "#facc15";
        ctx.beginPath(); ctx.arc(last.x, last.y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Pathfind beacons & drag box
    if (s.mode === "pathfind") {
      for (const bc of s.beacons) {
        const a = clamp(bc.life / bc.maxLife, 0, 1);
        ctx.strokeStyle = `rgba(250, 204, 21, ${a})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(bc.x, bc.y, 12 + (1 - a) * 20, 0, Math.PI * 2); ctx.stroke();
      }
      if (s.pfDragging) {
        const x0 = Math.min(s.pfDragStart.x, s.pfDragCur.x), y0 = Math.min(s.pfDragStart.y, s.pfDragCur.y);
        const rw = Math.abs(s.pfDragCur.x - s.pfDragStart.x), rh = Math.abs(s.pfDragCur.y - s.pfDragStart.y);
        if (rw > 8 || rh > 8) {
          ctx.fillStyle = "rgba(56, 189, 248, 0.16)";
          ctx.strokeStyle = "#38bdf8"; ctx.lineWidth = 2;
          ctx.fillRect(x0, y0, rw, rh); ctx.strokeRect(x0, y0, rw, rh);
        }
      }
    }

    // Trails
    for (const tr of s.trails) {
      const a = 1 - clamp(tr.t / tr.dur, 0, 1);
      ctx.strokeStyle = tr.color;
      ctx.globalAlpha = a * 0.7;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(tr.fx, tr.fy); ctx.lineTo(tr.tx, tr.ty); ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Turrets (tower mode)
    if (s.turrets) {
      for (const t of s.turrets) {
        ctx.save();
        ctx.translate(t.x, t.y);
        if (s.dragTurret === t) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.35)"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(0, 0, t.range, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = "#0f172a";
        ctx.strokeStyle = t.team === TEAM_PLAYER ? s.playerColor : s.aiColor;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.save();
        ctx.rotate(t.aim);
        ctx.fillStyle = t.color;
        ctx.fillRect(0, -4, 18, 8);
        ctx.restore();
        ctx.fillStyle = t.hitFlash > 0.2 ? "#fff" : t.color;
        ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
        if (t.hp < t.maxHp) {
          ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(-14, -22, 28, 3.5);
          ctx.fillStyle = "#4ade80"; ctx.fillRect(-14, -22, 28 * clamp(t.hp / t.maxHp, 0, 1), 3.5);
        }
        ctx.restore();
      }
      for (const sw of s.shockwaves || []) {
        const a = clamp(sw.life / sw.maxLife, 0, 1);
        ctx.strokeStyle = `rgba(251, 146, 60, ${a})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r * (1.1 - a * 0.4), 0, Math.PI * 2); ctx.stroke();
      }
    }

    // Units
    for (const u of s.units) drawUnit(ctx, u, s);

    // Bullets & VFX
    for (const b of s.bullets) {
      ctx.strokeStyle = b.team === TEAM_PLAYER ? "#7dd3fc" : "#fda4af";
      ctx.lineWidth = 3;
      const sp = Math.hypot(b.vx, b.vy) || 1;
      ctx.beginPath();
      ctx.moveTo(b.x - (b.vx / sp) * 10, b.y - (b.vy / sp) * 10);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    drawVfx(ctx, s);

    // Pick cursor & orbiting hand units
    if (s.mode === "pick" && (s.lastInputDown || s.fullPulse > 0)) {
      const isDrop = s.pickMode === 2;
      const rad = isDrop ? 34 : 56;
      ctx.strokeStyle = isDrop ? "#facc15" : s.playerColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(s.cursorX, s.cursorY, rad, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < s.handUnits.length; i++) {
        const ang = s.time * 3.8 + (Math.PI * 2 * i) / Math.max(1, s.handUnits.length);
        ctx.fillStyle = s.playerColor;
        ctx.beginPath();
        ctx.arc(s.cursorX + Math.cos(ang) * rad * 0.62, s.cursorY + Math.sin(ang) * rad * 0.62, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Bottom HUD Deck
    drawBottomDeck(ctx, s);
  }

  function drawTurnMode(ctx, s) {
    const tb = s.tb, ar = s.arena;
    const sel = tb.units.find((u) => u.id === tb.selId && u.alive && u.team === TEAM_PLAYER);

    for (let gy = 0; gy < tb.rows; gy++) {
      for (let gx = 0; gx < tb.cols; gx++) {
        const x = tb.ox + gx * tb.tile, y = tb.oy + gy * tb.tile;
        const isWall = tb.walls.has(gx + "," + gy);
        ctx.fillStyle = isWall ? "#475569" : ((gx + gy) % 2 === 0 ? "#1e293b" : "#172033");
        ctx.fillRect(x + 1, y + 1, tb.tile - 2, tb.tile - 2);
        if (isWall) {
          ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, tb.tile - 6, tb.tile - 6);
        } else if (tb.phase === "player" && sel && tb.ap >= 1 && !tbUnitAt(tb, gx, gy)) {
          const md = Math.max(Math.abs(gx - sel.gx), Math.abs(gy - sel.gy));
          if (md === 1 || (md === 2 && tb.ap >= 2)) {
            ctx.fillStyle = md === 1 ? "rgba(74, 222, 128, 0.22)" : "rgba(56, 189, 248, 0.14)";
            ctx.fillRect(x + 2, y + 2, tb.tile - 4, tb.tile - 4);
          }
        }
      }
    }

    // Tracers
    for (const tr of tb.tracers) {
      ctx.strokeStyle = tr.color; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(tr.x1, tr.y1); ctx.lineTo(tr.x2, tr.y2); ctx.stroke();
    }

    // Units
    for (const u of tb.units) {
      if (!u.alive) continue;
      const isSel = sel && sel.id === u.id;
      const r = tb.tile * 0.34;
      if (isSel) {
        ctx.strokeStyle = "#facc15"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(u.rx, u.ry, r + 5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = u.hitFlash > 0.2 ? "#fff" : (u.team === TEAM_PLAYER ? s.playerColor : s.aiColor);
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(u.rx, u.ry, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#0f172a"; ctx.font = "900 10px Fredoka, system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText(u.weapon.short, u.rx, u.ry + 3.5);

      // HP bar
      const bw = tb.tile * 0.72;
      ctx.fillStyle = "rgba(0,0,0,0.7)"; ctx.fillRect(u.rx - bw * 0.5, u.ry - r - 8, bw, 4);
      ctx.fillStyle = u.team === TEAM_PLAYER ? "#4ade80" : "#fb7185";
      ctx.fillRect(u.rx - bw * 0.5, u.ry - r - 8, bw * clamp(u.hp / u.maxHp, 0, 1), 4);

      // Show hit % on enemy if in sight of selected unit
      if (tb.phase === "player" && u.team === TEAM_AI && sel && tb.ap >= sel.weapon.cost) {
        const d = Math.hypot(sel.gx - u.gx, sel.gy - u.gy);
        if (d <= sel.weapon.range + 0.35 && tbHasLOS(tb, sel.gx, sel.gy, u.gx, u.gy)) {
          const pct = tbHitChance(sel, u);
          ctx.fillStyle = "#facc15";
          ctx.font = "900 11px Fredoka, system-ui, sans-serif";
          ctx.fillText(pct + "%", u.rx, u.ry + r + 12);
        }
      }
    }

    // Bottom bar for Turn mode
    const deckY = ar.y + ar.h + 8;
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.beginPath(); ctx.roundRect(ar.x, deckY, ar.w, 40, 10); ctx.fill();
    ctx.font = "900 13px Fredoka, system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.fillStyle = tb.phase === "player" ? "#facc15" : "#fb7185";
    ctx.fillText(tb.phase === "player" ? ("TOUR " + tb.turn + " • PA: " + "●".repeat(tb.ap) + "○".repeat(tb.maxAp - tb.ap)) : "TOUR IA…", ar.x + 12, deckY + 25);

    const bw = 96;
    s.endTurnBtn = { x: ar.x + ar.w - bw - 8, y: deckY + 4, w: bw, h: 32 };
    ctx.fillStyle = tb.phase === "player" ? "#facc15" : "#334155";
    ctx.beginPath(); ctx.roundRect(s.endTurnBtn.x, s.endTurnBtn.y, bw, 32, 8); ctx.fill();
    ctx.fillStyle = "#0f172a"; ctx.textAlign = "center";
    ctx.fillText("FIN TOUR", s.endTurnBtn.x + bw * 0.5, s.endTurnBtn.y + 21);
  }

  function drawBottomDeck(ctx, s) {
    const ar = s.arena;
    const deckY = ar.y + ar.h + 8;
    if (s.mode === "pick") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.beginPath(); ctx.roundRect(ar.x, deckY, ar.w, 38, 10); ctx.fill();
      ctx.fillStyle = s.handUnits.length >= s.handCapacity ? "#facc15" : s.playerColor;
      ctx.font = "900 13px Fredoka, system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`MAIN ${s.handUnits.length}/${s.handCapacity}`, ar.x + 12, deckY + 24);
      for (let i = 0; i < s.handCapacity; i++) {
        ctx.fillStyle = i < s.handUnits.length ? s.playerColor : "#334155";
        ctx.beginPath(); ctx.arc(ar.x + 115 + i * 20, deckY + 19, 6.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (s.mode === "glide") {
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.beginPath(); ctx.roundRect(ar.x, deckY, ar.w, 38, 10); ctx.fill();
      ctx.fillStyle = s.glideDrawingIds.length ? "#facc15" : "#cbd5e1";
      ctx.font = "900 13px Fredoka, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.glideDrawingIds.length ? "RALENTI TACTIQUE — RELÂCHE POUR LANCER !" : "GLISSE DEPUIS UN DINO BLEU POUR TRACER UNE FLÈCHE", ar.x + ar.w * 0.5, deckY + 24);
    } else if (s.mode === "tower" && s.towerBtns) {
      const pTurrets = s.turrets.filter((t) => t.team === TEAM_PLAYER).length;
      const res = Math.max(0, s.maxTurrets - pTurrets);
      for (const b of s.towerBtns) {
        const active = s.selectedTurretType === b.id;
        const info = TURRET_TYPES[b.id];
        ctx.fillStyle = active ? info.color : "rgba(15, 23, 42, 0.9)";
        ctx.strokeStyle = info.color; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = active ? "#0f172a" : "#f8fafc";
        ctx.font = "900 12px Fredoka, system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(`${info.short} (${res})`, b.x + b.w * 0.5, b.y + 24);
      }
    } else if (s.mode === "pathfind" && s.pfBtns) {
      for (const b of s.pfBtns) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.92)";
        ctx.strokeStyle = s.playerColor; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "900 12px Fredoka, system-ui, sans-serif"; ctx.textAlign = "center";
        ctx.fillText(b.label, b.x + b.w * 0.5, b.y + 23);
      }
    }
  }

  function drawVfx(ctx, s) {
    for (const p of s.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.font = "900 13px Fredoka, system-ui, sans-serif";
    ctx.textAlign = "center";
    for (const f of s.floatTexts) {
      ctx.globalAlpha = clamp(f.life / f.maxLife, 0, 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // =========================================================================
  // MICROGAME FACTORY
  // =========================================================================
  function createMicrogame(cfg) {
    return {
      init(env) {
        const W = env.W || 600, H = env.H || 600;
        const safeTop = Math.max(108, Number(env.safeTop) || 108);
        const arena = computeArena(W, H, safeTop, 54);
        const s = {
          W, H, safeTop, arena,
          mode: cfg.mode || "pick",
          objective: cfg.objective || "koth",
          wallPattern: cfg.wallPattern || "symmetrical",
          modeLabel: cfg.modeLabel || "StratPick",
          winMsg: cfg.winMsg || "Victoire tactique !",
          failMsg: cfg.failMsg || "Escouade débordée !",
          playerColor: cfg.playerColor || "#38bdf8",
          aiColor: cfg.aiColor || "#fb7185",
          bgColor: cfg.bgColor || "#1a2436",
          wallColor: cfg.wallColor || "#475569",
          targetScore: cfg.targetScore || 24,
          handCapacity: cfg.handCapacity || 6,
          maxTurrets: cfg.maxTurrets || 4,
          unitHp: cfg.unitHp || 85,
          unitSpeed: (cfg.unitSpeed || 74) * (Number(env.speed) || 1),
          unitRad: cfg.unitRad || UNIT_RADIUS,
          shootRange: cfg.shootRange || 155,
          fireRate: cfg.fireRate || 1.7,
          bulletDamage: cfg.bulletDamage || 19,
          respawnEnabled: cfg.respawnEnabled !== false,
          nextId: 1,
          time: 0,
          playerScore: 0,
          aiScore: 0,
          playerKills: 0,
          aiKills: 0,
          savedCount: 1,
          walls: [],
          rocks: [],
          units: [],
          bullets: [],
          particles: [],
          trails: [],
          floatTexts: [],
          respawnQueue: [],
          zones: [],
          stars: [],
          starTimer: 0,
          payloadProgress: 0.5,
          payloadPos: { x: arena.x + arena.w * 0.5, y: arena.y + arena.h * 0.5 },
          handUnits: [],
          pickMode: 0,
          dropTimer: 0,
          lastDrop: { x: 0, y: 0 },
          fullPulse: 0,
          glideDrawingIds: [],
          glidePathDraft: [],
          pfDragging: false,
          pfDragStart: { x: 0, y: 0 },
          pfDragCur: { x: 0, y: 0 },
          beacons: [],
          aiActionTimer: 1.4,
          cursorX: W * 0.5,
          cursorY: H * 0.5,
          lastInputDown: false
        };

        if (s.mode === "turn") {
          initTurnMode(s);
          return s;
        }
        if (s.wallPattern === "rocks_canyon") s.rocks = buildRocks(arena, cfg.seed || 2026);
        else s.walls = buildWalls(s.wallPattern, arena, cfg.seed || 1337);
        setupObjective(s);

        if (s.mode === "tower") {
          initTowerMode(s);
          return s;
        }

        const pCount = cfg.playerUnits || 8;
        const aCount = cfg.aiUnits || 7;
        for (let i = 0; i < pCount; i++) {
          const u = createUnit(s, TEAM_PLAYER, getBaseSpawn(s, TEAM_PLAYER, i, pCount, s.unitRad));
          if (s.mode === "pathfind") u.selected = true;
          s.units.push(u);
        }
        for (let i = 0; i < aCount; i++) {
          s.units.push(createUnit(s, TEAM_AI, getBaseSpawn(s, TEAM_AI, i, aCount, s.unitRad)));
        }
        return s;
      },

      resize(s, W, H) {
        s.W = W; s.H = H;
        s.arena = computeArena(W, H, s.safeTop, 54);
        if (s.mode === "turn") { tbSyncGrid(s); return; }
        for (const w of s.walls) {
          w.x = s.arena.x + w.nx * s.arena.w;
          w.y = s.arena.y + w.ny * s.arena.h;
          w.w = Math.max(10, w.nw * s.arena.w);
          w.h = Math.max(10, w.nh * s.arena.h);
        }
        syncRocks(s.rocks, s.arena);
        if (s.objective === "koth" || s.objective === "duel") {
          if (s.zones[0]) { s.zones[0].x = s.arena.x + s.arena.w * 0.5; s.zones[0].y = s.arena.y + s.arena.h * 0.5; }
        } else if (s.objective === "escort") {
          s.payloadPos = payloadPos(s.arena, s.payloadProgress);
        }
      },

      update(dt, s, input, api) {
        s.time += dt;
        s.cursorX = input.x;
        s.cursorY = input.y;
        s.lastInputDown = Boolean(input.down);

        // VFX tick
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
          if (p.life <= 0) s.particles.splice(i, 1);
        }
        for (let i = s.trails.length - 1; i >= 0; i--) {
          s.trails[i].t += dt;
          if (s.trails[i].t >= s.trails[i].dur) s.trails.splice(i, 1);
        }
        for (let i = s.floatTexts.length - 1; i >= 0; i--) {
          const f = s.floatTexts[i];
          f.y -= 32 * dt; f.life -= dt;
          if (f.life <= 0) s.floatTexts.splice(i, 1);
        }

        if (s.mode === "turn") updateTurnMode(dt, s, input, api);
        else if (s.mode === "tower") updateTowerMode(dt, s, input, api);
        else updateRealtime(dt, s, input, api);

        // Timeout resolution (when remaining time runs out)
        if (api.remaining <= 0.05 && api.outcome === "playing") {
          if (s.objective === "waves") {
            if (s.baseHp > 0) { s.savedCount = Math.max(2, Math.round(s.playerScore * 0.35 + 1)); api.win(s.winMsg); }
            else api.fail(s.failMsg);
          } else if (s.objective === "escort") {
            if (s.payloadProgress >= 0.5) { s.savedCount = 2; api.win(s.winMsg); }
            else api.fail(s.failMsg);
          } else if (s.mode === "turn") {
            const pHp = s.tb.units.filter((u) => u.team === TEAM_PLAYER && u.alive).reduce((a, u) => a + u.hp, 0);
            const aHp = s.tb.units.filter((u) => u.team === TEAM_AI && u.alive).reduce((a, u) => a + u.hp, 0);
            if (s.playerScore > s.aiScore || (s.playerScore === s.aiScore && pHp >= aHp)) api.win(s.winMsg);
            else api.fail(s.failMsg);
          } else if (s.playerScore >= s.aiScore) {
            s.savedCount = Math.max(1, Math.round(s.playerKills * 0.3 + 1));
            api.win(s.winMsg);
          } else {
            api.fail(s.failMsg);
          }
        }
      },

      draw: drawMicro
    };
  }

  window.StratPickDinoEngine = { createMicrogame, drawMicro, TEAM_PLAYER, TEAM_AI };
})();
