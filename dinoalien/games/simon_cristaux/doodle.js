// Rendu Stick/Doodle Simon Cristaux (games/simon_cristaux/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const COLS = ["#0284c7", "#db2777", "#ca8a04", "#16a34a"];

  window.DinoAlienDoodles.register("simon_cristaux", function (ctx, s) {
    const W = (s && s.W) || 600;
    const H = (s && s.H) || 600;
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 46;
    const availW = Math.max(200, W - 36);
    const availH = Math.max(200, H - topY - 40);
    const box = Math.min(availW, availH, 380);
    const gap = Math.max(12, box * 0.06);
    const padSize = (box - gap) * 0.5;
    const ox = (W - box) * 0.5;
    const oy = topY + (availH - box) * 0.5;
    const pads = [
      { x: ox, y: oy },
      { x: ox + padSize + gap, y: oy },
      { x: ox, y: oy + padSize + gap },
      { x: ox + padSize + gap, y: oy + padSize + gap }
    ];

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, W, H);

    const active = s && typeof s.activePad === "number" ? s.activePad : -1;
    for (let i = 0; i < 4; i++) {
      const p = pads[i];
      ctx.fillStyle = active === i ? "#fde047" : COLS[i];
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = active === i ? 4 : 2.5;
      ctx.fillRect(p.x, p.y, padSize, padSize);
      ctx.strokeRect(p.x, p.y, padSize, padSize);
    }

    const seqLen = (s && s.seq && s.seq.length) || 3;
    const target = (s && s.targetLength) || 8;
    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SIMON:" + seqLen + "/" + target + " VIES:" + ((s && s.lives) || 2), 18, Math.round(safeTop + 20));
  });
})();
