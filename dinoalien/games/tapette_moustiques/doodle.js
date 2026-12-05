// Rendu Stick/Doodle Tapette Moustiques (games/tapette_moustiques/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("tapette_moustiques", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const vw = (s && s.vw) || 420;
    const vh = (s && s.vh) || 420;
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

    // Center Dino
    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(vw * 0.5, vh * 0.5, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const bugs = (s && s.bugs) || [];
    for (const b of bugs) {
      ctx.fillStyle = b.diving ? "#ef4444" : "#eab308";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(b.x, b.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const net = (s && s.net) || { x: vw * 0.5, y: vh * 0.5 };
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(net.x, net.y, 24, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ECRASE:" + ((s && s.kills) || 0) + "/" + ((s && s.targetKills) || 15) + "  PIQURES:" + ((s && s.stings) || 0) + "/" + ((s && s.maxStings) || 5), 18, safeTop + 20);
  });
})();
