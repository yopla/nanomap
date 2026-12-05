// Rendu Stick/Doodle Jardin des Lucioles (games/jardin_lucioles/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("jardin_lucioles", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    for (const fl of s.flowers) {
      const rad = 7 + fl.bloom * 14;
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(fl.x, fl.y + 30);
      ctx.lineTo(fl.x, fl.y);
      ctx.stroke();

      ctx.fillStyle = fl.bloom > 0.7 ? "#16a34a" : "#ffffff";
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, rad * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      for (const d of s.dinos) {
        const jumpY = Math.sin(d.hop * Math.PI) * 20;
        window.DinoAlienVisuals.drawDino(ctx, d.x, d.y - jumpY, { scale: 0.76, doodle: true, flipX: d.flipX, time: s.time });
      }
    }

    for (const ff of s.fireflies) {
      ctx.fillStyle = "#14161a";
      ctx.beginPath();
      ctx.arc(ff.x, ff.y, ff.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "800 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("JARDIN DES LUCIOLES (SANS CHRONO) • -> POUR REPRENDRE", 18, s.H - 22);
  });
})();
