// Canon à Bulles — Œufs Cosmiques (games/bulles_canon/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 360;
  const VH = 440;
  const COLS = 9;
  const MAX_ROWS = 11;
  const R = 18;
  const ROW_STEP = R * Math.sqrt(3);
  const WALL_L = 9;
  const WALL_R = VW - 9;
  const TOP_Y = 14;
  const CANNON_X = VW * 0.5;
  const CANNON_Y = VH - 28;
  const COLORS = ["#22d3ee", "#f472b6", "#4ade80", "#facc15", "#c084fc"];

  function getTransform(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const playTop = safeTop + 40;
    const availW = Math.max(180, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { playTop, scale, ox, oy };
  }

  function rowCols(r) {
    return r % 2 === 0 ? COLS : COLS - 1;
  }

  function cellCenter(r, c) {
    const offset = r % 2 === 0 ? R : R * 2;
    return {
      x: WALL_L + offset + c * R * 2,
      y: TOP_Y + R + r * ROW_STEP
    };
  }

  function getNeighbors(r, c) {
    const even = r % 2 === 0;
    const dirs = even
      ? [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]
      : [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]];
    const out = [];
    for (const [dr, dc] of dirs) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < MAX_ROWS + 2 && nc >= 0 && nc < rowCols(nr)) {
        out.push([nr, nc]);
      }
    }
    return out;
  }

  function countBubbles(grid) {
    let n = 0;
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] >= 0) n++;
      }
    }
    return n;
  }

  function availableColors(grid, colorCount) {
    const set = [];
    for (let r = 0; r < grid.length; r++) {
      for (let c = 0; c < grid[r].length; c++) {
        const col = grid[r][c];
        if (col >= 0 && set.indexOf(col) === -1) set.push(col);
      }
    }
    if (set.length > 0) return set;
    const fallback = [];
    for (let i = 0; i < colorCount; i++) fallback.push(i);
    return fallback;
  }

  function pickColor(grid, colorCount) {
    const avail = availableColors(grid, colorCount);
    return avail[Math.floor(Math.random() * avail.length)];
  }

  function spawnPopParticles(s, x, y, col) {
    for (let i = 0; i < 8; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 95;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.45, maxLife: 0.45, col
      });
    }
  }

  function snapShot(s, api) {
    const shot = s.shot;
    let bestR = 0, bestC = 0, bestD = Infinity;
    for (let r = 0; r < MAX_ROWS + 1; r++) {
      const cols = rowCols(r);
      for (let c = 0; c < cols; c++) {
        if (s.grid[r][c] >= 0) continue;
        const pos = cellCenter(r, c);
        const d = Math.hypot(shot.x - pos.x, shot.y - pos.y);
        if (d < bestD) {
          bestD = d;
          bestR = r;
          bestC = c;
        }
      }
    }

    s.grid[bestR][bestC] = shot.col;
    s.shot = null;

    // BFS même couleur
    const targetCol = shot.col;
    const visited = new Set();
    const queue = [[bestR, bestC]];
    const group = [];
    visited.add(bestR + "," + bestC);
    while (queue.length > 0) {
      const [cr, cc] = queue.shift();
      group.push([cr, cc]);
      for (const [nr, nc] of getNeighbors(cr, cc)) {
        const key = nr + "," + nc;
        if (!visited.has(key) && s.grid[nr][nc] === targetCol) {
          visited.add(key);
          queue.push([nr, nc]);
        }
      }
    }

    let popped = 0;
    if (group.length >= 3) {
      for (const [gr, gc] of group) {
        s.grid[gr][gc] = -1;
        const p = cellCenter(gr, gc);
        spawnPopParticles(s, p.x, p.y, COLORS[targetCol]);
        popped++;
      }

      // Vérifier bulles flottantes non reliées au plafond (r === 0)
      const anchored = new Set();
      const q2 = [];
      for (let c = 0; c < rowCols(0); c++) {
        if (s.grid[0][c] >= 0) {
          anchored.add("0," + c);
          q2.push([0, c]);
        }
      }
      while (q2.length > 0) {
        const [cr, cc] = q2.shift();
        for (const [nr, nc] of getNeighbors(cr, cc)) {
          const k = nr + "," + nc;
          if (!anchored.has(k) && s.grid[nr][nc] >= 0) {
            anchored.add(k);
            q2.push([nr, nc]);
          }
        }
      }
      for (let r = 0; r < s.grid.length; r++) {
        for (let c = 0; c < s.grid[r].length; c++) {
          if (s.grid[r][c] >= 0 && !anchored.has(r + "," + c)) {
            const col = s.grid[r][c];
            s.grid[r][c] = -1;
            const p = cellCenter(r, c);
            s.falling.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 60, vy: 40, col });
            popped++;
          }
        }
      }

      s.poppedTotal += popped;
      if (api && api.addScore) api.addScore(popped * 15);
      if (api && api.saveDino && popped >= 4) api.saveDino(1);
      if (api && api.audio && api.audio.playNote) {
        api.audio.playNote(360 + Math.min(300, popped * 45), 0.14, "sine");
      }
    } else if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(210, 0.07, "triangle");
    }

    const rem = countBubbles(s.grid);
    if (rem === 0 && !s.done) {
      s.done = true;
      if (api && api.saveDino) api.saveDino(3);
      if (api && api.addScore) api.addScore(150);
      if (api && api.setProgress) api.setProgress(1);
      if (api && api.win) {
        api.win("Ciel cosmique dégagé !", { dinosSaved: 3, perfect: s.shots <= 22 });
      }
      return;
    }

    // Défaite si une bulle atteint la ligne de danger
    for (let r = MAX_ROWS - 1; r < s.grid.length; r++) {
      for (let c = 0; c < s.grid[r].length; c++) {
        if (s.grid[r][c] >= 0 && !s.done) {
          s.done = true;
          if (api && api.fail) api.fail("Les bulles ont atteint le canon !");
          return;
        }
      }
    }

    // S'assurer que curColor/nextColor existent encore
    const avail = availableColors(s.grid, s.colorCount);
    if (avail.indexOf(s.curColor) === -1) s.curColor = pickColor(s.grid, s.colorCount);
    if (avail.indexOf(s.nextColor) === -1) s.nextColor = pickColor(s.grid, s.colorCount);
  }

  function fireShot(s, api) {
    if (s.done || s.shot) return;
    const spd = 540;
    s.shot = {
      x: CANNON_X + Math.cos(s.aim) * 24,
      y: CANNON_Y + Math.sin(s.aim) * 24,
      vx: Math.cos(s.aim) * spd,
      vy: Math.sin(s.aim) * spd,
      col: s.curColor
    };
    s.shots += 1;
    s.curColor = s.nextColor;
    s.nextColor = pickColor(s.grid, s.colorCount);
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(480, 0.08, "triangle");
    }
  }

  window.DinoAlienGames.register("bulles_canon", {
    init(env) {
      const p = (env && env.params) || {};
      const colorCount = Math.max(3, Math.min(5, Math.floor(Number(p.colorCount) || 4)));
      const startRows = Math.max(3, Math.min(7, Math.floor(Number(p.startRows) || 5)));
      const grid = [];
      for (let r = 0; r < MAX_ROWS + 2; r++) {
        const cols = rowCols(r);
        const row = new Array(cols).fill(-1);
        if (r < startRows) {
          for (let c = 0; c < cols; c++) {
            row[c] = Math.floor(Math.random() * colorCount);
          }
        }
        grid.push(row);
      }
      const initialCount = countBubbles(grid);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        colorCount,
        grid,
        initialCount,
        aim: -Math.PI * 0.5,
        curColor: pickColor(grid, colorCount),
        nextColor: pickColor(grid, colorCount),
        shot: null,
        shots: 0,
        poppedTotal: 0,
        falling: [],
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

      const rem = countBubbles(s.grid);
      const prog = Math.max(0, Math.min(1, (s.initialCount - rem) / Math.max(1, s.initialCount)));
      if (api && api.setProgress) api.setProgress(s.done && rem === 0 ? 1 : prog);

      // Particules & bulles tombantes
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.falling.length - 1; i >= 0; i--) {
        const fb = s.falling[i];
        fb.vy += 420 * dt;
        fb.x += fb.vx * dt;
        fb.y += fb.vy * dt;
        if (fb.y > VH + 30) s.falling.splice(i, 1);
      }

      if (s.done) return;

      // Visée clavier
      if (input.keys.left) s.aim -= 1.8 * dt;
      if (input.keys.right) s.aim += 1.8 * dt;

      // Visée pointeur
      const tr = getTransform(s);
      if (input.down || Math.hypot(input.dx, input.dy) > 0.5) {
        const vx = (input.x - tr.ox) / tr.scale;
        const vy = (input.y - tr.oy) / tr.scale;
        if (vy < CANNON_Y - 12) {
          s.aim = Math.atan2(vy - CANNON_Y, vx - CANNON_X);
        }
      }
      s.aim = Math.max(-Math.PI + 0.18, Math.min(-0.18, s.aim));

      if (input.justUp || (input.justKeys && input.justKeys.action)) {
        fireShot(s, api);
      }

      // Avancement du projectile (sous-étapes pour précision)
      if (s.shot) {
        const steps = 3;
        const subDt = dt / steps;
        for (let k = 0; k < steps; k++) {
          if (!s.shot) break;
          s.shot.x += s.shot.vx * subDt;
          s.shot.y += s.shot.vy * subDt;
          if (s.shot.x < WALL_L + R) {
            s.shot.x = WALL_L + R;
            s.shot.vx = Math.abs(s.shot.vx);
          } else if (s.shot.x > WALL_R - R) {
            s.shot.x = WALL_R - R;
            s.shot.vx = -Math.abs(s.shot.vx);
          }

          let hit = s.shot.y <= TOP_Y + R;
          if (!hit) {
            for (let r = 0; r < s.grid.length && !hit; r++) {
              for (let c = 0; c < s.grid[r].length; c++) {
                if (s.grid[r][c] < 0) continue;
                const pos = cellCenter(r, c);
                if (Math.hypot(s.shot.x - pos.x, s.shot.y - pos.y) <= R * 1.82) {
                  hit = true;
                  break;
                }
              }
            }
          }
          if (hit) {
            snapShot(s, api);
            break;
          }
        }
      }
    },

    draw(ctx, s) {
      const tr = getTransform(s);
      const W = s.W || 600;
      const H = s.H || 600;
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.5, 20, W * 0.5, H * 0.5, Math.max(W, H) * 0.72);
      bg.addColorStop(0, "#0c1e3a");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(8, 15, 32, 0.85)";
      ctx.strokeStyle = "rgba(34, 211, 238, 0.4)";
      ctx.lineWidth = 2;
      ctx.fillRect(WALL_L, TOP_Y, WALL_R - WALL_L, VH - TOP_Y - 6);
      ctx.strokeRect(WALL_L, TOP_Y, WALL_R - WALL_L, VH - TOP_Y - 6);

      // Ligne de danger
      const dangerY = TOP_Y + R + (MAX_ROWS - 1) * ROW_STEP;
      ctx.strokeStyle = "rgba(248, 113, 113, 0.35)";
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(WALL_L, dangerY);
      ctx.lineTo(WALL_R, dangerY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Grille de bulles
      for (let r = 0; r < s.grid.length; r++) {
        for (let c = 0; c < s.grid[r].length; c++) {
          const colIdx = s.grid[r][c];
          if (colIdx < 0) continue;
          const pos = cellCenter(r, c);
          ctx.fillStyle = COLORS[colIdx];
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, R - 1.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "rgba(255,255,255,0.65)";
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.32)";
          ctx.beginPath();
          ctx.arc(pos.x - 5, pos.y - 5, R * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Ligne de visée avec rebond
      if (!s.shot) {
        let px = CANNON_X;
        let py = CANNON_Y;
        let dx = Math.cos(s.aim);
        let dy = Math.sin(s.aim);
        ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 7]);
        ctx.beginPath();
        ctx.moveTo(px, py);
        for (let seg = 0; seg < 2; seg++) {
          let tMax = 160;
          if (dx < 0) tMax = Math.min(tMax, (WALL_L + R - px) / dx);
          if (dx > 0) tMax = Math.min(tMax, (WALL_R - R - px) / dx);
          if (dy < 0) tMax = Math.min(tMax, (TOP_Y + R - py) / dy);
          px += dx * tMax;
          py += dy * tMax;
          ctx.lineTo(px, py);
          if (px <= WALL_L + R + 0.5 || px >= WALL_R - R - 0.5) dx = -dx;
          else break;
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Projectile actif
      if (s.shot) {
        ctx.fillStyle = COLORS[s.shot.col];
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.shot.x, s.shot.y, R - 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Bulles décrochées
      for (const fb of s.falling) {
        ctx.fillStyle = COLORS[fb.col];
        ctx.beginPath();
        ctx.arc(fb.x, fb.y, R - 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Canon
      ctx.save();
      ctx.translate(CANNON_X, CANNON_Y);
      ctx.rotate(s.aim + Math.PI * 0.5);
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 2.5;
      ctx.fillRect(-11, -30, 22, 30);
      ctx.strokeRect(-11, -30, 22, 30);
      ctx.restore();

      // Bulle chargée + suivante
      ctx.fillStyle = COLORS[s.curColor];
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(CANNON_X, CANNON_Y, R - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = COLORS[s.nextColor];
      ctx.beginPath();
      ctx.arc(CANNON_X - 54, CANNON_Y + 4, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, CANNON_X + 56, CANNON_Y + 2, { scale: 0.55, time: s.time });
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();

      ctx.fillStyle = "#cffafe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`🫧 Bulles ${countBubbles(s.grid)}`, 18, tr.playTop - 18);
      ctx.textAlign = "right";
      ctx.fillText(`Tirs ${s.shots}`, W - 18, tr.playTop - 18);
    }
  });
})();
