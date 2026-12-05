// Dessin & Rampe — Pont d'Encre (games/dessin_rampe/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 540;
  const VH = 400;
  const BTN_RETRY = { x: 14, y: 12, w: 98, h: 30 };
  const BTN_CLEAR = { x: 120, y: 12, w: 94, h: 30 };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const safeTop = getSafeTop(s, null, drawApi);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - topY - 14);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { topY, hudY, scale, ox, oy };
  }

  function inRect(x, y, r) {
    return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function buildLevel(idx) {
    if (idx === 0) {
      return {
        inkMax: 440,
        start: { x: 84, y: 88, vx: 36 },
        nest: { x: 458, y: 318, r: 28 },
        walls: [
          { x1: 48, y1: 106, x2: 126, y2: 120 },
          { x1: 265, y1: 215, x2: 265, y2: 396 }
        ]
      };
    }
    if (idx === 1) {
      return {
        inkMax: 540,
        start: { x: 456, y: 82, vx: -36 },
        nest: { x: 82, y: 332, r: 28 },
        walls: [
          { x1: 414, y1: 112, x2: 492, y2: 100 },
          { x1: 165, y1: 185, x2: 375, y2: 185 },
          { x1: 205, y1: 290, x2: 420, y2: 290 }
        ]
      };
    }
    return {
      inkMax: 580,
      start: { x: 84, y: 78, vx: 38 },
      nest: { x: 462, y: 322, r: 28 },
      walls: [
        { x1: 48, y1: 96, x2: 126, y2: 108 },
        { x1: 225, y1: 125, x2: 225, y2: 255 },
        { x1: 350, y1: 190, x2: 350, y2: 396 }
      ]
    };
  }

  function resetEgg(s) {
    const lv = s.lv;
    s.egg = {
      x: lv.start.x,
      y: lv.start.y,
      vx: lv.start.vx,
      vy: 0,
      r: 12,
      rot: 0,
      fallen: false
    };
    s.grace = 0.85;
  }

  function loadLevel(s, idx) {
    s.level = idx;
    s.lv = buildLevel(idx);
    s.inkMax = s.lv.inkMax;
    s.inkLeft = s.lv.inkMax;
    s.ramps = [];
    s.drawing = false;
    s.lastPt = null;
    resetEgg(s);
  }

  function collideSegment(egg, seg, restitution) {
    const abx = seg.x2 - seg.x1;
    const aby = seg.y2 - seg.y1;
    const len2 = abx * abx + aby * aby;
    if (len2 < 1e-5) return;
    const t = Math.max(0, Math.min(1, ((egg.x - seg.x1) * abx + (egg.y - seg.y1) * aby) / len2));
    const cx = seg.x1 + t * abx;
    const cy = seg.y1 + t * aby;
    const dx = egg.x - cx;
    const dy = egg.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = egg.r + 3.5;
    if (dist < minDist) {
      const nx = dist > 1e-5 ? dx / dist : 0;
      const ny = dist > 1e-5 ? dy / dist : -1;
      egg.x = cx + nx * minDist;
      egg.y = cy + ny * minDist;
      const vn = egg.vx * nx + egg.vy * ny;
      if (vn < 0) {
        egg.vx -= (1 + restitution) * vn * nx;
        egg.vy -= (1 + restitution) * vn * ny;
        egg.vx *= 0.992;
      }
    }
  }

  function spawnBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        col
      });
    }
  }

  window.DinoAlienGames.register("dessin_rampe", {
    init(env) {
      const p = (env && env.params) || {};
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        totalLevels: Math.max(1, Math.min(3, Math.floor(Number(p.levels) || 3))),
        level: 0,
        lv: null,
        inkMax: 440,
        inkLeft: 440,
        ramps: [],
        drawing: false,
        lastPt: null,
        egg: null,
        grace: 0.85,
        particles: [],
        time: 0,
        score: 0,
        done: false
      };
      loadLevel(s, 0);
      return s;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      const tr = getTransform(s, api);
      const vx = Math.max(6, Math.min(VW - 6, (input.x - tr.ox) / tr.scale));
      const vy = Math.max(6, Math.min(VH - 6, (input.y - tr.oy) / tr.scale));

      if (input.justDown) {
        if (inRect(vx, vy, BTN_RETRY)) {
          resetEgg(s);
          s.drawing = false;
          if (api && api.audio && api.audio.playNote) api.audio.playNote(330, 0.08, "triangle");
        } else if (inRect(vx, vy, BTN_CLEAR)) {
          s.ramps = [];
          s.inkLeft = s.inkMax;
          resetEgg(s);
          s.drawing = false;
          if (api && api.audio && api.audio.playNote) api.audio.playNote(260, 0.08, "triangle");
        } else if (s.inkLeft > 2) {
          s.drawing = true;
          s.lastPt = { x: vx, y: vy };
        }
      } else if (input.down && s.drawing && s.lastPt && s.inkLeft > 1) {
        if (!inRect(vx, vy, BTN_RETRY) && !inRect(vx, vy, BTN_CLEAR)) {
          const dist = Math.hypot(vx - s.lastPt.x, vy - s.lastPt.y);
          if (dist >= 7) {
            const ratio = Math.min(1, s.inkLeft / dist);
            const nx = s.lastPt.x + (vx - s.lastPt.x) * ratio;
            const ny = s.lastPt.y + (vy - s.lastPt.y) * ratio;
            const used = Math.hypot(nx - s.lastPt.x, ny - s.lastPt.y);
            s.ramps.push({ x1: s.lastPt.x, y1: s.lastPt.y, x2: nx, y2: ny });
            s.inkLeft = Math.max(0, s.inkLeft - used);
            s.lastPt = { x: nx, y: ny };
          }
        }
      } else if (!input.down || input.justUp) {
        s.drawing = false;
        s.lastPt = null;
      }

      if (input.justKeys && input.justKeys.action) {
        resetEgg(s);
      }

      // Physique de l'œuf (4 sous-étapes pour éviter tout tunneling)
      const egg = s.egg;
      if (s.grace > 0) {
        s.grace = Math.max(0, s.grace - dt);
      } else if (!egg.fallen) {
        const steps = 4;
        const sdt = dt / steps;
        for (let k = 0; k < steps; k++) {
          egg.vy += 375 * sdt;
          egg.x += egg.vx * sdt;
          egg.y += egg.vy * sdt;
          egg.rot += egg.vx * sdt * 0.05;

          if (egg.x < 10 + egg.r) { egg.x = 10 + egg.r; egg.vx = Math.abs(egg.vx) * 0.6; }
          if (egg.x > VW - 10 - egg.r) { egg.x = VW - 10 - egg.r; egg.vx = -Math.abs(egg.vx) * 0.6; }

          for (let i = 0; i < s.lv.walls.length; i++) {
            collideSegment(egg, s.lv.walls[i], 0.35);
          }
          for (let i = 0; i < s.ramps.length; i++) {
            collideSegment(egg, s.ramps[i], 0.38);
          }
        }

        if (egg.y > VH + 24) {
          egg.fallen = true;
          if (api && api.audio && api.audio.playNote) api.audio.playNote(180, 0.16, "sawtooth");
        }
      }

      // Arrivée dans le nid vert
      const nest = s.lv.nest;
      if (!egg.fallen && Math.hypot(egg.x - nest.x, egg.y - nest.y) <= nest.r + egg.r * 0.45) {
        s.score += 140;
        if (api && api.addScore) api.addScore(140);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        spawnBurst(s, nest.x, nest.y, "#4ade80", 18);

        if (s.level + 1 < s.totalLevels) {
          loadLevel(s, s.level + 1);
        } else {
          s.done = true;
          if (api && api.setProgress) api.setProgress(1);
          if (api && api.win) {
            api.win("Tous les œufs au nid !", {
              dinosSaved: s.totalLevels,
              perfect: (api.remaining || 0) > 15
            });
          }
          return;
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.level / s.totalLevels));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0e172a");
      bg.addColorStop(1, "#071f17");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(10, 18, 34, 0.88)";
      ctx.strokeStyle = "rgba(163, 230, 53, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Murs fixes
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      for (let i = 0; i < s.lv.walls.length; i++) {
        const w = s.lv.walls[i];
        ctx.beginPath();
        ctx.moveTo(w.x1, w.y1);
        ctx.lineTo(w.x2, w.y2);
        ctx.stroke();
      }

      // Rampes dessinées par le joueur
      ctx.strokeStyle = "#a3e635";
      ctx.lineWidth = 6.5;
      ctx.lineCap = "round";
      for (let i = 0; i < s.ramps.length; i++) {
        const r = s.ramps[i];
        ctx.beginPath();
        ctx.moveTo(r.x1, r.y1);
        ctx.lineTo(r.x2, r.y2);
        ctx.stroke();
      }

      // Nid vert cible
      const nest = s.lv.nest;
      ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(nest.x, nest.y, nest.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, nest.x, nest.y + 4, { scale: 0.42, happy: true, time: s.time });
      }

      // Œuf roulant
      const egg = s.egg;
      if (egg && !egg.fallen) {
        ctx.save();
        ctx.translate(egg.x, egg.y);
        ctx.rotate(egg.rot);
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, egg.r, egg.r * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (s.grace > 0) {
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(egg.x, egg.y, egg.r + 6, -Math.PI * 0.5, -Math.PI * 0.5 + (1 - s.grace / 0.85) * Math.PI * 2);
          ctx.stroke();
        }
      }

      // Boutons Relancer & Effacer
      const pulseRetry = egg && egg.fallen;
      ctx.fillStyle = pulseRetry ? "#b91c1c" : "rgba(30, 41, 59, 0.9)";
      ctx.strokeStyle = pulseRetry ? "#fca5a5" : "#38bdf8";
      ctx.lineWidth = 2;
      ctx.fillRect(BTN_RETRY.x, BTN_RETRY.y, BTN_RETRY.w, BTN_RETRY.h);
      ctx.strokeRect(BTN_RETRY.x, BTN_RETRY.y, BTN_RETRY.w, BTN_RETRY.h);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("↺ Relancer", BTN_RETRY.x + BTN_RETRY.w * 0.5, BTN_RETRY.y + BTN_RETRY.h * 0.5);

      ctx.fillStyle = "rgba(30, 41, 59, 0.9)";
      ctx.strokeStyle = "#facc15";
      ctx.fillRect(BTN_CLEAR.x, BTN_CLEAR.y, BTN_CLEAR.w, BTN_CLEAR.h);
      ctx.strokeRect(BTN_CLEAR.x, BTN_CLEAR.y, BTN_CLEAR.w, BTN_CLEAR.h);
      ctx.fillStyle = "#fef08a";
      ctx.fillText("🧹 Effacer", BTN_CLEAR.x + BTN_CLEAR.w * 0.5, BTN_CLEAR.y + BTN_CLEAR.h * 0.5);

      // Particules
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      const inkPct = Math.round((s.inkLeft / Math.max(1, s.inkMax)) * 100);
      ctx.fillStyle = "#ecfccb";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🖍️ Niveau ${s.level + 1}/${s.totalLevels}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = inkPct <= 20 ? "#fca5a5" : "#bef264";
      ctx.fillText(`💧 Encre ${inkPct}%`, s.W - 18, tr.hudY);
    }
  });
})();
