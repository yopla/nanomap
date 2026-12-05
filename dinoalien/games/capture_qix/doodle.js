// Rendu Stick/Doodle Capture Qix (games/capture_qix/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("capture_qix", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const gw = 40;
    const gh = 32;
    const availW = Math.max(200, s.W - 28);
    const availH = Math.max(160, s.H - top - 58);
    const cell = Math.min(availW / gw, availH / gh);
    const ox = (s.W - cell * gw) * 0.5;
    const oy = top + 42 + (availH - cell * gh) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, gw * cell, gh * cell);

    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const v = s.grid[y * gw + x];
        if (v === 1) {
          ctx.fillStyle = "rgba(22, 163, 74, 0.25)";
          ctx.fillRect(ox + x * cell, oy + y * cell, cell + 0.4, cell + 0.4);
        } else if (v === 2) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, Math.max(2, cell - 2), Math.max(2, cell - 2));
        }
      }
    }

    for (const sp of s.sparks) {
      const sx = ox + sp.gx * cell;
      const sy = oy + sp.gy * cell;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(7, cell * 0.8), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const plX = ox + (s.player.gx + 0.5) * cell;
    const plY = oy + (s.player.gy + 0.5) * cell;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, plX, plY, { scale: Math.max(0.38, cell / 26), doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("ZONE:" + Math.floor(s.conqueredPct) + "%/" + s.targetPercent + "%  VIES:" + s.lives, 20, hudY);
  });
})();
