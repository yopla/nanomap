// Rendu Stick/Doodle Tranche Météores (games/tranche_meteores/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("tranche_meteores", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const trail = (s && s.trail) || [];
    if (trail.length > 1) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 4;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y);
      for (let i = 1; i < trail.length; i++) {
        ctx.lineTo(trail[i].x, trail[i].y);
      }
      ctx.stroke();
    }

    const halves = (s && s.halves) || [];
    for (const hf of halves) {
      ctx.save();
      ctx.translate(hf.x, hf.y);
      ctx.rotate(hf.rot || 0);
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, hf.r || 20, hf.side < 0 ? Math.PI : 0, hf.side < 0 ? Math.PI * 2 : Math.PI);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    const items = (s && s.items) || [];
    for (const it of items) {
      ctx.save();
      ctx.translate(it.x, it.y);
      ctx.fillStyle = it.kind === "bomb" ? "#ef4444" : (it.kind === "gold" ? "#facc15" : "#38bdf8");
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, it.r || 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (it.kind === "bomb") {
        ctx.fillStyle = "#14161a";
        ctx.font = "900 14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("X", 0, 1);
      }
      ctx.restore();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`TRANCHES ${(s && s.slices) || 0}/${(s && s.targetSlices) || 20}`, W * 0.5, safeTop + 22);
  });
})();
