// Rendu Stick/Doodle Reversi Spores (games/reversi_spores/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("reversi_spores", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const N = (s && s.N) || 6;
    const topY = safeTop + 44;
    const availW = Math.max(200, W - 32);
    const availH = Math.max(200, H - topY - 34);
    const boardPx = Math.min(availW, availH, 420);
    const cell = boardPx / N;
    const ox = (W - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, boardPx, boardPx);

    const board = (s && s.board) || [];
    let p1 = 0, p2 = 0;
    for (let r = 0; r < N; r++) {
      const row = board[r] || [];
      for (let c = 0; c < N; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, cell, cell);
        const v = row[c];
        if (v === 1 || v === 2) {
          if (v === 1) p1++; else p2++;
          ctx.fillStyle = v === 1 ? "#0284c7" : "#c026d3";
          ctx.beginPath();
          ctx.arc(x + cell * 0.5, y + cell * 0.5, cell * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CYAN:" + p1 + "  ALIEN:" + p2, 18, Math.round(safeTop + 20));
  });
})();
