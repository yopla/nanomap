// Donjon 3D Polygonal — Couloirs Dino (games/donjon_3d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const MAP_SIZE = 9;
  const BASE_MAPS = [
    [
      [1,1,1,1,1,1,1,1,1],
      [1,0,0,0,1,0,0,0,1],
      [1,0,1,0,1,0,1,0,1],
      [1,0,1,0,0,0,1,0,1],
      [1,0,1,1,1,0,1,0,1],
      [1,0,0,0,0,0,0,0,1],
      [1,1,1,0,1,1,1,0,1],
      [1,0,0,0,1,0,0,0,1],
      [1,1,1,1,1,1,1,1,1]
    ],
    [
      [1,1,1,1,1,1,1,1,1],
      [1,0,0,0,0,0,1,0,1],
      [1,0,1,1,1,0,1,0,1],
      [1,0,0,0,1,0,0,0,1],
      [1,1,1,0,1,1,1,0,1],
      [1,0,0,0,0,0,0,0,1],
      [1,0,1,0,1,0,1,0,1],
      [1,0,1,0,0,0,1,0,1],
      [1,1,1,1,1,1,1,1,1]
    ]
  ];

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const viewTop = top + 34;
    const padH = Math.max(88, Math.min(116, H * 0.16));
    const viewBottom = H - padH - 12;
    const viewH = Math.max(180, viewBottom - viewTop);
    const btnSize = Math.max(46, Math.min(68, Math.min(W * 0.16, padH * 0.72)));
    const gap = Math.max(10, Math.min(20, W * 0.03));
    const totalW = btnSize * 4 + gap * 3;
    const startX = (W - totalW) * 0.5;
    const btnY = viewBottom + (padH - btnSize) * 0.5 + 4;
    const buttons = [
      { id: "left", label: "⟲", x: startX, y: btnY, w: btnSize, h: btnSize },
      { id: "up", label: "▲", x: startX + (btnSize + gap), y: btnY, w: btnSize, h: btnSize },
      { id: "down", label: "▼", x: startX + (btnSize + gap) * 2, y: btnY, w: btnSize, h: btnSize },
      { id: "right", label: "⟳", x: startX + (btnSize + gap) * 3, y: btnY, w: btnSize, h: btnSize }
    ];
    const mapCell = Math.max(8, Math.min(13, Math.floor(Math.min(W * 0.24, viewH * 0.34) / MAP_SIZE)));
    const mapSizePx = mapCell * MAP_SIZE;
    const mapX = W - mapSizePx - 14;
    const mapY = viewTop + 10;
    return { top, hudY, viewTop, viewBottom, viewH, buttons, mapCell, mapSizePx, mapX, mapY };
  }

  function isWall(grid, x, y) {
    const gx = Math.floor(x);
    const gy = Math.floor(y);
    if (gx < 0 || gy < 0 || gx >= MAP_SIZE || gy >= MAP_SIZE) return true;
    return grid[gy][gx] === 1;
  }

  function castRay(grid, px, py, ang) {
    const dx = Math.cos(ang);
    const dy = Math.sin(ang);
    let mapX = Math.floor(px);
    let mapY = Math.floor(py);
    const deltaX = Math.abs(1 / (dx === 0 ? 1e-6 : dx));
    const deltaY = Math.abs(1 / (dy === 0 ? 1e-6 : dy));
    let stepX, stepY, sideDistX, sideDistY;
    if (dx < 0) {
      stepX = -1;
      sideDistX = (px - mapX) * deltaX;
    } else {
      stepX = 1;
      sideDistX = (mapX + 1 - px) * deltaX;
    }
    if (dy < 0) {
      stepY = -1;
      sideDistY = (py - mapY) * deltaY;
    } else {
      stepY = 1;
      sideDistY = (mapY + 1 - py) * deltaY;
    }
    let side = 0;
    for (let i = 0; i < 24; i++) {
      if (sideDistX < sideDistY) {
        sideDistX += deltaX;
        mapX += stepX;
        side = 0;
      } else {
        sideDistY += deltaY;
        mapY += stepY;
        side = 1;
      }
      if (mapX < 0 || mapY < 0 || mapX >= MAP_SIZE || mapY >= MAP_SIZE || grid[mapY][mapX] === 1) {
        const raw = side === 0 ? (sideDistX - deltaX) : (sideDistY - deltaY);
        return { dist: Math.max(0.1, raw), side };
      }
    }
    return { dist: 12, side: 0 };
  }

  window.DinoAlienGames.register("donjon_3d", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const mapIdx = Math.floor(Math.random() * BASE_MAPS.length);
      const grid = BASE_MAPS[mapIdx].map((row) => row.slice());
      const candidates = [];
      for (let y = 1; y < MAP_SIZE - 1; y++) {
        for (let x = 1; x < MAP_SIZE - 1; x++) {
          if (grid[y][x] === 0 && x + y >= 5) candidates.push({ x: x + 0.5, y: y + 0.5 });
        }
      }
      candidates.sort(() => Math.random() - 0.5);
      const targetIdols = Math.max(1, Math.floor(Number(p.targetIdols) || 3));
      const idols = [];
      const idolCandidates = [
        { x: 7.5, y: 1.5 },
        { x: 1.5, y: 7.5 },
        { x: 7.5, y: 7.5 },
        { x: 5.5, y: 5.5 }
      ];
      for (let i = 0; i < targetIdols; i++) {
        const fallback = idolCandidates[i % idolCandidates.length];
        const chosen = candidates.find((c) => !idols.some((id) => Math.hypot(id.x - c.x, id.y - c.y) < 2.2)) || fallback;
        idols.push({ x: chosen.x, y: chosen.y, taken: false, phase: i * 1.4 });
      }
      const seen = Array.from({ length: MAP_SIZE }, () => new Array(MAP_SIZE).fill(false));
      seen[1][1] = true;
      seen[1][2] = true;
      seen[2][1] = true;
      return {
        W, H, safeTop,
        grid,
        seen,
        px: 1.5,
        py: 1.5,
        ang: grid[1][2] === 0 ? 0 : Math.PI * 0.5,
        fov: Number(p.fov) || 1.05,
        moveSpeed: Number(p.moveSpeed) || 2.9,
        turnSpeed: Number(p.turnSpeed) || 2.4,
        idols,
        targetIdols,
        collected: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        activeBtn: "",
        ended: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      s.safeTop = safeTop;
      const layout = getLayout(s.W, s.H, safeTop);

      let fwd = 0;
      let turn = 0;
      s.activeBtn = "";
      if (input.keys) {
        if (input.keys.up) fwd += 1;
        if (input.keys.down) fwd -= 1;
        if (input.keys.left) turn -= 1;
        if (input.keys.right) turn += 1;
      }

      if (input.down) {
        let hitBtn = false;
        for (const b of layout.buttons) {
          if (input.x >= b.x - 6 && input.x <= b.x + b.w + 6 && input.y >= b.y - 6 && input.y <= b.y + b.h + 6) {
            s.activeBtn = b.id;
            if (b.id === "up") fwd = 1;
            else if (b.id === "down") fwd = -1;
            else if (b.id === "left") turn = -1;
            else if (b.id === "right") turn = 1;
            hitBtn = true;
            break;
          }
        }
        // Glisser sur la vue 3D permet aussi d'avancer / pivoter
        if (!hitBtn && input.y >= layout.viewTop && input.y <= layout.viewBottom) {
          turn = Math.max(-1, Math.min(1, (input.x - s.W * 0.5) / (s.W * 0.28)));
          if (input.y < layout.viewTop + layout.viewH * 0.68) fwd = 1;
          else if (input.y > layout.viewTop + layout.viewH * 0.82) fwd = -0.8;
        }
      }

      s.ang += turn * s.turnSpeed * dt;
      if (fwd !== 0) {
        const step = fwd * s.moveSpeed * dt;
        const r = 0.24;
        const nx = s.px + Math.cos(s.ang) * step;
        const ny = s.py + Math.sin(s.ang) * step;
        if (!isWall(s.grid, nx - r, s.py - r) && !isWall(s.grid, nx + r, s.py + r) &&
            !isWall(s.grid, nx + r, s.py - r) && !isWall(s.grid, nx - r, s.py + r)) {
          s.px = nx;
        }
        if (!isWall(s.grid, s.px - r, ny - r) && !isWall(s.grid, s.px + r, ny + r) &&
            !isWall(s.grid, s.px + r, ny - r) && !isWall(s.grid, s.px - r, ny + r)) {
          s.py = ny;
        }
      }

      // Découverte radar mini-carte
      const gx = Math.floor(s.px);
      const gy = Math.floor(s.py);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const cx = gx + dx;
          const cy = gy + dy;
          if (cx >= 0 && cy >= 0 && cx < MAP_SIZE && cy < MAP_SIZE) {
            if (!s.seen[cy][cx]) {
              s.seen[cy][cx] = true;
              if (s.grid[cy][cx] === 0) {
                s.score += 5;
                if (api && api.addScore) api.addScore(5);
              }
            }
          }
        }
      }

      // Collecte des idoles dinos
      for (const idol of s.idols) {
        if (!idol.taken && Math.hypot(idol.x - s.px, idol.y - s.py) < 0.56) {
          idol.taken = true;
          s.collected += 1;
          s.dinosSaved += 1;
          const pts = 110;
          s.score += pts;
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.saveDino) api.saveDino(1);
            if (api.setProgress) api.setProgress(Math.min(1, s.collected / s.targetIdols));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.collected >= s.targetIdols) {
            s.ended = true;
            const perfect = s.time <= 26;
            if (api && api.win) api.win("3 idoles dinos récupérées !", { score: s.score, dinosSaved: s.dinosSaved, perfect });
            return;
          }
        }
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const layout = getLayout(s.W, s.H, safeTop);

      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, s.W, s.H);

      // Plafond & sol 3D dans la fenêtre de vue
      const midY = layout.viewTop + layout.viewH * 0.5;
      const ceilG = ctx.createLinearGradient(0, layout.viewTop, 0, midY);
      ceilG.addColorStop(0, "#111827");
      ceilG.addColorStop(1, "#05070c");
      ctx.fillStyle = ceilG;
      ctx.fillRect(0, layout.viewTop, s.W, layout.viewH * 0.5);

      const floorG = ctx.createLinearGradient(0, midY, 0, layout.viewBottom);
      floorG.addColorStop(0, "#090d14");
      floorG.addColorStop(1, "#291d12");
      ctx.fillStyle = floorG;
      ctx.fillRect(0, midY, s.W, layout.viewH * 0.5);

      // Raycasting colonnes temps réel
      const cols = Math.min(180, Math.max(96, Math.floor(s.W / 4)));
      const colW = s.W / cols;
      const zBuffer = new Array(cols);
      const projScale = layout.viewH * 0.92;

      for (let c = 0; c < cols; c++) {
        const camX = (c / cols) * 2 - 1;
        const rayAng = s.ang + Math.atan(camX * Math.tan(s.fov * 0.5));
        const hit = castRay(s.grid, s.px, s.py, rayAng);
        const perp = Math.max(0.15, hit.dist * Math.cos(rayAng - s.ang));
        zBuffer[c] = perp;
        const wallH = Math.min(layout.viewH * 1.4, projScale / perp);
        const shade = Math.max(0.14, 1 - perp / 7.5) * (hit.side === 1 ? 0.76 : 1.0);
        const r = Math.round(215 * shade);
        const g = Math.round(145 * shade);
        const b = Math.round(45 * shade);
        ctx.fillStyle = "rgb(" + r + "," + g + "," + b + ")";
        ctx.fillRect(c * colW, midY - wallH * 0.5, Math.ceil(colW) + 0.5, wallH);
      }

      // Billboards 3D des idoles dinos triés par distance + test zBuffer
      const visibleIdols = [];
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
          visibleIdols.push({ idol, perp, relAng });
        }
      }
      visibleIdols.sort((a, b) => b.perp - a.perp);

      const halfTan = Math.tan(s.fov * 0.5);
      for (const item of visibleIdols) {
        const sx = s.W * 0.5 + (Math.tan(item.relAng) / halfTan) * (s.W * 0.5);
        const size = Math.min(layout.viewH * 0.7, (projScale * 0.48) / Math.max(0.25, item.perp));
        const bob = Math.sin(s.time * 4 + item.idol.phase) * size * 0.08;
        const sy = midY + size * 0.1 + bob;
        const startC = Math.max(0, Math.floor((sx - size * 0.5) / colW));
        const endC = Math.min(cols - 1, Math.ceil((sx + size * 0.5) / colW));

        ctx.save();
        ctx.beginPath();
        let anyVisible = false;
        for (let c = startC; c <= endC; c++) {
          if (item.perp < zBuffer[c]) {
            ctx.rect(c * colW, layout.viewTop, colW + 0.8, layout.viewH);
            anyVisible = true;
          }
        }
        if (anyVisible) {
          ctx.clip();
          const glow = ctx.createRadialGradient(sx, sy, 2, sx, sy, size * 0.75);
          glow.addColorStop(0, "rgba(251,191,36,0.75)");
          glow.addColorStop(1, "rgba(251,191,36,0)");
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(sx, sy, size * 0.75, 0, Math.PI * 2);
          ctx.fill();
          if (window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawDino(ctx, sx, sy, { scale: Math.max(0.32, size / 66), color: "#fbbf24", mood: "happy", time: s.time });
          } else {
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath();
            ctx.arc(sx, sy, size * 0.3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }

      // Mini-carte radar en haut à droite sous safeTop
      ctx.save();
      ctx.fillStyle = "rgba(9,13,22,0.82)";
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2;
      ctx.fillRect(layout.mapX - 3, layout.mapY - 3, layout.mapSizePx + 6, layout.mapSizePx + 6);
      ctx.strokeRect(layout.mapX - 3, layout.mapY - 3, layout.mapSizePx + 6, layout.mapSizePx + 6);
      for (let y = 0; y < MAP_SIZE; y++) {
        for (let x = 0; x < MAP_SIZE; x++) {
          if (!s.seen[y][x]) continue;
          ctx.fillStyle = s.grid[y][x] === 1 ? "#92400e" : "#1e293b";
          ctx.fillRect(layout.mapX + x * layout.mapCell, layout.mapY + y * layout.mapCell, layout.mapCell, layout.mapCell);
        }
      }
      for (const idol of s.idols) {
        if (idol.taken) continue;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(layout.mapX + idol.x * layout.mapCell, layout.mapY + idol.y * layout.mapCell, Math.max(2.5, layout.mapCell * 0.28), 0, Math.PI * 2);
        ctx.fill();
      }
      const mpx = layout.mapX + s.px * layout.mapCell;
      const mpy = layout.mapY + s.py * layout.mapCell;
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(mpx, mpy, Math.max(3, layout.mapCell * 0.3), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(mpx, mpy);
      ctx.lineTo(mpx + Math.cos(s.ang) * layout.mapCell * 0.9, mpy + Math.sin(s.ang) * layout.mapCell * 0.9);
      ctx.stroke();
      ctx.restore();

      // Pad directionnel tactile en bas
      for (const b of layout.buttons) {
        const active = s.activeBtn === b.id;
        ctx.fillStyle = active ? "#f59e0b" : "rgba(30,41,59,0.92)";
        ctx.strokeStyle = "#fbbf24";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 12);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? "#0f172a" : "#fef3c7";
        ctx.font = "900 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(b.label, b.x + b.w * 0.5, b.y + b.h * 0.5 + 1);
      }

      // HUD sous safeTop
      ctx.fillStyle = "#fef3c7";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("🗝️ Idoles " + s.collected + "/" + s.targetIdols + "   ⭐ " + s.score, 16, layout.hudY);
    }
  });
})();
