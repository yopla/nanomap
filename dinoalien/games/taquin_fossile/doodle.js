// Rendu Stick/Doodle Taquin Fossile (games/taquin_fossile/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("taquin_fossile", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const N = (s && s.N) || 3;
    const topY = safeTop + 44;
    const availW = Math.max(200, W - 32);
    const availH = Math.max(200, H - topY - 30);
    const boardPx = Math.min(availW, availH, 420);
    const cell = boardPx / N;
    const ox = (W - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox, oy, boardPx, boardPx);

    const tiles = (s && s.tiles) || [0, 1, 2, 3, 4, 5, 6, 7, 8];
    const hole = N * N - 1;
    for (let i = 0; i < tiles.length; i++) {
      const id = tiles[i];
      const r = Math.floor(i / N);
      const c = i % N;
      const x = ox + c * cell;
      const y = oy + r * cell;
      if (id === hole) {
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(x + 4, y + 4, cell - 8, cell - 8);
        continue;
      }
      ctx.fillStyle = id === i ? "#bbf7d0" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(x + 3, y + 3, cell - 6, cell - 6);
      ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);

      ctx.fillStyle = "#14161a";
      ctx.font = "900 22px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(id + 1), x + cell * 0.5, y + cell * 0.5);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TAQUIN COUPS:" + ((s && s.moves) || 0), 18, Math.round(safeTop + 20));
  });
})();
