// Rendu Stick/Doodle Fourmis Phéromones (games/fourmis_pheromones/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("fourmis_pheromones", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const playTop = safeTop + 40;
    const COLS = 28, ROWS = 22, CELL = 16;
    const VW = COLS * CELL, VH = ROWS * CELL;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(180, H - playTop - 32);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + 22 + (availH - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, VW, VH);

    const grid = (s && s.grid) || [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const v = grid[r * COLS + c] || 0;
        if (v > 0.08) {
          ctx.fillStyle = "#0891b2";
          ctx.fillRect(c * CELL + 2, r * CELL + 2, CELL - 4, CELL - 4);
        }
      }
    }

    // Nid & gisements
    ctx.fillStyle = "#9333ea";
    ctx.beginPath();
    ctx.arc(56, VH * 0.5, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#eab308";
    ctx.beginPath();
    ctx.arc(VW - 58, 74, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(VW - 58, VH - 74, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ants = (s && s.ants) || [];
    for (const ant of ants) {
      ctx.fillStyle = ant.carrying ? "#eab308" : "#14161a";
      ctx.beginPath();
      ctx.arc(ant.x, ant.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("MIETTES:" + ((s && s.delivered) || 0) + "/" + ((s && s.targetDelivered) || 20), 20, playTop + 6);
  });
})();
