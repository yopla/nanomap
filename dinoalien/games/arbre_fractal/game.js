// Arbre Fractal — Canopée Lucioles (games/arbre_fractal/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 520;
  const VH = 420;
  const ROOT_X = 260;
  const ROOT_Y = 392;
  const TRUNK_LEN = 96;
  const ANG_MIN = 0.16;
  const ANG_MAX = 1.12;
  const RAT_MIN = 0.55;
  const RAT_MAX = 0.79;
  const NOTES = [392.0, 440.0, 493.88, 587.33, 659.25];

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

  function buildTree(angle, ratio, maxDepth) {
    const segments = [];
    const tips = [];
    function branch(x, y, len, dir, depth) {
      const nx = x + Math.cos(dir) * len;
      const ny = y + Math.sin(dir) * len;
      segments.push({ x1: x, y1: y, x2: nx, y2: ny, depth });
      if (depth <= 0) {
        tips.push({ x: nx, y: ny });
        return;
      }
      branch(nx, ny, len * ratio, dir - angle, depth - 1);
      branch(nx, ny, len * ratio, dir + angle, depth - 1);
    }
    branch(ROOT_X, ROOT_Y, TRUNK_LEN, -Math.PI * 0.5, maxDepth);
    return { segments, tips };
  }

  function pickFireflies(maxDepth, count) {
    const poses = [
      { angle: 0.28, ratio: 0.76 },
      { angle: 0.62, ratio: 0.72 },
      { angle: 0.94, ratio: 0.64 }
    ];
    const candidates = [];
    for (let i = 0; i < poses.length; i++) {
      const t = buildTree(poses[i].angle, poses[i].ratio, maxDepth);
      if (i === 0) {
        // Sommet le plus haut
        let best = t.tips[0];
        for (const tp of t.tips) if (tp.y < best.y) best = tp;
        candidates.push(best);
      } else if (i === 1) {
        // Extrême gauche et droite hautes
        let left = t.tips[0], right = t.tips[0];
        for (const tp of t.tips) {
          if (tp.x < left.x) left = tp;
          if (tp.x > right.x) right = tp;
        }
        candidates.push(left, right);
      } else {
        // Deux pointes plus basses et écartées
        const sorted = t.tips.slice().sort((a, b) => b.y - a.y);
        const lowLeft = sorted.find((tp) => tp.x < ROOT_X - 60) || sorted[0];
        const lowRight = sorted.find((tp) => tp.x > ROOT_X + 60) || sorted[1] || sorted[0];
        candidates.push(lowLeft, lowRight);
      }
    }
    const flies = [];
    for (let i = 0; i < count; i++) {
      const base = candidates[i % candidates.length];
      flies.push({
        x: Math.max(36, Math.min(VW - 36, base.x)),
        y: Math.max(36, Math.min(ROOT_Y - 50, base.y)),
        r: 13,
        charge: 0,
        lit: false,
        phase: i * 1.4
      });
    }
    return flies;
  }

  function spawnSparkles(s, x, y, col, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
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

  window.DinoAlienGames.register("arbre_fractal", {
    init(env) {
      const p = (env && env.params) || {};
      const maxDepth = Math.max(4, Math.min(5, Math.floor(Number(p.maxDepth) || 5)));
      const targetCount = Math.max(3, Math.min(7, Math.floor(Number(p.fireflies) || 5)));
      const angle = 0.48;
      const ratio = 0.65;
      const tree = buildTree(angle, ratio, maxDepth);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        maxDepth,
        angle,
        ratio,
        segments: tree.segments,
        tips: tree.tips,
        fireflies: pickFireflies(maxDepth, targetCount),
        litCount: 0,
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

      const tr = getTransform(s, api);
      const vx = (input.x - tr.ox) / tr.scale;
      const vy = (input.y - tr.oy) / tr.scale;

      if (input.down) {
        const tx = Math.max(0, Math.min(1, (vx - 28) / (VW - 56)));
        const ty = Math.max(0, Math.min(1, 1 - (vy - 28) / (VH - 64)));
        s.angle = ANG_MIN + tx * (ANG_MAX - ANG_MIN);
        s.ratio = RAT_MIN + ty * (RAT_MAX - RAT_MIN);
      }

      if (input.keys.left) s.angle = Math.max(ANG_MIN, s.angle - 0.85 * dt);
      if (input.keys.right) s.angle = Math.min(ANG_MAX, s.angle + 0.85 * dt);
      if (input.keys.up) s.ratio = Math.min(RAT_MAX, s.ratio + 0.22 * dt);
      if (input.keys.down) s.ratio = Math.max(RAT_MIN, s.ratio - 0.22 * dt);

      const tree = buildTree(s.angle, s.ratio, s.maxDepth);
      s.segments = tree.segments;
      s.tips = tree.tips;

      let lit = 0;
      for (let i = 0; i < s.fireflies.length; i++) {
        const f = s.fireflies[i];
        if (f.lit) {
          lit++;
          continue;
        }
        let touched = false;
        for (let j = 0; j < s.tips.length; j++) {
          const tp = s.tips[j];
          if (Math.hypot(tp.x - f.x, tp.y - f.y) <= 21) {
            touched = true;
            break;
          }
        }
        if (touched) {
          f.charge = Math.min(1, f.charge + dt * 4.5);
          if (f.charge >= 1) {
            f.lit = true;
            lit++;
            s.score += 50;
            if (api && api.addScore) api.addScore(50);
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.audio && api.audio.playNote) {
              api.audio.playNote(NOTES[(lit - 1) % NOTES.length], 0.16, "sine");
            }
            spawnSparkles(s, f.x, f.y, "#fde047", 14);
          }
        } else {
          f.charge = Math.max(0, f.charge - dt * 1.5);
        }
      }
      s.litCount = lit;

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, lit / Math.max(1, s.fireflies.length)));
      }

      if (lit === s.fireflies.length) {
        s.done = true;
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        if (api && api.win) {
          api.win("Canopée illuminée !", {
            dinosSaved: s.fireflies.length,
            perfect: (api.remaining || 0) > 12
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#08241d");
      bg.addColorStop(1, "#04090d");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(6, 20, 18, 0.85)";
      ctx.strokeStyle = "rgba(74, 222, 128, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Sol mousse néon
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(10, ROOT_Y, VW - 20, VH - ROOT_Y - 10);

      // Branches de l'arbre fractal
      for (let i = 0; i < s.segments.length; i++) {
        const seg = s.segments[i];
        const t = seg.depth / Math.max(1, s.maxDepth);
        ctx.strokeStyle = seg.depth <= 1 ? "#4ade80" : (seg.depth <= 3 ? "#2dd4bf" : "#a3e635");
        ctx.lineWidth = 1.8 + t * 6.5;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(seg.x2, seg.y2);
        ctx.stroke();
      }

      // Feuilles terminales
      ctx.fillStyle = "#86efac";
      for (let i = 0; i < s.tips.length; i++) {
        const tp = s.tips[i];
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lucioles
      for (let i = 0; i < s.fireflies.length; i++) {
        const f = s.fireflies[i];
        const pulse = 1 + Math.sin(s.time * 5 + f.phase) * 0.14;
        ctx.save();
        if (f.lit) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
          ctx.beginPath();
          ctx.arc(f.x, f.y, 24 * pulse, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = f.lit ? "#fde047" : "#1e293b";
        ctx.strokeStyle = f.lit ? "#fef08a" : "#94a3b8";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!f.lit && f.charge > 0) {
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r + 4, -Math.PI * 0.5, -Math.PI * 0.5 + f.charge * Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Particules
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, ROOT_X - 46, ROOT_Y - 12, { scale: 0.5, happy: s.litCount === s.fireflies.length, time: s.time });
      }

      // Jauge X (Angle) en bas et jauge Y (Croissance) à gauche
      const tx = (s.angle - ANG_MIN) / (ANG_MAX - ANG_MIN);
      const ty = (s.ratio - RAT_MIN) / (RAT_MAX - RAT_MIN);
      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.fillRect(40, VH - 18, VW - 80, 6);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(40 + tx * (VW - 80), VH - 15, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "rgba(15, 23, 42, 0.7)";
      ctx.fillRect(12, 30, 6, VH - 70);
      ctx.fillStyle = "#4ade80";
      ctx.beginPath();
      ctx.arc(15, 30 + (1 - ty) * (VH - 70), 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      // HUD
      ctx.fillStyle = "#dcfce7";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🌳 Angle ${Math.round((s.angle * 180) / Math.PI)}° • Ratio ${Math.round(s.ratio * 100)}%`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`✨ Lucioles ${s.litCount}/${s.fireflies.length}`, s.W - 18, tr.hudY);
    }
  });
})();
