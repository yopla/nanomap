// Bomberman Néon — Arène Plasma (games/bomberman_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 11;
  const ROWS = 9;

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const gridTop = top + 36;
    const ctrlH = Math.max(92, Math.min(120, H * 0.17));
    const gridAvailH = Math.max(180, H - ctrlH - gridTop - 10);
    const gridAvailW = Math.max(220, W - 24);
    const cell = Math.floor(Math.min(gridAvailW / COLS, gridAvailH / ROWS));
    const gridW = cell * COLS;
    const gridH = cell * ROWS;
    const ox = (W - gridW) * 0.5;
    const oy = gridTop + (gridAvailH - gridH) * 0.5;

    // Pad directionnel + bouton Bombe dédié en bas
    const ctrlY = gridTop + gridAvailH + 6;
    const bSize = Math.max(40, Math.min(54, ctrlH * 0.44));
    const dpadCx = Math.max(ox + bSize * 1.4, Math.min(W * 0.3, ox + 110));
    const dpadCy = ctrlY + ctrlH * 0.48;
    const dpad = [
      { id: "left", label: "◀", x: dpadCx - bSize * 1.55, y: dpadCy - bSize * 0.5, w: bSize, h: bSize },
      { id: "right", label: "▶", x: dpadCx + bSize * 0.55, y: dpadCy - bSize * 0.5, w: bSize, h: bSize },
      { id: "up", label: "▲", x: dpadCx - bSize * 0.5, y: dpadCy - bSize * 1.05, w: bSize, h: bSize },
      { id: "down", label: "▼", x: dpadCx - bSize * 0.5, y: dpadCy + bSize * 0.05, w: bSize, h: bSize }
    ];
    const bombBtn = {
      x: Math.min(W - 96, Math.max(W * 0.68, ox + gridW - 88)),
      y: dpadCy - 34,
      w: 84,
      h: 68
    };
    return { top, hudY, cell, gridW, gridH, ox, oy, dpad, bombBtn };
  }

  function buildGrid() {
    const grid = [];
    for (let r = 0; r < ROWS; r++) {
      const row = new Array(COLS).fill(0);
      for (let c = 0; c < COLS; c++) {
        if (r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1 || (r % 2 === 0 && c % 2 === 0)) {
          row[c] = 1; // pilier fixe
        } else if (!(r <= 2 && c <= 2) && Math.random() < 0.42) {
          row[c] = 2; // caisse destructible
        }
      }
      grid.push(row);
    }
    return grid;
  }

  function spawnMonsters(grid, targetKills) {
    const open = [];
    for (let r = 1; r < ROWS - 1; r++) {
      for (let c = 1; c < COLS - 1; c++) {
        if (grid[r][c] === 0 && r + c >= 6) open.push({ c, r });
      }
    }
    open.sort(() => Math.random() - 0.5);
    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
    const list = [];
    for (let i = 0; i < targetKills; i++) {
      const cell = open[i] || { c: COLS - 2, r: ROWS - 2 };
      grid[cell.r][cell.c] = 0;
      const d = dirs[i % 4];
      list.push({
        x: cell.c + 0.5,
        y: cell.r + 0.5,
        dx: d[0],
        dy: d[1],
        speed: 1.95 + (i % 2) * 0.35,
        col: i % 2 === 0 ? "#fb7185" : "#f43f5e"
      });
    }
    return list;
  }

  function isBlocked(grid, bombs, cx, cy, ignoreBomb) {
    const c = Math.floor(cx);
    const r = Math.floor(cy);
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return true;
    if (grid[r][c] !== 0) return true;
    for (const b of bombs) {
      if (b.c === c && b.r === r) {
        if (ignoreBomb && ignoreBomb.c === c && ignoreBomb.r === r) continue;
        return true;
      }
    }
    return false;
  }

  function moveEnt(grid, bombs, ent, vx, vy, dt, assist) {
    const rad = 0.34;
    const curC = Math.floor(ent.x);
    const curR = Math.floor(ent.y);
    const standing = bombs.find((b) => b.c === curC && b.r === curR);

    if (vx !== 0) {
      const nx = ent.x + vx * dt;
      const tx = nx + Math.sign(vx) * rad;
      const topB = isBlocked(grid, bombs, tx, ent.y - rad * 0.72, standing);
      const botB = isBlocked(grid, bombs, tx, ent.y + rad * 0.72, standing);
      if (!topB && !botB) ent.x = nx;
      else if (assist) {
        if (!topB && botB) ent.y -= Math.abs(vx) * dt * 0.8;
        else if (topB && !botB) ent.y += Math.abs(vx) * dt * 0.8;
      }
    }
    if (vy !== 0) {
      const ny = ent.y + vy * dt;
      const ty = ny + Math.sign(vy) * rad;
      const lB = isBlocked(grid, bombs, ent.x - rad * 0.72, ty, standing);
      const rB = isBlocked(grid, bombs, ent.x + rad * 0.72, ty, standing);
      if (!lB && !rB) ent.y = ny;
      else if (assist) {
        if (!lB && rB) ent.x -= Math.abs(vy) * dt * 0.8;
        else if (lB && !rB) ent.x += Math.abs(vy) * dt * 0.8;
      }
    }
  }

  function addSparks(s, gc, gr, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 1.5 + Math.random() * 3.5;
      s.sparks.push({ x: gc + 0.5, y: gr + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.35, maxLife: 0.35, col });
    }
  }

  function placeBomb(s, api) {
    if (s.bombs.length >= s.maxBombs) return;
    const c = Math.floor(s.player.x);
    const r = Math.floor(s.player.y);
    if (s.bombs.some((b) => b.c === c && b.r === r)) return;
    s.bombs.push({ c, r, timer: 1.55, range: s.player.range });
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  function detonateBomb(s, b, api) {
    const idx = s.bombs.indexOf(b);
    if (idx >= 0) s.bombs.splice(idx, 1);
    if (api && api.audio && api.audio.playBoom) api.audio.playBoom();

    const dirs = [[0,0],[1,0],[-1,0],[0,1],[0,-1]];
    for (const [dc, dr] of dirs) {
      const steps = dc === 0 && dr === 0 ? 0 : b.range;
      for (let step = (dc === 0 && dr === 0 ? 0 : 1); step <= steps; step++) {
        const nc = b.c + dc * step;
        const nr = b.r + dr * step;
        if (nr < 0 || nc < 0 || nr >= ROWS || nc >= COLS) break;
        if (s.grid[nr][nc] === 1) break;
        s.flames.push({ c: nc, r: nr, life: 0.38 });
        addSparks(s, nc, nr, "#fb923c", 4);

        const chain = s.bombs.find((ob) => ob.c === nc && ob.r === nr);
        if (chain) chain.timer = Math.min(chain.timer, 0.04);

        if (s.grid[nr][nc] === 2) {
          s.grid[nr][nc] = 0;
          s.score += 15;
          if (api && api.addScore) api.addScore(15);
          if (Math.random() < 0.45) {
            const kinds = ["fire", "speed", "bomb"];
            s.items.push({ c: nc, r: nr, kind: kinds[Math.floor(Math.random() * kinds.length)] });
          }
          break;
        }
      }
    }
  }

  window.DinoAlienGames.register("bomberman_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetKills = Math.max(2, Math.floor(Number(p.targetKills) || 4));
      const maxLives = Math.max(1, Math.floor(Number(p.lives) || 2));
      const grid = buildGrid();
      const monsters = spawnMonsters(grid, targetKills);
      return {
        W, H, safeTop,
        grid,
        monsters,
        bombs: [],
        flames: [],
        items: [],
        sparks: [],
        player: { x: 1.5, y: 1.5, speed: 4.1, range: 2, invuln: 1.0 },
        maxBombs: 1,
        lives: maxLives,
        maxLives,
        kills: 0,
        targetKills,
        score: 0,
        dinosSaved: 0,
        activeBtn: "",
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      if (s.player.invuln > 0) s.player.invuln = Math.max(0, s.player.invuln - dt);
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const layout = getLayout(s.W, s.H, s.safeTop);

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
        placeBomb(s, api);
      }

      // Bouton Bombe dédié + Pad tactile + glisser sur grille
      if (input.justDown) {
        const bb = layout.bombBtn;
        if (input.x >= bb.x - 6 && input.x <= bb.x + bb.w + 6 && input.y >= bb.y - 6 && input.y <= bb.y + bb.h + 6) {
          s.activeBtn = "bomb";
          placeBomb(s, api);
        } else {
          // Tap directement sur la case du joueur pose aussi une bombe
          const gc = (input.x - layout.ox) / layout.cell;
          const gr = (input.y - layout.oy) / layout.cell;
          if (Math.hypot(gc - s.player.x, gr - s.player.y) < 0.75) {
            placeBomb(s, api);
          }
        }
      }

      if (input.down && vx === 0 && vy === 0) {
        let onPad = false;
        for (const b of layout.dpad) {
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
        const bb = layout.bombBtn;
        const onBomb = input.x >= bb.x - 6 && input.x <= bb.x + bb.w + 6 && input.y >= bb.y - 6 && input.y <= bb.y + bb.h + 6;
        if (!onPad && !onBomb && input.y >= layout.oy && input.y <= layout.oy + layout.gridH) {
          const tx = (input.x - layout.ox) / layout.cell;
          const ty = (input.y - layout.oy) / layout.cell;
          const dx = tx - s.player.x;
          const dy = ty - s.player.y;
          if (Math.hypot(dx, dy) > 0.22) {
            if (Math.abs(dx) > Math.abs(dy)) vx = Math.sign(dx);
            else vy = Math.sign(dy);
          }
        }
      }

      if (vx !== 0 && vy !== 0) {
        vx *= 0.7071;
        vy *= 0.7071;
      }
      moveEnt(s.grid, s.bombs, s.player, vx * s.player.speed, vy * s.player.speed, dt, true);

      // Ramassage bonus
      const pc = Math.floor(s.player.x);
      const pr = Math.floor(s.player.y);
      for (let i = s.items.length - 1; i >= 0; i--) {
        const it = s.items[i];
        if (it.c === pc && it.r === pr) {
          if (it.kind === "fire") s.player.range = Math.min(5, s.player.range + 1);
          else if (it.kind === "speed") s.player.speed = Math.min(6.2, s.player.speed + 0.6);
          else if (it.kind === "bomb") s.maxBombs = Math.min(3, s.maxBombs + 1);
          s.score += 30;
          if (api) {
            if (api.addScore) api.addScore(30);
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          s.items.splice(i, 1);
        }
      }

      // Bombes
      for (let i = s.bombs.length - 1; i >= 0; i--) {
        s.bombs[i].timer -= dt;
        if (s.bombs[i].timer <= 0) detonateBomb(s, s.bombs[i], api);
      }

      // Flammes
      for (let i = s.flames.length - 1; i >= 0; i--) {
        const fl = s.flames[i];
        fl.life -= dt;
        if (fl.life <= 0) {
          s.flames.splice(i, 1);
          continue;
        }
        if (s.player.invuln <= 0 && Math.floor(s.player.x) === fl.c && Math.floor(s.player.y) === fl.r) {
          s.lives -= 1;
          s.player.invuln = 1.8;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Touché par le plasma !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
        for (let j = s.monsters.length - 1; j >= 0; j--) {
          const m = s.monsters[j];
          if (Math.floor(m.x) === fl.c && Math.floor(m.y) === fl.r) {
            addSparks(s, Math.floor(m.x), Math.floor(m.y), "#fb7185", 10);
            s.monsters.splice(j, 1);
            s.kills += 1;
            s.dinosSaved += 1;
            const pts = 85;
            s.score += pts;
            if (api) {
              if (api.addScore) api.addScore(pts);
              if (api.saveDino) api.saveDino(1);
              if (api.setProgress) api.setProgress(Math.min(1, s.kills / s.targetKills));
              if (api.audio && api.audio.playCoin) api.audio.playCoin();
            }
            if (s.kills >= s.targetKills) {
              s.ended = true;
              const perfect = s.lives === s.maxLives;
              if (api && api.win) api.win("4 monstres éliminés !", { score: s.score, dinosSaved: s.dinosSaved, perfect });
              return;
            }
          }
        }
      }

      // Monstres patrouilleurs
      for (const m of s.monsters) {
        const ox = m.x;
        const oy = m.y;
        moveEnt(s.grid, s.bombs, m, m.dx * m.speed, m.dy * m.speed, dt, false);
        if (Math.hypot(m.x - ox, m.y - oy) < 0.005 || Math.random() < 0.025) {
          const dirs = [[1,0],[-1,0],[0,1],[0,-1]].sort(() => Math.random() - 0.5);
          for (const d of dirs) {
            if (!isBlocked(s.grid, s.bombs, m.x + d[0] * 0.55, m.y + d[1] * 0.55, null)) {
              m.dx = d[0];
              m.dy = d[1];
              break;
            }
          }
        }
        if (s.player.invuln <= 0 && Math.hypot(m.x - s.player.x, m.y - s.player.y) < 0.62) {
          s.lives -= 1;
          s.player.invuln = 1.8;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Capture par un monstre !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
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
      const layout = getLayout(s.W, s.H, safeTop);
      const cell = layout.cell;

      ctx.fillStyle = "#080c17";
      ctx.fillRect(0, 0, s.W, s.H);

      // Grille 11x9
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = layout.ox + c * cell;
          const y = layout.oy + r * cell;
          const v = s.grid[r][c];
          if (v === 1) {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
            ctx.strokeStyle = "#475569";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
          } else if (v === 2) {
            ctx.fillStyle = "#9a3412";
            ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
            ctx.strokeStyle = "#fb923c";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
          } else {
            ctx.fillStyle = "#0f172a";
            ctx.fillRect(x, y, cell, cell);
            ctx.strokeStyle = "rgba(251,146,60,0.08)";
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, cell, cell);
          }
        }
      }

      // Bonus
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = Math.max(14, Math.floor(cell * 0.55)) + "px system-ui, sans-serif";
      for (const it of s.items) {
        const icon = it.kind === "fire" ? "🔥" : (it.kind === "speed" ? "⚡" : "💣");
        ctx.fillText(icon, layout.ox + (it.c + 0.5) * cell, layout.oy + (it.r + 0.5) * cell);
      }

      // Bombes
      for (const b of s.bombs) {
        const bx = layout.ox + (b.c + 0.5) * cell;
        const by = layout.oy + (b.r + 0.5) * cell;
        const pulse = 1 + Math.sin(b.timer * 15) * 0.14;
        ctx.fillStyle = b.timer < 0.45 ? "#ef4444" : "#38bdf8";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, cell * 0.34 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Flammes plasma en croix
      for (const fl of s.flames) {
        const fx = layout.ox + fl.c * cell;
        const fy = layout.oy + fl.r * cell;
        ctx.fillStyle = "rgba(253,224,71," + Math.min(1, fl.life * 3).toFixed(2) + ")";
        ctx.fillRect(fx + 2, fy + 2, cell - 4, cell - 4);
        ctx.fillStyle = "rgba(251,146,60,0.85)";
        ctx.fillRect(fx + cell * 0.2, fy + cell * 0.2, cell * 0.6, cell * 0.6);
      }

      // Étincelles
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / sp.maxLife);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(layout.ox + sp.x * cell, layout.oy + sp.y * cell, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Monstres patrouilleurs
      for (const m of s.monsters) {
        const mx = layout.ox + m.x * cell;
        const my = layout.oy + m.y * cell;
        ctx.fillStyle = m.col;
        ctx.beginPath();
        ctx.arc(mx, my, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#090d16";
        ctx.fillRect(mx - cell * 0.16, my - cell * 0.1, cell * 0.1, cell * 0.1);
        ctx.fillRect(mx + cell * 0.06, my - cell * 0.1, cell * 0.1, cell * 0.1);
      }

      // Alien joueur
      if (!(s.player.invuln > 0 && Math.floor(s.player.invuln * 14) % 2 === 0)) {
        const px = layout.ox + s.player.x * cell;
        const py = layout.oy + s.player.y * cell;
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.36, cell / 64), time: s.time });
        } else {
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(px, py, cell * 0.35, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pad directionnel + bouton Bombe dédié en bas
      for (const b of layout.dpad) {
        const active = s.activeBtn === b.id;
        ctx.fillStyle = active ? "#fb923c" : "rgba(30,41,59,0.9)";
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 10);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? "#080c17" : "#ffedd5";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + 1);
      }

      const bb = layout.bombBtn;
      ctx.fillStyle = s.activeBtn === "bomb" ? "#fde047" : "#ea580c";
      ctx.strokeStyle = "#fed7aa";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(bb.x, bb.y, bb.w, bb.h, 14);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#080c17";
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💣", bb.x + bb.w * 0.5, bb.y + bb.h * 0.5 + 1);

      // HUD sous safeTop
      ctx.fillStyle = "#ffedd5";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("💣 " + s.kills + "/" + s.targetKills + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)), Math.max(16, layout.ox), layout.hudY);
    }
  });
})();
