// Foreuse Dino — Cristaux Souterrains (games/foreuse_cristaux/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GW = 24;
  const GH = 24;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const padX = 12;
    const hudH = 40;
    const availW = Math.max(200, s.W - padX * 2);
    const availH = Math.max(180, s.H - top - hudH - 14);
    const cell = Math.min(availW / GW, availH / GH);
    const ox = (s.W - cell * GW) * 0.5;
    const oy = top + hudH + (availH - cell * GH) * 0.5;
    return { top, hudY: Math.round(top + 20), cell, ox, oy };
  }

  function idx(x, y) {
    return y * GW + x;
  }

  function inBounds(x, y) {
    return x >= 0 && x < GW && y >= 0 && y < GH;
  }

  function isWall(s, x, y) {
    if (!inBounds(x, y)) return true;
    const v = s.map[idx(x, y)];
    return v === 1 || v === 3 || v === 4;
  }

  function isFree(s, x, y) {
    if (!inBounds(x, y)) return false;
    return s.map[idx(x, y)] === 0;
  }

  function isDig(s, x, y) {
    if (!isWall(s, x, y) || !inBounds(x, y)) return false;
    return s.sel[idx(x, y)] > 0;
  }

  function spawnBurst(s, gx, gy, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 2.2 + Math.random() * 5.2;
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

  function findPathDirToSel(s) {
    const startX = s.cx;
    const startY = s.cy;
    const q = [[startX, startY, 0, 0]];
    const vis = new Uint8Array(GW * GH);
    vis[idx(startX, startY)] = 1;
    const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]];
    let head = 0;
    while (head < q.length && head < 600) {
      const [x, y, fdx, fdy] = q[head++];
      for (const [dx, dy] of dirs) {
        const nx = x + dx;
        const ny = y + dy;
        if (!inBounds(nx, ny)) continue;
        const id = idx(nx, ny);
        if (s.sel[id] > 0 && isWall(s, nx, ny)) {
          return fdx !== 0 || fdy !== 0 ? [fdx, fdy] : [dx, dy];
        }
        if (!vis[id] && !isWall(s, nx, ny)) {
          vis[id] = 1;
          q.push([nx, ny, fdx !== 0 || fdy !== 0 ? fdx : dx, fdx !== 0 || fdy !== 0 ? fdy : dy]);
        }
      }
    }
    return null;
  }

  function paintLine(s, x0, y0, x1, y1, mode) {
    let dx = Math.abs(x1 - x0);
    let dy = Math.abs(y1 - y0);
    let sx = x0 < x1 ? 1 : -1;
    let sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let cx = x0;
    let cy = y0;
    for (let guard = 0; guard < 64; guard++) {
      if (inBounds(cx, cy)) {
        const id = idx(cx, cy);
        if (isWall(s, cx, cy)) {
          if (mode === 1) s.sel[id] = 1;
          else if (mode === 2) s.sel[id] = 0;
        } else if (s.map[id] === 2) {
          s.map[id] = 0;
        }
      }
      if (cx === x1 && cy === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) { err -= dy; cx += sx; }
      if (e2 < dx) { err += dx; cy += sy; }
    }
  }

  function digWall(s, ax, ay, api) {
    if (!inBounds(ax, ay) || !isWall(s, ax, ay)) return;
    const id = idx(ax, ay);
    const prev = s.map[id];
    s.sel[id] = 0;
    s.map[id] = 0;

    if (prev === 3) {
      s.crystalsFound += 1;
      const pts = 40;
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      s.dinosSaved += 1;
      if (api && api.saveDino) api.saveDino(1);
      if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
      if (api && api.setProgress) api.setProgress(Math.min(1, s.crystalsFound / s.targetCrystals));
      spawnBurst(s, ax, ay, "#38bdf8", 16);
      if (s.crystalsFound >= s.targetCrystals && !s.ended) {
        const bonus = 100 + s.lives * 25;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        s.dinosSaved += 1;
        if (api && api.saveDino) api.saveDino(1);
        s.ended = true;
        if (api && api.win) {
          api.win("Tous les cristaux extraits !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: s.lives === s.maxLives
          });
        }
      }
    } else if (prev === 4) {
      s.lives -= 1;
      s.flashT = 0.45;
      if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
      spawnBurst(s, ax, ay, "#f97316", 18);
      if (s.lives <= 0 && !s.ended) {
        s.ended = true;
        if (api && api.fail) {
          api.fail("Foreuse percée par la lave !", {
            score: s.score,
            dinosSaved: s.dinosSaved
          });
        }
      }
    } else {
      s.score += 2;
      if (api && api.addScore) api.addScore(2);
      if (api && api.audio && api.audio.playTick && (s.stepCount % 3 === 0)) {
        api.audio.playTick();
      }
      spawnBurst(s, ax, ay, "#fbbf24", 4);
    }
  }

  function stepBot(s, api) {
    if (s.ended) return;
    s.stepCount += 1;
    s.map[idx(s.cx, s.cy)] = 2;

    // Priorité au pilotage direct clavier si actif
    if (s.steerX !== 0 || s.steerY !== 0) {
      const tx = s.cx + s.steerX;
      const ty = s.cy + s.steerY;
      if (inBounds(tx, ty)) {
        if (isWall(s, tx, ty)) {
          s.sel[idx(tx, ty)] = 1;
          digWall(s, tx, ty, api);
        }
        if (!s.ended && !isWall(s, tx, ty)) {
          s.vx = s.steerX;
          s.vy = s.steerY;
          s.cx = tx;
          s.cy = ty;
          s.wt = 0;
        }
      }
      return;
    }

    if (isFree(s, s.cx, s.cy - 1)) { s.vy = -1; s.vx = 0; }
    else if (isFree(s, s.cx, s.cy + 1)) { s.vy = 1; s.vx = 0; }
    else if (isFree(s, s.cx - 1, s.cy)) { s.vx = -1; s.vy = 0; }
    else if (isFree(s, s.cx + 1, s.cy)) { s.vx = 1; s.vy = 0; }

    if (isDig(s, s.cx, s.cy - 1)) { s.vy = -1; s.vx = 0; digWall(s, s.cx, s.cy - 1, api); }
    else if (isDig(s, s.cx, s.cy + 1)) { s.vy = 1; s.vx = 0; digWall(s, s.cx, s.cy + 1, api); }
    else if (isDig(s, s.cx - 1, s.cy)) { s.vx = -1; s.vy = 0; digWall(s, s.cx - 1, s.cy, api); }
    else if (isDig(s, s.cx + 1, s.cy)) { s.vx = 1; s.vy = 0; digWall(s, s.cx + 1, s.cy, api); }

    if (s.ended) return;

    if (s.map[idx(s.cx, s.cy)] === 2) s.wt += 1;
    if (s.wt >= 2) {
      const pathDir = findPathDirToSel(s);
      if (pathDir) {
        s.vx = pathDir[0];
        s.vy = pathDir[1];
        s.wt = 0;
      } else {
        s.vx = 0;
        s.vy = 0;
        const dirs = [[1, 0], [-1, 0], [0, -1], [0, 1]];
        for (const [dkx, dky] of dirs) {
          for (let i = 1; i < 18; i++) {
            const tx = s.cx + dkx * i;
            const ty = s.cy + dky * i;
            if (isWall(s, tx, ty)) {
              if (inBounds(tx, ty) && s.sel[idx(tx, ty)] > 0) {
                s.vx = dkx; s.vy = dky;
              }
              break;
            } else if (s.map[idx(tx, ty)] === 0) {
              s.vx = dkx; s.vy = dky; break;
            }
          }
          if (s.vx !== 0 || s.vy !== 0) break;
        }
        if (s.vx === 0 && s.vy === 0) {
          s.vx = 1; s.vy = 0; s.wt = 0;
          const turns = Math.floor(Math.random() * 4);
          for (let i = 0; i < turns; i++) {
            const t = s.vx; s.vx = -s.vy; s.vy = t;
          }
        }
      }
    }

    const kx = s.cx + s.vx;
    const ky = s.cy + s.vy;
    if (!isWall(s, kx, ky)) {
      s.cx = kx;
      s.cy = ky;
    } else {
      const t = s.vx; s.vx = -s.vy; s.vy = t;
    }
  }

  window.DinoAlienGames.register("foreuse_cristaux", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCrystals = Math.max(4, Math.min(14, Math.floor(Number(p.targetCrystals) || 8)));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const map = new Uint8Array(GW * GH);
      const sel = new Uint8Array(GW * GH);
      map.fill(1);

      // Caverne de départ centrale sûre
      for (let y = 9; y <= 14; y++) {
        for (let x = 9; x <= 14; x++) {
          map[idx(x, y)] = 0;
        }
      }

      // Placer targetCrystals + 2 cristaux dans la roche
      const crystalTotal = targetCrystals + 2;
      let placed = 0;
      let tries = 0;
      while (placed < crystalTotal && tries < 800) {
        tries++;
        const x = 1 + Math.floor(Math.random() * (GW - 2));
        const y = 1 + Math.floor(Math.random() * (GH - 2));
        if (map[idx(x, y)] !== 1) continue;
        const dist = Math.hypot(x - 11.5, y - 11.5);
        if (dist < 4.2 || dist > 11.2) continue;
        let nearCrystal = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (inBounds(x + dx, y + dy) && map[idx(x + dx, y + dy)] === 3) nearCrystal = true;
          }
        }
        if (nearCrystal) continue;
        map[idx(x, y)] = 3;
        placed++;
      }

      // Placer poches de lave (4) hors zone immédiate des cristaux
      let haz = 0;
      tries = 0;
      while (haz < 7 && tries < 800) {
        tries++;
        const x = 1 + Math.floor(Math.random() * (GW - 2));
        const y = 1 + Math.floor(Math.random() * (GH - 2));
        if (map[idx(x, y)] !== 1) continue;
        const dist = Math.hypot(x - 11.5, y - 11.5);
        if (dist < 4.5 || dist > 10.5) continue;
        let blocked = false;
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            if (inBounds(x + dx, y + dy)) {
              const v = map[idx(x + dx, y + dy)];
              if (v === 3 || v === 4 || v === 0) blocked = true;
            }
          }
        }
        if (blocked) continue;
        map[idx(x, y)] = 4;
        haz++;
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        gw: GW,
        gh: GH,
        map,
        sel,
        cx: 12,
        cy: 12,
        bx: 12,
        by: 12,
        vx: 1,
        vy: 0,
        wt: 0,
        curX: 12,
        curY: 8,
        prevPtrX: -1,
        prevPtrY: -1,
        paintMode: 0,
        steerX: 0,
        steerY: 0,
        stepAcc: 0,
        stepCount: 0,
        targetCrystals,
        crystalsFound: 0,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        particles: [],
        flashT: 0,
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
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);

      const lay = getLayout(s, api);

      // Contrôle clavier direct pour piloter la foreuse
      s.steerX = 0;
      s.steerY = 0;
      if (input.keys.left) s.steerX = -1;
      else if (input.keys.right) s.steerX = 1;
      else if (input.keys.up) s.steerY = -1;
      else if (input.keys.down) s.steerY = 1;

      if (s.steerX !== 0 || s.steerY !== 0) {
        s.curX = Math.max(0, Math.min(GW - 1, s.cx + s.steerX));
        s.curY = Math.max(0, Math.min(GH - 1, s.cy + s.steerY));
      }

      // Contrôle tactile / souris par glisser pour tracer les galeries
      const pgx = Math.floor((input.x - lay.ox) / lay.cell);
      const pgy = Math.floor((input.y - lay.oy) / lay.cell);
      if (inBounds(pgx, pgy)) {
        s.curX = pgx;
        s.curY = pgy;
      }

      if (input.justDown) {
        const cx = Math.max(0, Math.min(GW - 1, pgx));
        const cy = Math.max(0, Math.min(GH - 1, pgy));
        s.paintMode = (isWall(s, cx, cy) && s.sel[idx(cx, cy)] > 0) ? 2 : 1;
        paintLine(s, cx, cy, cx, cy, s.paintMode);
        s.prevPtrX = cx;
        s.prevPtrY = cy;
      } else if (input.down) {
        const cx = Math.max(0, Math.min(GW - 1, pgx));
        const cy = Math.max(0, Math.min(GH - 1, pgy));
        if (s.paintMode === 0) s.paintMode = 1;
        const lx = s.prevPtrX >= 0 ? s.prevPtrX : cx;
        const ly = s.prevPtrY >= 0 ? s.prevPtrY : cy;
        paintLine(s, lx, ly, cx, cy, s.paintMode);
        s.prevPtrX = cx;
        s.prevPtrY = cy;
      } else {
        s.paintMode = 0;
        s.prevPtrX = -1;
        s.prevPtrY = -1;
      }

      // Touche action : marquer autour de la foreuse / curseur
      if (input.justKeys && input.justKeys.action) {
        const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        for (const [dx, dy] of dirs) {
          const tx = s.cx + dx;
          const ty = s.cy + dy;
          if (inBounds(tx, ty) && isWall(s, tx, ty) && s.map[idx(tx, ty)] !== 4) {
            s.sel[idx(tx, ty)] = 1;
          }
        }
      }

      const stepInterval = (s.steerX !== 0 || s.steerY !== 0) ? 0.095 : 0.08;
      s.stepAcc += dt;
      while (s.stepAcc >= stepInterval && !s.ended) {
        s.stepAcc -= stepInterval;
        stepBot(s, api);
      }

      // Lissage visuel de la foreuse
      s.bx += (s.cx - s.bx) * Math.min(1, dt * 18);
      s.by += (s.cy - s.by) * Math.min(1, dt * 18);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);
      const cell = lay.cell;

      // Fond caverne profonde
      const bg = ctx.createLinearGradient(0, lay.top, 0, s.H);
      bg.addColorStop(0, "#120d1a");
      bg.addColorStop(1, "#09070f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cadre du sous-sol
      ctx.fillStyle = "#0b0912";
      ctx.fillRect(lay.ox - 3, lay.oy - 3, GW * cell + 6, GH * cell + 6);
      ctx.strokeStyle = "rgba(245, 158, 11, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(lay.ox - 3, lay.oy - 3, GW * cell + 6, GH * cell + 6);

      const pulse = 0.65 + 0.35 * Math.sin(s.time * 5.5);

      for (let y = 0; y < GH; y++) {
        const stratum = y < 8 ? "#3a281e" : (y < 16 ? "#2d2028" : "#221b2d");
        const stratumHi = y < 8 ? "#4d3629" : (y < 16 ? "#3c2a35" : "#30263f");
        for (let x = 0; x < GW; x++) {
          const id = idx(x, y);
          const v = s.map[id];
          const px = lay.ox + x * cell;
          const py = lay.oy + y * cell;

          if (v === 0) {
            ctx.fillStyle = "#121728";
            ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
          } else if (v === 2) {
            ctx.fillStyle = "#0e1320";
            ctx.fillRect(px, py, cell + 0.5, cell + 0.5);
          } else if (v === 1) {
            ctx.fillStyle = ((x + y) & 1) ? stratum : stratumHi;
            ctx.fillRect(px + 0.4, py + 0.4, cell - 0.8, cell - 0.8);
          } else if (v === 3) {
            // Roche + Cristal Dino
            ctx.fillStyle = stratum;
            ctx.fillRect(px + 0.4, py + 0.4, cell - 0.8, cell - 0.8);
            const cx = px + cell * 0.5;
            const cy = py + cell * 0.5;
            const cr = cell * 0.42;
            ctx.fillStyle = `rgba(56, 189, 248, ${0.7 + 0.3 * pulse})`;
            ctx.beginPath();
            ctx.moveTo(cx, cy - cr);
            ctx.lineTo(cx + cr * 0.82, cy);
            ctx.lineTo(cx, cy + cr);
            ctx.lineTo(cx - cr * 0.82, cy);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = 1.2;
            ctx.stroke();
          } else if (v === 4) {
            // Poche de lave
            ctx.fillStyle = "#3f1419";
            ctx.fillRect(px + 0.4, py + 0.4, cell - 0.8, cell - 0.8);
            const cx = px + cell * 0.5;
            const cy = py + cell * 0.5;
            ctx.fillStyle = `rgba(249, 115, 22, ${0.65 + 0.35 * pulse})`;
            ctx.beginPath();
            ctx.arc(cx, cy, cell * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = "#fef08a";
            ctx.beginPath();
            ctx.arc(cx - cell * 0.08, cy - cell * 0.08, cell * 0.13, 0, Math.PI * 2);
            ctx.fill();
          }

          if (s.sel[id] > 0) {
            ctx.fillStyle = "rgba(250, 204, 21, 0.48)";
            ctx.fillRect(px + 1, py + 1, Math.max(2, cell - 2), Math.max(2, cell - 2));
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 1;
            ctx.strokeRect(px + 1, py + 1, Math.max(2, cell - 2), Math.max(2, cell - 2));
          }
        }
      }

      // Réticule curseur
      ctx.strokeStyle = "rgba(253, 224, 71, 0.85)";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(lay.ox + s.curX * cell + 0.5, lay.oy + s.curY * cell + 0.5, cell - 1, cell - 1);

      // Foreuse DinoAlien
      const botX = lay.ox + (s.bx + 0.5) * cell;
      const botY = lay.oy + (s.by + 0.5) * cell;
      const ang = Math.atan2(s.vy, s.vx);
      ctx.save();
      ctx.translate(botX, botY);
      ctx.rotate(ang);
      // Cône foreur
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#fef3c7";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(cell * 0.65, 0);
      ctx.lineTo(-cell * 0.35, -cell * 0.42);
      ctx.lineTo(-cell * 0.35, cell * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, botX, botY - cell * 0.1, {
          scale: Math.max(0.24, cell / 38),
          time: s.time
        });
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(lay.ox + pt.gx * cell, lay.oy + pt.gy * cell, Math.max(1.8, cell * 0.16), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.55})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#fef3c7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`💎 ${s.crystalsFound}/${s.targetCrystals}`, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#fde68a";
      ctx.fillText(`🛡️ ${s.lives}/${s.maxLives}`, s.W - 18, lay.hudY);
    }
  });
})();
