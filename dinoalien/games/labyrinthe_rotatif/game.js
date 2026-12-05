// Labyrinthe Rotatif — Gravité Spirale (games/labyrinthe_rotatif/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 420;
  const CX = 250;
  const CY = 212;
  const OUTER_R = 176;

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

  function addArcSegments(segs, r, a0, a1) {
    const span = a1 - a0;
    const steps = Math.max(4, Math.ceil((span * r) / 14));
    for (let i = 0; i < steps; i++) {
      const t0 = a0 + (span * i) / steps;
      const t1 = a0 + (span * (i + 1)) / steps;
      segs.push({
        x1: Math.cos(t0) * r,
        y1: Math.sin(t0) * r,
        x2: Math.cos(t1) * r,
        y2: Math.sin(t1) * r
      });
    }
  }

  function buildMaze(idx) {
    const arcs = [];
    const radials = [];
    const segs = [];
    let exit = { x: 0, y: 0, r: 18 };
    let maxR = OUTER_R;

    if (idx === 0) {
      // Niveau 1 : 3 anneaux espacés
      arcs.push({ r: 52, a0: 0.95, a1: Math.PI * 2 + 0.1 });
      arcs.push({ r: 114, a0: 3.8, a1: Math.PI * 2 + 3.0 });
      arcs.push({ r: 176, a0: 0, a1: Math.PI * 2 });
      radials.push({ r0: 52, r1: 114, a: 1.6 });
      radials.push({ r0: 114, r1: 176, a: 4.6 });
      exit = { x: Math.cos(0.55) * 146, y: Math.sin(0.55) * 146, r: 19 };
    } else {
      // Niveau 2 : 4 anneaux spirale
      arcs.push({ r: 44, a0: 2.05, a1: Math.PI * 2 + 1.2 });
      arcs.push({ r: 88, a0: 5.35, a1: Math.PI * 2 + 4.6 });
      arcs.push({ r: 132, a0: 1.65, a1: Math.PI * 2 + 0.9 });
      arcs.push({ r: 176, a0: 0, a1: Math.PI * 2 });
      radials.push({ r0: 44, r1: 88, a: 0.4 });
      radials.push({ r0: 88, r1: 132, a: 5.9 });
      radials.push({ r0: 132, r1: 176, a: 2.3 });
      exit = { x: Math.cos(3.35) * 154, y: Math.sin(3.35) * 154, r: 18 };
    }

    for (let i = 0; i < arcs.length; i++) {
      addArcSegments(segs, arcs[i].r, arcs[i].a0, arcs[i].a1);
    }
    for (let i = 0; i < radials.length; i++) {
      const rw = radials[i];
      segs.push({
        x1: Math.cos(rw.a) * rw.r0,
        y1: Math.sin(rw.a) * rw.r0,
        x2: Math.cos(rw.a) * rw.r1,
        y2: Math.sin(rw.a) * rw.r1
      });
    }
    return { arcs, radials, segs, exit, maxR };
  }

  function loadLevel(s, idx) {
    s.level = idx;
    s.maze = buildMaze(idx);
    s.angle = idx === 0 ? -0.35 : 0.4;
    s.egg = { x: 0, y: 0, vx: 0, vy: 0, r: 10 };
    s.dragging = false;
    s.prevPtrAngle = 0;
  }

  function collideSeg(egg, seg, restitution) {
    const abx = seg.x2 - seg.x1;
    const aby = seg.y2 - seg.y1;
    const len2 = abx * abx + aby * aby;
    if (len2 < 1e-6) return;
    const t = Math.max(0, Math.min(1, ((egg.x - seg.x1) * abx + (egg.y - seg.y1) * aby) / len2));
    const cx = seg.x1 + t * abx;
    const cy = seg.y1 + t * aby;
    const dx = egg.x - cx;
    const dy = egg.y - cy;
    const dist = Math.hypot(dx, dy);
    const minD = egg.r + 3.2;
    if (dist < minD) {
      const nx = dist > 1e-5 ? dx / dist : 0;
      const ny = dist > 1e-5 ? dy / dist : -1;
      egg.x = cx + nx * minD;
      egg.y = cy + ny * minD;
      const vn = egg.vx * nx + egg.vy * ny;
      if (vn < 0) {
        egg.vx -= (1 + restitution) * vn * nx;
        egg.vy -= (1 + restitution) * vn * ny;
      }
    }
  }

  function wrapAngleDelta(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawnBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 110;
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

  window.DinoAlienGames.register("labyrinthe_rotatif", {
    init(env) {
      const p = (env && env.params) || {};
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        totalLevels: Math.max(1, Math.min(2, Math.floor(Number(p.levels) || 2))),
        level: 0,
        maze: null,
        angle: 0,
        egg: null,
        dragging: false,
        prevPtrAngle: 0,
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
      const vx = (input.x - tr.ox) / tr.scale;
      const vy = (input.y - tr.oy) / tr.scale;
      const dx = vx - CX;
      const dy = vy - CY;
      const distC = Math.hypot(dx, dy);

      if (input.justDown) {
        s.dragging = true;
        s.prevPtrAngle = distC > 10 ? Math.atan2(dy, dx) : 0;
      } else if (input.justUp || !input.down) {
        s.dragging = false;
      }

      if (input.down && s.dragging) {
        if (distC > 12) {
          const curA = Math.atan2(dy, dx);
          const delta = wrapAngleDelta(curA - s.prevPtrAngle);
          s.angle += Math.max(-0.35, Math.min(0.35, delta));
          s.prevPtrAngle = curA;
        } else if (input.dx) {
          s.angle += (input.dx / tr.scale) * 0.01;
        }
      }

      if (input.keys.left) s.angle -= 2.35 * dt;
      if (input.keys.right) s.angle += 2.35 * dt;

      // Gravité du monde transformée dans le repère local du labyrinthe
      const grav = 380;
      const gx = grav * Math.sin(s.angle);
      const gy = grav * Math.cos(s.angle);

      const egg = s.egg;
      const steps = 4;
      const sdt = dt / steps;
      const damp = Math.pow(0.86, sdt);
      for (let k = 0; k < steps; k++) {
        egg.vx = (egg.vx + gx * sdt) * damp;
        egg.vy = (egg.vy + gy * sdt) * damp;
        const spd = Math.hypot(egg.vx, egg.vy);
        if (spd > 360) {
          egg.vx = (egg.vx / spd) * 360;
          egg.vy = (egg.vy / spd) * 360;
        }
        egg.x += egg.vx * sdt;
        egg.y += egg.vy * sdt;

        for (let i = 0; i < s.maze.segs.length; i++) {
          collideSeg(egg, s.maze.segs[i], 0.34);
        }
      }

      // Portail de sortie atteint
      const exit = s.maze.exit;
      if (Math.hypot(egg.x - exit.x, egg.y - exit.y) <= exit.r + egg.r * 0.5) {
        s.score += 150;
        if (api && api.addScore) api.addScore(150);
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
        spawnBurst(s, exit.x, exit.y, "#4ade80", 16);

        if (s.level + 1 < s.totalLevels) {
          loadLevel(s, s.level + 1);
        } else {
          s.done = true;
          if (api && api.setProgress) api.setProgress(1);
          if (api && api.win) {
            api.win("Labyrinthe traversé !", {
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

      const radialProg = Math.min(0.95, Math.hypot(egg.x, egg.y) / OUTER_R);
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, (s.level + radialProg) / s.totalLevels));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#1c1033");
      bg.addColorStop(1, "#060813");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(10, 12, 28, 0.86)";
      ctx.strokeStyle = "rgba(192, 132, 252, 0.35)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Flèche de gravité fixe vers le bas
      ctx.fillStyle = "rgba(148, 163, 184, 0.35)";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⬇ GRAVITÉ", CX, VH - 10);

      // Roue du labyrinthe rotative
      ctx.save();
      ctx.translate(CX, CY);
      ctx.rotate(s.angle);

      // Disque de fond
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.beginPath();
      ctx.arc(0, 0, OUTER_R, 0, Math.PI * 2);
      ctx.fill();

      // Portail de sortie vert
      const exit = s.maze.exit;
      const pulse = 1 + Math.sin(s.time * 6) * 0.12;
      ctx.fillStyle = "rgba(74, 222, 128, 0.25)";
      ctx.beginPath();
      ctx.arc(exit.x, exit.y, exit.r * 1.3 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#22c55e";
      ctx.strokeStyle = "#bbf7d0";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(exit.x, exit.y, exit.r * 0.85, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Murs en arcs et parois radiales
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (let i = 0; i < s.maze.arcs.length; i++) {
        const arc = s.maze.arcs[i];
        ctx.beginPath();
        ctx.arc(0, 0, arc.r, arc.a0, arc.a1);
        ctx.stroke();
      }
      ctx.strokeStyle = "#38bdf8";
      for (let i = 0; i < s.maze.radials.length; i++) {
        const rw = s.maze.radials[i];
        ctx.beginPath();
        ctx.moveTo(Math.cos(rw.a) * rw.r0, Math.sin(rw.a) * rw.r0);
        ctx.lineTo(Math.cos(rw.a) * rw.r1, Math.sin(rw.a) * rw.r1);
        ctx.stroke();
      }

      // Bille-œuf
      const egg = s.egg;
      ctx.fillStyle = "#fde047";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(egg.x, egg.y, egg.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Particules
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, 48, VH - 44, { scale: 0.48, time: s.time });
      }

      ctx.restore();

      // HUD
      ctx.fillStyle = "#f3e8ff";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🌀 Niveau ${s.level + 1}/${s.totalLevels}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#86efac";
      ctx.fillText("Glisse ou ◀ ▶ pour tourner", s.W - 18, tr.hudY);
    }
  });
})();
