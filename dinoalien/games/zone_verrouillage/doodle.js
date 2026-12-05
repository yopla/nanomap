// Rendu Stick/Doodle Zone de Verrouillage (games/zone_verrouillage/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("zone_verrouillage", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const lay = s.layout || {
      zx: 20,
      zy: top + 42,
      zw: s.W - 40,
      zh: Math.max(180, s.H - top - 118),
      barY: s.H - 64,
      barH: 52
    };

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Scan arena
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = s.inside ? "#14161a" : "#dc2626";
    ctx.lineWidth = 2.2;
    ctx.fillRect(lay.zx, lay.zy, lay.zw, lay.zh);
    ctx.strokeRect(lay.zx, lay.zy, lay.zw, lay.zh);

    // Red jammers
    for (const j of (s.jammers || [])) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(j.x, j.y, j.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 12px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", j.x, j.y);
    }

    // Target capsule
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = s.overlapping ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.gx, s.gy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, s.gx, s.gy, { scale: 0.42, doodle: true, time: s.time });
    }

    // Player scanner ring
    ctx.strokeStyle = s.overlapping ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, 22, 0, Math.PI * 2);
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, s.cx, s.cy, { scale: 0.4, doodle: true, time: s.time });
    }

    // Telemetry bar
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(lay.zx, lay.barY, lay.zw, lay.barH);
    ctx.strokeRect(lay.zx, lay.barY, lay.zw, lay.barH);
    ctx.fillStyle = "#16a34a";
    ctx.fillRect(lay.zx + 10, lay.barY + 10, (lay.zw - 20) * (s.lockAlpha || 0), 12);
    ctx.strokeRect(lay.zx + 10, lay.barY + 10, lay.zw - 20, 12);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("LOCK:" + (s.lockedCount || 0) + "/" + (s.targetLocks || 7) + "  " + Math.round((s.lockAlpha || 0) * 100) + "%", 18, hudY);
  });
})();
