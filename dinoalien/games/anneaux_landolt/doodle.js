// Rendu Stick/Doodle Anneaux de Landolt (games/anneaux_landolt/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("anneaux_landolt", function (ctx, s, drawApi) {
    const W = (s && s.W) || (drawApi && drawApi.W) || 600;
    const H = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 560;
    const vh = (s && s.vh) || 440;
    const playTop = top + 40;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 14);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, vw, vh);

    const rings = (s && s.rings) || [];
    const gapHalf = (31 * Math.PI) / 180;
    for (const r of rings) {
      if (!r || !r.alive) continue;
      ctx.save();
      ctx.translate(r.x || 0, r.y || 0);
      ctx.fillStyle = "#eab308";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.rotate(r.rot || 0);
      ctx.beginPath();
      ctx.arc(0, 0, r.outerR || 52, gapHalf, Math.PI * 2 - gapHalf, false);
      ctx.arc(0, 0, r.innerR || 31, Math.PI * 2 - gapHalf, gapHalf, true);
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    const pl = (s && s.player) || { x: vw * 0.5, y: vh * 0.5, r: 9 };
    ctx.fillStyle = "#2563eb";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(pl.x || vw * 0.5, pl.y || vh * 0.5, pl.r || 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("OEUFS:" + ((s && s.captured) || 0) + "/" + ((s && s.targetRings) || 10) + "  PV:" + ((s && s.hp) != null ? s.hp : 3), 20, hudY);
  });
})();
