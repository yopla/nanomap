// Rendu Stick/Doodle Chamboule AstroPark (games/chamboule_astropark/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("chamboule_astropark", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const shelfY = H * 0.54;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(W * 0.25, shelfY);
    ctx.lineTo(W * 0.75, shelfY);
    ctx.stroke();

    const boxes = (s && Array.isArray(s.boxes)) ? s.boxes : [];
    for (const box of boxes) {
      if (box.fallen) continue;
      ctx.fillStyle = box.col || "#ff5c8a";
      ctx.fillRect(box.x - box.w * 0.5, box.y - box.h * 0.5, box.w, box.h);
      ctx.strokeRect(box.x - box.w * 0.5, box.y - box.h * 0.5, box.w, box.h);
    }

    if (s && s.ball) {
      ctx.fillStyle = "#f97316";
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`PYRAMIDE ${((s && s.round) || 0) + 1}/3 | BALLES ${(s && s.ballsLeft) || 0}`, W * 0.5, H - 24);
  });
})();
