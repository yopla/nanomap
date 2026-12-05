// Rendu Stick/Doodle Fouet Fibres IK (games/fouet_fibres/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("fouet_fibres", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, top + 40);
    ctx.lineTo(s.W, top + 40);
    ctx.stroke();

    // Fibres IK en encre noire
    for (const st of s.strands) {
      const pts = st.pts;
      ctx.strokeStyle = "#14161a";
      ctx.lineCap = "round";
      for (let i = 0; i < pts.length - 1; i++) {
        ctx.lineWidth = Math.max(1.2, 4.5 - i * 0.3);
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[i + 1].x, pts[i + 1].y);
        ctx.stroke();
      }
    }

    // Eclats dores (verts en doodle)
    for (const sh of s.shards) {
      ctx.fillStyle = "#16a34a";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Spores rouges
    for (const e of s.enemies) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Noyau
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(s.root.x, s.root.y, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.root.x, s.root.y, { scale: 0.45, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("BRISES:" + s.smashed + "/" + s.targetBreak + "  ECLATS:" + s.collected + "  VIES:" + s.lives, 20, hudY);
  });
})();
