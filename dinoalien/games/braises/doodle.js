// Rendu Stick/Doodle Braises (games/braises/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("braises", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Sanctuaire
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.goalX, s.goalY, s.goalR, 0, Math.PI * 2);
    ctx.stroke();

    // Force feedback en mode doodle
    const f = s.force;
    if (f && f.charge > 0.02) {
      ctx.save();
      ctx.strokeStyle = f.pull ? "#9333ea" : "#0284c7";
      ctx.lineWidth = 2 + f.intensity * 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(f.x, f.y, 120 * (0.85 + 0.15 * f.charge), 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(f.x, f.y, 10 + f.intensity * 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (s.windTrail && s.windTrail.length >= 2) {
      ctx.save();
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.windTrail[0].x, s.windTrail[0].y);
      for (let i = 1; i < s.windTrail.length; i++) {
        ctx.lineTo(s.windTrail[i].x, s.windTrail[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    for (const pt of s.particles) {
      ctx.fillStyle = pt.toxic ? "#dc2626" : "#14161a";
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.fillText("OK:" + s.saved + "/" + s.targetEmbers + "  ERR:" + s.alerts + "/" + s.maxAlerts, 24, Math.round(Math.max(108, Number(s.safeTop) || 108) + 22));
  });
})();
