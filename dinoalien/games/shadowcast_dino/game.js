// Ombres du Labyrinthe — Lanterne Dino (games/shadowcast_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PILLAR_SLOTS = [
    [0.24, 0.25, 0.085, 0.075, 0.2],
    [0.74, 0.24, 0.085, 0.075, -0.35],
    [0.20, 0.54, 0.075, 0.095, 0.0],
    [0.80, 0.56, 0.075, 0.095, 0.15],
    [0.34, 0.80, 0.095, 0.070, -0.25],
    [0.68, 0.80, 0.095, 0.070, 0.3],
    [0.50, 0.30, 0.080, 0.070, 0.78]
  ];

  const EGG_SLOTS = [
    [0.14, 0.14],
    [0.86, 0.15],
    [0.13, 0.84],
    [0.87, 0.85],
    [0.50, 0.14]
  ];

  function boxCorners(b) {
    const c = Math.cos(b.rot);
    const s = Math.sin(b.rot);
    const hw = b.w * 0.5;
    const hh = b.h * 0.5;
    const pts = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
    return pts.map(([lx, ly]) => ({ x: b.x + lx * c - ly * s, y: b.y + lx * s + ly * c }));
  }

  function segIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
    const rpx = bx - ax, rpy = by - ay;
    const spx = dx - cx, spy = dy - cy;
    const denom = rpx * spy - rpy * spx;
    if (Math.abs(denom) < 1e-6) return false;
    const t = ((cx - ax) * spy - (cy - ay) * spx) / denom;
    const u = ((cx - ax) * rpy - (cy - ay) * rpx) / denom;
    return t > 0.01 && t < 0.99 && u >= 0 && u <= 1;
  }

  function hasLineOfSight(boxes, x1, y1, x2, y2) {
    for (const b of boxes) {
      const pts = boxCorners(b);
      for (let i = 0; i < 4; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % 4];
        if (segIntersect(x1, y1, x2, y2, p1.x, p1.y, p2.x, p2.y)) return false;
      }
    }
    return true;
  }

  function pushOutOfBox(x, y, rad, b) {
    const c = Math.cos(-b.rot);
    const s = Math.sin(-b.rot);
    const dx = x - b.x;
    const dy = y - b.y;
    const lx = dx * c - dy * s;
    const ly = dx * s + dy * c;
    const hw = b.w * 0.5 + rad;
    const hh = b.h * 0.5 + rad;
    if (Math.abs(lx) < hw && Math.abs(ly) < hh) {
      const ox = hw - Math.abs(lx);
      const oy = hh - Math.abs(ly);
      let nlx = lx, nly = ly;
      if (ox < oy) nlx += lx >= 0 ? ox : -ox;
      else nly += ly >= 0 ? oy : -oy;
      const rc = Math.cos(b.rot);
      const rs = Math.sin(b.rot);
      return {
        x: b.x + nlx * rc - nly * rs,
        y: b.y + nlx * rs + nly * rc,
        hit: true
      };
    }
    return { x, y, hit: false };
  }

  function buildArena(W, H, safeTop, pillarCount) {
    const playTop = Math.max(108, Number(safeTop) || 108) + 46;
    const playH = Math.max(200, H - playTop - 20);
    const minDim = Math.min(W, playH);
    const pillars = [];
    const n = Math.min(PILLAR_SLOTS.length, Math.max(4, pillarCount));
    for (let i = 0; i < n; i++) {
      const sl = PILLAR_SLOTS[i];
      pillars.push({
        x: sl[0] * W,
        y: playTop + sl[1] * playH,
        w: Math.max(26, sl[2] * minDim),
        h: Math.max(26, sl[3] * minDim),
        rot: sl[4]
      });
    }
    return { playTop, playH, pillars };
  }

  window.DinoAlienGames.register("shadowcast_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const pillarCount = Math.floor(Number(p.pillarCount) || 7);
      const targetEggs = Math.max(3, Math.min(5, Math.floor(Number(p.targetEggs) || 5)));
      const prowlerCount = Math.max(2, Math.min(4, Math.floor(Number(p.prowlerCount) || 3)));
      const maxLives = Math.max(1, Math.floor(Number(p.initialLives) || 3));
      const arena = buildArena(W, H, safeTop, pillarCount);

      const eggs = [];
      for (let i = 0; i < targetEggs; i++) {
        const sl = EGG_SLOTS[i % EGG_SLOTS.length];
        eggs.push({
          x: Math.max(28, Math.min(W - 28, sl[0] * W)),
          y: Math.max(arena.playTop + 20, Math.min(H - 28, arena.playTop + sl[1] * arena.playH)),
          done: false,
          hue: (i * 55 + 42) % 360
        });
      }

      const prowlers = [];
      for (let i = 0; i < prowlerCount; i++) {
        const ang = (i / prowlerCount) * Math.PI * 2 + 0.6;
        const speed = 78 + i * 14;
        prowlers.push({
          x: W * (i === 0 ? 0.25 : (i === 1 ? 0.75 : 0.5)),
          y: arena.playTop + arena.playH * (i === 2 ? 0.84 : 0.42),
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          r: 13
        });
      }

      return {
        W, H, safeTop,
        playTop: arena.playTop,
        px: W * 0.5,
        py: arena.playTop + arena.playH * 0.54,
        pillars: arena.pillars,
        eggs,
        prowlers,
        targetEggs,
        collected: 0,
        lives: maxLives,
        maxLives,
        lightRadius: Number(p.lightRadius) || 210,
        pingT: 0,
        invulnT: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const arena = buildArena(W, H, safeTop, s.pillars.length);
      s.W = W;
      s.H = H;
      s.playTop = arena.playTop;
      s.pillars = arena.pillars;
      s.px = Math.max(24, Math.min(W - 24, s.px * sx));
      s.py = Math.max(arena.playTop + 18, Math.min(H - 24, s.py * sy));
      for (const eg of s.eggs) {
        eg.x = Math.max(24, Math.min(W - 24, eg.x * sx));
        eg.y = Math.max(arena.playTop + 18, Math.min(H - 24, eg.y * sy));
      }
      for (const pr of s.prowlers) {
        pr.x = Math.max(24, Math.min(W - 24, pr.x * sx));
        pr.y = Math.max(arena.playTop + 18, Math.min(H - 24, pr.y * sy));
      }
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const playTop = safeTop + 46;
      s.playTop = playTop;
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);
      if (s.pingT > 0) s.pingT = Math.max(0, s.pingT - dt);

      if (input.justKeys.action || input.justRightDown) {
        s.pingT = 0.85;
        if (api.audio) api.audio.playTick();
      }

      const spd = 240;
      let mx = 0, my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        s.px += (mx / len) * spd * dt;
        s.py += (my / len) * spd * dt;
      } else if (input.down) {
        const ty = Math.max(playTop + 18, input.y);
        const dx = input.x - s.px;
        const dy = ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const step = Math.min(dist, spd * 1.2 * dt);
          s.px += (dx / dist) * step;
          s.py += (dy / dist) * step;
        }
      }

      s.px = Math.max(22, Math.min(s.W - 22, s.px));
      s.py = Math.max(playTop + 18, Math.min(s.H - 22, s.py));
      for (const b of s.pillars) {
        const res = pushOutOfBox(s.px, s.py, 14, b);
        s.px = res.x;
        s.py = res.y;
      }

      // Œufs lumineux
      for (const eg of s.eggs) {
        if (eg.done) continue;
        if (Math.hypot(s.px - eg.x, s.py - eg.y) < 26) {
          eg.done = true;
          s.collected += 1;
          s.dinosSaved += 1;
          s.score += 100;
          api.addScore(100);
          api.saveDino(1);
          api.setProgress(s.collected / s.targetEggs);
          if (api.audio) api.audio.playCoin();
          if (s.collected >= s.targetEggs) {
            const bonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 5);
            if (bonus > 0) {
              s.score += bonus;
              api.addScore(bonus);
            }
            s.ended = true;
            api.win("Tous les œufs sauvés !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.lives === s.maxLives
            });
            return;
          }
        }
      }

      // Rôdeurs d'ombre patrouilleurs
      for (const pr of s.prowlers) {
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.x < 22) { pr.x = 22; pr.vx = Math.abs(pr.vx); }
        if (pr.x > s.W - 22) { pr.x = s.W - 22; pr.vx = -Math.abs(pr.vx); }
        if (pr.y < playTop + 18) { pr.y = playTop + 18; pr.vy = Math.abs(pr.vy); }
        if (pr.y > s.H - 22) { pr.y = s.H - 22; pr.vy = -Math.abs(pr.vy); }

        for (const b of s.pillars) {
          const res = pushOutOfBox(pr.x, pr.y, pr.r, b);
          if (res.hit) {
            const nx = res.x - pr.x;
            const ny = res.y - pr.y;
            pr.x = res.x;
            pr.y = res.y;
            if (Math.abs(nx) > Math.abs(ny)) pr.vx *= -1;
            else pr.vy *= -1;
          }
        }

        if (s.invulnT <= 0 && Math.hypot(pr.x - s.px, pr.y - s.py) < pr.r + 14) {
          s.lives -= 1;
          s.invulnT = 1.2;
          if (api.audio) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Surpris dans l'ombre !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(safeTop + 22);
      const playTop = safeTop + 40;

      ctx.fillStyle = "#05070e";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, playTop, s.W, Math.max(10, s.H - playTop));
      ctx.clip();

      // Grille subtile du labyrinthe
      ctx.strokeStyle = "rgba(56, 189, 248, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < s.W; x += 36) {
        ctx.beginPath(); ctx.moveTo(x, playTop); ctx.lineTo(x, s.H); ctx.stroke();
      }
      for (let y = playTop; y < s.H; y += 36) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s.W, y); ctx.stroke();
      }

      // Faisceau radial de la lanterne
      const rad = s.lightRadius * (s.pingT > 0 ? 1.25 : 1);
      const grd = ctx.createRadialGradient(s.px, s.py, 6, s.px, s.py, rad);
      grd.addColorStop(0, "rgba(254, 240, 138, 0.85)");
      grd.addColorStop(0.5, "rgba(251, 191, 36, 0.28)");
      grd.addColorStop(1, "rgba(5, 7, 14, 0)");
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(s.px, s.py, rad, 0, Math.PI * 2);
      ctx.fill();

      // Œufs dinos (lueur douce même à travers l'ombre, brillants à vue)
      for (const eg of s.eggs) {
        if (eg.done) continue;
        const dist = Math.hypot(eg.x - s.px, eg.y - s.py);
        const lit = dist < rad && hasLineOfSight(s.pillars, s.px, s.py, eg.x, eg.y);
        const pingBoost = s.pingT > 0 ? 0.45 : 0;
        ctx.save();
        ctx.globalAlpha = lit ? 1 : Math.max(0.24, pingBoost);
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(eg.x, eg.y, 10, 13, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (lit && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, eg.x, eg.y - 2, { scale: 0.34, time: s.time });
        }
        ctx.restore();
      }

      // Rôdeurs d'ombre
      for (const pr of s.prowlers) {
        const lit = Math.hypot(pr.x - s.px, pr.y - s.py) < rad && hasLineOfSight(s.pillars, s.px, s.py, pr.x, pr.y);
        ctx.save();
        ctx.globalAlpha = lit ? 0.95 : 0.42;
        ctx.fillStyle = "#dc2626";
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(pr.x - 4, pr.y - 2, 2.5, 0, Math.PI * 2);
        ctx.arc(pr.x + 4, pr.y - 2, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Ombres portées 2D temps réel depuis chaque pilier
      ctx.fillStyle = "rgba(2, 4, 10, 0.92)";
      const projScale = Math.max(s.W, s.H) * 2;
      for (const b of s.pillars) {
        const pts = boxCorners(b);
        for (let i = 0; i < 4; i++) {
          const p1 = pts[i];
          const p2 = pts[(i + 1) % 4];
          const d1 = Math.hypot(p1.x - s.px, p1.y - s.py) || 1;
          const d2 = Math.hypot(p2.x - s.px, p2.y - s.py) || 1;
          const r1x = ((p1.x - s.px) / d1) * projScale;
          const r1y = ((p1.y - s.py) / d1) * projScale;
          const r2x = ((p2.x - s.px) / d2) * projScale;
          const r2y = ((p2.y - s.py) / d2) * projScale;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p1.x + r1x, p1.y + r1y);
          ctx.lineTo(p2.x + r2x, p2.y + r2y);
          ctx.lineTo(p2.x, p2.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Piliers solides
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      for (const b of s.pillars) {
        const pts = boxCorners(b);
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Alien porteur de lanterne
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.65, time: s.time });
      }
      ctx.restore();
      ctx.restore();

      // HUD sous safeTop
      ctx.fillStyle = "#fef3c7";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🔦 " + s.collected + "/" + s.targetEggs + "   " + "❤️".repeat(Math.max(0, s.lives)) + "   ⭐ " + s.score, 20, hudY);
    }
  });
})();
