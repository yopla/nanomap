// Rendu Stick/Doodle Boussole Astrale (games/boussole_ancres/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("boussole_ancres", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const cx = W * 0.5;
    const cy = H * 0.54;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, 44, 0, Math.PI * 2);
    ctx.stroke();

    const ang = Number.isFinite(s && s.compassAng) ? s.compassAng : 0;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * 52, cy + Math.sin(ang) * 52);
    ctx.rotate(ang);
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const done = (s && s.activeIdx) || 0;
    const total = (s && Array.isArray(s.anchors)) ? s.anchors.length : 5;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`ANCRES ${done}/${total} | PV ${(s && s.hp) || 0}`, cx, H - 24);
  });
})();
