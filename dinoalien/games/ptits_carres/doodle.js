// Rendu Stick/Doodle P'tits Carrés (games/ptits_carres/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("ptits_carres", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 24);
    const playTop = hudY + 40;
    const playBot = s.H - 36;
    const availW = Math.max(160, s.W - 56);
    const availH = Math.max(160, playBot - playTop);
    const boardSize = Math.min(availW, availH, 420);
    const ox = Math.round((s.W - boardSize) * 0.5);
    const oy = Math.round(playTop + (availH - boardSize) * 0.5);
    const cell = boardSize / s.gridSize;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Grille pointillée légère
    ctx.strokeStyle = "rgba(20, 22, 26, 0.2)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 5]);
    for (let i = 0; i <= s.gridSize; i++) {
      const p = i * cell;
      ctx.beginPath(); ctx.moveTo(ox, oy + p); ctx.lineTo(ox + boardSize, oy + p); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox + p, oy); ctx.lineTo(ox + p, oy + boardSize); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Cases
    for (let x = 0; x < s.gridSize; x++) {
      for (let y = 0; y < s.gridSize; y++) {
        const owner = s.boxes[x][y];
        if (!owner) continue;
        const cx = ox + (x + 0.5) * cell;
        const cy = oy + (y + 0.5) * cell;
        ctx.strokeStyle = owner === 1 ? "#16a34a" : "#dc2626";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ox + x * cell + 6, oy + y * cell + 6, cell - 12, cell - 12);
        if (owner === 1 && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, cx, cy, { scale: Math.min(0.65, cell / 115), doodle: true, time: s.time + x });
        } else {
          ctx.fillStyle = owner === 1 ? "#16a34a" : "#dc2626";
          ctx.font = "900 " + Math.round(cell * 0.28) + "px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(owner === 1 ? "OK" : "BOT", cx, cy);
        }
      }
    }

    // Segments
    ctx.lineCap = "round";
    for (let x = 0; x <= s.gridSize; x++) {
      for (let y = 0; y <= s.gridSize; y++) {
        for (let z = 0; z < 2; z++) {
          const owner = s.lines[x][y][z];
          if (!owner) continue;
          const ax = ox + x * cell;
          const ay = oy + y * cell;
          const bx = z === 0 ? ax + cell : ax;
          const by = z === 1 ? ay + cell : ay;
          ctx.strokeStyle = owner === 1 ? "#16a34a" : "#dc2626";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();
        }
      }
    }

    if (!s.finished && s.turn === 1 && s.hoverEdge && s.lines[s.hoverEdge.x][s.hoverEdge.y][s.hoverEdge.z] === 0) {
      const ax = ox + s.hoverEdge.x * cell;
      const ay = oy + s.hoverEdge.y * cell;
      const bx = s.hoverEdge.z === 0 ? ax + cell : ax;
      const by = s.hoverEdge.z === 1 ? ay + cell : ay;
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (let x = 0; x <= s.gridSize; x++) {
      for (let y = 0; y <= s.gridSize; y++) {
        ctx.fillStyle = "#14161a";
        ctx.beginPath();
        ctx.arc(ox + x * cell, oy + y * cell, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 36, hudY + 6, { scale: 0.55, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TOI:" + s.playerBoxes + "/" + s.winTarget + "  BOT:" + s.botBoxes, 22, hudY);

    ctx.font = "700 13px monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = s.turn === 1 ? "#16a34a" : "#dc2626";
    ctx.fillText(s.turn === 1 ? "TOUR: TOI" : "TOUR: BOT", s.W * 0.5, s.H - 18);
  });
})();
