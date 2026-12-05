// Rendu Stick/Doodle Fusion Addition (games/fusion_addition/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("fusion_addition", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const N = (s && s.N) || 4;
    const topY = safeTop + 44;
    const availW = Math.max(200, W - 32);
    const availH = Math.max(200, H - topY - 36);
    const boardPx = Math.min(availW, availH, 410);
    const cell = boardPx / N;
    const ox = (W - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, boardPx, boardPx);

    const grid = (s && s.grid) || [];
    for (let r = 0; r < N; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < N; c++) {
        const x = ox + c * cell + 4;
        const y = oy + r * cell + 4;
        const sz = cell - 8;
        const v = row[c] || 0;
        ctx.fillStyle = v >= 64 ? "#fde047" : (v > 0 ? "#ffffff" : "#cbd5e1");
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.fillRect(x, y, sz, sz);
        ctx.strokeRect(x, y, sz, sz);
        if (v > 0) {
          ctx.fillStyle = "#14161a";
          ctx.font = "900 18px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(v), x + sz * 0.5, y + sz * 0.5);
        }
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("OEUF MAX:" + ((s && s.maxTile) || 2) + "/128", 18, Math.round(safeTop + 20));
  });
})();
