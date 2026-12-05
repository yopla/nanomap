// Slalom Gravitaire (games/saut_gravite/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function spawnGate(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const minY = top + 46;
    const maxY = Math.max(minY + 40, H - 56);
    return { x: 90 + Math.random() * Math.max(40, W - 180), y: minY + Math.random() * (maxY - minY), r: 28 };
  }

  window.DinoAlienGames.register("saut_gravite", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const wellCount = Math.max(1, Math.min(5, Math.floor(Number(p.wellCount) || 3)));
      const wells = [];
      for (let i = 0; i < wellCount; i++) {
        wells.push({
          x: W * (0.25 + 0.5 * (i / Math.max(1, wellCount - 1))),
          y: Math.max(safeTop + 42, H * (i % 2 === 0 ? 0.4 : 0.66)),
          r: 26
        });
      }
      return {
        W, H, safeTop,
        sx: 80, sy: Math.max(safeTop + 34, H * 0.54), vx: 60, vy: 0,
        wells,
        gate: spawnGate(W, H, safeTop),
        gatesDone: 0,
        targetGates: Math.max(2, Math.floor(Number(p.targetGates) || 5)),
        grav: Number(p.gravityStrength) || 14000,
        thrust: Number(p.shipThrust) || 460,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const top = Math.max(108, Number(s.safeTop) || 108);
      s.W = W;
      s.H = H;
      s.sx = Math.max(24, Math.min(W - 24, s.sx * sx));
      s.sy = Math.max(top + 26, Math.min(H - 24, s.sy * sy));
      for (const w of s.wells) {
        w.x = Math.max(w.r + 24, Math.min(W - w.r - 24, w.x * sx));
        w.y = Math.max(top + 24 + w.r, Math.min(H - w.r - 24, w.y * sy));
      }
      if (s.gate) {
        s.gate.x = Math.max(50, Math.min(W - 50, s.gate.x * sx));
        s.gate.y = Math.max(top + 46, Math.min(H - 50, s.gate.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      // Poussée vers le pointeur ou touches
      let ax = 0;
      let ay = 0;
      if (input.down) {
        const dx = input.x - s.sx;
        const dy = input.y - s.sy;
        const d = Math.hypot(dx, dy) || 1;
        ax += (dx / d) * s.thrust;
        ay += (dy / d) * s.thrust;
      }
      if (input.keys.left) ax -= s.thrust;
      if (input.keys.right) ax += s.thrust;
      if (input.keys.up) ay -= s.thrust;
      if (input.keys.down) ay += s.thrust;

      for (const w of s.wells) {
        const dx = w.x - s.sx;
        const dy = w.y - s.sy;
        const d2 = Math.max(900, dx * dx + dy * dy);
        const d = Math.sqrt(d2);
        const f = s.grav / d2;
        ax += (dx / d) * f;
        ay += (dy / d) * f;
        if (d < w.r + 14) {
          api.fail("Aspiré par un trou noir !");
          return;
        }
      }

      const top = Math.max(108, Number(s.safeTop) || 108);
      s.vx = (s.vx + ax * dt) * Math.pow(0.55, dt);
      s.vy = (s.vy + ay * dt) * Math.pow(0.55, dt);
      s.sx = Math.max(24, Math.min(s.W - 24, s.sx + s.vx * dt));
      s.sy = Math.max(top + 26, Math.min(s.H - 24, s.sy + s.vy * dt));

      if (Math.hypot(s.sx - s.gate.x, s.sy - s.gate.y) < s.gate.r + 18) {
        s.gatesDone += 1;
        api.saveDino(1);
        api.addScore(100);
        api.audio.playCoin();
        api.setProgress(s.gatesDone / s.targetGates);
        if (s.gatesDone >= s.targetGates) {
          api.win("Tous les dinos extraits !", { dinosSaved: s.gatesDone, perfect: true });
          return;
        }
        s.gate = spawnGate(s.W, s.H, top);
      }
    },
    draw(ctx, s) {
      ctx.fillStyle = "#060b1d";
      ctx.fillRect(0, 0, s.W, s.H);

      for (const w of s.wells) {
        const grad = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, w.r * 2.6);
        grad.addColorStop(0, "#1e1b4b");
        grad.addColorStop(0.5, "rgba(168,85,247,0.45)");
        grad.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r * 2.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "#020617";
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Portail dino cible
      ctx.strokeStyle = "#34d399";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.gate.x, s.gate.y, s.gate.r + Math.sin(s.time * 6) * 3, 0, Math.PI * 2);
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, s.gate.x, s.gate.y, { scale: 0.55, time: s.time });
        window.DinoAlienVisuals.drawAlienHero(ctx, s.sx, s.sy, { scale: 0.72, time: s.time });
      }

      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🦕 Portails " + s.gatesDone + "/" + s.targetGates, 24, Math.round(Math.max(108, Number(s.safeTop) || 108) + 22));
    }
  });
})();
