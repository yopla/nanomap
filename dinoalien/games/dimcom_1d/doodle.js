// Rendu Stick/Doodle DimCom 1D (games/dimcom_1d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("dimcom_1d", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 22);
    const cy = Math.max(hudY + 64, s.H * 0.54);
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, cy);
    ctx.lineTo(s.W - 20, cy);
    ctx.stroke();

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, 42, cy - 26, { scale: 0.85, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, cy - 22, { scale: 0.9, doodle: true, time: s.time });
    }
    if (s.shot) {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(s.shot.x, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ex of s.explosions) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex.x, cy, Math.max(4, ex.r), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const en of s.enemies) {
      ctx.fillStyle = "#fff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(en.x, cy, en.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.fillText("PTS:" + s.score + "/" + s.targetScore + "  SHIELD:" + s.shields, 24, hudY);
  });
})();
