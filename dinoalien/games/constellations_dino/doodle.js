// Rendu Stick/Doodle Constellations de Dinos (games/constellations_dino/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };
  window.DinoAlienDoodles.register("constellations_dino", function (ctx, s) {
    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    for (const l of s.links) {
      const a = s.stars[l.a];
      const b = s.stars[l.b];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    for (let i = 0; i < s.stars.length; i++) {
      const st = s.stars[i];
      ctx.fillStyle = i === s.activeStar ? "#16a34a" : "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawDino(ctx, s.W - 72, s.H - 64, { scale: 0.72, doodle: true, flipX: true, time: s.time });
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "800 14px monospace";
    ctx.textAlign = "left";
    ctx.fillText("CONSTELLATIONS (SANS CHRONO) • -> POUR REPRENDRE", 18, s.H - 22);
  });
})();
