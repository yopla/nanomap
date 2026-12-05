// Rendu Stick/Doodle Calibreur 4 Coins (games/homographie_4coins/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function bilinear(pts, u, v) {
    const a = (1 - u) * (1 - v), b = u * (1 - v), c = u * v, d = (1 - u) * v;
    return {
      x: a * pts[0].x + b * pts[1].x + c * pts[2].x + d * pts[3].x,
      y: a * pts[0].y + b * pts[1].y + c * pts[2].y + d * pts[3].y
    };
  }

  window.DinoAlienDoodles.register("homographie_4coins", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const padX = Math.max(24, s.W * 0.06);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Cible pointillée
    ctx.save();
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    for (let i = 0; i <= s.gridSteps; i++) {
      const t = i / s.gridSteps;
      const a = bilinear(s.targets, t, 0), b = bilinear(s.targets, t, 1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = bilinear(s.targets, 0, t), d = bilinear(s.targets, 1, t);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }
    ctx.restore();

    // Grille joueur
    const locked = s.accuracy >= s.threshold;
    ctx.strokeStyle = locked ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2;
    for (let i = 0; i <= s.gridSteps; i++) {
      const t = i / s.gridSteps;
      const a = bilinear(s.handles, t, 0), b = bilinear(s.handles, t, 1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      const c = bilinear(s.handles, 0, t), d = bilinear(s.handles, 1, t);
      ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    const center = bilinear(s.handles, 0.5, 0.5);
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, center.x, center.y, { scale: 0.72, doodle: true, time: s.time });
    }

    for (let i = 0; i < 4; i++) {
      const h = s.handles[i];
      ctx.fillStyle = locked ? "#16a34a" : "#14161a";
      ctx.beginPath();
      ctx.arc(h.x, h.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "900 11px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(i + 1), h.x, h.y);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("HOLO " + (s.stage + 1) + "/" + s.targetStages + "  ACC:" + Math.round(s.accuracy * 100) + "%", padX, hudY);
  });
})();
