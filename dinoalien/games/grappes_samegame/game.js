// Grappes Cristallines — SameGame (games/grappes_samegame/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 440;
  const COLS = 10;
  const ROWS = 8;
  const TOTAL = COLS * ROWS;
  const CELL = 42;
  const OX = (VW - COLS * CELL) * 0.5;
  const OY = 64;

  const GEMS = [
    { fill: "#0ea5e9", light: "#7dd3fc", dark: "#075985" },
    { fill: "#22c55e", light: "#86efac", dark: "#14532d" },
    { fill: "#f43f5e", light: "#fda4af", dark: "#881337" },
    { fill: "#eab308", light: "#fef08a", dark: "#854d0e" }
  ];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function getCluster(grid, sc, sr) {
    if (sc < 0 || sc >= COLS || sr < 0 || sr >= ROWS) return [];
    const col = grid[sr][sc];
    if (col < 0) return [];
    const seen = new Set();
    const stack = [[sc, sr]];
    const out = [];
    while (stack.length > 0) {
      const [c, r] = stack.pop();
      const k = r * COLS + c;
      if (seen.has(k) || c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
      if (grid[r][c] !== col) continue;
      seen.add(k);
      out.push([c, r]);
      stack.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
    }
    return out;
  }

  function applyGravityAndSlide(s) {
    // Gravité vers le bas
    for (let c = 0; c < COLS; c++) {
      let writeR = ROWS - 1;
      for (let r = ROWS - 1; r >= 0; r--) {
        if (s.grid[r][c] >= 0) {
          if (writeR !== r) {
            s.grid[writeR][c] = s.grid[r][c];
            s.visX[writeR][c] = s.visX[r][c];
            s.visY[writeR][c] = s.visY[r][c];
            s.grid[r][c] = -1;
          }
          writeR--;
        }
      }
    }
    // Glissement des colonnes à gauche
    let writeC = 0;
    for (let c = 0; c < COLS; c++) {
      if (s.grid[ROWS - 1][c] >= 0) {
        if (writeC !== c) {
          for (let r = 0; r < ROWS; r++) {
            s.grid[r][writeC] = s.grid[r][c];
            s.visX[r][writeC] = s.visX[r][c];
            s.visY[r][writeC] = s.visY[r][c];
            s.grid[r][c] = -1;
          }
        }
        writeC++;
      }
    }
  }

  function countState(grid) {
    let remaining = 0;
    let hasPair = false;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r][c];
        if (v >= 0) {
          remaining++;
          if (!hasPair) {
            if (c + 1 < COLS && grid[r][c + 1] === v) hasPair = true;
            if (r + 1 < ROWS && grid[r + 1][c] === v) hasPair = true;
          }
        }
      }
    }
    return { remaining, hasPair };
  }

  function popAt(s, c, r, api) {
    if (s.done) return false;
    const cluster = getCluster(s.grid, c, r);
    if (cluster.length < 2) return false;

    const n = cluster.length;
    const colIdx = s.grid[r][c];
    const gem = GEMS[colIdx] || GEMS[0];
    const pts = (n - 1) * (n - 1) * 10;

    s.score += pts;
    s.poppedTotal += n;
    if (api && api.addScore) api.addScore(pts);
    const savedNow = Math.floor(s.poppedTotal / 12);
    if (savedNow > s.dinosSaved) {
      if (api && api.saveDino) api.saveDino(savedNow - s.dinosSaved);
      s.dinosSaved = savedNow;
    }
    if (api && api.audio) {
      const f = 300 + Math.min(12, n) * 40;
      if (api.audio.playNote) api.audio.playNote(f, 0.12, "triangle");
      else if (api.audio.beep) api.audio.beep(f, 0.12);
    }

    for (const [cc, rr] of cluster) {
      s.grid[rr][cc] = -1;
      const px = OX + (cc + 0.5) * CELL;
      const py = OY + (rr + 0.5) * CELL;
      for (let k = 0; k < 4; k++) {
        const a = Math.random() * Math.PI * 2;
        const sp = 45 + Math.random() * 115;
        s.particles.push({
          x: px, y: py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 25,
          life: 0.45, maxLife: 0.45, color: gem.light
        });
      }
    }
    s.floats.push({
      x: OX + (c + 0.5) * CELL,
      y: OY + (r + 0.5) * CELL,
      text: `+${pts}`,
      color: n >= 6 ? "#fde047" : gem.light,
      life: 0.9
    });

    applyGravityAndSlide(s);

    const st = countState(s.grid);
    s.remaining = st.remaining;
    const clearedRatio = (TOTAL - st.remaining) / TOTAL;
    const prog = Math.min(1, Math.max(s.score / s.targetScore, clearedRatio / s.clearRatio));
    if (api && api.setProgress) api.setProgress(prog);

    if (s.score >= s.targetScore || clearedRatio >= s.clearRatio) {
      if (api && api.setProgress) api.setProgress(1);
      s.done = true;
      const bonus = Math.round(Math.max(0, (api && api.remaining) || 0) * 6);
      if (api && api.addScore) api.addScore(bonus);
      if (api && api.win) {
        api.win(clearedRatio >= s.clearRatio ? "Plateau cristallin vidé !" : "Score SameGame atteint !", {
          dinosSaved: Math.max(1, s.dinosSaved),
          perfect: clearedRatio >= s.clearRatio
        });
      }
      return true;
    }

    if (!st.hasPair) {
      s.done = true;
      if (api && api.fail) {
        api.fail("Plus aucune grappe de 2+ cristaux !", { dinosSaved: s.dinosSaved });
      }
    }
    return true;
  }

  window.DinoAlienGames.register("grappes_samegame", {
    init(env) {
      const p = (env && env.params) || {};
      const targetScore = Math.max(400, Math.floor(Number(p.targetScore) || 1200));
      const clearRatio = Math.max(0.5, Math.min(1.0, Number(p.clearRatio) || 0.9));
      const grid = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => Math.floor(Math.random() * GEMS.length))
      );
      // Garantir qu'il y a au moins une paire au départ
      if (!countState(grid).hasPair) {
        grid[ROWS - 1][1] = grid[ROWS - 1][0];
      }
      const visX = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (__, c) => c * CELL));
      const visY = Array.from({ length: ROWS }, (_, r) => Array.from({ length: COLS }, (__, c) => r * CELL - 80));

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        COLS,
        ROWS,
        grid,
        visX,
        visY,
        targetScore,
        clearRatio,
        score: 0,
        poppedTotal: 0,
        remaining: TOTAL,
        dinosSaved: 0,
        cursor: { c: 4, r: 4 },
        hoverCluster: [],
        particles: [],
        floats: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      const tr = getTransform(s, api);
      const px = (input.x - tr.ox) / tr.scale;
      const py = (input.y - tr.oy) / tr.scale;
      const hc = Math.floor((px - OX) / CELL);
      const hr = Math.floor((py - OY) / CELL);
      if (hc >= 0 && hc < COLS && hr >= 0 && hr < ROWS && s.grid[hr][hc] >= 0) {
        s.cursor.c = hc;
        s.cursor.r = hr;
      }

      if (input.justDown && hc >= 0 && hc < COLS && hr >= 0 && hr < ROWS) {
        popAt(s, hc, hr, api);
        if (s.done) return;
      }

      // Bonus clavier
      if (input.justKeys) {
        if (input.justKeys.left) s.cursor.c = Math.max(0, s.cursor.c - 1);
        else if (input.justKeys.right) s.cursor.c = Math.min(COLS - 1, s.cursor.c + 1);
        else if (input.justKeys.up) s.cursor.r = Math.max(0, s.cursor.r - 1);
        else if (input.justKeys.down) s.cursor.r = Math.min(ROWS - 1, s.cursor.r + 1);
        else if (input.justKeys.action) {
          popAt(s, s.cursor.c, s.cursor.r, api);
          if (s.done) return;
        }
      }

      s.hoverCluster = getCluster(s.grid, s.cursor.c, s.cursor.r);

      const lerpK = 1 - Math.exp(-18 * dt);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          s.visX[r][c] += (c * CELL - s.visX[r][c]) * lerpK;
          s.visY[r][c] += (r * CELL - s.visY[r][c]) * lerpK;
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 240 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.floats.length - 1; i >= 0; i--) {
        s.floats[i].y -= 30 * dt;
        s.floats[i].life -= dt;
        if (s.floats[i].life <= 0) s.floats.splice(i, 1);
      }

      const clearedRatio = (TOTAL - s.remaining) / TOTAL;
      const prog = Math.min(1, Math.max(s.score / s.targetScore, clearedRatio / s.clearRatio));
      if (api && api.setProgress) api.setProgress(prog);
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 30, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#1c102b");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Barre de progression en haut du plateau
      const clearedPct = Math.round(((TOTAL - s.remaining) / TOTAL) * 100);
      ctx.fillStyle = "#0e172a";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 1.8;
      rrect(ctx, OX, 16, COLS * CELL, 34, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fbcfe8";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`Objectif : ${s.score}/${s.targetScore} pts   •   Vidé : ${clearedPct}% / 90%`, VW * 0.5, 33);

      // Fond du plateau 10x8
      ctx.fillStyle = "#091221";
      ctx.strokeStyle = "#2b4b75";
      ctx.lineWidth = 2;
      rrect(ctx, OX - 6, OY - 6, COLS * CELL + 12, ROWS * CELL + 12, 10);
      ctx.fill();
      ctx.stroke();

      const hoverSet = new Set();
      if (s.hoverCluster.length >= 2) {
        for (const [c, r] of s.hoverCluster) hoverSet.add(r * COLS + c);
      }

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const v = s.grid[r][c];
          if (v < 0) continue;
          const gem = GEMS[v] || GEMS[0];
          const gx = OX + s.visX[r][c] + 3;
          const gy = OY + s.visY[r][c] + 3;
          const gw = CELL - 6;
          const hi = hoverSet.has(r * COLS + c);

          ctx.fillStyle = gem.fill;
          ctx.strokeStyle = hi ? "#ffffff" : gem.light;
          ctx.lineWidth = hi ? 2.6 : 1.4;
          rrect(ctx, gx, gy, gw, gw, 8);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "rgba(255,255,255,0.24)";
          rrect(ctx, gx + 3, gy + 3, gw - 6, gw * 0.34, 4);
          ctx.fill();

          ctx.fillStyle = gem.dark;
          rrect(ctx, gx + 3, gy + gw - 7, gw - 6, 4, 2);
          ctx.fill();
        }
      }

      // Aperçu du gain sur la grappe survolée
      if (s.hoverCluster.length >= 2) {
        const previewPts = (s.hoverCluster.length - 1) * (s.hoverCluster.length - 1) * 10;
        const hx = OX + (s.cursor.c + 0.5) * CELL;
        const hy = Math.max(OY + 14, OY + s.cursor.r * CELL - 8);
        ctx.fillStyle = "rgba(5, 8, 18, 0.88)";
        rrect(ctx, hx - 38, hy - 11, 76, 20, 6);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`+${previewPts} (${s.hoverCluster.length})`, hx, hy - 1);
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of s.floats) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fbcfe8";
      ctx.fillText(`💎 Score ${s.score}/${s.targetScore}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`Restants ${s.remaining}/${TOTAL}`, s.W - 18, tr.hudY);
    }
  });
})();
