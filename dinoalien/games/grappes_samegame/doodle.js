// Rendu Stick/Doodle Grappes SameGame (games/grappes_samegame/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const DOODLE_COLS = ["#2563eb", "#16a34a", "#dc2626", "#eab308"];

  window.DinoAlienDoodles.register("grappes_samegame", function (ctx, s, drawApi) {
    const W = (s && s.W) || (drawApi && drawApi.W) || 600;
    const H = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 500;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const cols = (s && s.COLS) || 10;
    const rows = (s && s.ROWS) || 8;
    const cell = 42;
    const bx = (vw - cols * cell) * 0.5;
    const by = 64;
    const grid = (s && s.grid) || [];

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, cols * cell, rows * cell);

    for (let r = 0; r < rows; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < cols; c++) {
        const v = row[c];
        if (typeof v !== "number" || v < 0) continue;
        ctx.fillStyle = DOODLE_COLS[v % DOODLE_COLS.length];
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.6;
        const x = bx + c * cell + 4;
        const y = by + r * cell + 4;
        ctx.fillRect(x, y, cell - 8, cell - 8);
        ctx.strokeRect(x, y, cell - 8, cell - 8);
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SCORE:" + ((s && s.score) || 0) + "/" + ((s && s.targetScore) || 1200), 20, hudY);
  });
})();
