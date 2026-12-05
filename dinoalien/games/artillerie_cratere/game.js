// Artillerie Cratère — Tir Parabolique (games/artillerie_cratere/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 120;

  function buildTerrain() {
    const arr = new Float32Array(COLS);
    const p1 = Math.random() * Math.PI * 2;
    const p2 = Math.random() * Math.PI * 2;
    for (let i = 0; i < COLS; i++) {
      const t = i / (COLS - 1);
      if (t < 0.17) {
        arr[i] = 0.72;
      } else {
        const blend = Math.min(1, (t - 0.17) / 0.08);
        const hill = 0.66 - Math.sin(t * Math.PI * 2.5 + p1) * 0.09 - Math.cos(t * Math.PI * 5.2 + p2) * 0.045;
        arr[i] = 0.72 * (1 - blend) + Math.max(0.48, Math.min(0.8, hill)) * blend;
      }
    }
    return arr;
  }

  function terrainYAtCol(s, col) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const minY = top + 92;
    const idx = Math.max(0, Math.min(COLS - 1, col));
    return Math.max(minY, s.terrain[idx] * s.H);
  }

  function terrainYAtX(s, x) {
    const u = Math.max(0, Math.min(1, x / Math.max(1, s.W))) * (COLS - 1);
    const i0 = Math.floor(u);
    const i1 = Math.min(COLS - 1, i0 + 1);
    const f = u - i0;
    return terrainYAtCol(s, i0) * (1 - f) + terrainYAtCol(s, i1) * f;
  }

  function cannonPos(s) {
    const x = s.W * 0.09;
    const y = terrainYAtX(s, x) - 10;
    return { x, y };
  }

  function maxLaunchSpeed(s) {
    return Math.sqrt(s.gravity * Math.max(300, s.W) * 1.18);
  }

  function carveCrater(s, ex, ey, r) {
    for (let i = 0; i < COLS; i++) {
      const sx = (i / (COLS - 1)) * s.W;
      const dx = sx - ex;
      if (Math.abs(dx) <= r) {
        const depthY = ey + Math.sqrt(Math.max(0, r * r - dx * dx));
        const ratio = Math.min(0.95, Math.max(s.terrain[i], depthY / Math.max(1, s.H)));
        s.terrain[i] = ratio;
      }
    }
    s.explosions.push({ x: ex, y: ey, r: r * 0.3, maxR: r * 1.25, life: 0.42, maxLife: 0.42 });
    for (let k = 0; k < 14; k++) {
      const a = -Math.PI * Math.random();
      const sp = 70 + Math.random() * 160;
      s.debris.push({
        x: ex, y: ey,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 0.65 + Math.random() * 0.3,
        maxLife: 0.95,
        color: k % 2 === 0 ? "#fb7185" : "#fb923c"
      });
    }
  }

  function destroyTurret(s, t, api) {
    t.alive = false;
    s.kills++;
    s.score += 100;
    s.dinosSaved += 1;
    if (api.addScore) api.addScore(100);
    if (api.saveDino) api.saveDino(1);
    if (api.audio && api.audio.playCoin) api.audio.playCoin();
    s.rescuedDinos.push({ x: t.x, y: t.y - 8, vy: -55, life: 1.0 });
    api.setProgress(Math.min(1, s.kills / s.turretCount));
  }

  function fireShell(s, api) {
    if (s.finished || s.reloadTimer > 0 || s.shells.length >= 2) return;
    const c = cannonPos(s);
    const spd = maxLaunchSpeed(s) * (0.28 + 0.72 * s.power);
    s.shells.push({
      x: c.x + Math.cos(s.angle) * 20,
      y: c.y - 4 + Math.sin(s.angle) * 20,
      vx: Math.cos(s.angle) * spd,
      vy: Math.sin(s.angle) * spd,
      trail: []
    });
    s.shotsFired++;
    s.reloadTimer = 0.25;
    if (api.audio && api.audio.playTick) api.audio.playTick();
  }

  window.DinoAlienGames.register("artillerie_cratere", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const turretCount = Math.max(2, Math.min(6, Math.floor(Number(p.turretCount) || 4)));
      const gravity = Math.max(220, Number(p.gravity) || 420);
      const windMax = Math.max(20, Number(p.windMax) || 75);
      const wind = (Math.random() < 0.5 ? -1 : 1) * (windMax * (0.35 + Math.random() * 0.65));

      const terrain = buildTerrain();
      const turrets = [];
      for (let i = 0; i < turretCount; i++) {
        const xr = 0.34 + (i / Math.max(1, turretCount - 1)) * 0.55;
        turrets.push({ xr, x: xr * W, y: 0, vy: 0, alive: true });
      }

      const state = {
        W, H, safeTop,
        gravity,
        windMax,
        wind,
        terrain,
        turretCount,
        turrets,
        angle: -0.72,
        power: 0.68,
        dragging: false,
        dragStartX: 0,
        dragStartY: 0,
        reloadTimer: 0,
        shotsFired: 0,
        kills: 0,
        score: 0,
        dinosSaved: 0,
        shells: [],
        explosions: [],
        debris: [],
        rescuedDinos: [],
        time: 0,
        finished: false
      };
      for (const t of state.turrets) {
        t.y = terrainYAtX(state, t.x) - 10;
      }
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
      for (const t of s.turrets) {
        t.x = t.xr * W;
        t.y = Math.min(t.y, terrainYAtX(s, t.x) - 10);
      }
    },
    update(dt, s, input, api) {
      s.safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      s.time += dt;
      if (s.reloadTimer > 0) s.reloadTimer = Math.max(0, s.reloadTimer - dt);

      for (let i = s.explosions.length - 1; i >= 0; i--) {
        const ex = s.explosions[i];
        ex.life -= dt;
        const p = 1 - ex.life / ex.maxLife;
        ex.r = ex.maxR * Math.sin(Math.min(1, p) * Math.PI);
        if (ex.life <= 0) s.explosions.splice(i, 1);
      }
      for (let i = s.debris.length - 1; i >= 0; i--) {
        const d = s.debris[i];
        d.vy += s.gravity * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.life -= dt;
        if (d.life <= 0) s.debris.splice(i, 1);
      }
      for (let i = s.rescuedDinos.length - 1; i >= 0; i--) {
        const rd = s.rescuedDinos[i];
        rd.y += rd.vy * dt;
        rd.life -= dt;
        if (rd.life <= 0) s.rescuedDinos.splice(i, 1);
      }

      if (s.finished) return;

      // Clavier
      if (input.keys.up) s.angle = Math.max(-1.42, s.angle - 1.1 * dt);
      if (input.keys.down) s.angle = Math.min(-0.1, s.angle + 1.1 * dt);
      if (input.keys.left) s.power = Math.max(0.2, s.power - 0.55 * dt);
      if (input.keys.right) s.power = Math.min(1.0, s.power + 0.55 * dt);
      if (input.justKeys.action) fireShell(s, api);

      // Souris / Tactile : tire-relâche ou glisse-vise
      const c = cannonPos(s);
      if (input.justDown) {
        s.dragging = true;
        s.dragStartX = input.x;
        s.dragStartY = input.y;
      }
      if (input.down && s.dragging) {
        const pullX = s.dragStartX - input.x;
        const pullY = s.dragStartY - input.y;
        const pullD = Math.hypot(pullX, pullY);
        if (pullD > 16 && pullX > 10) {
          s.angle = Math.max(-1.42, Math.min(-0.08, Math.atan2(pullY, pullX)));
          s.power = Math.max(0.2, Math.min(1.0, pullD / Math.max(110, s.W * 0.28)));
        } else {
          const dx = Math.max(16, input.x - c.x);
          const dy = input.y - (c.y - 4);
          s.angle = Math.max(-1.42, Math.min(-0.08, Math.atan2(dy, dx)));
          s.power = Math.max(0.2, Math.min(1.0, Math.hypot(dx, dy) / Math.max(160, s.W * 0.55)));
        }
      }
      if (input.justUp && s.dragging) {
        s.dragging = false;
        fireShell(s, api);
      }

      const blastR = Math.max(26, Math.min(44, s.W * 0.065));
      const windAcc = s.wind * (s.W / 600);

      for (let i = s.shells.length - 1; i >= 0; i--) {
        const sh = s.shells[i];
        const sub = 3;
        let exploded = false;
        for (let k = 0; k < sub; k++) {
          const sdt = dt / sub;
          sh.vx += windAcc * sdt;
          sh.vy += s.gravity * sdt;
          sh.x += sh.vx * sdt;
          sh.y += sh.vy * sdt;

          for (const t of s.turrets) {
            if (t.alive && Math.hypot(sh.x - t.x, sh.y - t.y) <= 18) {
              carveCrater(s, sh.x, sh.y, blastR);
              if (api.audio && api.audio.playBoom) api.audio.playBoom();
              destroyTurret(s, t, api);
              exploded = true;
              break;
            }
          }
          if (exploded) break;

          if (sh.x >= 0 && sh.x <= s.W && sh.y >= terrainYAtX(s, sh.x)) {
            carveCrater(s, sh.x, sh.y, blastR);
            if (api.audio && api.audio.playBoom) api.audio.playBoom();
            for (const t of s.turrets) {
              if (t.alive && Math.hypot(sh.x - t.x, sh.y - t.y) <= blastR + 14) {
                destroyTurret(s, t, api);
              }
            }
            exploded = true;
            break;
          }
        }
        if (!exploded) {
          sh.trail.push({ x: sh.x, y: sh.y });
          if (sh.trail.length > 14) sh.trail.shift();
          if (sh.x < -30 || sh.x > s.W + 30 || sh.y > s.H + 30) {
            s.shells.splice(i, 1);
          }
        } else {
          s.shells.splice(i, 1);
        }
      }

      // Gravité sur tourelles si le cratère creuse dessous
      for (const t of s.turrets) {
        if (!t.alive) continue;
        const groundY = terrainYAtX(s, t.x) - 10;
        if (t.y < groundY) {
          t.vy += s.gravity * dt;
          t.y = Math.min(groundY, t.y + t.vy * dt);
        } else {
          t.vy = 0;
          t.y = groundY;
        }
        if (t.y >= s.H * 0.91) {
          destroyTurret(s, t, api);
        }
      }

      if (s.kills >= s.turretCount) {
        s.finished = true;
        const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
        s.score += timeBonus;
        if (api.addScore) api.addScore(timeBonus);
        api.win("Tourelles pulvérisées !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.shotsFired <= 7
        });
      }
    },
    draw(ctx, s) {
      const top = Math.max(108, Number(s.safeTop) || 108);
      const hudY = Math.round(top + 24);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#190d22");
      g.addColorStop(0.65, "#3b172d");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Relief destructible stratifié
      ctx.beginPath();
      ctx.moveTo(0, s.H);
      for (let i = 0; i < COLS; i++) {
        ctx.lineTo((i / (COLS - 1)) * s.W, terrainYAtCol(s, i));
      }
      ctx.lineTo(s.W, s.H);
      ctx.closePath();
      const tg = ctx.createLinearGradient(0, s.H * 0.48, 0, s.H);
      tg.addColorStop(0, "#65a30d");
      tg.addColorStop(0.14, "#92400e");
      tg.addColorStop(0.55, "#475569");
      tg.addColorStop(1, "#7c2d12");
      ctx.fillStyle = tg;
      ctx.fill();
      ctx.strokeStyle = "#bef264";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      for (let i = 0; i < COLS; i++) {
        const px = (i / (COLS - 1)) * s.W;
        const py = terrainYAtCol(s, i);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Arc de prévisualisation pointillé
      const c = cannonPos(s);
      const spd = maxLaunchSpeed(s) * (0.28 + 0.72 * s.power);
      let ax = c.x + Math.cos(s.angle) * 20;
      let ay = c.y - 4 + Math.sin(s.angle) * 20;
      let avx = Math.cos(s.angle) * spd;
      let avy = Math.sin(s.angle) * spd;
      ctx.fillStyle = "rgba(253, 224, 71, 0.75)";
      for (let step = 0; step < 18; step++) {
        const pdt = 0.035;
        avy += s.gravity * pdt;
        ax += avx * pdt;
        ay += avy * pdt;
        if (ax > s.W || ay > terrainYAtX(s, ax)) break;
        ctx.beginPath();
        ctx.arc(ax, ay, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Canon & Alien pilote
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, c.x - 8, c.y - 14, { scale: 0.7, time: s.time });
      }
      ctx.save();
      ctx.translate(c.x, c.y - 4);
      ctx.rotate(s.angle);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-6, -6, 28, 12, 5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      ctx.fillStyle = "#0284c7";
      ctx.beginPath();
      ctx.arc(c.x, c.y, 11, Math.PI, 0);
      ctx.fill();

      // Tourelles ennemies
      for (const t of s.turrets) {
        if (!t.alive) continue;
        ctx.fillStyle = "#fb7185";
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(t.x, t.y, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "#fecdd3";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(t.x, t.y);
        ctx.lineTo(t.x - 14, t.y - 9);
        ctx.stroke();
      }

      // Obus + traînées
      for (const sh of s.shells) {
        ctx.strokeStyle = "rgba(253, 224, 71, 0.5)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        sh.trail.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Explosions & débris
      for (const ex of s.explosions) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, ex.life / ex.maxLife);
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, Math.max(4, ex.r), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      for (const d of s.debris) {
        ctx.globalAlpha = Math.max(0, d.life / d.maxLife);
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x - 2.5, d.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      for (const rd of s.rescuedDinos) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, rd.x, rd.y, { scale: 0.62, time: s.time });
        }
      }

      // HUD vent & cibles sous safeTop
      const windVal = Math.round(Math.abs(s.wind));
      const windArrow = s.wind >= 0 ? "►►" : "◄◄";
      ctx.fillStyle = "#ffe4e6";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("💥 Tourelles " + s.kills + "/" + s.turretCount + "   🌬️ Vent " + windArrow + " " + windVal, 20, hudY);

      ctx.fillStyle = "#93c5fd";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.fillText("Puissance " + Math.round(s.power * 100) + "%", 20, hudY + 24);
    }
  });
})();
