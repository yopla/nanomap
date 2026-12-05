// Rendu Stick/Doodle Infiltration (games/infiltration_salles/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || {
    _map: {},
    register(id, fn) { this._map[id] = fn; },
    get(id) { return this._map[id]; }
  };

  window.DinoAlienDoodles.register("infiltration_salles", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const lay = s.layout || { bx: 12, by: top + 40, bw: s.W - 24, bh: Math.max(200, s.H - top - 52), sc: 1 };
    const VSIZE = 512;
    const VCELL = 32;

    const tx = (vx) => lay.bx + (vx / VSIZE) * lay.bw;
    const ty = (vy) => lay.by + (vy / VSIZE) * lay.bh;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(lay.bx, lay.by, lay.bw, lay.bh);
    ctx.strokeRect(lay.bx, lay.by, lay.bw, lay.bh);

    // Walls
    const cw = (VCELL / VSIZE) * lay.bw;
    const ch = (VCELL / VSIZE) * lay.bh;
    const wg = s.wallGrid || [];
    ctx.fillStyle = "#14161a";
    for (let gy = 0; gy < 16; gy++) {
      for (let gx = 0; gx < 16; gx++) {
        if (wg[gy * 16 + gx] === 1) {
          ctx.fillRect(lay.bx + gx * cw + 1, lay.by + gy * ch + 1, cw - 2, ch - 2);
        }
      }
    }

    // Guards & red vision wedge
    for (const g of (s.guards || [])) {
      const gx = tx(g.x);
      const gy = ty(g.y);
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.arc(gx, gy, g.range * lay.sc * 0.85, g.ang - g.fov, g.ang + g.fov);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(gx, gy, 9 * lay.sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Terminals
    for (const tm of (s.terminals || [])) {
      const mx = tx(tm.x);
      const my = ty(tm.y);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2.2;
      ctx.fillRect(mx - 10, my - 10, 20, 20);
      ctx.strokeRect(mx - 10, my - 10, 20, 20);
      if (tm.progress > 0.02) {
        ctx.fillStyle = "#16a34a";
        ctx.font = "900 10px monospace";
        ctx.textAlign = "center";
        ctx.fillText(Math.round(tm.progress * 100) + "%", mx, my - 16);
      }
    }

    // Player
    if (s.player) {
      const px = tx(s.player.x);
      const py = ty(s.player.y);
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: 0.42 * lay.sc, doodle: true, time: s.time });
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("DATA:" + (s.hacked || 0) + "/" + (s.targetTerminals || 5) + "  ALERTES:" + (s.alerts || 0) + "/" + (s.maxAlerts || 3), 18, hudY);
  });
})();
