// Rendu Stick/Doodle Cercle de Commandement (games/cercle_drones/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("cercle_drones", function (ctx, s, drawApi) {
    const ARENA = 512;
    const AURA_R = 128;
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

    const anyLocked = s.drones.some((dr) => dr.locked);
    const cx = ox + s.cursorX * sc;
    const cy = oy + s.cursorY * sc;

    ctx.beginPath();
    ctx.arc(cx, cy, AURA_R * sc, 0, Math.PI * 2);
    ctx.strokeStyle = anyLocked ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2;
    ctx.stroke();

    for (const t of s.targets) {
      const tx = ox + t.x * sc;
      const ty = oy + t.y * sc;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tx, ty, t.r * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const dr of s.drones) {
      const dx = ox + dr.x * sc;
      const dy = oy + dr.y * sc;
      if (dr.locked && Math.hypot(dr.locked.x - dr.x, dr.locked.y - dr.y) < 38) {
        ctx.beginPath();
        ctx.moveTo(dx, dy);
        ctx.lineTo(ox + dr.locked.x * sc, oy + dr.locked.y * sc);
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(dx, dy, 9 * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, cx, cy, { scale: Math.max(0.28, sc * 0.45), doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("CIBLES:" + s.destroyed + "/" + s.targetCount + " PTS:" + s.score + " VIES:" + s.lives, Math.max(16, ox), hudY);
  });
})();
