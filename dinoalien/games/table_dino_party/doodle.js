// Rendu Stick/Doodle Banquet Dino (games/table_dino_party/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("table_dino_party", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const lay = s.layout || {
      stageX: 20,
      stageY: top + 50,
      stageW: s.W - 40,
      stageH: 260,
      slotW: 64,
      rowStartX: 40,
      midY: top + 180,
      tableH: 34,
      upperY: top + 115,
      lowerY: top + 245
    };

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Banquet table outline
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.fillRect(lay.stageX, lay.stageY, lay.stageW, lay.stageH);
    ctx.strokeRect(lay.stageX, lay.stageY, lay.stageW, lay.stageH);

    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(lay.stageX + 12, lay.midY - lay.tableH * 0.5, lay.stageW - 24, lay.tableH);
    ctx.strokeRect(lay.stageX + 12, lay.midY - lay.tableH * 0.5, lay.stageW - 24, lay.tableH);

    const syms = ["A", "B", "C", "D"];
    const upper = s.upper || [];
    const lower = s.lower || [];
    const cols = s.cols || upper.length;
    let matches = 0;

    function drawGuestDoodle(g, x, y, rowIdx, colIdx, ok) {
      const boxS = Math.min(lay.slotW * 0.84, 64);
      const isSel = s.selected && s.selected.row === rowIdx && s.selected.col === colIdx;
      ctx.save();
      ctx.translate(x + (g.animX || 0), y);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = ok ? "#16a34a" : (isSel ? "#dc2626" : "#14161a");
      ctx.lineWidth = isSel ? 3 : 2;
      ctx.fillRect(-boxS * 0.5, -boxS * 0.5, boxS, boxS);
      ctx.strokeRect(-boxS * 0.5, -boxS * 0.5, boxS, boxS);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, -2, -4, {
          scale: Math.min(0.58, boxS / 92),
          doodle: true,
          time: s.time
        });
      }
      ctx.fillStyle = "#14161a";
      ctx.font = "900 13px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(syms[g.colorIdx] || "?", 0, boxS * 0.34);
      ctx.restore();
    }

    for (let c = 0; c < cols; c++) {
      const u = upper[c];
      const l = lower[c];
      if (!u || !l) continue;
      const cx = lay.rowStartX + (c + 0.5) * lay.slotW;
      const ok = u.colorIdx === l.colorIdx;
      if (ok) matches++;
      drawGuestDoodle(u, cx, lay.upperY, 0, c, ok);
      drawGuestDoodle(l, cx, lay.lowerY, 1, c, ok);

      ctx.fillStyle = ok ? "#16a34a" : "#dc2626";
      ctx.font = "900 16px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(ok ? "OK" : "X", cx, lay.midY);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TABLE:" + ((s.tableIdx || 0) + 1) + "/" + (s.levelCount || 3) + "  PAIRES:" + matches + "/" + cols, 18, hudY);
  });
})();
