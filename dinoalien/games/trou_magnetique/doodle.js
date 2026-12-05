// Rendu Stick/Doodle Trou Magnétique (games/trou_magnetique/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("trou_magnetique", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const left = 24, right = W - 24, top = topY + 28, bot = H - 24;
    const cx = (left + right) * 0.5;
    const cy = (top + bot) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(left, top, right - left, bot - top);

    ctx.fillStyle = "#14161a";
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();

    const marbles = (s && s.marbles) || [];
    for (const m of marbles) {
      if (m.alive === false) continue;
      ctx.fillStyle = m.kind === "bomb" ? "#dc2626" : (m.kind === "gold" ? "#eab308" : "#2563eb");
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r || 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (s && s.magnet) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.magnet.x, s.magnet.y, 40, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("BILLES:" + ((s && s.sunk) || 0) + "/" + ((s && s.metalCount) || 8) + "  BOMBES:" + ((s && s.bombsHit) || 0), left, topY + 12);
  });
})();
