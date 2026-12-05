(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("meteor_dodge", {
    defaultWin: true,
    init(env) {
      return { px: env.W * 0.5, meteors: [], spawnT: 0.25, hit: false };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.px = Math.max(46, Math.min(Math.max(46, W - 46), s.px * sx));
      for (const m of s.meteors) {
        m.x = Math.max(30, Math.min(Math.max(30, W - 30), m.x * sx));
        m.y *= sy;
      }
    },
    update(dt, s, input, api) {
      if (input.down) s.px += (input.x - s.px) * Math.min(1, dt * 14);
      if (input.keys.left) s.px -= 320 * dt;
      if (input.keys.right) s.px += 320 * dt;
      s.px = Math.max(46, Math.min(api.W - 46, s.px));

      s.spawnT -= dt;
      if (s.spawnT <= 0 && api.remaining > 0.7) {
        s.spawnT = 0.52;
        s.meteors.push({ x: 50 + Math.random() * (api.W - 100), y: -40, vy: 280 + Math.random() * 110, r: 26, rot: 0 });
      }
      const py = api.H * 0.74 - 36;
      for (const m of s.meteors) {
        m.y += m.vy * dt;
        m.rot += dt * 3;
        if (!s.hit && Math.hypot(m.x - s.px, m.y - py) < m.r + 24) {
          s.hit = true;
          api.fail("Écrasé par une météorite !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawMeteor } = api.art;
      const gy = api.H * 0.74;
      drawBackground(ctx, api.W, api.H, "#1e1b4b", "#7c2d12", "#291a16", gy, api.time);
      drawDino(ctx, s.px, gy - 36, { scale: 1.15, mood: s.hit ? "panic" : "normal", time: api.time });
      for (const m of s.meteors) drawMeteor(ctx, m.x, m.y, m.r, m.rot);
    }
  });
})();
