// Jardin des Lucioles (Jeu taggé "pause", SANS timer et SANS ressource)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PETAL_COLORS = ["#f472b6", "#c084fc", "#38bdf8", "#fbbf24", "#fb7185", "#34d399"];
  const CHIME = [329.63, 392.0, 440.0, 523.25, 587.33, 659.25];

  window.DinoAlienGames.register("jardin_lucioles", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const ffCount = Math.max(10, Math.min(40, Math.floor(Number(p.fireflyCount) || 24)));
      const flCount = Math.max(4, Math.min(12, Math.floor(Number(p.flowerCount) || 7)));

      const fireflies = [];
      for (let i = 0; i < ffCount; i++) {
        fireflies.push({
          x: Math.random() * W,
          y: 90 + Math.random() * Math.max(120, H - 180),
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          phase: Math.random() * Math.PI * 2,
          size: 3 + Math.random() * 2.5
        });
      }

      const flowers = [];
      for (let i = 0; i < flCount; i++) {
        flowers.push({
          x: 72 + (W - 144) * ((i + 0.5) / flCount),
          y: H * 0.62 + (i % 2 === 0 ? -36 : 36),
          bloom: 0.15,
          bloomedOnce: false,
          color: PETAL_COLORS[i % PETAL_COLORS.length],
          note: CHIME[i % CHIME.length]
        });
      }

      const dinos = [
        { x: W * 0.28, y: H * 0.78, hop: 0, color: "#4ade80", flipX: false },
        { x: W * 0.72, y: H * 0.78, hop: 0, color: "#38bdf8", flipX: true }
      ];

      return {
        W, H,
        fireflies,
        flowers,
        dinos,
        breezes: [],
        bloomedCount: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      for (const ff of s.fireflies) {
        ff.x = Math.max(16, Math.min(Math.max(16, W - 16), ff.x * sx));
        ff.y = Math.max(Math.max(88, (Number(s.safeTop) || 84) + 10), Math.min(Math.max(88, H - 46), ff.y * sy));
      }
      for (const fl of s.flowers) {
        fl.x = Math.max(48, Math.min(Math.max(48, W - 48), fl.x * sx));
        fl.y = Math.max(120, Math.min(Math.max(120, H - 72), fl.y * sy));
      }
      for (const d of s.dinos) {
        d.x = Math.max(54, Math.min(Math.max(54, W - 54), d.x * sx));
        d.y = Math.max(120, Math.min(Math.max(120, H - 54), d.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;

      if (input.justDown) {
        s.breezes.push({ x: input.x, y: input.y, r: 10, a: 0.85 });
        for (const ff of s.fireflies) {
          const dx = ff.x - input.x;
          const dy = ff.y - input.y;
          const d = Math.hypot(dx, dy) || 1;
          if (d < 160) {
            const push = (1 - d / 160) * 180;
            ff.vx += (dx / d) * push - (dy / d) * 60;
            ff.vy += (dy / d) * push + (dx / d) * 60;
          }
        }
        if (api.audio && typeof api.audio.playNote === "function") {
          api.audio.playNote(523.25, 0.14, "sine");
        }
      }

      for (let i = s.breezes.length - 1; i >= 0; i--) {
        const b = s.breezes[i];
        b.r += 150 * dt;
        b.a -= 1.1 * dt;
        if (b.a <= 0) s.breezes.splice(i, 1);
      }

      for (const ff of s.fireflies) {
        const dx = input.x - ff.x;
        const dy = input.y - ff.y;
        const dist = Math.hypot(dx, dy) || 1;
        const pull = input.down ? 240 : 95;
        if (dist > 22) {
          ff.vx += (dx / dist) * pull * dt;
          ff.vy += (dy / dist) * pull * dt;
        }
        ff.vx += Math.cos(s.time * 2.1 + ff.phase) * 42 * dt;
        ff.vy += Math.sin(s.time * 1.9 + ff.phase) * 42 * dt;
        ff.vx *= Math.pow(0.32, dt);
        ff.vy *= Math.pow(0.32, dt);
        ff.x = Math.max(16, Math.min(s.W - 16, ff.x + ff.vx * dt));
        ff.y = Math.max(Math.max(88, (Number(s.safeTop) || 84) + 10), Math.min(s.H - 46, ff.y + ff.vy * dt));
      }

      for (const fl of s.flowers) {
        let near = 0;
        for (const ff of s.fireflies) {
          if (Math.hypot(ff.x - fl.x, ff.y - fl.y) < 58) near += 1;
        }
        if (near > 0) {
          const prev = fl.bloom;
          fl.bloom = Math.min(1, fl.bloom + dt * (0.45 + near * 0.15));
          if (prev < 0.92 && fl.bloom >= 0.92) {
            s.bloomedCount += 1;
            fl.bloomedOnce = true;
            for (const d of s.dinos) d.hop = 1;
            if (api.audio && typeof api.audio.playNote === "function") {
              api.audio.playNote(fl.note, 0.3, "triangle");
            } else if (api.audio) {
              api.audio.playCoin();
            }
          }
        } else {
          fl.bloom = Math.max(0.15, fl.bloom - dt * 0.08);
        }
      }

      for (const d of s.dinos) {
        d.hop = Math.max(0, d.hop - dt * 2.4);
      }
    },
    draw(ctx, s) {
      const grad = ctx.createLinearGradient(0, 0, 0, s.H);
      grad.addColorStop(0, "#0b132b");
      grad.addColorStop(0.55, "#12263a");
      grad.addColorStop(1, "#0f2e24");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s.W, s.H);

      // Colline douce
      ctx.fillStyle = "#134e4a";
      ctx.beginPath();
      ctx.ellipse(s.W * 0.5, s.H * 0.92, s.W * 0.72, s.H * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();

      // Ondes de brise
      for (const b of s.breezes) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, b.a);
        ctx.strokeStyle = "#bef264";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Fleurs nocturnes
      for (const fl of s.flowers) {
        ctx.strokeStyle = "#22c55e";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(fl.x, fl.y + 34);
        ctx.lineTo(fl.x, fl.y);
        ctx.stroke();

        const petals = 6;
        const rad = 8 + fl.bloom * 15;
        ctx.save();
        ctx.translate(fl.x, fl.y);
        for (let i = 0; i < petals; i++) {
          const a = (i / petals) * Math.PI * 2 + s.time * 0.25;
          ctx.fillStyle = fl.color;
          ctx.globalAlpha = 0.45 + fl.bloom * 0.55;
          ctx.beginPath();
          ctx.ellipse(Math.cos(a) * rad * 0.55, Math.sin(a) * rad * 0.55, rad * 0.5, rad * 0.28, a, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(0, 0, 4 + fl.bloom * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Dinos qui profitent de la clairière
      if (window.DinoAlienVisuals) {
        for (const d of s.dinos) {
          const jumpY = Math.sin(d.hop * Math.PI) * 22;
          window.DinoAlienVisuals.drawDino(ctx, d.x, d.y - jumpY, { scale: 0.78, color: d.color, mood: "happy", flipX: d.flipX, time: s.time });
        }
      }

      // Lucioles
      for (const ff of s.fireflies) {
        const glow = 0.5 + 0.5 * Math.sin(s.time * 5 + ff.phase);
        ctx.save();
        ctx.globalAlpha = 0.28 + glow * 0.32;
        ctx.fillStyle = "#d9f99d";
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, ff.size * 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.95;
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, ff.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = "#d9f99d";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🪷 Jardin des Lucioles (sans chrono) • " + s.bloomedCount + " éclosions — Touche -> pour repartir", 18, s.H - 22);
    }
  });
})();
