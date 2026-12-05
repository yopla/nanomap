// Rendu Stick/Doodle Cratère Helldive (games/cratere_helldive/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("cratere_helldive", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 150, H - 16);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, topY, W - 20, botY - topY);

    const beacon = (s && s.beacon) || { x: W * 0.5, y: (topY + botY) * 0.5, r: 60 };
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(beacon.x, beacon.y, beacon.r || 60, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    const pools = (s && Array.isArray(s.acidPools)) ? s.acidPools : [];
    for (const pl of pools) {
      ctx.fillStyle = "#a3e635";
      ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r || 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    const samples = (s && Array.isArray(s.samples)) ? s.samples : [];
    for (const sm of samples) {
      ctx.fillStyle = "#38bdf8";
      ctx.fillRect(sm.x - 7, sm.y - 7, 14, 14);
      ctx.strokeRect(sm.x - 7, sm.y - 7, 14, 14);
    }

    const monsters = (s && Array.isArray(s.monsters)) ? s.monsters : [];
    for (const m of monsters) {
      ctx.fillStyle = m.kind === "chargeur" ? "#ef4444" : "#fb923c";
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r || 15, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    const p = (s && s.player) || { x: W * 0.5, y: (topY + botY) * 0.5 };
    ctx.fillStyle = "#4ade80";
    ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`ECHANT ${(s && s.samplesGot) || 0}/5  ZONE ${((s && s.holdTime) || 0).toFixed(1)}/10s`, 18, safeTop + 20);
  });
})();
