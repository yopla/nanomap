// Fusion Addition — Œuf 128 (games/fusion_addition/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const TILE_STYLE = {
    2:   { bg: "#1e293b", stroke: "#38bdf8", text: "#e0f2fe" },
    4:   { bg: "#172554", stroke: "#60a5fa", text: "#dbeafe" },
    8:   { bg: "#3b0764", stroke: "#c084fc", text: "#f3e8ff" },
    16:  { bg: "#500724", stroke: "#f472b6", text: "#fce7f3" },
    32:  { bg: "#431407", stroke: "#fb923c", text: "#ffedd5" },
    64:  { bg: "#450a0a", stroke: "#f87171", text: "#fee2e2" },
    128: { bg: "#422006", stroke: "#fde047", text: "#fef9c3" }
  };

  function playTone(api, freq, dur) {
    const a = api && api.audio;
    if (!a) return;
    if (typeof a.playNote === "function") a.playNote(freq, dur || 0.08, "triangle");
    else if (typeof a.beep === "function") a.beep(freq, dur || 0.08);
  }

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 44;
    const availW = Math.max(200, (s.W || 600) - 32);
    const availH = Math.max(200, (s.H || 600) - topY - 36);
    const boardPx = Math.min(availW, availH, 410);
    const cell = boardPx / s.N;
    const ox = ((s.W || 600) - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;
    return { safeTop, hudY: Math.round(safeTop + 20), boardPx, cell, ox, oy };
  }

  function spawnEgg(grid, N) {
    const empty = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (grid[r][c] === 0) empty.push([r, c]);
      }
    }
    if (empty.length === 0) return null;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    grid[r][c] = Math.random() < 0.88 ? 2 : 4;
    return { r, c };
  }

  function slideLine(arr) {
    const filtered = arr.filter((v) => v !== 0);
    const out = [];
    const mergedIndices = [];
    let gained = 0;
    for (let i = 0; i < filtered.length; i++) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const val = filtered[i] * 2;
        mergedIndices.push(out.length);
        out.push(val);
        gained += val;
        i++;
      } else {
        out.push(filtered[i]);
      }
    }
    while (out.length < arr.length) out.push(0);
    let moved = false;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] !== out[i]) moved = true;
    }
    return { out, moved, gained, mergedIndices };
  }

  function canMove(grid, N) {
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const v = grid[r][c];
        if (v === 0) return true;
        if (r + 1 < N && grid[r + 1][c] === v) return true;
        if (c + 1 < N && grid[r][c + 1] === v) return true;
      }
    }
    return false;
  }

  function getMaxTile(grid, N) {
    let m = 2;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (grid[r][c] > m) m = grid[r][c];
      }
    }
    return m;
  }

  function applyDirection(s, dir, api) {
    if (s.done) return;
    const N = s.N;
    let movedAny = false;
    let totalGain = 0;
    const pop = Array.from({ length: N }, () => Array(N).fill(0));

    if (dir === "left" || dir === "right") {
      for (let r = 0; r < N; r++) {
        const line = s.grid[r].slice();
        if (dir === "right") line.reverse();
        const res = slideLine(line);
        if (dir === "right") res.out.reverse();
        if (res.moved) movedAny = true;
        totalGain += res.gained;
        s.grid[r] = res.out;
        for (const idx of res.mergedIndices) {
          const c = dir === "right" ? N - 1 - idx : idx;
          pop[r][c] = 1;
        }
      }
    } else {
      for (let c = 0; c < N; c++) {
        const line = [];
        for (let r = 0; r < N; r++) line.push(s.grid[r][c]);
        if (dir === "down") line.reverse();
        const res = slideLine(line);
        if (dir === "down") res.out.reverse();
        if (res.moved) movedAny = true;
        totalGain += res.gained;
        for (let r = 0; r < N; r++) s.grid[r][c] = res.out[r];
        for (const idx of res.mergedIndices) {
          const r = dir === "down" ? N - 1 - idx : idx;
          pop[r][c] = 1;
        }
      }
    }

    if (!movedAny) return;

    s.moves += 1;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (pop[r][c]) s.popScale[r][c] = 0.28;
      }
    }
    const spawned = spawnEgg(s.grid, N);
    if (spawned) s.popScale[spawned.r][spawned.c] = -0.25;

    if (totalGain > 0) {
      s.score += totalGain;
      if (api && api.addScore) api.addScore(totalGain);
      playTone(api, 340 + Math.min(420, totalGain * 3), 0.1);
    } else {
      playTone(api, 220, 0.05);
    }

    const maxTile = getMaxTile(s.grid, N);
    s.maxTile = maxTile;
    if (maxTile >= s.targetValue && !s.done) {
      s.done = true;
      const bonus = 120;
      s.score += bonus;
      if (api && api.addScore) api.addScore(bonus);
      if (api && api.saveDino) api.saveDino(3);
      if (api && api.setProgress) api.setProgress(1);
      if (api && api.win) {
        api.win("Œuf cosmique 128 éclos !", {
          dinosSaved: 3,
          perfect: s.moves <= 75,
          stars: s.moves <= 65 ? 10 : undefined
        });
      }
      return;
    }

    if (!canMove(s.grid, N) && !s.done) {
      s.done = true;
      if (api && api.fail) {
        api.fail("Grille totalement bloquée ! (Max: " + maxTile + ")", { score: s.score });
      }
    }
  }

  window.DinoAlienGames.register("fusion_addition", {
    init(env) {
      const p = (env && env.params) || {};
      const N = 4;
      const targetValue = Math.max(64, Math.floor(Number(p.targetValue) || 128));
      const grid = Array.from({ length: N }, () => Array(N).fill(0));
      spawnEgg(grid, N);
      spawnEgg(grid, N);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        N,
        targetValue,
        grid,
        popScale: Array.from({ length: N }, () => Array(N).fill(0)),
        maxTile: getMaxTile(grid, N),
        moves: 0,
        score: 0,
        dragStart: null,
        dragConsumed: false,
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

      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          const v = s.popScale[r][c];
          if (Math.abs(v) > 0.005) s.popScale[r][c] = v * Math.max(0, 1 - dt * 10);
          else s.popScale[r][c] = 0;
        }
      }

      if (api && api.setProgress) {
        const prog = s.done ? 1 : Math.max(0, Math.min(1, (Math.log2(Math.max(2, s.maxTile)) - 1) / (Math.log2(s.targetValue) - 1)));
        api.setProgress(prog);
      }
      if (s.done) return;

      const jk = input.justKeys || {};
      if (jk.left || input.swipeLeft) { applyDirection(s, "left", api); return; }
      if (jk.right || input.swipeRight) { applyDirection(s, "right", api); return; }
      if (jk.up || input.swipeUp) { applyDirection(s, "up", api); return; }
      if (jk.down || input.swipeDown) { applyDirection(s, "down", api); return; }

      if (input.justDown) {
        s.dragStart = { x: input.x, y: input.y };
        s.dragConsumed = false;
      }
      if (input.down && s.dragStart && !s.dragConsumed) {
        const dx = input.x - s.dragStart.x;
        const dy = input.y - s.dragStart.y;
        if (Math.hypot(dx, dy) >= 30) {
          s.dragConsumed = true;
          if (Math.abs(dx) > Math.abs(dy)) {
            applyDirection(s, dx > 0 ? "right" : "left", api);
          } else {
            applyDirection(s, dy > 0 ? "down" : "up", api);
          }
        }
      }
      if (input.justUp) {
        s.dragStart = null;
        s.dragConsumed = false;
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#170e26");
      bg.addColorStop(1, "#090b18");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, Math.max(44, lay.ox - 28), lay.oy + lay.boardPx * 0.5, { scale: 0.6, time: s.time });
      }

      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);
      ctx.strokeRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);

      const pad = 6;
      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          const x = lay.ox + c * lay.cell + pad;
          const y = lay.oy + r * lay.cell + pad;
          const sz = lay.cell - pad * 2;
          ctx.fillStyle = "#1e293b";
          ctx.fillRect(x, y, sz, sz);

          const v = s.grid[r][c];
          if (v === 0) continue;
          const st = TILE_STYLE[v] || TILE_STYLE[128];
          const sc = 1 + (s.popScale[r][c] || 0);

          ctx.save();
          ctx.translate(x + sz * 0.5, y + sz * 0.5);
          ctx.scale(sc, sc);

          // Forme œuf néon
          ctx.fillStyle = st.bg;
          ctx.strokeStyle = st.stroke;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, 1, sz * 0.37, sz * 0.45, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = st.text;
          ctx.font = v >= 100 ? "900 22px system-ui, sans-serif" : "900 26px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(v), 0, 2);
          ctx.restore();
        }
      }

      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fed7aa";
      ctx.fillText("🥚 Max: " + s.maxTile + "/" + s.targetValue, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText("Score: " + s.score, s.W - 18, lay.hudY);

      ctx.textAlign = "center";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("Glisse dans une direction (ou flèches clavier)", s.W * 0.5, lay.oy + lay.boardPx + 20);
    }
  });
})();
