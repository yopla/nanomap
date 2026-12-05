(function () {
  window.DinoAlienMicrogames = window.DinoAlienMicrogames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };
  window.DinoAlienMicrogames.register("fire_tail", {
    defaultWin: false,
    init(env) {
      return { heat: 100, dinoX: env.W * 0.5, dir: 1, puffs: [] };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const margin = Math.min(140, W * 0.28);
      s.dinoX = Math.max(margin, Math.min(W - margin, s.dinoX * sx));
      for (const p of s.puffs) { p.x *= sx; p.y *= sy; }
    },
    update(dt, s, input, api) {
      const margin = Math.min(140, api.W * 0.28);
      s.dinoX += s.dir * 135 * dt;
      if (s.dinoX > api.W - margin) { s.dinoX = api.W - margin; s.dir = -1; }
      if (s.dinoX < margin) { s.dinoX = margin; s.dir = 1; }
      if (input.rubEnergy > 4 && input.down) {
        s.heat -= input.rubEnergy * 0.48;
        if (Math.random() < 0.3) api.audio.playTick();
        s.puffs.push({ x: input.x, y: input.y, r: 10, a: 1 });
      }
      if (input.justDown || input.justKeys.action) {
        s.heat -= 16;
        api.audio.playTick();
        s.puffs.push({ x: s.dinoX - 50 * s.dir, y: api.H * 0.58, r: 14, a: 1 });
      }
      for (let i = s.puffs.length - 1; i >= 0; i--) {
        s.puffs[i].r += 48 * dt;
        s.puffs[i].a -= 2.3 * dt;
        if (s.puffs[i].a <= 0) s.puffs.splice(i, 1);
      }
      if (s.heat <= 0) {
        s.heat = 0;
        api.win("Ouf, queue éteinte !");
      }
    },
    draw(ctx, s, api) {
      const { drawBackground, drawDino, drawFlame, drawSpeech, OUTLINE } = api.art;
      const gy = api.H * 0.74;
      drawBackground(ctx, api.W, api.H, "#221118", "#8c2d19", "#261614", gy, api.time);
      drawDino(ctx, s.dinoX, gy - 42, { scale: 1.3, flipX: s.dir < 0, mood: s.heat <= 0 ? "happy" : "panic", time: api.time });
      if (s.heat > 0) {
        const sc = 0.6 + (s.heat / 100) * 1.05;
        const tailX = s.dinoX - 58 * s.dir;
        drawFlame(ctx, tailX, gy - 54, sc, api.time);
      }
      for (const p of s.puffs) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.a);
        ctx.fillStyle = "#fed7aa";
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#1c1211";
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.fillRect(api.W * 0.25, api.H * 0.84, api.W * 0.5, 20);
      ctx.strokeRect(api.W * 0.25, api.H * 0.84, api.W * 0.5, 20);
      ctx.fillStyle = s.heat > 50 ? "#ef4444" : "#facc15";
      ctx.fillRect(api.W * 0.25 + 3, api.H * 0.84 + 3, Math.max(0, (api.W * 0.5 - 6) * (s.heat / 100)), 14);
      if (api.outcome === "win") drawSpeech(ctx, s.dinoX, gy - 110, "COOL !", "#dcfce7");
    }
  });
})();
