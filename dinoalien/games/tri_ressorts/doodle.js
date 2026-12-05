// Rendu Stick/Doodle Tri à Ressorts (games/tri_ressorts/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("tri_ressorts", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const lay = s.layout || {
      headerY: top + 40,
      headerH: 34,
      cellTop: top + 82,
      cellH: Math.max(180, s.H - (top + 96)),
      cellW: 96,
      unitW: 72,
      unitH: 48,
      stepY: 56,
      cy: top + 82 + Math.max(180, s.H - (top + 96)) * 0.5
    };

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    function drawCapsuleDoodle(u, x, y, floating) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = floating ? "#16a34a" : "#14161a";
      ctx.lineWidth = floating ? 3 : 2.2;
      ctx.fillRect(x, y, lay.unitW, lay.unitH);
      ctx.strokeRect(x, y, lay.unitW, lay.unitH);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, x + 18, y + lay.unitH * 0.54, {
          scale: Math.min(0.38, lay.unitH / 120),
          doodle: true,
          time: s.time
        });
      }

      const codes = ["A", "B", "N", "S"];
      ctx.fillStyle = "#14161a";
      ctx.font = "900 15px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((codes[u.colIdx] || "?") + u.num, x + lay.unitW * 0.68, y + lay.unitH * 0.52);
    }

    let sortedN = 0;
    for (const cell of (s.cells || [])) {
      let okCol = cell.units.length === s.perColor;
      for (const u of cell.units) {
        if (u.colIdx === cell.idx) sortedN++;
        else okCol = false;
      }

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = okCol ? "#16a34a" : "#14161a";
      ctx.lineWidth = okCol ? 2.8 : 2;
      ctx.fillRect(cell.x, lay.headerY, lay.cellW, lay.headerH);
      ctx.strokeRect(cell.x, lay.headerY, lay.cellW, lay.headerH);

      ctx.fillStyle = okCol ? "#16a34a" : "#14161a";
      ctx.font = "900 13px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText((okCol ? "OK " : "") + (cell.color ? cell.color.name : ""), cell.x + lay.cellW * 0.5, lay.headerY + lay.headerH * 0.5);

      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = okCol ? "#16a34a" : "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(cell.x, lay.cellTop, lay.cellW, lay.cellH);
      ctx.strokeRect(cell.x, lay.cellTop, lay.cellW, lay.cellH);

      for (const u of cell.units) {
        drawCapsuleDoodle(u, cell.x + u.x, cell.cy + cell.baseY + u.y - lay.unitH * 0.5, false);
      }
    }

    if (s.dragUnit) {
      drawCapsuleDoodle(s.dragUnit, s.dragX - lay.unitW * 0.5, s.dragY - lay.unitH * 0.5, true);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("TRIES:" + sortedN + "/" + (s.totalUnits || 9) + "  COUPS:" + (s.moves || 0), 18, hudY);
  });
})();
