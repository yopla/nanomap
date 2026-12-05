// Labyrinthe Éclair — Sortie Néon (games/labyrinthe_eclair/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const RDIR = [1, 0, 3, 2];
  const TRAIL_COLORS = ["#f43ff4", "#4f6dff", "#38d6ff", "#4ade80", "#fde047", "#f87171"];

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function shuffleDirs() {
    const a = [0, 1, 2, 3];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function generateMaze(sz) {
    const g = [];
    for (let y = 0; y < sz; y++) {
      const row = [];
      for (let x = 0; x < sz; x++) {
        row.push((x >= 1 && x <= sz - 2 && y >= 1 && y <= sz - 2) ? 0 : 1);
      }
      g.push(row);
    }
    const sx = Math.floor(Math.random() * ((sz - 3) / 2)) * 2 + 2;
    const sy = Math.floor(Math.random() * ((sz - 3) / 2)) * 2 + 2;
    g[sy][sx] = 1;
    const stack = [[sx, sy, shuffleDirs()]];
    while (stack.length > 0) {
      const top = stack[stack.length - 1];
      if (top[2].length === 0) {
        stack.pop();
        continue;
      }
      const d = top[2].pop();
      const nx = top[0] + DIRS[d][0] * 2;
      const ny = top[1] + DIRS[d][1] * 2;
      if (nx > 0 && ny > 0 && nx < sz - 1 && ny < sz - 1 && g[ny][nx] === 0) {
        g[top[1] + DIRS[d][1]][top[0] + DIRS[d][0]] = 1;
        g[ny][nx] = 1;
        stack.push([nx, ny, shuffleDirs()]);
      }
    }
    g[sz - 3][sz - 2] = 1;
    return g;
  }

  function setupLevel(s, levelIdx) {
    const sz = levelIdx === 0 ? 17 : 21;
    s.size = sz;
    s.grid = generateMaze(sz);
    s.pos = { x: 2, y: 2 };
    s.exitPos = { x: sz - 1, y: sz - 3 };
    s.grid[s.pos.y][s.pos.x] = 2;
    s.moveDir = -1;
    s.queuedDir = -1;
    s.moving = false;
    s.stepAccum = 0;
    const top = getSafeTop(s);
    const minY = top + 40;
    const viewH = Math.max(200, s.H - minY);
    s.zoom = Math.min(s.W - 36, viewH - 36) / sz;
    s.targetZoom = Math.max(22, Math.min(32, Math.min(s.W, viewH) / 14));
    s.introTimer = 0.45;
  }

  function setDirInput(s, d) {
    if (s.introTimer > 0) s.introTimer = 0;
    if (!s.moving) {
      s.moveDir = d;
      s.queuedDir = -1;
    } else {
      s.queuedDir = d;
    }
  }

  function stepMaze(s, api) {
    if (s.moveDir === -1 && s.queuedDir !== -1) {
      s.moveDir = s.queuedDir;
      s.queuedDir = -1;
    }
    if (s.moveDir === -1) return;

    if (s.moving) {
      let deadEnd = true;
      let optionsAvailable = false;
      let tempDir = -1;
      for (let i = 0; i < 4; i++) {
        if (i === RDIR[s.moveDir]) continue;
        const nx = s.pos.x + DIRS[i][0];
        const ny = s.pos.y + DIRS[i][1];
        if (nx >= 0 && ny >= 0 && nx < s.size && ny < s.size && s.grid[ny][nx] !== 0) {
          if (deadEnd) { deadEnd = false; tempDir = i; }
          else optionsAvailable = true;
        }
      }
      if (!deadEnd && !optionsAvailable) {
        s.moveDir = tempDir;
      } else {
        s.moving = false;
        s.moveDir = -1;
        if (s.queuedDir !== -1) {
          const qx = s.pos.x + DIRS[s.queuedDir][0];
          const qy = s.pos.y + DIRS[s.queuedDir][1];
          if (qx >= 0 && qy >= 0 && qx < s.size && qy < s.size && s.grid[qy][qx] !== 0) {
            s.moveDir = s.queuedDir;
            s.queuedDir = -1;
            s.moving = true;
          } else {
            s.queuedDir = -1;
          }
        }
      }
    } else {
      const nx = s.pos.x + DIRS[s.moveDir][0];
      const ny = s.pos.y + DIRS[s.moveDir][1];
      if (nx < 0 || ny < 0 || nx >= s.size || ny >= s.size || s.grid[ny][nx] === 0) {
        s.moving = false;
        s.moveDir = -1;
      } else {
        s.moving = true;
      }
    }

    if (s.moveDir !== -1) {
      s.pos.x += DIRS[s.moveDir][0];
      s.pos.y += DIRS[s.moveDir][1];
      const cell = s.grid[s.pos.y][s.pos.x];
      if (cell === 1) {
        s.score += 3;
        api.addScore(3);
        s.grid[s.pos.y][s.pos.x] = 2;
      } else if (cell >= 2) {
        s.backtracks += 1;
        s.grid[s.pos.y][s.pos.x] = Math.min(7, cell + 1);
      }

      if (s.pos.x === s.exitPos.x && s.pos.y === s.exitPos.y) {
        s.level += 1;
        if (s.level >= s.levelCount) {
          const bonus = 130;
          s.score += bonus;
          api.addScore(bonus);
          s.dinosSaved += 2;
          api.saveDino(2);
          api.setProgress(1);
          if (api && api.audio) api.audio.playCoin();
          s.ended = true;
          api.win("Labyrinthes néon traversés !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: s.backtracks <= 3
          });
        } else {
          const bonus = 100;
          s.score += bonus;
          api.addScore(bonus);
          s.dinosSaved += 1;
          api.saveDino(1);
          api.setProgress(s.level / s.levelCount);
          if (api && api.audio) api.audio.playNote(700, 0.1, "triangle");
          setupLevel(s, s.level);
        }
      }
    }
  }

  window.DinoAlienGames.register("labyrinthe_eclair", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const levelCount = Math.max(1, Math.floor(Number(p.levelCount) || 2));

      const s = {
        W,
        H,
        safeTop,
        levelCount,
        level: 0,
        size: 17,
        grid: [],
        pos: { x: 2, y: 2 },
        exitPos: { x: 16, y: 14 },
        moveDir: -1,
        queuedDir: -1,
        moving: false,
        stepAccum: 0,
        zoom: 24,
        targetZoom: 28,
        introTimer: 0.45,
        ptrStart: null,
        backtracks: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
      setupLevel(s, 0);
      return s;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      const top = getSafeTop(s);
      const minY = top + 40;
      const viewH = Math.max(200, H - minY);
      s.targetZoom = Math.max(22, Math.min(32, Math.min(W, viewH) / 14));
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      const top = getSafeTop(s);
      const minY = top + 40;
      const viewH = Math.max(200, s.H - minY);
      const cx = s.W * 0.5;
      const cy = minY + viewH * 0.5;

      // Clavier (priorite aux appuis recents, puis maintien si arrete)
      if (input.justKeys.right) setDirInput(s, 0);
      else if (input.justKeys.left) setDirInput(s, 1);
      else if (input.justKeys.down) setDirInput(s, 2);
      else if (input.justKeys.up) setDirInput(s, 3);
      else if (!s.moving) {
        if (input.keys.right) setDirInput(s, 0);
        else if (input.keys.left) setDirInput(s, 1);
        else if (input.keys.down) setDirInput(s, 2);
        else if (input.keys.up) setDirInput(s, 3);
      }

      // Glisser / taper au pointeur
      if (input.justDown) {
        s.ptrStart = { x: input.x, y: input.y };
        const dx = input.x - cx;
        const dy = input.y - cy;
        if (Math.hypot(dx, dy) > 22) {
          if (Math.abs(dx) > Math.abs(dy)) setDirInput(s, dx > 0 ? 0 : 1);
          else setDirInput(s, dy > 0 ? 2 : 3);
        }
      } else if (input.down && s.ptrStart) {
        const dx = input.x - s.ptrStart.x;
        const dy = input.y - s.ptrStart.y;
        if (Math.hypot(dx, dy) > 18) {
          if (Math.abs(dx) > Math.abs(dy)) setDirInput(s, dx > 0 ? 0 : 1);
          else setDirInput(s, dy > 0 ? 2 : 3);
          s.ptrStart = { x: input.x, y: input.y };
        }
      }
      if (input.justUp) s.ptrStart = null;

      if (s.introTimer > 0) {
        s.introTimer = Math.max(0, s.introTimer - dt);
      } else {
        s.zoom += (s.targetZoom - s.zoom) * Math.min(1, dt * 7);
        s.stepAccum += dt;
        const stepRate = 1 / 22;
        while (s.stepAccum >= stepRate && !s.ended) {
          s.stepAccum -= stepRate;
          stepMaze(s, api);
        }
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const minY = top + 40;
      const viewH = Math.max(200, s.H - minY);
      const cx = s.W * 0.5;
      const cy = minY + viewH * 0.5;
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#0a0e18";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, minY, s.W, s.H - minY);
      ctx.clip();

      const fullScale = Math.min(s.W - 36, viewH - 36) / s.size;
      const blend = Math.max(0, Math.min(1, (s.zoom - fullScale) / Math.max(1, s.targetZoom - fullScale)));
      const mazeCenterTx = cx - s.size * s.zoom * 0.5;
      const mazeCenterTy = cy - s.size * s.zoom * 0.5;
      const playerTx = cx - (s.pos.x + 0.5) * s.zoom;
      const playerTy = cy - (s.pos.y + 0.5) * s.zoom;
      const tx = mazeCenterTx * (1 - blend) + playerTx * blend;
      const ty = mazeCenterTy * (1 - blend) + playerTy * blend;

      const minX = Math.max(0, Math.floor(-tx / s.zoom) - 1);
      const maxX = Math.min(s.size - 1, Math.ceil((s.W - tx) / s.zoom) + 1);
      const minGY = Math.max(0, Math.floor((minY - ty) / s.zoom) - 1);
      const maxGY = Math.min(s.size - 1, Math.ceil((s.H - ty) / s.zoom) + 1);

      for (let y = minGY; y <= maxGY; y++) {
        for (let x = minX; x <= maxX; x++) {
          const v = s.grid[y][x];
          const sx = tx + x * s.zoom;
          const sy = ty + y * s.zoom;
          if (v === 0) {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(sx, sy, s.zoom + 0.5, s.zoom + 0.5);
            ctx.strokeStyle = "#34d399";
            ctx.globalAlpha = 0.28;
            ctx.lineWidth = 1;
            ctx.strokeRect(sx + 0.5, sy + 0.5, s.zoom - 1, s.zoom - 1);
            ctx.globalAlpha = 1;
          } else if (v === 1) {
            ctx.fillStyle = "#0f192d";
            ctx.fillRect(sx, sy, s.zoom + 0.5, s.zoom + 0.5);
          } else {
            ctx.fillStyle = TRAIL_COLORS[Math.min(TRAIL_COLORS.length - 1, v - 2)];
            ctx.globalAlpha = 0.72;
            ctx.fillRect(sx + 1, sy + 1, s.zoom - 2, s.zoom - 2);
            ctx.globalAlpha = 1;
          }
        }
      }

      // Portail de sortie vert
      const ex = tx + (s.exitPos.x + 0.5) * s.zoom;
      const ey = ty + (s.exitPos.y + 0.5) * s.zoom;
      const pulse = 0.5 + 0.5 * Math.sin(s.time * 8);
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(ex, ey, s.zoom * (0.36 + 0.12 * pulse), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#bbf7d0";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Joueur
      const px = tx + (s.pos.x + 0.5) * s.zoom;
      const py = ty + (s.pos.y + 0.5) * s.zoom;
      ctx.fillStyle = "rgba(56, 214, 255, 0.25)";
      ctx.beginPath();
      ctx.arc(px, py, s.zoom * 0.56, 0, Math.PI * 2);
      ctx.fill();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, s.zoom / 42), time: s.time });
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(px, py, s.zoom * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Boussole vers sortie
      const ang = Math.atan2(s.exitPos.y - s.pos.y, s.exitPos.x - s.pos.x);
      const compassR = Math.min(s.W, viewH) * 0.41;
      const rx = cx + Math.cos(ang) * compassR;
      const ry = cy + Math.sin(ang) * compassR;
      ctx.save();
      ctx.translate(rx, ry);
      ctx.rotate(ang);
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.lineTo(-7, -7);
      ctx.lineTo(-7, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      ctx.restore();

      ctx.strokeStyle = "rgba(52, 211, 153, 0.35)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, minY);
      ctx.lineTo(s.W, minY);
      ctx.stroke();

      const dist = Math.round(Math.hypot(s.exitPos.x - s.pos.x, s.exitPos.y - s.pos.y));
      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🏃 Niv " + Math.min(s.levelCount, s.level + 1) + "/" + s.levelCount + "  •  Sortie: " + dist + "m",
        20,
        hudY
      );
    }
  });
})();
