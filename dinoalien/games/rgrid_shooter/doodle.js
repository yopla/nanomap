// Rendu Doodle Grille Laser RGrid (games/rgrid_shooter/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("rgrid_shooter", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const playTop = safeTop + 40;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, playTop, s.W, Math.max(10, s.H - playTop));
    ctx.clip();

    // Grille encre
    ctx.strokeStyle = "rgba(20, 22, 26, 0.25)";
    ctx.lineWidth = 1.5;
    const cell = 56;
    const offX = ((-s.gx % cell) + cell) % cell;
    const offY = ((-s.gy % cell) + cell) % cell;
    for (let x = -cell + offX; x < s.W + cell; x += cell) {
      ctx.beginPath(); ctx.moveTo(x, playTop); ctx.lineTo(x, s.H); ctx.stroke();
    }
    for (let y = playTop - cell + offY; y < s.H + cell; y += cell) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s.W, y); ctx.stroke();
    }

    for (const sh of s.shots) {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const ob of s.enemyOrbs) {
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const dr of s.drones) {
      ctx.save();
      ctx.translate(dr.x, dr.y);
      ctx.rotate(dr.angle);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dr.r, 0);
      ctx.lineTo(-dr.r * 0.8, dr.r * 0.85);
      ctx.lineTo(-dr.r * 0.8, -dr.r * 0.85);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.65, doodle: true, time: s.time });
    }
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("KILLS:" + s.kills + "/" + s.targetKills + "  SHIELD:" + s.shields + "  PTS:" + s.score, 18, hudY);
  });
})();
