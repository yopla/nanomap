// Rendu Stick/Doodle Bomberman Néon (games/bomberman_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("bomberman_dino", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const gridTop = safeTop + 36;
    const ctrlH = Math.max(92, Math.min(120, s.H * 0.17));
    const gridAvailH = Math.max(180, s.H - ctrlH - gridTop - 10);
    const gridAvailW = Math.max(220, s.W - 24);
    const cell = Math.floor(Math.min(gridAvailW / 11, gridAvailH / 9));
    const gridW = cell * 11;
    const gridH = cell * 9;
    const ox = (s.W - gridW) * 0.5;
    const oy = gridTop + (gridAvailH - gridH) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 11; c++) {
        const x = ox + c * cell;
        const y = oy + r * cell;
        const v = s.grid[r][c];
        if (v === 1) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(x + 1, y + 1, cell - 2, cell - 2);
        } else if (v === 2) {
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6);
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 3);
          ctx.lineTo(x + cell - 3, y + cell - 3);
          ctx.stroke();
        } else {
          ctx.strokeStyle = "rgba(20,22,26,0.18)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, cell, cell);
        }
      }
    }

    for (const it of s.items) {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(ox + (it.c + 0.5) * cell, oy + (it.r + 0.5) * cell, cell * 0.22, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of s.bombs) {
      ctx.fillStyle = "#14161a";
      ctx.beginPath();
      ctx.arc(ox + (b.c + 0.5) * cell, oy + (b.r + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const fl of s.flames) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.strokeRect(ox + fl.c * cell + 3, oy + fl.r * cell + 3, cell - 6, cell - 6);
    }

    for (const m of s.monsters) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(ox + m.x * cell, oy + m.y * cell, cell * 0.32, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, ox + s.player.x * cell, oy + s.player.y * cell, { scale: Math.max(0.36, cell / 64), doodle: true, time: s.time });
    }

    const ctrlY = gridTop + gridAvailH + 6;
    const bSize = Math.max(40, Math.min(54, ctrlH * 0.44));
    const dpadCx = Math.max(ox + bSize * 1.4, Math.min(s.W * 0.3, ox + 110));
    const dpadCy = ctrlY + ctrlH * 0.48;
    const padBtns = [
      ["◀", dpadCx - bSize * 1.55, dpadCy - bSize * 0.5],
      ["▶", dpadCx + bSize * 0.55, dpadCy - bSize * 0.5],
      ["▲", dpadCx - bSize * 0.5, dpadCy - bSize * 1.05],
      ["▼", dpadCx - bSize * 0.5, dpadCy + bSize * 0.05]
    ];
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [lbl, bx, by] of padBtns) {
      ctx.strokeRect(bx, by, bSize, bSize);
      ctx.fillText(lbl, bx + bSize * 0.5, by + bSize * 0.5);
    }
    const bombX = Math.min(s.W - 96, Math.max(s.W * 0.68, ox + gridW - 88));
    const bombY = dpadCy - 34;
    ctx.strokeStyle = "#dc2626";
    ctx.strokeRect(bombX, bombY, 84, 68);
    ctx.fillStyle = "#dc2626";
    ctx.fillText("BOMB", bombX + 42, bombY + 34);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("KILLS:" + s.kills + "/" + s.targetKills + " PTS:" + s.score + " HP:" + s.lives, Math.max(16, ox), hudY);
  });
})();
