(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("fire_tail", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.74;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, s.dinoX, gy - 38, { scale: 1.2, flipX: s.dir < 0, time: api.time });
    if (s.heat > 0) {
      D.drawFlame(ctx, s.dinoX - 54 * s.dir, gy - 50, 0.7 + s.heat / 120, api.time);
    }
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(api.W * 0.25, api.H * 0.84, api.W * 0.5, 18);
    ctx.fillStyle = D.ACCENT_BAD;
    ctx.fillRect(api.W * 0.25 + 2, api.H * 0.84 + 2, Math.max(0, (api.W * 0.5 - 4) * (s.heat / 100)), 14);
  });
})();
