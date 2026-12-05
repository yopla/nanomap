// Rendu Stick/Doodle Foreuse Dino (games/foreuse_cristaux/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  window.DinoAlienDoodles.register("foreuse_cristaux", function (ctx, s, drawApi) {
    const top = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const gw = s.gw || 24;
    const gh = s.gh || 24;
    const availW = Math.max(200, s.W - 24);
    const availH = Math.max(180, s.H - top - 54);
    const cell = Math.min(availW / gw, availH / gh);
    const ox = (s.W - cell * gw) * 0.5;
    const oy = top + 40 + (availH - cell * gh) * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.strokeRect(ox, oy, gw * cell, gh * cell);

    for (let y = 0; y < gh; y++) {
      for (let x = 0; x < gw; x++) {
        const id = y * gw + x;
        const v = s.map[id];
        const px = ox + x * cell;
        const py = oy + y * cell;

        if (v === 1) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
          ctx.strokeStyle = "rgba(20, 22, 26, 0.25)";
          ctx.lineWidth = 0.8;
          ctx.strokeRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
        } else if (v === 3) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
          ctx.fillStyle = "#16a34a";
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + cell * 0.5, py + cell * 0.14);
          ctx.lineTo(px + cell * 0.86, py + cell * 0.5);
          ctx.lineTo(px + cell * 0.5, py + cell * 0.86);
          ctx.lineTo(px + cell * 0.14, py + cell * 0.5);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (v === 4) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(px + 0.5, py + 0.5, cell - 1, cell - 1);
          ctx.fillStyle = "#dc2626";
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(px + cell * 0.5, py + cell * 0.5, cell * 0.32, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }

        if (s.sel[id] > 0) {
          ctx.strokeStyle = "#14161a";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(px + 2, py + 2);
          ctx.lineTo(px + cell - 2, py + cell - 2);
          ctx.stroke();
        }
      }
    }

    const bx = ox + (s.bx + 0.5) * cell;
    const by = oy + (s.by + 0.5) * cell;
    if (window.DinoAlienVisuals) {
      window.DinoAlienVisuals.drawAlienHero(ctx, bx, by, {
        scale: Math.max(0.28, cell / 34),
        doodle: true,
        time: s.time
      });
    } else {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, cell * 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("CRISTAUX:" + s.crystalsFound + "/" + s.targetCrystals + "  COQUE:" + s.lives, 20, hudY);
  });
})();
