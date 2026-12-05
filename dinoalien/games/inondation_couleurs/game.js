// Inondation Chroma — Mosaïque Dino (games/inondation_couleurs/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PALETTE = ["#38bdf8", "#f472b6", "#4ade80", "#facc15", "#c084fc"];
  const NAMES = ["Cyan", "Rose", "Émeraude", "Solaire", "Plasma"];

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, s.W || 600);
    const H = Math.max(320, s.H || 600);
    const headerH = 34;
    const footerH = 82;
    const availW = Math.max(160, W - 32);
    const availH = Math.max(160, H - topY - headerH - footerH - 16);
    const boardSize = Math.floor(Math.min(availW, availH, 420));
    const bx = Math.round((W - boardSize) * 0.5);
    const by = Math.round(topY + headerH + (availH - boardSize) * 0.5);
    const cell = boardSize / s.size;
    const btnY = by + boardSize + 44;
    const btnGap = Math.min(72, Math.max(46, (W - 40) / s.colorCount));
    const btnStartX = W * 0.5 - ((s.colorCount - 1) * btnGap) * 0.5;
    const btnR = Math.min(24, btnGap * 0.38);
    return { topY, W, H, bx, by, boardSize, cell, btnY, btnGap, btnStartX, btnR };
  }

  function computeTerritory(grid, size) {
    const total = size * size;
    const mask = new Uint8Array(total);
    const targetCol = grid[0];
    const queue = [0];
    mask[0] = 1;
    let head = 0;
    while (head < queue.length) {
      const idx = queue[head++];
      const r = Math.floor(idx / size);
      const c = idx % size;
      if (r > 0) {
        const up = idx - size;
        if (!mask[up] && grid[up] === targetCol) { mask[up] = 1; queue.push(up); }
      }
      if (r < size - 1) {
        const dn = idx + size;
        if (!mask[dn] && grid[dn] === targetCol) { mask[dn] = 1; queue.push(dn); }
      }
      if (c > 0) {
        const lf = idx - 1;
        if (!mask[lf] && grid[lf] === targetCol) { mask[lf] = 1; queue.push(lf); }
      }
      if (c < size - 1) {
        const rt = idx + 1;
        if (!mask[rt] && grid[rt] === targetCol) { mask[rt] = 1; queue.push(rt); }
      }
    }
    return { mask, count: queue.length };
  }

  function applyMove(s, newCol, api) {
    if (s.done || newCol < 0 || newCol >= s.colorCount) return;
    if (newCol === s.grid[0]) return;
    if (s.moves >= s.maxMoves) return;

    const prevMask = s.territory;
    const prevCount = s.floodedCount;
    for (let i = 0; i < s.grid.length; i++) {
      if (prevMask[i]) s.grid[i] = newCol;
    }
    const res = computeTerritory(s.grid, s.size);
    s.territory = res.mask;
    s.floodedCount = res.count;
    s.moves += 1;
    s.flashTimer = 0.25;
    s.flashCol = PALETTE[newCol];

    const gained = Math.max(0, s.floodedCount - prevCount);
    const lay = getLayout(s);
    for (let i = 0; i < s.grid.length; i++) {
      if (s.territory[i] && !prevMask[i]) {
        const r = Math.floor(i / s.size);
        const c = i % s.size;
        const px = lay.bx + (c + 0.5) * lay.cell;
        const py = lay.by + (r + 0.5) * lay.cell;
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2;
          const spd = 30 + Math.random() * 70;
          s.particles.push({
            x: px, y: py,
            vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
            life: 0.42, maxLife: 0.42,
            col: PALETTE[newCol]
          });
        }
      }
    }

    if (gained > 0 && api && api.addScore) {
      api.addScore(gained * 6 + 5);
    }
    if (api && api.audio && api.audio.playNote) {
      api.audio.playNote(280 + newCol * 65 + Math.min(240, gained * 12), 0.11, "triangle");
    }

    const total = s.size * s.size;
    if (s.floodedCount >= total && !s.done) {
      s.done = true;
      const left = Math.max(0, s.maxMoves - s.moves);
      const saved = Math.min(5, 2 + Math.floor(left / 2));
      if (api && api.saveDino) api.saveDino(saved);
      if (api && api.addScore) api.addScore(120 + left * 20);
      if (api && api.setProgress) api.setProgress(1);
      if (api && api.win) {
        api.win(`Grille unifiée en ${s.moves} coups !`, {
          dinosSaved: saved,
          perfect: s.moves <= s.maxMoves - 4
        });
      }
    } else if (s.moves >= s.maxMoves && s.floodedCount < total && !s.done) {
      s.done = true;
      if (api && api.fail) {
        api.fail("Limite de coups atteinte !", { flooded: s.floodedCount });
      }
    }
  }

  window.DinoAlienGames.register("inondation_couleurs", {
    init(env) {
      const p = (env && env.params) || {};
      const size = Math.max(6, Math.min(12, Math.floor(Number(p.gridSize) || 10)));
      const colorCount = Math.max(4, Math.min(5, Math.floor(Number(p.colorCount) || 5)));
      const maxMoves = Math.max(12, Math.floor(Number(p.maxMoves) || 22));
      const total = size * size;
      const grid = new Array(total);
      for (let i = 0; i < total; i++) {
        grid[i] = Math.floor(Math.random() * colorCount);
      }
      // Éviter une grille déjà résolue par hasard
      if (grid.every((v) => v === grid[0])) {
        grid[total - 1] = (grid[0] + 1) % colorCount;
      }
      const res = computeTerritory(grid, size);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        size,
        colorCount,
        maxMoves,
        moves: 0,
        grid,
        territory: res.mask,
        floodedCount: res.count,
        initialFlooded: res.count,
        selectedColor: (grid[0] + 1) % colorCount,
        particles: [],
        flashTimer: 0,
        flashCol: PALETTE[0],
        time: 0,
        done: false
      };
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      for (const pt of s.particles) {
        pt.x *= sx;
        pt.y *= sy;
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.flashTimer > 0) s.flashTimer = Math.max(0, s.flashTimer - dt);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const total = s.size * s.size;
      const denom = Math.max(1, total - s.initialFlooded);
      const prog = Math.max(0, Math.min(1, (s.floodedCount - s.initialFlooded) / denom));
      if (api && api.setProgress) api.setProgress(s.done && s.floodedCount >= total ? 1 : prog);

      if (s.done) return;

      // Navigation clavier bonus
      if (input.justKeys && input.justKeys.left) {
        s.selectedColor = (s.selectedColor + s.colorCount - 1) % s.colorCount;
      }
      if (input.justKeys && input.justKeys.right) {
        s.selectedColor = (s.selectedColor + 1) % s.colorCount;
      }
      if (input.justKeys && input.justKeys.action) {
        applyMove(s, s.selectedColor, api);
      }

      if (input.justDown) {
        const lay = getLayout(s);
        // 1) Vérifier clic sur les boutons couleurs du bas
        let picked = -1;
        for (let i = 0; i < s.colorCount; i++) {
          const cx = lay.btnStartX + i * lay.btnGap;
          const cy = lay.btnY;
          if (Math.hypot(input.x - cx, input.y - cy) <= lay.btnR + 8) {
            picked = i;
            break;
          }
        }
        // 2) Sinon clic direct sur une case de la grille
        if (picked === -1 && input.x >= lay.bx && input.x <= lay.bx + lay.boardSize && input.y >= lay.by && input.y <= lay.by + lay.boardSize) {
          const c = Math.max(0, Math.min(s.size - 1, Math.floor((input.x - lay.bx) / lay.cell)));
          const r = Math.max(0, Math.min(s.size - 1, Math.floor((input.y - lay.by) / lay.cell)));
          picked = s.grid[r * s.size + c];
        }
        if (picked !== -1) {
          s.selectedColor = picked;
          applyMove(s, picked, api);
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createRadialGradient(lay.W * 0.5, lay.H * 0.45, 24, lay.W * 0.5, lay.H * 0.45, Math.max(lay.W, lay.H) * 0.75);
      bg.addColorStop(0, "#101b36");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, lay.W, lay.H);

      // En-tête de jeu sous safeTop
      const hudY = lay.topY + 14;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#e0f2fe";
      ctx.fillText(`🎨 Cases ${s.floodedCount}/${s.size * s.size}`, lay.bx, hudY);

      ctx.textAlign = "right";
      const movesLeft = Math.max(0, s.maxMoves - s.moves);
      ctx.fillStyle = movesLeft <= 4 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`Coups ${s.moves}/${s.maxMoves}`, lay.bx + lay.boardSize, hudY);

      // Halo de plateau
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = s.flashTimer > 0 ? s.flashCol : "rgba(56, 189, 248, 0.45)";
      ctx.lineWidth = s.flashTimer > 0 ? 4 : 2.5;
      ctx.fillRect(lay.bx - 6, lay.by - 6, lay.boardSize + 12, lay.boardSize + 12);
      ctx.strokeRect(lay.bx - 6, lay.by - 6, lay.boardSize + 12, lay.boardSize + 12);

      // Cases de la grille
      const pad = Math.max(1.2, lay.cell * 0.06);
      for (let r = 0; r < s.size; r++) {
        for (let c = 0; c < s.size; c++) {
          const idx = r * s.size + c;
          const colIdx = s.grid[idx];
          const x = lay.bx + c * lay.cell;
          const y = lay.by + r * lay.cell;
          const owned = s.territory[idx] === 1;
          ctx.fillStyle = PALETTE[colIdx];
          if (owned) {
            ctx.fillRect(x + 0.5, y + 0.5, lay.cell - 1, lay.cell - 1);
            ctx.fillStyle = "rgba(255,255,255,0.16)";
            ctx.fillRect(x + pad, y + pad, lay.cell - pad * 2, (lay.cell - pad * 2) * 0.35);
          } else {
            ctx.fillRect(x + pad, y + pad, lay.cell - pad * 2, lay.cell - pad * 2);
          }
        }
      }

      // Contour du territoire conquis
      ctx.strokeStyle = "rgba(255, 255, 255, 0.78)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let r = 0; r < s.size; r++) {
        for (let c = 0; c < s.size; c++) {
          const idx = r * s.size + c;
          if (!s.territory[idx]) continue;
          const x = lay.bx + c * lay.cell;
          const y = lay.by + r * lay.cell;
          if (r === 0 || !s.territory[idx - s.size]) { ctx.moveTo(x, y); ctx.lineTo(x + lay.cell, y); }
          if (r === s.size - 1 || !s.territory[idx + s.size]) { ctx.moveTo(x, y + lay.cell); ctx.lineTo(x + lay.cell, y + lay.cell); }
          if (c === 0 || !s.territory[idx - 1]) { ctx.moveTo(x, y); ctx.lineTo(x, y + lay.cell); }
          if (c === s.size - 1 || !s.territory[idx + 1]) { ctx.moveTo(x + lay.cell, y); ctx.lineTo(x + lay.cell, y + lay.cell); }
        }
      }
      ctx.stroke();

      // Marqueur coin haut-gauche
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, lay.bx + lay.cell * 0.5, lay.by + lay.cell * 0.5, {
          scale: Math.max(0.28, Math.min(0.55, lay.cell / 58)),
          time: s.time
        });
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Boutons de couleurs en bas
      const activeCol = s.grid[0];
      for (let i = 0; i < s.colorCount; i++) {
        const cx = lay.btnStartX + i * lay.btnGap;
        const cy = lay.btnY;
        const isCur = i === activeCol;
        const isSel = i === s.selectedColor;
        ctx.save();
        ctx.globalAlpha = isCur ? 0.35 : 1;
        ctx.fillStyle = PALETTE[i];
        ctx.beginPath();
        ctx.arc(cx, cy, lay.btnR, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = isSel ? "#ffffff" : "rgba(255,255,255,0.45)";
        ctx.lineWidth = isSel ? 3.5 : 2;
        ctx.stroke();
        if (isCur) {
          ctx.fillStyle = "#0f172a";
          ctx.font = "900 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("✓", cx, cy);
        }
        ctx.restore();
      }

      ctx.fillStyle = "rgba(186, 230, 253, 0.72)";
      ctx.font = "600 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`Couleur active : ${NAMES[activeCol]} • Clique une pastille ou une case`, lay.W * 0.5, lay.btnY + lay.btnR + 18);
    }
  });
})();
