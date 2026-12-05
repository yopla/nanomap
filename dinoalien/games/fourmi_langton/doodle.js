// Rendu Stick/Doodle Fourmi de Langton (games/fourmi_langton/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("fourmi_langton", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const G = (s && s.gridSize) || 9;
    const topY = safeTop + 40;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - topY - 72);
    const boardSize = Math.min(availW, availH);
    const cell = boardSize / G;
    const ox = (W - boardSize) * 0.5;
    const oy = topY + (availH - boardSize) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#eef1f5";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(ox, oy, boardSize, boardSize);
    ctx.strokeRect(ox, oy, boardSize, boardSize);

    const grid = s && s.grid ? s.grid : null;
    for (let y = 0; y < G; y++) {
      for (let x = 0; x < G; x++) {
        const val = grid ? grid[y * G + x] : 0;
        const cx = ox + x * cell;
        const cy = oy + y * cell;
        if (val === -1) {
          ctx.fillStyle = "#64748b";
          ctx.fillRect(cx + 2, cy + 2, cell - 4, cell - 4);
        } else if (val === 1) {
          ctx.fillStyle = "#a3e635";
          ctx.fillRect(cx + 2, cy + 2, cell - 4, cell - 4);
        }
        ctx.strokeStyle = "rgba(20, 22, 26, 0.2)";
        ctx.lineWidth = 1;
        ctx.strokeRect(cx, cy, cell, cell);
      }
    }

    const eggs = s && s.eggsLeft ? s.eggsLeft : [];
    for (const ek of eggs) {
      const p = String(ek).split(",");
      const ex = ox + (Number(p[0]) + 0.5) * cell;
      const ey = oy + (Number(p[1]) + 0.5) * cell;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ex, ey, cell * 0.22, cell * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const ant = (s && s.ant) || { x: 2, y: 4 };
    if (ant.x >= 0 && ant.x < G && ant.y >= 0 && ant.y < G) {
      const ax = ox + (ant.x + 0.5) * cell;
      const ay = oy + (ant.y + 0.5) * cell;
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(ax, ay, cell * 0.26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("NIV:" + (((s && s.levelIdx) || 0) + 1) + "/3", 18, safeTop + 20);
  });
})();
