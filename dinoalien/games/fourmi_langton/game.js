// Fourmi de Langton — Circuit Œufs (games/fourmi_langton/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const DIRS = [
    { x: 0, y: -1 }, // 0: Haut
    { x: 1, y: 0 },  // 1: Droite
    { x: 0, y: 1 },  // 2: Bas
    { x: -1, y: 0 }  // 3: Gauche
  ];

  const LEVELS = [
    {
      name: "Niveau 1",
      maxTiles: 2,
      ant: { x: 2, y: 4, dir: 1 },
      fixed: [[2, 4]],
      rocks: [[3, 4]],
      eggs: [[4, 2]]
    },
    {
      name: "Niveau 2",
      maxTiles: 3,
      ant: { x: 1, y: 4, dir: 1 },
      fixed: [[2, 3], [3, 3]],
      rocks: [[0, 4]],
      eggs: [[3, 2], [5, 4]]
    },
    {
      name: "Niveau 3",
      maxTiles: 4,
      ant: { x: 1, y: 6, dir: 1 },
      fixed: [[1, 6], [3, 4]],
      rocks: [[2, 6], [3, 5], [5, 3]],
      eggs: [[3, 4], [5, 1]]
    }
  ];

  function key(x, y) {
    return x + "," + y;
  }

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const topY = safeTop + 40;
    const btnH = 44;
    const availW = Math.max(200, (s.W || 600) - 24);
    const availH = Math.max(200, (s.H || 600) - topY - btnH - 28);
    const boardSize = Math.min(availW, availH);
    const cell = boardSize / s.gridSize;
    const ox = ((s.W || 600) - boardSize) * 0.5;
    const oy = topY + (availH - boardSize) * 0.5;
    const btnY = oy + boardSize + 12;
    const btnW = Math.min(boardSize, 340);
    const btnX = ((s.W || 600) - btnW) * 0.5;
    return { safeTop, topY, boardSize, cell, ox, oy, btnX, btnY, btnW, btnH };
  }

  function playNote(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.08, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function addBurst(s, gx, gy, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.5 + Math.random() * 2.8;
      s.particles.push({
        gx: gx + 0.5,
        gy: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45,
        maxLife: 0.45,
        col
      });
    }
  }

  function buildGridFromLevel(lvl, G, placedSet) {
    const grid = new Int8Array(G * G);
    for (const f of lvl.fixed) grid[f[1] * G + f[0]] = 1;
    for (const r of lvl.rocks) grid[r[1] * G + r[0]] = -1;
    for (const pk of placedSet) {
      const parts = pk.split(",");
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (grid[y * G + x] !== -1) grid[y * G + x] = 1;
    }
    return grid;
  }

  function loadLevel(s, idx, keepPlaced) {
    const lvl = LEVELS[idx];
    s.levelIdx = idx;
    s.phase = "edit"; // "edit" | "run" | "stuck" | "clear"
    s.statusMsg = "Pose ≤ " + lvl.maxTiles + " dalles puis appuie sur Lancer";
    s.ant = { x: lvl.ant.x, y: lvl.ant.y, dir: lvl.ant.dir };
    s.trail = [[lvl.ant.x, lvl.ant.y]];
    s.steps = 0;
    s.stepAccum = 0;
    s.clearTimer = 0;
    s.fixedSet = new Set(lvl.fixed.map((p) => key(p[0], p[1])));
    s.rockSet = new Set(lvl.rocks.map((p) => key(p[0], p[1])));
    s.eggSet = new Set(lvl.eggs.map((p) => key(p[0], p[1])));
    s.eggsLeft = new Set(s.eggSet);
    if (!keepPlaced) s.placedSet = new Set();
    s.grid = buildGridFromLevel(lvl, s.gridSize, s.placedSet);
    s.cursor = { x: lvl.ant.x, y: lvl.ant.y };
  }

  function computePreview(s, maxPreviewSteps) {
    const G = s.gridSize;
    const grid = new Int8Array(s.grid);
    let x = s.ant.x;
    let y = s.ant.y;
    let dir = s.ant.dir;
    const pts = [[x, y]];
    for (let i = 0; i < maxPreviewSteps; i++) {
      if (x < 0 || x >= G || y < 0 || y >= G) break;
      const idx = y * G + x;
      if (grid[idx] === -1) break;
      if (grid[idx] === 0) {
        dir = (dir + 1) % 4;
        grid[idx] = 1;
      } else {
        dir = (dir + 3) % 4;
        grid[idx] = 0;
      }
      x += DIRS[dir].x;
      y += DIRS[dir].y;
      if (x < 0 || x >= G || y < 0 || y >= G) break;
      pts.push([x, y]);
    }
    return pts;
  }

  function stepAnt(s, api) {
    const G = s.gridSize;
    const x = s.ant.x;
    const y = s.ant.y;
    if (x < 0 || x >= G || y < 0 || y >= G) {
      s.phase = "stuck";
      s.statusMsg = "Sortie de grille ! Appuie sur Reset";
      playNote(api, 150, 0.2, "sawtooth");
      return;
    }
    const idx = y * G + x;
    if (s.grid[idx] === -1) {
      s.phase = "stuck";
      s.statusMsg = "Obstacle touché ! Appuie sur Reset";
      playNote(api, 150, 0.2, "sawtooth");
      return;
    }

    const k = key(x, y);
    if (s.eggsLeft.has(k)) {
      s.eggsLeft.delete(k);
      s.score += 60;
      if (api && api.addScore) api.addScore(60);
      if (api && api.saveDino) api.saveDino(1);
      addBurst(s, x, y, "#fde047", 16);
      playNote(api, 660, 0.14, "sine");
      if (s.eggsLeft.size === 0) {
        s.phase = "clear";
        s.clearTimer = 0.75;
        s.statusMsg = LEVELS[s.levelIdx].name + " réussi !";
        playNote(api, 880, 0.2, "triangle");
        return;
      }
    }

    if (s.grid[idx] === 0) {
      s.ant.dir = (s.ant.dir + 1) % 4;
      s.grid[idx] = 1;
    } else {
      s.ant.dir = (s.ant.dir + 3) % 4;
      s.grid[idx] = 0;
    }

    s.ant.x += DIRS[s.ant.dir].x;
    s.ant.y += DIRS[s.ant.dir].y;
    s.steps += 1;
    s.trail.push([s.ant.x, s.ant.y]);
    if (s.trail.length > 60) s.trail.shift();
    playNote(api, s.grid[idx] === 1 ? 360 : 280, 0.04, "triangle");

    if (s.ant.x < 0 || s.ant.x >= G || s.ant.y < 0 || s.ant.y >= G || s.grid[s.ant.y * G + s.ant.x] === -1) {
      s.phase = "stuck";
      s.statusMsg = "Trajet bloqué ! Appuie sur Reset";
      playNote(api, 150, 0.2, "sawtooth");
    } else if (s.steps >= 140) {
      s.phase = "stuck";
      s.statusMsg = "Boucle infinie ! Appuie sur Reset";
      playNote(api, 160, 0.2, "sawtooth");
    }
  }

  function toggleTile(s, gx, gy, api) {
    if (s.phase !== "edit") return;
    const lvl = LEVELS[s.levelIdx];
    const k = key(gx, gy);
    if (s.fixedSet.has(k) || s.rockSet.has(k)) {
      playNote(api, 140, 0.06, "sine");
      return;
    }
    if (s.placedSet.has(k)) {
      s.placedSet.delete(k);
      playNote(api, 310, 0.06, "sine");
    } else if (s.placedSet.size < lvl.maxTiles) {
      s.placedSet.add(k);
      playNote(api, 520, 0.07, "sine");
    } else {
      s.statusMsg = "Budget max (" + lvl.maxTiles + ") atteint !";
      playNote(api, 170, 0.08, "sawtooth");
      return;
    }
    s.grid = buildGridFromLevel(lvl, s.gridSize, s.placedSet);
  }

  function toggleLaunchOrReset(s, api) {
    if (s.done || s.phase === "clear") return;
    if (s.phase === "edit") {
      s.phase = "run";
      s.statusMsg = "Simulation en cours...";
      playNote(api, 580, 0.1, "triangle");
    } else {
      s.attempts += 1;
      loadLevel(s, s.levelIdx, true);
      playNote(api, 340, 0.08, "sine");
    }
  }

  window.DinoAlienGames.register("fourmi_langton", {
    init(env) {
      const p = (env && env.params) || {};
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        gridSize: Math.max(9, Math.min(11, Math.floor(Number(p.gridSize) || 9))),
        stepRate: Math.max(4, Math.min(14, Number(p.stepRate) || 7.5)),
        levelIdx: 0,
        phase: "edit",
        statusMsg: "",
        ant: { x: 0, y: 0, dir: 1 },
        trail: [],
        steps: 0,
        stepAccum: 0,
        clearTimer: 0,
        attempts: 0,
        score: 0,
        time: 0,
        particles: [],
        done: false,
        won: false
      };
      loadLevel(state, 0, false);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const lvl = LEVELS[s.levelIdx];
      const totalEggs = Math.max(1, lvl.eggs.length);
      const collected = totalEggs - s.eggsLeft.size;
      const prog = (s.levelIdx + collected / totalEggs) / LEVELS.length;
      if (api && api.setProgress) api.setProgress(Math.max(0, Math.min(1, prog)));

      if (s.done) return;

      if (s.phase === "clear") {
        s.clearTimer -= dt;
        if (s.clearTimer <= 0) {
          if (s.levelIdx + 1 < LEVELS.length) {
            loadLevel(s, s.levelIdx + 1, false);
          } else {
            s.done = true;
            s.won = true;
            const bonus = 120;
            s.score += bonus;
            if (api && api.addScore) api.addScore(bonus);
            if (api && api.setProgress) api.setProgress(1);
            if (api && api.win) {
              api.win("Tous les circuits de Langton validés !", {
                dinosSaved: 5,
                perfect: s.attempts === 0
              });
            }
            return;
          }
        }
        return;
      }

      if (s.phase === "run") {
        s.stepAccum += dt * s.stepRate;
        while (s.stepAccum >= 1 && s.phase === "run") {
          s.stepAccum -= 1;
          stepAnt(s, api);
        }
      }

      const lay = getLayout(s, api);
      if (input.justDown) {
        const mainW = lay.btnW * 0.64;
        const clrX = lay.btnX + lay.btnW * 0.67;
        const clrW = lay.btnW * 0.33;

        if (input.x >= lay.btnX && input.x <= lay.btnX + mainW && input.y >= lay.btnY && input.y <= lay.btnY + lay.btnH) {
          toggleLaunchOrReset(s, api);
          return;
        }
        if (input.x >= clrX && input.x <= clrX + clrW && input.y >= lay.btnY && input.y <= lay.btnY + lay.btnH) {
          if (s.phase === "edit") {
            s.placedSet.clear();
            s.grid = buildGridFromLevel(lvl, s.gridSize, s.placedSet);
            playNote(api, 260, 0.08, "sine");
          } else {
            loadLevel(s, s.levelIdx, false);
          }
          return;
        }
        if (input.x >= lay.ox && input.x <= lay.ox + lay.boardSize && input.y >= lay.oy && input.y <= lay.oy + lay.boardSize) {
          const gx = Math.max(0, Math.min(s.gridSize - 1, Math.floor((input.x - lay.ox) / lay.cell)));
          const gy = Math.max(0, Math.min(s.gridSize - 1, Math.floor((input.y - lay.oy) / lay.cell)));
          s.cursor.x = gx;
          s.cursor.y = gy;
          toggleTile(s, gx, gy, api);
          return;
        }
      }

      if (input.justKeys) {
        if (input.justKeys.left) s.cursor.x = Math.max(0, s.cursor.x - 1);
        if (input.justKeys.right) s.cursor.x = Math.min(s.gridSize - 1, s.cursor.x + 1);
        if (input.justKeys.up) s.cursor.y = Math.max(0, s.cursor.y - 1);
        if (input.justKeys.down) s.cursor.y = Math.min(s.gridSize - 1, s.cursor.y + 1);
        if (input.justKeys.action) toggleLaunchOrReset(s, api);
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);
      const lvl = LEVELS[s.levelIdx] || LEVELS[0];

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, "#0d1f18");
      bg.addColorStop(1, "#04080e");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Grid panel
      ctx.fillStyle = "rgba(8, 15, 22, 0.94)";
      ctx.strokeStyle = "#a3e635";
      ctx.lineWidth = 2.5;
      ctx.fillRect(lay.ox, lay.oy, lay.boardSize, lay.boardSize);
      ctx.strokeRect(lay.ox, lay.oy, lay.boardSize, lay.boardSize);

      const G = s.gridSize;
      for (let y = 0; y < G; y++) {
        for (let x = 0; x < G; x++) {
          const val = s.grid[y * G + x];
          const cx = lay.ox + x * lay.cell;
          const cy = lay.oy + y * lay.cell;
          const k = key(x, y);
          const isPlaced = s.placedSet.has(k);
          const isFixed = s.fixedSet.has(k);

          if (val === -1) {
            ctx.fillStyle = "#334155";
            ctx.fillRect(cx + 2, cy + 2, lay.cell - 4, lay.cell - 4);
            ctx.strokeStyle = "#64748b";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(cx + 3, cy + 3, lay.cell - 6, lay.cell - 6);
          } else if (val === 1) {
            ctx.fillStyle = isPlaced ? "rgba(34, 211, 238, 0.36)" : "rgba(163, 230, 53, 0.32)";
            ctx.fillRect(cx + 2, cy + 2, lay.cell - 4, lay.cell - 4);
            ctx.strokeStyle = isPlaced ? "#22d3ee" : (isFixed ? "#a3e635" : "#4ade80");
            ctx.lineWidth = 2;
            ctx.strokeRect(cx + 3, cy + 3, lay.cell - 6, lay.cell - 6);
            ctx.fillStyle = isPlaced ? "#67e8f9" : "#bef264";
            ctx.font = "800 10px monospace";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("↺-90°", cx + lay.cell * 0.5, cy + lay.cell * 0.5);
          } else {
            ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
            ctx.lineWidth = 1;
            ctx.strokeRect(cx, cy, lay.cell, lay.cell);
          }
        }
      }

      // 4-step preview in edit mode
      if (s.phase === "edit") {
        const prev = computePreview(s, 4);
        if (prev.length > 1) {
          ctx.save();
          ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
          ctx.lineWidth = 2.2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          for (let i = 0; i < prev.length; i++) {
            const px = lay.ox + (prev[i][0] + 0.5) * lay.cell;
            const py = lay.oy + (prev[i][1] + 0.5) * lay.cell;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }
      } else if (s.trail.length > 1) {
        ctx.strokeStyle = "rgba(163, 230, 53, 0.55)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let i = 0; i < s.trail.length; i++) {
          const px = lay.ox + (s.trail[i][0] + 0.5) * lay.cell;
          const py = lay.oy + (s.trail[i][1] + 0.5) * lay.cell;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Target Dino Eggs
      for (const ek of s.eggsLeft) {
        const parts = ek.split(",");
        const ex = lay.ox + (Number(parts[0]) + 0.5) * lay.cell;
        const ey = lay.oy + (Number(parts[1]) + 0.5) * lay.cell;
        const pulse = 1 + Math.sin(s.time * 5) * 0.08;
        ctx.fillStyle = "rgba(253, 224, 71, 0.25)";
        ctx.beginPath();
        ctx.arc(ex, ey, lay.cell * 0.36 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.strokeStyle = "#eab308";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(ex, ey, lay.cell * 0.22, lay.cell * 0.29, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Langton Ant
      if (s.ant.x >= 0 && s.ant.x < G && s.ant.y >= 0 && s.ant.y < G) {
        const ax = lay.ox + (s.ant.x + 0.5) * lay.cell;
        const ay = lay.oy + (s.ant.y + 0.5) * lay.cell;
        const d = DIRS[s.ant.dir];
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#a3e635";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ax, ay, lay.cell * 0.28, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Direction arrow
        ctx.strokeStyle = "#f97316";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax + d.x * lay.cell * 0.42, ay + d.y * lay.cell * 0.42);
        ctx.stroke();
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(lay.ox + pt.gx * lay.cell - 3, lay.oy + pt.gy * lay.cell - 3, 6, 6);
      }
      ctx.globalAlpha = 1;

      // Status strip above buttons
      ctx.fillStyle = s.phase === "stuck" ? "#fca5a5" : (s.phase === "clear" ? "#86efac" : "#e2e8f0");
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.statusMsg, s.W * 0.5, lay.oy + lay.boardSize + 6);

      // Launch / Reset + Clear buttons
      const mainW = lay.btnW * 0.64;
      const clrX = lay.btnX + lay.btnW * 0.67;
      const clrW = lay.btnW * 0.33;

      ctx.fillStyle = s.phase === "edit" ? "rgba(101, 163, 13, 0.4)" : "rgba(234, 88, 12, 0.35)";
      ctx.strokeStyle = s.phase === "edit" ? "#a3e635" : "#fb923c";
      ctx.lineWidth = 2;
      ctx.fillRect(lay.btnX, lay.btnY + 6, mainW, lay.btnH - 6);
      ctx.strokeRect(lay.btnX, lay.btnY + 6, mainW, lay.btnH - 6);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.fillText(s.phase === "edit" ? "▶ LANCER" : "↺ RESET", lay.btnX + mainW * 0.5, lay.btnY + 6 + (lay.btnH - 6) * 0.5);

      ctx.fillStyle = "rgba(30, 41, 59, 0.65)";
      ctx.strokeStyle = "#64748b";
      ctx.fillRect(clrX, lay.btnY + 6, clrW, lay.btnH - 6);
      ctx.strokeRect(clrX, lay.btnY + 6, clrW, lay.btnH - 6);
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText("🧹 Vider", clrX + clrW * 0.5, lay.btnY + 6 + (lay.btnH - 6) * 0.5);

      // HUD
      const hudY = lay.safeTop + 20;
      ctx.fillStyle = "#ecfccb";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🐜 " + lvl.name + "/3", 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#67e8f9";
      ctx.fillText("Dalles " + s.placedSet.size + "/" + lvl.maxTiles + " • 🥚 " + s.eggsLeft.size, s.W - 18, hudY);
    }
  });
})();
