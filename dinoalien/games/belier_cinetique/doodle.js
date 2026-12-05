// Rendu Stick/Doodle Bélier Cinétique (games/belier_cinetique/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("belier_cinetique", function (ctx, s, drawApi) {
    const ARENA = 512;
    const RING_R = 208;
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, s.W - 24);
    const availH = Math.max(200, s.H - arenaTop - 16);
    const size = Math.min(availW, availH);
    const ox = (s.W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    const sc = size / ARENA;
    const rcx = ox + 256 * sc;
    const rcy = oy + 256 * sc;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Arena ring
    ctx.beginPath();
    ctx.arc(rcx, rcy, RING_R * sc, 0, Math.PI * 2);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Mines
    for (const m of s.mines) {
      ctx.beginPath();
      ctx.arc(ox + m.x * sc, oy + m.y * sc, 11 * sc, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Cores
    for (const w of s.cores) {
      ctx.beginPath();
      ctx.arc(ox + w.x * sc, oy + w.y * sc, w.r * sc, 0, Math.PI * 2);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Player
    const px = ox + s.cx * sc;
    const py = oy + s.cy * sc;
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(px, py, 16 * sc, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(s.ang) * 20 * sc, py + Math.sin(s.ang) * 20 * sc);
    ctx.stroke();

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("KO:" + s.kos + "/" + s.targetKOs + " PTS:" + s.score + " VIES:" + s.lives, Math.max(16, ox), hudY);
  });
})();
