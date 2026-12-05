// Automate de Vie — Cibles Conway (games/automate_vie/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 18;
  const ROWS = 14;
  const CELL = 24;
  const GRID_W = COLS * CELL;
  const GRID_H = ROWS * CELL;
  const PAD_X = 12;
  const PAD_Y = 10;
  const VW = GRID_W + PAD_X * 2;
  const VH = GRID_H + PAD_Y * 2 + 56;

  // Zone de départ autorisée (colonnes 1..6, lignes 1..12)
  const ZONE = { c0: 1, c1: 6, r0: 1, r1: 12 };
  // Plan de planeur SE indicatif en fantôme
  const GHOST_GLIDER = [[3, 1], [4, 2], [2, 3], [3, 3], [4, 3]];

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(220, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - topY - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { safeTop, hudY, topY, scale, ox, oy };
  }

  function makeEmptyGrid() {
    const g = [];
    for (let r = 0; r < ROWS; r++) g.push(new Uint8Array(COLS));
    return g;
  }

  function cloneGrid(src) {
    const g = [];
    for (let r = 0; r < ROWS; r++) g.push(new Uint8Array(src[r]));
    return g;
  }

  function countCells(grid) {
    let n = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) if (grid[r][c]) n++;
    }
    return n;
  }

  function inStartZone(c, r) {
    return c >= ZONE.c0 && c <= ZONE.c1 && r >= ZONE.r0 && r <= ZONE.r1;
  }

  function stepConway(grid) {
    const next = makeEmptyGrid();
    let alive = 0;
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        let nb = 0;
        for (let dr = -1; dr <= 1; dr++) {
          for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            const nr = r + dr;
            const nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && grid[nr][nc]) nb++;
          }
        }
        const cur = grid[r][c] === 1;
        if ((cur && (nb === 2 || nb === 3)) || (!cur && nb === 3)) {
          next[r][c] = 1;
          alive++;
        }
      }
    }
    return { next, alive };
  }

  function spawnSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 35 + Math.random() * 110;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.5,
        maxLife: 0.5,
        col
      });
    }
  }

  function getButtons() {
    const by = PAD_Y + GRID_H + 12;
    const bh = 38;
    return {
      run: { x: PAD_X, y: by, w: 158, h: bh },
      reset: { x: PAD_X + 168, y: by, w: 126, h: bh },
      clear: { x: PAD_X + 304, y: by, w: 128, h: bh }
    };
  }

  function hitBtn(b, x, y) {
    return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
  }

  function resetToSeed(s) {
    s.grid = cloneGrid(s.seedGrid);
    s.gen = 0;
    s.running = false;
    s.stepAcc = 0;
    s.statusMsg = "";
    for (const t of s.targets) t.hit = false;
  }

  window.DinoAlienGames.register("automate_vie", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const maxCells = Math.max(6, Math.floor(Number(p.maxCells) || 12));
      const maxGen = Math.max(20, Math.floor(Number(p.maxGen) || 60));

      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        cols: COLS, rows: ROWS, cell: CELL,
        padX: PAD_X, padY: PAD_Y,
        zone: ZONE,
        grid: makeEmptyGrid(),
        seedGrid: makeEmptyGrid(),
        targets: [
          { c: 7, r: 6, hit: false },
          { c: 10, r: 9, hit: false },
          { c: 13, r: 11, hit: false }
        ],
        cursor: { c: 3, r: 2 },
        maxCells,
        maxGen,
        placedCount: 0,
        gen: 0,
        running: false,
        stepAcc: 0,
        statusMsg: "",
        particles: [],
        attempts: 1,
        dinosSaved: 0,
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

      const lay = getLayout(s, api);
      const vxPtr = (input.x - lay.ox) / lay.scale;
      const vyPtr = (input.y - lay.oy) / lay.scale;
      const btns = getButtons();

      // Navigation curseur clavier
      if (input.justKeys) {
        if (input.justKeys.left) s.cursor.c = Math.max(ZONE.c0, s.cursor.c - 1);
        if (input.justKeys.right) s.cursor.c = Math.min(ZONE.c1, s.cursor.c + 1);
        if (input.justKeys.up) s.cursor.r = Math.max(ZONE.r0, s.cursor.r - 1);
        if (input.justKeys.down) s.cursor.r = Math.min(ZONE.r1, s.cursor.r + 1);
        if (input.justKeys.action) {
          if (s.running) {
            s.running = false;
          } else {
            if (s.gen > 0) resetToSeed(s);
            const cur = s.grid[s.cursor.r][s.cursor.c];
            if (cur === 1) {
              s.grid[s.cursor.r][s.cursor.c] = 0;
            } else if (countCells(s.grid) < s.maxCells) {
              s.grid[s.cursor.r][s.cursor.c] = 1;
            }
            s.seedGrid = cloneGrid(s.grid);
            s.placedCount = countCells(s.seedGrid);
          }
        }
      }

      // Clics pointeur (boutons ou grille)
      if (input.justDown) {
        if (hitBtn(btns.run, vxPtr, vyPtr)) {
          if (!s.running) {
            if (s.gen >= s.maxGen || countCells(s.grid) === 0) {
              resetToSeed(s);
              s.attempts += 1;
            }
            if (countCells(s.grid) > 0) {
              if (s.gen === 0) s.seedGrid = cloneGrid(s.grid);
              s.running = true;
              s.statusMsg = "";
              if (api && api.audio && api.audio.playTick) api.audio.playTick();
            } else {
              s.statusMsg = "Place des cellules d'abord !";
            }
          } else {
            s.running = false;
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }
        } else if (hitBtn(btns.reset, vxPtr, vyPtr)) {
          resetToSeed(s);
          s.attempts += 1;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        } else if (hitBtn(btns.clear, vxPtr, vyPtr)) {
          s.grid = makeEmptyGrid();
          s.seedGrid = makeEmptyGrid();
          s.placedCount = 0;
          s.gen = 0;
          s.running = false;
          s.statusMsg = "";
          for (const t of s.targets) t.hit = false;
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        } else if (!s.running) {
          const gc = Math.floor((vxPtr - PAD_X) / CELL);
          const gr = Math.floor((vyPtr - PAD_Y) / CELL);
          if (inStartZone(gc, gr)) {
            if (s.gen > 0) resetToSeed(s);
            s.cursor.c = gc;
            s.cursor.r = gr;
            if (s.grid[gr][gc] === 1) {
              s.grid[gr][gc] = 0;
              s.statusMsg = "";
              if (api && api.audio && api.audio.playTick) api.audio.playTick();
            } else if (countCells(s.grid) < s.maxCells) {
              s.grid[gr][gc] = 1;
              s.statusMsg = "";
              if (api && api.audio && api.audio.playTick) api.audio.playTick();
            } else {
              s.statusMsg = `Max ${s.maxCells} cellules !`;
            }
            s.seedGrid = cloneGrid(s.grid);
            s.placedCount = countCells(s.seedGrid);
          }
        }
      }

      // Simulation Conway
      if (s.running) {
        s.stepAcc += dt;
        if (s.stepAcc >= 0.13) {
          s.stepAcc -= 0.13;
          const res = stepConway(s.grid);
          s.grid = res.next;
          s.gen += 1;

          for (const t of s.targets) {
            if (!t.hit && s.grid[t.r][t.c] === 1) {
              t.hit = true;
              s.dinosSaved += 1;
              spawnSparks(s, PAD_X + (t.c + 0.5) * CELL, PAD_Y + (t.r + 0.5) * CELL, "#4ade80", 14);
              if (api && api.saveDino) api.saveDino(1);
              if (api && api.addScore) api.addScore(80);
              if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
            }
          }

          const hits = s.targets.filter((t) => t.hit).length;
          if (hits === s.targets.length) {
            s.done = true;
            s.running = false;
            if (api && api.setProgress) api.setProgress(1);
            if (api && api.addScore) api.addScore(180);
            if (api && api.audio && api.audio.playWin) api.audio.playWin();
            if (api && api.win) {
              api.win("Les 3 cibles ont été activées !", {
                dinosSaved: s.dinosSaved,
                perfect: s.attempts === 1 && s.placedCount <= 6,
                stars: s.placedCount <= 6 ? 10 : 8
              });
            }
            return;
          }

          if (res.alive === 0) {
            s.running = false;
            s.statusMsg = "Extinction ! Modifie ou Reset";
            if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
          } else if (s.gen >= s.maxGen) {
            s.running = false;
            s.statusMsg = "Gén. 60 atteinte ! Modifie ou Reset";
            if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
          }
        }
      }

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const hits = s.targets.filter((t) => t.hit).length;
      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, hits / s.targets.length)));
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#130b26");
      bg.addColorStop(1, "#050711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "rgba(10, 14, 28, 0.92)";
      ctx.strokeStyle = "rgba(168, 85, 247, 0.45)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Grille
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath();
        ctx.moveTo(PAD_X, PAD_Y + r * CELL);
        ctx.lineTo(PAD_X + GRID_W, PAD_Y + r * CELL);
        ctx.stroke();
      }
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath();
        ctx.moveTo(PAD_X + c * CELL, PAD_Y);
        ctx.lineTo(PAD_X + c * CELL, PAD_Y + GRID_H);
        ctx.stroke();
      }

      // Zone de départ
      const zx = PAD_X + ZONE.c0 * CELL;
      const zy = PAD_Y + ZONE.r0 * CELL;
      const zw = (ZONE.c1 - ZONE.c0 + 1) * CELL;
      const zh = (ZONE.r1 - ZONE.r0 + 1) * CELL;
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fillRect(zx, zy, zw, zh);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = s.running ? "rgba(56, 189, 248, 0.25)" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(zx, zy, zw, zh);
      ctx.restore();

      // Indice fantôme du planeur si grille vide
      if (!s.running && s.placedCount === 0 && s.gen === 0) {
        ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
        ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
        ctx.lineWidth = 1.4;
        for (const [gc, gr] of GHOST_GLIDER) {
          ctx.fillRect(PAD_X + gc * CELL + 4, PAD_Y + gr * CELL + 4, CELL - 8, CELL - 8);
          ctx.strokeRect(PAD_X + gc * CELL + 4, PAD_Y + gr * CELL + 4, CELL - 8, CELL - 8);
        }
      }

      // Cibles lumineuses
      for (const t of s.targets) {
        const cx = PAD_X + (t.c + 0.5) * CELL;
        const cy = PAD_Y + (t.r + 0.5) * CELL;
        ctx.fillStyle = t.hit ? "rgba(74, 222, 128, 0.32)" : "rgba(250, 204, 21, 0.2)";
        ctx.strokeStyle = t.hit ? "#4ade80" : "#facc15";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, CELL * 0.44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Cellules vivantes
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          if (s.grid[r][c] === 1) {
            ctx.fillStyle = "#c084fc";
            ctx.strokeStyle = "#f3e8ff";
            ctx.lineWidth = 1.4;
            ctx.fillRect(PAD_X + c * CELL + 3, PAD_Y + r * CELL + 3, CELL - 6, CELL - 6);
            ctx.strokeRect(PAD_X + c * CELL + 3, PAD_Y + r * CELL + 3, CELL - 6, CELL - 6);
          }
        }
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      // Bannière statut si pause/extinction
      if (s.statusMsg) {
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.fillRect(PAD_X + 34, PAD_Y + GRID_H - 36, GRID_W - 68, 28);
        ctx.fillStyle = "#fde047";
        ctx.font = "800 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(s.statusMsg, VW * 0.5, PAD_Y + GRID_H - 22);
      }

      // Boutons de contrôle
      const btns = getButtons();
      const drawBtn = (b, label, fill, stroke) => {
        ctx.fillStyle = fill;
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeRect(b.x, b.y, b.w, b.h);
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, b.x + b.w * 0.5, b.y + b.h * 0.5);
      };
      drawBtn(btns.run, s.running ? "⏸ Pause" : "▶ Lancer", s.running ? "#b45309" : "#15803d", s.running ? "#fbbf24" : "#4ade80");
      drawBtn(btns.reset, "↺ Reset", "#1e293b", "#38bdf8");
      drawBtn(btns.clear, "🗑 Effacer", "#3f1d2b", "#fb7185");

      ctx.restore();

      // HUD
      const hits = s.targets.filter((t) => t.hit).length;
      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🦠 Cibles ${hits}/3 • Gén. ${s.gen}/${s.maxGen}`, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.placedCount >= s.maxCells ? "#fde047" : "#d8b4fe";
      ctx.fillText(`Cellules ${s.placedCount}/${s.maxCells}`, s.W - 18, lay.hudY);
    }
  });
})();
