// Rendu Stick/Doodle Inondation Chroma (games/inondation_couleurs/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const PALETTE = ["#2563eb", "#db2777", "#16a34a", "#eab308", "#7c3aed"];

  window.DinoAlienDoodles.register("inondation_couleurs", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const size = Math.max(1, (s && s.size) || 10);
    const colorCount = Math.max(1, (s && s.colorCount) || 5);
    const grid = (s && s.grid) || [];
    const territory = (s && s.territory) || [];

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const availW = Math.max(140, W - 32);
    const availH = Math.max(140, H - topY - 120);
    const boardSize = Math.floor(Math.min(availW, availH, 420));
    const bx = Math.round((W - boardSize) * 0.5);
    const by = Math.round(topY + 34 + (availH - boardSize) * 0.5);
    const cell = boardSize / size;

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(bx, by, boardSize, boardSize);

    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        const val = grid[idx] !== undefined ? grid[idx] : (r + c) % colorCount;
        ctx.fillStyle = PALETTE[val % PALETTE.length];
        ctx.fillRect(bx + c * cell + 1, by + r * cell + 1, cell - 2, cell - 2);
        if (territory[idx]) {
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(bx + c * cell + 2, by + r * cell + 2, cell - 4, cell - 4);
        }
      }
    }

    const btnY = by + boardSize + 40;
    const gap = Math.min(72, Math.max(44, (W - 40) / colorCount));
    const startX = W * 0.5 - ((colorCount - 1) * gap) * 0.5;
    for (let i = 0; i < colorCount; i++) {
      ctx.fillStyle = PALETTE[i % PALETTE.length];
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(startX + i * gap, btnY, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText("COUPS:" + ((s && s.moves) || 0) + "/" + ((s && s.maxMoves) || 22) + "  CASES:" + ((s && s.floodedCount) || 0) + "/" + (size * size), W * 0.5, topY + 14);
  });
})();
