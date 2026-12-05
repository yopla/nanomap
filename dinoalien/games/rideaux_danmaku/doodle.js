// Rendu Stick/Doodle Rideaux Danmaku (games/rideaux_danmaku/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("rideaux_danmaku", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 16);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, topY, W - 20, botY - topY);

    const fragments = (s && Array.isArray(s.fragments)) ? s.fragments : [];
    for (const fr of fragments) {
      ctx.fillStyle = "#facc15";
      ctx.beginPath();
      ctx.moveTo(fr.x, fr.y - 9);
      ctx.lineTo(fr.x + 8, fr.y);
      ctx.lineTo(fr.x, fr.y + 9);
      ctx.lineTo(fr.x - 8, fr.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const bullets = (s && Array.isArray(s.bullets)) ? s.bullets : [];
    for (const bl of bullets) {
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.r || 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const p = (s && s.player) || { x: W * 0.5, y: (topY + botY) * 0.7 };
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const surv = Math.floor((s && s.survived) || 0);
    const target = (s && s.surviveSec) || 35;
    ctx.fillText(`SURVIE ${surv}/${target}s  PV ${(s && s.hp) || 0}`, 18, safeTop + 20);
  });
})();
