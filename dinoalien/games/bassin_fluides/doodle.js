// Rendu Stick/Doodle Bassin de Fluides (games/bassin_fluides/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("bassin_fluides", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);
    for (const rp of s.ripples) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, rp.a);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    for (const tr of s.treats) {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r, 0, Math.PI * 2);
      ctx.fill();
    }
    if (window.DinoAlienVisuals) {
      for (const d of s.dinos) {
        window.DinoAlienVisuals.drawDino(ctx, d.x, d.y, { scale: 0.76, doodle: true, time: s.time });
      }
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "800 14px monospace";
    ctx.fillText("PAUSE LIBRE (SANS CHRONO) • -> POUR REPRENDRE", 20, s.H - 22);
  });
})();
