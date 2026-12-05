(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("alien_beam", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.78;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    const shipY = Math.max(148, Math.round((Number(api.safeTop) || 108) + 46));
    const locked = Math.abs(s.shipX - s.dinoX) < 58;
    ctx.strokeStyle = locked ? D.ACCENT_GOOD : D.INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.shipX - 16, shipY + 12);
    ctx.lineTo(s.shipX - 50, gy);
    ctx.moveTo(s.shipX + 16, shipY + 12);
    ctx.lineTo(s.shipX + 50, gy);
    ctx.stroke();
    D.drawAlien(ctx, s.shipX, shipY - 10, { scale: 0.75, time: api.time });
    const liftY = gy - 34 - s.progress * (gy - shipY - 70);
    D.drawDino(ctx, s.dinoX, liftY, { scale: 1.0, time: api.time });
  });
})();
