// Dojo JCLCN — Poing Dino-Martial (games/dojo_jclcn/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getDojoGeom(W, H, safeTop) {
    const topY = Math.max(108, Number(safeTop) || 108) + 40;
    const cx = W * 0.5;
    const floorY = Math.min(H - 68, topY + (H - topY) * 0.64);
    const range = Math.min(130, Math.max(85, W * 0.19));
    return { topY, cx, floorY, range };
  }

  function spawnEnemy(s, geom) {
    const dir = Math.random() < 0.5 ? -1 : 1; // -1 arrive de gauche, +1 arrive de droite
    const elite = s.ko >= 8 && Math.random() < 0.25;
    const baseSpeed = 165 + Math.min(135, s.ko * 4.2);
    const offset = Math.max(geom.cx + 30, 260);
    s.enemies.push({
      dir,
      x: geom.cx + dir * offset,
      speed: elite ? baseSpeed * 0.88 : baseSpeed,
      hp: elite ? 2 : 1,
      elite,
      col: elite ? "#c084fc" : (dir < 0 ? "#38bdf8" : "#fb7185"),
      hitAnim: 0
    });
  }

  function addParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 65 + Math.random() * 165;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 40,
        life: 0.42,
        maxLife: 0.42,
        col
      });
    }
  }

  function performStrike(s, side, geom, api) {
    if (s.stagger > 0 || s.done) return;
    s.facing = side;
    s.strikeAnim = 0.18;

    // Trouver l'ennemi le plus proche du centre sur ce côté
    let best = null;
    let bestDist = Infinity;
    for (const e of s.enemies) {
      if (e.dir !== side) continue;
      const d = Math.abs(e.x - geom.cx);
      if (d <= s.strikeRange && d < bestDist) {
        bestDist = d;
        best = e;
      }
    }

    if (best) {
      best.hp -= 1;
      s.combo += 1;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      s.dashX = side * Math.min(34, bestDist * 0.45);
      if (best.hp <= 0) {
        const idx = s.enemies.indexOf(best);
        if (idx >= 0) s.enemies.splice(idx, 1);
        s.ko += 1;
        s.flying.push({
          x: best.x,
          y: geom.floorY - 24,
          vx: side * 420,
          vy: -240,
          rot: 0,
          vr: side * 12,
          col: best.col,
          life: 0.55
        });
        addParticles(s, best.x, geom.floorY - 22, "#f7c924", 12);
        if (api && api.addScore) api.addScore(25 + Math.min(30, s.combo * 2));
        if (s.ko % 10 === 0 && api && api.saveDino) api.saveDino(1);
        if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
      } else {
        best.x += side * 88;
        addParticles(s, best.x, geom.floorY - 22, "#c084fc", 8);
        if (api && api.addScore) api.addScore(15);
        if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
      }
    } else {
      // Frappe dans le vide : bref déséquilibre
      s.stagger = 0.22;
      s.combo = 0;
      s.dashX = side * 14;
      if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
    }
  }

  window.DinoAlienGames.register("dojo_jclcn", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const geom = getDojoGeom(W, H, safeTop);
      const s = {
        W, H, safeTop,
        ko: 0,
        targetKO: Math.max(10, Math.floor(Number(p.targetKO) || 30)),
        hp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        maxHp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        strikeRange: Number(p.strikeRange) || geom.range,
        facing: 1,
        strikeAnim: 0,
        stagger: 0,
        dashX: 0,
        combo: 0,
        bestCombo: 0,
        hitFlash: 0,
        spawnTimer: 0.45,
        enemies: [],
        flying: [],
        particles: [],
        time: 0,
        done: false
      };
      spawnEnemy(s, geom);
      return s;
    },

    resize(s, W, H, oldW) {
      const dx = (W - (oldW || W)) * 0.5;
      s.W = W;
      s.H = H;
      for (const e of s.enemies) e.x += dx;
      const geom = getDojoGeom(W, H, s.safeTop);
      s.strikeRange = Math.max(90, geom.range);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      if (s.strikeAnim > 0) s.strikeAnim = Math.max(0, s.strikeAnim - dt);
      if (s.stagger > 0) s.stagger = Math.max(0, s.stagger - dt);
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 2.5);
      s.dashX *= Math.pow(0.001, dt);

      const geom = getDojoGeom(s.W, s.H, s.safeTop);
      s.strikeRange = Math.max(s.strikeRange, geom.range);

      // Entrées gauche / droite (tap côté écran, swipe ou flèches)
      if (input.justDown) {
        performStrike(s, input.x < s.W * 0.5 ? -1 : 1, geom, api);
      } else if (input.swipeLeft || (input.justKeys && input.justKeys.left)) {
        performStrike(s, -1, geom, api);
      } else if (input.swipeRight || (input.justKeys && input.justKeys.right)) {
        performStrike(s, 1, geom, api);
      } else if (input.justKeys && input.justKeys.action) {
        // Auto-frappe côté de l'ennemi le plus proche
        let near = null;
        let nearD = Infinity;
        for (const e of s.enemies) {
          const d = Math.abs(e.x - geom.cx);
          if (d < nearD) { nearD = d; near = e; }
        }
        performStrike(s, near ? near.dir : s.facing, geom, api);
      }

      // Rythme d'apparition des vagues
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0 && s.enemies.length < 7) {
        spawnEnemy(s, geom);
        const interval = Math.max(0.38, 0.86 - (s.ko / s.targetKO) * 0.36);
        s.spawnTimer = interval;
      }

      // Avance des ennemis
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const e = s.enemies[i];
        e.x -= e.dir * e.speed * dt;
        if (Math.abs(e.x - geom.cx) <= 22) {
          s.enemies.splice(i, 1);
          s.hp -= 1;
          s.combo = 0;
          s.hitFlash = 1.0;
          addParticles(s, geom.cx, geom.floorY - 22, "#ef4444", 16);
          if (api && api.audio && typeof api.audio.playFail === "function") api.audio.playFail();
        }
      }

      for (let i = s.flying.length - 1; i >= 0; i--) {
        const f = s.flying[i];
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vy += 680 * dt;
        f.rot += f.vr * dt;
        f.life -= dt;
        if (f.life <= 0) s.flying.splice(i, 1);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 280 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) api.setProgress(Math.min(1, s.ko / s.targetKO));

      if (s.hp <= 0 && !s.done) {
        s.done = true;
        if (api && api.fail) api.fail("Le Dojo JCLCN a été submergé !", { dinosSaved: Math.floor(s.ko / 10) });
      } else if (s.ko >= s.targetKO && !s.done) {
        s.done = true;
        if (api && api.addScore) api.addScore(130 + s.hp * 40 + s.bestCombo * 2);
        if (api && api.win) {
          api.win("Maître JCLCN invincible ! 30 KO !", {
            dinosSaved: 3,
            perfect: s.hp === s.maxHp
          });
        }
      }
    },

    draw(ctx, s) {
      const geom = getDojoGeom(s.W, s.H, s.safeTop);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#1c130b");
      bg.addColorStop(0.65, "#23192d");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Sol du dojo & zones de frappe gauche / droite
      ctx.fillStyle = "rgba(247, 201, 36, 0.08)";
      ctx.fillRect(geom.cx - s.strikeRange, geom.floorY - 64, s.strikeRange * 2, 64);

      ctx.strokeStyle = "#f7c924";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(16, geom.floorY);
      ctx.lineTo(s.W - 16, geom.floorY);
      ctx.stroke();

      // Marques de portée gauche / droite
      for (const side of [-1, 1]) {
        const zx = geom.cx + side * s.strikeRange;
        const ready = s.enemies.some((e) => e.dir === side && Math.abs(e.x - geom.cx) <= s.strikeRange);
        ctx.strokeStyle = ready ? "#4ade80" : "rgba(247, 201, 36, 0.55)";
        ctx.lineWidth = ready ? 4 : 2;
        ctx.beginPath();
        ctx.moveTo(zx, geom.floorY - 56);
        ctx.lineTo(zx, geom.floorY + 6);
        ctx.stroke();
      }

      // Maître JCLCN au centre
      const mx = geom.cx + s.dashX;
      const my = geom.floorY - 26;
      if (s.strikeAnim > 0) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + s.facing * 68, my - 6);
        ctx.stroke();
      }
      if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
        window.DinoAlienVisuals.drawDino(ctx, mx, my, {
          scale: 0.95,
          color: s.stagger > 0 ? "#94a3b8" : "#f7c924",
          flipX: s.facing < 0,
          mood: s.stagger > 0 ? "panic" : "happy",
          time: s.time
        });
      }
      // Bandeau martial rouge JCLCN
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(mx - 14, my - 46, 28, 6);

      // Ennemis entrants
      for (const e of s.enemies) {
        const ey = geom.floorY - 22;
        const inZone = Math.abs(e.x - geom.cx) <= s.strikeRange;
        ctx.save();
        if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawDino === "function") {
          window.DinoAlienVisuals.drawDino(ctx, e.x, ey, {
            scale: e.elite ? 0.85 : 0.72,
            color: e.col,
            flipX: e.dir > 0,
            time: s.time * 1.4
          });
        }
        ctx.fillStyle = e.col;
        ctx.strokeStyle = inZone ? "#4ade80" : "#ffffff";
        ctx.lineWidth = inZone ? 3 : 2;
        ctx.beginPath();
        ctx.arc(e.x, ey, e.elite ? 19 : 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (e.hp > 1) {
          ctx.font = "800 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("🛡️", e.x, ey - 28);
        }
        ctx.restore();
      }

      // Ennemis éjectés KO
      for (const f of s.flying) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life / 0.55);
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.fillStyle = f.col;
        ctx.fillRect(-12, -12, 24, 24);
        ctx.restore();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Indications tactiles gauche / droite
      ctx.fillStyle = "rgba(255, 255, 255, 0.36)";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("◀ TAP GAUCHE", s.W * 0.25, geom.floorY + 34);
      ctx.fillText("TAP DROITE ▶", s.W * 0.75, geom.floorY + 34);

      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.28})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#fde047";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🥋 KO ${s.ko}/${s.targetKO}  🔥x${s.combo}`, 18, geom.topY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fca5a5" : "#4ade80";
      ctx.fillText(`PV ${"❤️".repeat(Math.max(0, s.hp))}`, s.W - 18, geom.topY + 12);
    }
  });
})();
