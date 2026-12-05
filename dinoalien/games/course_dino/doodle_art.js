// Rendu Stick/Doodle partagé pour les micro-jeux Course 2D (games/course_dino/doodle_art.js)
(function () {
  const INK = "#14161a";

  function drawMicro(ctx, s, api) {
    const W = api.W || s.W;
    const H = api.H || s.H;
    const top = Math.max(108, Number(api.safeTop || s.safeTop) || 108);

    ctx.fillStyle = "#e5e9ef";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    if (s.cameraRotates) {
      ctx.translate(W * 0.5, (top + (H - s.tr.bottomDeck)) * 0.52);
      ctx.rotate(-s.angle - Math.PI * 0.5);
      ctx.translate(-s.x, -s.y);
    }

    const pts = s.tr && s.tr.pts ? s.tr.pts : [];
    if (pts.length > 2) {
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
      ctx.closePath();
      ctx.strokeStyle = INK;
      ctx.lineWidth = s.trackWidth + 4;
      ctx.stroke();
      ctx.strokeStyle = "#f4f6f8";
      ctx.lineWidth = s.trackWidth - 2;
      ctx.stroke();

      // Ligne d'arrivée
      const p0 = pts[0];
      const p1 = pts[1];
      const tang = Math.atan2(p1.y - p0.y, p1.x - p0.x);
      ctx.save();
      ctx.translate(p0.x, p0.y);
      ctx.rotate(tang + Math.PI * 0.5);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -s.trackWidth * 0.5);
      ctx.lineTo(0, s.trackWidth * 0.5);
      ctx.stroke();
      ctx.restore();

      // Dinos
      for (const d of (s.dinos || [])) {
        if (d.got) continue;
        const pt = pts[d.idx];
        ctx.fillStyle = "#16a34a";
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Visée fronde en doodle
    if (s.controlType === "slingshot" && s.slingPulling) {
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.slingPullX * 1.3, s.y + s.slingPullY * 1.3);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Voiture
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    const hw = (s.vehicle ? s.vehicle.length : 34) * 0.5;
    const hh = (s.vehicle ? s.vehicle.width : 22) * 0.5;
    ctx.fillStyle = "#16a34a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.fillRect(-hw, -hh, hw * 2, hh * 2);
    ctx.strokeRect(-hw, -hh, hw * 2, hh * 2);
    ctx.restore();

    ctx.restore();

    ctx.fillStyle = INK;
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText(
      (s.modeLabel || "COURSE") + "  DINOS:" + (s.savedCount || 0) + "/3" + (s.passedHalf ? " [ARRIVEE]" : ""),
      20,
      Math.round(top + 20)
    );
  }

  window.CourseDinoDoodle = { drawMicro };
})();
