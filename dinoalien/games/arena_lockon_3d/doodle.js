// Rendu Stick/Doodle Arena 3D (games/arena_lockon_3d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  const ARENA_HALF = 360;
  const TILT_RAD = (-30 * Math.PI) / 180;
  const COS_T = Math.cos(TILT_RAD);
  const SIN_T = Math.sin(TILT_RAD);

  function project3D(wx, wy, wz, s, layout) {
    const rx = wx - s.cam.x;
    const ry0 = wy - s.cam.y;
    const rz0 = wz || 0;
    const ry = ry0 * COS_T - rz0 * SIN_T;
    const rz = ry0 * SIN_T + rz0 * COS_T;
    const depth = layout.focal + rz + 140;
    if (depth < 40) return null;
    const scale = layout.focal / depth;
    return { x: layout.cx + rx * scale, y: layout.cy + ry * scale, scale };
  }

  window.DinoAlienDoodles.register("arena_lockon_3d", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const minY = top + 40;
    const viewH = Math.max(200, s.H - minY);
    const layout = { minY, cx: s.W * 0.5, cy: minY + viewH * 0.52, focal: Math.max(250, Math.min(s.W, viewH) * 0.85) };
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, minY, s.W, s.H - minY);
    ctx.clip();

    for (let i = -ARENA_HALF; i <= ARENA_HALF; i += 180) {
      ctx.strokeStyle = Math.abs(i) === ARENA_HALF ? "#14161a" : "rgba(20,22,26,0.22)";
      ctx.lineWidth = Math.abs(i) === ARENA_HALF ? 2 : 1;
      const h1 = project3D(-ARENA_HALF, i, 0, s, layout);
      const h2 = project3D(ARENA_HALF, i, 0, s, layout);
      if (h1 && h2) { ctx.beginPath(); ctx.moveTo(h1.x, h1.y); ctx.lineTo(h2.x, h2.y); ctx.stroke(); }
      const v1 = project3D(i, -ARENA_HALF, 0, s, layout);
      const v2 = project3D(i, ARENA_HALF, 0, s, layout);
      if (v1 && v2) { ctx.beginPath(); ctx.moveTo(v1.x, v1.y); ctx.lineTo(v2.x, v2.y); ctx.stroke(); }
    }

    for (const e of s.enemies) {
      const p = project3D(e.x, e.y, e.z, s, layout);
      if (!p) continue;
      const r = 17 * p.scale;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(e.rot);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = e.locked ? "#16a34a" : "#dc2626";
      ctx.lineWidth = 2.2;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.strokeRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }

    const pp = project3D(s.player.x, s.player.y, 0, s, layout);
    if (pp) {
      ctx.save();
      ctx.translate(pp.x, pp.y);
      ctx.rotate(s.player.ang);
      const sc = pp.scale;
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(13 * sc, 0);
      ctx.lineTo(-10 * sc, -8 * sc);
      ctx.lineTo(-10 * sc, 8 * sc);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = s.locks.length > 0 ? "#16a34a" : "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.ptr.sx, s.ptr.sy, 17, 0, Math.PI * 2);
    ctx.stroke();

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
    ctx.fillText("CUBES:" + s.kills + "/" + s.targetKills + "  LOCK:" + s.locks.length + "  VIES:" + s.lives, 20, hudY);
  });
})();
