// Rendu Stick/Doodle Tron Motos (games/tron_motos/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("tron_motos", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const gw = (s && s.gw) || 44;
    const gh = (s && s.gh) || 32;
    const topY = safeTop + 40;
    const cell = Math.floor(Math.min(Math.max(180, W - 28) / gw, Math.max(140, H - topY - 22) / gh));
    const ox = Math.floor((W - cell * gw) * 0.5);
    const oy = Math.floor(topY + (Math.max(140, H - topY - 22) - cell * gh) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#f1f5f9";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(ox, oy, cell * gw, cell * gh);
    ctx.strokeRect(ox, oy, cell * gw, cell * gh);

    const bikes = (s && s.bikes) || [];
    for (const b of bikes) {
      if (!b.alive) continue;
      const trail = b.trail || [];
      if (trail.length > 0) {
        ctx.strokeStyle = b.isPlayer ? "#0284c7" : "#dc2626";
        ctx.lineWidth = Math.max(2, cell * 0.6);
        ctx.beginPath();
        for (let i = 0; i < trail.length; i++) {
          const px = ox + (trail[i].x + 0.5) * cell;
          const py = oy + (trail[i].y + 0.5) * cell;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.fillStyle = "#14161a";
      ctx.beginPath();
      ctx.arc(ox + (b.x + 0.5) * cell, oy + (b.y + 0.5) * cell, Math.max(3, cell * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }

    const aliveBots = bikes.filter((b) => !b.isPlayer && b.alive).length;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`BOTS RESTANTS ${aliveBots}/2`, W * 0.5, safeTop + 22);
  });
})();
