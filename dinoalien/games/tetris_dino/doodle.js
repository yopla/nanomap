// Rendu Stick/Doodle Tetris Dino (games/tetris_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("tetris_dino", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const cols = (s && s.cols) || 10;
    const rows = (s && s.rows) || 18;
    const topY = safeTop + 40;
    const availH = Math.max(180, H - topY - 22);
    const cell = Math.floor(Math.min(availH / rows, Math.max(160, W - 36) / (cols + 4)));
    const ox = Math.floor((W - cell * cols) * 0.5);
    const oy = Math.floor(topY + (availH - cell * rows) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#eef2f6";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(ox, oy, cell * cols, cell * rows);
    ctx.strokeRect(ox, oy, cell * cols, cell * rows);

    const board = (s && s.board) || [];
    for (let y = 0; y < board.length; y++) {
      for (let x = 0; x < (board[y] || []).length; x++) {
        if (!board[y][x]) continue;
        ctx.fillStyle = "#38bdf8";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.5;
        ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        ctx.strokeRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
      }
    }

    const p = s && s.piece;
    if (p && p.mat) {
      for (let y = 0; y < p.mat.length; y++) {
        for (let x = 0; x < p.mat[y].length; x++) {
          if (!p.mat[y][x]) continue;
          const by = p.y + y;
          if (by >= 0) {
            ctx.fillStyle = "#facc15";
            ctx.strokeStyle = "#14161a";
            ctx.lineWidth = 1.5;
            ctx.fillRect(ox + (p.x + x) * cell + 1, oy + by * cell + 1, cell - 2, cell - 2);
            ctx.strokeRect(ox + (p.x + x) * cell + 1, oy + by * cell + 1, cell - 2, cell - 2);
          }
        }
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`LIGNES ${(s && s.linesCleared) || 0}/${(s && s.targetLines) || 6}`, W * 0.5, safeTop + 22);
  });
})();
