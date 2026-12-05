// Rendu Stick/Doodle Automate de Vie (games/automate_vie/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("automate_vie", function (ctx, s, drawApi) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const cols = (s && s.cols) || 18;
    const rows = (s && s.rows) || 14;
    const cell = (s && s.cell) || 24;
    const padX = (s && s.padX) || 12;
    const padY = (s && s.padY) || 10;
    const vw = (s && s.vw) || (cols * cell + padX * 2);
    const vh = (s && s.vh) || (rows * cell + padY * 2 + 56);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - topY - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 12) - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#eef1f5";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.4;
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeRect(0, 0, vw, vh);

    // Grille
    ctx.strokeStyle = "rgba(20, 22, 26, 0.2)";
    ctx.lineWidth = 1;
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(padX, padY + r * cell);
      ctx.lineTo(padX + cols * cell, padY + r * cell);
      ctx.stroke();
    }
    for (let c = 0; c <= cols; c++) {
      ctx.beginPath();
      ctx.moveTo(padX + c * cell, padY);
      ctx.lineTo(padX + c * cell, padY + rows * cell);
      ctx.stroke();
    }

    // Cibles
    for (const t of (s && s.targets) || []) {
      ctx.fillStyle = t.hit ? "#16a34a" : "#facc15";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(padX + (t.c + 0.5) * cell, padY + (t.r + 0.5) * cell, cell * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cellules
    const grid = (s && s.grid) || [];
    for (let r = 0; r < rows && r < grid.length; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < cols && c < row.length; c++) {
        if (row[c] === 1) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(padX + c * cell + 3, padY + r * cell + 3, cell - 6, cell - 6);
        }
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const gen = (s && s.gen) || 0;
    const maxGen = (s && s.maxGen) || 60;
    const hits = ((s && s.targets) || []).filter((t) => t.hit).length;
    ctx.fillText("CONWAY: CIBLES " + hits + "/3  GÉN " + gen + "/" + maxGen, 18, hudY);
  });
})();
