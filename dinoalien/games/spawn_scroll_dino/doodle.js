// Rendu Stick/Doodle Dérive & Rebond (games/spawn_scroll_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("spawn_scroll_dino", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const centerX = s.W * 0.5;
    const centerY = safeTop + (s.H - safeTop) * 0.52;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(centerX - s.camX, centerY - s.camY);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, s.worldR, 0, Math.PI * 2);
    ctx.stroke();

    for (const b of s.bumpers) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const m of s.mines) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const cap of s.capsules) {
      if (cap.saved) continue;
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cap.x, cap.y, cap.r, 0, Math.PI * 2);
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, cap.x, cap.y + 3, { scale: 0.48, doodle: true, time: s.time });
      }
    }
    if (s.dragStart && s.dragCurr) {
      const dx = s.dragStart.x - s.dragCurr.x;
      const dy = s.dragStart.y - s.dragCurr.y;
      const dist = Math.min(180, Math.hypot(dx, dy));
      if (dist > 8) {
        const ang = Math.atan2(dy, dx);
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.px + Math.cos(ang) * dist, s.py + Math.sin(ang) * dist);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.72, doodle: true, time: s.time });
    }
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("CAPS:" + s.saved + "/" + s.targetCapsules + " PTS:" + s.score + " HP:" + s.lives, 18, hudY);
  });
})();
