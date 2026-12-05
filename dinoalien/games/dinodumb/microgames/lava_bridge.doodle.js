(function () {
  window.DinoAlienMicroDoodles = window.DinoAlienMicroDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicroDoodles.register("lava_bridge", function (ctx, s, api) {
    const D = api.doodleArt;
    const gy = api.H * 0.78;
    D.drawPaperBg(ctx, api.W, api.H, gy);
    ctx.save();
    ctx.translate(api.W * 0.5, gy - 55);
    ctx.rotate(s.tilt);
    ctx.strokeStyle = D.INK;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-110, 16);
    ctx.lineTo(110, 16);
    ctx.stroke();
    D.drawDino(ctx, 0, -24, { scale: 1.1, time: api.time });
    ctx.restore();
  });
})();
