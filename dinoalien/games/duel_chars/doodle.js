// Rendu Stick/Doodle Duel de Chars (games/duel_chars/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("duel_chars", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const vw = (s && s.vw) || 440;
    const vh = (s && s.vh) || 440;
    const playTop = safeTop + 40;
    const availW = Math.max(200, W - 16);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#eef1f5";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(0, 0, vw, vh);
    ctx.strokeRect(0, 0, vw, vh);

    const blocks = (s && s.blocks) || [];
    for (const b of blocks) {
      ctx.fillStyle = "#60a5fa";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
      ctx.strokeRect(b.x - b.w * 0.5, b.y - b.h * 0.5, b.w, b.h);
    }

    const enemies = (s && s.enemies) || [];
    for (const e of enemies) {
      ctx.fillStyle = "#ef4444";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(e.x - 12, e.y - 12, 24, 24);
      ctx.strokeRect(e.x - 12, e.y - 12, 24, 24);
    }

    const tank = (s && s.tank) || { x: vw * 0.5, y: vh - 56, turretAng: -Math.PI * 0.5, hp: 3 };
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.fillRect(tank.x - 13, tank.y - 11, 26, 22);
    ctx.strokeRect(tank.x - 13, tank.y - 11, 26, 22);

    const shells = (s && s.shells) || [];
    for (const sh of shells) {
      ctx.fillStyle = sh.owner === "player" ? "#2563eb" : "#dc2626";
      ctx.beginPath();
      ctx.arc(sh.x, sh.y, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CHARS:" + ((s && s.kills) || 0) + "/" + ((s && s.aiCount) || 3) + "  PV:" + (tank.hp || 0), 18, safeTop + 20);
  });
})();
