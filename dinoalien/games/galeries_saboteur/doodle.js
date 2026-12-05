// Rendu Stick/Doodle Galeries Saboteur (games/galeries_saboteur/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const E = 1, N = 2, W = 4, S = 8;

  window.DinoAlienDoodles.register("galeries_saboteur", function (ctx, s, drawApi) {
    const WW = (s && s.W) || (drawApi && drawApi.W) || 600;
    const HH = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 520;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const availW = Math.max(200, WW - 20);
    const availH = Math.max(200, HH - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (WW - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, WW, HH);

    const cols = (s && s.COLS) || 7;
    const rows = (s && s.ROWS) || 5;
    const cell = 56;
    const bx = (vw - cols * cell) * 0.5;
    const by = 20;
    const board = (s && s.board) || [];

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, cols * cell, rows * cell);

    for (let r = 0; r < rows; r++) {
      const row = board[r] || [];
      for (let c = 0; c < cols; c++) {
        const cellObj = row[c] || { type: "empty", mask: 0 };
        const x = bx + c * cell;
        const y = by + r * cell;
        const cx = x + cell * 0.5;
        const cy = y + cell * 0.5;

        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);

        if (cellObj.type === "rock") {
          ctx.fillStyle = "#64748b";
          ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);
        } else if (cellObj.type === "goal") {
          ctx.fillStyle = "#eab308";
          ctx.fillRect(x + 6, y + 6, cell - 12, cell - 12);
        } else if (cellObj.type === "start" || cellObj.type === "tile") {
          const m = cellObj.mask || 0;
          ctx.strokeStyle = cellObj.type === "start" ? "#2563eb" : "#14161a";
          ctx.lineWidth = 6;
          ctx.beginPath();
          if (m & E) { ctx.moveTo(cx, cy); ctx.lineTo(cx + cell * 0.45, cy); }
          if (m & W) { ctx.moveTo(cx, cy); ctx.lineTo(cx - cell * 0.45, cy); }
          if (m & N) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - cell * 0.45); }
          if (m & S) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + cell * 0.45); }
          ctx.stroke();
        }
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CARTES:" + ((s && s.cardsUsed) || 0) + "/" + ((s && s.maxCards) || 20), 20, hudY);
  });
})();
