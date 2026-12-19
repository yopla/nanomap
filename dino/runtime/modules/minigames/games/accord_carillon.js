// Anneaux-Carillons — Ciel Chanteur (games/accord_carillon/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
  const RING_COLORS = ["#6ee7ff", "#7bf1a8", "#f9a8d4", "#ffd166", "#c084fc", "#38e0d1"];

  function buildStars() {
    const stars = [];
    for (let i = 0; i < 48; i++) {
      stars.push({
        x: ((i * 137 + 19) % 100) / 100,
        y: ((i * 73 + 11) % 100) / 100,
        r: 1.1 + (i % 3) * 0.75,
        spd: 20 + (i % 5) * 14,
        phase: i * 0.7
      });
    }
    return stars;
  }

  function spawnRing(s, safeTop) {
    const padX = Math.min(72, Math.max(46, s.W * 0.14));
    const spanX = Math.max(40, s.W - padX * 2);
    s.rings.push({
      x: padX + Math.random() * spanX,
      y: safeTop + 18,
      r: 30,
      vy: s.ringSpeed + Math.min(55, s.ringsDone * 7),
      col: RING_COLORS[s.ringsDone % RING_COLORS.length],
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnComet(s, safeTop) {
    const padX = Math.min(44, s.W * 0.1);
    const spanX = Math.max(40, s.W - padX * 2);
    s.comets.push({
      x: padX + Math.random() * spanX,
      y: safeTop + 12,
      vx: (Math.random() - 0.5) * 58,
      vy: s.cometSpeed + Math.random() * 55,
      r: 14,
      rot: Math.random() * Math.PI * 2
    });
  }

  window.DinoAlienGames.register("accord_carillon", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const maxLives = Math.max(1, Math.floor(Number(p.initialLives) || 3));
      return {
        W, H, safeTop,
        px: W * 0.5,
        py: Math.max(safeTop + 72, H * 0.76),
        tx: W * 0.5,
        ty: Math.max(safeTop + 72, H * 0.76),
        hasTarget: false,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        ringsDone: 0,
        targetRings: Math.max(3, Math.floor(Number(p.targetRings) || 6)),
        ringSpeed: Number(p.ringSpeed) || 115,
        cometSpeed: Number(p.cometSpeed) || 155,
        rings: [],
        comets: [],
        sparks: [],
        stars: buildStars(),
        spawnRingT: 0.25,
        spawnCometT: 1.05,
        invulnT: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      s.W = W;
      s.H = H;
      s.px = Math.max(28, Math.min(W - 28, s.px * sx));
      s.py = Math.max(safeTop + 46, Math.min(H - 30, s.py * sy));
      s.tx = Math.max(28, Math.min(W - 28, s.tx * sx));
      s.ty = Math.max(safeTop + 46, Math.min(H - 30, s.ty * sy));
      for (const rg of s.rings) {
        rg.x = Math.max(40, Math.min(W - 40, rg.x * sx));
        rg.y = Math.max(safeTop + 16, rg.y * sy);
      }
      for (const cm of s.comets) {
        cm.x = Math.max(24, Math.min(W - 24, cm.x * sx));
        cm.y = Math.max(safeTop + 12, cm.y * sy);
      }
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      const spd = 295;
      let mx = 0;
      let my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      if (input.down) {
        s.tx = input.x;
        s.ty = Math.max(safeTop + 46, input.y);
        s.hasTarget = true;
      }

      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        s.px += (mx / len) * spd * dt;
        s.py += (my / len) * spd * dt;
        s.hasTarget = false;
      } else if (s.hasTarget) {
        const dx = s.tx - s.px;
        const dy = s.ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const step = Math.min(dist, spd * 1.35 * dt);
          s.px += (dx / dist) * step;
          s.py += (dy / dist) * step;
        }
      }

      s.px = Math.max(28, Math.min(s.W - 28, s.px));
      s.py = Math.max(safeTop + 46, Math.min(s.H - 30, s.py));

      for (const st of s.stars) {
        st.y = (st.y + (st.spd * dt) / Math.max(200, s.H)) % 1;
      }

      s.spawnRingT -= dt;
      if (s.spawnRingT <= 0) {
        spawnRing(s, safeTop);
        s.spawnRingT = 1.6;
      }

      s.spawnCometT -= dt;
      if (s.spawnCometT <= 0) {
        spawnComet(s, safeTop);
        s.spawnCometT = 1.28;
      }

      for (let i = s.rings.length - 1; i >= 0; i--) {
        const rg = s.rings[i];
        rg.y += rg.vy * dt;
        if (Math.hypot(s.px - rg.x, s.py - rg.y) <= rg.r + 18) {
          const note = NOTES[s.ringsDone % NOTES.length];
          if (api.audio && typeof api.audio.playNote === "function") {
            api.audio.playNote(note, 0.34, "triangle");
          } else if (api.audio) {
            api.audio.playCoin();
          }
          s.ringsDone += 1;
          s.dinosSaved += 1;
          s.score += 100;
          api.addScore(100);
          api.saveDino(1);
          api.setProgress(s.ringsDone / s.targetRings);
          for (let k = 0; k < 14; k++) {
            const a = (Math.PI * 2 * k) / 14;
            s.sparks.push({ x: rg.x, y: rg.y, vx: Math.cos(a) * 105, vy: Math.sin(a) * 105, life: 0.55, col: rg.col });
          }
          s.rings.splice(i, 1);
          if (s.ringsDone >= s.targetRings) {
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 5);
            if (timeBonus > 0) {
              s.score += timeBonus;
              api.addScore(timeBonus);
            }
            s.ended = true;
            api.win("Mélodie céleste complète !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.lives === s.maxLives
            });
            return;
          }
          continue;
        }
        if (rg.y > s.H + 46) s.rings.splice(i, 1);
      }

      for (let i = s.comets.length - 1; i >= 0; i--) {
        const cm = s.comets[i];
        cm.x += cm.vx * dt;
        cm.y += cm.vy * dt;
        cm.rot += dt * 3.2;
        if (cm.x < 20 || cm.x > s.W - 20) cm.vx *= -1;
        if (s.invulnT <= 0 && Math.hypot(s.px - cm.x, s.py - cm.y) <= cm.r + 16) {
          s.lives -= 1;
          s.invulnT = 1.0;
          if (api.audio) api.audio.playFail();
          for (let k = 0; k < 12; k++) {
            const a = (Math.PI * 2 * k) / 12;
            s.sparks.push({ x: cm.x, y: cm.y, vx: Math.cos(a) * 90, vy: Math.sin(a) * 90, life: 0.45, col: "#fb7185" });
          }
          s.comets.splice(i, 1);
          if (s.lives <= 0) {
            s.ended = true;
            api.fail("Comètes de papier !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
          continue;
        }
        if (cm.y > s.H + 40) s.comets.splice(i, 1);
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

      const gr = ctx.createLinearGradient(0, 0, 0, s.H);
      gr.addColorStop(0, "#151238");
      gr.addColorStop(0.55, "#2b2058");
      gr.addColorStop(1, "#3b2c68");
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, s.W, s.H);

      // Étoiles pastel
      for (const st of s.stars) {
        const sy = safeTop + (st.y * Math.max(120, s.H - safeTop));
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(s.time * 3 + st.phase);
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(st.x * s.W, sy, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Anneaux de verre chantants + mini dino à sauver
      for (const rg of s.rings) {
        const fade = Math.max(0, Math.min(1, (rg.y - safeTop) / 36));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.strokeStyle = rg.col;
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.58, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, rg.x, rg.y - 2, { scale: 0.42, color: rg.col, time: s.time + rg.phase });
        }
        ctx.restore();
      }

      // Comètes de papier
      for (const cm of s.comets) {
        const fade = Math.max(0, Math.min(1, (cm.y - safeTop) / 28));
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(cm.x, cm.y);
        ctx.rotate(cm.rot);
        ctx.fillStyle = "#fb923c";
        ctx.strokeStyle = "#fff8e7";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -cm.r);
        ctx.lineTo(cm.r, 0);
        ctx.lineTo(0, cm.r);
        ctx.lineTo(-cm.r, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Étincelles musicales
      for (const sp of s.sparks) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, sp.life / 0.55);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Alien volant sur petite aile lumineuse
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      ctx.fillStyle = "rgba(167, 139, 250, 0.35)";
      ctx.strokeStyle = "#c4b5fd";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(s.px, s.py + 14, 24, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py - 4, { scale: 0.78, time: s.time });
      }
      ctx.restore();

      ctx.fillStyle = "#ede9fe";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🎐 " + s.ringsDone + "/" + s.targetRings + "   " + "❤️".repeat(Math.max(0, s.lives)) + "   ⭐ " + s.score, 20, hudY);
    }
  });
})();
