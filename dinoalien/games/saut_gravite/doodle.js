// Rendu Stick/Doodle Slalom Gravitaire (games/saut_gravite/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("saut_gravite", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);
    for (const w of s.wells) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(s.gate.x, s.gate.y, s.gate.r, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.sx, s.sy, { scale: 0.72, doodle: true, time: s.time });
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.fillText("PORTAILS " + s.gatesDone + "/" + s.targetGates, 24, Math.round(Math.max(108, Number(s.safeTop) || 108) + 22));
  });
})();
