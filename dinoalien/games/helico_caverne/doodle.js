// Rendu Stick/Doodle Hélico Caverne (games/helico_caverne/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("helico_caverne", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 18);
    const playH = botY - topY;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.lineJoin = "round";

    const cols = (s && Array.isArray(s.caveCols)) ? s.caveCols : [];
    if (cols.length > 1) {
      ctx.fillStyle = "#b8c0cc";
      ctx.beginPath();
      ctx.moveTo(cols[0].x, topY);
      for (const c of cols) ctx.lineTo(c.x, topY + c.topFrac * playH);
      ctx.lineTo(cols[cols.length - 1].x, topY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cols[0].x, botY);
      for (const c of cols) ctx.lineTo(c.x, topY + c.botFrac * playH);
      ctx.lineTo(cols[cols.length - 1].x, botY);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const walls = (s && Array.isArray(s.walls)) ? s.walls : [];
    for (const w of walls) {
      const wy = topY + w.yFrac * playH;
      const wh = w.hFrac * playH;
      ctx.fillStyle = "#ef4444";
      ctx.fillRect(w.x, wy, w.w, wh);
      ctx.strokeRect(w.x, wy, w.w, wh);
    }

    const crystals = (s && Array.isArray(s.crystalsList)) ? s.crystalsList : [];
    for (const c of crystals) {
      const cy = topY + c.yFrac * playH;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(c.x, cy - 10);
      ctx.lineTo(c.x + 8, cy);
      ctx.lineTo(c.x, cy + 10);
      ctx.lineTo(c.x - 8, cy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const ship = (s && s.ship) || { x: W * 0.25, y: topY + playH * 0.5 };
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.ellipse(ship.x, ship.y, 17, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ship.x, ship.y - 4, 9, Math.PI, 0);
    ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const dist = Math.floor((s && s.dist) || 0);
    const tDist = (s && s.targetDist) || 1500;
    const crys = (s && s.crystals) || 0;
    const tCrys = (s && s.targetCrystals) || 5;
    ctx.fillText(`DIST ${dist}/${tDist}m  CRISTAUX ${crys}/${tCrys}`, 18, safeTop + 20);
  });
})();
