// Rendu Stick/Doodle Puits de Gravité (games/puits_gravite/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("puits_gravite", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const playTop = safeTop + 40;
    const VW = 440, PLAY_H = 304, VH = 356;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 28);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + 18 + (availH - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, VW, PLAY_H);

    // Portail à droite
    ctx.fillStyle = "#16a34a";
    ctx.beginPath();
    ctx.arc(392, 152, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const wells = (s && s.wells) || [];
    for (const w of wells) {
      ctx.fillStyle = "#9333ea";
      ctx.beginPath();
      ctx.arc(w.x, w.y, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (s && s.comet) {
      ctx.fillStyle = "#eab308";
      ctx.beginPath();
      ctx.arc(s.comet.x, s.comet.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.strokeRect(145, PLAY_H + 10, 150, 38);
    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TIRER", 220, PLAY_H + 29);

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("NIV:" + (((s && s.level) || 0) + 1) + "/3  PUITS:" + wells.length, 18, playTop + 4);
  });
})();
