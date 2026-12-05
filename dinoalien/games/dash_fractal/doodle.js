// Rendu Doodle Dash Comète (games/dash_fractal/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("dash_fractal", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const VW = s.VW || 500;
    const VH = s.VH || 520;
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

    // Enemies
    for (const en of s.enemies) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = en.armored ? "#dc2626" : "#16a34a";
      ctx.lineWidth = en.armored ? 3 : 2;
      ctx.fillRect(en.x, en.y, en.w, en.h);
      ctx.strokeRect(en.x, en.y, en.w, en.h);
      if (en.armored) {
        ctx.fillStyle = "#dc2626";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.fillText("X", en.x + en.w * 0.5, en.y + en.h * 0.5 + 5);
      }
    }

    // Fractal boxes
    for (const b of s.fractalBoxes) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate((b.rot * Math.PI) / 180);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(-b.r, -b.r, b.r * 2, b.r * 2);
      ctx.strokeRect(-b.r, -b.r, b.r * 2, b.r * 2);
      ctx.restore();
    }

    // Slingshot
    if (s.drag.active && Math.hypot(s.drag.cx - s.drag.sx, s.drag.cy - s.drag.sy) > 16) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(s.drag.sx, s.drag.sy);
      ctx.lineTo(s.drag.cx, s.drag.cy);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Comet trail
    for (let i = s.player.parts.length - 1; i >= 0; i--) {
      const p = s.player.parts[i];
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(p.x - p.s * 0.4, p.y - p.s * 0.4, p.s * 0.8, p.s * 0.8);
    }

    const head = s.player.parts[0];
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, head.x, head.y, { scale: 0.52, doodle: true, time: s.time });
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("PTS:" + s.score + "/" + s.targetScore + "  SHIELD:" + s.hp + "  x" + Math.max(1, s.combo), 18, hudY);
  });
})();
