// Rendu Stick/Doodle Dojo JCLCN (games/dojo_jclcn/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("dojo_jclcn", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const cx = W * 0.5;
    const fy = H * 0.62;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(20, fy);
    ctx.lineTo(W - 20, fy);
    ctx.stroke();

    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(cx, fy - 24, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const enemies = (s && Array.isArray(s.enemies)) ? s.enemies : [];
    for (const e of enemies) {
      ctx.fillStyle = e.elite ? "#a855f7" : "#ef4444";
      ctx.beginPath();
      ctx.arc(e.x, fy - 20, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`KO ${(s && s.ko) || 0}/${(s && s.targetKO) || 30} | PV ${(s && s.hp) || 0}`, cx, H - 24);
  });
})();
