// Rendu Stick/Doodle Ascension Stomp (games/stomp_ascension/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("stomp_ascension", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const ratio = Math.min(1, s.altitude / Math.max(1, s.targetAltitude));

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Plateformes encre
    for (const pl of s.plats) {
      if (pl.y < top - 10 || pl.y > s.H + 20) continue;
      if (pl.type === "spring") ctx.fillStyle = "#16a34a";
      else if (pl.type === "broken") ctx.fillStyle = "#dc2626";
      else ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = pl.type === "moving" ? 3 : 2;
      ctx.fillRect(pl.x - pl.w * 0.5, pl.y - pl.h * 0.5, pl.w, pl.h);
      ctx.strokeRect(pl.x - pl.w * 0.5, pl.y - pl.h * 0.5, pl.w, pl.h);
    }

    for (const en of s.enemies) {
      if (en.y < top - 10) continue;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (ratio > 0.72 && window.DinoAlienVisuals) {
      const saucY = hudY + 40 - (1 - ratio) * 180;
      window.DinoAlienVisuals.drawAlienHero(ctx, s.W * 0.5, saucY, { scale: 0.72, doodle: true, time: s.time });
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, s.px, s.py, { scale: 0.68, flipX: s.flipX, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("ALT:" + Math.round(ratio * 100) + "%  VIES:" + s.lives + "  PTS:" + Math.round(s.score), 22, hudY);
  });
})();
