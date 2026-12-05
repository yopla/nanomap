// Rendu Stick/Doodle Tournée Stellaire (games/tournee_stellaire/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("tournee_stellaire", function (ctx, s, drawApi) {
    const W = (s && s.W) || (drawApi && drawApi.W) || 600;
    const H = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 520;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const nodes = (s && s.nodes) || [];
    const gaBest = (s && s.gaBest) || [];
    const playerTour = (s && s.playerTour) || [];

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(14, 10, vw - 28, 360);

    if (gaBest.length > 1) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      gaBest.forEach((id, idx) => {
        const n = nodes[id];
        if (!n) return;
        if (idx === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      });
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (playerTour.length > 1) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 3;
      ctx.beginPath();
      playerTour.forEach((id, idx) => {
        const n = nodes[id];
        if (!n) return;
        if (idx === 0) ctx.moveTo(n.x, n.y);
        else ctx.lineTo(n.x, n.y);
      });
      if (playerTour.length === nodes.length) ctx.closePath();
      ctx.stroke();
    }

    for (const n of nodes) {
      const idx = playerTour.indexOf(n.id);
      ctx.fillStyle = idx >= 0 ? "#eab308" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("MANCHE:" + ((s && s.roundIdx) || 1) + "/" + ((s && s.totalRounds) || 2), 20, hudY);
  });
})();
