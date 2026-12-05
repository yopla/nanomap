// Rendu Stick/Doodle Séquence Éclair (games/sequence_35/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("sequence_35", function (ctx, s) {
    const top = Math.max(108, Number(s.safeTop) || 108);
    const hudY = Math.round(top + 22);
    const gridTop = hudY + 26;
    const availH = Math.max(180, s.H - gridTop - 52);
    const availW = Math.max(180, s.W - 36);
    const total = Math.floor(Math.min(availW, availH, 420));
    const cell = Math.floor(total / s.n);
    const realTotal = cell * s.n;
    const ox = Math.floor((s.W - realTotal) * 0.5);
    const oy = Math.floor(gridTop + (availH - realTotal) * 0.5);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(ox - 6, oy - 6, realTotal + 12, realTotal + 12);

    for (const pn of s.panels) {
      const pad = Math.max(4, Math.floor(cell * 0.08));
      const bx = ox + pn.gx * cell + pad;
      const by = oy + pn.gy * cell + pad;
      const bw = cell - pad * 2;

      ctx.fillStyle = pn.errT > 0 ? "#dc2626" : (pn.done ? "#16a34a" : "#ffffff");
      ctx.strokeStyle = pn.errT > 0 ? "#dc2626" : "#14161a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(bx, by, bw, bw);
      ctx.strokeRect(bx, by, bw, bw);

      ctx.fillStyle = (pn.done || pn.errT > 0) ? "#ffffff" : "#14161a";
      ctx.font = "900 " + Math.max(16, Math.floor(bw * 0.38)) + "px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(pn.num), bx + bw * 0.5, by + bw * 0.52);
      ctx.textBaseline = "alphabetic";
    }

    if (window.DinoAlienVisuals) {
      const yBot = Math.min(s.H - 28, oy + realTotal + 28);
      window.DinoAlienVisuals.drawAlienHero(ctx, 42, yBot, { scale: 0.5, doodle: true, time: s.time });
      window.DinoAlienVisuals.drawDino(ctx, s.W - 44, yBot, { scale: 0.48, doodle: true, time: s.time, flipX: true });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("CIBLE:" + Math.min(s.totalPanels, s.nextNum) + "/" + s.totalPanels + "  PTS:" + s.score, 22, hudY);
  });
})();
