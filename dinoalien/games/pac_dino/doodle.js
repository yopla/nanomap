// Rendu Stick/Doodle Pac-Dino (games/pac_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("pac_dino", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const cols = (s && s.cols) || 15;
    const rows = (s && s.rows) || 13;
    const topY = safeTop + 40;
    const cell = Math.floor(Math.min(Math.max(180, W - 28) / cols, Math.max(140, H - topY - 22) / rows));
    const ox = Math.floor((W - cell * cols) * 0.5);
    const oy = Math.floor(topY + (Math.max(140, H - topY - 22) - cell * rows) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const grid = (s && s.grid) || [];
    const dots = (s && s.dots) || [];
    for (let y = 0; y < grid.length; y++) {
      for (let x = 0; x < (grid[y] || []).length; x++) {
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (grid[y][x] === 1) {
          ctx.fillStyle = "#94a3b8";
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 2;
          ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
          ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
        } else if (dots[y] && dots[y][x] > 0) {
          ctx.fillStyle = "#14161a";
          ctx.beginPath();
          ctx.arc(px + cell * 0.5, py + cell * 0.5, dots[y][x] === 2 ? cell * 0.22 : cell * 0.1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    const pac = s && s.pac;
    if (pac) {
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + (pac.x + 0.5) * cell, oy + (pac.y + 0.5) * cell, cell * 0.36, 0.3, Math.PI * 2 - 0.3);
      ctx.lineTo(ox + (pac.x + 0.5) * cell, oy + (pac.y + 0.5) * cell);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const ghosts = (s && s.ghosts) || [];
    for (const g of ghosts) {
      ctx.fillStyle = (s && s.frightTimer > 0) ? "#38bdf8" : "#ef4444";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + (g.x + 0.5) * cell, oy + (g.y + 0.5) * cell, cell * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`GRAINES ${(s && s.dotsEaten) || 0}/${(s && s.totalDots) || 90}  VIES ${(s && s.lives) || 3}`, W * 0.5, safeTop + 22);
  });
})();
