// Rendu Stick/Doodle Blackjack Alien (games/blackjack_alien/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("blackjack_alien", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 260));
    const boxW = Math.min(500, W - 32);
    const boxX = (W - boxW) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;

    // Jauge NN doodle
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(boxX, topY + 8, boxW, 38);
    ctx.strokeRect(boxX, topY + 8, boxW, 38);
    const out = Math.max(0, Math.min(1, Number(s && s.displayOut) || 0.5));
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(boxX + 4, topY + 12, (boxW - 8) * out, 30);

    // Tapis
    ctx.fillStyle = "#eceff3";
    ctx.fillRect(boxX, topY + 58, boxW, H - topY - 134);
    ctx.strokeRect(boxX, topY + 58, boxW, H - topY - 134);

    const drawMini = (hand, y) => {
      if (!Array.isArray(hand)) return;
      hand.forEach((c, idx) => {
        const cx = boxX + 16 + idx * 44;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(cx, y, 36, 50);
        ctx.strokeRect(cx, y, 36, 50);
        ctx.fillStyle = "#14161a";
        ctx.font = "900 13px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText((c && c.r) ? c.r : "?", cx + 18, y + 25);
      });
    };
    drawMini(s && s.dealerHand, topY + 78);
    drawMini(s && s.playerHand, topY + 150);

    // Boutons
    const btnY = H - 62;
    const btnW = (boxW - 14) * 0.5;
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(boxX, btnY, btnW, 44);
    ctx.strokeRect(boxX, btnY, btnW, 44);
    ctx.fillStyle = "#4ade80";
    ctx.fillRect(boxX + btnW + 14, btnY, btnW, 44);
    ctx.strokeRect(boxX + btnW + 14, btnY, btnW, 44);

    ctx.fillStyle = "#14161a";
    ctx.font = "900 14px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TIRER", boxX + btnW * 0.5, btnY + 22);
    ctx.fillText("RESTER", boxX + btnW + 14 + btnW * 0.5, btnY + 22);

    ctx.textAlign = "left";
    ctx.fillText(`MANCHES ${(s && s.playerWins) || 0}/3 vs IA ${(s && s.dealerWins) || 0}/3`, 18, safeTop + 20);
  });
})();
