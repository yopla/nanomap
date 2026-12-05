// Rendu Stick/Doodle Désert Ionique (games/desert_ionique/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("desert_ionique", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    for (let k = 0; k < 3; k++) {
      const y = 180 + k * 130;
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.quadraticCurveTo(W * 0.5, y - 30, W - 20, y);
      ctx.stroke();
    }

    const bolts = (s && Array.isArray(s.bolts)) ? s.bolts : [];
    for (const bt of bolts) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bt.x, bt.y, bt.r || 40, 0, Math.PI * 2);
      ctx.stroke();
    }

    const crystals = (s && Array.isArray(s.crystals)) ? s.crystals : [];
    for (const c of crystals) {
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#4ade80";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc((s && s.px) || W * 0.5, (s && s.py) || H * 0.5, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`CRISTAUX ${(s && s.collected) || 0}/${(s && s.target) || 10} | PV ${(s && s.hp) || 0}`, W * 0.5, H - 22);
  });
})();
