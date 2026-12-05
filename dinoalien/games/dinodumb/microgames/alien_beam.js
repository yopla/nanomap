(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("alien_beam", {
    defaultWin: false,
    init(env) {
      return {
        shipX: env.W * 0.25,
        dinoX: env.W * 0.72,
        dinoDir: -1,
        progress: 0,
        extracted: false
      };
    },
    resize(s, W, _H, oldW) {
      const sx = oldW > 0 ? W / oldW : 1;
      const dMargin = Math.min(90, W * 0.2);
      const sMargin = Math.min(60, W * 0.15);
      s.dinoX = Math.max(dMargin, Math.min(W - dMargin, s.dinoX * sx));
      s.shipX = Math.max(sMargin, Math.min(W - sMargin, s.shipX * sx));
    },
    update(dt, s, input, api) {
      if (s.extracted) return;
      s.dinoX += s.dinoDir * 78 * dt;
      if (s.dinoX > api.W - 90) s.dinoDir = -1;
      if (s.dinoX < 90) s.dinoDir = 1;

      if (input.down) s.shipX += (input.x - s.shipX) * Math.min(1, dt * 12);
      if (input.keys.left) s.shipX -= 320 * dt;
      if (input.keys.right) s.shipX += 320 * dt;
      s.shipX = Math.max(60, Math.min(api.W - 60, s.shipX));

      if (Math.abs(s.shipX - s.dinoX) < 58) {
        s.progress += dt / 1.1;
        if (s.progress >= 1) {
          s.progress = 1;
          s.extracted = true;
          api.win("Dino téléporté à bord !");
        }
      } else {
        s.progress = Math.max(0, s.progress - dt * 0.45);
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawAlien, OUTLINE } = api.art;
      const gy = api.H * 0.78;
      drawBackground(ctx, api.W, api.H, "#090d24", "#1d4ed8", "#1e293b", gy, api.time);

      const shipY = Math.max(148, Math.round((Number(api.safeTop) || 108) + 46));
      // Cône rayon tracteur
      const locked = Math.abs(s.shipX - s.dinoX) < 58;
      ctx.save();
      ctx.fillStyle = locked ? "rgba(74, 222, 128, 0.35)" : "rgba(56, 189, 248, 0.25)";
      ctx.beginPath();
      ctx.moveTo(s.shipX - 18, shipY + 14);
      ctx.lineTo(s.shipX + 18, shipY + 14);
      ctx.lineTo(s.shipX + 56, gy);
      ctx.lineTo(s.shipX - 56, gy);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Soucoupe + Alien
      drawAlien(ctx, s.shipX, shipY - 12, { scale: 0.75, time: api.time });
      ctx.fillStyle = "#94a3b8";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(s.shipX, shipY + 10, 48, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const liftY = gy - 34 - s.progress * (gy - shipY - 70);
      drawDino(ctx, s.dinoX, liftY, { scale: 1.0, mood: s.extracted ? "happy" : "panic", time: api.time });
    }
  });
})();
