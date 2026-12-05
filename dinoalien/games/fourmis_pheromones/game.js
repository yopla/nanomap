// Fourmis Phéromones — Piste Néon (games/fourmis_pheromones/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 28;
  const ROWS = 22;
  const CELL = 16;
  const VW = COLS * CELL; // 448
  const VH = ROWS * CELL; // 352

  const NEST = { x: 56, y: VH * 0.5, r: 24 };
  const FOODS = [
    { x: VW - 58, y: 74, r: 22 },
    { x: VW - 58, y: VH - 74, r: 22 }
  ];
  const OBSTACLES = [
    { x: VW * 0.44, y: VH * 0.34, r: 34 },
    { x: VW * 0.56, y: VH * 0.68, r: 34 },
    { x: VW * 0.34, y: VH * 0.74, r: 24 }
  ];

  function getTransform(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const playTop = safeTop + 40;
    const W = Math.max(240, s.W || 600);
    const H = Math.max(320, s.H || 600);
    const availW = Math.max(200, W - 24);
    const availH = Math.max(180, H - playTop - 32);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + 22 + (availH - VH * scale) * 0.5;
    return { playTop, W, H, scale, ox, oy };
  }

  function inObstacle(x, y, pad) {
    for (const ob of OBSTACLES) {
      if (Math.hypot(x - ob.x, y - ob.y) < ob.r + pad) return ob;
    }
    return null;
  }

  function buildHomeField() {
    // Distance BFS depuis le nid pour ramener les fourmis chargées sans blocage
    const dist = new Float32Array(COLS * ROWS);
    dist.fill(9999);
    const blocked = new Uint8Array(COLS * ROWS);
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const cx = (c + 0.5) * CELL;
        const cy = (r + 0.5) * CELL;
        if (inObstacle(cx, cy, 4)) blocked[r * COLS + c] = 1;
      }
    }
    const startC = Math.floor(NEST.x / CELL);
    const startR = Math.floor(NEST.y / CELL);
    const q = [[startR, startC]];
    dist[startR * COLS + startC] = 0;
    let head = 0;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    while (head < q.length) {
      const [r, c] = q[head++];
      const d0 = dist[r * COLS + c];
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
        const ni = nr * COLS + nc;
        if (blocked[ni]) continue;
        const step = (dr !== 0 && dc !== 0) ? 1.414 : 1;
        if (d0 + step < dist[ni]) {
          dist[ni] = d0 + step;
          q.push([nr, nc]);
        }
      }
    }
    return dist;
  }

  function samplePheromone(grid, x, y) {
    const c = Math.max(0, Math.min(COLS - 1, Math.floor(x / CELL)));
    const r = Math.max(0, Math.min(ROWS - 1, Math.floor(y / CELL)));
    return grid[r * COLS + c];
  }

  function paintTrail(s, vx, vy, dx, dy) {
    const c0 = Math.floor(vx / CELL);
    const r0 = Math.floor(vy / CELL);
    const mag = Math.hypot(dx, dy);
    const fx = mag > 0.5 ? dx / mag : 0;
    const fy = mag > 0.5 ? dy / mag : 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const r = r0 + dr;
        const c = c0 + dc;
        if (r < 0 || r >= ROWS || c < 0 || c >= COLS) continue;
        const cx = (c + 0.5) * CELL;
        const cy = (r + 0.5) * CELL;
        if (inObstacle(cx, cy, 1)) continue;
        const idx = r * COLS + c;
        const strength = (dr === 0 && dc === 0) ? 1.0 : 0.72;
        if (strength > s.grid[idx]) s.grid[idx] = strength;
        if (mag > 0.5) {
          s.flowX[idx] = s.flowX[idx] * 0.4 + fx * 0.6;
          s.flowY[idx] = s.flowY[idx] * 0.4 + fy * 0.6;
        }
      }
    }
  }

  window.DinoAlienGames.register("fourmis_pheromones", {
    init(env) {
      const p = (env && env.params) || {};
      const antCount = Math.max(12, Math.min(35, Math.floor(Number(p.antCount) || 22)));
      const targetDelivered = Math.max(8, Math.floor(Number(p.targetDelivered) || 20));
      const evapRate = Math.max(0.02, Math.min(0.2, Number(p.evapRate) || 0.055));

      const ants = [];
      for (let i = 0; i < antCount; i++) {
        const ang = (Math.random() - 0.5) * 1.4;
        ants.push({
          x: NEST.x + (Math.random() - 0.5) * 16,
          y: NEST.y + (Math.random() - 0.5) * 16,
          ang,
          spd: 88 + Math.random() * 20,
          carrying: false,
          wobble: Math.random() * Math.PI * 2
        });
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        cols: COLS,
        rows: ROWS,
        grid: new Float32Array(COLS * ROWS),
        flowX: new Float32Array(COLS * ROWS),
        flowY: new Float32Array(COLS * ROWS),
        homeField: buildHomeField(),
        ants,
        targetDelivered,
        delivered: 0,
        evapRate,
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

      const prog = Math.max(0, Math.min(1, s.delivered / Math.max(1, s.targetDelivered)));
      if (api && api.setProgress) api.setProgress(s.done ? 1 : prog);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.done) return;

      const tr = getTransform(s);
      if (input.down) {
        const vx = (input.x - tr.ox) / tr.scale;
        const vy = (input.y - tr.oy) / tr.scale;
        if (vx >= 0 && vx <= VW && vy >= 0 && vy <= VH) {
          paintTrail(s, vx, vy, input.dx / tr.scale, input.dy / tr.scale);
        }
      }

      // Évaporation lente des phéromones
      for (let i = 0; i < s.grid.length; i++) {
        if (s.grid[i] > 0) {
          s.grid[i] = Math.max(0, s.grid[i] - s.evapRate * dt);
        }
      }

      // Déplacement des fourmis-drones
      for (const ant of s.ants) {
        ant.wobble += dt * 7;

        if (!ant.carrying) {
          // Capteurs avant pour suivre les phéromones dessinées
          const sensorDist = 22;
          const spread = 0.6;
          const sC = samplePheromone(s.grid, ant.x + Math.cos(ant.ang) * sensorDist, ant.y + Math.sin(ant.ang) * sensorDist);
          const sL = samplePheromone(s.grid, ant.x + Math.cos(ant.ang - spread) * sensorDist, ant.y + Math.sin(ant.ang - spread) * sensorDist);
          const sR = samplePheromone(s.grid, ant.x + Math.cos(ant.ang + spread) * sensorDist, ant.y + Math.sin(ant.ang + spread) * sensorDist);

          const c = Math.max(0, Math.min(COLS - 1, Math.floor(ant.x / CELL)));
          const r = Math.max(0, Math.min(ROWS - 1, Math.floor(ant.y / CELL)));
          const idx = r * COLS + c;

          if (sC > 0.05 || sL > 0.05 || sR > 0.05) {
            if (sL > sC && sL > sR) ant.ang -= 3.6 * dt;
            else if (sR > sC && sR > sL) ant.ang += 3.6 * dt;

            // Légère orientation selon le sens de tracé du joueur
            const fx = s.flowX[idx], fy = s.flowY[idx];
            if (Math.hypot(fx, fy) > 0.2) {
              const targetAng = Math.atan2(fy, fx);
              const diff = Math.atan2(Math.sin(targetAng - ant.ang), Math.cos(targetAng - ant.ang));
              if (Math.abs(diff) < Math.PI * 0.72) {
                ant.ang += diff * 3.0 * dt;
              }
            }
          } else {
            ant.ang += (Math.sin(ant.wobble) * 1.1 + (Math.random() - 0.5) * 3.2) * dt;
          }

          // Attraction forte tout près d'un gisement de nourriture
          for (const fd of FOODS) {
            const d = Math.hypot(fd.x - ant.x, fd.y - ant.y);
            if (d < 70) {
              const ta = Math.atan2(fd.y - ant.y, fd.x - ant.x);
              const diff = Math.atan2(Math.sin(ta - ant.ang), Math.cos(ta - ant.ang));
              ant.ang += diff * 5.0 * dt;
            }
            if (d <= fd.r) {
              ant.carrying = true;
              ant.ang += Math.PI;
              if (api && api.audio && api.audio.playNote) api.audio.playNote(440, 0.05, "sine");
              break;
            }
          }
        } else {
          // Retour au nid via gradient BFS + renforcement de la piste
          const cc = Math.max(0, Math.min(COLS - 1, Math.floor(ant.x / CELL)));
          const rr = Math.max(0, Math.min(ROWS - 1, Math.floor(ant.y / CELL)));
          let bestR = rr, bestC = cc, bestD = s.homeField[rr * COLS + cc];
          for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
              const nr = rr + dr, nc = cc + dc;
              if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS) continue;
              const d = s.homeField[nr * COLS + nc];
              if (d < bestD) { bestD = d; bestR = nr; bestC = nc; }
            }
          }
          const tx = (bestC + 0.5) * CELL;
          const ty = (bestR + 0.5) * CELL;
          const targetAng = Math.atan2(ty - ant.y, tx - ant.x);
          const diff = Math.atan2(Math.sin(targetAng - ant.ang), Math.cos(targetAng - ant.ang));
          ant.ang += diff * 6.5 * dt;

          const dn = Math.hypot(NEST.x - ant.x, NEST.y - ant.y);
          if (dn <= NEST.r) {
            ant.carrying = false;
            ant.ang = (Math.random() - 0.5) * 1.4;
            s.delivered += 1;
            if (api && api.addScore) api.addScore(18);
            if (api && api.saveDino && s.delivered % 4 === 0) api.saveDino(1);
            if (api && api.audio && api.audio.playNote) {
              api.audio.playNote(587.33 + Math.min(200, s.delivered * 8), 0.08, "triangle");
            }
            for (let k = 0; k < 6; k++) {
              const a = Math.random() * Math.PI * 2;
              s.particles.push({
                x: NEST.x, y: NEST.y,
                vx: Math.cos(a) * 65, vy: Math.sin(a) * 65,
                life: 0.4, maxLife: 0.4, col: "#facc15"
              });
            }
            if (!s.done && s.delivered >= s.targetDelivered) {
              s.done = true;
              if (api && api.saveDino) api.saveDino(2);
              if (api && api.addScore) api.addScore(120);
              if (api && api.setProgress) api.setProgress(1);
              if (api && api.win) {
                api.win("20 miettes livrées au nid !", {
                  dinosSaved: 5,
                  perfect: (api.remaining || 0) >= 15
                });
              }
              return;
            }
          }
        }

        ant.x += Math.cos(ant.ang) * ant.spd * dt;
        ant.y += Math.sin(ant.ang) * ant.spd * dt;

        // Rebond bords & obstacles
        if (ant.x < 8) { ant.x = 8; ant.ang = Math.PI - ant.ang; }
        if (ant.x > VW - 8) { ant.x = VW - 8; ant.ang = Math.PI - ant.ang; }
        if (ant.y < 8) { ant.y = 8; ant.ang = -ant.ang; }
        if (ant.y > VH - 8) { ant.y = VH - 8; ant.ang = -ant.ang; }

        const ob = inObstacle(ant.x, ant.y, 4);
        if (ob) {
          const pushA = Math.atan2(ant.y - ob.y, ant.x - ob.x);
          ant.x = ob.x + Math.cos(pushA) * (ob.r + 5);
          ant.y = ob.y + Math.sin(pushA) * (ob.r + 5);
          ant.ang = pushA + (Math.random() - 0.5) * 0.7;
        }
      }
    },

    draw(ctx, s) {
      const tr = getTransform(s);
      const bg = ctx.createRadialGradient(tr.W * 0.5, tr.H * 0.5, 20, tr.W * 0.5, tr.H * 0.5, Math.max(tr.W, tr.H) * 0.75);
      bg.addColorStop(0, "#1d1a0b");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, tr.W, tr.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(10, 14, 26, 0.88)";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.38)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Pistes de phéromones
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const val = s.grid[r * COLS + c];
          if (val <= 0.02) continue;
          ctx.fillStyle = `rgba(34, 211, 238, ${(val * 0.62).toFixed(3)})`;
          ctx.fillRect(c * CELL + 1, r * CELL + 1, CELL - 2, CELL - 2);
        }
      }

      // Obstacles cristaux
      for (const ob of OBSTACLES) {
        ctx.fillStyle = "#312e81";
        ctx.strokeStyle = "#818cf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Nid Dino-Alien
      ctx.fillStyle = "rgba(192, 132, 252, 0.25)";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(NEST.x, NEST.y, NEST.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, NEST.x, NEST.y, { scale: 0.45, time: s.time });
      }

      // Gisements de miettes
      for (const fd of FOODS) {
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.strokeStyle = "#facc15";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(fd.x, fd.y, fd.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        for (let k = 0; k < 5; k++) {
          const a = k * 1.25 + s.time * 0.5;
          ctx.beginPath();
          ctx.arc(fd.x + Math.cos(a) * 8, fd.y + Math.sin(a) * 8, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Fourmis-drones
      for (const ant of s.ants) {
        ctx.save();
        ctx.translate(ant.x, ant.y);
        ctx.rotate(ant.ang);
        ctx.fillStyle = ant.carrying ? "#facc15" : "#38bdf8";
        ctx.beginPath();
        ctx.ellipse(0, 0, 5.5, 3.2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (ant.carrying) {
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(6, 0, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();

      ctx.fillStyle = "#fef08a";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`🐜 Miettes livrées : ${s.delivered}/${s.targetDelivered}`, 18, tr.playTop + 6);
      ctx.textAlign = "right";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText("Glisse pour guider", tr.W - 18, tr.playTop + 6);
    }
  });
})();
