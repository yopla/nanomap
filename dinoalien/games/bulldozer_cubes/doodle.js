// Rendu Stick/Doodle Bulldozer Pous (games/bulldozer_cubes/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("bulldozer_cubes", function (ctx, s, drawApi) {
    const ARENA = 512;
    const BAY = { x: 156, y: 424, w: 200, h: 78 };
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

    // Delivery bay
    const bx = ox + BAY.x * sc;
    const by = oy + BAY.y * sc;
    const bw = BAY.w * sc;
    const bh = BAY.h * sc;
    ctx.fillStyle = "rgba(22, 163, 74, 0.22)";
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(bx, by, bw, bh);

    // Agents
    for (const a of s.agents) {
      if (a.done) continue;
      const ax = ox + a.x * sc;
      const ay = oy + a.y * sc;
      const aw = a.w * sc;
      const ah = a.h * sc;
      if (a.kind === "wall") {
        ctx.fillStyle = "#14161a";
        ctx.fillRect(ax, ay, aw, ah);
      } else if (a.kind === "debris") {
        ctx.strokeStyle = "rgba(20,22,26,0.45)";
        ctx.lineWidth = 1.2;
        ctx.strokeRect(ax, ay, aw, ah);
      } else if (a.kind === "cargo") {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2.5;
        ctx.fillRect(ax, ay, aw, ah);
        ctx.strokeRect(ax, ay, aw, ah);
      } else if (a.kind === "player") {
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(ax, ay, aw, ah);
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, ax + aw * 0.5, ay + ah * 0.5, { scale: Math.max(0.3, sc * 0.52), doodle: true, time: s.time });
        }
      }
    }

    // Patrolling robots
    for (const rb of s.robots) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ox + rb.x * sc, oy + rb.y * sc, rb.r * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("CAISSES:" + s.delivered + "/" + s.targetCrates + " PTS:" + s.score + " VIES:" + s.lives, Math.max(16, ox), hudY);
  });
})();
