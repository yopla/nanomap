// Rendu Stick/Doodle Slalom Forêt 3D (games/slalom_foret_3d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function terrainHeight(x, z) {
    return Math.sin(x * 0.25) * 0.52 + Math.cos(z * 0.18) * 0.48 + Math.sin((x + z) * 0.11) * 0.42;
  }

  function project3D(wx, wy, wz, s, minY, viewH) {
    const dz = wz - s.camZ;
    if (dz <= 0.45) return null;
    const fov = Math.max(175, Math.min(s.W, viewH) * 0.56);
    const dx = wx - s.camX;
    const dy = wy - s.camY;
    const cb = Math.cos(s.bank);
    const sb = Math.sin(s.bank);
    return {
      sx: s.W * 0.5 + ((dx * cb - dy * sb) / dz) * fov,
      sy: minY + viewH * 0.42 - ((dx * sb + dy * cb) / dz) * fov,
      scale: fov / dz,
      dz
    };
  }

  window.DinoAlienDoodles.register("slalom_foret_3d", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const minY = top + 40;
    const viewH = Math.max(200, s.H - minY);
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, minY, s.W, s.H - minY);
    ctx.clip();

    const items = [];
    for (const t of s.trees) {
      const baseY = terrainHeight(t.x, t.z);
      const pBase = project3D(t.x, baseY, t.z, s, minY, viewH);
      const pTop = project3D(t.x, baseY + t.h, t.z, s, minY, viewH);
      if (pBase && pTop) items.push({ kind: "tree", dz: pBase.dz, pBase, pTop, s: pBase.scale });
    }
    for (const r of s.rings) {
      if (r.hit) continue;
      const p = project3D(r.x, r.y, r.z, s, minY, viewH);
      if (p) items.push({ kind: "ring", dz: p.dz, sx: p.sx, sy: p.sy, sr: 1.05 * p.scale });
    }
    items.sort((a, b) => b.dz - a.dz);

    for (const it of items) {
      if (it.kind === "tree") {
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = Math.max(1.5, it.s * 0.04);
        const hw = it.s * 0.46;
        ctx.beginPath();
        ctx.moveTo(it.pTop.sx, it.pTop.sy);
        ctx.lineTo(it.pBase.sx - hw, it.pBase.sy);
        ctx.lineTo(it.pBase.sx + hw, it.pBase.sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.strokeStyle = "#16a34a";
        ctx.lineWidth = Math.max(2.2, it.sr * 0.14);
        ctx.beginPath();
        ctx.arc(it.sx, it.sy, Math.max(4, it.sr), 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    const gliderY = minY + viewH * 0.84;
    ctx.save();
    ctx.translate(s.W * 0.5, gliderY);
    ctx.rotate(-s.bank * 0.85);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(30, 12);
    ctx.lineTo(0, 4);
    ctx.lineTo(-30, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, minY);
    ctx.lineTo(s.W, minY);
    ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("ANNEAUX:" + s.ringsGot + "/" + s.targetRings + "  VIES:" + s.lives, 20, hudY);
  });
})();
