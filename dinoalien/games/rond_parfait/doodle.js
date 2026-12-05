// Rendu Stick/Doodle Rond Parfait (games/rond_parfait/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("rond_parfait", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 20) / 520, Math.max(200, H - topY - 14) / 420);
    const ox = (W - 520 * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 14) - 420 * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 520, 420);

    const egg = (s && s.egg) || { x: 260, y: 215 };
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(egg.x, egg.y, 18, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const pts = (s && s.stroke && s.stroke.length > 1) ? s.stroke : ((s && s.lastResult && s.lastResult.stroke) || []);
    if (pts.length > 1) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.stroke();
    }
    ctx.restore();
  });
})();
