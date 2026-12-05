// Bulles Oracle — Confinement (games/bulles_oracle/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 500;
  const GRID_N = 8;
  const CELL = VW / GRID_N;
  const PULSE_BTN = { x: VW - 112, y: 8, w: 104, h: 30 };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function computeTOI(a, b) {
    const rx = b.x - a.x;
    const ry = b.y - a.y;
    const vx = b.vx - a.vx;
    const vy = b.vy - a.vy;
    const R = a.r + b.r;
    const c = rx * rx + ry * ry - R * R;
    if (c <= 0) return 0;
    const aa = vx * vx + vy * vy;
    if (aa < 1e-4) return Infinity;
    const bb = rx * vx + ry * vy;
    if (bb >= 0) return Infinity;
    const disc = bb * bb - aa * c;
    if (disc < 0) return Infinity;
    const t = (-bb - Math.sqrt(disc)) / aa;
    return t >= 0 ? t : Infinity;
  }

  function computeFutureGhost(b, bubbles) {
    const pts = [{ x: b.x, y: b.y }];
    let gx = b.x;
    let gy = b.y;
    let gvx = b.vx;
    let gvy = b.vy;
    const stepDt = 0.05;
    for (let k = 0; k < 22; k++) {
      gx += gvx * stepDt;
      gy += gvy * stepDt;
      if (gx < b.r) { gx = b.r; gvx *= -1; }
      if (gx > VW - b.r) { gx = VW - b.r; gvx *= -1; }
      if (gy < b.r) { gy = b.r; gvy *= -1; }
      if (gy > VH - b.r) { gy = VH - b.r; gvy *= -1; }
      for (const bub of bubbles) {
        const dx = gx - bub.x;
        const dy = gy - bub.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < bub.r + b.r) {
          const nx = dx / d;
          const ny = dy / d;
          const vn = gvx * nx + gvy * ny;
          if (vn < 0) { gvx -= 2 * vn * nx; gvy -= 2 * vn * ny; }
          gx = bub.x + nx * (bub.r + b.r);
          gy = bub.y + ny * (bub.r + b.r);
        }
      }
      if (k % 2 === 1) pts.push({ x: gx, y: gy });
    }
    b.ghost = pts;
  }

  function startBubble(s, x, y) {
    if (s.ended || s.growing) return;
    for (const bub of s.bubbles) {
      if (Math.hypot(x - bub.x, y - bub.y) < bub.r + 8) return;
    }
    for (const b of s.balls) {
      if (Math.hypot(x - b.x, y - b.y) < b.r + 10) return;
    }
    s.growing = {
      x: Math.max(16, Math.min(VW - 16, x)),
      y: Math.max(16, Math.min(VH - 16, y)),
      r: 8
    };
  }

  function lockGrowingBubble(s, api) {
    if (!s.growing) return;
    if (s.growing.r >= 12) {
      s.bubbles.push(s.growing);
      const pts = Math.max(15, Math.round(s.growing.r * 1.6));
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
      if (s.bubbles.length % 2 === 0 && api && api.saveDino) {
        s.dinosSaved += 1;
        api.saveDino(1);
      }
    }
    s.growing = null;
  }

  function impulseCursor(s, api) {
    if (s.ended || s.impulseCd > 0) return;
    s.impulseCd = 1.6;
    s.fx.push({ x: s.ptrX, y: s.ptrY, r: 10, maxR: s.ptrRadius, life: 0.28, maxLife: 0.28 });
    for (const b of s.balls) {
      const dx = b.x - s.ptrX;
      const dy = b.y - s.ptrY;
      const d = Math.hypot(dx, dy) || 1;
      if (d < s.ptrRadius + b.r) {
        b.vx += (dx / d) * 165;
        b.vy += (dy / d) * 165;
        const spd = Math.hypot(b.vx, b.vy) || 1;
        if (spd > 210) {
          b.vx = (b.vx / spd) * 210;
          b.vy = (b.vy / spd) * 210;
        }
      }
    }
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  function inPulseBtn(vx, vy) {
    return vx >= PULSE_BTN.x && vx <= PULSE_BTN.x + PULSE_BTN.w && vy >= PULSE_BTN.y && vy <= PULSE_BTN.y + PULSE_BTN.h;
  }

  window.DinoAlienGames.register("bulles_oracle", {
    init(env) {
      const p = (env && env.params) || {};
      const targetPct = Math.max(15, Number(p.targetPct) || 40);
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const balls = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + 0.3;
        const spd = 85 + Math.random() * 60;
        balls.push({
          x: 80 + Math.random() * (VW - 160),
          y: 80 + Math.random() * (VH - 160),
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          r: 10 + (i % 3) * 3,
          m: 1 + (i % 3) * 0.5,
          ghost: []
        });
      }
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        GRID_N,
        CELL,
        PULSE_BTN,
        targetPct,
        maxLives,
        lives: maxLives,
        balls,
        bubbles: [],
        growing: null,
        toiLinks: [],
        spatialHits: [],
        fx: [],
        ptrX: VW * 0.5,
        ptrY: VH * 0.5,
        ptrRadius: 76,
        impulseCd: 0,
        invulnT: 0,
        areaPct: 0,
        score: 0,
        dinosSaved: 0,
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
      if (s.impulseCd > 0) s.impulseCd = Math.max(0, s.impulseCd - dt);
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      const lay = getLayout(s, null);
      const vx = (input.x - lay.ox) / (lay.scale || 1);
      const vy = (input.y - lay.oy) / (lay.scale || 1);

      if (input.justRightDown) {
        s.ptrX = Math.max(16, Math.min(VW - 16, vx));
        s.ptrY = Math.max(16, Math.min(VH - 16, vy));
        impulseCursor(s, api);
      }

      if (input.justDown) {
        if (inPulseBtn(vx, vy)) {
          impulseCursor(s, api);
        } else {
          s.ptrX = Math.max(16, Math.min(VW - 16, vx));
          s.ptrY = Math.max(16, Math.min(VH - 16, vy));
          startBubble(s, s.ptrX, s.ptrY);
        }
      } else if (input.down) {
        s.ptrX = Math.max(16, Math.min(VW - 16, vx));
        s.ptrY = Math.max(16, Math.min(VH - 16, vy));
      }

      if (input.justUp) {
        lockGrowingBubble(s, api);
      }

      // Keyboard controls
      let mvx = 0;
      let mvy = 0;
      if (input.keys.left) mvx -= 1;
      if (input.keys.right) mvx += 1;
      if (input.keys.up) mvy -= 1;
      if (input.keys.down) mvy += 1;
      if (mvx !== 0 || mvy !== 0) {
        const l = Math.hypot(mvx, mvy) || 1;
        s.ptrX = Math.max(16, Math.min(VW - 16, s.ptrX + (mvx / l) * 230 * dt));
        s.ptrY = Math.max(16, Math.min(VH - 16, s.ptrY + (mvy / l) * 230 * dt));
      }
      if (input.justKeys && input.justKeys.action) {
        startBubble(s, s.ptrX, s.ptrY);
      }
      if (s.growing && !input.down && !input.keys.action) {
        lockGrowingBubble(s, api);
      }

      // Grow active bubble
      if (s.growing) {
        s.growing.r += 58 * dt;
        let stop = s.growing.x - s.growing.r <= 2 || s.growing.x + s.growing.r >= VW - 2 ||
                   s.growing.y - s.growing.r <= 2 || s.growing.y + s.growing.r >= VH - 2;
        if (!stop) {
          for (const bub of s.bubbles) {
            if (Math.hypot(s.growing.x - bub.x, s.growing.y - bub.y) <= s.growing.r + bub.r + 1) {
              stop = true;
              break;
            }
          }
        }
        if (stop) lockGrowingBubble(s, api);
      }

      // Move red comets & resolve bounces
      for (const b of s.balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
        if (b.x > VW - b.r) { b.x = VW - b.r; b.vx = -Math.abs(b.vx); }
        if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); }
        if (b.y > VH - b.r) { b.y = VH - b.r; b.vy = -Math.abs(b.vy); }

        for (const bub of s.bubbles) {
          const dx = b.x - bub.x;
          const dy = b.y - bub.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < bub.r + b.r) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = bub.x + nx * (bub.r + b.r);
            b.y = bub.y + ny * (bub.r + b.r);
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 2 * vn * nx;
              b.vy -= 2 * vn * ny;
            }
          }
        }

        if (s.growing && Math.hypot(b.x - s.growing.x, b.y - s.growing.y) < s.growing.r + b.r) {
          s.fx.push({ x: s.growing.x, y: s.growing.y, r: s.growing.r, maxR: s.growing.r + 30, life: 0.3, maxLife: 0.3 });
          s.growing = null;
          s.lives -= 1;
          s.invulnT = 0.5;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Bulle percée par une comète !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Spatial grid active cells + ball-ball collisions
      const hitsSet = [];
      for (let i = 0; i < s.balls.length; i++) {
        const b = s.balls[i];
        const gx = Math.max(0, Math.min(GRID_N - 1, Math.floor(b.x / CELL)));
        const gy = Math.max(0, Math.min(GRID_N - 1, Math.floor(b.y / CELL)));
        const gid = gy * GRID_N + gx;
        if (Math.hypot(b.x - s.ptrX, b.y - s.ptrY) < s.ptrRadius + b.r && hitsSet.indexOf(gid) === -1) {
          hitsSet.push(gid);
        }
      }
      s.spatialHits = hitsSet;

      for (let i = 0; i < s.balls.length; i++) {
        for (let j = i + 1; j < s.balls.length; j++) {
          const a = s.balls[i];
          const b = s.balls[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < a.r + b.r) {
            const nx = dx / d;
            const ny = dy / d;
            const pen = (a.r + b.r - d) * 0.5;
            a.x -= nx * pen;
            a.y -= ny * pen;
            b.x += nx * pen;
            b.y += ny * pen;
            const rvx = b.vx - a.vx;
            const rvy = b.vy - a.vy;
            const vn = rvx * nx + rvy * ny;
            if (vn < 0) {
              const imp = -(2 * vn) / (1 / a.m + 1 / b.m);
              a.vx -= (imp / a.m) * nx;
              a.vy -= (imp / a.m) * ny;
              b.vx += (imp / b.m) * nx;
              b.vy += (imp / b.m) * ny;
            }
          }
        }
      }

      // TOI & future ghosts
      s.toiLinks = [];
      for (let i = 0; i < s.balls.length; i++) {
        computeFutureGhost(s.balls[i], s.bubbles);
        for (let j = i + 1; j < s.balls.length; j++) {
          const t = computeTOI(s.balls[i], s.balls[j]);
          if (t < 1.8) {
            s.toiLinks.push({
              ax: s.balls[i].x + s.balls[i].vx * t,
              ay: s.balls[i].y + s.balls[i].vy * t,
              t
            });
          }
        }
      }

      for (let i = s.fx.length - 1; i >= 0; i--) {
        s.fx[i].life -= dt;
        if (s.fx[i].life <= 0) s.fx.splice(i, 1);
      }

      // Area coverage %
      let totalArea = 0;
      for (const bub of s.bubbles) totalArea += Math.PI * bub.r * bub.r;
      s.areaPct = Math.min(100, (totalArea / (VW * VH)) * 100);
      if (api && api.setProgress) api.setProgress(Math.min(1, s.areaPct / s.targetPct));

      if (s.areaPct >= s.targetPct) {
        s.ended = true;
        const bonus = 80 + s.lives * 35;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(2);
        s.dinosSaved += 2;
        api.win("Zone confinée à " + Math.round(s.areaPct) + "% !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#080c1e";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#050a14";
      ctx.fillRect(0, 0, VW, VH);

      // Spatial grid
      for (let gy = 0; gy < GRID_N; gy++) {
        for (let gx = 0; gx < GRID_N; gx++) {
          const gid = gy * GRID_N + gx;
          if (s.spatialHits.indexOf(gid) !== -1) {
            ctx.fillStyle = "rgba(129, 140, 248, 0.16)";
            ctx.fillRect(gx * CELL, gy * CELL, CELL, CELL);
          }
          ctx.strokeStyle = "rgba(129, 140, 248, 0.1)";
          ctx.lineWidth = 1;
          ctx.strokeRect(gx * CELL, gy * CELL, CELL, CELL);
        }
      }

      // Locked bubbles
      for (const bub of s.bubbles) {
        ctx.fillStyle = "rgba(129, 140, 248, 0.25)";
        ctx.strokeStyle = "#818cf8";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Growing bubble
      if (s.growing) {
        ctx.fillStyle = "rgba(74, 222, 128, 0.28)";
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(s.growing.x, s.growing.y, s.growing.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Future ghost trajectories
      for (const b of s.balls) {
        if (b.ghost && b.ghost.length > 1) {
          ctx.strokeStyle = "rgba(250, 204, 21, 0.34)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(b.ghost[0].x, b.ghost[0].y);
          for (let i = 1; i < b.ghost.length; i++) ctx.lineTo(b.ghost[i].x, b.ghost[i].y);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // TOI markers
      for (const l of s.toiLinks) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(l.ax, l.ay, 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.font = "10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(l.t.toFixed(1) + "s", l.ax, l.ay - 12);
      }

      // Red comet balls
      for (const b of s.balls) {
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // FX shockwaves
      for (const f of s.fx) {
        const prog = 1 - f.life / (f.maxLife || 0.3);
        ctx.strokeStyle = "#818cf8";
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + (f.maxR - f.r) * prog, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Cursor spatial radius + alien oracle icon
      ctx.strokeStyle = s.impulseCd > 0 ? "rgba(148, 163, 184, 0.35)" : "rgba(129, 140, 248, 0.55)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(s.ptrX, s.ptrY, s.ptrRadius, 0, Math.PI * 2);
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.ptrX, s.ptrY, { scale: 0.34, doodle: false, time: s.time });
      }

      // Repulsion pulse button
      ctx.fillStyle = s.impulseCd > 0 ? "rgba(30, 41, 59, 0.85)" : "rgba(49, 46, 129, 0.9)";
      ctx.fillRect(PULSE_BTN.x, PULSE_BTN.y, PULSE_BTN.w, PULSE_BTN.h);
      ctx.strokeStyle = s.impulseCd > 0 ? "#64748b" : "#818cf8";
      ctx.lineWidth = 2;
      ctx.strokeRect(PULSE_BTN.x, PULSE_BTN.y, PULSE_BTN.w, PULSE_BTN.h);
      ctx.fillStyle = s.impulseCd > 0 ? "#94a3b8" : "#e0e7ff";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.impulseCd > 0 ? `⚡ ${s.impulseCd.toFixed(1)}s` : "⚡ DÉVIER", PULSE_BTN.x + PULSE_BTN.w * 0.5, PULSE_BTN.y + 19);

      // Border
      ctx.strokeStyle = s.invulnT > 0 ? "#ef4444" : "rgba(129, 140, 248, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(0, 0, VW, VH);

      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0e7ff";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🔮 ${Math.floor(s.areaPct)}%/${s.targetPct}%   ❤️ ${s.lives}   ⭐ ${s.score}`, 18, lay.hudY);
    }
  });
})();
