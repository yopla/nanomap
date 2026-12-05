// Rendu Stick/Doodle Fuis le Croqueur (games/fuis_croqueur/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("fuis_croqueur", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 18);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, topY, W - 20, botY - topY);

    const trail = (s && Array.isArray(s.trail)) ? s.trail : [];
    if (trail.length > 1) {
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) ctx.lineTo(trail[i].x, trail[i].y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const berries = (s && Array.isArray(s.berries)) ? s.berries : [];
    for (const br of berries) {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.arc(br.x, br.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const player = (s && s.player) || { x: W * 0.55, y: (topY + botY) * 0.5 };
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(player.x, player.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const croq = (s && s.croq) || { x: W * 0.25, y: (topY + botY) * 0.5, ang: 0 };
    ctx.save();
    ctx.translate(croq.x, croq.y);
    ctx.rotate(croq.ang || 0);
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 18, 0.45, Math.PI * 2 - 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`BAIES ${(s && s.collected) || 0}/${(s && s.targetBerries) || 12}`, 18, safeTop + 20);
  });
})();
