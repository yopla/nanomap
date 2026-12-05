(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("egg_catch", {
    defaultWin: false,
    init(env) {
      return { bx: env.W * 0.5, eggs: [], spawnT: 0.15, caught: 0, target: 3 };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const m = Math.min(60, W * 0.2);
      s.bx = Math.max(m, Math.min(W - m, s.bx * sx));
      for (const e of s.eggs) {
        e.x = Math.max(30, Math.min(Math.max(30, W - 30), e.x * sx));
        e.y *= sy;
      }
    },
    update(dt, s, input, api) {
      if (input.down) s.bx += (input.x - s.bx) * Math.min(1, dt * 16);
      if (input.keys.left) s.bx -= 360 * dt;
      if (input.keys.right) s.bx += 360 * dt;
      s.bx = Math.max(60, Math.min(api.W - 60, s.bx));

      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.eggs.length < 6) {
        s.spawnT = 0.72;
        s.eggs.push({ x: 70 + Math.random() * (api.W - 140), y: -25, vy: 220 + Math.random() * 60, got: false });
      }
      const basketY = api.H * 0.76;
      for (const e of s.eggs) {
        if (e.got) continue;
        e.y += e.vy * dt;
        if (Math.abs(e.x - s.bx) < 56 && Math.abs(e.y - basketY) < 32) {
          e.got = true;
          s.caught += 1;
          api.audio.playCoin();
          if (s.caught >= s.target) api.win("Couvée sauvée !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawAlien, drawEgg, OUTLINE } = api.art;
      const gy = api.H * 0.8;
      drawBackground(ctx, api.W, api.H, "#0f172a", "#1e3a5f", "#1e293b", gy, api.time);
      drawAlien(ctx, s.bx, gy - 6, { scale: 0.9, time: api.time });
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(s.bx - 52, api.H * 0.76 - 14, 104, 28, 12);
      ctx.fill();
      ctx.stroke();
      for (const e of s.eggs) {
        if (!e.got) drawEgg(ctx, e.x, e.y, 0.95);
      }
      ctx.fillStyle = "#fff";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText("🥚 " + s.caught + "/" + s.target, api.W - 24, Math.max(118, Math.round((Number(api.safeTop) || 108) + 22)));
    }
  });
})();
