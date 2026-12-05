// Rendu Stick/Doodle Glisse Rangées (games/glisse_rangees/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const DOODLE_COLS = ["#2563eb", "#16a34a", "#a855f7", "#dc2626", "#eab308"];

  window.DinoAlienDoodles.register("glisse_rangees", function (ctx, s, drawApi) {
    const W = (s && s.W) || (drawApi && drawApi.W) || 600;
    const H = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 480;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const N = (s && s.N) || 6;
    const cell = 60;
    const bx = (vw - N * cell) * 0.5;
    const by = 48;
    const grid = (s && s.grid) || [];

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, N * cell, N * cell);

    for (let r = 0; r < N; r++) {
      const row = grid[r] || [];
      for (let c = 0; c < N; c++) {
        const v = row[c];
        const x = bx + c * cell + 5;
        const y = by + r * cell + 5;
        if (typeof v === "number" && v >= 0) {
          ctx.fillStyle = DOODLE_COLS[v % DOODLE_COLS.length];
          ctx.fillRect(x, y, cell - 10, cell - 10);
        }
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.8;
        ctx.strokeRect(x, y, cell - 10, cell - 10);
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TUILES:" + ((s && s.cleared) || 0) + "/" + ((s && s.targetTiles) || 30), 20, hudY);
  });
})();
