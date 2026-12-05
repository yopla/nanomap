// Escarmouche Laby — Tourelles Néon (games/escarmouche_laby/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const N = 13;

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 20);
    const gridTop = top + 38;
    const ctrlH = Math.max(84, Math.min(114, H * 0.16));
    const availH = Math.max(180, H - ctrlH - gridTop - 10);
    const availW = Math.max(200, W - 24);
    const cell = Math.floor(Math.min(availW / N, availH / N));
    const gridSize = cell * N;
    const ox = (W - gridSize) * 0.5;
    const oy = gridTop + (availH - gridSize) * 0.5;

    const ctrlY = gridTop + availH + 6;
    const bSize = Math.max(36, Math.min(48, ctrlH * 0.42));
    const dpadCx = Math.max(ox + bSize * 1.4, Math.min(W * 0.28, ox + 104));
    const dpadCy = ctrlY + ctrlH * 0.48;
    const dpad = [
      { id: "left", label: "◀", x: dpadCx - bSize * 1.5, y: dpadCy - bSize * 0.5, w: bSize, h: bSize },
      { id: "right", label: "▶", x: dpadCx + bSize * 0.5, y: dpadCy - bSize * 0.5, w: bSize, h: bSize },
      { id: "up", label: "▲", x: dpadCx - bSize * 0.5, y: dpadCy - bSize * 1.0, w: bSize, h: bSize },
      { id: "down", label: "▼", x: dpadCx - bSize * 0.5, y: dpadCy + bSize * 0.0, w: bSize, h: bSize }
    ];
    const fireBtn = {
      x: Math.min(W - 104, Math.max(W * 0.66, ox + gridSize - 94)),
      y: dpadCy - 32,
      w: 90,
      h: 64
    };
    return { top, hudY, cell, gridSize, ox, oy, dpad, fireBtn };
  }

  function hasLOS(maze, ax, ay, bx, by) {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(2, Math.ceil(dist * 6));
    for (let i = 1; i < steps; i++) {
      const x = Math.floor(ax + ((bx - ax) * i) / steps);
      const y = Math.floor(ay + ((by - ay) * i) / steps);
      if (y < 0 || x < 0 || y >= N || x >= N) return false;
      if (maze[y][x] === 1) return false;
    }
    return true;
  }

  function buildMaze(targetTurrets) {
    const maze = Array.from({ length: N }, (_, y) =>
      Array.from({ length: N }, (_, x) => (x === 0 || y === 0 || x === N - 1 || y === N - 1 ? 1 : 0))
    );
    for (let y = 2; y < N - 2; y += 2) {
      for (let x = 2; x < N - 2; x += 2) {
        if (Math.random() < 0.72) maze[y][x] = 1;
        const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
        if (Math.random() < 0.48) maze[y + dy][x + dx] = 1;
      }
    }
    // Clear player start area
    maze[1][1] = 0;
    maze[1][2] = 0;
    maze[2][1] = 0;

    // Ensure full connectivity from (1,1) via BFS; carve any isolated open cell
    for (let pass = 0; pass < 4; pass++) {
      const seen = Array.from({ length: N }, () => new Uint8Array(N));
      const q = [[1, 1]];
      seen[1][1] = 1;
      let head = 0;
      while (head < q.length) {
        const [cx, cy] = q[head++];
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx > 0 && ny > 0 && nx < N - 1 && ny < N - 1 && maze[ny][nx] === 0 && !seen[ny][nx]) {
            seen[ny][nx] = 1;
            q.push([nx, ny]);
          }
        }
      }
      let opened = false;
      for (let y = 1; y < N - 1; y++) {
        for (let x = 1; x < N - 1; x++) {
          if (maze[y][x] === 0 && !seen[y][x]) {
            const dx = x > 1 ? -1 : 1;
            const dy = y > 1 ? -1 : 1;
            if (x > 1 && maze[y][x + dx] === 1) maze[y][x + dx] = 0;
            else if (y > 1 && maze[y + dy][x] === 1) maze[y + dy][x] = 0;
            opened = true;
          }
        }
      }
      if (!opened) break;
    }

    const free = [];
    for (let y = 1; y < N - 1; y++) {
      for (let x = 1; x < N - 1; x++) {
        if (maze[y][x] === 0 && x + y >= 6) free.push({ x, y });
      }
    }
    free.sort(() => Math.random() - 0.5);

    const turrets = [];
    for (let i = 0; i < targetTurrets; i++) {
      const cell = free[i] || { x: N - 2 - (i % 2) * 2, y: N - 2 - Math.floor(i / 2) * 2 };
      maze[cell.y][cell.x] = 0;
      turrets.push({
        x: cell.x + 0.5,
        y: cell.y + 0.5,
        hp: 2,
        maxHp: 2,
        charge: Math.random() * 0.5,
        cooldown: 1.45 + (i % 3) * 0.25,
        flash: 0
      });
    }
    return { maze, turrets };
  }

  function isWall(maze, x, y) {
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= N || gy >= N) return true;
    return maze[gy][gx] === 1;
  }

  function movePlayer(maze, p, vx, vy, dt) {
    const rad = 0.31;
    if (vx !== 0) {
      const nx = p.x + vx * dt;
      const tx = nx + Math.sign(vx) * rad;
      const topB = isWall(maze, tx, p.y - rad * 0.72);
      const botB = isWall(maze, tx, p.y + rad * 0.72);
      if (!topB && !botB) p.x = nx;
      else if (!topB && botB) p.y -= Math.abs(vx) * dt * 0.75;
      else if (topB && !botB) p.y += Math.abs(vx) * dt * 0.75;
    }
    if (vy !== 0) {
      const ny = p.y + vy * dt;
      const ty = ny + Math.sign(vy) * rad;
      const lB = isWall(maze, p.x - rad * 0.72, ty);
      const rB = isWall(maze, p.x + rad * 0.72, ty);
      if (!lB && !rB) p.y = ny;
      else if (!lB && rB) p.x -= Math.abs(vy) * dt * 0.75;
      else if (lB && !rB) p.x += Math.abs(vy) * dt * 0.75;
    }
  }

  function addSparks(s, gx, gy, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.8 + Math.random() * 4.2;
      s.sparks.push({ x: gx, y: gy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.32, maxLife: 0.32, col });
    }
  }

  function firePlayerShot(s, ang, api) {
    if (s.player.fireCd > 0) return;
    s.player.fireCd = 0.22;
    s.player.aim = ang;
    s.bullets.push({
      x: s.player.x + Math.cos(ang) * 0.34,
      y: s.player.y + Math.sin(ang) * 0.34,
      vx: Math.cos(ang) * 11.5,
      vy: Math.sin(ang) * 11.5,
      from: "player"
    });
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  function findAutoAimAngle(s) {
    let best = null;
    let bestD = 999;
    for (const t of s.turrets) {
      if (hasLOS(s.maze, s.player.x, s.player.y, t.x, t.y)) {
        const d = Math.hypot(t.x - s.player.x, t.y - s.player.y);
        if (d < bestD) {
          bestD = d;
          best = t;
        }
      }
    }
    if (best) return Math.atan2(best.y - s.player.y, best.x - s.player.x);
    return s.player.aim;
  }

  window.DinoAlienGames.register("escarmouche_laby", {
    init(env) {
      const p = env.params || {};
      const targetTurrets = Math.max(2, Math.floor(Number(p.targetTurrets) || 5));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const built = buildMaze(targetTurrets);
      return {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        maze: built.maze,
        turrets: built.turrets,
        bullets: [],
        sparks: [],
        player: { x: 1.5, y: 1.5, aim: 0, speed: 4.4, fireCd: 0, invuln: 0.9 },
        lives: maxLives,
        maxLives,
        destroyed: 0,
        targetTurrets,
        score: 0,
        dinosSaved: 0,
        activeBtn: "",
        ptrDown: null,
        ptrMoved: false,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, s.safeTop);

      if (s.player.fireCd > 0) s.player.fireCd = Math.max(0, s.player.fireCd - dt);
      if (s.player.invuln > 0) s.player.invuln = Math.max(0, s.player.invuln - dt);

      let vx = 0;
      let vy = 0;
      s.activeBtn = "";

      if (input.keys) {
        if (input.keys.left) vx -= 1;
        if (input.keys.right) vx += 1;
        if (input.keys.up) vy -= 1;
        if (input.keys.down) vy += 1;
      }

      if (input.justKeys && input.justKeys.action) {
        firePlayerShot(s, findAutoAimAngle(s), api);
      }

      if (input.justDown) {
        const fb = lay.fireBtn;
        if (input.x >= fb.x - 6 && input.x <= fb.x + fb.w + 6 && input.y >= fb.y - 6 && input.y <= fb.y + fb.h + 6) {
          s.activeBtn = "fire";
          firePlayerShot(s, findAutoAimAngle(s), api);
          s.ptrDown = null;
        } else {
          let onPad = false;
          for (const b of lay.dpad) {
            if (input.x >= b.x - 4 && input.x <= b.x + b.w + 4 && input.y >= b.y - 4 && input.y <= b.y + b.h + 4) {
              onPad = true;
              break;
            }
          }
          if (!onPad) {
            // Check direct tap near a turret for instant shot
            const gx = (input.x - lay.ox) / lay.cell;
            const gy = (input.y - lay.oy) / lay.cell;
            const nearTurret = s.turrets.find((t) => Math.hypot(t.x - gx, t.y - gy) < 1.1);
            if (nearTurret && input.y >= lay.oy && input.y <= lay.oy + lay.gridSize) {
              firePlayerShot(s, Math.atan2(nearTurret.y - s.player.y, nearTurret.x - s.player.x), api);
              s.ptrDown = null;
            } else {
              s.ptrDown = { x: input.x, y: input.y, t: s.time };
              s.ptrMoved = false;
            }
          }
        }
      }

      if (input.down && vx === 0 && vy === 0) {
        let onPad = false;
        for (const b of lay.dpad) {
          if (input.x >= b.x - 4 && input.x <= b.x + b.w + 4 && input.y >= b.y - 4 && input.y <= b.y + b.h + 4) {
            s.activeBtn = b.id;
            if (b.id === "left") vx = -1;
            else if (b.id === "right") vx = 1;
            else if (b.id === "up") vy = -1;
            else if (b.id === "down") vy = 1;
            onPad = true;
            break;
          }
        }
        const fb = lay.fireBtn;
        const onFire = input.x >= fb.x - 6 && input.x <= fb.x + fb.w + 6 && input.y >= fb.y - 6 && input.y <= fb.y + fb.h + 6;
        if (!onPad && !onFire && s.ptrDown) {
          if (Math.hypot(input.x - s.ptrDown.x, input.y - s.ptrDown.y) > 14) {
            s.ptrMoved = true;
          }
          if (s.ptrMoved && input.y >= lay.oy && input.y <= lay.oy + lay.gridSize) {
            const tx = (input.x - lay.ox) / lay.cell;
            const ty = (input.y - lay.oy) / lay.cell;
            const dx = tx - s.player.x;
            const dy = ty - s.player.y;
            const d = Math.hypot(dx, dy);
            if (d > 0.25) {
              vx = dx / d;
              vy = dy / d;
            }
          }
        }
      }

      if (input.justUp && s.ptrDown) {
        if (!s.ptrMoved && s.time - s.ptrDown.t < 0.28) {
          const tx = (input.x - lay.ox) / lay.cell;
          const ty = (input.y - lay.oy) / lay.cell;
          if (Math.hypot(tx - s.player.x, ty - s.player.y) > 0.25) {
            firePlayerShot(s, Math.atan2(ty - s.player.y, tx - s.player.x), api);
          } else {
            firePlayerShot(s, findAutoAimAngle(s), api);
          }
        }
        s.ptrDown = null;
        s.ptrMoved = false;
      }

      if (vx !== 0 || vy !== 0) {
        const mag = Math.hypot(vx, vy) || 1;
        vx /= mag;
        vy /= mag;
        s.player.aim = Math.atan2(vy, vx);
        movePlayer(s.maze, s.player, vx * s.player.speed, vy * s.player.speed, dt);
      }

      // Turrets LOS scan & salvo fire
      for (const t of s.turrets) {
        if (t.flash > 0) t.flash = Math.max(0, t.flash - dt);
        const sees = hasLOS(s.maze, t.x, t.y, s.player.x, s.player.y);
        if (sees) {
          t.charge += dt;
          if (t.charge >= t.cooldown) {
            t.charge = 0;
            const ang = Math.atan2(s.player.y - t.y, s.player.x - t.x);
            s.bullets.push({
              x: t.x + Math.cos(ang) * 0.35,
              y: t.y + Math.sin(ang) * 0.35,
              vx: Math.cos(ang) * 5.6,
              vy: Math.sin(ang) * 5.6,
              from: "turret"
            });
          }
        } else {
          t.charge = Math.max(0, t.charge - dt * 0.5);
        }
      }

      // Bullets
      for (let i = s.bullets.length - 1; i >= 0; i--) {
        const b = s.bullets[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (isWall(s.maze, b.x, b.y)) {
          addSparks(s, b.x, b.y, b.from === "player" ? "#38d6ff" : "#f43f5e", 4);
          s.bullets.splice(i, 1);
          continue;
        }
        if (b.from === "player") {
          let hit = false;
          for (let j = s.turrets.length - 1; j >= 0; j--) {
            const t = s.turrets[j];
            if (Math.hypot(b.x - t.x, b.y - t.y) < 0.44) {
              t.hp -= 1;
              t.flash = 0.14;
              addSparks(s, t.x, t.y, "#fde047", 8);
              hit = true;
              if (t.hp <= 0) {
                addSparks(s, t.x, t.y, "#f43f5e", 14);
                s.turrets.splice(j, 1);
                s.destroyed += 1;
                s.dinosSaved += 1;
                const pts = 65;
                s.score += pts;
                if (api) {
                  if (api.addScore) api.addScore(pts);
                  if (api.saveDino) api.saveDino(1);
                  if (api.setProgress) api.setProgress(Math.min(1, s.destroyed / s.targetTurrets));
                  if (api.audio && api.audio.playBoom) api.audio.playBoom();
                }
                if (s.destroyed >= s.targetTurrets) {
                  const bonus = 80 + s.lives * 25;
                  s.score += bonus;
                  if (api && api.addScore) api.addScore(bonus);
                  s.ended = true;
                  if (api && api.win) {
                    api.win("Toutes les tourelles détruites !", {
                      score: s.score,
                      dinosSaved: s.dinosSaved,
                      perfect: s.lives === s.maxLives
                    });
                  }
                  return;
                }
              } else if (api && api.audio && api.audio.playCoin) {
                api.audio.playCoin();
              }
              break;
            }
          }
          if (hit) {
            s.bullets.splice(i, 1);
            continue;
          }
        } else {
          if (s.player.invuln <= 0 && Math.hypot(b.x - s.player.x, b.y - s.player.y) < 0.38) {
            s.bullets.splice(i, 1);
            s.lives -= 1;
            s.player.invuln = 1.4;
            addSparks(s, s.player.x, s.player.y, "#f43f5e", 12);
            if (api && api.audio && api.audio.playFail) api.audio.playFail();
            if (s.lives <= 0) {
              s.ended = true;
              if (api && api.fail) api.fail("Touché par les salves néon !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
            continue;
          }
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, safeTop);
      const cell = lay.cell;

      ctx.fillStyle = "#080d1a";
      ctx.fillRect(0, 0, s.W, s.H);

      // Maze tiles
      for (let y = 0; y < N; y++) {
        for (let x = 0; x < N; x++) {
          const px = lay.ox + x * cell;
          const py = lay.oy + y * cell;
          if (s.maze[y][x] === 1) {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
            ctx.strokeStyle = "#334155";
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          } else {
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(px, py, cell, cell);
            ctx.strokeStyle = "rgba(56,214,255,0.06)";
            ctx.lineWidth = 1;
            ctx.strokeRect(px, py, cell, cell);
          }
        }
      }

      // LOS dashed indicators (faithful to wg.html)
      for (const t of s.turrets) {
        const ok = hasLOS(s.maze, s.player.x, s.player.y, t.x, t.y);
        ctx.save();
        ctx.strokeStyle = ok ? "rgba(244,63,94,0.52)" : "rgba(56,214,255,0.12)";
        ctx.lineWidth = ok ? 1.8 : 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(lay.ox + s.player.x * cell, lay.oy + s.player.y * cell);
        ctx.lineTo(lay.ox + t.x * cell, lay.oy + t.y * cell);
        ctx.stroke();
        ctx.restore();
      }

      // Turrets
      for (const t of s.turrets) {
        const tx = lay.ox + t.x * cell;
        const ty = lay.oy + t.y * cell;
        const r = cell * 0.34;
        const chargeRatio = Math.min(1, t.charge / t.cooldown);
        if (chargeRatio > 0.1) {
          ctx.strokeStyle = chargeRatio > 0.72 ? "#fde047" : "#fb7185";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(tx, ty, r + 4, -Math.PI / 2, -Math.PI / 2 + chargeRatio * Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = t.flash > 0 ? "#ffffff" : "#e11d48";
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2;
        ctx.fillRect(tx - r, ty - r, r * 2, r * 2);
        ctx.strokeRect(tx - r, ty - r, r * 2, r * 2);

        const ang = Math.atan2(s.player.y - t.y, s.player.x - t.x);
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx + Math.cos(ang) * r * 1.15, ty + Math.sin(ang) * r * 1.15);
        ctx.stroke();
      }

      // Bullets
      for (const b of s.bullets) {
        const bx = lay.ox + b.x * cell;
        const by = lay.oy + b.y * cell;
        ctx.fillStyle = b.from === "player" ? "#38d6ff" : "#fb7185";
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(3.5, cell * 0.14), 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(lay.ox + sp.x * cell, lay.oy + sp.y * cell, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Player
      if (!(s.player.invuln > 0 && Math.floor(s.player.invuln * 14) % 2 === 0)) {
        const px = lay.ox + s.player.x * cell;
        const py = lay.oy + s.player.y * cell;
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, cell / 64), time: s.time });
        } else {
          ctx.fillStyle = "#38d6ff";
          ctx.beginPath();
          ctx.arc(px, py, cell * 0.34, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(s.player.aim) * cell * 0.48, py + Math.sin(s.player.aim) * cell * 0.48);
        ctx.stroke();
      }

      // Controls below grid
      for (const b of lay.dpad) {
        const active = s.activeBtn === b.id;
        ctx.fillStyle = active ? "#f43f5e" : "rgba(30,41,59,0.9)";
        ctx.strokeStyle = "#f43f5e";
        ctx.lineWidth = 2;
        roundRectPath(ctx, b.x, b.y, b.w, b.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? "#080d1a" : "#ffe4e6";
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + 1);
      }

      const fb = lay.fireBtn;
      ctx.fillStyle = s.activeBtn === "fire" ? "#fde047" : "#e11d48";
      ctx.strokeStyle = "#fecdd3";
      ctx.lineWidth = 2.2;
      roundRectPath(ctx, fb.x, fb.y, fb.w, fb.h, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🔫 TIR", fb.x + fb.w * 0.5, fb.y + fb.h * 0.5 + 1);

      // HUD
      ctx.fillStyle = "#ffe4e6";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "🔫 " + s.destroyed + "/" + s.targetTurrets + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)),
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
