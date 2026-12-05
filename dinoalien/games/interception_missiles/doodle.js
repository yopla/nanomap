// Rendu Stick/Doodle Interception Missiles (games/interception_missiles/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("interception_missiles", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const vw = (s && s.vw) || 440;
    const vh = (s && s.vh) || 440;
    const groundY = vh - 36;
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

    ctx.beginPath();
    ctx.moveTo(0, groundY);
    ctx.lineTo(vw, groundY);
    ctx.stroke();

    const nests = (s && s.nests) || [{ x: 84, y: groundY, alive: true }, { x: vw * 0.5, y: groundY, alive: true }, { x: vw - 84, y: groundY, alive: true }];
    for (const n of nests) {
      if (!n.alive) continue;
      ctx.fillStyle = "#22c55e";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(n.x, n.y, 20, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const meteors = (s && s.meteors) || [];
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2;
    for (const m of meteors) {
      ctx.beginPath();
      ctx.moveTo(m.sx, m.sy);
      ctx.lineTo(m.x, m.y);
      ctx.stroke();
    }

    const blasts = (s && s.blasts) || [];
    for (const b of blasts) {
      ctx.strokeStyle = b.isEnemy ? "#dc2626" : "#2563eb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y, Math.max(2, b.r), 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();

    const alive = nests.filter((n) => n.alive).length;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("VAGUE:" + ((s && s.wave) || 1) + "/" + ((s && s.totalWaves) || 4) + "  NIDS:" + alive, 18, safeTop + 20);
  });
})();
