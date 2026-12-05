// Rond Parfait — Orbite des Œufs (games/rond_parfait/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 520;
  const VH = 420;
  const EGG_POSITIONS = [
    { x: 260, y: 215, col: "#38bdf8" },
    { x: 195, y: 190, col: "#4ade80" },
    { x: 325, y: 225, col: "#c084fc" },
    { x: 225, y: 250, col: "#f472b6" },
    { x: 295, y: 180, col: "#facc15" }
  ];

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

  function resamplePath(pts, n) {
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
    }
    const total = cum[cum.length - 1];
    if (total < 1) return pts.slice();
    const out = [];
    let idx = 0;
    for (let k = 0; k < n; k++) {
      const target = (k / (n - 1)) * total;
      while (idx < cum.length - 2 && cum[idx + 1] < target) idx++;
      const span = Math.max(1e-6, cum[idx + 1] - cum[idx]);
      const t = (target - cum[idx]) / span;
      out.push({
        x: pts[idx].x + (pts[idx + 1].x - pts[idx].x) * t,
        y: pts[idx].y + (pts[idx + 1].y - pts[idx].y) * t
      });
    }
    return { res: out, total };
  }

  function evaluateCircle(pts, egg) {
    if (!pts || pts.length < 10) {
      return { valid: false, pct: 0, msg: "Trace un cercle complet !" };
    }
    const { res, total } = resamplePath(pts, 64);
    if (!total || total < 120) {
      return { valid: false, pct: 0, msg: "Trace un cercle plus grand !" };
    }

    let cx = 0, cy = 0;
    for (let i = 0; i < res.length; i++) {
      cx += res[i].x;
      cy += res[i].y;
    }
    cx /= res.length;
    cy /= res.length;

    let sumR = 0;
    const radii = [];
    for (let i = 0; i < res.length; i++) {
      const r = Math.hypot(res[i].x - cx, res[i].y - cy);
      radii.push(r);
      sumR += r;
    }
    const R = sumR / res.length;
    if (R < 30) {
      return { valid: false, pct: 0, msg: "Trop serré autour de l'œuf !" };
    }

    let varSum = 0;
    for (let i = 0; i < radii.length; i++) {
      const d = radii[i] - R;
      varSum += d * d;
    }
    const cv = Math.sqrt(varSum / radii.length) / R;
    const regScore = Math.max(0, 1 - cv * 2.4);

    const gap = Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) / R;
    const closeScore = Math.max(0, 1 - Math.max(0, gap - 0.18) * 0.72);

    const eggDist = Math.hypot(egg.x - cx, egg.y - cy) / R;
    const containScore = Math.max(0, 1 - Math.max(0, eggDist - 0.4) * 1.45);

    // Couverture angulaire autour de l'œuf (16 secteurs)
    const bins = new Array(16).fill(false);
    for (let i = 0; i < res.length; i++) {
      let a = Math.atan2(res[i].y - egg.y, res[i].x - egg.x);
      if (a < 0) a += Math.PI * 2;
      const b = Math.min(15, Math.floor((a / (Math.PI * 2)) * 16));
      bins[b] = true;
    }
    let visited = 0;
    for (let i = 0; i < 16; i++) if (bins[i]) visited++;
    const coverage = visited / 16;
    const coverageFactor = Math.min(1, coverage / 0.85);

    const overLap = total / (2 * Math.PI * R);
    const loopPenalty = overLap > 1.45 ? Math.max(0.6, 1 - (overLap - 1.45) * 0.5) : 1;

    const pct = Math.round(Math.max(0, Math.min(100, 100 * regScore * closeScore * containScore * coverageFactor * loopPenalty)));
    return {
      valid: true,
      pct,
      cx,
      cy,
      R,
      inside: eggDist < 0.82 && coverage >= 0.75,
      msg: ""
    };
  }

  function spawnSparkles(s, x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
        col
      });
    }
  }

  window.DinoAlienGames.register("rond_parfait", {
    init(env) {
      const p = (env && env.params) || {};
      const targetCount = Math.max(3, Math.min(8, Math.floor(Number(p.targetCount) || 5)));
      const minPct = Math.max(65, Math.min(92, Number(p.minPct) || 80));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        targetCount,
        minPct,
        completed: 0,
        egg: Object.assign({}, EGG_POSITIONS[0]),
        stroke: [],
        drawing: false,
        cursor: { x: 260, y: 135 },
        lastResult: null,
        resultTimer: 0,
        bestPct: 0,
        particles: [],
        time: 0,
        score: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;
      if (s.resultTimer > 0) s.resultTimer = Math.max(0, s.resultTimer - dt);

      const tr = getTransform(s, api);
      const vx = Math.max(10, Math.min(VW - 10, (input.x - tr.ox) / tr.scale));
      const vy = Math.max(10, Math.min(VH - 10, (input.y - tr.oy) / tr.scale));

      // Clavier bonus
      let kx = 0, ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.cursor.x = Math.max(12, Math.min(VW - 12, s.cursor.x + (kx / m) * 260 * dt));
        s.cursor.y = Math.max(12, Math.min(VH - 12, s.cursor.y + (ky / m) * 260 * dt));
      }

      const penDown = Boolean(input.down || input.keys.action);
      const penJustDown = Boolean(input.justDown || (input.justKeys && input.justKeys.action));
      const px = input.down ? vx : s.cursor.x;
      const py = input.down ? vy : s.cursor.y;

      if (penJustDown) {
        s.drawing = true;
        s.stroke = [{ x: px, y: py }];
        s.lastResult = null;
      } else if (penDown && s.drawing) {
        const last = s.stroke[s.stroke.length - 1];
        if (!last || Math.hypot(px - last.x, py - last.y) >= 4.5) {
          s.stroke.push({ x: px, y: py });
        }
      } else if (!penDown && s.drawing) {
        s.drawing = false;
        const res = evaluateCircle(s.stroke, s.egg);
        if (!res.valid) {
          s.lastResult = { pct: 0, ok: false, msg: res.msg, stroke: s.stroke.slice() };
          s.resultTimer = 1.4;
        } else {
          const ok = res.pct >= s.minPct && res.inside;
          const label = ok ? `${res.pct}% — PARFAIT !` : (res.inside ? `${res.pct}% — Vise ≥ ${s.minPct}%` : `${res.pct}% — Encercle l'œuf !`);
          s.lastResult = {
            pct: res.pct,
            ok,
            msg: label,
            cx: res.cx,
            cy: res.cy,
            R: res.R,
            stroke: s.stroke.slice()
          };
          s.resultTimer = 1.6;
          if (res.pct > s.bestPct) s.bestPct = res.pct;

          if (ok) {
            s.completed += 1;
            s.score += res.pct;
            if (api && api.addScore) api.addScore(res.pct);
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
            spawnSparkles(s, s.egg.x, s.egg.y, "#fde047", 18);

            if (s.completed >= s.targetCount) {
              s.done = true;
              if (api && api.setProgress) api.setProgress(1);
              if (api && api.win) {
                api.win("5 cercles parfaits !", {
                  dinosSaved: s.completed,
                  perfect: s.bestPct >= 92
                });
              }
              return;
            }
            s.egg = Object.assign({}, EGG_POSITIONS[s.completed % EGG_POSITIONS.length]);
          } else if (api && api.audio && api.audio.playNote) {
            api.audio.playNote(220, 0.14, "sawtooth");
          }
        }
        s.stroke = [];
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.completed / s.targetCount));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#1d1438");
      bg.addColorStop(1, "#070914");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(12, 16, 34, 0.88)";
      ctx.strokeStyle = "rgba(250, 204, 21, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Œuf dino cible au centre de l'étape
      const egg = s.egg;
      const pulse = 1 + Math.sin(s.time * 4) * 0.04;
      ctx.save();
      ctx.translate(egg.x, egg.y);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = egg.col;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 18, 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Taches d'œuf
      ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
      ctx.beginPath();
      ctx.arc(-6, -5, 4, 0, Math.PI * 2);
      ctx.arc(6, 6, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Dernier tracé + cercle idéal ajusté
      if (s.lastResult && s.resultTimer > 0) {
        const res = s.lastResult;
        ctx.save();
        ctx.globalAlpha = Math.min(1, s.resultTimer * 1.4);
        if (res.R) {
          ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
          ctx.setLineDash([6, 5]);
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(res.cx, res.cy, res.R, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
        if (res.stroke && res.stroke.length > 1) {
          ctx.strokeStyle = res.ok ? "#4ade80" : "#f87171";
          ctx.lineWidth = 4;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.beginPath();
          ctx.moveTo(res.stroke[0].x, res.stroke[0].y);
          for (let i = 1; i < res.stroke.length; i++) ctx.lineTo(res.stroke[i].x, res.stroke[i].y);
          ctx.stroke();
        }
        ctx.fillStyle = res.ok ? "#4ade80" : (res.pct >= 65 ? "#facc15" : "#f87171");
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(res.msg, VW * 0.5, 48);
        ctx.restore();
      }

      // Tracé actif en cours
      if (s.stroke.length > 1) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 4.5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(s.stroke[0].x, s.stroke[0].y);
        for (let i = 1; i < s.stroke.length; i++) {
          ctx.lineTo(s.stroke[i].x, s.stroke[i].y);
        }
        ctx.stroke();
      }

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
      ctx.fillStyle = "#fef08a";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`⭕ Objectif ≥ ${s.minPct}%`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#86efac";
      ctx.fillText(`🥚 Cercles ${s.completed}/${s.targetCount}`, s.W - 18, tr.hudY);
    }
  });
})();
