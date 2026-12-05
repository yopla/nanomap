// Rendu Stick/Doodle Pong Téléport (games/pong_memoire/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("pong_memoire", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const padX = Math.max(16, Math.min(36, s.W * 0.04));
    const arenaTop = safeTop + 36;
    const arenaBottom = s.H - 20;
    const arenaW = Math.max(200, s.W - padX * 2);
    const paddleY = arenaBottom - 38;
    const paddleW = Math.max(82, Math.min(132, arenaW * 0.24));

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(padX, arenaTop, arenaW, arenaBottom - arenaTop);

    for (const br of s.bricks) {
      ctx.strokeStyle = br.star ? "#16a34a" : "#14161a";
      ctx.lineWidth = 2;
      ctx.strokeRect(br.x - br.w * 0.5, br.y - br.h * 0.5, br.w, br.h);
    }

    for (const pt of s.portals) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "#14161a";
    ctx.fillRect(s.px - paddleW * 0.5, paddleY - 8, paddleW, 16);

    if (window.DinoAlienVisuals) {
      for (let i = 0; i < Math.max(0, s.lives); i++) {
        window.DinoAlienVisuals.drawDino(ctx, padX + 26 + i * 32, arenaBottom - 12, { scale: 0.45, doodle: true, time: s.time });
      }
      window.DinoAlienVisuals.drawAlienHero(ctx, s.px, paddleY + 14, { scale: 0.48, doodle: true, time: s.time });
    }

    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("WARP:" + s.returns + "/" + s.targetReturns + " PTS:" + s.score + " HP:" + s.lives, padX, hudY);
  });
})();
