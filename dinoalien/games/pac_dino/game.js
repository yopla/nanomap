// Pac-Dino — Labyrinthe Néon (games/pac_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const MAP_STR = [
    "###############",
    "#o.....#.....o#",
    "#.##.#.#.#.##.#",
    "#.............#",
    "#.##.##.##.##.#",
    "#.............#",
    "#.##.#   #.##.#",
    "#.##.#####.##.#",
    "#...... ......#",
    "#.##.#.#.#.##.#",
    "#..#.......#..#",
    "#o...#...#...o#",
    "###############"
  ];
  const COLS = MAP_STR[0].length;
  const ROWS = MAP_STR.length;
  const DIRS = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 }
  ];

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, Number(s && s.W) || 600);
    const H = Math.max(topY + 180, Number(s && s.H) || 600);
    const availW = Math.max(200, W - 28);
    const availH = Math.max(160, H - topY - 22);
    const cell = Math.floor(Math.min(availW / COLS, availH / ROWS));
    const bw = cell * COLS;
    const bh = cell * ROWS;
    const ox = Math.floor((W - bw) * 0.5);
    const oy = Math.floor(topY + (availH - bh) * 0.5);
    return { safeTop, topY, W, H, cell, bw, bh, ox, oy };
  }

  function isWall(grid, tx, ty) {
    if (tx < 0 || tx >= COLS || ty < 0 || ty >= ROWS) return true;
    return grid[ty][tx] === 1;
  }

  function makeBoard() {
    const grid = [];
    const dots = [];
    let totalDots = 0;
    for (let y = 0; y < ROWS; y++) {
      const row = [];
      const drow = [];
      for (let x = 0; x < COLS; x++) {
        const ch = MAP_STR[y][x];
        row.push(ch === "#" ? 1 : 0);
        if (ch === ".") {
          drow.push(1);
          totalDots += 1;
        } else if (ch === "o") {
          drow.push(2);
          totalDots += 1;
        } else {
          drow.push(0);
        }
      }
      grid.push(row);
      dots.push(drow);
    }
    return { grid, dots, totalDots };
  }

  function resetEntities(s) {
    s.pac = { x: 7, y: 8, dir: { x: 1, y: 0 }, want: { x: 1, y: 0 } };
    s.ghosts = [
      { x: 6, y: 6, dir: { x: 1, y: 0 }, col: "#f43f5e", homeX: 6, homeY: 6, wait: 0, lastTileX: -1, lastTileY: -1, mode: "chase" },
      { x: 8, y: 6, dir: { x: -1, y: 0 }, col: "#c084fc", homeX: 8, homeY: 6, wait: 0.4, lastTileX: -1, lastTileY: -1, mode: "ambush" }
    ];
  }

  function emitBurst(s, gx, gy, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
      s.particles.push({
        gx: gx + 0.5,
        gy: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.4,
        maxLife: 0.4,
        col
      });
    }
  }

  function stepEntity(ent, grid, speed, dt) {
    const rx = Math.round(ent.x);
    const ry = Math.round(ent.y);
    const nearCenter = Math.abs(ent.x - rx) < 0.24 && Math.abs(ent.y - ry) < 0.24;

    if (ent.want && (ent.want.x !== ent.dir.x || ent.want.y !== ent.dir.y)) {
      const reverse = ent.want.x === -ent.dir.x && ent.want.y === -ent.dir.y;
      if (reverse) {
        ent.dir = { x: ent.want.x, y: ent.want.y };
      } else if (nearCenter && !isWall(grid, rx + ent.want.x, ry + ent.want.y)) {
        ent.x = rx;
        ent.y = ry;
        ent.dir = { x: ent.want.x, y: ent.want.y };
      }
    }

    const nx = ent.x + ent.dir.x * speed * dt;
    const ny = ent.y + ent.dir.y * speed * dt;

    if (ent.dir.x > 0 && isWall(grid, Math.floor(ent.x + 0.5) + 1, ry) && nx > Math.floor(ent.x + 0.5)) {
      ent.x = Math.floor(ent.x + 0.5);
    } else if (ent.dir.x < 0 && isWall(grid, Math.ceil(ent.x - 0.5) - 1, ry) && nx < Math.ceil(ent.x - 0.5)) {
      ent.x = Math.ceil(ent.x - 0.5);
    } else {
      ent.x = nx;
    }

    if (ent.dir.y > 0 && isWall(grid, rx, Math.floor(ent.y + 0.5) + 1) && ny > Math.floor(ent.y + 0.5)) {
      ent.y = Math.floor(ent.y + 0.5);
    } else if (ent.dir.y < 0 && isWall(grid, rx, Math.ceil(ent.y - 0.5) - 1) && ny < Math.ceil(ent.y - 0.5)) {
      ent.y = Math.ceil(ent.y - 0.5);
    } else {
      ent.y = ny;
    }
  }

  function pickGhostDir(g, s) {
    const gx = Math.round(g.x);
    const gy = Math.round(g.y);
    const options = [];
    for (const d of DIRS) {
      if (d.x === -g.dir.x && d.y === -g.dir.y) continue;
      if (!isWall(s.grid, gx + d.x, gy + d.y)) options.push(d);
    }
    if (options.length === 0) {
      for (const d of DIRS) {
        if (!isWall(s.grid, gx + d.x, gy + d.y)) options.push(d);
      }
    }
    if (options.length === 0) return g.dir;
    if (options.length === 1 || Math.random() < 0.18) {
      return options[Math.floor(Math.random() * options.length)];
    }

    let tx = s.pac.x;
    let ty = s.pac.y;
    if (g.mode === "ambush" && s.frightTimer <= 0) {
      tx += s.pac.dir.x * 3;
      ty += s.pac.dir.y * 3;
    }
    const wantFlee = s.frightTimer > 0;
    let best = options[0];
    let bestScore = wantFlee ? -1e9 : 1e9;
    for (const d of options) {
      const dist = Math.hypot(gx + d.x - tx, gy + d.y - ty);
      if ((wantFlee && dist > bestScore) || (!wantFlee && dist < bestScore)) {
        bestScore = dist;
        best = d;
      }
    }
    return best;
  }

  window.DinoAlienGames.register("pac_dino", {
    init(env) {
      const p = (env && env.params) || {};
      const board = makeBoard();
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        cols: COLS,
        rows: ROWS,
        grid: board.grid,
        dots: board.dots,
        totalDots: board.totalDots,
        dotsEaten: 0,
        lives: Math.max(1, Math.floor(Number(p.lives) || 3)),
        maxLives: Math.max(1, Math.floor(Number(p.lives) || 3)),
        frightSec: Math.max(3, Number(p.frightSec) || 6.5),
        frightTimer: 0,
        invulnTimer: 0.6,
        dragAccX: 0,
        dragAccY: 0,
        particles: [],
        score: 0,
        time: 0,
        done: false
      };
      resetEntities(state);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.frightTimer > 0) s.frightTimer = Math.max(0, s.frightTimer - dt);
      if (s.invulnTimer > 0) s.invulnTimer = Math.max(0, s.invulnTimer - dt);

      const lay = getLayout(s);

      // Clavier
      if (input.keys.up || input.justKeys.up) s.pac.want = { x: 0, y: -1 };
      else if (input.keys.down || input.justKeys.down) s.pac.want = { x: 0, y: 1 };
      else if (input.keys.left || input.justKeys.left) s.pac.want = { x: -1, y: 0 };
      else if (input.keys.right || input.justKeys.right) s.pac.want = { x: 1, y: 0 };

      // Swipes
      if (input.swipeUp) s.pac.want = { x: 0, y: -1 };
      else if (input.swipeDown) s.pac.want = { x: 0, y: 1 };
      else if (input.swipeLeft) s.pac.want = { x: -1, y: 0 };
      else if (input.swipeRight) s.pac.want = { x: 1, y: 0 };

      // Pointeur tap / glisser
      if (input.justDown) {
        s.dragAccX = 0;
        s.dragAccY = 0;
        const px = lay.ox + (s.pac.x + 0.5) * lay.cell;
        const py = lay.oy + (s.pac.y + 0.5) * lay.cell;
        const dx = input.x - px;
        const dy = input.y - py;
        if (Math.hypot(dx, dy) > 10) {
          const rx = Math.round(s.pac.x);
          const ry = Math.round(s.pac.y);
          const prim = Math.abs(dx) > Math.abs(dy) ? { x: dx > 0 ? 1 : -1, y: 0 } : { x: 0, y: dy > 0 ? 1 : -1 };
          const sec = Math.abs(dx) > Math.abs(dy) ? { x: 0, y: dy > 0 ? 1 : -1 } : { x: dx > 0 ? 1 : -1, y: 0 };
          s.pac.want = !isWall(s.grid, rx + prim.x, ry + prim.y) ? prim : (!isWall(s.grid, rx + sec.x, ry + sec.y) ? sec : prim);
        }
      } else if (input.down) {
        s.dragAccX += input.dx || 0;
        s.dragAccY += input.dy || 0;
        if (Math.hypot(s.dragAccX, s.dragAccY) >= 16) {
          if (Math.abs(s.dragAccX) > Math.abs(s.dragAccY)) {
            s.pac.want = { x: s.dragAccX > 0 ? 1 : -1, y: 0 };
          } else {
            s.pac.want = { x: 0, y: s.dragAccY > 0 ? 1 : -1 };
          }
          s.dragAccX = 0;
          s.dragAccY = 0;
        }
      }

      // Déplacement Pac-Dino
      stepEntity(s.pac, s.grid, 5.4, dt);

      const tx = Math.round(s.pac.x);
      const ty = Math.round(s.pac.y);
      if (tx >= 0 && tx < COLS && ty >= 0 && ty < ROWS && s.dots[ty][tx] > 0) {
        const val = s.dots[ty][tx];
        s.dots[ty][tx] = 0;
        s.dotsEaten += 1;
        if (val === 2) {
          s.frightTimer = s.frightSec;
          s.score += 50;
          api.addScore(50);
          emitBurst(s, tx, ty, "#38bdf8", 16);
          if (api && api.audio && api.audio.play) api.audio.play("power");
        } else {
          s.score += 10;
          api.addScore(10);
          if (s.dotsEaten % 15 === 0) api.saveDino(1);
        }

        if (s.dotsEaten >= s.totalDots && !s.done) {
          s.done = true;
          api.setProgress(1);
          api.saveDino(s.lives);
          api.win("Labyrinthe vidé !", {
            dinosSaved: s.lives,
            perfect: s.lives === s.maxLives
          });
          return;
        }
      }

      // Déplacement des fantômes
      for (const g of s.ghosts) {
        if (g.wait > 0) {
          g.wait = Math.max(0, g.wait - dt);
          continue;
        }
        const gx = Math.round(g.x);
        const gy = Math.round(g.y);
        if (Math.abs(g.x - gx) < 0.14 && Math.abs(g.y - gy) < 0.14 && (gx !== g.lastTileX || gy !== g.lastTileY)) {
          g.x = gx;
          g.y = gy;
          g.lastTileX = gx;
          g.lastTileY = gy;
          g.dir = pickGhostDir(g, s);
        }
        const gSpeed = s.frightTimer > 0 ? 3.1 : 4.25;
        stepEntity(g, s.grid, gSpeed, dt);
        // Si bloqué contre un mur, choisir un autre cap
        if (Math.abs(g.x - Math.round(g.x)) < 0.04 && Math.abs(g.y - Math.round(g.y)) < 0.04 && isWall(s.grid, Math.round(g.x) + g.dir.x, Math.round(g.y) + g.dir.y)) {
          g.dir = pickGhostDir(g, s);
        }

        // Collision avec Pac-Dino
        if (Math.hypot(g.x - s.pac.x, g.y - s.pac.y) < 0.65) {
          if (s.frightTimer > 0) {
            emitBurst(s, g.x, g.y, "#38bdf8", 18);
            g.x = g.homeX;
            g.y = g.homeY;
            g.wait = 2.2;
            g.lastTileX = -1;
            g.lastTileY = -1;
            s.score += 120;
            api.addScore(120);
            api.saveDino(1);
            if (api && api.audio && api.audio.play) api.audio.play("coin");
          } else if (s.invulnTimer <= 0) {
            s.lives -= 1;
            emitBurst(s, s.pac.x, s.pac.y, "#facc15", 20);
            if (api && api.audio && api.audio.beep) api.audio.beep(150, 0.2);
            if (s.lives <= 0) {
              s.done = true;
              api.fail("Capturé par les fantômes !", { dots: s.dotsEaten, score: s.score });
              return;
            }
            resetEntities(s);
            s.invulnTimer = 1.4;
            break;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.dotsEaten / Math.max(1, s.totalDots)));
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const c = lay.cell;

      ctx.fillStyle = "#040814";
      ctx.fillRect(0, 0, lay.W, lay.H);

      // Murs & graines
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const px = lay.ox + x * c;
          const py = lay.oy + y * c;
          if (s.grid[y][x] === 1) {
            ctx.fillStyle = "#0f172a";
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2;
            ctx.fillRect(px + 2, py + 2, c - 4, c - 4);
            ctx.strokeRect(px + 2, py + 2, c - 4, c - 4);
          } else if (s.dots[y][x] === 1) {
            ctx.fillStyle = "#fde68a";
            ctx.beginPath();
            ctx.arc(px + c * 0.5, py + c * 0.5, Math.max(2.5, c * 0.11), 0, Math.PI * 2);
            ctx.fill();
          } else if (s.dots[y][x] === 2) {
            const p = 1 + Math.sin(s.time * 8) * 0.22;
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath();
            ctx.arc(px + c * 0.5, py + c * 0.5, c * 0.26 * p, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Pac-Dino
      if (s.invulnTimer <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        const px = lay.ox + (s.pac.x + 0.5) * c;
        const py = lay.oy + (s.pac.y + 0.5) * c;
        const ang = Math.atan2(s.pac.dir.y, s.pac.dir.x);
        const mouth = 0.12 + Math.abs(Math.sin(s.time * 14)) * 0.52;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(ang);
        ctx.fillStyle = "#facc15";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.arc(0, 0, c * 0.4, mouth, Math.PI * 2 - mouth);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Œil dino
        ctx.fillStyle = "#020617";
        ctx.beginPath();
        ctx.arc(c * 0.06, -c * 0.18, Math.max(2, c * 0.07), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Fantômes
      for (const g of s.ghosts) {
        const gx = lay.ox + (g.x + 0.5) * c;
        const gy = lay.oy + (g.y + 0.5) * c;
        const r = c * 0.38;
        const fright = s.frightTimer > 0;
        const blink = fright && s.frightTimer < 2.0 && Math.floor(s.time * 12) % 2 === 0;
        ctx.save();
        ctx.translate(gx, gy);
        ctx.fillStyle = fright ? (blink ? "#f8fafc" : "#2563eb") : g.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(0, -r * 0.1, r, Math.PI, 0);
        ctx.lineTo(r, r * 0.85);
        ctx.lineTo(r * 0.33, r * 0.55);
        ctx.lineTo(0, r * 0.85);
        ctx.lineTo(-r * 0.33, r * 0.55);
        ctx.lineTo(-r, r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Yeux
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(-r * 0.34, -r * 0.15, r * 0.22, 0, Math.PI * 2);
        ctx.arc(r * 0.34, -r * 0.15, r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#020617";
        ctx.beginPath();
        ctx.arc(-r * 0.34 + g.dir.x * 2, -r * 0.15 + g.dir.y * 2, r * 0.11, 0, Math.PI * 2);
        ctx.arc(r * 0.34 + g.dir.x * 2, -r * 0.15 + g.dir.y * 2, r * 0.11, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(lay.ox + pt.gx * c, lay.oy + pt.gy * c, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // HUD
      const hudY = lay.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`👾 Graines ${s.dotsEaten}/${s.totalDots}`, 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`❤️ Vies ${s.lives}`, lay.W - 18, hudY);
    }
  });
})();
