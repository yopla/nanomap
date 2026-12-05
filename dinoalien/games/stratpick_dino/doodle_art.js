// Rendu Stick/Doodle partagé pour les micro-jeux StratPick (games/stratpick_dino/doodle_art.js)
(function () {
  const INK = "#14161a";
  const BLUE = "#0284c7";
  const RED = "#dc2626";

  function drawMicro(ctx, s, api) {
    const W = api.W || s.W, H = api.H || s.H;
    const ar = s.arena;
    ctx.fillStyle = "#e5e9ef";
    ctx.fillRect(0, 0, W, H);

    // Score bar
    const sbY = ar.y - 30;
    ctx.fillStyle = "#f4f6f8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(ar.x, sbY, ar.w, 24);
    ctx.strokeRect(ar.x, sbY, ar.w, 24);
    ctx.font = "900 12px monospace";
    ctx.fillStyle = BLUE; ctx.textAlign = "left";
    ctx.fillText(s.objective === "waves" ? ("BASE " + Math.round(s.baseHp)) : ("BLEU " + Math.round(s.playerScore)), ar.x + 8, sbY + 16);
    ctx.fillStyle = INK; ctx.textAlign = "center";
    ctx.fillText(s.modeLabel || "STRATPICK", ar.x + ar.w * 0.5, sbY + 16);
    ctx.fillStyle = RED; ctx.textAlign = "right";
    ctx.fillText(s.objective === "waves" ? ("KO " + Math.round(s.playerScore)) : ("ROUGE " + Math.round(s.aiScore)), ar.x + ar.w - 8, sbY + 16);

    if (s.mode === "turn" && s.tb) {
      const tb = s.tb;
      for (let gy = 0; gy < tb.rows; gy++) {
        for (let gx = 0; gx < tb.cols; gx++) {
          const x = tb.ox + gx * tb.tile, y = tb.oy + gy * tb.tile;
          const isW = tb.walls.has(gx + "," + gy);
          ctx.fillStyle = isW ? "#94a3b8" : "#f8fafc";
          ctx.fillRect(x, y, tb.tile, tb.tile);
          ctx.strokeStyle = INK; ctx.lineWidth = 1.2;
          ctx.strokeRect(x, y, tb.tile, tb.tile);
        }
      }
      for (const u of tb.units) {
        if (!u.alive) continue;
        ctx.fillStyle = u.team === 0 ? BLUE : RED;
        ctx.strokeStyle = INK; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(u.rx, u.ry, tb.tile * 0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      return;
    }

    // Arena box
    ctx.fillStyle = "#f4f6f8";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(ar.x, ar.y, ar.w, ar.h);
    ctx.strokeRect(ar.x, ar.y, ar.w, ar.h);

    // Zones / Payload / Stars
    for (const z of (s.zones || [])) {
      ctx.strokeStyle = z.owner === 0 ? BLUE : z.owner === 1 ? RED : INK;
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = INK; ctx.font = "700 11px monospace"; ctx.textAlign = "center";
      ctx.fillText(`${z.label} ${z.pCount}-${z.aCount}`, z.x, z.y + 4);
    }
    if (s.objective === "escort" && s.payloadPos) {
      ctx.fillStyle = "#fde047"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(s.payloadPos.x - 18, s.payloadPos.y - 12, 36, 24);
      ctx.strokeRect(s.payloadPos.x - 18, s.payloadPos.y - 12, 36, 24);
    }
    for (const st of (s.stars || [])) {
      ctx.fillStyle = "#eab308"; ctx.strokeStyle = INK; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(st.x, st.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Walls & Rocks
    ctx.fillStyle = "#cbd5e1"; ctx.strokeStyle = INK; ctx.lineWidth = 2;
    for (const w of (s.walls || [])) {
      ctx.fillRect(w.x, w.y, w.w, w.h); ctx.strokeRect(w.x, w.y, w.w, w.h);
    }
    for (const rk of (s.rocks || [])) {
      ctx.beginPath();
      rk.pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }

    // Turrets
    for (const t of (s.turrets || [])) {
      ctx.fillStyle = t.team === 0 ? BLUE : RED;
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.fillRect(t.x - 10, t.y - 10, 20, 20);
      ctx.strokeRect(t.x - 10, t.y - 10, 20, 20);
    }

    // Units
    for (const u of (s.units || [])) {
      ctx.fillStyle = u.team === 0 ? BLUE : RED;
      ctx.strokeStyle = INK; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(u.x, u.y, u.rad || 10, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // Bullets
    ctx.fillStyle = INK;
    for (const b of (s.bullets || [])) {
      ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }

  window.StratPickDinoDoodle = { drawMicro };
})();
