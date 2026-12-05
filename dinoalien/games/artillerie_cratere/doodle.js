// Rendu Stick/Doodle Artillerie Cratère (games/artillerie_cratere/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("artillerie_cratere", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 24);
    const minY = safeTop + 92;
    const cols = s.terrain.length;
    const yAtCol = (i) => Math.max(minY, s.terrain[Math.max(0, Math.min(cols - 1, i))] * s.H);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Terrain
    ctx.beginPath();
    ctx.moveTo(0, s.H);
    for (let i = 0; i < cols; i++) {
      ctx.lineTo((i / (cols - 1)) * s.W, yAtCol(i));
    }
    ctx.lineTo(s.W, s.H);
    ctx.closePath();
    ctx.fillStyle = "#eceff3";
    ctx.fill();
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < cols; i++) {
      const px = (i / (cols - 1)) * s.W;
      const py = yAtCol(i);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    const cx = s.W * 0.09;
    const cy = yAtCol(Math.round(0.09 * (cols - 1))) - 10;

    // Arc pointillé
    const spd = Math.sqrt(s.gravity * Math.max(300, s.W) * 1.18) * (0.28 + 0.72 * s.power);
    let ax = cx + Math.cos(s.angle) * 20;
    let ay = cy - 4 + Math.sin(s.angle) * 20;
    const avx = Math.cos(s.angle) * spd;
    let avy = Math.sin(s.angle) * spd;
    ctx.fillStyle = "#16a34a";
    for (let step = 0; step < 16; step++) {
      avy += s.gravity * 0.035;
      ax += avx * 0.035;
      ay += avy * 0.035;
      if (ax > s.W || ay > s.H) break;
      ctx.beginPath();
      ctx.arc(ax, ay, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, cx - 8, cy - 14, { scale: 0.7, doodle: true, time: s.time });
    }
    ctx.save();
    ctx.translate(cx, cy - 4);
    ctx.rotate(s.angle);
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(22, 0); ctx.stroke();
    ctx.restore();

    for (const t of s.turrets) {
      if (!t.alive) continue;
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(t.x, t.y, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(t.x, t.y);
      ctx.lineTo(t.x - 14, t.y - 9);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    for (const sh of s.shells) {
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const ex of s.explosions) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex.x, ex.y, Math.max(4, ex.r), 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const rd of s.rescuedDinos) {
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, rd.x, rd.y, { scale: 0.6, doodle: true, time: s.time });
      }
    }

    const windArrow = s.wind >= 0 ? ">>" : "<<";
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CIBLES:" + s.kills + "/" + s.turretCount + " VENT:" + windArrow + Math.round(Math.abs(s.wind)) + " PWR:" + Math.round(s.power * 100) + "%", 18, hudY);
  });
})();
