// Rendu Stick/Doodle Graines Danseuses (games/graine_racines/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("graine_racines", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 512;
    const vh = (s && s.vh) || 384;
    const playTop = top + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(180, H - playTop - 16) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (Math.max(180, H - playTop - 16) - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, vw, vh);

    const occ = s && s.occ;
    if (occ && occ.length === 64 * 48) {
      for (let gy = 0; gy < 48; gy++) {
        for (let gx = 0; gx < 64; gx++) {
          const v = occ[gy * 64 + gx];
          if (!v) continue;
          ctx.fillStyle = v === 1 ? "rgba(22, 163, 74, 0.32)" : "rgba(147, 51, 234, 0.32)";
          ctx.fillRect(gx * 8, gy * 8, 8, 8);
        }
      }
    }

    const seeds = (s && s.seeds) || [];
    for (const sd of seeds) {
      ctx.fillStyle = sd.owner === 1 ? "#facc15" : "#c084fc";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sd.x, sd.y - 10);
      ctx.lineTo(sd.x + 7, sd.y);
      ctx.lineTo(sd.x, sd.y + 6);
      ctx.lineTo(sd.x - 7, sd.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    const pct = Math.round(((s && s.playerShare) ?? 0.5) * 100);
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("GRAINES:" + ((s && s.seedsLeft) ?? 5) + "  SOL:" + pct + "%/55%", 18, hudY);
  });
})();
