// Rendu Stick/Doodle Colonie d'Étoiles (games/colonie_etoiles/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("colonie_etoiles", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    const activeSel = s.dragFromStar || s.selectedStar;
    if (activeSel && !s.ended) {
      ctx.save();
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(activeSel.x, activeSel.y);
      ctx.lineTo(s.ptrX, s.ptrY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    let youCols = 0;
    let comCols = 0;
    for (const p of (s.planets || [])) {
      if (p.owner === 1) youCols++;
      else if (p.owner === 2) comCols++;

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = p.owner === 1 ? "#16a34a" : (p.owner === 2 ? "#dc2626" : "#14161a");
      ctx.lineWidth = (p === s.selectedStar || p === s.dragFromStar) ? 3.5 : 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = p.owner === 1 ? "#16a34a" : (p.owner === 2 ? "#dc2626" : "#14161a");
      ctx.font = "900 13px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(Math.floor(p.ships)), p.x, p.y);
    }

    for (const f of (s.fleets || [])) {
      ctx.fillStyle = f.owner === 1 ? "#16a34a" : "#dc2626";
      for (const u of f.units) {
        ctx.beginPath();
        ctx.arc(u.x, u.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("VERT:" + youCols + "/" + ((s.planets && s.planets.length) || 7) + "  ROUGE:" + comCols, 18, hudY);
  });
})();
