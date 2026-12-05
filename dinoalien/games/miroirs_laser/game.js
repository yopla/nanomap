// Optique Laser — Miroirs du Phare (games/miroirs_laser/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  // Directions: 0=RIGHT, 1=DOWN, 2=LEFT, 3=UP
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

  // 2 niveaux 6x6 mathématiquement vérifiés 100% résolubles :
  // '/' : R(0)->U(3), D(1)->L(2), L(2)->D(1), U(3)->R(0)  => dir ^ 3
  // '\' : R(0)->D(1), D(1)->R(0), L(2)->U(3), U(3)->L(2)  => dir ^ 1
  const LEVELS = [
    {
      emitter: { x: 0, y: 0, dir: 0 },
      target: { x: 5, y: 5 },
      rocks: [[2, 1], [5, 0], [3, 3], [2, 4], [5, 3]],
      mirrors: [
        { x: 4, y: 0, type: "/" },   // sol: \
        { x: 4, y: 2, type: "\\" },  // sol: /
        { x: 1, y: 2, type: "\\" },  // sol: /
        { x: 1, y: 5, type: "/" },   // sol: \
        { x: 0, y: 4, type: "/" }    // leurre
      ]
    },
    {
      emitter: { x: 0, y: 4, dir: 3 },
      target: { x: 3, y: 0 },
      rocks: [[1, 0], [1, 3], [4, 2], [1, 5], [4, 5]],
      mirrors: [
        { x: 0, y: 1, type: "\\" },  // sol: /
        { x: 2, y: 1, type: "/" },   // sol: \
        { x: 2, y: 4, type: "/" },   // sol: \
        { x: 5, y: 4, type: "\\" },  // sol: /
        { x: 5, y: 0, type: "/" },   // sol: \
        { x: 3, y: 3, type: "/" }    // leurre
      ]
    }
  ];

  function computeLayout(W, H, safeTop, gridSize) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 24);
    const playTop = hudY + 34;
    const playBot = H - 30;
    const availW = Math.max(180, W - 32);
    const availH = Math.max(180, playBot - playTop);
    const boardSize = Math.min(availW, availH, 432);
    const cell = boardSize / gridSize;
    const ox = Math.round((W - boardSize) * 0.5);
    const oy = Math.round(playTop + (availH - boardSize) * 0.5);
    return { safeTop: top, hudY, boardSize, cell, ox, oy };
  }

  function loadLevel(s, idx) {
    const lv = LEVELS[idx % LEVELS.length];
    s.emitter = { x: lv.emitter.x, y: lv.emitter.y, dir: lv.emitter.dir };
    s.target = { x: lv.target.x, y: lv.target.y };
    s.rocks = lv.rocks.map(([x, y]) => ({ x, y }));
    s.mirrors = lv.mirrors.map((m) => ({ x: m.x, y: m.y, type: m.type, flash: 0 }));
    s.beamPts = [];
    s.hitCrystal = false;
    s.clearTimer = 0;
    traceLaser(s, false);
  }

  function traceLaser(s, spawnSparks) {
    const pts = [];
    const bounces = [];
    let cx = s.emitter.x;
    let cy = s.emitter.y;
    let dir = s.emitter.dir;
    pts.push({ x: cx + 0.5, y: cy + 0.5 });

    const visited = new Set();
    let hitCrystal = false;
    for (let step = 0; step < 48; step++) {
      const key = cx + "," + cy + "," + dir;
      if (visited.has(key)) break;
      visited.add(key);

      const nx = cx + DIRS[dir][0];
      const ny = cy + DIRS[dir][1];
      if (nx < 0 || nx >= s.gridSize || ny < 0 || ny >= s.gridSize) {
        pts.push({ x: cx + 0.5 + DIRS[dir][0] * 0.5, y: cy + 0.5 + DIRS[dir][1] * 0.5 });
        break;
      }

      cx = nx;
      cy = ny;

      if (cx === s.emitter.x && cy === s.emitter.y) {
        pts.push({ x: cx + 0.5, y: cy + 0.5 });
        break;
      }

      if (s.rocks.some((r) => r.x === cx && r.y === cy)) {
        pts.push({ x: cx + 0.5 - DIRS[dir][0] * 0.35, y: cy + 0.5 - DIRS[dir][1] * 0.35 });
        break;
      }

      pts.push({ x: cx + 0.5, y: cy + 0.5 });

      if (cx === s.target.x && cy === s.target.y) {
        hitCrystal = true;
        bounces.push({ x: cx + 0.5, y: cy + 0.5 });
        break;
      }

      const mir = s.mirrors.find((m) => m.x === cx && m.y === cy);
      if (mir) {
        dir = mir.type === "/" ? (dir ^ 3) : (dir ^ 1);
        bounces.push({ x: cx + 0.5, y: cy + 0.5 });
      }
    }

    s.beamPts = pts;
    s.hitCrystal = hitCrystal;

    if (spawnSparks) {
      const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
      for (const b of bounces) {
        const sx = L.ox + b.x * L.cell;
        const sy = L.oy + b.y * L.cell;
        for (let i = 0; i < 6; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 40 + Math.random() * 80;
          s.sparks.push({ x: sx, y: sy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, maxLife: 0.35 });
        }
      }
    }
  }

  function flipMirrorAt(s, gx, gy, api) {
    if (s.finished || s.clearTimer > 0) return false;
    const mir = s.mirrors.find((m) => m.x === gx && m.y === gy);
    if (!mir) return false;
    mir.type = mir.type === "/" ? "\\" : "/";
    mir.flash = 1;
    s.totalClicks++;
    if (api.audio && api.audio.playTick) api.audio.playTick();
    traceLaser(s, true);
    if (s.hitCrystal) {
      s.clearTimer = 0.45;
      if (api.audio && api.audio.playCoin) api.audio.playCoin();
    }
    return true;
  }

  window.DinoAlienGames.register("miroirs_laser", {
    init(env) {
      const p = env.params || {};
      const gridSize = 6;
      const levelCount = Math.max(1, Math.min(LEVELS.length, Math.floor(Number(p.levelCount) || 2)));
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        gridSize,
        levelCount,
        levelIdx: 0,
        emitter: null,
        target: null,
        rocks: [],
        mirrors: [],
        beamPts: [],
        hitCrystal: false,
        clearTimer: 0,
        curX: 0,
        curY: 0,
        sparks: [],
        totalClicks: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        finished: false
      };
      loadLevel(state, 0);
      if (state.mirrors.length > 0) {
        state.curX = state.mirrors[0].x;
        state.curY = state.mirrors[0].y;
      }
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      s.safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      s.time += dt;

      for (const m of s.mirrors) {
        if (m.flash > 0) m.flash = Math.max(0, m.flash - dt * 3);
      }
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      if (s.finished) return;

      if (s.clearTimer > 0) {
        s.clearTimer -= dt;
        if (s.clearTimer <= 0) {
          const lvPts = 150 + s.levelIdx * 30;
          s.score += lvPts;
          s.dinosSaved += 3;
          if (api.addScore) api.addScore(lvPts);
          if (api.saveDino) api.saveDino(3);
          s.levelIdx++;
          api.setProgress(Math.min(1, s.levelIdx / s.levelCount));

          if (s.levelIdx >= s.levelCount) {
            s.finished = true;
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 2);
            s.score += timeBonus;
            if (api.addScore) api.addScore(timeBonus);
            api.win("Cristaux dinos illuminés !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.totalClicks <= 12
            });
            return;
          }
          loadLevel(s, s.levelIdx);
          if (s.mirrors.length > 0) {
            s.curX = s.mirrors[0].x;
            s.curY = s.mirrors[0].y;
          }
        }
        return;
      }

      if (input.justKeys.left) s.curX = Math.max(0, s.curX - 1);
      if (input.justKeys.right) s.curX = Math.min(s.gridSize - 1, s.curX + 1);
      if (input.justKeys.up) s.curY = Math.max(0, s.curY - 1);
      if (input.justKeys.down) s.curY = Math.min(s.gridSize - 1, s.curY + 1);
      if (input.justKeys.action) {
        flipMirrorAt(s, s.curX, s.curY, api);
        return;
      }

      if (input.justDown) {
        const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
        const gx = Math.floor((input.x - L.ox) / L.cell);
        const gy = Math.floor((input.y - L.oy) / L.cell);
        if (gx >= 0 && gx < s.gridSize && gy >= 0 && gy < s.gridSize) {
          s.curX = gx;
          s.curY = gy;
          flipMirrorAt(s, gx, gy, api);
        }
      }
    },
    draw(ctx, s) {
      const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#04121f");
      g.addColorStop(1, "#0f172a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Grille 6x6
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(L.ox, L.oy, L.boardSize, L.boardSize);
      ctx.strokeRect(L.ox, L.oy, L.boardSize, L.boardSize);

      ctx.strokeStyle = "rgba(34, 211, 238, 0.14)";
      ctx.lineWidth = 1;
      for (let i = 1; i < s.gridSize; i++) {
        const p = i * L.cell;
        ctx.beginPath(); ctx.moveTo(L.ox + p, L.oy); ctx.lineTo(L.ox + p, L.oy + L.boardSize); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L.ox, L.oy + p); ctx.lineTo(L.ox + L.boardSize, L.oy + p); ctx.stroke();
      }

      // Blocs de roche
      for (const r of s.rocks) {
        const rx = L.ox + r.x * L.cell + 4;
        const ry = L.oy + r.y * L.cell + 4;
        const rw = L.cell - 8;
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(rx, ry, rw, rw, 8);
        ctx.fill();
        ctx.stroke();
      }

      // Rayon lumineux laser
      if (s.beamPts.length >= 2) {
        ctx.save();
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.strokeStyle = s.hitCrystal ? "#4ade80" : "#22d3ee";
        ctx.shadowColor = s.hitCrystal ? "#4ade80" : "#22d3ee";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 7;
        ctx.globalAlpha = 0.42;
        ctx.beginPath();
        s.beamPts.forEach((p, idx) => {
          const px = L.ox + p.x * L.cell;
          const py = L.oy + p.y * L.cell;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();

        ctx.globalAlpha = 1;
        ctx.lineWidth = 2.8;
        ctx.strokeStyle = "#ecfeff";
        ctx.stroke();
        ctx.restore();
      }

      // Émetteur laser
      {
        const ex = L.ox + (s.emitter.x + 0.5) * L.cell;
        const ey = L.oy + (s.emitter.y + 0.5) * L.cell;
        ctx.save();
        ctx.translate(ex, ey);
        ctx.rotate(s.emitter.dir * Math.PI * 0.5);
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-L.cell * 0.34, -L.cell * 0.28, L.cell * 0.62, L.cell * 0.56, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#22d3ee";
        ctx.fillRect(L.cell * 0.2, -L.cell * 0.14, L.cell * 0.18, L.cell * 0.28);
        ctx.restore();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, ex, ey - L.cell * 0.08, { scale: Math.min(0.45, L.cell / 120), time: s.time });
        }
      }

      // Cristal-Dino récepteur
      {
        const tx = L.ox + (s.target.x + 0.5) * L.cell;
        const ty = L.oy + (s.target.y + 0.5) * L.cell;
        const pulse = s.hitCrystal ? 1.15 : (0.94 + Math.sin(s.time * 5) * 0.06);
        ctx.save();
        ctx.translate(tx, ty);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = s.hitCrystal ? "rgba(74, 222, 128, 0.35)" : "rgba(56, 189, 248, 0.2)";
        ctx.strokeStyle = s.hitCrystal ? "#4ade80" : "#38bdf8";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, L.cell * 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, tx, ty, { scale: Math.min(0.54, L.cell / 100), time: s.time });
        }
      }

      // Miroirs pivotants (/ et \)
      for (const m of s.mirrors) {
        const mx = L.ox + (m.x + 0.5) * L.cell;
        const my = L.oy + (m.y + 0.5) * L.cell;
        const rad = L.cell * 0.34;
        const dx = rad * 0.78;
        const dy = m.type === "/" ? -rad * 0.78 : rad * 0.78;

        ctx.save();
        ctx.fillStyle = m.flash > 0 ? "rgba(250, 204, 21, 0.24)" : "rgba(34, 211, 238, 0.12)";
        ctx.strokeStyle = "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(L.ox + m.x * L.cell + 4, L.oy + m.y * L.cell + 4, L.cell - 8, L.cell - 8, 8);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#a855f7";
        ctx.shadowColor = "#c084fc";
        ctx.shadowBlur = 10;
        ctx.lineCap = "round";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(mx - dx, my - dy);
        ctx.lineTo(mx + dx, my + dy);
        ctx.stroke();

        ctx.strokeStyle = "#f8fafc";
        ctx.shadowBlur = 0;
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Curseur clavier
      ctx.strokeStyle = "rgba(250, 204, 21, 0.65)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(L.ox + s.curX * L.cell + 2, L.oy + s.curY * L.cell + 2, L.cell - 4, L.cell - 4);
      ctx.setLineDash([]);

      for (const sp of s.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#a5f3fc";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🪞 Niveau " + Math.min(s.levelCount, s.levelIdx + 1) + "/" + s.levelCount + "  •  Clics: " + s.totalClicks, 20, L.hudY);
    }
  });
})();
