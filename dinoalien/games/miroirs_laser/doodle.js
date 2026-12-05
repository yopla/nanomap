// Rendu Stick/Doodle Optique Laser (games/miroirs_laser/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("miroirs_laser", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 24);
    const playTop = hudY + 34;
    const playBot = s.H - 30;
    const availW = Math.max(180, s.W - 32);
    const availH = Math.max(180, playBot - playTop);
    const boardSize = Math.min(availW, availH, 432);
    const cell = boardSize / s.gridSize;
    const ox = Math.round((s.W - boardSize) * 0.5);
    const oy = Math.round(playTop + (availH - boardSize) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ox, oy, boardSize, boardSize);
    ctx.strokeStyle = "rgba(20, 22, 26, 0.25)";
    ctx.lineWidth = 1;
    for (let i = 1; i < s.gridSize; i++) {
      const p = i * cell;
      ctx.beginPath(); ctx.moveTo(ox + p, oy); ctx.lineTo(ox + p, oy + boardSize); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox, oy + p); ctx.lineTo(ox + boardSize, oy + p); ctx.stroke();
    }

    // Roches
    ctx.fillStyle = "#14161a";
    for (const r of s.rocks) {
      ctx.fillRect(ox + r.x * cell + 5, oy + r.y * cell + 5, cell - 10, cell - 10);
    }

    // Faisceau
    if (s.beamPts.length >= 2) {
      ctx.strokeStyle = s.hitCrystal ? "#16a34a" : "#dc2626";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      s.beamPts.forEach((p, idx) => {
        const px = ox + p.x * cell;
        const py = oy + p.y * cell;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    // Émetteur & Cristal
    const ex = ox + (s.emitter.x + 0.5) * cell;
    const ey = oy + (s.emitter.y + 0.5) * cell;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, ex, ey, { scale: Math.min(0.45, cell / 120), doodle: true, time: s.time });
    }
    const tx = ox + (s.target.x + 0.5) * cell;
    const ty = oy + (s.target.y + 0.5) * cell;
    ctx.strokeStyle = s.hitCrystal ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(tx, ty, cell * 0.38, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, tx, ty, { scale: Math.min(0.52, cell / 100), doodle: true, time: s.time });
    }

    // Miroirs
    ctx.lineCap = "round";
    for (const m of s.mirrors) {
      const mx = ox + (m.x + 0.5) * cell;
      const my = oy + (m.y + 0.5) * cell;
      const rad = cell * 0.3;
      const dy = m.type === "/" ? -rad : rad;
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(mx - rad, my - dy);
      ctx.lineTo(mx + rad, my + dy);
      ctx.stroke();
    }

    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox + s.curX * cell + 2, oy + s.curY * cell + 2, cell - 4, cell - 4);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("LASER NIV:" + Math.min(s.levelCount, s.levelIdx + 1) + "/" + s.levelCount + " CLICS:" + s.totalClicks, 20, hudY);
  });
})();
