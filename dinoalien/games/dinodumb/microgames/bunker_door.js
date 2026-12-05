(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("bunker_door", {
    defaultWin: false,
    init() { return { progress: 0, closed: false }; },
    update(dt, s, input, api) {
      if (s.closed) return;
      if (input.down && input.dy > 2) s.progress = Math.min(1, s.progress + input.dy / 160);
      if (input.swipeDown || input.keys.down) s.progress = Math.min(1, s.progress + dt * 2.2);
      if (s.progress >= 1) {
        s.closed = true;
        api.win("Bunker verrouillé !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawMeteor, OUTLINE } = api.art;
      const gy = api.H * 0.78;
      drawBackground(ctx, api.W, api.H, "#0f172a", "#334155", "#1e293b", gy, api.time);
      drawDino(ctx, api.W * 0.5, gy - 34, { scale: 1.05, mood: s.closed ? "happy" : "panic", time: api.time });
      const top = Math.max(108, Number(api.safeTop) || 108);
      const meteorY = top + 38;
      const doorTop = Math.max(152, top + 62);
      drawMeteor(ctx, api.W * 0.5, meteorY, 34, api.time * 2);
      const doorH = 22 + s.progress * Math.max(40, gy - doorTop);
      ctx.fillStyle = "#64748b";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 4;
      ctx.fillRect(api.W * 0.2, doorTop, api.W * 0.6, doorH);
      ctx.strokeRect(api.W * 0.2, doorTop, api.W * 0.6, doorH);
    }
  });
})();
