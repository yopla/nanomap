// Rendu Stick/Doodle Dômes Élastiques (games/domes_elastiques/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("domes_elastiques", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const vw = s.vw || 380;
    const vh = s.vh || 420;
    const playTop = top + 40;
    const availW = Math.max(200, s.W - 16);
    const availH = Math.max(200, s.H - playTop - 12);
    const scale = Math.min(availW / vw, availH / vh);
    const ox = (s.W - vw * scale) * 0.5;
    const oy = playTop + (availH - vh * scale) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    for (const d of s.domes) {
      const wobble = Math.sin(d.phase) * d.amp * 0.2;
      for (let rIdx = 3; rIdx >= 1; rIdx--) {
        const frac = rIdx / 3;
        const rad = d.r * frac * (1 + wobble);
        ctx.fillStyle = rIdx === 3 ? "#ffffff" : "transparent";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = rIdx === 3 ? 2.4 : 1.3;
        ctx.beginPath();
        ctx.arc(d.x + d.ox * 0.5, d.y + d.oy * 0.5, Math.max(6, rad), 0, Math.PI * 2);
        if (rIdx === 3) ctx.fill();
        ctx.stroke();
      }
    }

    for (const w of s.waves) {
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const o of s.orbs) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    for (const t of s.thorns) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, vw * 0.5, vh * 0.5, { scale: 0.45, doodle: true, time: s.time });
    }

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("POLLENS:" + s.captured + "/" + s.targetPollen + "  VIES:" + s.lives, 20, hudY);
  });
})();
