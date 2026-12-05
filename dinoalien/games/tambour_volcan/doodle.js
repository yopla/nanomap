// Rendu Stick/Doodle Tambours du Volcan (games/tambour_volcan/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("tambour_volcan", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    if (window.DinoAlienVisuals) {
      const dinoBaseY = Math.max((Number(s.safeTop) || 84) + 64, s.H * 0.36);
      for (const d of s.dinos) {
        const jump = Math.sin(Math.min(1, d.hop) * Math.PI) * 28;
        window.DinoAlienVisuals.drawDino(ctx, s.W * d.rx, dinoBaseY - jump, {
          scale: 0.82,
          doodle: true,
          flipX: d.flipX,
          time: s.time
        });
      }
    }

    for (const w of s.waves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, w.a);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const pad of s.pads) {
      const sc = 1 + pad.pulse * 0.14;
      ctx.save();
      ctx.translate(pad.x, pad.y);
      ctx.scale(sc, sc);
      ctx.fillStyle = pad.pulse > 0.2 ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, pad.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#14161a";
      ctx.font = "900 15px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(pad.label, 0, 2);
      ctx.restore();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "800 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("TAMBOURS DU VOLCAN (SANS CHRONO) • -> POUR REPRENDRE", 18, s.H - 22);
  });
})();
