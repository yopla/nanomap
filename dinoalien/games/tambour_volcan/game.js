// Tambours du Volcan (Jeu taggé "pause", SANS timer et SANS ressource)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PADS_DEF = [
    { note: 261.63, label: "DO", color: "#ff6a2b" },
    { note: 293.66, label: "RÉ", color: "#fbbf24" },
    { note: 329.63, label: "MI", color: "#34d399" },
    { note: 392.00, label: "SOL", color: "#38bdf8" },
    { note: 440.00, label: "LA", color: "#c084fc" }
  ];

  function layoutPads(W, H, pads) {
    const n = pads.length;
    const marginX = Math.max(46, W * 0.1);
    const spanW = Math.max(120, W - marginX * 2);
    const radius = Math.max(28, Math.min(54, spanW / (n * 2.3)));
    const cy = H * 0.66;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) : 0.5;
      pads[i].x = marginX + spanW * t;
      pads[i].y = cy + Math.sin(t * Math.PI) * -28;
      pads[i].r = radius;
    }
  }

  window.DinoAlienGames.register("tambour_volcan", {
    init(env) {
      const W = env.W || 600;
      const H = env.H || 600;
      const pads = PADS_DEF.map((d) => ({
        x: 0,
        y: 0,
        r: 40,
        note: d.note,
        label: d.label,
        color: d.color,
        pulse: 0
      }));
      layoutPads(W, H, pads);

      const dinos = [
        { rx: 0.25, hop: 0, color: "#4ade80", flipX: false },
        { rx: 0.50, hop: 0, color: "#fbbf24", flipX: false },
        { rx: 0.75, hop: 0, color: "#38bdf8", flipX: true }
      ];

      return {
        W, H,
        pads,
        dinos,
        waves: [],
        notes: [],
        lastPadHit: -1,
        beatCount: 0,
        time: 0
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      layoutPads(W, H, s.pads);
    },
    update(dt, s, input, api) {
      s.time += dt;

      const triggerPad = (idx) => {
        const pad = s.pads[idx];
        if (!pad) return;
        pad.pulse = 1;
        s.beatCount += 1;
        s.waves.push({ x: pad.x, y: pad.y, r: pad.r, maxR: pad.r * 3.2, color: pad.color, a: 0.9 });
        s.notes.push({
          x: pad.x + (Math.random() - 0.5) * 18,
          y: pad.y - pad.r * 0.6,
          vy: -75 - Math.random() * 35,
          vx: (Math.random() - 0.5) * 28,
          glyph: idx % 2 === 0 ? "♪" : "♫",
          color: pad.color,
          life: 1.15
        });
        for (let i = 0; i < s.dinos.length; i++) {
          s.dinos[i].hop = 0.8 + ((idx + i) % 2) * 0.25;
        }
        if (api.audio && typeof api.audio.playNote === "function") {
          api.audio.playNote(pad.note, 0.28, "triangle");
        } else if (api.audio) {
          api.audio.playCoin();
        }
      };

      const findPad = (px, py) => {
        for (let i = 0; i < s.pads.length; i++) {
          const p = s.pads[i];
          if (Math.hypot(p.x - px, p.y - py) <= p.r * 1.15) return i;
        }
        return -1;
      };

      if (input.justDown) {
        const hit = findPad(input.x, input.y);
        if (hit !== -1) {
          s.lastPadHit = hit;
          triggerPad(hit);
        }
      } else if (input.down) {
        const hit = findPad(input.x, input.y);
        if (hit !== -1 && hit !== s.lastPadHit) {
          s.lastPadHit = hit;
          triggerPad(hit);
        } else if (hit === -1) {
          s.lastPadHit = -1;
        }
      } else {
        s.lastPadHit = -1;
      }

      if (input.justKeys.left) triggerPad(0);
      if (input.justKeys.down) triggerPad(1);
      if (input.justKeys.action) triggerPad(2);
      if (input.justKeys.up) triggerPad(3);
      if (input.justKeys.right) triggerPad(4);

      for (const pad of s.pads) {
        pad.pulse = Math.max(0, pad.pulse - dt * 3.2);
      }
      for (const d of s.dinos) {
        d.hop = Math.max(0, d.hop - dt * 3.0);
      }
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.r += 170 * dt;
        w.a -= 1.2 * dt;
        if (w.a <= 0) s.waves.splice(i, 1);
      }
      for (let i = s.notes.length - 1; i >= 0; i--) {
        const n = s.notes[i];
        n.x += n.vx * dt;
        n.y += n.vy * dt;
        n.life -= dt;
        if (n.life <= 0) s.notes.splice(i, 1);
      }
    },
    draw(ctx, s) {
      const grad = ctx.createLinearGradient(0, 0, 0, s.H);
      grad.addColorStop(0, "#24122e");
      grad.addColorStop(0.55, "#3b1837");
      grad.addColorStop(1, "#1c1224");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s.W, s.H);

      // Sol volcanique doux
      ctx.fillStyle = "#2d1a2e";
      ctx.fillRect(0, s.H * 0.44, s.W, s.H * 0.56);

      // Dinos danseurs
      if (window.DinoAlienVisuals) {
        const dinoBaseY = Math.max((Number(s.safeTop) || 84) + 64, s.H * 0.36);
        for (const d of s.dinos) {
          const jump = Math.sin(Math.min(1, d.hop) * Math.PI) * 32;
          window.DinoAlienVisuals.drawDino(ctx, s.W * d.rx, dinoBaseY - jump, {
            scale: 0.85,
            color: d.color,
            mood: "happy",
            flipX: d.flipX,
            time: s.time
          });
        }
      }

      // Ondes sonores
      for (const w of s.waves) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, w.a);
        ctx.strokeStyle = w.color;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5 Tambours cristallins
      for (const pad of s.pads) {
        const sc = 1 + pad.pulse * 0.16;
        ctx.save();
        ctx.translate(pad.x, pad.y);
        ctx.scale(sc, sc);

        ctx.fillStyle = "#070611";
        ctx.beginPath();
        ctx.arc(0, 6, pad.r + 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = pad.color;
        ctx.strokeStyle = "#070611";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, pad.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255,255,255,0.28)";
        ctx.beginPath();
        ctx.ellipse(0, -pad.r * 0.34, pad.r * 0.52, pad.r * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#070611";
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(pad.label, 0, 3);
        ctx.restore();
      }

      // Notes flottantes
      for (const n of s.notes) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, n.life);
        ctx.fillStyle = n.color;
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(n.glyph, n.x, n.y);
        ctx.restore();
      }

      ctx.fillStyle = "#fde68a";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🥁 Tambours du Volcan (sans chrono) • " + s.beatCount + " notes — Touche -> pour repartir", 18, s.H - 22);
    }
  });
})();
