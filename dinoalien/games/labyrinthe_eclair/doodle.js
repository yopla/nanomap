// Rendu Stick/Doodle Labyrinthe Éclair (games/labyrinthe_eclair/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("labyrinthe_eclair", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const minY = top + 40;
    const viewH = Math.max(200, s.H - minY);
    const cx = s.W * 0.5;
    const cy = minY + viewH * 0.5;
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, minY, s.W, s.H - minY);
    ctx.clip();

    const fullScale = Math.min(s.W - 36, viewH - 36) / s.size;
    const blend = Math.max(0, Math.min(1, (s.zoom - fullScale) / Math.max(1, s.targetZoom - fullScale)));
    const mazeCenterTx = cx - s.size * s.zoom * 0.5;
    const mazeCenterTy = cy - s.size * s.zoom * 0.5;
    const playerTx = cx - (s.pos.x + 0.5) * s.zoom;
    const playerTy = cy - (s.pos.y + 0.5) * s.zoom;
    const tx = mazeCenterTx * (1 - blend) + playerTx * blend;
    const ty = mazeCenterTy * (1 - blend) + playerTy * blend;

    const minX = Math.max(0, Math.floor(-tx / s.zoom) - 1);
    const maxX = Math.min(s.size - 1, Math.ceil((s.W - tx) / s.zoom) + 1);
    const minGY = Math.max(0, Math.floor((minY - ty) / s.zoom) - 1);
    const maxGY = Math.min(s.size - 1, Math.ceil((s.H - ty) / s.zoom) + 1);

    for (let y = minGY; y <= maxGY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const v = s.grid[y][x];
        const sx = tx + x * s.zoom;
        const sy = ty + y * s.zoom;
        if (v === 0) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(sx, sy, s.zoom + 0.5, s.zoom + 0.5);
        } else if (v >= 2) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(sx + 1, sy + 1, s.zoom - 2, s.zoom - 2);
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1;
          ctx.strokeRect(sx + 2, sy + 2, s.zoom - 4, s.zoom - 4);
        }
      }
    }

    // Sortie verte
    const ex = tx + (s.exitPos.x + 0.5) * s.zoom;
    const ey = ty + (s.exitPos.y + 0.5) * s.zoom;
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex, ey, s.zoom * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Joueur
    const px = tx + (s.pos.x + 0.5) * s.zoom;
    const py = ty + (s.pos.y + 0.5) * s.zoom;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, py, s.zoom * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.3, s.zoom / 44), doodle: true, time: s.time });
    }

    ctx.restore();

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, minY);
    ctx.lineTo(s.W, minY);
    ctx.stroke();

    const dist = Math.round(Math.hypot(s.exitPos.x - s.pos.x, s.exitPos.y - s.pos.y));
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("NIV:" + Math.min(s.levelCount, s.level + 1) + "/" + s.levelCount + "  DIST:" + dist, 20, hudY);
  });
})();
