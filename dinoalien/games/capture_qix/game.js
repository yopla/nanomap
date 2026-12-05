// Capture Qix — Territoire Dino (games/capture_qix/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GW = 40;
  const GH = 32;

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getLayout(s) {
    const top = getSafeTop(s);
    const padX = 14;
    const hudH = 42;
    const availW = Math.max(200, s.W - padX * 2);
    const availH = Math.max(160, s.H - top - hudH - 16);
    const cell = Math.min(availW / GW, availH / GH);
    const ox = (s.W - cell * GW) * 0.5;
    const oy = top + hudH + (availH - cell * GH) * 0.5;
    return { top, cell, ox, oy };
  }

  function gIdx(x, y) {
    return y * GW + x;
  }

  function inBounds(x, y) {
    return x >= 0 && x < GW && y >= 0 && y < GH;
  }

  function recomputeContours(s) {
    let filled = 0;
    for (let y = 0; y < GH; y++) {
      for (let x = 0; x < GW; x++) {
        const id = gIdx(x, y);
        if (s.grid[id] === 1) {
          filled += 1;
          let f = 0;
          if (x > 0 && s.grid[gIdx(x - 1, y)] === 1) f |= 1;
          if (x < GW - 1 && s.grid[gIdx(x + 1, y)] === 1) f |= 2;
          if (y > 0 && s.grid[gIdx(x, y - 1)] === 1) f |= 4;
          if (y < GH - 1 && s.grid[gIdx(x, y + 1)] === 1) f |= 8;
          s.bitmask[id] = f;
        } else {
          s.bitmask[id] = 0;
        }
      }
    }
    const interior = Math.max(0, filled - (GW * 2 + GH * 2 - 4));
    const totalInterior = (GW - 2) * (GH - 2);
    s.conqueredPct = Math.min(100, (interior / totalInterior) * 100);
  }

  function commitCapture(s, api) {
    let trailCount = 0;
    for (let i = 0; i < s.grid.length; i++) {
      if (s.grid[i] === 2) {
        s.grid[i] = 1;
        trailCount += 1;
      }
    }

    const visited = new Uint8Array(GW * GH);
    let capturedNow = 0;

    for (let y = 1; y < GH - 1; y++) {
      for (let x = 1; x < GW - 1; x++) {
        const start = gIdx(x, y);
        if (s.grid[start] !== 0 || visited[start]) continue;
        const comp = [start];
        visited[start] = 1;
        let hasQix = false;
        let head = 0;
        while (head < comp.length) {
          const cur = comp[head++];
          const cx = cur % GW;
          const cy = Math.floor(cur / GW);
          for (const sp of s.sparks) {
            if (Math.floor(sp.gx) === cx && Math.floor(sp.gy) === cy) {
              hasQix = true;
            }
          }
          const nbs = [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
          for (const [nx, ny] of nbs) {
            if (!inBounds(nx, ny)) continue;
            const nid = gIdx(nx, ny);
            if (s.grid[nid] === 0 && !visited[nid]) {
              visited[nid] = 1;
              comp.push(nid);
            }
          }
        }
        if (!hasQix) {
          for (const cid of comp) s.grid[cid] = 1;
          capturedNow += comp.length;
        }
      }
    }

    s.player.cutting = false;
    recomputeContours(s);

    const pts = Math.max(25, 25 + Math.round((trailCount + capturedNow) * 0.75));
    s.score += pts;
    api.addScore(pts);
    s.dinosSaved += 1;
    api.saveDino(1);
    api.audio.playCoin();
    api.setProgress(Math.min(1, s.conqueredPct / s.targetPercent));
  }

  function failTrail(s, api) {
    for (let i = 0; i < s.grid.length; i++) {
      if (s.grid[i] === 2) s.grid[i] = 0;
    }
    s.player.cutting = false;
    s.player.gx = s.lastSafeGx;
    s.player.gy = s.lastSafeGy;
    s.lives -= 1;
    s.flashT = 0.45;
    api.audio.playFail();
  }

  window.DinoAlienGames.register("capture_qix", {
    init(env) {
      const p = env.params || {};
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const targetPercent = Math.max(30, Number(p.targetPercent) || 60);

      const grid = new Uint8Array(GW * GH);
      const bitmask = new Uint8Array(GW * GH);
      for (let x = 0; x < GW; x++) {
        grid[gIdx(x, 0)] = 1;
        grid[gIdx(x, GH - 1)] = 1;
      }
      for (let y = 0; y < GH; y++) {
        grid[gIdx(0, y)] = 1;
        grid[gIdx(GW - 1, y)] = 1;
      }

      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: getSafeTop(null, env),
        grid,
        bitmask,
        player: { gx: 20, gy: GH - 1, cutting: false, moveAcc: 0 },
        lastSafeGx: 20,
        lastSafeGy: GH - 1,
        sparks: [
          { gx: 14.5, gy: 13.5, vx: 8.4, vy: 6.8 },
          { gx: 25.5, gy: 18.5, vx: -7.6, vy: 8.2 }
        ],
        lives: maxLives,
        maxLives,
        targetPercent,
        conqueredPct: 0,
        score: 0,
        dinosSaved: 0,
        flashT: 0,
        time: 0
      };
      recomputeContours(state);
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);
      const lay = getLayout(s);

      // Direction clavier OU pointeur tactile/souris
      let dx = 0;
      let dy = 0;
      if (input.keys.left) dx = -1;
      else if (input.keys.right) dx = 1;
      else if (input.keys.up) dy = -1;
      else if (input.keys.down) dy = 1;
      else if (input.down) {
        const pgx = (input.x - lay.ox) / lay.cell - 0.5;
        const pgy = (input.y - lay.oy) / lay.cell - 0.5;
        const ddx = pgx - s.player.gx;
        const ddy = pgy - s.player.gy;
        if (Math.abs(ddx) > 0.45 || Math.abs(ddy) > 0.45) {
          if (Math.abs(ddx) >= Math.abs(ddy)) dx = Math.sign(ddx);
          else dy = Math.sign(ddy);
        }
      }

      s.player.moveAcc += dt;
      const stepInterval = 0.048;
      while (s.player.moveAcc >= stepInterval && (dx !== 0 || dy !== 0)) {
        s.player.moveAcc -= stepInterval;
        const nx = s.player.gx + dx;
        const ny = s.player.gy + dy;
        if (!inBounds(nx, ny)) break;
        const curVal = s.grid[gIdx(s.player.gx, s.player.gy)];
        const nxtVal = s.grid[gIdx(nx, ny)];

        if (nxtVal === 2) {
          failTrail(s, api);
          if (s.lives <= 0) {
            api.fail("Traînée auto-coupée !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
          break;
        }

        if (curVal === 1 && nxtVal === 0) {
          s.player.cutting = true;
          s.lastSafeGx = s.player.gx;
          s.lastSafeGy = s.player.gy;
        }

        s.player.gx = nx;
        s.player.gy = ny;

        if (s.player.cutting) {
          if (nxtVal === 1) {
            commitCapture(s, api);
            s.lastSafeGx = nx;
            s.lastSafeGy = ny;
            if (s.conqueredPct >= s.targetPercent) {
              const bonus = 150 + s.lives * 30;
              s.score += bonus;
              api.addScore(bonus);
              s.dinosSaved += 2;
              api.saveDino(2);
              api.win("Territoire conquis à " + Math.round(s.conqueredPct) + "% !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
              return;
            }
          } else {
            s.grid[gIdx(nx, ny)] = 2;
          }
        } else if (nxtVal === 1) {
          s.lastSafeGx = nx;
          s.lastSafeGy = ny;
        }
      }
      if (dx === 0 && dy === 0) s.player.moveAcc = 0;

      // Déplacement des 2 étincelles Qix dans la zone libre
      for (const sp of s.sparks) {
        const ngx = sp.gx + sp.vx * dt;
        const ngy = sp.gy + sp.vy * dt;
        const ix = Math.max(0, Math.min(GW - 1, Math.floor(ngx)));
        const iy = Math.max(0, Math.min(GH - 1, Math.floor(ngy)));
        const curIx = Math.max(0, Math.min(GW - 1, Math.floor(sp.gx)));
        const curIy = Math.max(0, Math.min(GH - 1, Math.floor(sp.gy)));

        if (s.grid[gIdx(ix, curIy)] === 1) sp.vx *= -1;
        else sp.gx = ngx;

        if (s.grid[gIdx(curIx, iy)] === 1) sp.vy *= -1;
        else sp.gy = ngy;

        if (s.player.cutting) {
          const cx = Math.max(0, Math.min(GW - 1, Math.floor(sp.gx)));
          const cy = Math.max(0, Math.min(GH - 1, Math.floor(sp.gy)));
          const dPlayer = Math.hypot(sp.gx - (s.player.gx + 0.5), sp.gy - (s.player.gy + 0.5));
          if (s.grid[gIdx(cx, cy)] === 2 || dPlayer < 1.15) {
            failTrail(s, api);
            if (s.lives <= 0) {
              api.fail("Traînée coupée par un Qix !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
            break;
          }
        }
      }
    },
    draw(ctx, s, drawApi) {
      const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      s.safeTop = top;
      const lay = getLayout(s);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#06111c";
      ctx.fillRect(0, 0, s.W, s.H);

      if (s.flashT > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.flashT * 0.5})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // Fond grille libre
      ctx.fillStyle = "#0b1a2a";
      ctx.fillRect(lay.ox, lay.oy, GW * lay.cell, GH * lay.cell);

      // Tuiles conquises & traînée active
      for (let y = 0; y < GH; y++) {
        for (let x = 0; x < GW; x++) {
          const id = gIdx(x, y);
          const v = s.grid[id];
          const px = lay.ox + x * lay.cell;
          const py = lay.oy + y * lay.cell;
          if (v === 1) {
            const f = s.bitmask[id];
            ctx.fillStyle = f === 15 ? "rgba(16, 185, 129, 0.36)" : "rgba(52, 211, 153, 0.28)";
            ctx.fillRect(px, py, lay.cell + 0.5, lay.cell + 0.5);
            ctx.strokeStyle = "#34d399";
            ctx.lineWidth = 1.6;
            if ((f & 1) === 0) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py + lay.cell); ctx.stroke(); }
            if ((f & 2) === 0) { ctx.beginPath(); ctx.moveTo(px + lay.cell, py); ctx.lineTo(px + lay.cell, py + lay.cell); ctx.stroke(); }
            if ((f & 4) === 0) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + lay.cell, py); ctx.stroke(); }
            if ((f & 8) === 0) { ctx.beginPath(); ctx.moveTo(px, py + lay.cell); ctx.lineTo(px + lay.cell, py + lay.cell); ctx.stroke(); }
          } else if (v === 2) {
            ctx.fillStyle = "#fde047";
            ctx.fillRect(px + 1, py + 1, Math.max(2, lay.cell - 2), Math.max(2, lay.cell - 2));
          }
        }
      }

      // 2 Étincelles Qix
      for (const sp of s.sparks) {
        const sx = lay.ox + sp.gx * lay.cell;
        const sy = lay.oy + sp.gy * lay.cell;
        const sr = Math.max(8, lay.cell * 0.95);
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(s.time * 5);
        ctx.fillStyle = "rgba(244, 63, 94, 0.35)";
        ctx.strokeStyle = "#fb7185";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2;
          const r = k % 2 === 0 ? sr : sr * 0.48;
          if (k === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Joueur (Alien)
      const plX = lay.ox + (s.player.gx + 0.5) * lay.cell;
      const plY = lay.oy + (s.player.gy + 0.5) * lay.cell;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, plX, plY, { scale: Math.max(0.38, lay.cell / 26), time: s.time });
      } else {
        ctx.fillStyle = s.player.cutting ? "#fde047" : "#4ade80";
        ctx.beginPath();
        ctx.arc(plX, plY, Math.max(6, lay.cell * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("✂️ " + Math.floor(s.conqueredPct) + "% / " + s.targetPercent + "%   " + "❤️".repeat(Math.max(0, s.lives)), 20, hudY);
    }
  });
})();
