// Rendu Stick/Doodle Scarabées Miroirs (games/scarabees_miroirs/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("scarabees_miroirs", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 540;
    const vh = (s && s.vh) || 420;
    const playTop = top + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(180, H - playTop - 14) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (Math.max(180, H - playTop - 14) - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(10, 10, vw - 20, vh - 20);

    const crystals = (s && s.crystals) || [];
    for (const cr of crystals) {
      if (cr.hit) continue;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cr.x, cr.y, cr.r || 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const scarabs = (s && s.scarabs) || [];
    for (const sc of scarabs) {
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sc.x, sc.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const beam = s && s.activeBeam;
    if (beam && beam.pts && beam.pts.length >= 2) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(beam.pts[0].x, beam.pts[0].y);
      for (let i = 1; i < beam.pts.length; i++) ctx.lineTo(beam.pts[i].x, beam.pts[i].y);
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CRISTAUX:" + ((s && s.crystalsHit) || 0) + "/" + ((s && s.targetCrystals) || 6) + "  TIRS:" + ((s && s.shotsUsed) || 0) + "/" + ((s && s.maxShots) || 12), 18, hudY);
  });
})();
