// Rendu Stick/Doodle Donjon 3D Polygonal (games/donjon_3d/doodle.js)
(function () {
  window.DinoAlienDoodles = window.DinoAlienDoodles || { _map: {}, register(id, fn) { this._map[id] = fn; }, get(id) { return this._map[id]; } };

  function castRay(grid, px, py, ang) {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let mapX = Math.floor(px);
    let mapY = Math.floor(py);
    const deltaX = Math.abs(1 / (dx === 0 ? 1e-6 : dx));
    const deltaY = Math.abs(1 / (dy === 0 ? 1e-6 : dy));
    let stepX, stepY, sideDistX, sideDistY;
    if (dx < 0) { stepX = -1; sideDistX = (px - mapX) * deltaX; }
    else { stepX = 1; sideDistX = (mapX + 1 - px) * deltaX; }
    if (dy < 0) { stepY = -1; sideDistY = (py - mapY) * deltaY; }
    else { stepY = 1; sideDistY = (mapY + 1 - py) * deltaY; }
    let side = 0;
    for (let i = 0; i < 24; i++) {
      if (sideDistX < sideDistY) { sideDistX += deltaX; mapX += stepX; side = 0; }
      else { sideDistY += deltaY; mapY += stepY; side = 1; }
      if (mapX < 0 || mapY < 0 || mapX >= 9 || mapY >= 9 || grid[mapY][mapX] === 1) {
        return { dist: Math.max(0.1, side === 0 ? (sideDistX - deltaX) : (sideDistY - deltaY)), side };
      }
    }
    return { dist: 12, side: 0 };
  }

  window.DinoAlienDoodles.register("donjon_3d", function (ctx, s, drawApi) {
    const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 22);
    const viewTop = safeTop + 34;
    const padH = Math.max(88, Math.min(116, s.H * 0.16));
    const viewBottom = s.H - padH - 12;
    const viewH = Math.max(180, viewBottom - viewTop);
    const midY = viewTop + viewH * 0.5;

    ctx.fillStyle = "#d8dce2";
    ctx.fillRect(0, 0, s.W, s.H);

    // Horizon & colonnes fil-de-fer raycastées
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, midY);
    ctx.lineTo(s.W, midY);
    ctx.stroke();

    const cols = 84;
    const colW = s.W / cols;
    const zBuffer = new Array(cols);
    const projScale = viewH * 0.92;
    for (let c = 0; c < cols; c++) {
      const camX = (c / cols) * 2 - 1;
      const rayAng = s.ang + Math.atan(camX * Math.tan(s.fov * 0.5));
      const hit = castRay(s.grid, s.px, s.py, rayAng);
      const perp = Math.max(0.15, hit.dist * Math.cos(rayAng - s.ang));
      zBuffer[c] = perp;
      const wallH = Math.min(viewH * 1.4, projScale / perp);
      ctx.fillStyle = hit.side === 1 ? "#c6ccd5" : "#eef1f5";
      ctx.fillRect(c * colW, midY - wallH * 0.5, colW + 0.5, wallH);
      ctx.strokeStyle = "#14161a";
      ctx.strokeRect(c * colW, midY - wallH * 0.5, colW, wallH);
    }

    const halfTan = Math.tan(s.fov * 0.5);
    for (const idol of s.idols) {
      if (idol.taken) continue;
      const dx = idol.x - s.px;
      const dy = idol.y - s.py;
      const dist = Math.hypot(dx, dy);
      let relAng = Math.atan2(dy, dx) - s.ang;
      while (relAng > Math.PI) relAng -= Math.PI * 2;
      while (relAng < -Math.PI) relAng += Math.PI * 2;
      if (Math.abs(relAng) < s.fov * 0.72 && dist > 0.2 && dist < 8) {
        const perp = dist * Math.cos(relAng);
        const sx = s.W * 0.5 + (Math.tan(relAng) / halfTan) * (s.W * 0.5);
        const size = Math.min(viewH * 0.7, (projScale * 0.48) / Math.max(0.25, perp));
        const startC = Math.max(0, Math.floor((sx - size * 0.5) / colW));
        const endC = Math.min(cols - 1, Math.ceil((sx + size * 0.5) / colW));
        ctx.save();
        ctx.beginPath();
        let anyVis = false;
        for (let c = startC; c <= endC; c++) {
          if (perp < zBuffer[c]) {
            ctx.rect(c * colW, viewTop, colW + 1, viewH);
            anyVis = true;
          }
        }
        if (anyVis && window.DinoAlienVisuals) {
          ctx.clip();
          window.DinoAlienVisuals.drawDino(ctx, sx, midY + size * 0.1, { scale: Math.max(0.32, size / 66), doodle: true, time: s.time });
        }
        ctx.restore();
      }
    }

    // Mini-carte doodle sous safeTop
    const mapCell = Math.max(8, Math.min(13, Math.floor(Math.min(s.W * 0.24, viewH * 0.34) / 9)));
    const mapSizePx = mapCell * 9;
    const mapX = s.W - mapSizePx - 14;
    const mapY = viewTop + 10;
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#14161a";
    ctx.lineWidth = 2;
    ctx.fillRect(mapX - 2, mapY - 2, mapSizePx + 4, mapSizePx + 4);
    ctx.strokeRect(mapX - 2, mapY - 2, mapSizePx + 4, mapSizePx + 4);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 9; x++) {
        if (s.seen[y][x] && s.grid[y][x] === 1) {
          ctx.fillStyle = "#14161a";
          ctx.fillRect(mapX + x * mapCell, mapY + y * mapCell, mapCell, mapCell);
        }
      }
    }
    for (const idol of s.idols) {
      if (idol.taken) continue;
      ctx.fillStyle = "#16a34a";
      ctx.beginPath();
      ctx.arc(mapX + idol.x * mapCell, mapY + idol.y * mapCell, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.arc(mapX + s.px * mapCell, mapY + s.py * mapCell, 3, 0, Math.PI * 2);
    ctx.fill();

    // Boutons tactiles doodle
    const btnSize = Math.max(46, Math.min(68, Math.min(s.W * 0.16, padH * 0.72)));
    const gap = Math.max(10, Math.min(20, s.W * 0.03));
    const startX = (s.W - (btnSize * 4 + gap * 3)) * 0.5;
    const btnY = viewBottom + (padH - btnSize) * 0.5 + 4;
    const labels = ["⟲", "▲", "▼", "⟳"];
    for (let i = 0; i < 4; i++) {
      const bx = startX + i * (btnSize + gap);
      ctx.strokeStyle = "#14161a";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(bx, btnY, btnSize, btnSize);
      ctx.fillStyle = "#14161a";
      ctx.font = "900 20px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(labels[i], bx + btnSize * 0.5, btnY + btnSize * 0.5);
    }

    ctx.fillStyle = "#14161a";
    ctx.font = "900 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("IDOLES:" + s.collected + "/" + s.targetIdols + " PTS:" + s.score, 16, hudY);
  });
})();
