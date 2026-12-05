// Rendu Stick/Doodle Chute Infinie (games/chute_infinie/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("chute_infinie", function (ctx, s, drawApi) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const vw = (s && s.vw) || 400;
    const vh = (s && s.vh) || 480;
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 16) / vw, Math.max(200, H - topY - 12) / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 12) - vh * scale) * 0.5;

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

    // Pics au plafond
    ctx.fillStyle = "#dc2626";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = 0; x < vw; x += 20) {
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 10, 18);
      ctx.lineTo(x + 20, 0);
    }
    ctx.fill();
    ctx.stroke();

    // Plateformes
    for (const pf of (s && s.platforms) || []) {
      for (const seg of pf.segs || []) {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2.2;
        ctx.fillRect(seg.x, pf.y, seg.w, pf.h || 14);
        ctx.strokeRect(seg.x, pf.y, seg.w, pf.h || 14);
      }
    }

    // Dino
    const dino = (s && s.dino) || { x: vw * 0.5, y: vh * 0.3, r: 14 };
    if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
      window.DinoAlienVisuals.drawDino(ctx, dino.x, dino.y, {
        scale: 0.45,
        doodle: true,
        flipX: (dino.facing || 1) < 0,
        time: (s && s.time) || 0
      });
    } else {
      ctx.fillStyle = "#16a34a";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(dino.x, dino.y, dino.r || 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const depth = Math.floor((s && s.depth) || 0);
    const target = (s && s.targetDepth) || 60;
    ctx.fillText("PROFONDEUR: " + depth + "/" + target + "M", 18, hudY);
  });
})();
