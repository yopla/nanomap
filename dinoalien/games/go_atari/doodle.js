// Rendu Stick/Doodle Atari-Go (games/go_atari/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("go_atari", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const N = (s && s.N) || 7;
    const topY = safeTop + 44;
    const availW = Math.max(200, W - 36);
    const availH = Math.max(200, H - topY - 38);
    const boardPx = Math.min(availW, availH, 420);
    const step = boardPx / N;
    const ox = (W - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, boardPx, boardPx);

    const startX = ox + step * 0.5;
    const startY = oy + step * 0.5;
    const span = step * (N - 1);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < N; i++) {
      const p = i * step;
      ctx.beginPath();
      ctx.moveTo(startX, startY + p);
      ctx.lineTo(startX + span, startY + p);
      ctx.moveTo(startX + p, startY);
      ctx.lineTo(startX + p, startY + span);
      ctx.stroke();
    }

    const board = (s && s.board) || [];
    for (let r = 0; r < N; r++) {
      const row = board[r] || [];
      for (let c = 0; c < N; c++) {
        const v = row[c];
        if (v !== 1 && v !== 2) continue;
        ctx.fillStyle = v === 1 ? "#0284c7" : "#e11d48";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(startX + c * step, startY + r * step, step * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ATARI-GO 7x7 COUPS:" + ((s && s.moves) || 0), 18, Math.round(safeTop + 20));
  });
})();
