(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("meteor_bat", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.75;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    const zx = api.W * 0.3;
    const zy = api.H * 0.48;
    ctx.strokeStyle = D.ACCENT_GOOD;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(zx, zy, 50, 0, Math.PI * 2);
    ctx.stroke();
    D.drawDino(ctx, zx - 58, gy - 34, { scale: 1.0, time: api.time });
    if (!s.hit) D.drawMeteor(ctx, s.mx, zy, 26, 0);
  });
})();
