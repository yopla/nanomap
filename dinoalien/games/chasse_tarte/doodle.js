// Rendu Stick/Doodle Pousse-Blocs (games/chasse_tarte/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("chasse_tarte", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const cols = 9;
    const rows = 7;
    const availW = Math.max(180, s.W - 32);
    const availH = Math.max(140, s.H - top - 66);
    const cell = Math.floor(Math.min(availW / cols, availH / rows));
    const ox = Math.round((s.W - cell * cols) * 0.5);
    const oy = Math.round(top + 44 + (availH - cell * rows) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1;
        ctx.strokeRect(ox + c * cell, oy + r * cell, cell, cell);
      }
    }

    if (s.goal) {
      const gx = ox + (s.goal.vx + 0.5) * cell;
      const gy = oy + (s.goal.vy + 0.5) * cell;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(gx, gy, cell * 0.34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#16a34a";
      ctx.font = "900 13px monospace";
      ctx.textAlign = "center";
      ctx.fillText("PIE", gx, gy + 4);
    }

    for (const it of s.entities) {
      if (it.type !== "block" && it.type !== "wall") continue;
      const bx = ox + it.vx * cell + 3;
      const by = oy + it.vy * cell + 3;
      const bs = cell - 6;
      const movable = it.type === "block" && it.ml > 0;
      ctx.fillStyle = movable ? "#ffffff" : "#b8bec7";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bs, bs);
      ctx.strokeRect(bx, by, bs, bs);
      if (movable) {
        ctx.strokeRect(bx + 6, by + 6, bs - 12, bs - 12);
      }
    }

    if (s.player) {
      const px = ox + (s.player.vx + 0.5) * cell;
      const py = oy + (s.player.vy + 0.5) * cell;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.42, cell / 58), doodle: true, time: s.time });
      }
    }

    for (const h of s.hunters) {
      const hx = ox + (h.vx + 0.5) * cell;
      const hy = oy + (h.vy + 0.5) * cell;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hx, hy, cell * 0.33, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("TARTES:" + s.piesCaught + "/" + s.targetPies + "  VIES:" + s.lives, 20, hudY);
  });
})();
