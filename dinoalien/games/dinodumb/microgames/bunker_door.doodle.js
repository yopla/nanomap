(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("bunker_door", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.78;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, api.W * 0.5, gy - 32, { scale: 1.0, time: api.time });
    const top = Math.max(108, Number(api.safeTop) || 108);
    const doorTop = Math.max(146, top + 38);
    const doorH = 20 + s.progress * Math.max(40, gy - doorTop);
    ctx.fillStyle = "#eceff3";
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 3;
    ctx.fillRect(api.W * 0.2, doorTop, api.W * 0.6, doorH);
    ctx.strokeRect(api.W * 0.2, doorTop, api.W * 0.6, doorH);
    D.drawLabel(ctx, api.W * 0.5, Math.round(top + 20), "GLISSE ↓", D.ACCENT_GOOD);
  });
})();
