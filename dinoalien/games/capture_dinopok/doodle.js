// Rendu Stick/Doodle Dino Capture (games/capture_dinopok/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("capture_dinopok", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 220));
    const botY = Math.max(topY + 180, H - 16);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;

    const dino = (s && s.dino) || { x: W * 0.5, y: topY + (botY - topY) * 0.36 };
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(dino.x, dino.y, 24, 22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const aimFrac = Number.isFinite(s && s.aimFrac) ? s.aimFrac : 0.6;
    const curR = 14 + 52 * aimFrac;
    ctx.strokeStyle = "#14161a";
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.arc(dino.x, dino.y, curR, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    const cap = (s && s.capsule) || { x: W * 0.5, y: botY - 46 };
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(cap.x, cap.y, 16, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.arc(cap.x, cap.y, 16, 0, Math.PI); ctx.closePath(); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText(`CAPTURES ${(s && s.captured) || 0}/${(s && s.targetCaptures) || 5}`, 18, safeTop + 20);
  });
})();
