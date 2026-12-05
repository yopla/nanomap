// Rendu Stick/Doodle Réaction en Chaîne (games/reaction_chaine/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("reaction_chaine", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = s.vw || 380;
    const vh = s.vh || 420;
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (s.W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, vw, vh);

    for (const w of s.waves) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const sp of s.spores) {
      if (sp.mode === 2) continue;
      ctx.save();
      ctx.translate(sp.x, sp.y);
      ctx.rotate(sp.rot + (sp.type ? Math.PI * 0.25 : 0));
      ctx.scale(sp.scale, sp.scale);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = sp.mode === 1 ? "#16a34a" : "#14161a";
      ctx.lineWidth = 2.2;
      const rad = sp.r * 0.75;
      ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
      ctx.strokeRect(-rad, -rad, rad * 2, rad * 2);
      ctx.restore();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SPORES:" + s.evaporated + "/" + s.targetEvaporated + "  ONDES:" + s.chargesLeft, 20, hudY);
  });
})();
