// Rendu Stick/Doodle Flipper Engrenages (games/flipper_engrenages/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const VW = 360;
  const VH = 500;

  window.DinoAlienDoodles.register("flipper_engrenages", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const playTop = hudY + 20;
    const playBot = s.H - 14;
    const scale = Math.min(Math.max(180, s.W - 20) / VW, Math.max(220, playBot - playTop) / VH);
    const ox = (s.W - VW * scale) * 0.5;
    const oy = playTop + (Math.max(220, playBot - playTop) - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(18, VH - 10);
    ctx.lineTo(18, 175);
    ctx.arc(180, 175, 162, Math.PI, 0, false);
    ctx.lineTo(VW - 18, VH - 10);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(18, 392); ctx.lineTo(104, 438); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(VW - 18, 392); ctx.lineTo(256, 438); ctx.stroke();

    for (const gr of s.gears) {
      ctx.save();
      ctx.translate(gr.x, gr.y);
      ctx.rotate(gr.angle);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      for (let t = 0; t < gr.teeth; t++) {
        ctx.save();
        ctx.rotate((t * Math.PI) / gr.teeth);
        ctx.strokeRect(-gr.r, -4, gr.r * 2, 8);
        ctx.restore();
      }
      ctx.fillStyle = "#eceff3";
      ctx.beginPath(); ctx.arc(0, 0, gr.r * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    for (const bm of s.bumpers) {
      ctx.fillStyle = bm.flash > 0 ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = bm.flash > 0 ? "#14161a" : "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = bm.flash > 0 ? "#ffffff" : "#14161a";
      ctx.font = "900 11px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+" + bm.pts, bm.x, bm.y + 1);
    }

    for (const bl of s.bells) {
      ctx.fillStyle = bl.flash > 0 ? "#16a34a" : "#eceff3";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#14161a";
      ctx.font = "900 10px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("+" + bl.pts, bl.x, bl.y + 1);
    }

    for (const f of [s.leftFlip, s.rightFlip]) {
      const tx = f.x + Math.cos(f.angle) * f.len;
      const ty = f.y + Math.sin(f.angle) * f.len;
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 11;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke();
    }

    if (s.ball) {
      ctx.fillStyle = "#14161a";
      ctx.beginPath(); ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2); ctx.fill();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, 180, 152, { scale: 0.56, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawAlienHero(ctx, 180, 326, { scale: 0.56, doodle: true, time: s.time });
    }

    ctx.restore();

    const activeBalls = (s.ball ? 1 : 0) + s.ballsLeft;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PTS:" + s.score + "/" + s.targetScore + " BILLES:" + activeBalls + "/" + s.maxBalls, 20, hudY);
  });
})();
