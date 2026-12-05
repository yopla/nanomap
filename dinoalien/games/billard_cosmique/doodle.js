// Rendu Stick/Doodle Billard Cosmique (games/billard_cosmique/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("billard_cosmique", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const tw = (s && s.tw) || 520;
    const th = (s && s.th) || 300;
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 36) / tw, Math.max(140, H - topY - 30) / th);
    const ox = (W - tw * scale) * 0.5;
    const oy = topY + (Math.max(140, H - topY - 30) - th * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#c7d2fe";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(0, 0, tw, th);
    ctx.strokeRect(0, 0, tw, th);

    const pockets = [
      [14, 14], [tw * 0.5, 10], [tw - 14, 14],
      [14, th - 14], [tw * 0.5, th - 10], [tw - 14, th - 14]
    ];
    ctx.fillStyle = "#14161a";
    for (const pk of pockets) {
      ctx.beginPath();
      ctx.arc(pk[0], pk[1], 18, 0, Math.PI * 2);
      ctx.fill();
    }

    const balls = (s && s.balls) || [];
    for (const b of balls) {
      if (!b.active) continue;
      ctx.fillStyle = b.cue ? "#ffffff" : "#22c55e";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r || 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`OEUFS ${(s && s.pocketed) || 0}/${(s && s.targetEggs) || 6}  COUPS ${(s && s.shots) || 0}/${(s && s.maxShots) || 12}`, W * 0.5, safeTop + 22);
  });
})();
