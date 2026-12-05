// Rendu Doodle Champ d'Éoliennes (games/eoliennes_rafales/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("eoliennes_rafales", function (ctx, s, drawApi) {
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

    // Storms (red hazard)
    for (const st of s.storms) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Wind balls
    for (const b of s.windBalls) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Fans
    for (const f of s.fans) {
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(f.angle);
      ctx.strokeStyle = f.omega > 4.2 ? "#16a34a" : "#14161a";
      ctx.lineWidth = 2.4;
      for (let k = 0; k < 3; k++) {
        const a = (k * Math.PI * 2) / 3;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.ptrX, s.ptrY, { scale: 0.36, doodle: true, time: s.time });
    }

    // Capacitors
    for (const c of s.caps) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = c.charge >= 100 ? "#16a34a" : "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = c.charge >= 100 ? "rgba(22, 163, 74, 0.35)" : "rgba(20, 22, 26, 0.2)";
      ctx.fillRect(c.x + 2, c.y + 2, (c.w - 4) * (c.charge / 100), c.h - 4);
      ctx.strokeRect(c.x, c.y, c.w, c.h);
      ctx.fillStyle = "#14161a";
      ctx.font = "bold 10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("E" + (c.id + 1) + ":" + Math.round(c.charge) + "%", c.x + c.w * 0.5, c.y + c.h * 0.5 + 4);
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("EOL:" + s.fullCount + "/" + s.turbineCount + "  ENERGIE:" + Math.round(s.avgPct) + "%  PTS:" + s.score, 18, hudY);
  });
})();
