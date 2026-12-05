(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("egg_catch", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.8;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawAlien(ctx, s.bx, gy - 8, { scale: 0.85, time: api.time });
    ctx.strokeStyle = D.ACCENT_GOOD;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(s.bx - 48, api.H * 0.76);
    ctx.lineTo(s.bx + 48, api.H * 0.76);
    ctx.stroke();
    for (const e of s.eggs) if (!e.got) D.drawEgg(ctx, e.x, e.y, 0.9);
    D.drawLabel(ctx, api.W - 70, Math.max(118, Math.round((Number(api.safeTop) || 108) + 22)), "OEUFS " + s.caught + "/" + s.target, D.INK);
  });
})();
