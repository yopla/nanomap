(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("volcano_plug", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.78;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    const tx = api.W * 0.68;
    const ty = api.H * 0.44;
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(tx - 105, gy);
    ctx.lineTo(tx - 34, ty);
    ctx.lineTo(tx + 34, ty);
    ctx.lineTo(tx + 105, gy);
    ctx.stroke();
    if (!s.plugged) {
      ctx.strokeStyle = D.ACCENT_GOOD;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(tx, ty, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = D.INK;
    ctx.beginPath();
    ctx.arc(s.rx, s.ry, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  });
})();
