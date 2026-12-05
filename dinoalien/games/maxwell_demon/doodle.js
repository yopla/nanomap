// Rendu Stick/Doodle Démon de Maxwell (games/maxwell_demon/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("maxwell_demon", function (ctx, s) {
    const midX = s.W * 0.5;
    const topY = Math.min(Math.round(Math.max(108, Number(s.safeTop) || 108) + 48), Math.max(116, s.H - 185));
    const botY = Math.max(topY + 80, s.H - 65);
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(30, topY, s.W - 60, botY - topY);

    const gateY = Number.isFinite(s.gateY) ? s.gateY : s.H * 0.5;
    const gateTop = gateY - s.gateHeight * 0.5;
    const gateBot = gateY + s.gateHeight * 0.5;
    ctx.beginPath();
    ctx.moveTo(midX, topY);
    ctx.lineTo(midX, gateTop);
    ctx.moveTo(midX, gateBot);
    ctx.lineTo(midX, botY);
    ctx.stroke();
    if (!s.gateOpen) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(midX, gateTop);
      ctx.lineTo(midX, gateBot);
      ctx.stroke();
    }
    ctx.fillStyle = "#14161a";
    ctx.fillRect(midX - 7, gateTop - 3, 14, 6);
    ctx.fillRect(midX - 7, gateBot - 3, 14, 6);
    for (const it of s.items) {
      ctx.fillStyle = it.kind === "egg" ? "#2563eb" : "#dc2626";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "center";
    ctx.fillText("BLEU <- | -> ROUGE", midX, botY + 26);
  });
})();
