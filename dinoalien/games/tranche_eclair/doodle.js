// Rendu Stick/Doodle Tranche-Éclair (games/tranche_eclair/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("tranche_eclair", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Ligne de visée
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(s.px, s.py);
    ctx.lineTo(s.aimX, s.aimY);
    ctx.stroke();
    ctx.setLineDash([]);

    for (const en of s.entities) {
      if (en.kind === "dino") {
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r + 4, 0, Math.PI * 2);
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, en.x, en.y, { scale: 0.62, doodle: true, time: s.time });
        }
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#dc2626";
        ctx.font = "900 13px monospace";
        ctx.textAlign = "center";
        ctx.fillText(en.hp > 1 ? "M2" : "M", en.x, en.y + 4);
      }
    }

    for (const sl of s.slashes) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3 * Math.max(0.3, sl.life);
      ctx.beginPath();
      ctx.moveTo(sl.x1, sl.y1);
      ctx.lineTo(sl.x2, sl.y2);
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.78, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("KILLS:" + s.kills + "/" + s.targetKills + "  COMBO:x" + s.combo + "  ERR:" + s.errors + "/" + s.maxErrors, 20, hudY);
  });
})();
