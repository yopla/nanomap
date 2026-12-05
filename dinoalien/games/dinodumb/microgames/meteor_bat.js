(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("meteor_bat", {
    defaultWin: false,
    init(env) { return { mx: env.W + 40, hit: false, missed: false }; },
    resize(s, W, _H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      s.mx *= sx;
    },
    update(dt, s, input, api) {
      if (s.hit || s.missed) return;
      s.mx -= 340 * dt;
      const zx = api.W * 0.3;
      if (input.justDown || input.justKeys.action) {
        if (Math.abs(s.mx - zx) < 62) {
          s.hit = true;
          api.win("Home run cosmique !");
        } else {
          s.missed = true;
          api.fail("Raté ! Mauvais timing !");
        }
      }
      if (s.mx < zx - 75 && !s.hit) {
        s.missed = true;
        api.fail("Trop tard !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawMeteor, OUTLINE } = api.art;
      const gy = api.H * 0.75;
      drawBackground(ctx, api.W, api.H, "#0f172a", "#4c1d95", "#1e1b4b", gy, api.time);
      const zx = api.W * 0.3;
      const zy = api.H * 0.48;
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(zx, zy, 52, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      drawDino(ctx, zx - 60, gy - 36, { scale: 1.05, mood: s.hit ? "happy" : "normal", time: api.time });
      if (!s.hit) drawMeteor(ctx, s.mx, zy, 28, api.time * 5);
      else {
        ctx.strokeStyle = OUTLINE;
        ctx.fillStyle = "#4ade80";
        ctx.font = "900 28px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SMASH !", api.W * 0.55, zy);
      }
    }
  });
})();
