// Rendu Stick/Doodle Dessin & Rampe (games/dessin_rampe/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("dessin_rampe", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 20) / 540, Math.max(200, H - topY - 14) / 400);
    const ox = (W - 540 * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 14) - 400 * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 540, 400);

    const walls = (s && s.lv && s.lv.walls) || [];
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 6;
    for (let i = 0; i < walls.length; i++) {
      const w = walls[i];
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    }

    const ramps = (s && s.ramps) || [];
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 5;
    for (let i = 0; i < ramps.length; i++) {
      const r = ramps[i];
      ctx.beginPath();
      ctx.moveTo(r.x1, r.y1);
      ctx.lineTo(r.x2, r.y2);
      ctx.stroke();
    }

    const nest = (s && s.lv && s.lv.nest) || { x: 458, y: 318, r: 28 };
    ctx.fillStyle = "#4ade80";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(nest.x, nest.y, nest.r || 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const egg = (s && s.egg) || { x: 84, y: 88, r: 12 };
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(egg.x, egg.y, egg.r || 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  });
})();
