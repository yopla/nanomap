(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("lava_bridge", {
    defaultWin: true,
    init() { return { tilt: (Math.random() < 0.5 ? -1 : 1) * 0.14, vTilt: 0, fallen: false }; },
    update(dt, s, input, api) {
      if (s.fallen) return;
      s.vTilt += (s.tilt >= 0 ? 0.55 : -0.55) * dt;
      if (input.justDown) s.vTilt += input.x < api.W * 0.5 ? -0.9 : 0.9;
      if (input.justKeys.left) s.vTilt -= 0.9;
      if (input.justKeys.right) s.vTilt += 0.9;
      s.tilt += s.vTilt * dt;
      s.vTilt *= 0.96;
      if (Math.abs(s.tilt) > 0.72) {
        s.fallen = true;
        api.fail("Plouf dans le magma !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, OUTLINE } = api.art;
      const gy = api.H * 0.78;
      drawBackground(ctx, api.W, api.H, "#231018", "#9a2c17", "#ea580c", gy, api.time);
      ctx.save();
      ctx.translate(api.W * 0.5, gy - 55);
      ctx.rotate(s.tilt);
      ctx.fillStyle = "#92400e";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.fillRect(-110, 12, 220, 18);
      ctx.strokeRect(-110, 12, 220, 18);
      drawDino(ctx, 0, -24, { scale: 1.15, mood: Math.abs(s.tilt) > 0.42 ? "panic" : "normal", time: api.time });
      ctx.restore();
    }
  });
})();
