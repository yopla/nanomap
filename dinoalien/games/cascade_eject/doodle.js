// Rendu Stick/Doodle Cascade d'Œufs (games/cascade_eject/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("cascade_eject", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const n = s.gridSize || 8;
    const availW = Math.max(200, s.W - 28);
    const availH = Math.max(200, s.H - top - 96);
    const boardPx = Math.min(availW, availH);
    const cell = boardPx / n;
    const ox = (s.W - boardPx) * 0.5;
    const oy = top + 38 + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    let inZoneCount = 0;
    for (let x = 0; x < n; x++) {
      for (let y = 0; y < n; y++) {
        const px = ox + x * cell;
        const py = oy + (n - 1 - y) * cell;
        const inBlue = s.stage === 1 ? (x + y <= 1) : (x <= 1 && y <= 1);
        ctx.fillStyle = inBlue ? "rgba(220, 38, 38, 0.16)" : "#ffffff";
        ctx.strokeStyle = inBlue ? "#dc2626" : "#14161a";
        ctx.lineWidth = inBlue ? 2 : 1.2;
        ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
      }
    }

    for (const b of s.eggs.values()) {
      const inBlue = s.stage === 1 ? (b.x + b.y <= 1) : (b.x <= 1 && b.y <= 1);
      if (inBlue) inZoneCount++;
      const cx = ox + (b.vx + 0.5) * cell;
      const cy = oy + (n - 0.5 - b.vy) * cell;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = inBlue ? "#dc2626" : "#16a34a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cx, cy, cell * 0.28, cell * 0.36, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ZONE:" + inZoneCount + "  NIV:" + s.stage + "/2  COUPS:" + s.moves, 20, hudY);
  });
})();
