// Rendu Stick/Doodle Écho Sombre (games/echo_sombre/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("echo_sombre", function (ctx, s, drawApi) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const vw = (s && s.vw) || 480;
    const vh = (s && s.vh) || 352;
    const cell = (s && s.cell) || 32;
    const cols = (s && s.cols) || 15;
    const rows = (s && s.rows) || 11;
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(180, H - topY - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = topY + (Math.max(180, H - topY - 12) - vh * scale) * 0.5;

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

    const maze = (s && s.maze) || [];
    for (let r = 0; r < rows && r < maze.length; r++) {
      for (let c = 0; c < cols; c++) {
        if (maze[r][c] === "1") {
          ctx.fillStyle = "#cbd5e1";
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1.4;
          ctx.fillRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
          ctx.strokeRect(c * cell + 1, r * cell + 1, cell - 2, cell - 2);
        }
      }
    }

    const ex = (s && s.exit) || { x: vw - 48, y: vh - 48, r: 13 };
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ex.x, ex.y, ex.r || 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    for (const w of (s && s.waves) || []) {
      ctx.strokeStyle = "#2563eb";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const pw of (s && s.prowlers) || []) {
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pw.x, pw.y, pw.r || 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const pl = (s && s.player) || { x: 48, y: 48, r: 9.5 };
    if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawAlienHero) {
      window.DinoAlienVisuals.drawAlienHero(ctx, pl.x, pl.y, { scale: 0.4, doodle: true, time: (s && s.time) || 0 });
    } else {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(pl.x, pl.y, pl.r || 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const hp = s && Number.isFinite(s.hearts) ? s.hearts : 3;
    ctx.fillText("SONAR LABYRINTHE  VIES:" + hp, 18, hudY);
  });
})();
