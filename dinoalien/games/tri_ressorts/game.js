// Tri à Ressorts — Capsules Dino (games/tri_ressorts/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  const COL_DEFS = [
    { name: "AQUA", code: "A", hex: "#38d6ff", dark: "#0c3a4d", tint: "#22d3ee" },
    { name: "BIO", code: "B", hex: "#4ade80", dark: "#0f3d24", tint: "#34d399" },
    { name: "NÉBULA", code: "N", hex: "#a78bfa", dark: "#2e1f5e", tint: "#c084fc" },
    { name: "SOL", code: "S", hex: "#fde047", dark: "#473b0b", tint: "#fbbf24" }
  ];

  const SPRING_K = 0.2;
  const SPRING_U = 0.4;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function rrectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  }

  function computeLayout(s) {
    const W = s.W || 600;
    const H = s.H || 600;
    const top = getSafeTop(s);
    const colors = s.colors || 3;
    const hudY = Math.round(top + 20);
    const arenaTop = top + 40;
    const arenaBottom = H - 14;
    const availW = Math.min(540, Math.max(260, W - 24));
    const gap = Math.max(8, Math.round(availW * 0.04));
    const cellW = Math.max(76, Math.floor((availW - gap * (colors - 1)) / colors));
    const totalW = colors * cellW + (colors - 1) * gap;
    const startX = (W - totalW) * 0.5;
    const headerH = 34;
    const cellTop = arenaTop + headerH + 8;
    const cellH = Math.max(190, arenaBottom - cellTop - 4);
    const unitW = Math.max(54, Math.round(cellW * 0.74));
    const unitH = Math.min(58, Math.max(36, Math.floor((cellH - 36) / 5.2)));
    const unitMargin = Math.max(6, Math.round(unitH * 0.18));
    const stepY = unitH + unitMargin;
    const cy = cellTop + cellH * 0.5;

    s.layout = {
      hudY,
      arenaTop,
      headerY: arenaTop,
      headerH,
      cellTop,
      cellH,
      cellW,
      unitW,
      unitH,
      stepY,
      cy,
      startX,
      gap
    };

    for (let i = 0; i < s.cells.length; i++) {
      const cell = s.cells[i];
      cell.x = startX + i * (cellW + gap);
      cell.cy = cy;
      layoutCellTargets(cell, s.layout);
    }
  }

  function layoutCellTargets(cell, lay) {
    const n = cell.units.length;
    const hasGap = cell.insertIdx !== null;
    const count = hasGap ? n + 1 : n;
    for (let i = 0; i < n; i++) {
      const u = cell.units[i];
      const slot = (hasGap && i >= cell.insertIdx) ? i + 1 : i;
      u.targetX = (lay.cellW - lay.unitW) * 0.5;
      u.targetY = lay.stepY * slot - 0.5 * lay.stepY * count + 0.5 * lay.stepY;
    }
    const maxScroll = Math.max(0, Math.ceil((n - 4) * 0.5));
    cell.position = Math.max(-maxScroll, Math.min(maxScroll, cell.position));
  }

  function countSorted(cells) {
    let ok = 0;
    for (const c of cells) {
      for (const u of c.units) {
        if (u.colIdx === c.idx) ok++;
      }
    }
    return ok;
  }

  function updateHoverGaps(s, px, py) {
    const lay = s.layout;
    for (const cell of s.cells) {
      const halfPad = lay.gap * 0.45;
      if (px >= cell.x - halfPad && px <= cell.x + lay.cellW + halfPad &&
          py >= lay.headerY && py <= lay.cellTop + lay.cellH + 12) {
        const localY = py - cell.cy - cell.baseY;
        let ins = cell.units.length;
        for (let i = 0; i < cell.units.length; i++) {
          if (localY < cell.units[i].y) {
            ins = i;
            break;
          }
        }
        cell.insertIdx = ins;
      } else {
        cell.insertIdx = null;
      }
      layoutCellTargets(cell, lay);
    }
  }

  function dropUnitAt(s, px, py, api) {
    if (!s.dragUnit) return;
    const lay = s.layout;
    let placed = false;
    let destCell = null;
    for (const cell of s.cells) {
      if (cell.insertIdx !== null) {
        const idx = Math.max(0, Math.min(cell.units.length, cell.insertIdx));
        s.dragUnit.x = px - cell.x - lay.unitW * 0.5;
        s.dragUnit.y = py - cell.cy - cell.baseY;
        cell.units.splice(idx, 0, s.dragUnit);
        placed = true;
        destCell = cell;
        s.moves++;
        break;
      }
    }
    if (!placed && s.dragOrigin) {
      const c = s.dragOrigin.cell;
      s.dragUnit.x = px - c.x - lay.unitW * 0.5;
      s.dragUnit.y = py - c.cy - c.baseY;
      c.units.splice(Math.min(s.dragOrigin.index, c.units.length), 0, s.dragUnit);
      destCell = c;
    }

    const droppedUnit = s.dragUnit;
    s.dragUnit = null;
    s.dragOrigin = null;

    for (const cell of s.cells) {
      cell.insertIdx = null;
      layoutCellTargets(cell, lay);
    }

    if (placed && destCell && droppedUnit.colIdx === destCell.idx) {
      if (!droppedUnit.rewarded) {
        droppedUnit.rewarded = true;
        s.score += 15;
        api.addScore(15);
        s.dinosSaved += 1;
        api.saveDino(1);
      }
      const colComplete = destCell.units.length === s.perColor && destCell.units.every((u) => u.colIdx === destCell.idx);
      if (colComplete) {
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
      } else if (api && api.audio && api.audio.playNote) {
        api.audio.playNote(520 + destCell.idx * 90, 0.08, "triangle");
      }
    } else if (api && api.audio && api.audio.playTick) {
      api.audio.playTick();
    }

    const sortedN = countSorted(s.cells);
    api.setProgress(sortedN / s.totalUnits);

    const allMatch = s.cells.every((c) => c.units.length === s.perColor && c.units.every((u) => u.colIdx === c.idx));
    if (allMatch && !s.ended) {
      let orderedCols = 0;
      for (const c of s.cells) {
        let isAsc = true;
        for (let k = 0; k < c.units.length; k++) {
          if (c.units[k].num !== k + 1) {
            isAsc = false;
            break;
          }
        }
        if (isAsc) orderedCols++;
      }
      const timeBonus = Math.round(Math.max(0, api.remaining || 0) * 4);
      const orderBonus = orderedCols * 30;
      const winBonus = 120 + timeBonus + orderBonus;
      s.score += winBonus;
      api.addScore(winBonus);
      const extraDinos = 2 + orderedCols;
      s.dinosSaved += extraDinos;
      api.saveDino(extraDinos);
      api.setProgress(1);
      if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
      s.ended = true;
      api.win("Capsules triées avec précision !", {
        score: s.score,
        dinosSaved: s.dinosSaved,
        perfect: orderedCols === s.colors
      });
    }
  }

  window.DinoAlienGames.register("tri_ressorts", {
    init(env) {
      const p = env.params || {};
      const colors = Math.max(2, Math.min(4, Math.floor(Number(p.colors) || 3)));
      const perColor = Math.max(2, Math.min(4, Math.floor(Number(p.perColor) || 3)));
      const totalUnits = colors * perColor;
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);

      const cells = [];
      for (let c = 0; c < colors; c++) {
        cells.push({
          idx: c,
          x: 0,
          cy: 300,
          color: COL_DEFS[c],
          units: [],
          baseY: 0,
          vy: 0,
          position: 0,
          insertIdx: null
        });
      }

      const deck = [];
      for (let c = 0; c < colors; c++) {
        for (let num = 1; num <= perColor; num++) {
          deck.push({
            colIdx: c,
            num,
            x: 0,
            y: 0,
            targetX: 0,
            targetY: 0,
            rewarded: false
          });
        }
      }

      // Shuffle ensuring not already solved
      let attempts = 0;
      do {
        attempts++;
        for (let i = deck.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = deck[i];
          deck[i] = deck[j];
          deck[j] = tmp;
        }
      } while (attempts < 10 && deck.every((u, i) => u.colIdx === Math.floor(i / perColor)));

      // Uneven starting distribution (e.g. [2, 4, 3] for 9 modules)
      const counts = [];
      for (let c = 0; c < colors; c++) counts.push(perColor);
      if (colors >= 3 && perColor >= 3) {
        counts[0] = perColor - 1;
        counts[1] = perColor + 1;
      }
      let idx = 0;
      for (let c = 0; c < colors; c++) {
        for (let k = 0; k < counts[c] && idx < deck.length; k++) {
          const u = deck[idx++];
          if (u.colIdx === c) u.rewarded = true;
          cells[c].units.push(u);
        }
      }

      const state = {
        W,
        H,
        safeTop,
        colors,
        perColor,
        totalUnits,
        cells,
        dragUnit: null,
        dragOrigin: null,
        dragX: W * 0.5,
        dragY: H * 0.5,
        kbCol: 0,
        kbIdx: 0,
        moves: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        layout: null
      };

      computeLayout(state);
      for (const cell of state.cells) {
        for (const u of cell.units) {
          u.x = u.targetX;
          u.y = u.targetY;
        }
      }
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
      computeLayout(s);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;
      s.time += dt;
      if (!s.layout) computeLayout(s);
      const lay = s.layout;

      // Pointer drag & drop
      if (input.justDown) {
        s.dragX = input.x;
        s.dragY = input.y;
        let picked = false;
        for (const cell of s.cells) {
          if (input.x < cell.x - 6 || input.x > cell.x + lay.cellW + 6) continue;
          if (input.y < lay.cellTop - 6 || input.y > lay.cellTop + lay.cellH + 6) continue;
          for (let i = cell.units.length - 1; i >= 0; i--) {
            const u = cell.units[i];
            const ux = cell.x + u.x - 4;
            const uy = cell.cy + cell.baseY + u.y - lay.unitH * 0.5 - 4;
            if (input.x >= ux && input.x <= ux + lay.unitW + 8 && input.y >= uy && input.y <= uy + lay.unitH + 8) {
              s.dragUnit = cell.units.splice(i, 1)[0];
              s.dragOrigin = { cell, index: i };
              s.kbCol = cell.idx;
              s.kbIdx = Math.min(i, Math.max(0, cell.units.length));
              updateHoverGaps(s, input.x, input.y);
              if (api && api.audio && api.audio.playTick) api.audio.playTick();
              picked = true;
              break;
            }
          }
          if (picked) break;
        }
      }

      if (s.dragUnit && input.down) {
        s.dragX = input.x;
        s.dragY = input.y;
        updateHoverGaps(s, input.x, input.y);
      }

      if (s.dragUnit && input.justUp) {
        s.dragX = input.x;
        s.dragY = input.y;
        dropUnitAt(s, input.x, input.y, api);
      }

      // Keyboard navigation
      if (input.justKeys.left) {
        s.kbCol = (s.kbCol + s.colors - 1) % s.colors;
        const maxI = s.dragUnit ? s.cells[s.kbCol].units.length : Math.max(0, s.cells[s.kbCol].units.length - 1);
        s.kbIdx = Math.min(s.kbIdx, maxI);
      }
      if (input.justKeys.right) {
        s.kbCol = (s.kbCol + 1) % s.colors;
        const maxI = s.dragUnit ? s.cells[s.kbCol].units.length : Math.max(0, s.cells[s.kbCol].units.length - 1);
        s.kbIdx = Math.min(s.kbIdx, maxI);
      }
      if (input.justKeys.up) {
        s.kbIdx = Math.max(0, s.kbIdx - 1);
      }
      if (input.justKeys.down) {
        const maxI = s.dragUnit ? s.cells[s.kbCol].units.length : Math.max(0, s.cells[s.kbCol].units.length - 1);
        s.kbIdx = Math.min(maxI, s.kbIdx + 1);
      }

      if (input.justKeys.action) {
        const cell = s.cells[s.kbCol];
        if (!s.dragUnit) {
          if (cell.units.length > 0) {
            const i = Math.min(s.kbIdx, cell.units.length - 1);
            s.dragUnit = cell.units.splice(i, 1)[0];
            s.dragOrigin = { cell, index: i };
            cell.insertIdx = i;
            layoutCellTargets(cell, lay);
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }
        } else {
          for (const c of s.cells) c.insertIdx = null;
          cell.insertIdx = Math.min(s.kbIdx, cell.units.length);
          dropUnitAt(s, cell.x + lay.cellW * 0.5, cell.cy, api);
          s.kbIdx = Math.min(s.kbIdx, Math.max(0, cell.units.length - 1));
        }
      }

      if (s.dragUnit && !input.down) {
        for (const c of s.cells) {
          c.insertIdx = (c.idx === s.kbCol) ? Math.min(s.kbIdx, c.units.length) : null;
          layoutCellTargets(c, lay);
        }
        const c = s.cells[s.kbCol];
        s.dragX = c.x + lay.cellW * 0.5;
        const count = c.units.length + 1;
        s.dragY = c.cy + c.baseY + lay.stepY * Math.min(s.kbIdx, c.units.length) - 0.5 * lay.stepY * count + 0.5 * lay.stepY;
      }

      // Spring physics
      const step = Math.min(1.5, dt * 60);
      for (const cell of s.cells) {
        for (const u of cell.units) {
          u.y += (u.targetY - u.y) * Math.min(1, 0.45 * step);
          u.x += (u.targetX - u.x) * Math.min(1, 0.30 * step);
        }
        const targetBaseY = cell.position * lay.stepY;
        const ay = SPRING_K * (targetBaseY - cell.baseY);
        cell.vy += (ay - SPRING_U * cell.vy) * step;
        cell.baseY += cell.vy * step;
      }
    },

    draw(ctx, s, drawApi) {
      if (!s.layout) computeLayout(s);
      const lay = s.layout;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#101327");
      bg.addColorStop(1, "#070914");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Subtle decorative grid
      ctx.strokeStyle = "rgba(167, 139, 250, 0.08)";
      ctx.lineWidth = 1;
      for (let x = 24; x < s.W; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, lay.arenaTop);
        ctx.lineTo(x, s.H);
        ctx.stroke();
      }

      function drawCapsule(u, x, y, floating, selected) {
        const col = COL_DEFS[u.colIdx];
        ctx.save();
        if (floating) {
          ctx.shadowColor = col.hex;
          ctx.shadowBlur = 16;
        }
        ctx.fillStyle = col.dark;
        ctx.strokeStyle = selected ? "#ffffff" : col.hex;
        ctx.lineWidth = selected ? 3 : 2;
        rrectPath(ctx, x, y, lay.unitW, lay.unitH, 10);
        ctx.fill();
        ctx.stroke();

        // Top stripe
        ctx.fillStyle = col.hex;
        ctx.fillRect(x + 8, y + 5, lay.unitW - 16, 4);

        // Mini dino icon on left
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, x + 20, y + lay.unitH * 0.56, {
            scale: Math.min(0.42, lay.unitH / 120),
            color: col.hex,
            time: s.time
          });
        }

        // Number badge on right
        ctx.fillStyle = "#f8fafc";
        ctx.font = `900 ${Math.max(16, Math.round(lay.unitH * 0.44))}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(u.num), x + lay.unitW * 0.68, y + lay.unitH * 0.56);
        ctx.restore();
      }

      for (const cell of s.cells) {
        const isComplete = cell.units.length === s.perColor && cell.units.every((u) => u.colIdx === cell.idx);

        // Column Header
        ctx.fillStyle = cell.color.dark;
        ctx.strokeStyle = cell.color.hex;
        ctx.lineWidth = isComplete ? 2.5 : 1.6;
        rrectPath(ctx, cell.x, lay.headerY, lay.cellW, lay.headerH, 9);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = cell.color.hex;
        ctx.font = "900 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(isComplete ? `✓ ${cell.color.name}` : cell.color.name, cell.x + lay.cellW * 0.5, lay.headerY + lay.headerH * 0.5);

        // Column Body
        ctx.fillStyle = cell.insertIdx !== null ? "rgba(167, 139, 250, 0.14)" : "rgba(17, 24, 45, 0.92)";
        ctx.strokeStyle = isComplete ? "#4ade80" : ((cell.idx === s.kbCol && !s.ended) ? cell.color.hex : "#273755");
        ctx.lineWidth = (isComplete || cell.idx === s.kbCol) ? 2.2 : 1.4;
        rrectPath(ctx, cell.x, lay.cellTop, lay.cellW, lay.cellH, 12);
        ctx.fill();
        ctx.stroke();

        ctx.save();
        ctx.beginPath();
        ctx.rect(cell.x + 2, lay.cellTop + 2, lay.cellW - 4, lay.cellH - 4);
        ctx.clip();

        if (cell.insertIdx !== null) {
          const count = cell.units.length + 1;
          const gy = cell.cy + cell.baseY + lay.stepY * cell.insertIdx - 0.5 * lay.stepY * count + 0.5 * lay.stepY;
          ctx.strokeStyle = "rgba(255,255,255,0.65)";
          ctx.lineWidth = 1.6;
          ctx.setLineDash([4, 4]);
          ctx.strokeRect(cell.x + (lay.cellW - lay.unitW) * 0.5, gy - lay.unitH * 0.5, lay.unitW, lay.unitH);
          ctx.setLineDash([]);
        }

        for (let i = 0; i < cell.units.length; i++) {
          const u = cell.units[i];
          const isSel = !s.dragUnit && cell.idx === s.kbCol && i === Math.min(s.kbIdx, cell.units.length - 1);
          drawCapsule(u, cell.x + u.x, cell.cy + cell.baseY + u.y - lay.unitH * 0.5, false, isSel);
        }
        ctx.restore();
      }

      if (s.dragUnit) {
        drawCapsule(s.dragUnit, s.dragX - lay.unitW * 0.5, s.dragY - lay.unitH * 0.5, true, true);
      }

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 34, hudY + 2, { scale: 0.44, time: s.time });
      }

      const sortedN = countSorted(s.cells);
      ctx.fillStyle = "#ddd6fe";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🧲 TRIÉS ${sortedN}/${s.totalUnits}   COUPS ${s.moves}`, 18, hudY);
    }
  });
})();
