// Rendu Stick/Doodle Combo Bonbons (games/combo_bonbons/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const PALETTE = ["#0284c7", "#db2777", "#16a34a", "#ca8a04", "#7c3aed"];

  window.DinoAlienDoodles.register("combo_bonbons", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const N = (s && s.N) || 7;
    const topY = safeTop + 42;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - topY - 24);
    const boardPx = Math.min(availW, availH, 460);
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
        const t = row[c];
        if (typeof t !== "number" || t < 0) continue;
        const cx = ox + (c + 0.5) * cell;
        const cy = oy + (r + 0.5) * cell;
        ctx.fillStyle = PALETTE[t % PALETTE.length];
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (s && s.selected) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3.5;
      ctx.strokeRect(ox + s.selected.c * cell + 3, oy + s.selected.r * cell + 3, cell - 6, cell - 6);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("GEMMES:" + ((s && s.cleared) || 0) + "/" + ((s && s.targetCleared) || 40), 18, Math.round(safeTop + 20));
  });
})();
