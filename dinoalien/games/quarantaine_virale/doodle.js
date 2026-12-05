// Rendu Stick/Doodle Quarantaine Virale (games/quarantaine_virale/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("quarantaine_virale", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const padX = Math.max(16, s.W * 0.035);
    const hudY = Math.round(safeTop + 22);
    const arenaTop = safeTop + 38;
    const arenaW = Math.max(180, s.W - padX * 2);
    const arenaH = Math.max(200, s.H - 20 - arenaTop);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(padX, arenaTop, arenaW, arenaH);

    for (const w of s.walls) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w.x1, w.y1);
      ctx.lineTo(w.x2, w.y2);
      ctx.stroke();
    }
    if (s.drawing) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(s.drawing.x1, s.drawing.y1);
      ctx.lineTo(s.drawing.x2, s.drawing.y2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const d of s.dinos) {
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, d.x, d.y, { scale: 0.56, doodle: true, mood: d.infected ? "panic" : "happy", time: s.time });
      }
      if (d.infected) {
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    for (const sp of s.spores) {
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
      ctx.fill();
    }

    const leftSec = Math.max(0, s.holdSec - s.holdElapsed);
    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SAINS:" + s.dinosSaved + "/" + s.dinos.length + " MURS:" + s.walls.length + "/" + s.maxWalls + " T:" + leftSec.toFixed(1) + "s", padX, hudY);
  });
})();
