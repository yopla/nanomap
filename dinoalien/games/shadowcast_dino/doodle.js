// Rendu Doodle Ombres du Labyrinthe (games/shadowcast_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function boxCorners(b) {
    const c = Math.cos(b.rot), s = Math.sin(b.rot);
    const hw = b.w * 0.5, hh = b.h * 0.5;
    return [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]].map(([lx, ly]) => ({
      x: b.x + lx * c - ly * s,
      y: b.y + lx * s + ly * c
    }));
  }

  window.DinoAlienDoodles.register("shadowcast_dino", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const playTop = safeTop + 40;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, playTop, s.W, Math.max(10, s.H - playTop));
    ctx.clip();

    // Cône/halo de lanterne doodle
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(s.px, s.py, s.lightRadius * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ombres portées 2D en encre translucide
    ctx.fillStyle = "rgba(20, 22, 26, 0.24)";
    const projScale = Math.max(s.W, s.H) * 2;
    for (const b of s.pillars) {
      const pts = boxCorners(b);
      for (let i = 0; i < 4; i++) {
        const p1 = pts[i], p2 = pts[(i + 1) % 4];
        const d1 = Math.hypot(p1.x - s.px, p1.y - s.py) || 1;
        const d2 = Math.hypot(p2.x - s.px, p2.y - s.py) || 1;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p1.x + ((p1.x - s.px) / d1) * projScale, p1.y + ((p1.y - s.py) / d1) * projScale);
        ctx.lineTo(p2.x + ((p2.x - s.px) / d2) * projScale, p2.y + ((p2.y - s.py) / d2) * projScale);
        ctx.lineTo(p2.x, p2.y);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Piliers
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    for (const b of s.pillars) {
      const pts = boxCorners(b);
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Œufs
    for (const eg of s.eggs) {
      if (eg.done) continue;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(eg.x, eg.y, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Rôdeurs
    for (const pr of s.prowlers) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.65, doodle: true, time: s.time });
    }
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("EGGS:" + s.collected + "/" + s.targetEggs + "  HP:" + s.lives + "  PTS:" + s.score, 20, hudY);
  });
})();
