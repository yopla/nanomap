(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("dont_press", {
    defaultWin: true,
    init() { return { pressed: false, pulse: 0 }; },
    update(dt, s, input, api) {
      s.pulse += dt * 7;
      if (!s.pressed && (input.justDown || input.justKeys.action)) {
        s.pressed = true;
        api.fail("BOUM ! Il ne fallait pas toucher !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawMeteor, OUTLINE } = api.art;
      const gy = api.H * 0.74;
      drawBackground(ctx, api.W, api.H, "#1c1122", "#7c222a", "#2b1715", gy, api.time);
      drawDino(ctx, api.W * 0.22, gy - 36, { scale: 1.15, mood: s.pressed ? "panic" : "happy", time: api.time });
      const cx = api.W * 0.55;
      const cy = api.H * 0.52;
      ctx.save();
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(cx - 86, cy - 20, 172, 90, 18);
      ctx.fill();
      ctx.stroke();

      const scale = s.pressed ? 0.85 : 1 + Math.sin(s.pulse) * 0.04;
      ctx.fillStyle = s.pressed ? "#991b1b" : "#ef4444";
      ctx.beginPath();
      ctx.ellipse(cx, cy - (s.pressed ? 8 : 22), 62 * scale, 26 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("NE PAS TOUCHER", cx, cy + 44);
      ctx.restore();
      if (s.pressed) drawMeteor(ctx, cx, Math.max(api.H * 0.25, (Number(api.safeTop) || 108) + 46), 42, api.time * 4);
    }
  });
})();
