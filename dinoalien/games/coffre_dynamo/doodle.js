// Rendu Stick/Doodle Coffre-Fort Dynamo (games/coffre_dynamo/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("coffre_dynamo", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const playTop = hudY + 26;
    const playH = Math.max(180, s.H - playTop - 20);
    const cx = s.W * 0.5;
    const cy = playTop + playH * 0.52;
    const radius = Math.max(68, Math.min(168, Math.min(s.W * 0.36, playH * 0.41)));

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Cadre coffre
    const doorSize = radius * 2.34;
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(cx - doorSize * 0.5, cy - doorSize * 0.5, doorSize, doorSize);

    // Zone cible positive
    let diff = (s.angle - s.targetAngle) % (Math.PI * 2);
    if (diff < -Math.PI) diff += Math.PI * 2;
    if (diff > Math.PI) diff -= Math.PI * 2;
    const inZone = Math.abs(diff) <= s.tol;

    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, s.targetAngle - s.tol, s.targetAngle + s.tol);
    ctx.stroke();

    // Roue encre
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    for (let k = 0; k < 8; k++) {
      const a = s.angle + (k * Math.PI) / 4;
      ctx.lineWidth = k % 2 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      ctx.stroke();
    }

    const holdRatio = Math.min(1, s.holdT / Math.max(0.1, s.holdReq));
    if (holdRatio > 0) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.56, -Math.PI / 2, -Math.PI / 2 + holdRatio * Math.PI * 2);
      ctx.stroke();
    }

    const pinX = cx + Math.cos(s.angle) * radius;
    const pinY = cy + Math.sin(s.angle) * radius;
    ctx.fillStyle = inZone ? "#16a34a" : "#dc2626";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(pinX, pinY, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, 44, Math.min(s.H - 42, cy + radius + 50), { scale: 0.65, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawDino(ctx, s.W - 46, Math.min(s.H - 42, cy + radius + 50), { scale: 0.62, doodle: true, time: s.time, flipX: true });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("VERROUS " + s.locksDone + "/" + s.targetLocks + "  PTS:" + s.score, 22, hudY);
  });
})();
