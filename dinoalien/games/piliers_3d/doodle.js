// Rendu Doodle Piliers Traveling-Z (games/piliers_3d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const Z_REF = 0.34;

  window.DinoAlienDoodles.register("piliers_3d", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const playTop = safeTop + 42;
    const playH = Math.max(200, s.H - playTop - 16);
    const vx = s.W * 0.5;
    const vy = playTop + playH * 0.30;
    const playerY = vy + playH * 0.58;
    const spreadX = Math.min(s.W * 0.39, 240);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, playTop, s.W, Math.max(10, s.H - playTop));
    ctx.clip();

    // Lignes de perspective 3D
    ctx.strokeStyle = "rgba(20, 22, 26, 0.25)";
    ctx.lineWidth = 1.4;
    for (let k = -3; k <= 3; k++) {
      const fx = vx + (k * 0.42 - s.pxWorld * 0.26) * spreadX * 1.4;
      ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(fx, s.H + 10); ctx.stroke();
    }

    const items = [];
    for (const pil of s.pillars) items.push({ kind: "p", z: pil.z, obj: pil });
    for (const st of s.stars) items.push({ kind: "s", z: st.z, obj: st });
    items.sort((a, b) => b.z - a.z);

    for (const it of items) {
      const scale = Z_REF / Math.max(0.14, it.z);
      if (it.kind === "p") {
        const pil = it.obj;
        const sx = vx + (pil.wx - s.pxWorld * 0.26) * spreadX * scale;
        const pw = Math.max(4, pil.ww * spreadX * scale);
        const botY = vy + (playH * 0.58) * scale;
        const topY = vy - (playH * 0.40) * scale;
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = it.z < 0.9 ? "#dc2626" : "#14161a";
        ctx.lineWidth = it.z < 0.9 ? 2.8 : 1.8;
        ctx.fillRect(sx - pw * 0.5, topY, pw, botY - topY);
        ctx.strokeRect(sx - pw * 0.5, topY, pw, botY - topY);
      } else {
        const st = it.obj;
        const sx = vx + (st.wx - s.pxWorld * 0.26) * spreadX * scale;
        const sy = vy + (playH * 0.52) * scale;
        const sr = Math.max(4, 14 * scale);
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    const playerX = vx + s.pxWorld * spreadX;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, playerX, playerY, { scale: 0.72, doodle: true, time: s.time });
    }
    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.fillText("STARS:" + s.starsCollected + "/" + s.targetStars + " HP:" + s.lives + " PTS:" + s.score, 18, hudY);
  });
})();
