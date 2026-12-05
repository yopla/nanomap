// Rendu Doodle Bulles Oracle (games/bulles_oracle/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("bulles_oracle", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const VW = s.VW || 500;
    const VH = s.VH || 500;
    const GRID_N = s.GRID_N || 8;
    const CELL = VW / GRID_N;
    const PULSE_BTN = s.PULSE_BTN || { x: VW - 112, y: 8, w: 104, h: 30 };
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

    // Grid
    ctx.strokeStyle = "rgba(20, 22, 26, 0.16)";
    ctx.lineWidth = 1;
    for (let gy = 0; gy < GRID_N; gy++) {
      for (let gx = 0; gx < GRID_N; gx++) {
        ctx.strokeRect(gx * CELL, gy * CELL, CELL, CELL);
      }
    }
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, VW, VH);

    // Locked bubbles (green safe)
    for (const bub of s.bubbles) {
      ctx.fillStyle = "rgba(22, 163, 74, 0.2)";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bub.x, bub.y, bub.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Growing bubble
    if (s.growing) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.growing.x, s.growing.y, s.growing.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Ghost trajectories
    for (const b of s.balls) {
      if (b.ghost && b.ghost.length > 1) {
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 1.2;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(b.ghost[0].x, b.ghost[0].y);
        for (let i = 1; i < b.ghost.length; i++) ctx.lineTo(b.ghost[i].x, b.ghost[i].y);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Comets (red hazard)
    for (const b of s.balls) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cursor + hero
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(s.ptrX, s.ptrY, s.ptrRadius, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.ptrX, s.ptrY, { scale: 0.34, doodle: true, time: s.time });
    }

    // Pulse button
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(PULSE_BTN.x, PULSE_BTN.y, PULSE_BTN.w, PULSE_BTN.h);
    ctx.strokeRect(PULSE_BTN.x, PULSE_BTN.y, PULSE_BTN.w, PULSE_BTN.h);
    ctx.fillStyle = "#14161a";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(s.impulseCd > 0 ? s.impulseCd.toFixed(1) + "s" : "DEVIER", PULSE_BTN.x + PULSE_BTN.w * 0.5, PULSE_BTN.y + 19);

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("BULLES:" + Math.floor(s.areaPct) + "%/" + s.targetPct + "%  VIES:" + s.lives + "  PTS:" + s.score, 18, hudY);
  });
})();
