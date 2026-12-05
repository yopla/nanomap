// Rendu Doodle Atterrisseur Caverne (games/atterrissage_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("atterrissage_dino", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Corniches
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    for (const ld of s.ledges) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(ld.x, ld.y, ld.w, ld.h);
      ctx.strokeRect(ld.x, ld.y, ld.w, ld.h);
    }

    // Plateformes
    for (const pd of s.pads) {
      ctx.fillStyle = pd.done ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = pd.done ? "#16a34a" : "#14161a";
      ctx.lineWidth = 3;
      ctx.fillRect(pd.x, pd.y, pd.w, pd.h);
      ctx.strokeRect(pd.x, pd.y, pd.w, pd.h);
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, pd.x + pd.w * 0.78, pd.y - 14, { scale: 0.45, doodle: true, flipX: true, time: s.time });
      }
    }

    // Flamme rétrofusée
    if (s.thrustOn) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(s.px - 6, s.py + 12);
      ctx.lineTo(s.px, s.py + 26);
      ctx.lineTo(s.px + 6, s.py + 12);
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py - 2, { scale: 0.65, doodle: true, time: s.time });
    }

    ctx.fillStyle = s.vy <= s.safeLandingVy ? "#16a34a" : "#dc2626";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("PADS:" + s.padsDone + "/" + s.targetPads + " HP:" + s.lives + " VY:" + Math.round(s.vy) + " FUEL:" + Math.round(s.fuel), 16, hudY);
  });
})();
