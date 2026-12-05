// Rendu Stick/Doodle Absorption Cellulaire (games/absorption_cellule/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("absorption_cellule", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const pl = s.player;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, top + 42);
    ctx.lineTo(s.W, top + 42);
    ctx.stroke();

    for (const c of s.cells) {
      const danger = c.r > pl.r;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = danger ? "#dc2626" : "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (danger) {
        ctx.fillStyle = "#dc2626";
        ctx.font = "900 11px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(Math.round(c.r)), c.x, c.y);
      }
    }

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, pl.x, pl.y, { scale: Math.max(0.45, Math.min(1.05, pl.r / 32)), doodle: true, time: s.time });
    }

    const pct = Math.min(100, Math.round(((pl.targetVisualR - s.startR) / Math.max(1, s.targetR - s.startR)) * 100));
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("TAILLE:" + pct + "%  VIES:" + s.lives, 20, hudY);
  });
})();
