// Rendu Stick/Doodle Démineur Hexagonal (games/demineur_hex/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const SQRT3 = Math.sqrt(3);

  window.DinoAlienDoodles.register("demineur_hex", function (ctx, s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(safeTop + 24);
    const btnH = 44;
    const btnW = Math.min(240, Math.max(180, s.W - 48));
    const btnX = Math.round((s.W - btnW) * 0.5);
    const btnY = Math.round(s.H - btnH - 16);
    const playTop = hudY + 34;
    const playBot = btnY - 14;
    const availW = Math.max(160, s.W - 36);
    const availH = Math.max(160, playBot - playTop);
    const rByW = availW / ((s.cols + 0.5) * SQRT3);
    const rByH = availH / (s.rows * 1.5 + 0.5);
    const hexR = Math.max(16, Math.min(44, Math.min(rByW, rByH)));
    const hexW = SQRT3 * hexR;
    const ox = (s.W - (s.cols + 0.5) * hexW) * 0.5 + hexW * 0.5;
    const oy = playTop + (availH - (s.rows * 1.5 + 0.5) * hexR) * 0.5 + hexR;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    for (let i = 0; i < s.cells.length; i++) {
      const cell = s.cells[i];
      const cx = ox + (cell.c + (cell.r % 2 === 1 ? 0.5 : 0)) * hexW;
      const cy = oy + cell.r * 1.5 * hexR;
      const isCur = i === s.curIdx;

      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 6 + (k * Math.PI) / 3;
        const hx = cx + (hexR - 2.5) * Math.cos(a);
        const hy = cy + (hexR - 2.5) * Math.sin(a);
        if (k === 0) ctx.moveTo(hx, hy);
        else ctx.lineTo(hx, hy);
      }
      ctx.closePath();

      if (!cell.revealed) {
        ctx.fillStyle = "#eceff3";
        ctx.fill();
        ctx.strokeStyle = isCur ? "#16a34a" : "#14161a";
        ctx.lineWidth = isCur ? 3 : 2;
        ctx.stroke();

        if (cell.flagged) {
          ctx.fillStyle = "#dc2626";
          ctx.font = "900 " + Math.round(hexR * 0.72) + "px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("P", cx, cy + 1);
        }
      } else if (cell.mine) {
        ctx.fillStyle = "#dc2626";
        ctx.fill();
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#d8dce2";
        ctx.font = "900 " + Math.round(hexR * 0.72) + "px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("*", cx, cy + 2);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.strokeStyle = isCur ? "#16a34a" : "#14161a";
        ctx.lineWidth = isCur ? 2.5 : 1.5;
        ctx.stroke();
        if (cell.number > 0) {
          ctx.fillStyle = cell.number >= 3 ? "#dc2626" : "#16a34a";
          ctx.font = "900 " + Math.round(hexR * 0.72) + "px monospace";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(cell.number), cx, cy + 1);
        }
      }
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, s.W - 36, hudY + 6, { scale: 0.54, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DRAP:" + s.flaggedCount + "/" + s.mineCount + " SURES:" + s.revealedSafe + "/" + s.totalSafe, 20, hudY);

    ctx.fillStyle = "#eceff3";
    ctx.strokeStyle = s.flagMode ? "#dc2626" : "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(btnX, btnY, btnW, btnH);
    ctx.fillStyle = s.flagMode ? "#dc2626" : "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(s.flagMode ? "MODE: DRAPEAU" : "MODE: CREUSER", btnX + btnW * 0.5, btnY + btnH * 0.5);
  });
})();
