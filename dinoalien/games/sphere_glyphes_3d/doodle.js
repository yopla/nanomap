// Rendu Stick/Doodle Sphère 3D (games/sphere_glyphes_3d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function project3D(nx, ny, nz, s) {
    const cy = Math.cos(s.rotY);
    const sy = Math.sin(s.rotY);
    const x1 = nx * cy - nz * sy;
    const z1 = nx * sy + nz * cy;
    const cx = Math.cos(s.rotX);
    const sx = Math.sin(s.rotX);
    const y2 = ny * cx - z1 * sx;
    const z2 = ny * sx + z1 * cx;
    const persp = 440 / (440 - z2 * s.radius * 0.55);
    return { x: s.cx + x1 * s.radius * persp, y: s.cy + y2 * s.radius * persp, z: z2, scale: persp };
  }

  window.DinoAlienDoodles.register("sphere_glyphes_3d", function (ctx, s, drawApi) {
    const top = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(top + 20);

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, top + 40);
    ctx.lineTo(s.W, top + 40);
    ctx.stroke();

    // Cercle contour de la sphere
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, s.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const kScale = s.radius / 175;
    for (let i = 0; i < s.sphereSquares.length; i += 2) {
      const sq = s.sphereSquares[i];
      const p = project3D(sq.x, sq.y, sq.z, s);
      if (p.z < -0.2) continue;
      const sz = sq.s * p.scale * kScale;
      ctx.strokeStyle = p.z > 0 ? "#14161a" : "rgba(20,22,26,0.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(p.x - sz * 0.5, p.y - sz * 0.5, sz, sz);
    }

    for (const b of s.beacons) {
      const p = project3D(b.nx, b.ny, b.nz, s);
      ctx.save();
      ctx.globalAlpha = p.z < 0 ? 0.3 : 1;
      ctx.fillStyle = b.locked ? "#16a34a" : "#dc2626";
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(6, 9 * p.scale * kScale), 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Viseur encre
    const retR = Math.max(22, 28 * kScale);
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(s.cx, s.cy, retR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#14161a";
    ctx.font = "900 15px monospace";
    ctx.textAlign = "left";
    ctx.fillText("GLYPHES:" + s.stabilized + "/" + s.targetGlyphs + "  COH:" + Math.round(s.coherence * 100) + "%", 20, hudY);
  });
})();
