// Rendu Stick/Doodle Golem Gravité (games/golem_gravite/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("golem_gravite", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 560;
    const vh = (s && s.vh) || 440;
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
    ctx.strokeRect(0, 0, vw, vh);

    const planets = (s && s.planets) || [
      { x: 148, y: 298, r: 54 }, { x: 412, y: 298, r: 54 }, { x: 280, y: 126, r: 58 }
    ];
    for (const pl of planets) {
      ctx.fillStyle = "#cbd5e1";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const crystals = (s && s.crystals) || [];
    for (const cr of crystals) {
      if (cr.got) continue;
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cr.x, cr.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const g = (s && s.golem) || { x: 280, y: 230, r: 22 };
    ctx.fillStyle = "#c084fc";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(g.x, g.y, g.r || 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const p = (s && s.player) || { x: 148, y: 230, r: 13 };
    ctx.fillStyle = "#38bdf8";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r || 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CRISTAUX:" + ((s && s.collected) || 0) + "/" + ((s && s.targetCrystals) || 8) + "  PV:" + ((s && s.hp) ?? 3), 18, hudY);
  });
})();
