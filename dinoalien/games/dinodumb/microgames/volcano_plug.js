(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("volcano_plug", {
    defaultWin: false,
    init(env) {
      return { rx: env.W * 0.22, ry: env.H * 0.65, dragging: false, plugged: false };
    },
    resize(s, W, H, oldW, oldH) {
      if (s.plugged) {
        s.rx = W * 0.68;
        s.ry = H * 0.44;
        return;
      }
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.rx = Math.max(38, Math.min(W - 38, s.rx * sx));
      s.ry = Math.max(38, Math.min(H - 38, s.ry * sy));
    },
    update(dt, s, input, api) {
      const tx = api.W * 0.68;
      const ty = api.H * 0.44;
      if (input.justDown && Math.hypot(input.x - s.rx, input.y - s.ry) < 75) s.dragging = true;
      if (!input.down) s.dragging = false;
      if (s.dragging && !s.plugged) {
        s.rx = input.x;
        s.ry = input.y;
      }
      if (input.keys.right) s.rx += 280 * dt;
      if (input.keys.left) s.rx -= 280 * dt;
      if (input.keys.up) s.ry -= 280 * dt;
      if (input.keys.down) s.ry += 280 * dt;
      if (!s.plugged && Math.hypot(s.rx - tx, s.ry - ty) < 52) {
        s.plugged = true;
        s.rx = tx;
        s.ry = ty;
        api.win("Volcan bouché !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawFlame, drawDino, OUTLINE } = api.art;
      const gy = api.H * 0.78;
      drawBackground(ctx, api.W, api.H, "#26121b", "#9a3412", "#261614", gy, api.time);
      const tx = api.W * 0.68;
      const ty = api.H * 0.44;
      // Volcan
      ctx.fillStyle = "#572420";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(tx - 115, gy);
      ctx.lineTo(tx - 38, ty);
      ctx.lineTo(tx + 38, ty);
      ctx.lineTo(tx + 115, gy);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (!s.plugged) drawFlame(ctx, tx, ty - 26, 1.0, api.time);

      drawDino(ctx, api.W * 0.2, gy - 32, { scale: 0.95, mood: s.plugged ? "happy" : "panic", time: api.time });

      // Rocher bouchon
      ctx.fillStyle = "#78716c";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(s.rx, s.ry, 38, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
})();
