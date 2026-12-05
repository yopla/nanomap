// Rendu Stick/Doodle Labyrinthe Rotatif (games/labyrinthe_rotatif/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("labyrinthe_rotatif", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 20) / 500, Math.max(200, H - topY - 14) / 420);
    const ox = (W - 500 * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 14) - 420 * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 500, 420);

    ctx.save();
    ctx.translate(250, 212);
    ctx.rotate((s && s.angle) || 0);

    const arcs = (s && s.maze && s.maze.arcs) || [];
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 4;
    for (let i = 0; i < arcs.length; i++) {
      const arc = arcs[i];
      ctx.beginPath();
      ctx.arc(0, 0, arc.r, arc.a0, arc.a1);
      ctx.stroke();
    }
    const radials = (s && s.maze && s.maze.radials) || [];
    for (let i = 0; i < radials.length; i++) {
      const rw = radials[i];
      ctx.beginPath();
      ctx.moveTo(Math.cos(rw.a) * rw.r0, Math.sin(rw.a) * rw.r0);
      ctx.lineTo(Math.cos(rw.a) * rw.r1, Math.sin(rw.a) * rw.r1);
      ctx.stroke();
    }
    const exit = (s && s.maze && s.maze.exit) || { x: 120, y: 80, r: 18 };
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.arc(exit.x, exit.y, exit.r || 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const egg = (s && s.egg) || { x: 0, y: 0, r: 10 };
    ctx.fillStyle = "#facc15";
    ctx.beginPath();
    ctx.arc(egg.x, egg.y, egg.r || 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  });
})();
