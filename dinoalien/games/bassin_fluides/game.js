// Bassin de Fluides — Oasis des Dinos (Jeu taggé "pause", SANS timer de fin)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  window.DinoAlienGames.register("bassin_fluides", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const count = Math.max(2, Math.min(8, Math.floor(Number(p.dinoCount) || 4)));
      const dinos = [];
      for (let i = 0; i < count; i++) {
        dinos.push({
          x: 110 + (W - 220) * (i / Math.max(1, count - 1)),
          y: H * 0.48 + (i % 2 === 0 ? -45 : 45),
          vx: 0,
          vy: 0,
          color: i % 2 === 0 ? "#38bdf8" : "#6ee7b7"
        });
      }
      return {
        W, H,
        dinos,
        ripples: [],
        treats: [],
        fedCount: 0,
        damping: Number(p.waterDamping) || 0.96,
        glow: Number(p.glowIntensity) || 1.0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      for (const d of s.dinos) {
        d.x = Math.max(46, Math.min(Math.max(46, W - 46), d.x * sx));
        d.y = Math.max(96, Math.min(Math.max(96, H - 46), d.y * sy));
      }
      for (const tr of s.treats) {
        tr.x = Math.max(24, Math.min(Math.max(24, W - 24), tr.x * sx));
        tr.y = Math.max(80, Math.min(Math.max(80, H - 24), tr.y * sy));
      }
      for (const rp of s.ripples) {
        rp.x *= sx;
        rp.y *= sy;
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (input.justDown || (input.down && Math.random() < 0.22)) {
        s.ripples.push({ x: input.x, y: input.y, r: 8, a: 0.9 });
        if (input.justDown) {
          s.treats.push({ x: input.x, y: input.y, r: 8 });
          api.audio.playCoin();
        }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 110 * dt;
        rp.a -= 0.7 * dt;
        if (rp.a <= 0) s.ripples.splice(i, 1);
      }

      for (const d of s.dinos) {
        // Attiré vers la friandise ou onde la plus proche
        let target = s.treats[0] || null;
        if (target) {
          const dx = target.x - d.x;
          const dy = target.y - d.y;
          const dist = Math.hypot(dx, dy) || 1;
          d.vx += (dx / dist) * 140 * dt;
          d.vy += (dy / dist) * 140 * dt;
          if (dist < 26) {
            s.treats.shift();
            s.fedCount += 1;
          }
        } else {
          d.vx += Math.cos(s.time + d.y * 0.02) * 28 * dt;
          d.vy += Math.sin(s.time * 0.9 + d.x * 0.02) * 28 * dt;
        }
        d.vx *= Math.pow(0.55, dt);
        d.vy *= Math.pow(0.55, dt);
        d.x = Math.max(46, Math.min(s.W - 46, d.x + d.vx * dt));
        d.y = Math.max(96, Math.min(s.H - 46, d.y + d.vy * dt));
      }
    },
    draw(ctx, s) {
      const grad = ctx.createLinearGradient(0, 0, 0, s.H);
      grad.addColorStop(0, "#042f2e");
      grad.addColorStop(1, "#0f172a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s.W, s.H);

      for (const rp of s.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.a * s.glow);
        ctx.strokeStyle = "#5eead4";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      for (const tr of s.treats) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, tr.r + Math.sin(s.time * 6) * 2, 0, Math.PI * 2);
        ctx.fill();
      }

      if (window.DinoAlienVisuals) {
        const alienY = Math.max(108, Math.round((Number(s.safeTop) || 84) + 30));
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W * 0.5, alienY, { scale: 0.72, time: s.time });
        for (const d of s.dinos) {
          window.DinoAlienVisuals.drawDino(ctx, d.x, d.y, { scale: 0.78, color: d.color, mood: "happy", time: s.time });
        }
      }

      ctx.fillStyle = "#99f6e4";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🌿 Pause Zen (sans chrono) • ✨ " + s.fedCount + " friandises — Touche -> pour repartir", 20, s.H - 22);
    }
  });
})();
