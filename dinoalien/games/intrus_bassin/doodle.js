// Rendu Stick/Doodle Chasse à l'Intrus (games/intrus_bassin/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("intrus_bassin", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Cadre bassin
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, hudY + 14, s.W - 36, s.H - hudY - 32);

    for (const sw of s.swimmers) {
      const dir = sw.vx >= 0 ? 1 : -1;
      const wag = Math.sin(s.time * 10 + sw.phase) * 4;
      ctx.save();
      ctx.translate(sw.x, sw.y);
      ctx.scale(dir, 1);

      if (sw.anomaly === "aura") {
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, sw.r * 1.4, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle = sw.errT > 0 ? "#dc2626" : (sw.anomaly === "color" ? "#16a34a" : "#ffffff");
      ctx.strokeStyle = sw.errT > 0 ? "#dc2626" : "#14161a";
      ctx.lineWidth = 2.5;

      // Queue
      ctx.beginPath();
      ctx.moveTo(-sw.r * 0.65, 0);
      ctx.lineTo(-sw.r * 1.3, -sw.r * 0.45 + wag * 0.5);
      ctx.lineTo(-sw.r * 1.3, sw.r * 0.45 + wag * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Corps
      ctx.beginPath();
      ctx.ellipse(0, 0, sw.r, sw.r * 0.66, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Oeil
      ctx.fillStyle = "#14161a";
      ctx.beginPath();
      ctx.arc(sw.r * 0.44, -sw.r * 0.14, sw.r * 0.14, 0, Math.PI * 2);
      ctx.fill();

      if (sw.anomaly === "glasses") {
        ctx.fillStyle = "#14161a";
        ctx.fillRect(sw.r * 0.16, -sw.r * 0.34, sw.r * 0.56, sw.r * 0.3);
      } else if (sw.anomaly === "antenna") {
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(sw.r * 0.25, -sw.r * 0.6);
        ctx.lineTo(sw.r * 0.65, -sw.r * 1.15);
        ctx.stroke();
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.arc(sw.r * 0.65, -sw.r * 1.15, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 36, s.H - 36, { scale: 0.54, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawDino(ctx, 40, s.H - 36, { scale: 0.52, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("MANCHE " + s.round + "/" + s.targetRounds + "  ERR:" + s.errors + "/" + s.maxErrors + "  PTS:" + s.score, 22, hudY);
  });
})();
