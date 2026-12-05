// Rendu Stick/Doodle Escarmouche Laby (games/escarmouche_laby/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("escarmouche_laby", function (ctx, s, drawApi) {
    const N = 13;
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const gridTop = top + 38;
    const ctrlH = Math.max(84, Math.min(114, s.H * 0.16));
    const availH = Math.max(180, s.H - ctrlH - gridTop - 10);
    const availW = Math.max(200, s.W - 24);
    const cell = Math.floor(Math.min(availW / N, availH / N));
    const gridSize = cell * N;
    const ox = (s.W - gridSize) * 0.5;
    const oy = gridTop + (availH - gridSize) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (s.maze[y][x] === 1) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        } else {
          ctx.strokeStyle = "rgba(20,22,26,0.16)";
          ctx.lineWidth = 1;
          ctx.strokeRect(px, py, cell, cell);
        }
      }
    }

    for (const t of s.turrets) {
      const tx = ox + t.x * cell;
      const ty = oy + t.y * cell;
      const r = cell * 0.32;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.fillRect(tx - r, ty - r, r * 2, r * 2);
      ctx.strokeRect(tx - r, ty - r, r * 2, r * 2);
    }

    for (const b of s.bullets) {
      ctx.fillStyle = b.from === "player" ? "#16a34a" : "#dc2626";
      ctx.beginPath();
      ctx.arc(ox + b.x * cell, oy + b.y * cell, Math.max(3, cell * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }

    const plX = ox + s.player.x * cell;
    const plY = oy + s.player.y * cell;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, plX, plY, { scale: Math.max(0.32, cell / 64), doodle: true, time: s.time });
    } else {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(plX, plY, cell * 0.34, 0, Math.PI * 2);
      ctx.stroke();
    }

    const ctrlY = gridTop + availH + 6;
    const bSize = Math.max(36, Math.min(48, ctrlH * 0.42));
    const dpadCx = Math.max(ox + bSize * 1.4, Math.min(s.W * 0.28, ox + 104));
    const dpadCy = ctrlY + ctrlH * 0.48;
    const padBtns = [
      ["◀", dpadCx - bSize * 1.5, dpadCy - bSize * 0.5],
      ["▶", dpadCx + bSize * 0.5, dpadCy - bSize * 0.5],
      ["▲", dpadCx - bSize * 0.5, dpadCy - bSize * 1.0],
      ["▼", dpadCx - bSize * 0.5, dpadCy]
    ];
    ctx.strokeStyle = "#14161a";
    ctx.fillStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [lbl, bx, by] of padBtns) {
      ctx.strokeRect(bx, by, bSize, bSize);
      ctx.fillText(lbl, bx + bSize * 0.5, by + bSize * 0.5);
    }
    const fireX = Math.min(s.W - 104, Math.max(s.W * 0.66, ox + gridSize - 94));
    const fireY = dpadCy - 32;
    ctx.strokeStyle = "#dc2626";
    ctx.strokeRect(fireX, fireY, 90, 64);
    ctx.fillStyle = "#dc2626";
    ctx.fillText("TIR", fireX + 45, fireY + 32);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("CIBLES:" + s.destroyed + "/" + s.targetTurrets + " PTS:" + s.score + " VIES:" + s.lives, Math.max(16, ox), hudY);
  });
})();
