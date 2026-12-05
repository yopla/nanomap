// Rendu Stick/Doodle Bouclier Orbital (games/bouclier_orbital/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("bouclier_orbital", function (ctx, s, drawApi) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const vw = (s && s.vw) || 440;
    const vh = (s && s.vh) || 440;
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - topY - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 12) - vh * scale) * 0.5;
    const cx = vw * 0.5;
    const cy = vh * 0.5;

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

    // Œuf central
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 23, 29, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Bouclier arc
    const ang = Number(s && s.shieldAngle) || -Math.PI * 0.5;
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx, cy, 68, ang - 0.62, ang + 0.62);
    ctx.stroke();

    // Projectiles
    for (const pr of (s && s.projectiles) || []) {
      ctx.fillStyle = pr.deflected ? "#2563eb" : "#dc2626";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, pr.r || 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const defl = (s && s.deflected) || 0;
    const targ = (s && s.targetDeflect) || 25;
    const hp = s && Number.isFinite(s.hp) ? s.hp : 3;
    ctx.fillText("BOUCLIER: " + defl + "/" + targ + "  VIES:" + hp, 18, hudY);
  });
})();
