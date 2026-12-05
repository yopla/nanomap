// Rendu Stick/Doodle Robots Tactiques (games/robots_tactiques/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("robots_tactiques", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const gridSize = (s && s.gridSize) || 15;
    const topY = safeTop + 40;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - topY - 66);
    const boardSize = Math.min(availW, availH);
    const cell = boardSize / gridSize;
    const ox = (W - boardSize) * 0.5;
    const oy = topY + (availH - boardSize) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#eef1f5";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(ox, oy, boardSize, boardSize);
    ctx.strokeRect(ox, oy, boardSize, boardSize);

    ctx.strokeStyle = "rgba(20, 22, 26, 0.14)";
    ctx.lineWidth = 1;
    for (let i = 1; i < gridSize; i++) {
      ctx.beginPath(); ctx.moveTo(ox + i * cell, oy); ctx.lineTo(ox + i * cell, oy + boardSize); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, oy + i * cell); ctx.lineTo(ox + boardSize, oy + i * cell); ctx.stroke();
    }

    const mines = s && s.mines ? s.mines : [];
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2;
    for (const mk of mines) {
      const p = String(mk).split(",");
      const cx = ox + (Number(p[0]) + 0.5) * cell;
      const cy = oy + (Number(p[1]) + 0.5) * cell;
      ctx.beginPath(); ctx.arc(cx, cy, cell * 0.3, 0, Math.PI * 2); ctx.stroke();
    }

    const debris = s && s.debris ? s.debris : [];
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    for (const dk of debris) {
      const p = String(dk).split(",");
      const cx = ox + (Number(p[0]) + 0.5) * cell;
      const cy = oy + (Number(p[1]) + 0.5) * cell;
      const r = cell * 0.25;
      ctx.beginPath();
      ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
      ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
      ctx.stroke();
    }

    const bots = (s && s.bots) || [];
    for (const b of bots) {
      const cx = ox + (b.x + 0.5) * cell;
      const cy = oy + (b.y + 0.5) * cell;
      const r = cell * 0.32;
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.strokeRect(cx - r, cy - r, r * 2, r * 2);
    }

    const pl = (s && s.player) || { x: Math.floor(gridSize / 2), y: Math.floor(gridSize / 2) };
    const px = ox + (pl.x + 0.5) * cell;
    const py = oy + (pl.y + 0.5) * cell;
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(px, py, cell * 0.36, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("BOTS:" + bots.length + "  TP:" + ((s && s.teleportsLeft) || 0), 18, safeTop + 20);
  });
})();
