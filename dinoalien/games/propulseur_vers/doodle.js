// Rendu Stick/Doodle Propulseur Vers (games/propulseur_vers/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("propulseur_vers", function (ctx, s, drawApi) {
    const ARENA = 512;
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, s.W - 24);
    const availH = Math.max(200, s.H - arenaTop - 16);
    const size = Math.min(availW, availH);
    const ox = (s.W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    const sc = size / ARENA;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, size, size);

    // Berries
    for (const b of s.berries) {
      const bx = ox + b.x * sc;
      const by = oy + b.y * sc;
      const r = Math.max(3.5, 13 * b.scale * sc);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = b.scale > 0.65 ? "#dc2626" : "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Worms
    for (const w of s.worms) {
      ctx.save();
      ctx.translate(ox + w.x * sc, oy + w.y * sc);
      ctx.rotate(w.rot);
      ctx.scale(sc, sc);
      let currRadius = 6.5;
      let currX = 6;
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(currX, Math.sin(w.t + i * 0.7) * 1.5, Math.max(1.8, currRadius), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        currX -= currRadius * 0.95;
        currRadius -= 0.85;
      }
      ctx.restore();
    }

    // Player
    const px = ox + s.player.x * sc;
    const py = oy + s.player.y * sc;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), doodle: true, time: s.time });
    } else {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, s.player.r * sc, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("BAIES:" + s.eaten + "/" + s.targetBerries + " VERS:" + s.worms.length + " VIES:" + s.lives, Math.max(16, ox), hudY);
  });
})();
