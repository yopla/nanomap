// Rendu Doodle Pipeline Hexagonal (games/hex_pipeline/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("hex_pipeline", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    const cursorCell = s.cells[s.cursorIdx] || null;
    const r = s.edgeLength - 1.5;

    for (const c of s.cells) {
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        const x = c.px + r * Math.cos(a);
        const y = c.py + r * Math.sin(a);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();

      ctx.fillStyle = c.energized ? "#ecfdf5" : "#ffffff";
      ctx.fill();
      ctx.strokeStyle = c === cursorCell ? "#16a34a" : "#14161a";
      ctx.lineWidth = c === cursorCell ? 3 : 1.8;
      ctx.stroke();

      ctx.translate(c.px, c.py);
      ctx.rotate(c.visAngle);
      ctx.lineCap = "round";
      ctx.strokeStyle = c.energized ? "#16a34a" : "#14161a";
      ctx.lineWidth = c.energized ? 4.5 : 3;
      for (let j = 0; j < 6; j++) {
        if (!c.lines[j]) continue;
        const a = -Math.PI / 3 * (j - 0.5);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * s.edgeW * 0.5, Math.sin(a) * s.edgeW * 0.5);
        ctx.stroke();
      }

      if (c.isSource) {
        ctx.fillStyle = "#16a34a";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (c.isCocoon && window.DinoAlienVisuals) {
        ctx.rotate(-c.visAngle);
        window.DinoAlienVisuals.drawDino(ctx, 0, 0, {
          scale: Math.max(0.32, s.edgeLength / 76),
          doodle: true,
          time: s.time
        });
      }
      ctx.restore();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("COCONS:" + s.litCocoons + "/" + s.cocoons.length + " LIT:" + s.energizedCount + "/" + s.cells.length, 18, hudY);
  });
})();
