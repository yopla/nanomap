// Pipeline Hexagonal — Circuit Dino (games/hex_pipeline/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const NEIGHBORS = [
    [1, -1, 0],
    [1, 0, -1],
    [0, 1, -1],
    [-1, 1, 0],
    [-1, 0, 1],
    [0, -1, 1]
  ];

  function keyOf(x, y, z) {
    return x + "," + y + "," + z;
  }

  function getWorldPorts(cell) {
    const ports = [0, 0, 0, 0, 0, 0];
    for (let j = 0; j < 6; j++) {
      if (cell.lines[j]) {
        ports[(j - cell.rot + 60) % 6] = 1;
      }
    }
    return ports;
  }

  function layoutCells(cells, W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108) + 46;
    const availW = Math.max(220, W - 28);
    const availH = Math.max(220, H - top - 24);
    const edgeLength = Math.max(20, Math.min(availW / 8.3, availH / 9.1));
    const edgeW = edgeLength * 1.5;
    const edgeH = edgeLength * Math.sqrt(3) * 0.5;
    const cx = W * 0.5;
    const cy = top + availH * 0.5;
    for (const c of cells) {
      c.px = cx + c._x * edgeW;
      c.py = cy + (-c._y + c._z) * edgeH;
    }
    return { edgeLength, edgeW, edgeH };
  }

  function evaluateCircuit(cells, cellMap, sourceCell, cocoons) {
    for (const c of cells) c.energized = false;
    let energizedCount = 0;
    if (sourceCell) {
      const q = [sourceCell];
      sourceCell.energized = true;
      energizedCount = 1;
      while (q.length > 0) {
        const cur = q.shift();
        const ports = getWorldPorts(cur);
        for (let d = 0; d < 6; d++) {
          if (!ports[d]) continue;
          const nb = cellMap.get(keyOf(cur._x + NEIGHBORS[d][0], cur._y + NEIGHBORS[d][1], cur._z + NEIGHBORS[d][2]));
          if (!nb || nb.energized) continue;
          const nbPorts = getWorldPorts(nb);
          if (nbPorts[(d + 3) % 6]) {
            nb.energized = true;
            energizedCount += 1;
            q.push(nb);
          }
        }
      }
    }
    const litCocoons = cocoons.filter((c) => c.energized).length;
    return { energizedCount, litCocoons, solved: litCocoons >= cocoons.length };
  }

  function buildPuzzle(W, H, safeTop) {
    const radius = 2;
    const cells = [];
    const cellMap = new Map();

    for (let x = -radius; x <= radius; x++) {
      for (let y = -radius; y <= radius; y++) {
        for (let z = -radius; z <= radius; z++) {
          if (x + y + z === 0) {
            const c = {
              _x: x, _y: y, _z: z,
              px: 0, py: 0,
              lines: [0, 0, 0, 0, 0, 0],
              rot: 0,
              visAngle: 0,
              energized: false,
              isSource: x === 0 && y === 0 && z === 0,
              isCocoon: false,
              everLit: false
            };
            cells.push(c);
            cellMap.set(keyOf(x, y, z), c);
          }
        }
      }
    }

    const sourceCell = cellMap.get("0,0,0");
    // Arbre couvrant aléatoire garantissant que toutes les cases sont atteignables
    const visited = new Set([keyOf(0, 0, 0)]);
    const frontier = [sourceCell];
    while (frontier.length > 0) {
      const idx = Math.floor(Math.random() * frontier.length);
      const cur = frontier[idx];
      const dirs = [0, 1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
      let expanded = false;
      for (const d of dirs) {
        const nk = keyOf(cur._x + NEIGHBORS[d][0], cur._y + NEIGHBORS[d][1], cur._z + NEIGHBORS[d][2]);
        const nb = cellMap.get(nk);
        if (nb && !visited.has(nk)) {
          visited.add(nk);
          cur.lines[d] = 1;
          nb.lines[(d + 3) % 6] = 1;
          frontier.push(nb);
          expanded = true;
          break;
        }
      }
      if (!expanded) frontier.splice(idx, 1);
    }

    // 2 cocons dinos opposés sur l'anneau extérieur
    const c1 = cellMap.get("2,-1,-1");
    const c2 = cellMap.get("-2,1,1");
    const cocoons = [c1, c2];
    c1.isCocoon = true;
    c2.isCocoon = true;

    // Quelques boucles supplémentaires entre tuiles non-cocons
    for (const c of cells) {
      if (c.isCocoon) continue;
      for (let d = 0; d < 6; d++) {
        if (c.lines[d]) continue;
        const nb = cellMap.get(keyOf(c._x + NEIGHBORS[d][0], c._y + NEIGHBORS[d][1], c._z + NEIGHBORS[d][2]));
        if (nb && !nb.isCocoon && Math.random() < 0.22) {
          c.lines[d] = 1;
          nb.lines[(d + 3) % 6] = 1;
        }
      }
    }

    // Mélange par rotations de 60° en garantissant que le circuit n'est pas déjà résolu
    for (let attempt = 0; attempt < 6; attempt++) {
      for (const c of cells) {
        c.rot = Math.floor(Math.random() * 6);
        c.visAngle = c.rot * (Math.PI / 3);
      }
      const res = evaluateCircuit(cells, cellMap, sourceCell, cocoons);
      if (res.litCocoons === 0) break;
    }
    const check = evaluateCircuit(cells, cellMap, sourceCell, cocoons);
    if (check.solved) {
      sourceCell.rot = (sourceCell.rot + 1) % 6;
      sourceCell.visAngle = sourceCell.rot * (Math.PI / 3);
      evaluateCircuit(cells, cellMap, sourceCell, cocoons);
    }

    const metrics = layoutCells(cells, W, H, safeTop);
    return { cells, cellMap, sourceCell, cocoons, metrics };
  }

  function moveCursor(cells, curIdx, dx, dy) {
    const cur = cells[curIdx];
    if (!cur) return 0;
    let best = curIdx;
    let bestScore = Infinity;
    for (let i = 0; i < cells.length; i++) {
      if (i === curIdx) continue;
      const c = cells[i];
      const vx = c.px - cur.px;
      const vy = c.py - cur.py;
      const proj = vx * dx + vy * dy;
      if (proj <= 5) continue;
      const perp = Math.abs(vx * dy - vy * dx);
      const sc = proj + perp * 2.2;
      if (sc < bestScore) {
        bestScore = sc;
        best = i;
      }
    }
    return best;
  }

  window.DinoAlienGames.register("hex_pipeline", {
    init(env) {
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const puz = buildPuzzle(W, H, safeTop);
      const evalRes = evaluateCircuit(puz.cells, puz.cellMap, puz.sourceCell, puz.cocoons);
      return {
        W, H, safeTop,
        cells: puz.cells,
        cellMap: puz.cellMap,
        sourceCell: puz.sourceCell,
        cocoons: puz.cocoons,
        edgeLength: puz.metrics.edgeLength,
        edgeW: puz.metrics.edgeW,
        cursorIdx: puz.cells.indexOf(puz.sourceCell),
        energizedCount: evalRes.energizedCount,
        litCocoons: evalRes.litCocoons,
        moves: 0,
        score: 0,
        dinosSaved: 0,
        solveDelay: 0,
        solved: false,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      s.W = W;
      s.H = H;
      const m = layoutCells(s.cells, W, H, safeTop);
      s.edgeLength = m.edgeLength;
      s.edgeW = m.edgeW;
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;

      // Interpolation fluide des rotations 60°
      for (const c of s.cells) {
        const target = c.rot * (Math.PI / 3);
        let diff = target - c.visAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        c.visAngle += diff * Math.min(1, dt * 16);
      }

      if (s.solved) {
        s.solveDelay -= dt;
        if (s.solveDelay <= 0 || Number(api.remaining) < 0.45) {
          const bonus = 100 + Math.round(Math.max(0, Number(api.remaining) || 0) * 5);
          s.score += bonus;
          api.addScore(bonus);
          s.ended = true;
          api.win("Circuit dino alimenté !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: s.moves <= 28
          });
        }
        return;
      }

      // Navigation clavier
      if (input.justKeys.left) s.cursorIdx = moveCursor(s.cells, s.cursorIdx, -1, 0);
      if (input.justKeys.right) s.cursorIdx = moveCursor(s.cells, s.cursorIdx, 1, 0);
      if (input.justKeys.up) s.cursorIdx = moveCursor(s.cells, s.cursorIdx, 0, -1);
      if (input.justKeys.down) s.cursorIdx = moveCursor(s.cells, s.cursorIdx, 0, 1);

      let rotateTarget = null;
      let rotDir = 1;

      if (input.justKeys.action) {
        rotateTarget = s.cells[s.cursorIdx] || null;
        rotDir = 1;
      } else if (input.justDown || input.justRightDown) {
        let best = null;
        let bestIdx = -1;
        let bestD = Infinity;
        for (let i = 0; i < s.cells.length; i++) {
          const c = s.cells[i];
          const d = Math.hypot(input.x - c.px, input.y - c.py);
          if (d < bestD) {
            bestD = d;
            best = c;
            bestIdx = i;
          }
        }
        if (best && bestD <= s.edgeLength * 1.05) {
          s.cursorIdx = bestIdx;
          rotateTarget = best;
          rotDir = input.justRightDown ? -1 : 1;
        }
      }

      if (rotateTarget) {
        rotateTarget.rot = (rotateTarget.rot + rotDir + 6) % 6;
        s.moves += 1;
        if (api.audio) api.audio.playTick();

        const res = evaluateCircuit(s.cells, s.cellMap, s.sourceCell, s.cocoons);
        s.energizedCount = res.energizedCount;
        s.litCocoons = res.litCocoons;

        for (const coc of s.cocoons) {
          if (coc.energized && !coc.everLit) {
            coc.everLit = true;
            s.dinosSaved += 1;
            s.score += 100;
            api.addScore(100);
            api.saveDino(1);
            if (api.audio) api.audio.playCoin();
          }
        }

        const prog = 0.5 * (s.energizedCount / s.cells.length) + 0.5 * (s.litCocoons / s.cocoons.length);
        api.setProgress(prog);

        if (res.solved) {
          s.solved = true;
          s.solveDelay = 0.35;
          api.setProgress(1);
        }
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(safeTop + 22);

      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#040b14");
      g.addColorStop(1, "#0b1e29");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      const cursorCell = s.cells[s.cursorIdx] || null;
      const r = s.edgeLength - 1.5;

      for (const c of s.cells) {
        ctx.save();
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i;
          const x = c.px + r * Math.cos(a);
          const y = c.py + r * Math.sin(a);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();

        if (c.isSource) {
          ctx.fillStyle = "rgba(250, 204, 21, 0.25)";
        } else if (c.isCocoon) {
          ctx.fillStyle = c.energized ? "rgba(52, 211, 153, 0.38)" : "rgba(30, 41, 59, 0.85)";
        } else {
          ctx.fillStyle = c.energized ? "rgba(14, 116, 144, 0.68)" : "rgba(15, 23, 42, 0.85)";
        }
        ctx.fill();

        const isSel = c === cursorCell;
        ctx.strokeStyle = isSel ? "#fde047" : (c.energized ? "#22d3ee" : "#334155");
        ctx.lineWidth = isSel ? 2.6 : 1.5;
        ctx.stroke();

        // Tuyaux rotatifs
        ctx.translate(c.px, c.py);
        ctx.rotate(c.visAngle);
        ctx.lineCap = "round";
        for (let j = 0; j < 6; j++) {
          if (!c.lines[j]) continue;
          const a = -Math.PI / 3 * (j - 0.5);
          const ex = Math.cos(a) * s.edgeW * 0.5;
          const ey = Math.sin(a) * s.edgeW * 0.5;

          ctx.strokeStyle = c.energized ? "rgba(34, 211, 238, 0.35)" : "rgba(148, 163, 184, 0.22)";
          ctx.lineWidth = 8;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.stroke();

          ctx.strokeStyle = c.energized ? "#34d399" : "#cbd5e1";
          ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(ex, ey); ctx.stroke();
        }

        // Nœud central / Source / Cocon Dino
        if (c.isSource) {
          ctx.fillStyle = "#fde047";
          ctx.beginPath();
          ctx.arc(0, 0, 7, 0, Math.PI * 2);
          ctx.fill();
        } else if (c.isCocoon) {
          ctx.rotate(-c.visAngle);
          if (window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawDino(ctx, 0, 0, {
              scale: Math.max(0.32, s.edgeLength / 76),
              mood: c.energized ? "happy" : "normal",
              time: s.time
            });
          } else {
            ctx.fillStyle = c.energized ? "#4ade80" : "#94a3b8";
            ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.fill();
          }
        } else {
          ctx.fillStyle = c.energized ? "#22d3ee" : "#64748b";
          ctx.beginPath();
          ctx.arc(0, 0, 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Petit alien opérateur en bas à gauche si place
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, 36, s.H - 36, { scale: 0.52, time: s.time });
      }

      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("⬡ Cocons " + s.litCocoons + "/" + s.cocoons.length + "   ⚡ " + s.energizedCount + "/" + s.cells.length + "   ⭐ " + s.score, 18, hudY);
    }
  });
})();
