(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("asteroid_shatter", {
    defaultWin: false,
    init() { return { hp: 7, maxHp: 7, hitFlash: 0 }; },
    update(dt, s, input, api) {
      s.hitFlash = Math.max(0, s.hitFlash - dt * 5);
      if (s.hp > 0 && (input.justDown || input.justKeys.action)) {
        s.hp -= 1;
        s.hitFlash = 1;
        api.audio.playTick();
        if (s.hp <= 0) api.win("Astéroïde pulvérisé !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawMeteor } = api.art;
      const gy = api.H * 0.78;
      drawBackground(ctx, api.W, api.H, "#1e1b4b", "#831843", "#271717", gy, api.time);
      drawDino(ctx, api.W * 0.5, gy - 32, { scale: 1.0, mood: s.hp <= 0 ? "happy" : "panic", time: api.time });
      if (s.hp > 0) {
        const y = api.H * 0.38 + Math.sin(api.time * 10) * (s.hitFlash * 8);
        drawMeteor(ctx, api.W * 0.5, y, 54 + s.hitFlash * 8, api.time);
        ctx.fillStyle = "#fff";
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(s.hp), api.W * 0.5, y + 8);
      }
    }
  });
})();
