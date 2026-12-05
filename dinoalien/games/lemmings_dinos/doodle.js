// Rendu Doodle Marche des Bébés Dinos (games/lemmings_dinos/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function waterY(t, x) {
    return 472 + Math.sin(t * 4 + x * 0.03) * 5 + Math.sin(t * 2.5 + x * 0.06) * 3;
  }

  window.DinoAlienDoodles.register("lemmings_dinos", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const VW = s.VW || 512;
    const VH = s.VH || 512;
    const MAP = s.MAP || 128;
    const SCALE = s.SCALE || 4;
    const TOOL_BTN = s.TOOL_BTN || { x: VW - 134, y: 8, w: 126, h: 32 };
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

    // Terrain
    for (let iy = 0; iy < MAP; iy++) {
      for (let ix = 0; ix < MAP; ix++) {
        const v = s.mapGrid[iy * MAP + ix];
        if (v === 1) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
        } else if (v === 2) {
          ctx.fillStyle = "#16a34a";
          ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
        } else if (v === 3) {
          ctx.fillStyle = "#dc2626";
          ctx.fillRect(ix * SCALE, iy * SCALE, SCALE, SCALE);
        }
      }
    }

    // Water hazard line
    ctx.strokeStyle = "#dc2626";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let x = 0; x <= VW; x += 8) {
      if (x === 0) ctx.moveTo(x, waterY(s.time, x));
      else ctx.lineTo(x, waterY(s.time, x));
    }
    ctx.stroke();

    // Exit portal
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(s.exitPos.x, s.exitPos.y, s.exitPos.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#16a34a";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText("EXIT", s.exitPos.x, s.exitPos.y + 4);

    // Arrows
    const labels = ["→", "←", "↗", "↖"];
    for (const a of s.arrows) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.fillRect(a.x - 12, a.y - 12, 24, 24);
      ctx.strokeRect(a.x - 12, a.y - 12, 24, 24);
      ctx.fillStyle = "#14161a";
      ctx.font = "bold 14px monospace";
      ctx.textAlign = "center";
      ctx.fillText(labels[a.dir], a.x, a.y + 5);
    }

    // Hazards
    for (const h of s.hazards) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(h.x, h.y, h.rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Baby dinos
    for (const c of s.critters) {
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, c.x, c.y, { scale: 0.36, doodle: true, flipX: c.dir < 0, time: s.time });
      } else {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#14161a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Cursor
    ctx.strokeStyle = s.tool === 1 ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.ptrX, s.ptrY, s.tool === 0 ? 15 : 10, 0, Math.PI * 2);
    ctx.stroke();

    // Tool switch button
    const toolLabel = s.tool === 0 ? "CREUSER" : (s.tool === 1 ? "PONT" : "FLECHE");
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(TOOL_BTN.x, TOOL_BTN.y, TOOL_BTN.w, TOOL_BTN.h);
    ctx.strokeRect(TOOL_BTN.x, TOOL_BTN.y, TOOL_BTN.w, TOOL_BTN.h);
    ctx.fillStyle = "#14161a";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(toolLabel, TOOL_BTN.x + TOOL_BTN.w * 0.5, TOOL_BTN.y + 20);

    ctx.restore();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("SAUVES:" + s.saved + "/" + s.targetSaved + "  PERTES:" + s.lost + "/" + (s.MAX_LOSSES || 10), 18, hudY);
  });
})();
