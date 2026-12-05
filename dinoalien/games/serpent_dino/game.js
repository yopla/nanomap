// Serpent Dino — Ruée des Œufs (games/serpent_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 20;
  const ROWS = 16;

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, Number(s && s.W) || 600);
    const H = Math.max(topY + 180, Number(s && s.H) || 600);
    const availW = Math.max(200, W - 32);
    const availH = Math.max(160, H - topY - 24);
    const cell = Math.floor(Math.min(availW / COLS, availH / ROWS));
    const boardW = cell * COLS;
    const boardH = cell * ROWS;
    const ox = Math.floor((W - boardW) * 0.5);
    const oy = Math.floor(topY + (availH - boardH) * 0.5);
    return { safeTop, topY, W, H, cell, boardW, boardH, ox, oy };
  }

  function spawnEgg(snake) {
    const free = [];
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        let occupied = false;
        for (const seg of snake) {
          if (seg.x === x && seg.y === y) {
            occupied = true;
            break;
          }
        }
        if (!occupied) free.push({ x, y });
      }
    }
    if (free.length === 0) return { x: 0, y: 0 };
    const pick = free[Math.floor(Math.random() * free.length)];
    return { x: pick.x, y: pick.y, golden: Math.random() < 0.2 };
  }

  function queueDir(s, nx, ny) {
    const last = s.dirQueue.length > 0 ? s.dirQueue[s.dirQueue.length - 1] : s.dir;
    if (last.x === nx && last.y === ny) return;
    if (last.x === -nx && last.y === -ny) return;
    if (s.dirQueue.length < 2) {
      s.dirQueue.push({ x: nx, y: ny });
    }
  }

  function emitBurst(s, gx, gy, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5.5;
      s.particles.push({
        gx: gx + 0.5,
        gy: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.42,
        maxLife: 0.42,
        col
      });
    }
  }

  window.DinoAlienGames.register("serpent_dino", {
    init(env) {
      const p = (env && env.params) || {};
      const snake = [
        { x: 7, y: 8 },
        { x: 6, y: 8 },
        { x: 5, y: 8 }
      ];
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        cols: COLS,
        rows: ROWS,
        targetEggs: Math.max(5, Math.floor(Number(p.targetEggs) || 15)),
        baseStepSec: Math.max(0.09, Number(p.baseStepSec) || 0.155),
        snake,
        dir: { x: 1, y: 0 },
        dirQueue: [],
        egg: spawnEgg(snake),
        eggsEaten: 0,
        score: 0,
        stepTimer: 0,
        dragAccX: 0,
        dragAccY: 0,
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
      if (s.done) return;

      s.time += dt;
      const lay = getLayout(s);

      // Contrôles clavier
      if (input.justKeys.up) queueDir(s, 0, -1);
      else if (input.justKeys.down) queueDir(s, 0, 1);
      else if (input.justKeys.left) queueDir(s, -1, 0);
      else if (input.justKeys.right) queueDir(s, 1, 0);

      // Swipes directs
      if (input.swipeUp) queueDir(s, 0, -1);
      else if (input.swipeDown) queueDir(s, 0, 1);
      else if (input.swipeLeft) queueDir(s, -1, 0);
      else if (input.swipeRight) queueDir(s, 1, 0);

      // Glissement continu ou tap directionnel relatif à la tête
      if (input.justDown) {
        s.dragAccX = 0;
        s.dragAccY = 0;
        const head = s.snake[0];
        const hx = lay.ox + (head.x + 0.5) * lay.cell;
        const hy = lay.oy + (head.y + 0.5) * lay.cell;
        const dx = input.x - hx;
        const dy = input.y - hy;
        const last = s.dirQueue.length > 0 ? s.dirQueue[s.dirQueue.length - 1] : s.dir;
        if (last.x !== 0 && Math.abs(dy) > 12) {
          queueDir(s, 0, dy < 0 ? -1 : 1);
        } else if (last.y !== 0 && Math.abs(dx) > 12) {
          queueDir(s, dx < 0 ? -1 : 1, 0);
        }
      } else if (input.down) {
        s.dragAccX += input.dx || 0;
        s.dragAccY += input.dy || 0;
        if (Math.hypot(s.dragAccX, s.dragAccY) >= 18) {
          if (Math.abs(s.dragAccX) > Math.abs(s.dragAccY)) {
            queueDir(s, s.dragAccX > 0 ? 1 : -1, 0);
          } else {
            queueDir(s, 0, s.dragAccY > 0 ? 1 : -1);
          }
          s.dragAccX = 0;
          s.dragAccY = 0;
        }
      }

      const stepSec = Math.max(0.095, s.baseStepSec - (s.eggsEaten / s.targetEggs) * 0.048);
      s.stepTimer += dt;
      while (s.stepTimer >= stepSec && !s.done) {
        s.stepTimer -= stepSec;
        if (s.dirQueue.length > 0) {
          s.dir = s.dirQueue.shift();
        }
        const head = s.snake[0];
        const nx = head.x + s.dir.x;
        const ny = head.y + s.dir.y;

        // Collision mur
        if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
          emitBurst(s, head.x, head.y, "#ef4444", 20);
          s.done = true;
          api.fail("Mur percuté !", { eggs: s.eggsEaten, score: s.score });
          return;
        }

        const ateEgg = nx === s.egg.x && ny === s.egg.y;
        const checkLen = ateEgg ? s.snake.length : s.snake.length - 1;
        for (let i = 0; i < checkLen; i++) {
          if (s.snake[i].x === nx && s.snake[i].y === ny) {
            emitBurst(s, nx, ny, "#ef4444", 20);
            s.done = true;
            api.fail("Queue mordue !", { eggs: s.eggsEaten, score: s.score });
            return;
          }
        }

        s.snake.unshift({ x: nx, y: ny });
        if (ateEgg) {
          s.eggsEaten += 1;
          const pts = s.egg.golden ? 45 : 25;
          s.score += pts;
          if (api && api.addScore) api.addScore(pts);
          if (api && api.saveDino) api.saveDino(1);
          if (api && api.audio && api.audio.play) api.audio.play("coin");
          emitBurst(s, nx, ny, s.egg.golden ? "#facc15" : "#4ade80", 14);
          if (s.eggsEaten >= s.targetEggs) {
            s.done = true;
            api.setProgress(1);
            api.win("Dino-serpent rassasié !", {
              dinosSaved: s.eggsEaten,
              perfect: true
            });
            return;
          }
          s.egg = spawnEgg(s.snake);
        } else {
          s.snake.pop();
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.eggsEaten / s.targetEggs));
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const c = lay.cell;

      const bg = ctx.createLinearGradient(0, 0, 0, lay.H);
      bg.addColorStop(0, "#05101d");
      bg.addColorStop(1, "#090d1f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, lay.W, lay.H);

      // Plateau
      ctx.fillStyle = "#081426";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox, lay.oy, lay.boardW, lay.boardH);
      ctx.strokeRect(lay.ox, lay.oy, lay.boardW, lay.boardH);

      // Grille discrète
      ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < COLS; x++) {
        ctx.moveTo(lay.ox + x * c, lay.oy);
        ctx.lineTo(lay.ox + x * c, lay.oy + lay.boardH);
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.moveTo(lay.ox, lay.oy + y * c);
        ctx.lineTo(lay.ox + lay.boardW, lay.oy + y * c);
      }
      ctx.stroke();

      // Œuf lumineux
      const pulse = 1 + Math.sin(s.time * 7) * 0.1;
      const ex = lay.ox + (s.egg.x + 0.5) * c;
      const ey = lay.oy + (s.egg.y + 0.5) * c;
      ctx.save();
      ctx.fillStyle = s.egg.golden ? "rgba(250, 204, 21, 0.25)" : "rgba(74, 222, 128, 0.25)";
      ctx.beginPath();
      ctx.arc(ex, ey, c * 0.52 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = s.egg.golden ? "#facc15" : "#4ade80";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, ey, c * 0.3 * pulse, c * 0.38 * pulse, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      // Corps du dino-serpent
      for (let i = s.snake.length - 1; i >= 0; i--) {
        const seg = s.snake[i];
        const sx = lay.ox + seg.x * c;
        const sy = lay.oy + seg.y * c;
        const isHead = i === 0;
        const t = i / Math.max(1, s.snake.length - 1);
        ctx.fillStyle = isHead ? "#38bdf8" : (i % 2 === 0 ? "#06b6d4" : "#0ea5e9");
        ctx.strokeStyle = isHead ? "#ffffff" : "#a5f3fc";
        ctx.lineWidth = isHead ? 2 : 1;
        const pad = isHead ? 1.5 : 2.5 + t * 1.5;
        ctx.fillRect(sx + pad, sy + pad, c - pad * 2, c - pad * 2);
        ctx.strokeRect(sx + pad, sy + pad, c - pad * 2, c - pad * 2);

        if (isHead) {
          // Yeux du dino-serpent orientés selon la direction
          const cx = sx + c * 0.5 + s.dir.x * c * 0.16;
          const cy = sy + c * 0.5 + s.dir.y * c * 0.16;
          const perpX = -s.dir.y * c * 0.18;
          const perpY = s.dir.x * c * 0.18;
          ctx.fillStyle = "#020617";
          ctx.beginPath();
          ctx.arc(cx + perpX, cy + perpY, Math.max(2, c * 0.09), 0, Math.PI * 2);
          ctx.arc(cx - perpX, cy - perpY, Math.max(2, c * 0.09), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(lay.ox + pt.gx * c, lay.oy + pt.gy * c, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // HUD
      const hudY = lay.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#a5f3fc";
      ctx.fillText(`🐍 Œufs ${s.eggsEaten}/${s.targetEggs}`, 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#86efac";
      ctx.fillText(`Taille ${s.snake.length}`, lay.W - 18, hudY);
    }
  });
})();
