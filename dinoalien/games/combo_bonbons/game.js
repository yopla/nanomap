// Combo Bonbons — Gemmes Cosmiques (games/combo_bonbons/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GEMS = [
    { color: "#38bdf8", glow: "#7dd3fc", shape: "diamond" },
    { color: "#f472b6", glow: "#fbcfe8", shape: "egg" },
    { color: "#4ade80", glow: "#bbf7d0", shape: "hex" },
    { color: "#facc15", glow: "#fef08a", shape: "star" },
    { color: "#a78bfa", glow: "#ddd6fe", shape: "orb" }
  ];

  function playTone(api, freq, dur, type) {
    const a = api && api.audio;
    if (!a) return;
    if (typeof a.playNote === "function") a.playNote(freq, dur || 0.1, type || "sine");
    else if (typeof a.beep === "function") a.beep(freq, dur || 0.1);
  }

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 42;
    const availW = Math.max(200, (s.W || 600) - 24);
    const availH = Math.max(200, (s.H || 600) - topY - 24);
    const boardPx = Math.min(availW, availH, 460);
    const cell = boardPx / s.N;
    const ox = ((s.W || 600) - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;
    return { safeTop, hudY: Math.round(safeTop + 20), boardPx, cell, ox, oy };
  }

  function findMatches(grid, N) {
    const matched = [];
    for (let r = 0; r < N; r++) {
      let c = 0;
      while (c < N) {
        const t = grid[r][c];
        let k = c + 1;
        while (k < N && t >= 0 && grid[r][k] === t) k++;
        if (t >= 0 && k - c >= 3) {
          for (let x = c; x < k; x++) matched.push([r, x]);
        }
        c = k;
      }
    }
    for (let c = 0; c < N; c++) {
      let r = 0;
      while (r < N) {
        const t = grid[r][c];
        let k = r + 1;
        while (k < N && t >= 0 && grid[k][c] === t) k++;
        if (t >= 0 && k - r >= 3) {
          for (let y = r; y < k; y++) matched.push([y, c]);
        }
        r = k;
      }
    }
    const seen = new Set();
    const out = [];
    for (const [r, c] of matched) {
      const key = r * N + c;
      if (!seen.has(key)) {
        seen.add(key);
        out.push([r, c]);
      }
    }
    return out;
  }

  function hasValidMove(grid, N) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (c + 1 < N) {
          const tmp = grid[r][c]; grid[r][c] = grid[r][c + 1]; grid[r][c + 1] = tmp;
          const ok = findMatches(grid, N).length > 0;
          grid[r][c + 1] = grid[r][c]; grid[r][c] = tmp;
          if (ok) return true;
        }
        if (r + 1 < N) {
          const tmp = grid[r][c]; grid[r][c] = grid[r + 1][c]; grid[r + 1][c] = tmp;
          const ok = findMatches(grid, N).length > 0;
          grid[r + 1][c] = grid[r][c]; grid[r][c] = tmp;
          if (ok) return true;
        }
      }
    }
    return false;
  }

  function fillNoMatchBoard(N, typeCount) {
    const grid = [];
    for (let r = 0; r < N; r++) {
      const row = [];
      for (let c = 0; c < N; c++) {
        const banned = new Set();
        if (c >= 2 && row[c - 1] === row[c - 2]) banned.add(row[c - 1]);
        if (r >= 2 && grid[r - 1][c] === grid[r - 2][c]) banned.add(grid[r - 1][c]);
        const choices = [];
        for (let t = 0; t < typeCount; t++) if (!banned.has(t)) choices.push(t);
        row.push(choices[Math.floor(Math.random() * choices.length)]);
      }
      grid.push(row);
    }
    if (!hasValidMove(grid, N)) {
      // Garantir au moins un coup en forçant un motif 2+1
      grid[0][0] = 0; grid[0][1] = 0; grid[0][2] = 1; grid[1][2] = 0;
    }
    return grid;
  }

  function spawnPopParticles(s, r, c, type) {
    const lay = getLayout(s);
    const cx = lay.ox + (c + 0.5) * lay.cell;
    const cy = lay.oy + (r + 0.5) * lay.cell;
    const col = GEMS[type % GEMS.length].color;
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 120;
      s.particles.push({ x: cx, y: cy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.45, maxLife: 0.45, col });
    }
  }

  function applyGravityAndRefill(s) {
    const N = s.N;
    for (let c = 0; c < N; c++) {
      let write = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        if (s.grid[r][c] >= 0) {
          s.grid[write][c] = s.grid[r][c];
          if (write !== r) {
            s.fallOffset[write][c] = (write - r);
          }
          write--;
        }
      }
      let extra = 1;
      for (let r = write; r >= 0; r--) {
        s.grid[r][c] = Math.floor(Math.random() * s.typeCount);
        s.fallOffset[r][c] = write + 1 + extra * 0.4;
        extra++;
      }
    }
  }

  function startSwap(s, r1, c1, r2, c2) {
    if (r1 < 0 || r1 >= s.N || c1 < 0 || c1 >= s.N || r2 < 0 || r2 >= s.N || c2 < 0 || c2 >= s.N) return;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return;
    s.selected = null;
    s.dragCell = null;
    s.phase = "swap";
    s.swapInfo = { r1, c1, r2, c2, t: 0, dur: 0.14, revert: false };
    const tmp = s.grid[r1][c1];
    s.grid[r1][c1] = s.grid[r2][c2];
    s.grid[r2][c2] = tmp;
  }

  function clearMatches(s, matches, api) {
    s.combo += 1;
    for (const [r, c] of matches) {
      const t = s.grid[r][c];
      if (t >= 0) spawnPopParticles(s, r, c, t);
      s.grid[r][c] = -1;
    }
    const n = matches.length;
    s.cleared += n;
    const pts = n * 12 + Math.max(0, s.combo - 1) * 18;
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    if (s.combo >= 2 && api && api.saveDino) {
      s.dinosSaved += 1;
      api.saveDino(1);
    }
    playTone(api, 330 + Math.min(400, s.combo * 75), 0.12, "triangle");
    s.comboText = s.combo > 1 ? ("COMBO x" + s.combo + " !") : "";
    s.comboTimer = 0.7;

    if (s.cleared >= s.targetCleared && !s.done) {
      s.done = true;
      const bonus = 80;
      s.score += bonus;
      if (api && api.addScore) api.addScore(bonus);
      if (api && api.saveDino) api.saveDino(2);
      if (api && api.setProgress) api.setProgress(1);
      if (api && api.win) {
        api.win("Pluie de gemmes cosmiques !", {
          dinosSaved: s.dinosSaved + 2,
          perfect: s.swaps <= 24,
          stars: s.swaps <= 20 ? 10 : undefined
        });
      }
    }
  }

  function drawGem(ctx, cx, cy, rad, type) {
    const g = GEMS[type % GEMS.length];
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = g.color;
    ctx.strokeStyle = g.glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (g.shape === "diamond") {
      ctx.moveTo(0, -rad);
      ctx.lineTo(rad * 0.9, 0);
      ctx.lineTo(0, rad);
      ctx.lineTo(-rad * 0.9, 0);
      ctx.closePath();
    } else if (g.shape === "egg") {
      ctx.ellipse(0, 1, rad * 0.76, rad * 0.95, 0, 0, Math.PI * 2);
    } else if (g.shape === "hex") {
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        const px = Math.cos(a) * rad * 0.9;
        const py = Math.sin(a) * rad * 0.9;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else if (g.shape === "star") {
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r2 = i % 2 === 0 ? rad * 0.96 : rad * 0.45;
        const px = Math.cos(a) * r2;
        const py = Math.sin(a) * r2;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    } else {
      ctx.arc(0, 0, rad * 0.84, 0, Math.PI * 2);
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.arc(-rad * 0.28, -rad * 0.3, rad * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  window.DinoAlienGames.register("combo_bonbons", {
    init(env) {
      const p = (env && env.params) || {};
      const N = Math.max(6, Math.min(8, Math.floor(Number(p.gridSize) || 7)));
      const typeCount = Math.max(4, Math.min(5, Math.floor(Number(p.typeCount) || 5)));
      const targetCleared = Math.max(20, Math.floor(Number(p.targetCleared) || 40));
      const fallOffset = Array.from({ length: N }, () => Array(N).fill(0));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        N,
        typeCount,
        targetCleared,
        grid: fillNoMatchBoard(N, typeCount),
        fallOffset,
        selected: null,
        dragCell: null,
        cursor: { r: 3, c: 3 },
        phase: "idle",
        swapInfo: null,
        fallTimer: 0,
        cleared: 0,
        combo: 0,
        comboText: "",
        comboTimer: 0,
        swaps: 0,
        score: 0,
        dinosSaved: 0,
        particles: [],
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
      s.time += dt;
      if (s.comboTimer > 0) s.comboTimer = Math.max(0, s.comboTimer - dt);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.cleared / Math.max(1, s.targetCleared)));
      }
      if (s.done) return;

      if (s.phase === "swap" && s.swapInfo) {
        s.swapInfo.t += dt;
        if (s.swapInfo.t >= s.swapInfo.dur) {
          const sw = s.swapInfo;
          if (sw.revert) {
            s.swapInfo = null;
            s.phase = "idle";
          } else {
            const matches = findMatches(s.grid, s.N);
            if (matches.length > 0) {
              s.swaps += 1;
              s.combo = 0;
              s.swapInfo = null;
              clearMatches(s, matches, api);
              if (s.done) return;
              applyGravityAndRefill(s);
              s.phase = "fall";
              s.fallTimer = 0.22;
            } else {
              // Permuter en retour
              const tmp = s.grid[sw.r1][sw.c1];
              s.grid[sw.r1][sw.c1] = s.grid[sw.r2][sw.c2];
              s.grid[sw.r2][sw.c2] = tmp;
              sw.revert = true;
              sw.t = 0;
              playTone(api, 170, 0.08, "sawtooth");
            }
          }
        }
        return;
      }

      if (s.phase === "fall") {
        s.fallTimer -= dt;
        const decay = Math.max(0, s.fallTimer / 0.22);
        for (let r = 0; r < s.N; r++) {
          for (let c = 0; c < s.N; c++) {
            if (s.fallOffset[r][c] > 0) {
              s.fallOffset[r][c] = Math.min(s.fallOffset[r][c], decay * 3.5);
            }
          }
        }
        if (s.fallTimer <= 0) {
          for (let r = 0; r < s.N; r++) s.fallOffset[r].fill(0);
          const matches = findMatches(s.grid, s.N);
          if (matches.length > 0) {
            clearMatches(s, matches, api);
            if (s.done) return;
            applyGravityAndRefill(s);
            s.fallTimer = 0.22;
          } else {
            s.phase = "idle";
            if (!hasValidMove(s.grid, s.N)) {
              s.grid = fillNoMatchBoard(s.N, s.typeCount);
              s.comboText = "MÉLANGE COSMIQUE !";
              s.comboTimer = 0.9;
            }
          }
        }
        return;
      }

      // Phase idle : entrée pointeur & clavier
      const lay = getLayout(s);
      const col = Math.floor((input.x - lay.ox) / lay.cell);
      const row = Math.floor((input.y - lay.oy) / lay.cell);
      const inside = row >= 0 && row < s.N && col >= 0 && col < s.N;

      if (input.justDown && inside) {
        s.cursor = { r: row, c: col };
        s.dragCell = { r: row, c: col, x: input.x, y: input.y };
        if (s.selected) {
          const dr = Math.abs(s.selected.r - row);
          const dc = Math.abs(s.selected.c - col);
          if (dr + dc === 1) {
            startSwap(s, s.selected.r, s.selected.c, row, col);
            return;
          } else if (dr === 0 && dc === 0) {
            s.selected = null;
          } else {
            s.selected = { r: row, c: col };
          }
        } else {
          s.selected = { r: row, c: col };
        }
      }

      if (input.down && s.dragCell) {
        const dx = input.x - s.dragCell.x;
        const dy = input.y - s.dragCell.y;
        const thr = lay.cell * 0.42;
        if (Math.hypot(dx, dy) >= thr) {
          let tr = s.dragCell.r;
          let tc = s.dragCell.c;
          if (Math.abs(dx) > Math.abs(dy)) tc += dx > 0 ? 1 : -1;
          else tr += dy > 0 ? 1 : -1;
          if (tr >= 0 && tr < s.N && tc >= 0 && tc < s.N) {
            startSwap(s, s.dragCell.r, s.dragCell.c, tr, tc);
            return;
          }
          s.dragCell = null;
        }
      }
      if (input.justUp) s.dragCell = null;

      // Contrôles clavier bonus
      const jk = input.justKeys || {};
      if (jk.left || jk.right || jk.up || jk.down) {
        let nr = s.cursor.r + (jk.down ? 1 : jk.up ? -1 : 0);
        let nc = s.cursor.c + (jk.right ? 1 : jk.left ? -1 : 0);
        nr = Math.max(0, Math.min(s.N - 1, nr));
        nc = Math.max(0, Math.min(s.N - 1, nc));
        if (s.selected && Math.abs(s.selected.r - nr) + Math.abs(s.selected.c - nc) === 1) {
          startSwap(s, s.selected.r, s.selected.c, nr, nc);
        }
        s.cursor = { r: nr, c: nc };
      }
      if (jk.action) {
        if (s.selected && s.selected.r === s.cursor.r && s.selected.c === s.cursor.c) {
          s.selected = null;
        } else {
          s.selected = { r: s.cursor.r, c: s.cursor.c };
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0b1024");
      bg.addColorStop(1, "#1b0d2e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, Math.max(46, lay.ox - 28), lay.oy + lay.boardPx * 0.5, { scale: 0.65, time: s.time });
      }

      // Plateau
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);
      ctx.strokeRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);

      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "rgba(30, 41, 59, 0.75)" : "rgba(15, 23, 42, 0.75)";
          ctx.fillRect(lay.ox + c * lay.cell, lay.oy + r * lay.cell, lay.cell, lay.cell);
        }
      }

      // Gemmes
      const rad = lay.cell * 0.37;
      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          const t = s.grid[r][c];
          if (t < 0) continue;
          let cx = lay.ox + (c + 0.5) * lay.cell;
          let cy = lay.oy + (r + 0.5) * lay.cell - (s.fallOffset[r][c] || 0) * lay.cell;
          if (s.phase === "swap" && s.swapInfo) {
            const sw = s.swapInfo;
            const p = Math.min(1, sw.t / sw.dur);
            if (r === sw.r1 && c === sw.c1) {
              cx = lay.ox + (sw.c2 + (sw.c1 - sw.c2) * p + 0.5) * lay.cell;
              cy = lay.oy + (sw.r2 + (sw.r1 - sw.r2) * p + 0.5) * lay.cell;
            } else if (r === sw.r2 && c === sw.c2) {
              cx = lay.ox + (sw.c1 + (sw.c2 - sw.c1) * p + 0.5) * lay.cell;
              cy = lay.oy + (sw.r1 + (sw.r2 - sw.r1) * p + 0.5) * lay.cell;
            }
          }
          drawGem(ctx, cx, cy, rad, t);
        }
      }

      // Sélection
      if (s.selected) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.strokeRect(
          lay.ox + s.selected.c * lay.cell + 3,
          lay.oy + s.selected.r * lay.cell + 3,
          lay.cell - 6,
          lay.cell - 6
        );
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // HUD
      ctx.fillStyle = "#fce7f3";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("💎 Gemmes " + s.cleared + "/" + s.targetCleared, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText("Score " + s.score, s.W - 18, lay.hudY);

      if (s.comboTimer > 0 && s.comboText) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#fde047";
        ctx.font = "900 22px system-ui, sans-serif";
        ctx.fillText(s.comboText, s.W * 0.5, lay.oy - 18);
      }
    }
  });
})();
