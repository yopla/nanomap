// Rendu Stick/Doodle Soute de l'Épave (games/soute_epave/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("soute_epave", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 540;
    const vh = (s && s.vh) || 460;
    const playTop = top + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - playTop - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (Math.max(200, H - playTop - 12) - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    const CELL = 36;
    const BAY_OX = 90;
    const BAY_OY = 20;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(BAY_OX, BAY_OY, 10 * CELL, 7 * CELL);
    ctx.strokeRect(BAY_OX, BAY_OY, 10 * CELL, 7 * CELL);

    const pieces = (s && s.pieces) || [];
    for (const pc of pieces) {
      const cs = pc.inBay || pc.dragging ? CELL : 18;
      ctx.fillStyle = pc.col || "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.6;
      const cells = pc.cells || [];
      for (const c of cells) {
        const rx = (pc.px || 0) + c[0] * cs + 1.5;
        const ry = (pc.py || 0) + c[1] * cs + 1.5;
        ctx.fillRect(rx, ry, cs - 3, cs - 3);
        ctx.strokeRect(rx, ry, cs - 3, cs - 3);
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SOUTE:" + ((s && s.filledCells) ?? 14) + "/70  CIBLE:63", 18, hudY);
  });
})();
