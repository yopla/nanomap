// Rendu Stick/Doodle Alchimie Stellaire (games/alchimie_elements/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("alchimie_elements", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const cx = W * 0.5;
    const fy = H * 0.46;
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - 90, fy);
    ctx.lineTo(cx + 90, fy);
    ctx.stroke();

    for (const sx of [cx - 90, cx + 90]) {
      ctx.fillStyle = "#f8fafc";
      ctx.beginPath();
      ctx.arc(sx, fy, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#c084fc";
    ctx.beginPath();
    ctx.arc(cx, fy, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const found = (s && Array.isArray(s.foundTargets)) ? s.foundTargets.length : 0;
    const total = (s && Array.isArray(s.targets)) ? s.targets.length : 3;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`CIBLES FORGÉES: ${found}/${total}`, cx, H - 24);
  });
})();
