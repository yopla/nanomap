// Rendu Stick/Doodle Serpent Dino (games/serpent_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("serpent_dino", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const cols = (s && s.cols) || 20;
    const rows = (s && s.rows) || 16;
    const topY = safeTop + 40;
    const cell = Math.floor(Math.min(Math.max(180, W - 32) / cols, Math.max(140, H - topY - 24) / rows));
    const ox = Math.floor((W - cell * cols) * 0.5);
    const oy = Math.floor(topY + (Math.max(140, H - topY - 24) - cell * rows) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.fillStyle = "#eef2f6";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.fillRect(ox, oy, cell * cols, cell * rows);
    ctx.strokeRect(ox, oy, cell * cols, cell * rows);

    const egg = s && s.egg;
    if (egg) {
      ctx.fillStyle = egg.golden ? "#facc15" : "#22c55e";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ox + (egg.x + 0.5) * cell, oy + (egg.y + 0.5) * cell, cell * 0.36, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const snake = (s && s.snake) || [];
    for (let i = 0; i < snake.length; i++) {
      const seg = snake[i];
      ctx.fillStyle = i === 0 ? "#0ea5e9" : "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(ox + seg.x * cell + 2, oy + seg.y * cell + 2, cell - 4, cell - 4);
      ctx.strokeRect(ox + seg.x * cell + 2, oy + seg.y * cell + 2, cell - 4, cell - 4);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`OEUFS ${(s && s.eggsEaten) || 0}/${(s && s.targetEggs) || 15}`, W * 0.5, safeTop + 22);
  });
})();
