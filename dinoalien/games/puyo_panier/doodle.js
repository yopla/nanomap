// Rendu Stick/Doodle Puyo-Pac (games/puyo_panier/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("puyo_panier", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const ar = s.arena;
    const blob = s.blob;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(ar.x, ar.y, ar.w, ar.h);

    for (const w of s.walls) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeRect(w.x, w.y, w.w, w.h);
    }

    // Panier vert
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.basket.x, s.basket.y, s.basket.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#16a34a";
    ctx.font = "900 11px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PANIER", s.basket.x, s.basket.y);

    // Spores
    for (const f of s.feeds) {
      ctx.fillStyle = "#16a34a";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Puyos rouges
    for (const g of s.ghosts) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 13px monospace";
      ctx.fillText("!", g.x, g.y + 1);
    }

    // Blob Soft-Body
    const pts = blob.nodes.map((n) => ({ x: blob.x + n.ax * n.r, y: blob.y + n.ay * n.r }));
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    const len = pts.length;
    ctx.moveTo((pts[len - 1].x + pts[0].x) * 0.5, (pts[len - 1].y + pts[0].y) * 0.5);
    for (let i = 0; i < len; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % len];
      ctx.quadraticCurveTo(p1.x, p1.y, (p1.x + p2.x) * 0.5, (p1.y + p2.y) * 0.5);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, blob.x, blob.y, { scale: 0.6, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("SPORES:" + s.delivered + "/" + s.targetSpores + "  SAC:" + s.carried + "  VIES:" + s.lives, 20, hudY);
  });
})();
