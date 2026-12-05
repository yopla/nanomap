// Rendu Stick/Doodle Titanosaure FTL (games/titanosaure_ftl/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("titanosaure_ftl", function (ctx, s) {
    const W = (s && s.W) || 800;
    const H = (s && s.H) || 600;
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    const rooms = (s && Array.isArray(s.rooms)) ? s.rooms : [];
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    for (const r of rooms) {
      ctx.fillStyle = (r.fire > 0 || r.breach > 0) ? "#fecaca" : "#eef2f6";
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);
      ctx.fillStyle = "#14161a";
      ctx.font = "900 12px monospace";
      ctx.textAlign = "left";
      ctx.fillText(String(r.name || r.id || ""), r.x + 6, r.y + 16);
      if (r.fire > 0) ctx.fillText("FEU!", r.x + 8, r.y + r.h - 10);
      if (r.breach > 0) ctx.fillText("BRECHE", r.x + r.w - 54, r.y + r.h - 10);
    }
    const crew = (s && Array.isArray(s.crew)) ? s.crew : [];
    for (const c of crew) {
      ctx.fillStyle = c.col || "#fb923c";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(c.x || 100, c.y || 100, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`COEUR ${Math.ceil((s && s.hull) || 0)}% | FTL ${Math.floor((s && s.ftl) || 0)}%`, W * 0.5, H - 22);
  });
})();
