// Rendu Stick/Doodle Canon à Bulles (games/bulles_canon/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const COLORS = ["#2563eb", "#db2777", "#16a34a", "#eab308", "#7c3aed"];

  window.DinoAlienDoodles.register("bulles_canon", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const playTop = safeTop + 40;
    const VW = 360;
    const VH = 440;
    const availW = Math.max(180, W - 16);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(9, 14, VW - 18, VH - 20);

    const R = 18;
    const rowStep = R * Math.sqrt(3);
    const grid = (s && s.grid) || [];
    for (let r = 0; r < grid.length; r++) {
      const row = grid[r] || [];
      const offset = r % 2 === 0 ? R : R * 2;
      for (let c = 0; c < row.length; c++) {
        if (row[c] < 0) continue;
        const x = 9 + offset + c * R * 2;
        const y = 14 + R + r * rowStep;
        ctx.fillStyle = COLORS[row[c] % COLORS.length];
        ctx.beginPath();
        ctx.arc(x, y, R - 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const aim = (s && Number.isFinite(s.aim)) ? s.aim : -Math.PI * 0.5;
    ctx.beginPath();
    ctx.moveTo(VW * 0.5, VH - 28);
    ctx.lineTo(VW * 0.5 + Math.cos(aim) * 44, VH - 28 + Math.sin(aim) * 44);
    ctx.stroke();

    if (s && s.shot) {
      ctx.fillStyle = COLORS[(s.shot.col || 0) % COLORS.length];
      ctx.beginPath();
      ctx.arc(s.shot.x, s.shot.y, R - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  });
})();
