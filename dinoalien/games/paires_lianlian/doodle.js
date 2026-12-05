// Rendu Stick/Doodle Paires 3-Segments (games/paires_lianlian/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const SYM_GLYPHS = ["", "D", "A", "★", "◆", "▲", "⚡"];

  window.DinoAlienDoodles.register("paires_lianlian", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 24);
    const playTop = hudY + 32;
    const playBot = s.H - 30;
    const availW = Math.max(180, s.W - 24);
    const availH = Math.max(140, playBot - playTop);
    const cell = Math.max(26, Math.min(72, Math.floor(Math.min(availW / s.gw, availH / s.gh))));
    const boardW = cell * s.gw;
    const boardH = cell * s.gh;
    const ox = Math.round((s.W - boardW) * 0.5);
    const oy = Math.round(playTop + (availH - boardH) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "rgba(20, 22, 26, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(ox, oy, boardW, boardH);

    for (let y = 1; y < s.gh - 1; y++) {
      for (let x = 1; x < s.gw - 1; x++) {
        const i = y * s.gw + x;
        const v = s.data[i];
        const px = ox + x * cell;
        const py = oy + y * cell;
        if (v <= 0) continue;
        const isSel = s.selected === i;
        ctx.fillStyle = isSel ? "#ffffff" : "#eceff3";
        ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
        ctx.strokeStyle = isSel ? "#16a34a" : "#14161a";
        ctx.lineWidth = isSel ? 3 : 2;
        ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);

        const cx = px + cell * 0.5;
        const cy = py + cell * 0.5;
        if (v === 1 && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, cx - 1, cy + 2, { scale: Math.min(0.52, cell / 95), doodle: true, time: s.time + x });
        } else if (v === 2 && window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, cx, cy + 2, { scale: Math.min(0.52, cell / 95), doodle: true, time: s.time + y });
        } else {
          ctx.fillStyle = isSel ? "#16a34a" : "#14161a";
          ctx.font = "900 " + Math.round(cell * 0.48) + "px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(SYM_GLYPHS[v] || "?", cx, cy + 1);
        }
      }
    }

    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 3]);
    ctx.strokeRect(ox + s.curX * cell + 1, oy + s.curY * cell + 1, cell - 2, cell - 2);
    ctx.setLineDash([]);

    if (s.pathTrace && s.pathTrace.pts.length >= 2) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 4;
      ctx.beginPath();
      s.pathTrace.pts.forEach(([gx, gy], idx) => {
        const cx = ox + (gx + 0.5) * cell;
        const cy = oy + (gy + 0.5) * cell;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("PAIRES:" + s.pairsCleared + "/" + s.totalPairs + (s.combo > 1 ? " x" + s.combo : ""), 20, hudY);

    if (s.notice) {
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText(s.notice, s.W * 0.5, s.H - 16);
    }
  });
})();
