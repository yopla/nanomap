// Rendu Stick/Doodle Grappin Liane (games/grappin_liane/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("grappin_liane", function (ctx, s, drawApi) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const vw = (s && s.vw) || 560;
    const vh = (s && s.vh) || 440;
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - topY - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 12) - vh * scale) * 0.5;
    const camX = Number(s && s.camX) || 0;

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

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, vw, vh);
    ctx.clip();
    ctx.translate(-camX, 0);

    // Plateforme de départ
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(10, 254, 175, 16);
    ctx.strokeRect(10, 254, 175, 16);

    // Ancres
    for (const a of (s && s.anchors) || []) {
      if (a.x < camX - 40 || a.x > camX + vw + 40) continue;
      ctx.fillStyle = a.used ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(a.x, a.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    const dino = (s && s.dino) || { x: 65, y: 230, r: 14 };
    if (s && s.hook) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(dino.x, dino.y);
      ctx.lineTo(s.hook.x, s.hook.y);
      ctx.stroke();
    }

    // Portail
    const gx = (s && s.goalX) || 2650;
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(gx, vh * 0.45, 30, 0, Math.PI * 2);
    ctx.stroke();

    if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
      window.DinoAlienVisuals.drawDino(ctx, dino.x, dino.y, { scale: 0.45, doodle: true, time: (s && s.time) || 0 });
    } else {
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(dino.x, dino.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // Vide bas
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, vh - 14);
    ctx.lineTo(vw, vh - 14);
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const goalX = (s && s.goalX) || 2650;
    const dx = (s && s.dino && s.dino.x) || 0;
    ctx.fillText("GRAPPIN: " + Math.min(100, Math.round((dx / goalX) * 100)) + "%", 18, hudY);
  });
})();
