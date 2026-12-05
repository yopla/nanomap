// Rendu Stick/Doodle Fouille de Sable (games/fouille_sable/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("fouille_sable", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = s.vw || 384;
    const sim = s.sim || 128;
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 18);
    const availH = Math.max(200, s.H - playTop - 48);
    const boardPx = Math.min(availW, availH);
    const scale = boardPx / vw;
    const ox = (s.W - boardPx) * 0.5;
    const oy = playTop + (availH - boardPx) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(0, 0, vw, vw);
    ctx.strokeRect(0, 0, vw, vw);

    for (const fl of s.fossils) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(fl.x, fl.y, fl.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const mn of s.mines) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(mn.x, mn.y, mn.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Grains de sable échantillonnés au stylo
    const ratio = vw / sim;
    ctx.fillStyle = "#14161a";
    for (let i = 0; i < s.count; i += 4) {
      ctx.fillRect(s.gx[i] * ratio, s.gy[i] * ratio, 2.2, 2.2);
    }

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.ptr.x, s.ptr.y, 40, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("FOSSILES:" + s.fossilsFound + "/" + s.targetFossils + "  VIES:" + s.lives, 20, hudY);
  });
})();
