// Rendu Doodle Dino Jongleur IK (games/otarie_jongleuse/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function getPin(seg) {
    return {
      x: seg.x + Math.cos(seg.angle) * seg.len,
      y: seg.y + Math.sin(seg.angle) * seg.len
    };
  }

  window.DinoAlienDoodles.register("otarie_jongleuse", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const VW = s.VW || 500;
    const VH = s.VH || 520;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.strokeRect(0, 0, VW, VH);

    // Hoops (green goal)
    for (const h of s.hoops) {
      ctx.fillStyle = h.flash > 0 ? "rgba(22, 163, 74, 0.35)" : "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(h.x, h.y, h.r, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tentacles
    for (const tent of s.tentacles) {
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tent.baseX, tent.baseY);
      for (const n of tent.nodes) ctx.lineTo(n.x, n.y);
      ctx.stroke();
    }

    // Captive tether
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = s.captiveSegs.length - 1; i >= 0; i--) {
      const seg = s.captiveSegs[i];
      if (i === s.captiveSegs.length - 1) ctx.moveTo(seg.x, seg.y);
      const p = getPin(seg);
      ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.captiveBall.x, s.captiveBall.y, s.captiveBall.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Main IK neck
    for (let i = s.armSegs.length - 1; i >= 0; i--) {
      const seg = s.armSegs[i];
      const p = getPin(seg);
      ctx.strokeStyle = s.smashTimer > 0 ? "#16a34a" : "#14161a";
      ctx.lineWidth = 4 + i * 0.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(seg.x, seg.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
    }

    const tip = getPin(s.armSegs[0]);
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, tip.x, tip.y, { scale: s.smashTimer > 0 ? 0.68 : 0.56, doodle: true, time: s.time });
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(tip.x, tip.y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Golden balls (green safe paper)
    for (const b of s.goldBalls) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Urchins (red hazard)
    for (const u of s.urchins) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      for (let k = 0; k < 8; k++) {
        const a = u.spin + (k * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(u.x, u.y);
        ctx.lineTo(u.x + Math.cos(a) * (u.r + 5), u.y + Math.sin(a) * (u.r + 5));
        ctx.stroke();
      }
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.r - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("PANIERS:" + s.baskets + "/" + s.targetBaskets + "  VIES:" + s.lives + "  PTS:" + s.score, 18, hudY);
  });
})();
