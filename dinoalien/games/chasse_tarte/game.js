// Pousse-Blocs — Chasse à la Tarte (games/chasse_tarte/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 9;
  const ROWS = 7;

  // 0=vide, 1=bloc poussable (1 fois), 9=mur fixe, 2=alien, 3=tarte dorée, 4=drone chasseur
  const LEVELS = [
    [
      [2, 0, 0, 0, 9, 0, 0, 0, 3],
      [0, 9, 1, 0, 1, 0, 9, 0, 0],
      [0, 0, 0, 0, 0, 0, 1, 0, 4],
      [9, 1, 9, 0, 9, 0, 9, 1, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 9, 1, 0, 9, 0, 1, 9, 0],
      [4, 0, 0, 0, 0, 0, 0, 0, 0]
    ],
    [
      [3, 0, 9, 0, 0, 0, 9, 0, 4],
      [0, 1, 0, 0, 1, 0, 0, 0, 0],
      [0, 9, 0, 9, 0, 9, 1, 9, 0],
      [0, 0, 0, 0, 2, 0, 0, 0, 0],
      [0, 9, 1, 9, 0, 9, 0, 9, 0],
      [0, 0, 0, 0, 1, 0, 0, 1, 0],
      [4, 0, 9, 0, 0, 0, 9, 0, 0]
    ],
    [
      [4, 0, 1, 0, 0, 0, 1, 0, 3],
      [0, 9, 0, 9, 1, 9, 0, 9, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [2, 0, 1, 0, 9, 0, 1, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 9, 0, 9, 1, 9, 0, 9, 0],
      [4, 0, 1, 0, 0, 0, 1, 0, 0]
    ]
  ];

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getLayout(s) {
    const top = getSafeTop(s);
    const padX = 16;
    const hudH = 44;
    const availW = Math.max(180, s.W - padX * 2);
    const availH = Math.max(140, s.H - top - hudH - 22);
    const cell = Math.floor(Math.min(availW / COLS, availH / ROWS));
    const ox = Math.round((s.W - cell * COLS) * 0.5);
    const oy = Math.round(top + hudH + (availH - cell * ROWS) * 0.5);
    return { top, cell, ox, oy };
  }

  function inBounds(r, c) {
    return r >= 0 && r < ROWS && c >= 0 && c < COLS;
  }

  function loadLevel(s, idx) {
    s.levelIdx = idx % LEVELS.length;
    s.board = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    s.entities = [];
    s.hunters = [];
    s.player = null;
    s.goal = null;
    s.lockT = 0;

    const data = LEVELS[s.levelIdx];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = data[r][c];
        if (!v) continue;
        const type = v === 1 ? "block" : v === 9 ? "wall" : v === 2 ? "player" : v === 3 ? "pie" : "hunter";
        const item = {
          type,
          row: r,
          col: c,
          vx: c,
          vy: r,
          ml: v === 1 ? 1 : 0,
          spiked: false
        };
        s.board[r][c] = item;
        s.entities.push(item);
        if (type === "player") s.player = item;
        else if (type === "pie") s.goal = item;
        else if (type === "hunter") s.hunters.push(item);
      }
    }
  }

  function moveCell(s, fr, fc, tr, tc) {
    const it = s.board[fr][fc];
    s.board[fr][fc] = null;
    s.board[tr][tc] = it;
    it.row = tr;
    it.col = tc;
  }

  function calcDist(s, sr, sc) {
    const dist = Array.from({ length: ROWS }, () => Array(COLS).fill(9999));
    dist[sr][sc] = 0;
    const q = [[sr, sc]];
    const dirs = [[-1, 0], [0, 1], [1, 0], [0, -1]];
    let head = 0;
    while (head < q.length) {
      const [r, c] = q[head++];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        const cell = s.board[nr][nc];
        let w = 1;
        if (cell) {
          if (cell.type === "block" || cell.type === "wall" || cell.type === "pie") continue;
          if (cell.type === "hunter") w = 2;
        }
        if (dist[r][c] + w < dist[nr][nc]) {
          dist[nr][nc] = dist[r][c] + w;
          q.push([nr, nc]);
        }
      }
    }
    return dist;
  }

  function tryMove(s, dx, dy, api) {
    if (s.lockT > 0 || !s.player) return;
    const nr = s.player.row + dy;
    const nc = s.player.col + dx;
    if (!inBounds(nr, nc)) return;

    const target = s.board[nr][nc];
    if (target && target.type === "wall") {
      api.audio.playTick();
      return;
    }
    if (target && target.type === "block") {
      if (target.ml <= 0) {
        api.audio.playTick();
        return;
      }
      const br = s.player.row + 2 * dy;
      const bc = s.player.col + 2 * dx;
      if (!inBounds(br, bc) || s.board[br][bc] !== null) {
        api.audio.playTick();
        return;
      }
      moveCell(s, nr, nc, br, bc);
      target.ml -= 1;
    }

    s.moves += 1;
    moveCell(s, s.player.row, s.player.col, nr, nc);
    api.audio.playTick();

    if (target && target.type === "pie") {
      s.piesCaught += 1;
      s.score += 120;
      s.dinosSaved += 1;
      api.addScore(120);
      api.saveDino(1);
      api.audio.playCoin();
      api.setProgress(Math.min(1, s.piesCaught / s.targetPies));
      if (s.piesCaught >= s.targetPies) {
        const bonus = s.lives * 25;
        s.score += bonus;
        api.addScore(bonus);
        api.win("Toutes les tartes attrapées !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
        return;
      }
      s.banner = "TARTE " + s.piesCaught + "/" + s.targetPies + " !";
      s.pendingReload = s.levelIdx + 1;
      s.lockT = 0.65;
      return;
    }

    if (target && target.type === "hunter") {
      onCaught(s, api);
      return;
    }

    // Déplacement des 2 drones chasseurs
    const pDist = calcDist(s, s.player.row, s.player.col);
    const gDist = calcDist(s, s.goal.row, s.goal.col);
    const dirs = [[0, 0], [-1, 0], [0, 1], [1, 0], [0, -1]];

    for (const h of s.hunters) {
      let minV = 9999;
      let best = 0;
      for (let i = 0; i < dirs.length; i++) {
        const r = h.row + dirs[i][0];
        const c = h.col + dirs[i][1];
        if (!inBounds(r, c)) continue;
        const cell = s.board[r][c];
        if (cell && cell.type === "hunter" && !(r === h.row && c === h.col)) continue;
        if (cell && (cell.type === "block" || cell.type === "wall" || cell.type === "pie")) continue;
        const v = pDist[r][c];
        if (v <= minV) {
          if (v === minV) {
            const pr = h.row + dirs[best][0];
            const pc = h.col + dirs[best][1];
            if (gDist[r][c] > gDist[pr][pc]) continue;
          }
          best = i;
          minV = v;
        }
      }
      if (minV < 9999) {
        const hr = h.row + dirs[best][0];
        const hc = h.col + dirs[best][1];
        if (hr !== h.row || hc !== h.col) {
          moveCell(s, h.row, h.col, hr, hc);
        }
        h.spiked = minV < 4;
        if (h.row === s.player.row && h.col === s.player.col) {
          onCaught(s, api);
          return;
        }
      }
    }
  }

  function onCaught(s, api) {
    s.lives -= 1;
    api.audio.playFail();
    if (s.lives <= 0) {
      api.fail("Capturé par les drones !", { score: s.score, dinosSaved: s.dinosSaved });
      return;
    }
    s.banner = "ATTRAPÉ !";
    s.pendingReload = s.levelIdx;
    s.lockT = 0.7;
  }

  window.DinoAlienGames.register("chasse_tarte", {
    init(env) {
      const p = env.params || {};
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const targetPies = Math.max(1, Math.floor(Number(p.targetPies) || 3));
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: getSafeTop(null, env),
        board: [],
        entities: [],
        hunters: [],
        player: null,
        goal: null,
        levelIdx: 0,
        piesCaught: 0,
        targetPies,
        lives: maxLives,
        maxLives,
        moves: 0,
        score: 0,
        dinosSaved: 0,
        lockT: 0,
        pendingReload: -1,
        banner: "",
        swipedThisTouch: false,
        time: 0
      };
      loadLevel(state, 0);
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      s.time += dt;

      // Interpolation fluide des cases
      const slideSpd = 14 * dt;
      for (const it of s.entities) {
        it.vx += Math.max(-slideSpd, Math.min(slideSpd, it.col - it.vx));
        it.vy += Math.max(-slideSpd, Math.min(slideSpd, it.row - it.vy));
      }

      if (s.lockT > 0) {
        s.lockT -= dt;
        if (s.lockT <= 0) {
          s.lockT = 0;
          s.banner = "";
          if (s.pendingReload >= 0) {
            const next = s.pendingReload;
            s.pendingReload = -1;
            loadLevel(s, next);
          }
        }
        return;
      }

      // Clavier
      if (input.justKeys.left) tryMove(s, -1, 0, api);
      else if (input.justKeys.right) tryMove(s, 1, 0, api);
      else if (input.justKeys.up) tryMove(s, 0, -1, api);
      else if (input.justKeys.down) tryMove(s, 0, 1, api);

      // Tactile / Souris (Swipe OU Tap direction par rapport à l'alien)
      if (input.justDown) {
        s.swipedThisTouch = false;
      }
      if (!s.swipedThisTouch) {
        if (input.swipeLeft) { s.swipedThisTouch = true; tryMove(s, -1, 0, api); }
        else if (input.swipeRight) { s.swipedThisTouch = true; tryMove(s, 1, 0, api); }
        else if (input.swipeUp) { s.swipedThisTouch = true; tryMove(s, 0, -1, api); }
        else if (input.swipeDown) { s.swipedThisTouch = true; tryMove(s, 0, 1, api); }
      }

      if (input.justUp && !s.swipedThisTouch) {
        const lay = getLayout(s);
        // Bouton Reset niveau en haut à droite sous safeTop
        if (input.x >= s.W - 108 && input.y >= lay.top + 4 && input.y <= lay.top + 38) {
          loadLevel(s, s.levelIdx);
          api.audio.playTick();
          return;
        }
        if (s.player) {
          const px = lay.ox + (s.player.col + 0.5) * lay.cell;
          const py = lay.oy + (s.player.row + 0.5) * lay.cell;
          const dx = input.x - px;
          const dy = input.y - py;
          if (Math.hypot(dx, dy) > 8) {
            if (Math.abs(dx) > Math.abs(dy)) tryMove(s, dx > 0 ? 1 : -1, 0, api);
            else tryMove(s, 0, dy > 0 ? 1 : -1, api);
          }
        }
      }
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      s.safeTop = top;
      const lay = getLayout(s);
      const hudY = Math.round(top + 20);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#0b1222");
      g.addColorStop(1, "#1b142c");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Damier 9x7
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#132038" : "#0e172a";
          ctx.fillRect(lay.ox + c * lay.cell, lay.oy + r * lay.cell, lay.cell, lay.cell);
          ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
          ctx.lineWidth = 1;
          ctx.strokeRect(lay.ox + c * lay.cell, lay.oy + r * lay.cell, lay.cell, lay.cell);
        }
      }

      // Tarte dorée
      if (s.goal) {
        const gx = lay.ox + (s.goal.vx + 0.5) * lay.cell;
        const gy = lay.oy + (s.goal.vy + 0.5) * lay.cell;
        const rad = lay.cell * 0.36;
        ctx.save();
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#ea580c";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(gx, gy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fffbeb";
        ctx.font = `900 ${Math.max(14, Math.round(lay.cell * 0.45))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🥧", gx, gy + 1);
        ctx.restore();
      }

      // Blocs mobiles & murs fixes
      for (const it of s.entities) {
        if (it.type !== "block" && it.type !== "wall") continue;
        const bx = lay.ox + it.vx * lay.cell + 3;
        const by = lay.oy + it.vy * lay.cell + 3;
        const bs = lay.cell - 6;
        const movable = it.type === "block" && it.ml > 0;
        ctx.fillStyle = movable ? "#1d4ed8" : "#334155";
        ctx.strokeStyle = movable ? "#60a5fa" : "#64748b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx, by, bs, bs, 6);
        ctx.fill();
        ctx.stroke();
        if (movable) {
          ctx.fillStyle = "#93c5fd";
          ctx.fillRect(bx + bs * 0.28, by + bs * 0.28, bs * 0.44, bs * 0.44);
        }
      }

      // Alien joueur
      if (s.player) {
        const px = lay.ox + (s.player.vx + 0.5) * lay.cell;
        const py = lay.oy + (s.player.vy + 0.5) * lay.cell;
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.42, lay.cell / 58), time: s.time });
        }
      }

      // 2 Drones chasseurs
      for (const h of s.hunters) {
        const hx = lay.ox + (h.vx + 0.5) * lay.cell;
        const hy = lay.oy + (h.vy + 0.5) * lay.cell;
        const hr = lay.cell * 0.34;
        ctx.save();
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(hx, hy, hr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(hx - hr * 0.32, hy - 2, 3, 0, Math.PI * 2);
        ctx.arc(hx + hr * 0.32, hy - 2, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // HUD + Bouton Reset niveau sous safeTop
      ctx.fillStyle = "#fed7aa";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🥧 " + s.piesCaught + "/" + s.targetPies + "   " + "❤️".repeat(Math.max(0, s.lives)), 20, hudY);

      ctx.fillStyle = "rgba(251, 146, 60, 0.22)";
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(s.W - 104, top + 6, 88, 28, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffedd5";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("↺ Niv.", s.W - 60, top + 24);

      if (s.lockT > 0 && s.banner) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
        ctx.beginPath();
        ctx.roundRect(s.W * 0.5 - 110, lay.oy + lay.cell * ROWS * 0.5 - 26, 220, 52, 12);
        ctx.fill();
        ctx.fillStyle = "#fde047";
        ctx.font = "900 20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.banner, s.W * 0.5, lay.oy + lay.cell * ROWS * 0.5 + 7);
      }
    }
  });
})();
