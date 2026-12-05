// Rendu Stick/Doodle Barges Dérivantes (games/barges_derive/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("barges_derive", function (ctx, s, drawApi) {
    const ARENA = 512;
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, s.W - 24);
    const availH = Math.max(200, s.H - arenaTop - 40);
    const size = Math.min(availW, availH);
    const ox = (s.W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    const sc = size / ARENA;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, size, size);

    // Barges
    for (const b of s.barges) {
      const bx = ox + (b.cx - b.rad) * sc;
      const by = oy + (b.cy - b.rad) * sc;
      const bw = b.rad * 2 * sc;
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(bx, by, bw, bw);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx, by, bw, bw);
    }

    // Beacons
    for (const bc of s.beacons) {
      if (bc.done) continue;
      const x = ox + bc.x * sc;
      const y = oy + bc.y * sc;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(x, y, 10 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, x, y - 2 * sc, { scale: Math.max(0.28, sc * 0.4), doodle: true, time: s.time });
      }
    }

    // Player
    const px = ox + s.px * sc;
    const py = oy + s.py * sc;
    ctx.strokeStyle = s.onBarge ? "#16a34a" : "#dc2626";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, 16 * sc, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), doodle: true, time: s.time });
    }

    // Energy bar
    const barY = oy + size + 8;
    const ratio = Math.max(0, Math.min(1, s.energy / s.maxEnergy));
    ctx.fillStyle = ratio > 0.35 ? "#16a34a" : "#dc2626";
    ctx.fillRect(ox, barY, size * ratio, 12);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, barY, size, 12);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("BALISES:" + s.collected + "/" + s.beaconCount + " EN:" + Math.round(s.energy) + "% PTS:" + s.score, Math.max(16, ox), hudY);
  });
})();
