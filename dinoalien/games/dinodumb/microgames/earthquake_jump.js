(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("earthquake_jump", {
    defaultWin: true,
    init(env) {
      return { y: 0, vy: 0, waves: [env.W + 60, env.W + 340], hit: false };
    },
    resize(s, W, _H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      for (let i = 0; i < s.waves.length; i++) s.waves[i] *= sx;
    },
    update(dt, s, input, api) {
      if (s.hit) return;
      if (s.y <= 0.1 && (input.justDown || input.justKeys.action || input.justKeys.up)) {
        s.vy = 470;
        api.audio.playTick();
      }
      s.y += s.vy * dt;
      s.vy -= 1150 * dt;
      if (s.y < 0) { s.y = 0; s.vy = 0; }

      const px = api.W * 0.28;
      for (let i = 0; i < s.waves.length; i++) {
        s.waves[i] -= 260 * dt;
        if (Math.abs(s.waves[i] - px) < 26 && s.y < 36) {
          s.hit = true;
          api.fail("Secoué par l'onde sismique !");
        }
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, OUTLINE } = api.art;
      const gy = api.H * 0.74;
      drawBackground(ctx, api.W, api.H, "#1f1215", "#7f1d1d", "#291815", gy, api.time);
      drawDino(ctx, api.W * 0.28, gy - 36 - s.y, { scale: 1.1, mood: s.hit ? "panic" : "normal", time: api.time });
      for (const wx of s.waves) {
        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(wx - 22, gy);
        ctx.lineTo(wx, gy - 44);
        ctx.lineTo(wx + 22, gy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
  });
})();
