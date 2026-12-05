(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("asteroid_shatter", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.78;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, api.W * 0.5, gy - 32, { scale: 1.0, time: api.time });
    if (s.hp > 0) {
      D.drawMeteor(ctx, api.W * 0.5, api.H * 0.38, 52 + s.hitFlash * 6, 0);
      D.drawLabel(ctx, api.W * 0.5, api.H * 0.38 + 4, String(s.hp), D.INK);
    }
  });
})();
