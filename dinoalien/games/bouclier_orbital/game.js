// Bouclier Orbital — Garde 360° (games/bouclier_orbital/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 440;
  const VH = 440;
  const CX = VW * 0.5;
  const CY = VH * 0.5;
  const CORE_R = 28;
  const SHIELD_R = 68;
  const ARC_HALF = 0.62;
  const NOTES = [329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - topY - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { safeTop, hudY, topY, scale, ox, oy };
  }

  function normAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function spawnProjectile(s) {
    const a = Math.random() * Math.PI * 2;
    const spawnR = 235;
    const x = CX + Math.cos(a) * spawnR;
    const y = CY + Math.sin(a) * spawnR;
    const fast = Math.random() < 0.25 && s.deflected >= 4;
    const spd = (fast ? 185 : 132) + Math.min(48, s.deflected * 1.6);
    s.projectiles.push({
      x, y,
      vx: -Math.cos(a) * spd,
      vy: -Math.sin(a) * spd,
      r: fast ? 7 : 9,
      col: fast ? "#facc15" : "#fb7185",
      deflected: false,
      life: 4.5
    });
  }

  function spawnSparks(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 145;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.4,
        maxLife: 0.4,
        col
      });
    }
  }

  window.DinoAlienGames.register("bouclier_orbital", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetDeflect = Math.max(8, Math.floor(Number(p.targetDeflect) || 25));
      const maxHp = Math.max(1, Math.floor(Number(p.maxHp) || 3));

      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        shieldAngle: -Math.PI * 0.5,
        targetAngle: null,
        shieldFlash: 0,
        hitFlash: 0,
        hp: maxHp,
        maxHp,
        deflected: 0,
        targetDeflect,
        spawnTimer: 0.45,
        projectiles: [],
        particles: [],
        dinosSaved: 0,
        time: 0,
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
      s.shieldFlash = Math.max(0, s.shieldFlash - dt * 3.5);
      s.hitFlash = Math.max(0, s.hitFlash - dt * 2.5);

      const lay = getLayout(s, api);
      const vxPtr = (input.x - lay.ox) / lay.scale;
      const vyPtr = (input.y - lay.oy) / lay.scale;

      // Contrôle pointeur & clavier
      let keyDir = 0;
      if (input.keys && input.keys.left) keyDir -= 1;
      if (input.keys && input.keys.right) keyDir += 1;

      if (keyDir !== 0) {
        s.targetAngle = null;
        s.shieldAngle = normAngle(s.shieldAngle + keyDir * 5.0 * dt);
      } else if (input.down || input.justDown || Math.hypot(input.dx || 0, input.dy || 0) > 0.4) {
        const dx = vxPtr - CX;
        const dy = vyPtr - CY;
        if (Math.hypot(dx, dy) > 8) {
          s.targetAngle = Math.atan2(dy, dx);
        }
      }

      if (s.targetAngle !== null) {
        const diff = normAngle(s.targetAngle - s.shieldAngle);
        const maxStep = 18 * dt;
        if (Math.abs(diff) <= maxStep) {
          s.shieldAngle = s.targetAngle;
        } else {
          s.shieldAngle = normAngle(s.shieldAngle + Math.sign(diff) * maxStep);
        }
      }

      // Apparition des projectiles
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnProjectile(s);
        const interval = Math.max(0.56, 0.96 - s.deflected * 0.015);
        s.spawnTimer = interval;
      }

      // Mise à jour des projectiles
      for (let i = s.projectiles.length - 1; i >= 0; i--) {
        const pr = s.projectiles[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;

        const dx = pr.x - CX;
        const dy = pr.y - CY;
        const dist = Math.hypot(dx, dy);

        if (!pr.deflected) {
          const ang = Math.atan2(dy, dx);
          const angDiff = Math.abs(normAngle(ang - s.shieldAngle));
          if (dist >= SHIELD_R - 11 && dist <= SHIELD_R + 12 && angDiff <= ARC_HALF + 0.14) {
            pr.deflected = true;
            const outSpd = 320;
            pr.vx = Math.cos(ang) * outSpd;
            pr.vy = Math.sin(ang) * outSpd;
            pr.col = "#38bdf8";
            pr.life = 1.0;

            s.deflected += 1;
            s.shieldFlash = 1;
            spawnSparks(s, pr.x, pr.y, "#38bdf8", 10);
            if (api && api.addScore) api.addScore(25);
            if (s.deflected % 5 === 0) {
              s.dinosSaved += 1;
              if (api && api.saveDino) api.saveDino(1);
            }
            if (api && api.audio && api.audio.playNote) {
              api.audio.playNote(NOTES[s.deflected % NOTES.length], 0.11, "triangle");
            }
            if (s.deflected >= s.targetDeflect) {
              s.done = true;
              if (api && api.setProgress) api.setProgress(1);
              if (api && api.addScore) api.addScore(150 + s.hp * 40);
              if (api && api.audio && api.audio.playWin) api.audio.playWin();
              if (api && api.win) {
                api.win("25 projectiles renvoyés !", {
                  dinosSaved: s.dinosSaved,
                  perfect: s.hp === s.maxHp,
                  stars: s.hp === s.maxHp ? 10 : 8
                });
              }
              return;
            }
            continue;
          }

          if (dist <= CORE_R + pr.r) {
            s.projectiles.splice(i, 1);
            s.hp -= 1;
            s.hitFlash = 1;
            spawnSparks(s, pr.x, pr.y, "#ef4444", 16);
            if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
            if (s.hp <= 0) {
              s.done = true;
              if (api && api.audio && api.audio.playFail) api.audio.playFail();
              if (api && api.fail) {
                api.fail("L'œuf dino a été détruit !", { deflected: s.deflected, dinosSaved: s.dinosSaved });
              }
              return;
            }
            continue;
          }
        }

        if (pr.life <= 0 || dist > 280) {
          s.projectiles.splice(i, 1);
        }
      }

      // Particules
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.deflected / s.targetDeflect)));
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 24, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#1c102b");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "rgba(10, 14, 30, 0.85)";
      ctx.fillRect(0, 0, VW, VH);

      // Cercles radar
      ctx.strokeStyle = "rgba(244, 63, 94, 0.16)";
      ctx.lineWidth = 1.2;
      for (const r of [SHIELD_R, 125, 185]) {
        ctx.beginPath();
        ctx.arc(CX, CY, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Flash rouge si impact
      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.28})`;
        ctx.fillRect(0, 0, VW, VH);
      }

      // Œuf / Noyau Dino central
      ctx.save();
      ctx.translate(CX, CY);
      ctx.fillStyle = s.hitFlash > 0.2 ? "#ef4444" : "#10b981";
      ctx.strokeStyle = "#ecfdf5";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, CORE_R * 0.84, CORE_R * 1.05, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Taches œuf
      ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
      ctx.beginPath();
      ctx.arc(-7, -8, 5, 0, Math.PI * 2);
      ctx.arc(8, 5, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Bouclier en arc orbital
      ctx.save();
      ctx.strokeStyle = s.shieldFlash > 0 ? "#fde047" : "#38bdf8";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(CX, CY, SHIELD_R, s.shieldAngle - ARC_HALF, s.shieldAngle + ARC_HALF);
      ctx.stroke();

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CX, CY, SHIELD_R, s.shieldAngle - ARC_HALF * 0.85, s.shieldAngle + ARC_HALF * 0.85);
      ctx.stroke();
      ctx.restore();

      // Projectiles
      for (const pr of s.projectiles) {
        ctx.fillStyle = pr.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = "rgba(244, 63, 94, 0.45)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      ctx.fillStyle = "#ffe4e6";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🛡️ Renvoyés ${s.deflected}/${s.targetDeflect}`, 18, lay.hudY);
      ctx.textAlign = "right";
      let hearts = "";
      for (let i = 0; i < s.maxHp; i++) hearts += i < s.hp ? "❤️" : "🖤";
      ctx.fillText(hearts, s.W - 18, lay.hudY);
    }
  });
})();
