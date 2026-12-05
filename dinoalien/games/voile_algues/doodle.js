// Rendu Stick/Doodle Voile d'Algues (games/voile_algues/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("voile_algues", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = s.vw || 380;
    const vh = s.vh || 430;
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 10);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (s.W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // Bassin vert collecteur
    const col = s.collector || { x: 75, y: 378, w: 230, h: 36 };
    ctx.fillStyle = "rgba(22, 163, 74, 0.2)";
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(col.x, col.y, col.w, col.h);
    ctx.strokeRect(col.x, col.y, col.w, col.h);

    // Liens algues à l'encre
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.6;
    for (const l of s.links) {
      if (!l.alive) continue;
      const a = s.points[l.a];
      const b = s.points[l.b];
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    // Perles (vert/blanc) et Mines (rouge)
    for (const it of s.items) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = it.kind === "mine" ? "#dc2626" : "#16a34a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (it.kind === "mine") {
        ctx.beginPath();
        ctx.moveTo(it.x - 5, it.y - 5);
        ctx.lineTo(it.x + 5, it.y + 5);
        ctx.moveTo(it.x + 5, it.y - 5);
        ctx.lineTo(it.x - 5, it.y + 5);
        ctx.stroke();
      }
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, 36, vh - 26, { scale: 0.48, doodle: true, time: s.time });
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PERLES:" + s.pearls + "/" + s.targetPearls + "  VIES:" + s.lives, 20, hudY);
  });
})();
