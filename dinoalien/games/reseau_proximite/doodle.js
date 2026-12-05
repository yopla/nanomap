// Rendu Stick/Doodle Réseau de Proximité (games/reseau_proximite/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("reseau_proximite", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 20) / 540, Math.max(200, H - topY - 14) / 400);
    const ox = (W - 540 * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 14) - 400 * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 540, 400);

    const edges = (s && s.edges) || [];
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i];
      if (!e || !e.a || !e.b) continue;
      ctx.strokeStyle = e.powered ? "#0284c7" : "#94a3b8";
      ctx.lineWidth = e.powered ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(e.a.x, e.a.y);
      ctx.lineTo(e.b.x, e.b.y);
      ctx.stroke();
    }

    const blockers = (s && s.blockers) || [];
    for (let i = 0; i < blockers.length; i++) {
      const bl = blockers[i];
      ctx.fillStyle = "#fca5a5";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bl.x, bl.y, bl.r || 36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (s && s.source) {
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.source.x, s.source.y, s.source.r || 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const relays = (s && s.relays) || [];
    for (let i = 0; i < relays.length; i++) {
      const r = relays[i];
      ctx.fillStyle = r.powered ? "#bae6fd" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r || 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const lamps = (s && s.lamps) || [];
    for (let i = 0; i < lamps.length; i++) {
      const lm = lamps[i];
      ctx.fillStyle = lm.powered ? "#4ade80" : "#cbd5e1";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(lm.x, lm.y, lm.r || 21, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  });
})();
