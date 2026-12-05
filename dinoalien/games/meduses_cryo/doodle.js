// Rendu Stick/Doodle Méduses Cryo (games/meduses_cryo/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("meduses_cryo", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = (s && s.vw) || 480;
    const vh = (s && s.vh) || 580;
    const playTop = top + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - playTop - 14) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (Math.max(200, H - playTop - 14) - vh * scale) * 0.5;
    const camY = Number(s && s.camY) || 0;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, vw, vh);

    const medusas = (s && s.medusas) || [];
    for (const m of medusas) {
      const sy = m.y - camY;
      if (sy < 0 || sy > vh) continue;
      if (m.frozenTimer > 0) {
        ctx.fillStyle = "#38bdf8";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.fillRect(m.x - m.w * 0.5, sy - 9, m.w, 18);
        ctx.strokeRect(m.x - m.w * 0.5, sy - 9, m.w, 18);
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(m.x, sy, 20, 12, 0, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    const alien = (s && s.alien) || { x: vw * 0.5, y: vh * 0.7, r: 16 };
    const ay = Math.max(16, Math.min(vh - 16, alien.y - camY));
    ctx.fillStyle = "#4ade80";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(alien.x, ay, alien.r || 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("ALT:" + Math.floor((s && s.maxAlt) || 0) + "/" + ((s && s.targetAlt) || 40) + "M", 18, hudY);
  });
})();
