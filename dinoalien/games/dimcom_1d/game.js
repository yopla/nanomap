// DimCom 1D — Rempart Dino (games/dimcom_1d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  window.DinoAlienGames.register("dimcom_1d", {
    init(env) {
      const p = env.params || {};
      return {
        W: env.W || 600,
        H: env.H || 600,
        px: (env.W || 600) * 0.16,
        shields: Math.max(1, Math.floor(Number(p.initialShields) || 3)),
        maxShields: Math.max(1, Math.floor(Number(p.initialShields) || 3)),
        score: 0,
        targetScore: Math.max(30, Number(p.targetScore) || 90),
        enemySpeedMult: Number(p.enemySpeedMult) || 1.0,
        explosionMaxW: Number(p.explosionMaxWidth) || 62,
        shot: null,
        enemies: [],
        explosions: [],
        spawnT: 0.4,
        time: 0,
        dinosSaved: 0
      };
    },
    resize(s, W, H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      s.W = W;
      s.H = H;
      s.px = Math.max(48, Math.min(Math.max(48, W - 48), s.px * sx));
      if (s.shot) s.shot.x = Math.min(W - 24, s.shot.x * sx);
      for (const en of s.enemies) en.x *= sx;
      for (const ex of s.explosions) ex.x *= sx;
    },
    update(dt, s, input, api) {
      s.time += dt;
      // Déplacement sur l'axe 1D (gauche/droite ou glissement)
      if (input.down && Math.abs(input.dx) > 1.5) {
        s.px = Math.max(48, Math.min(s.W - 48, input.x));
      }
      if (input.keys.left) s.px = Math.max(48, s.px - 240 * dt);
      if (input.keys.right) s.px = Math.min(s.W - 48, s.px + 240 * dt);

      // Tap / Action / Clic droit : tire puis détone
      if (input.justDown || input.justRightDown || input.justKeys.action) {
        if (!s.shot) {
          s.shot = { x: s.px + 24, vx: 340 };
          api.audio.playTick();
        } else {
          s.explosions.push({ x: s.shot.x, r: 12, maxR: s.explosionMaxW, life: 0.5, maxLife: 0.5, chain: 1 });
          s.shot = null;
          api.audio.playBoom();
        }
      }

      if (s.shot) {
        s.shot.x += s.shot.vx * dt;
        if (s.shot.x > s.W - 24) s.shot = null;
      }

      s.spawnT -= dt;
      if (s.spawnT <= 0) {
        s.spawnT = Math.max(0.55, 1.35 / s.enemySpeedMult);
        s.enemies.push({ x: s.W + 25, vx: -(105 + Math.random() * 65) * s.enemySpeedMult, r: 18 });
      }

      for (let i = s.explosions.length - 1; i >= 0; i--) {
        const ex = s.explosions[i];
        ex.life -= dt;
        const p = 1 - ex.life / ex.maxLife;
        ex.r = ex.maxR * Math.sin(Math.min(1, p) * Math.PI);
        if (ex.life <= 0) s.explosions.splice(i, 1);
      }

      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i];
        en.x += en.vx * dt;

        // Touche une explosion -> chaîne !
        let blasted = false;
        for (const ex of s.explosions) {
          if (Math.abs(en.x - ex.x) <= ex.r + en.r) {
            const pts = 10 * ex.chain;
            s.score += pts;
            s.dinosSaved += 1;
            api.addScore(pts);
            api.saveDino(1);
            s.explosions.push({ x: en.x, r: 14, maxR: s.explosionMaxW * 1.12, life: 0.52, maxLife: 0.52, chain: Math.min(4, ex.chain + 1) });
            s.enemies.splice(i, 1);
            api.audio.playCoin();
            blasted = true;
            break;
          }
        }
        if (blasted) continue;

        if (en.x <= 46) {
          s.enemies.splice(i, 1);
          s.shields -= 1;
          api.audio.playFail();
          if (s.shields <= 0) {
            api.fail("Boucliers détruits !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      api.setProgress(Math.min(1, s.score / s.targetScore));
      if (s.score >= s.targetScore) {
        api.win("Ligne sécurisée !", { score: s.score, dinosSaved: s.dinosSaved, perfect: s.shields === s.maxShields });
      }
    },
    draw(ctx, s) {
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const hudY = Math.round(safeTop + 22);
      const cy = Math.max(hudY + 64, s.H * 0.54);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#081226");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Ligne de combat 1D
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(28, cy);
      ctx.lineTo(s.W - 20, cy);
      ctx.stroke();

      // Nid de dinos à protéger à gauche
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, 42, cy - 26, { scale: 0.85, time: s.time });
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, cy - 22, { scale: 0.9, time: s.time });
      }

      if (s.shot) {
        ctx.fillStyle = "#67e8f9";
        ctx.beginPath();
        ctx.arc(s.shot.x, cy, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const ex of s.explosions) {
        ctx.save();
        ctx.globalAlpha = Math.max(0.15, ex.life / ex.maxLife);
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(ex.x, cy, Math.max(4, ex.r), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      for (const en of s.enemies) {
        ctx.fillStyle = "#fb7185";
        ctx.beginPath();
        ctx.arc(en.x, cy, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("⭐ " + s.score + "/" + s.targetScore + "   🛡️".repeat(s.shields), 24, hudY);
    }
  });
})();
