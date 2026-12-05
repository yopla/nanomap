// Rendu Doodle Percussions Zéro-G (games/percu_zerog/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("percu_zerog", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const VW = s.VW || 500;
    const VH = s.VH || 500;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, VW, VH);

    ctx.strokeStyle = "rgba(20, 22, 26, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(VW * 0.5, VH * 0.5, 164, 0, Math.PI * 2);
    ctx.stroke();

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, VW * 0.5, VH * 0.5, { scale: 0.55, doodle: true, time: s.time });
    }

    // Pads
    for (let i = 0; i < s.pads.length; i++) {
      const p = s.pads[i];
      const isActive = i === s.activePadIdx;
      const rad = p.r * p.scale;
      ctx.fillStyle = isActive ? "rgba(22, 163, 74, 0.25)" : "#ffffff";
      ctx.strokeStyle = isActive ? "#16a34a" : "#14161a";
      ctx.lineWidth = isActive ? 3.5 : 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (isActive) {
        const ringR = p.r + (1 - s.beatPhase) * 38;
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, ringR, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Spring triangles
    for (const t of s.triangles) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t.nodes[0].x, t.nodes[0].y);
      ctx.lineTo(t.nodes[1].x, t.nodes[1].y);
      ctx.lineTo(t.nodes[2].x, t.nodes[2].y);
      ctx.closePath();
      ctx.stroke();
      for (const nd of t.nodes) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(nd.x, nd.y, nd.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("FRAPPES:" + s.hits + "/" + s.targetHits + "  PARFAIT:" + s.perfectHits + "  PTS:" + s.score, 18, hudY);
  });
})();
