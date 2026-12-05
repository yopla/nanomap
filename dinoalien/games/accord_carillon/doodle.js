// Rendu Doodle Anneaux-Carillons (games/accord_carillon/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("accord_carillon", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Anneaux positifs
    for (const rg of s.rings) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(rg.x, rg.y, rg.r, rg.r * 0.58, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, rg.x, rg.y - 2, { scale: 0.42, doodle: true, time: s.time });
      }
    }

    // Comètes de papier (danger)
    for (const cm of s.comets) {
      ctx.save();
      ctx.translate(cm.x, cm.y);
      ctx.rotate(cm.rot);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -cm.r);
      ctx.lineTo(cm.r, 0);
      ctx.lineTo(0, cm.r);
      ctx.lineTo(-cm.r, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    if (window.DinoAlienVisuals) {
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py - 4, { scale: 0.78, doodle: true, time: s.time });
      ctx.restore();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("RINGS:" + s.ringsDone + "/" + s.targetRings + "  HP:" + s.lives + "  PTS:" + s.score, 20, hudY);
  });
})();
