// Rendu Stick/Doodle Berger de Boids (games/berger_boids/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("berger_boids", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const left = 22;
    const right = W - 22;
    const top = topY + 28;
    const bot = H - 22;
    const sancR = Math.max(58, Math.min(92, Math.min(right - left, bot - top) * 0.16));
    const sancX = right - sancR - 22;
    const sancY = (top + bot) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(left, top, right - left, bot - top);

    ctx.fillStyle = "#bbf7d0";
    ctx.beginPath();
    ctx.arc(sancX, sancY, sancR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const boids = (s && s.boids) || [];
    for (const bd of boids) {
      const ang = Math.atan2(bd.vy || 0, bd.vx || 1);
      ctx.save();
      ctx.translate(bd.x, bd.y);
      ctx.rotate(ang);
      ctx.fillStyle = bd.inPen ? "#eab308" : "#16a34a";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-8, -6);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (s && s.cursor) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.cursor.x, s.cursor.y, 44, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("BOIDS:" + ((s && s.insideCount) || 0) + "/" + ((s && s.targetCount) || 12), left, topY + 12);
  });
})();
