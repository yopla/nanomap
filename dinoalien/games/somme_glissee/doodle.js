// Rendu Stick/Doodle Somme Glissée (games/somme_glissee/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("somme_glissee", function (ctx, s, drawApi) {
    const W = (s && s.W) || (drawApi && drawApi.W) || 600;
    const H = (s && s.H) || (drawApi && drawApi.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 500;
    const vh = (s && s.vh) || 450;
    const playTop = top + 40;
    const availW = Math.max(200, W - 20);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const G = (s && s.G) || 6;
    const cell = 56;
    const bx = (vw - G * cell) * 0.5;
    const by = 88;
    const grid = (s && s.grid) || [];
    const path = (s && s.path) || [];

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.fillRect(bx, 14, G * cell, 56);
    ctx.strokeRect(bx, 14, G * cell, 56);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 18px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("CIBLE:" + ((s && s.targetSum) || 15) + "  SOMME:" + ((s && s.curSum) || 0), bx + G * cell * 0.5, 42);

    if (path.length > 1) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 5;
      ctx.beginPath();
      path.forEach((pt, idx) => {
        const cx = bx + ((pt.c || 0) + 0.5) * cell;
        const cy = by + ((pt.r || 0) + 0.5) * cell;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    for (let c = 0; c < G; c++) {
      const col = grid[c] || [];
      for (let r = 0; r < G; r++) {
        const t = col[r];
        const cx = bx + (c + 0.5) * cell;
        const cy = by + (r + 0.5) * cell;
        ctx.fillStyle = t && t.sel ? "#eab308" : "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (t && t.v != null) {
          ctx.fillStyle = "#14161a";
          ctx.font = "900 16px monospace";
          ctx.fillText(String(t.v), cx, cy);
        }
      }
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SOMMES:" + ((s && s.matches) || 0) + "/" + ((s && s.targetCount) || 8), 20, hudY);
  });
})();
