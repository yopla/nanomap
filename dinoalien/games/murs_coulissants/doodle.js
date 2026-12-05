// Rendu Stick/Doodle Murs Coulissants (games/murs_coulissants/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("murs_coulissants", function (ctx, s, drawApi) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const vw = (s && s.vw) || 400;
    const vh = (s && s.vh) || 440;
    const playTop = safeTop + 40;
    const availW = Math.max(200, W - 16);
    const availH = Math.max(200, H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;
    const camY = (s && Number.isFinite(s.camY)) ? s.camY : -200;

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

    ctx.beginPath();
    ctx.rect(1, 1, vw - 2, vh - 2);
    ctx.clip();
    ctx.translate(0, -camY);

    const walls = (s && s.walls) || [];
    for (const w of walls) {
      if (w.y < camY - 30 || w.y > camY + vh + 30) continue;
      const leftEdge = Math.max(12, w.center - w.gapHalf);
      const rightEdge = Math.min(vw - 12, w.center + w.gapHalf);
      ctx.fillStyle = w.cleared ? "#86efac" : "#38bdf8";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      if (leftEdge > 6) {
        ctx.fillRect(6, w.y - 10, leftEdge - 6, 20);
        ctx.strokeRect(6, w.y - 10, leftEdge - 6, 20);
      }
      if (vw - 6 - rightEdge > 6) {
        ctx.fillRect(rightEdge, w.y - 10, vw - 6 - rightEdge, 20);
        ctx.strokeRect(rightEdge, w.y - 10, vw - 6 - rightEdge, 20);
      }
    }

    const px = (s && Number.isFinite(s.playerX)) ? s.playerX : vw * 0.5;
    const py = (s && Number.isFinite(s.playerY)) ? s.playerY : 32;
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(px, py - 13);
    ctx.lineTo(px + 12, py + 10);
    ctx.lineTo(px - 12, py + 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("RANGEE:" + ((s && s.row) || 0) + "/" + ((s && s.targetRows) || 15) + "  VIES:" + ((s && s.hearts) || 0), 18, safeTop + 20);
  });
})();
