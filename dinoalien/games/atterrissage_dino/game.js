// Atterrisseur Caverne — Alunissage Dino (games/atterrissage_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function buildLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108) + 46;
    const playH = Math.max(220, H - top - 24);
    const padW = Math.max(66, Math.min(96, W * 0.2));
    const ledgeW = Math.max(76, Math.min(130, W * 0.24));

    const pads = [
      { x: Math.max(18, W * 0.16 - padW * 0.5), y: H - 36, w: padW, h: 12, done: false },
      { x: W * 0.52 - padW * 0.5, y: Math.round(top + playH * 0.58), w: padW, h: 12, done: false },
      { x: Math.min(W - padW - 18, W * 0.84 - padW * 0.5), y: Math.round(top + playH * 0.30), w: padW, h: 12, done: false }
    ];

    const ledges = [
      { x: Math.max(18, W * 0.31 - ledgeW * 0.5), y: Math.round(top + playH * 0.38), w: ledgeW, h: 16 },
      { x: Math.min(W - ledgeW - 18, W * 0.72 - ledgeW * 0.5), y: Math.round(top + playH * 0.74), w: ledgeW, h: 16 }
    ];

    return { pads, ledges, top };
  }

  window.DinoAlienGames.register("atterrissage_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const layout = buildLayout(W, H, safeTop);
      const maxLives = Math.max(1, Math.floor(Number(p.initialLives) || 3));
      return {
        W, H, safeTop,
        px: Math.max(36, W * 0.18),
        py: layout.top + 32,
        vx: 0,
        vy: 0,
        thrustOn: false,
        fuel: 100,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        padsDone: 0,
        targetPads: Math.max(2, Math.floor(Number(p.targetPads) || 3)),
        gravity: Number(p.gravity) || 145,
        thrustPower: Number(p.thrustPower) || 325,
        safeLandingVy: Number(p.safeLandingVy) || 135,
        pads: layout.pads,
        ledges: layout.ledges,
        sparks: [],
        invulnT: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const doneFlags = s.pads.map((pd) => pd.done);
      const layout = buildLayout(W, H, safeTop);
      for (let i = 0; i < layout.pads.length; i++) {
        layout.pads[i].done = Boolean(doneFlags[i]);
      }
      s.W = W;
      s.H = H;
      s.pads = layout.pads;
      s.ledges = layout.ledges;
      s.px = Math.max(20, Math.min(W - 20, s.px * sx));
      s.py = Math.max(layout.top + 16, Math.min(H - 22, s.py * sy));
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const topBound = safeTop + 46;
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      const wantThrust = Boolean(input.down || input.keys.up || input.keys.action);
      s.thrustOn = wantThrust && s.fuel > 0.5;
      if (s.thrustOn && (input.justDown || input.justKeys.up || input.justKeys.action) && api.audio) {
        api.audio.playTick();
      }

      s.vy += s.gravity * dt;
      if (s.thrustOn) {
        s.vy -= s.thrustPower * dt;
        s.fuel = Math.max(0, s.fuel - 13 * dt);
        if (Math.random() < 0.7) {
          s.sparks.push({
            x: s.px + (Math.random() - 0.5) * 10,
            y: s.py + 16,
            vx: (Math.random() - 0.5) * 40,
            vy: 90 + Math.random() * 60,
            life: 0.25,
            col: "#fb923c"
          });
        }
      } else {
        s.fuel = Math.min(100, s.fuel + 7 * dt);
      }

      if (input.keys.left) s.vx -= 230 * dt;
      if (input.keys.right) s.vx += 230 * dt;
      if (input.down) {
        const ax = Math.max(-220, Math.min(220, (input.x - s.px) * 3.0));
        s.vx += ax * dt;
      }

      s.vx *= Math.pow(0.45, dt);
      s.vy *= Math.pow(0.85, dt);
      s.px = Math.max(20, Math.min(s.W - 20, s.px + s.vx * dt));
      s.py += s.vy * dt;

      if (s.py < topBound + 16) {
        s.py = topBound + 16;
        if (s.vy < 0) s.vy = 0;
      }

      const r = 15;
      // Plateformes d'atterrissage
      for (const pd of s.pads) {
        if (s.px + r > pd.x && s.px - r < pd.x + pd.w && s.py + r >= pd.y && s.py - r < pd.y + pd.h) {
          if (s.vy <= s.safeLandingVy && s.vy >= -25) {
            s.py = pd.y - r;
            s.vy = 0;
            s.vx *= 0.75;
            s.fuel = 100;
            if (!pd.done) {
              pd.done = true;
              s.padsDone += 1;
              s.dinosSaved += 1;
              s.score += 120;
              api.addScore(120);
              api.saveDino(1);
              api.setProgress(s.padsDone / s.targetPads);
              if (api.audio) api.audio.playCoin();
              if (s.padsDone >= s.targetPads) {
                const bonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 6) + s.lives * 25;
                s.score += bonus;
                api.addScore(bonus);
                s.ended = true;
                api.win("Alunissage parfait !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved,
                  perfect: s.lives === s.maxLives
                });
                return;
              }
            }
          } else if (s.vy > s.safeLandingVy) {
            s.py = pd.y - r - 2;
            s.vy = -120;
            if (s.invulnT <= 0) {
              s.lives -= 1;
              s.invulnT = 1.0;
              if (api.audio) api.audio.playBoom();
              if (s.lives <= 0) {
                s.ended = true;
                api.fail("Impact trop brutal !", { score: s.score, dinosSaved: s.dinosSaved });
                return;
              }
            }
          }
        }
      }

      // Corniches rocheuses
      for (const ld of s.ledges) {
        if (s.px + r > ld.x && s.px - r < ld.x + ld.w && s.py + r > ld.y && s.py - r < ld.y + ld.h) {
          if (s.vy > 0 && s.py < ld.y + 6) {
            if (s.vy > s.safeLandingVy * 1.25 && s.invulnT <= 0) {
              s.lives -= 1;
              s.invulnT = 0.9;
              if (api.audio) api.audio.playBoom();
              if (s.lives <= 0) {
                s.ended = true;
                api.fail("Crash sur la corniche !", { score: s.score, dinosSaved: s.dinosSaved });
                return;
              }
            }
            s.py = ld.y - r;
            s.vy = 0;
            s.vx *= 0.8;
            s.fuel = Math.min(100, s.fuel + 22 * dt);
          } else {
            s.vy *= -0.5;
            if (s.py > ld.y + ld.h * 0.5) s.py = ld.y + ld.h + r;
          }
        }
      }

      // Sol rocheux bas
      if (s.py > s.H - r) {
        if (s.vy > s.safeLandingVy * 1.25 && s.invulnT <= 0) {
          s.lives -= 1;
          s.invulnT = 0.9;
          if (api.audio) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Écrasé dans la caverne !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
        s.py = s.H - r;
        s.vy = Math.min(0, -s.vy * 0.35);
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(safeTop + 22);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#0a1120");
      g.addColorStop(1, "#172542");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Ligne plafond de caverne sous safeTop
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, safeTop + 34, s.W, 8);

      // Corniches rocheuses
      for (const ld of s.ledges) {
        ctx.fillStyle = "#334155";
        ctx.strokeStyle = "#64748b";
        ctx.lineWidth = 2;
        ctx.fillRect(ld.x, ld.y, ld.w, ld.h);
        ctx.strokeRect(ld.x, ld.y, ld.w, ld.h);
      }

      // Plateformes + Dinos
      for (const pd of s.pads) {
        ctx.fillStyle = pd.done ? "#4ade80" : "#fde047";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.fillRect(pd.x, pd.y, pd.w, pd.h);
        ctx.strokeRect(pd.x, pd.y, pd.w, pd.h);
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, pd.x + pd.w * 0.78, pd.y - 14, {
            scale: 0.45,
            mood: pd.done ? "happy" : "normal",
            flipX: true,
            time: s.time
          });
        }
      }

      // Flammes rétrofusées
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / 0.25);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Vaisseau atterrisseur + Alien
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.px - 14, s.py + 12);
      ctx.lineTo(s.px - 18, s.py + 18);
      ctx.moveTo(s.px + 14, s.py + 12);
      ctx.lineTo(s.px + 18, s.py + 18);
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py - 2, { scale: 0.65, time: s.time });
      }
      ctx.restore();

      // HUD sous safeTop + jauge carburant & Vy
      const vyOk = s.vy <= s.safeLandingVy;
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🛬 " + s.padsDone + "/" + s.targetPads + "  " + "🛡️".repeat(Math.max(0, s.lives)), 18, hudY);

      ctx.fillStyle = vyOk ? "#4ade80" : "#fb7185";
      ctx.fillText("Vy:" + Math.round(s.vy), Math.min(s.W - 150, 175), hudY);

      const barW = 74;
      const barX = s.W - barW - 18;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(barX, hudY - 12, barW, 11);
      ctx.fillStyle = s.fuel > 25 ? "#38bdf8" : "#f97316";
      ctx.fillRect(barX, hudY - 12, barW * (s.fuel / 100), 11);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(barX, hudY - 12, barW, 11);
    }
  });
})();
