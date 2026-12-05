(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("quicksand_pull", {
    defaultWin: false,
    init() { return { lift: 0, rescued: false }; },
    update(dt, s, input, api) {
      if (s.rescued) return;
      s.lift = Math.max(0, s.lift - 0.14 * dt);
      if (input.down && input.dy < -2) s.lift += Math.abs(input.dy) / 145;
      if (input.swipeUp || input.justKeys.up || input.justKeys.action) s.lift += 0.22;
      if (s.lift >= 1) {
        s.lift = 1;
        s.rescued = true;
        api.win("Bébé dino sorti du goudron !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawAlien, OUTLINE } = api.art;
      const gy = api.H * 0.72;
      drawBackground(ctx, api.W, api.H, "#1e1b2e", "#581c87", "#18181b", gy, api.time);
      const dinoY = gy + 24 - s.lift * 120;
      drawDino(ctx, api.W * 0.5, dinoY, { scale: 1.05, color: "#38bdf8", mood: s.rescued ? "happy" : "panic", time: api.time });
      drawAlien(ctx, api.W * 0.5, Math.max((Number(api.safeTop) || 108) + 34, gy - 145), { scale: 0.9, time: api.time });
      ctx.fillStyle = "#09090b";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(api.W * 0.5, gy + 12, 110, 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
})();
