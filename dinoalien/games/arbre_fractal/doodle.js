// Rendu Stick/Doodle Arbre Fractal (games/arbre_fractal/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("arbre_fractal", function (ctx, s) {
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

    const segments = (s && s.segments) || [];
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.5 + (seg.depth || 0) * 1.1;
      ctx.beginPath();
      ctx.moveTo(seg.x1, seg.y1);
      ctx.lineTo(seg.x2, seg.y2);
      ctx.stroke();
    }

    const fireflies = (s && s.fireflies) || [];
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      ctx.fillStyle = f.lit ? "#facc15" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r || 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
})();
