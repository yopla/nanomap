// Rendu Stick/Doodle Cristaux Lights Out (games/lights_out_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("lights_out_dino", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const gridTop = hudY + 26;
    const footerH = 66;
    const availH = Math.max(150, s.H - gridTop - footerH);
    const availW = Math.max(150, s.W - 44);
    const total = Math.floor(Math.min(availW, availH, 420));
    const cell = Math.floor(total / s.n);
    const realTotal = cell * s.n;
    const ox = Math.floor((s.W - realTotal) * 0.5);
    const oy = Math.floor(gridTop + (availH - realTotal) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox - 8, oy - 8, realTotal + 16, realTotal + 16);

    let off = 0;
    for (let y = 0; y < s.n; y++) {
      for (let x = 0; x < s.n; x++) {
        const lit = s.board[y][x];
        if (!lit) off += 1;
        const pad = Math.max(4, Math.floor(cell * 0.08));
        const bx = ox + x * cell + pad;
        const by = oy + y * cell + pad;
        const bw = cell - pad * 2;
        const isHint = s.hintCell && s.hintCell.x === x && s.hintCell.y === y;

        ctx.fillStyle = lit ? "#16a34a" : "#ffffff";
        ctx.strokeStyle = isHint ? "#dc2626" : "#14161a";
        ctx.lineWidth = isHint ? 4 : 2.5;
        ctx.fillRect(bx, by, bw, bw);
        ctx.strokeRect(bx, by, bw, bw);

        ctx.strokeStyle = lit ? "#ffffff" : "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(bx + bw * 0.5, by + bw * 0.22);
        ctx.lineTo(bx + bw * 0.78, by + bw * 0.5);
        ctx.lineTo(bx + bw * 0.5, by + bw * 0.78);
        ctx.lineTo(bx + bw * 0.22, by + bw * 0.5);
        ctx.closePath();
        ctx.stroke();
      }
    }

    const btnW = Math.min(156, Math.max(116, s.W * 0.34));
    const btnH = 38;
    const btnX = Math.floor((s.W - btnW) * 0.5);
    const btnY = Math.min(s.H - btnH - 12, oy + realTotal + 16);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(btnX, btnY, btnW, btnH);
    ctx.strokeRect(btnX, btnY, btnW, btnH);
    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("INDICE", btnX + btnW * 0.5, btnY + btnH * 0.5);
    ctx.textBaseline = "alphabetic";

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(36, btnX - 40), btnY + 18, { scale: 0.55, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawDino(ctx, Math.min(s.W - 36, btnX + btnW + 40), btnY + 18, { scale: 0.52, doodle: true, time: s.time, flipX: true });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("NIV " + s.level + "/" + s.targetLevels + " (" + s.n + "x" + s.n + ")  RESTE:" + off, 22, hudY);
  });
})();
