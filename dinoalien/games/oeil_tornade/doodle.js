// Rendu Stick/Doodle Œil de la Tornade (games/oeil_tornade/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("oeil_tornade", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const arkW = Math.min(240, Math.max(150, s.W * 0.42));
    const arkX = s.W * 0.5;
    const arkY = top + 34;
    const arkH = 38;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Arche
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3;
    ctx.strokeRect(arkX - arkW * 0.5, arkY, arkW, arkH);
    ctx.fillStyle = "#16a34a";
    ctx.font = "900 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ARCHE", arkX, arkY + 23);

    // Anneaux tornade
    const minY = arkY + arkH + 10;
    const maxY = s.H - 22;
    const span = Math.max(120, s.H - top);
    for (const r of s.rings) {
      const y = maxY - r.phase * (maxY - minY);
      const norm = Math.max(0, Math.min(1, (y - top) / span));
      const sway = Math.sin(s.time * 2.4 + norm * 3.4) * (20 * (1 - norm));
      const cx = s.W * 0.5 + (s.eye.x - s.W * 0.5) * Math.pow(norm, 0.72) + sway;
      const rad = 22 + (1 - norm) * (1 - norm) * Math.max(70, Math.min(s.W, s.H) * 0.2);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(cx, y, rad, Math.max(6, rad * 0.25), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.eye.x, s.eye.y, 24, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.eye.x, s.eye.y, { scale: 0.62, doodle: true, time: s.time });
    }

    for (const it of s.items) {
      if (it.bomb) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#dc2626";
        ctx.font = "900 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText("X", it.x, it.y + 4);
      } else if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, it.x, it.y, { scale: 0.56, doodle: true, time: s.time });
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("DINOS:" + s.dinosSaved + "/" + s.targetDinos + "  VIES:" + s.lives, 20, Math.round(top + 18));
  });
})();
