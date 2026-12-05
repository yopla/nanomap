// Quarantaine Virale — Mur Anti-Spores (games/quarantaine_virale/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getArena(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const padX = Math.max(16, W * 0.035);
    const hudY = Math.round(top + 22);
    const left = padX;
    const right = W - padX;
    const arenaTop = top + 38;
    const bottom = H - 20;
    return { top, hudY, left, right, arenaTop, bottom, w: Math.max(180, right - left), h: Math.max(200, bottom - arenaTop) };
  }

  function reflectCircleOnSegment(ent, w) {
    const abx = w.x2 - w.x1;
    const aby = w.y2 - w.y1;
    const len2 = abx * abx + aby * aby;
    if (len2 < 4) return false;
    const t = Math.max(0, Math.min(1, ((ent.x - w.x1) * abx + (ent.y - w.y1) * aby) / len2));
    const cx = w.x1 + t * abx;
    const cy = w.y1 + t * aby;
    const dx = ent.x - cx;
    const dy = ent.y - cy;
    const dist = Math.hypot(dx, dy);
    const minD = ent.r + 5;
    if (dist < minD && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      ent.x = cx + nx * (minD + 0.5);
      ent.y = cy + ny * (minD + 0.5);
      const dot = ent.vx * nx + ent.vy * ny;
      if (dot < 0) {
        ent.vx -= 2 * dot * nx;
        ent.vy -= 2 * dot * ny;
        return true;
      }
    }
    return false;
  }

  function bounceEntityBounds(ent, arena) {
    if (ent.x - ent.r < arena.left) {
      ent.x = arena.left + ent.r;
      ent.vx = Math.abs(ent.vx);
    } else if (ent.x + ent.r > arena.right) {
      ent.x = arena.right - ent.r;
      ent.vx = -Math.abs(ent.vx);
    }
    if (ent.y - ent.r < arena.arenaTop) {
      ent.y = arena.arenaTop + ent.r;
      ent.vy = Math.abs(ent.vy);
    } else if (ent.y + ent.r > arena.bottom) {
      ent.y = arena.bottom - ent.r;
      ent.vy = -Math.abs(ent.vy);
    }
  }

  window.DinoAlienGames.register("quarantaine_virale", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const arena = getArena(W, H, safeTop);
      const dinoCount = Math.max(4, Math.floor(Number(p.dinoCount) || 7));
      const sporeCount = Math.max(4, Math.floor(Number(p.sporeCount) || 7));
      const maxWalls = Math.max(2, Math.floor(Number(p.maxWalls) || 5));
      const minHealthy = Math.max(2, Math.floor(Number(p.minHealthy) || 4));
      const holdSec = Math.max(10, Number(p.holdSec) || 20);

      // Dinos sains répartis dans la moitié basse, spores rouges dans la moitié haute
      const dinos = [];
      for (let i = 0; i < dinoCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 42 + Math.random() * 28;
        dinos.push({
          x: arena.left + arena.w * (0.15 + 0.7 * ((i + 0.5) / dinoCount)),
          y: arena.arenaTop + arena.h * (0.62 + (Math.random() - 0.5) * 0.25),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 17,
          infected: false,
          infectT: 0
        });
      }

      const spores = [];
      for (let i = 0; i < sporeCount; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 98 + Math.random() * 48;
        spores.push({
          x: arena.left + arena.w * (0.15 + 0.7 * ((i + 0.5) / sporeCount)),
          y: arena.arenaTop + arena.h * (0.18 + Math.random() * 0.18),
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          r: 11,
          phase: i * 0.8
        });
      }

      return {
        W, H, safeTop,
        dinos,
        spores,
        walls: [],
        maxWalls,
        minHealthy,
        holdSec,
        holdElapsed: 0,
        scoreTickAcc: 0,
        drawing: null,
        cursorX: arena.left + arena.w * 0.5,
        cursorY: arena.arenaTop + arena.h * 0.45,
        wallVertical: false,
        score: 0,
        dinosSaved: dinoCount,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const oldA = getArena(oldW || s.W || W, oldH || s.H || H, safeTop);
      const newA = getArena(W, H, safeTop);
      const sx = oldA.w > 0 ? newA.w / oldA.w : 1;
      const sy = oldA.h > 0 ? newA.h / oldA.h : 1;
      s.W = W;
      s.H = H;
      s.safeTop = safeTop;
      const mapX = (x) => newA.left + (x - oldA.left) * sx;
      const mapY = (y) => newA.arenaTop + (y - oldA.arenaTop) * sy;
      for (const d of s.dinos) {
        d.x = mapX(d.x);
        d.y = mapY(d.y);
        bounceEntityBounds(d, newA);
      }
      for (const sp of s.spores) {
        sp.x = mapX(sp.x);
        sp.y = mapY(sp.y);
        bounceEntityBounds(sp, newA);
      }
      for (const w of s.walls) {
        w.x1 = mapX(w.x1);
        w.y1 = mapY(w.y1);
        w.x2 = mapX(w.x2);
        w.y2 = mapY(w.y2);
      }
      s.cursorX = Math.max(newA.left + 20, Math.min(newA.right - 20, mapX(s.cursorX)));
      s.cursorY = Math.max(newA.arenaTop + 20, Math.min(newA.bottom - 20, mapY(s.cursorY)));
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const arena = getArena(s.W, s.H, s.safeTop);

      // Glisser d'un point A à B pour tracer un mur laser (max 5, FIFO)
      if (input.justDown) {
        const sx = Math.max(arena.left, Math.min(arena.right, input.x));
        const sy = Math.max(arena.arenaTop, Math.min(arena.bottom, input.y));
        s.drawing = { x1: sx, y1: sy, x2: sx, y2: sy };
      }
      if (input.down && s.drawing) {
        s.drawing.x2 = Math.max(arena.left, Math.min(arena.right, input.x));
        s.drawing.y2 = Math.max(arena.arenaTop, Math.min(arena.bottom, input.y));
      }
      if (input.justUp && s.drawing) {
        const len = Math.hypot(s.drawing.x2 - s.drawing.x1, s.drawing.y2 - s.drawing.y1);
        if (len >= 18) {
          s.walls.push({ x1: s.drawing.x1, y1: s.drawing.y1, x2: s.drawing.x2, y2: s.drawing.y2 });
          while (s.walls.length > s.maxWalls) s.walls.shift();
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
        s.drawing = null;
      }

      // Clavier : déplacer le curseur et poser un mur bouclier avec Espace
      if (input.keys) {
        const kSpd = 260;
        if (input.keys.left) s.cursorX = Math.max(arena.left + 24, s.cursorX - kSpd * dt);
        if (input.keys.right) s.cursorX = Math.min(arena.right - 24, s.cursorX + kSpd * dt);
        if (input.keys.up) s.cursorY = Math.max(arena.arenaTop + 24, s.cursorY - kSpd * dt);
        if (input.keys.down) s.cursorY = Math.min(arena.bottom - 24, s.cursorY + kSpd * dt);
      }
      if (input.justKeys && input.justKeys.action) {
        const halfLen = Math.min(72, Math.min(arena.w, arena.h) * 0.18);
        const w = s.wallVertical
          ? { x1: s.cursorX, y1: Math.max(arena.arenaTop, s.cursorY - halfLen), x2: s.cursorX, y2: Math.min(arena.bottom, s.cursorY + halfLen) }
          : { x1: Math.max(arena.left, s.cursorX - halfLen), y1: s.cursorY, x2: Math.min(arena.right, s.cursorX + halfLen), y2: s.cursorY };
        s.wallVertical = !s.wallVertical;
        s.walls.push(w);
        while (s.walls.length > s.maxWalls) s.walls.shift();
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      // Simulation spores rouges
      for (const sp of s.spores) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        bounceEntityBounds(sp, arena);
        for (const w of s.walls) {
          if (reflectCircleOnSegment(sp, w)) {
            if (api && api.audio && api.audio.playNote) api.audio.playNote(520, 0.05, "sine");
          }
        }
      }

      // Simulation dinos + contamination au contact
      let healthyCount = 0;
      for (const d of s.dinos) {
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        bounceEntityBounds(d, arena);
        for (const w of s.walls) reflectCircleOnSegment(d, w);

        if (!d.infected) {
          for (const sp of s.spores) {
            if (Math.hypot(d.x - sp.x, d.y - sp.y) < d.r + sp.r) {
              d.infected = true;
              d.infectT = s.time;
              if (api && api.audio && api.audio.playFail) api.audio.playFail();
              break;
            }
          }
        }
        if (!d.infected) healthyCount += 1;
      }
      s.dinosSaved = healthyCount;

      if (healthyCount < s.minHealthy) {
        s.ended = true;
        if (api && api.fail) api.fail("Trop de dinos contaminés !", { score: s.score, dinosSaved: healthyCount });
        return;
      }

      s.holdElapsed += dt;
      s.scoreTickAcc += dt;
      while (s.scoreTickAcc >= 1.0) {
        s.scoreTickAcc -= 1.0;
        const pts = 15;
        s.score += pts;
        if (api && api.addScore) api.addScore(pts);
      }

      if (api && api.setProgress) api.setProgress(Math.min(1, s.holdElapsed / s.holdSec));
      if (s.holdElapsed >= s.holdSec) {
        s.ended = true;
        const bonus = healthyCount * 20;
        s.score += bonus;
        if (api) {
          if (api.addScore) api.addScore(bonus);
          if (api.saveDino) api.saveDino(healthyCount);
          const perfect = healthyCount === s.dinos.length;
          if (api.win) api.win("Quarantaine maintenue !", { score: s.score, dinosSaved: healthyCount, perfect });
        }
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const arena = getArena(s.W, s.H, safeTop);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#120a15");
      g.addColorStop(1, "#0a1622");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cadre arène
      ctx.strokeStyle = "rgba(239,68,68,0.45)";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(arena.left, arena.arenaTop, arena.w, arena.h);

      // Grille subtile
      ctx.strokeStyle = "rgba(148,163,184,0.08)";
      ctx.lineWidth = 1;
      for (let x = arena.left + 44; x < arena.right; x += 44) {
        ctx.beginPath(); ctx.moveTo(x, arena.arenaTop); ctx.lineTo(x, arena.bottom); ctx.stroke();
      }
      for (let y = arena.arenaTop + 44; y < arena.bottom; y += 44) {
        ctx.beginPath(); ctx.moveTo(arena.left, y); ctx.lineTo(arena.right, y); ctx.stroke();
      }

      // Barrières laser actives
      for (let i = 0; i < s.walls.length; i++) {
        const w = s.walls[i];
        const oldest = s.walls.length === s.maxWalls && i === 0;
        ctx.save();
        ctx.lineCap = "round";
        ctx.strokeStyle = oldest ? "rgba(56,189,248,0.45)" : "#38bdf8";
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Prévisualisation du mur en cours de tracé
      if (s.drawing) {
        ctx.save();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4;
        ctx.setLineDash([7, 5]);
        ctx.beginPath();
        ctx.moveTo(s.drawing.x1, s.drawing.y1);
        ctx.lineTo(s.drawing.x2, s.drawing.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Dinos
      for (const d of s.dinos) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, d.x, d.y, {
            scale: 0.56,
            color: d.infected ? "#ef4444" : "#4ade80",
            mood: d.infected ? "panic" : "happy",
            time: s.time
          });
        } else {
          ctx.fillStyle = d.infected ? "#ef4444" : "#4ade80";
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Spores rouges infectieuses
      for (const sp of s.spores) {
        const pulse = 1 + Math.sin(s.time * 8 + sp.phase) * 0.14;
        ctx.fillStyle = "rgba(239,68,68,0.24)";
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * 1.7 * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Petit curseur alien discret pour contrôle clavier
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.cursorX, s.cursorY, { scale: 0.42, time: s.time });
      }

      // HUD sous safeTop
      const leftSec = Math.max(0, s.holdSec - s.holdElapsed);
      ctx.fillStyle = "#fee2e2";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("🦕 Sains " + s.dinosSaved + "/" + s.dinos.length + " (min " + s.minHealthy + ")   🧱 " + s.walls.length + "/" + s.maxWalls + "   ⏱️ " + leftSec.toFixed(1) + "s", arena.left, arena.hudY);
    }
  });
})();
