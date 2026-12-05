// P'tits Carrés — Duel de Territoire (games/ptits_carres/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PLAYER = 1;
  const BOT = 2;

  function computeLayout(W, H, safeTop, gridSize) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 24);
    const playTop = hudY + 40;
    const playBot = H - 36;
    const availW = Math.max(160, W - 56);
    const availH = Math.max(160, playBot - playTop);
    const boardSize = Math.min(availW, availH, 420);
    const ox = Math.round((W - boardSize) * 0.5);
    const oy = Math.round(playTop + (availH - boardSize) * 0.5);
    return { safeTop: top, hudY, boardSize, ox, oy, cell: boardSize / gridSize };
  }

  function createGrid(gridSize) {
    const lines = [];
    for (let x = 0; x <= gridSize; x++) {
      lines[x] = [];
      for (let y = 0; y <= gridSize; y++) {
        lines[x][y] = [x < gridSize ? 0 : null, y < gridSize ? 0 : null];
      }
    }
    const boxes = [];
    const boxAnim = [];
    for (let x = 0; x < gridSize; x++) {
      boxes[x] = [];
      boxAnim[x] = [];
      for (let y = 0; y < gridSize; y++) {
        boxes[x][y] = 0;
        boxAnim[x][y] = 0;
      }
    }
    return { lines, boxes, boxAnim };
  }

  function boxSides(lines, bx, by) {
    let n = 0;
    if (lines[bx][by][0]) n++;
    if (lines[bx][by + 1][0]) n++;
    if (lines[bx][by][1]) n++;
    if (lines[bx + 1][by][1]) n++;
    return n;
  }

  function adjBoxes(gridSize, x, y, z) {
    const res = [];
    if (z === 0) {
      if (y > 0) res.push([x, y - 1]);
      if (y < gridSize) res.push([x, y]);
    } else {
      if (x > 0) res.push([x - 1, y]);
      if (x < gridSize) res.push([x, y]);
    }
    return res;
  }

  function freeEdges(lines, gridSize) {
    const out = [];
    for (let x = 0; x <= gridSize; x++) {
      for (let y = 0; y <= gridSize; y++) {
        if (x < gridSize && lines[x][y][0] === 0) out.push({ x, y, z: 0 });
        if (y < gridSize && lines[x][y][1] === 0) out.push({ x, y, z: 1 });
      }
    }
    return out;
  }

  function chooseBotEdge(lines, gridSize) {
    const edges = freeEdges(lines, gridSize);
    if (!edges.length) return null;

    // 1. Ferme tout carré à 3 côtés (en privilégiant double capture)
    let bestCap = null;
    let bestCount = 0;
    for (const e of edges) {
      let caps = 0;
      for (const [bx, by] of adjBoxes(gridSize, e.x, e.y, e.z)) {
        if (boxSides(lines, bx, by) === 3) caps++;
      }
      if (caps > bestCount) {
        bestCount = caps;
        bestCap = e;
      }
    }
    if (bestCap) return bestCap;

    // 2. Coups sûrs qui n'offrent pas un 3e côté
    const safe = edges.filter((e) =>
      adjBoxes(gridSize, e.x, e.y, e.z).every(([bx, by]) => boxSides(lines, bx, by) < 2)
    );
    if (safe.length) return safe[Math.floor(Math.random() * safe.length)];

    // 3. Sinon minimise le nombre de carrés offerts
    let minGive = 99;
    let cands = [];
    for (const e of edges) {
      let gives = 0;
      for (const [bx, by] of adjBoxes(gridSize, e.x, e.y, e.z)) {
        if (boxSides(lines, bx, by) === 2) gives++;
      }
      if (gives < minGive) {
        minGive = gives;
        cands = [e];
      } else if (gives === minGive) {
        cands.push(e);
      }
    }
    return cands[Math.floor(Math.random() * cands.length)];
  }

  function findEdgeAt(s, px, py) {
    const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
    const sens = Math.max(22, L.cell * 0.42);
    const lx = px - L.ox;
    const ly = py - L.oy;
    if (lx < -sens || lx > L.boardSize + sens || ly < -sens || ly > L.boardSize + sens) return null;

    let best = null;
    let bestD = sens;
    for (let x = 0; x <= s.gridSize; x++) {
      for (let y = 0; y <= s.gridSize; y++) {
        if (x < s.gridSize && s.lines[x][y][0] === 0) {
          const ax = x * L.cell;
          const bx = (x + 1) * L.cell;
          const ey = y * L.cell;
          const cx = Math.max(ax, Math.min(bx, lx));
          const d = Math.hypot(lx - cx, ly - ey);
          if (d < bestD) { bestD = d; best = { x, y, z: 0 }; }
        }
        if (y < s.gridSize && s.lines[x][y][1] === 0) {
          const ex = x * L.cell;
          const ay = y * L.cell;
          const by = (y + 1) * L.cell;
          const cy = Math.max(ay, Math.min(by, ly));
          const d = Math.hypot(lx - ex, ly - cy);
          if (d < bestD) { bestD = d; best = { x, y, z: 1 }; }
        }
      }
    }
    return best;
  }

  function spawnBurst(s, cx, cy, color) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + Math.random() * 0.3;
      const sp = 50 + Math.random() * 90;
      s.particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, maxLife: 0.45, color });
    }
  }

  function placeEdge(s, edge, who, api) {
    if (!edge || s.lines[edge.x][edge.y][edge.z] !== 0) return [];
    s.lines[edge.x][edge.y][edge.z] = who;
    s.lastMove = { x: edge.x, y: edge.y, z: edge.z, who, age: 0 };

    const captured = [];
    for (const [bx, by] of adjBoxes(s.gridSize, edge.x, edge.y, edge.z)) {
      if (s.boxes[bx][by] === 0 && boxSides(s.lines, bx, by) === 4) {
        s.boxes[bx][by] = who;
        s.boxAnim[bx][by] = 0.05;
        captured.push([bx, by]);
      }
    }

    const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
    for (const [bx, by] of captured) {
      const cx = L.ox + (bx + 0.5) * L.cell;
      const cy = L.oy + (by + 0.5) * L.cell;
      spawnBurst(s, cx, cy, who === PLAYER ? "#4ade80" : "#fb7185");
    }

    if (who === PLAYER) {
      if (captured.length > 0) {
        const pts = captured.length * 60;
        s.score += pts;
        s.playerBoxes += captured.length;
        s.dinosSaved += captured.length;
        if (api.addScore) api.addScore(pts);
        if (api.saveDino) api.saveDino(captured.length);
        if (api.audio && api.audio.playCoin) api.audio.playCoin();
      } else {
        s.score += 5;
        if (api.addScore) api.addScore(5);
        if (api.audio && api.audio.playTick) api.audio.playTick();
      }
    } else {
      if (captured.length > 0) {
        s.botBoxes += captured.length;
        if (api.audio && api.audio.playBoom) api.audio.playBoom();
      } else {
        if (api.audio && api.audio.playTick) api.audio.playTick();
      }
    }
    return captured;
  }

  window.DinoAlienGames.register("ptits_carres", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const gridSize = Math.max(3, Math.min(4, Math.floor(Number(p.gridSize) || 3)));
      const totalBoxes = gridSize * gridSize;
      const winTarget = Math.min(totalBoxes, Math.max(Math.ceil(totalBoxes / 2), Math.floor(Number(p.winTarget) || 5)));
      const { lines, boxes, boxAnim } = createGrid(gridSize);
      const L = computeLayout(W, H, safeTop, gridSize);
      return {
        W, H, safeTop,
        gridSize,
        totalBoxes,
        winTarget,
        botDelay: Math.max(0.18, Number(p.botDelay) || 0.34),
        lines, boxes, boxAnim,
        playerBoxes: 0,
        botBoxes: 0,
        turn: PLAYER,
        botTimer: 0,
        curX: L.ox + L.cell * 0.5,
        curY: L.oy,
        hoverEdge: { x: 0, y: 0, z: 0 },
        lastMove: null,
        particles: [],
        score: 0,
        dinosSaved: 0,
        time: 0,
        finished: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const oldL = computeLayout(oldW || s.W, oldH || s.H, s.safeTop, s.gridSize);
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
      const newL = computeLayout(W, H, s.safeTop, s.gridSize);
      const relX = oldL.boardSize > 0 ? (s.curX - oldL.ox) / oldL.boardSize : 0.5;
      const relY = oldL.boardSize > 0 ? (s.curY - oldL.oy) / oldL.boardSize : 0.5;
      s.curX = newL.ox + Math.max(-0.1, Math.min(1.1, relX)) * newL.boardSize;
      s.curY = newL.oy + Math.max(-0.1, Math.min(1.1, relY)) * newL.boardSize;
      s.hoverEdge = findEdgeAt(s, s.curX, s.curY);
    },
    update(dt, s, input, api) {
      s.safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      s.time += dt;

      for (let x = 0; x < s.gridSize; x++) {
        for (let y = 0; y < s.gridSize; y++) {
          if (s.boxAnim[x][y] > 0 && s.boxAnim[x][y] < 1) {
            s.boxAnim[x][y] = Math.min(1, s.boxAnim[x][y] + dt * 5);
          }
        }
      }
      if (s.lastMove) s.lastMove.age += dt;
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.92;
        pt.vy *= 0.92;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.finished) return;

      const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
      let moved = false;
      if (Math.abs(input.dx) > 0.5 || Math.abs(input.dy) > 0.5 || input.justDown) {
        s.curX = input.x;
        s.curY = input.y;
        moved = true;
      }
      const kSpd = L.boardSize * 1.15;
      if (input.keys.left) { s.curX -= kSpd * dt; moved = true; }
      if (input.keys.right) { s.curX += kSpd * dt; moved = true; }
      if (input.keys.up) { s.curY -= kSpd * dt; moved = true; }
      if (input.keys.down) { s.curY += kSpd * dt; moved = true; }
      if (moved) {
        s.curX = Math.max(L.ox - 16, Math.min(L.ox + L.boardSize + 16, s.curX));
        s.curY = Math.max(L.oy - 16, Math.min(L.oy + L.boardSize + 16, s.curY));
        s.hoverEdge = findEdgeAt(s, s.curX, s.curY);
      }

      const checkFinish = () => {
        api.setProgress(Math.min(1, s.playerBoxes / s.winTarget));
        if (s.playerBoxes >= s.winTarget || (s.playerBoxes + s.botBoxes >= s.totalBoxes && s.playerBoxes > s.botBoxes)) {
          s.finished = true;
          const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
          s.score += 60 + timeBonus;
          if (api.addScore) api.addScore(60 + timeBonus);
          api.win("Territoire conquis !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: s.botBoxes === 0
          });
          return true;
        }
        if (s.botBoxes >= s.winTarget || (s.playerBoxes + s.botBoxes >= s.totalBoxes && s.playerBoxes <= s.botBoxes)) {
          s.finished = true;
          api.fail("Le bot a pris l'avantage !", { score: s.score, dinosSaved: s.dinosSaved });
          return true;
        }
        return false;
      };

      if (s.turn === PLAYER) {
        if (input.justDown || input.justKeys.action) {
          const edge = findEdgeAt(s, s.curX, s.curY) || s.hoverEdge;
          if (edge && s.lines[edge.x][edge.y][edge.z] === 0) {
            const cap = placeEdge(s, edge, PLAYER, api);
            s.hoverEdge = findEdgeAt(s, s.curX, s.curY);
            if (checkFinish()) return;
            if (cap.length === 0) {
              s.turn = BOT;
              s.botTimer = s.botDelay;
            }
          }
        }
      } else {
        s.botTimer -= dt;
        if (s.botTimer <= 0) {
          const move = chooseBotEdge(s.lines, s.gridSize);
          if (move) {
            const cap = placeEdge(s, move, BOT, api);
            if (checkFinish()) return;
            if (cap.length > 0) {
              s.botTimer = s.botDelay;
            } else {
              s.turn = PLAYER;
              s.hoverEdge = findEdgeAt(s, s.curX, s.curY);
            }
          } else {
            checkFinish();
          }
        }
      }
    },
    draw(ctx, s) {
      const L = computeLayout(s.W, s.H, s.safeTop, s.gridSize);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#0b1026");
      g.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Plateau
      ctx.fillStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeStyle = "rgba(129, 140, 248, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(L.ox - 20, L.oy - 20, L.boardSize + 40, L.boardSize + 40, 18);
      ctx.fill();
      ctx.stroke();

      // Grille pointillée
      ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 6]);
      for (let i = 0; i <= s.gridSize; i++) {
        const p = i * L.cell;
        ctx.beginPath();
        ctx.moveTo(L.ox, L.oy + p);
        ctx.lineTo(L.ox + L.boardSize, L.oy + p);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(L.ox + p, L.oy);
        ctx.lineTo(L.ox + p, L.oy + L.boardSize);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Cases capturées
      for (let x = 0; x < s.gridSize; x++) {
        for (let y = 0; y < s.gridSize; y++) {
          const owner = s.boxes[x][y];
          if (!owner) continue;
          const sc = Math.min(1, s.boxAnim[x][y] || 1);
          const cx = L.ox + (x + 0.5) * L.cell;
          const cy = L.oy + (y + 0.5) * L.cell;
          const bw = (L.cell - 12) * sc;
          ctx.save();
          ctx.fillStyle = owner === PLAYER ? "rgba(74, 222, 128, 0.24)" : "rgba(251, 113, 133, 0.24)";
          ctx.strokeStyle = owner === PLAYER ? "#4ade80" : "#fb7185";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx - bw * 0.5, cy - bw * 0.5, bw, bw, 10);
          ctx.fill();
          ctx.stroke();
          if (sc > 0.55) {
            if (owner === PLAYER && window.DinoAlienVisuals) {
              window.DinoAlienVisuals.drawDino(ctx, cx, cy, { scale: Math.min(0.68, L.cell / 115), time: s.time + x + y });
            } else {
              ctx.fillStyle = owner === PLAYER ? "#86efac" : "#fda4af";
              ctx.font = "900 " + Math.round(L.cell * 0.26) + "px system-ui, sans-serif";
              ctx.textAlign = "center";
              ctx.textBaseline = "middle";
              ctx.fillText(owner === PLAYER ? "DINO" : "BOT", cx, cy);
            }
          }
          ctx.restore();
        }
      }

      // Segments tracés
      ctx.lineCap = "round";
      for (let x = 0; x <= s.gridSize; x++) {
        for (let y = 0; y <= s.gridSize; y++) {
          for (let z = 0; z < 2; z++) {
            const owner = s.lines[x][y][z];
            if (!owner) continue;
            const ax = L.ox + x * L.cell;
            const ay = L.oy + y * L.cell;
            const bx = z === 0 ? ax + L.cell : ax;
            const by = z === 1 ? ay + L.cell : ay;
            const isLast = s.lastMove && s.lastMove.x === x && s.lastMove.y === y && s.lastMove.z === z && s.lastMove.age < 1.1;
            ctx.save();
            ctx.strokeStyle = owner === PLAYER ? "#38bdf8" : "#fb7185";
            ctx.shadowColor = owner === PLAYER ? "#38bdf8" : "#fb7185";
            ctx.shadowBlur = isLast ? 14 : 6;
            ctx.lineWidth = isLast ? 8 : 6;
            ctx.beginPath();
            ctx.moveTo(ax, ay);
            ctx.lineTo(bx, by);
            ctx.stroke();
            ctx.restore();
          }
        }
      }

      // Survol du segment cible
      if (!s.finished && s.turn === PLAYER && s.hoverEdge && s.lines[s.hoverEdge.x][s.hoverEdge.y][s.hoverEdge.z] === 0) {
        const ax = L.ox + s.hoverEdge.x * L.cell;
        const ay = L.oy + s.hoverEdge.y * L.cell;
        const bx = s.hoverEdge.z === 0 ? ax + L.cell : ax;
        const by = s.hoverEdge.z === 1 ? ay + L.cell : ay;
        ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, " + (0.6 + 0.35 * Math.sin(s.time * 8)) + ")";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
        ctx.stroke();
        ctx.restore();
      }

      // Points
      for (let x = 0; x <= s.gridSize; x++) {
        for (let y = 0; y <= s.gridSize; y++) {
          const dx = L.ox + x * L.cell;
          const dy = L.oy + y * L.cell;
          ctx.fillStyle = "#818cf8";
          ctx.beginPath();
          ctx.arc(dx, dy, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#eef2ff";
          ctx.beginPath();
          ctx.arc(dx, dy, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 36, L.hudY + 6, { scale: 0.55, time: s.time });
      }

      ctx.fillStyle = "#e2e8f0";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🦕 Toi " + s.playerBoxes + "/" + s.winTarget + "  •  🤖 Bot " + s.botBoxes, 22, L.hudY);

      ctx.fillStyle = s.turn === PLAYER ? "#86efac" : "#fda4af";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(s.turn === PLAYER ? "À toi : tapote un segment" : "Le bot joue...", s.W * 0.5, s.H - 18);
    }
  });
})();
