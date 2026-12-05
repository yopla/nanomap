(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("earthquake_jump", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.74;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, api.W * 0.28, gy - 34 - s.y, { scale: 1.05, time: api.time });
    for (const wx of s.waves) {
      ctx.strokeStyle = D.ACCENT_BAD;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx - 20, gy);
      ctx.lineTo(wx, gy - 42);
      ctx.lineTo(wx + 20, gy);
      ctx.stroke();
    }
  });
})();
