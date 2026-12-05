(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("meteor_dodge", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.74;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, s.px, gy - 34, { scale: 1.1, time: api.time });
    for (const m of s.meteors) D.drawMeteor(ctx, m.x, m.y, m.r, m.rot);
  });
})();
