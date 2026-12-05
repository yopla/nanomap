// Rendu Stick/Doodle Feuille & Pluie (games/feuille_pluie/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("feuille_pluie", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const scale = Math.min(Math.max(200, W - 20) / 520, Math.max(200, H - topY - 14) / 420);
    const ox = (W - 520 * scale) * 0.5;
    const oy = topY + (Math.max(200, H - topY - 14) - 420 * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.strokeRect(0, 0, 520, 420);

    const pots = (s && s.pots) || [];
    for (let i = 0; i < pots.length; i++) {
      const pot = pots[i];
      ctx.fillStyle = pot.bloomed ? "#4ade80" : "#cbd5e1";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.fillRect(pot.x - 28, pot.y, 56, pot.h || 40);
      ctx.strokeRect(pot.x - 28, pot.y, 56, pot.h || 40);
    }

    const leaf = (s && s.leaf) || { x: 260, y: 215, angle: 0, halfLen: 58 };
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle || 0);
    ctx.fillStyle = "#22c55e";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, leaf.halfLen || 58, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    const drops = (s && s.drops) || [];
    ctx.fillStyle = "#0284c7";
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i];
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r || 5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  });
})();
