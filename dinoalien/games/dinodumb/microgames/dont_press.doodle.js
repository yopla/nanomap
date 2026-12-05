(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("dont_press", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.74;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    D.drawDino(ctx, api.W * 0.22, gy - 34, { scale: 1.1, time: api.time });
    const cx = api.W * 0.56;
    const cy = api.H * 0.5;
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - 75, cy - 10, 150, 74);
    ctx.fillStyle = D.ACCENT_BAD;
    ctx.beginPath();
    ctx.ellipse(cx, cy - (s.pressed ? 4 : 16), 52, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    D.drawLabel(ctx, cx, cy + 38, "DANGER !", D.INK);
  });
})();
