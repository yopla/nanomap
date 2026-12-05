// Tron Motos — Duel Néon (games/tron_motos/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GW = 44;
  const GH = 32;

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, Number(s && s.W) || 600);
    const H = Math.max(topY + 180, Number(s && s.H) || 600);
    const availW = Math.max(200, W - 28);
    const availH = Math.max(160, H - topY - 22);
    const cell = Math.floor(Math.min(availW / GW, availH / GH));
    const bw = cell * GW;
    const bh = cell * GH;
    const ox = Math.floor((W - bw) * 0.5);
    const oy = Math.floor(topY + (availH - bh) * 0.5);
    return { safeTop, topY, W, H, cell, bw, bh, ox, oy };
  }

  function isFree(grid, x, y) {
    return x >= 0 && x < GW && y >= 0 && y < GH && grid[y][x] === 0;
  }

  function setPlayerDir(s, nx, ny) {
    const p = s.bikes[0];
    if (!p || !p.alive) return;
    if (p.dir.x === -nx && p.dir.y === -ny) return;
    p.nextDir = { x: nx, y: ny };
  }

  function emitCrash(s, gx, gy, col) {
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * 9;
      s.particles.push({
        gx: gx + 0.5,
        gy: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55,
        maxLife: 0.55,
        col
      });
    }
  }

  function clearTrail(s, bikeId) {
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        if (s.grid[y][x] === bikeId) s.grid[y][x] = 0;
      }
    }
  }

  function chooseBotDir(bot, grid) {
    const straight = { x: bot.dir.x, y: bot.dir.y };
    const left = { x: -bot.dir.y, y: bot.dir.x };
    const right = { x: bot.dir.y, y: -bot.dir.x };
    const candidates = [straight, left, right];

    let best = straight;
    let bestScore = -1e9;
    for (let i = 0; i < candidates.length; i++) {
      const d = candidates[i];
      const nx = bot.x + d.x;
      const ny = bot.y + d.y;
      if (!isFree(grid, nx, ny)) continue;

      let score = i === 0 ? 1.8 : 0; // légère préférence ligne droite
      if (!isFree(grid, nx + d.x, ny + d.y)) {
        score -= 45;
      }
      // Rayonnement libre jusqu'à 10 cases
      let ray = 0;
      for (let step = 1; step <= 10; step++) {
        if (isFree(grid, bot.x + d.x * step, bot.y + d.y * step)) ray += 1;
        else break;
      }
      score += ray * 4.5;

      // Échappatoires latérales à nx, ny
      const lx = -d.y;
      const ly = d.x;
      if (isFree(grid, nx + lx, ny + ly)) score += 9;
      if (isFree(grid, nx - lx, ny - ly)) score += 9;

      // Légère variation pour éviter les trajectoires figées
      score += Math.random() * 1.4;
      if (score > bestScore) {
        bestScore = score;
        best = d;
      }
    }
    return best;
  }

  window.DinoAlienGames.register("tron_motos", {
    init(env) {
      const p = (env && env.params) || {};
      const grid = [];
      for (let y = 0; y < GH; y++) {
        grid.push(new Array(GW).fill(0));
      }
      const bikes = [
        { id: 1, isPlayer: true, x: 8, y: 16, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, col: "#22d3ee", alive: true, trail: [{ x: 8, y: 16 }] },
        { id: 2, isPlayer: false, x: 35, y: 9, dir: { x: -1, y: 0 }, nextDir: { x: -1, y: 0 }, col: "#f43f5e", alive: true, trail: [{ x: 35, y: 9 }] },
        { id: 3, isPlayer: false, x: 35, y: 22, dir: { x: -1, y: 0 }, nextDir: { x: -1, y: 0 }, col: "#facc15", alive: true, trail: [{ x: 35, y: 22 }] }
      ];
      for (const b of bikes) {
        grid[b.y][b.x] = b.id;
      }
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        gw: GW,
        gh: GH,
        grid,
        bikes,
        tickSec: Math.max(0.05, Number(p.tickSec) || 0.078),
        tickTimer: 0,
        dragAccX: 0,
        dragAccY: 0,
        particles: [],
        score: 0,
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
      const player = s.bikes[0];

      // Clavier
      if (input.justKeys.up || input.keys.up) setPlayerDir(s, 0, -1);
      else if (input.justKeys.down || input.keys.down) setPlayerDir(s, 0, 1);
      else if (input.justKeys.left || input.keys.left) setPlayerDir(s, -1, 0);
      else if (input.justKeys.right || input.keys.right) setPlayerDir(s, 1, 0);

      // Swipes
      if (input.swipeUp) setPlayerDir(s, 0, -1);
      else if (input.swipeDown) setPlayerDir(s, 0, 1);
      else if (input.swipeLeft) setPlayerDir(s, -1, 0);
      else if (input.swipeRight) setPlayerDir(s, 1, 0);

      // Tap / glisser relatif à la moto du joueur
      if (input.justDown && player && player.alive) {
        s.dragAccX = 0;
        s.dragAccY = 0;
        const px = lay.ox + (player.x + 0.5) * lay.cell;
        const py = lay.oy + (player.y + 0.5) * lay.cell;
        const dx = input.x - px;
        const dy = input.y - py;
        if (player.dir.x !== 0 && Math.abs(dy) > 10) {
          setPlayerDir(s, 0, dy < 0 ? -1 : 1);
        } else if (player.dir.y !== 0 && Math.abs(dx) > 10) {
          setPlayerDir(s, dx < 0 ? -1 : 1, 0);
        }
      } else if (input.down) {
        s.dragAccX += input.dx || 0;
        s.dragAccY += input.dy || 0;
        if (Math.hypot(s.dragAccX, s.dragAccY) >= 16) {
          if (Math.abs(s.dragAccX) > Math.abs(s.dragAccY)) {
            setPlayerDir(s, s.dragAccX > 0 ? 1 : -1, 0);
          } else {
            setPlayerDir(s, 0, s.dragAccY > 0 ? 1 : -1);
          }
          s.dragAccX = 0;
          s.dragAccY = 0;
        }
      }

      s.tickTimer += dt;
      while (s.tickTimer >= s.tickSec && !s.done) {
        s.tickTimer -= s.tickSec;

        for (const b of s.bikes) {
          if (!b.alive) continue;
          if (b.isPlayer) {
            b.dir = { x: b.nextDir.x, y: b.nextDir.y };
          } else {
            b.dir = chooseBotDir(b, s.grid);
          }
        }

        const nextPos = [];
        for (const b of s.bikes) {
          if (!b.alive) {
            nextPos.push(null);
            continue;
          }
          nextPos.push({ x: b.x + b.dir.x, y: b.y + b.dir.y });
        }

        const crashed = [];
        for (let i = 0; i < s.bikes.length; i++) {
          const b = s.bikes[i];
          const np = nextPos[i];
          if (!b.alive || !np) continue;
          let hit = !isFree(s.grid, np.x, np.y);
          if (!hit) {
            for (let j = 0; j < s.bikes.length; j++) {
              if (i !== j && nextPos[j] && nextPos[j].x === np.x && nextPos[j].y === np.y) {
                hit = true;
                break;
              }
            }
          }
          if (hit) crashed.push(b);
        }

        for (let i = 0; i < s.bikes.length; i++) {
          const b = s.bikes[i];
          if (!b.alive || crashed.includes(b)) continue;
          const np = nextPos[i];
          b.x = np.x;
          b.y = np.y;
          s.grid[b.y][b.x] = b.id;
          b.trail.push({ x: b.x, y: b.y });
        }

        for (const b of crashed) {
          b.alive = false;
          emitCrash(s, b.x, b.y, b.col);
          if (b.isPlayer) {
            if (api && api.audio && api.audio.beep) api.audio.beep(130, 0.25);
            s.done = true;
            api.fail("Moto désintégrée !", { score: s.score });
            return;
          } else {
            clearTrail(s, b.id);
            b.trail = [];
            s.score += 100;
            api.addScore(100);
            api.saveDino(1);
            if (api && api.audio && api.audio.play) api.audio.play("boom");
          }
        }

        const aliveBots = s.bikes.filter((b) => !b.isPlayer && b.alive).length;
        if (aliveBots === 0 && player.alive && !s.done) {
          s.done = true;
          api.setProgress(1);
          api.addScore(120);
          api.win("Circuit néon conquis !", {
            dinosSaved: 2,
            perfect: true
          });
          return;
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const aliveBots = s.bikes.filter((b) => !b.isPlayer && b.alive).length;
      const elimProg = (2 - aliveBots) * 0.45;
      const timeProg = Math.min(0.45, (s.time / 24) * 0.45);
      api.setProgress(Math.min(0.98, Math.max(elimProg, timeProg + elimProg * 0.6)));
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const c = lay.cell;

      ctx.fillStyle = "#040713";
      ctx.fillRect(0, 0, lay.W, lay.H);

      // Arène
      ctx.fillStyle = "#081024";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox, lay.oy, lay.bw, lay.bh);
      ctx.strokeRect(lay.ox, lay.oy, lay.bw, lay.bh);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 2; x < GW; x += 2) {
        ctx.moveTo(lay.ox + x * c, lay.oy);
        ctx.lineTo(lay.ox + x * c, lay.oy + lay.bh);
      }
      for (let y = 2; y < GH; y += 2) {
        ctx.moveTo(lay.ox, lay.oy + y * c);
        ctx.lineTo(lay.ox + lay.bw, lay.oy + y * c);
      }
      ctx.stroke();

      // Traînées néon & motos
      for (const b of s.bikes) {
        if (!b.alive) continue;
        if (b.trail.length > 0) {
          ctx.save();
          ctx.strokeStyle = b.col;
          ctx.lineWidth = Math.max(3, c * 0.65);
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          for (let i = 0; i < b.trail.length; i++) {
            const tx = lay.ox + (b.trail[i].x + 0.5) * c;
            const ty = lay.oy + (b.trail[i].y + 0.5) * c;
            if (i === 0) ctx.moveTo(tx, ty);
            else ctx.lineTo(tx, ty);
          }
          ctx.stroke();
          ctx.restore();
        }
        // Tête lumineuse de la moto
        const hx = lay.ox + (b.x + 0.5) * c;
        const hy = lay.oy + (b.y + 0.5) * c;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = b.col;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(hx, hy, Math.max(4, c * 0.52), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Particules d'explosion
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(lay.ox + pt.gx * c, lay.oy + pt.gy * c, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      const aliveBots = s.bikes.filter((b) => !b.isPlayer && b.alive).length;
      const hudY = lay.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#a5f3fc";
      ctx.fillText(`🏍️ Bots restants : ${aliveBots}/2`, 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`⚡ Survie ${s.time.toFixed(1)}s`, lay.W - 18, hudY);
    }
  });
})();
