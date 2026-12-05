(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("quicksand_pull", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.72;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    const dinoY = gy + 24 - s.lift * 120;
    D.drawDino(ctx, api.W * 0.5, dinoY, { scale: 1.0, time: api.time });
    D.drawAlien(ctx, api.W * 0.5, Math.max((Number(api.safeTop) || 108) + 34, gy - 140), { scale: 0.85, time: api.time });
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(api.W * 0.5, gy + 12, 100, 22, 0, 0, Math.PI * 2);
    ctx.stroke();
    D.drawLabel(ctx, api.W * 0.5, 122, "GLISSE ↑", D.ACCENT_GOOD);
  });
})();
