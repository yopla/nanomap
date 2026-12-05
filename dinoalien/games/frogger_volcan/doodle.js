// Rendu Stick/Doodle Frogger Lave (games/frogger_volcan/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("frogger_volcan", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const boardTop = hudY + 14;
    const boardBot = s.H - 14;
    const laneH = Math.max(28, (boardBot - boardTop) / 9);
    const rowY = (r) => boardTop + (r + 0.5) * laneH;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Lignes des voies
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.5;
    for (let r = 0; r <= 9; r++) {
      const y = boardTop + r * laneH;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(s.W, y);
      ctx.stroke();
    }

    // Indication rivière de lave (voies 1..3)
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 1.5;
    for (let r = 1; r <= 3; r++) {
      const cy = rowY(r);
      ctx.beginPath();
      for (let x = 0; x <= s.W; x += 28) {
        const wy = cy + Math.sin(x * 0.05 + s.time * 4 + r) * 3;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    // Nids
    for (const h of s.homes) {
      const hy = rowY(0);
      ctx.fillStyle = h.occupied ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(h.x - h.w * 0.5, hy - laneH * 0.38, h.w, laneH * 0.76);
      ctx.strokeRect(h.x - h.w * 0.5, hy - laneH * 0.38, h.w, laneH * 0.76);
      if (h.occupied && window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, h.x, hy + 2, { scale: 0.42, doodle: true, time: s.time });
      }
    }

    // Radeaux
    for (const rf of s.rafts) {
      const ry = rowY(rf.row);
      const rh = Math.max(18, laneH * 0.6);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(rf.x - rf.w * 0.5, ry - rh * 0.5, rf.w, rh);
      ctx.strokeRect(rf.x - rf.w * 0.5, ry - rh * 0.5, rf.w, rh);
    }

    // Météores
    for (const m of s.meteors) {
      const my = rowY(m.row);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, my, m.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, s.px, rowY(s.row), {
        scale: Math.min(0.72, (laneH / 54) * 0.65),
        flipX: s.flipX,
        doodle: true,
        time: s.time
      });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("NIDS " + s.homesDone + "/" + s.targetHomes + "  VIES:" + s.lives + "  PTS:" + s.score, 22, hudY);
  });
})();
