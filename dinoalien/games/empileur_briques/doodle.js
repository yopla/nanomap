// Rendu Stick/Doodle Empileur Néon (games/empileur_briques/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("empileur_briques", function (ctx, s, drawApi) {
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
    const camY = Number(s && s.camY) || 0;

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
    ctx.translate(0, camY);

    for (const b of (s && s.stack) || []) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.2;
      ctx.fillRect(b.x, b.y, b.w, b.h || 24);
      ctx.strokeRect(b.x, b.y, b.w, b.h || 24);
    }

    if (s && s.active) {
      const a = s.active;
      ctx.fillStyle = "#f59e0b";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.4;
      ctx.fillRect(a.x, a.y, a.w, a.h || 24);
      ctx.strokeRect(a.x, a.y, a.w, a.h || 24);
    }

    ctx.restore();
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    const fl = (s && s.floor) || 0;
    const tf = (s && s.targetFloors) || 15;
    ctx.fillText("ÉTAGES: " + fl + "/" + tf, 18, hudY);
  });
})();
