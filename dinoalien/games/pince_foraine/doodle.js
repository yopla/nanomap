// Rendu Stick/Doodle Pince Foraine IK (games/pince_foraine/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("pince_foraine", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const railY = top + 56;
    const chuteWallX = Math.round(Math.max(92, Math.min(176, s.W * 0.27)));
    const chuteY = s.H - 78;
    const floorY = s.H - 22;
    const wallTopY = Math.max(railY + 110, s.H * 0.54);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(12, top + 34, s.W - 24, s.H - top - 46);
    ctx.beginPath();
    ctx.moveTo(14, railY);
    ctx.lineTo(s.W - 14, railY);
    ctx.stroke();

    // Goulotte gauche
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(16, chuteY, chuteWallX - 24, floorY - chuteY + 6);
    ctx.fillStyle = "#16a34a";
    ctx.font = "900 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText("GOULOTTE", (16 + chuteWallX - 8) * 0.5, chuteY + 30);

    // Paroi
    ctx.fillStyle = "#14161a";
    ctx.fillRect(chuteWallX - 3, wallTopY, 6, s.H - wallTopY - 14);

    for (const it of s.items) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = it.rock ? "#dc2626" : "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (it.rock) {
        ctx.rect(it.x - it.r * 0.8, it.y - it.r * 0.8, it.r * 1.6, it.r * 1.6);
      } else {
        ctx.ellipse(it.x, it.y, it.r * 0.78, it.r * 1.05, 0, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    }

    // Bras IK
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = s.ikSegs.length - 1; i >= 0; i--) {
      const seg = s.ikSegs[i];
      if (i === s.ikSegs.length - 1) ctx.moveTo(seg.x, seg.y);
      else ctx.lineTo(seg.x, seg.y);
    }
    ctx.lineTo(s.claw.x, s.claw.y);
    ctx.stroke();

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.carriageX, railY - 22, { scale: 0.5, doodle: true, time: s.time });
    }

    // Pince
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(s.claw.x - 12, s.claw.y - 10, 24, 16);
    ctx.strokeRect(s.claw.x - 12, s.claw.y - 10, 24, 16);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("OEUFS:" + s.eggsDelivered + "/" + s.targetEggs + "  PTS:" + s.score, 20, hudY);
  });
})();
