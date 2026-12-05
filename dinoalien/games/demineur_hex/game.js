// Démineur Hexagonal — Champ Magma (games/demineur_hex/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const SQRT3 = Math.sqrt(3);
  const NUM_COLORS = ["", "#38bdf8", "#4ade80", "#facc15", "#fb923c", "#f87171", "#e879f9"];

  function getNeighbors(c, r, cols, rows) {
    const offsets = (r % 2 === 0)
      ? [[1, 0], [-1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]]
      : [[1, 0], [-1, 0], [0, -1], [1, -1], [0, 1], [1, 1]];
    const res = [];
    for (const [dc, dr] of offsets) {
      const nc = c + dc;
      const nr = r + dr;
      if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) res.push([nc, nr]);
    }
    return res;
  }

  function computeLayout(W, H, safeTop, cols, rows) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 24);
    const btnH = 44;
    const btnW = Math.min(240, Math.max(180, W - 48));
    const btnX = Math.round((W - btnW) * 0.5);
    const btnY = Math.round(H - btnH - 16);
    const playTop = hudY + 34;
    const playBot = btnY - 14;
    const availW = Math.max(160, W - 36);
    const availH = Math.max(160, playBot - playTop);
    // Pointy-top hex width = sqrt(3)*R, grid width = (cols + 0.5)*sqrt(3)*R, grid height = (rows*1.5 + 0.5)*R
    const rByW = availW / ((cols + 0.5) * SQRT3);
    const rByH = availH / (rows * 1.5 + 0.5);
    const hexR = Math.max(16, Math.min(44, Math.min(rByW, rByH)));
    const hexW = SQRT3 * hexR;
    const totalW = (cols + 0.5) * hexW;
    const totalH = (rows * 1.5 + 0.5) * hexR;
    const ox = (W - totalW) * 0.5 + hexW * 0.5;
    const oy = playTop + (availH - totalH) * 0.5 + hexR;
    return { safeTop: top, hudY, hexR, hexW, ox, oy, btnRect: { x: btnX, y: btnY, w: btnW, h: btnH } };
  }

  function cellCenter(L, c, r) {
    return {
      x: L.ox + (c + (r % 2 === 1 ? 0.5 : 0)) * L.hexW,
      y: L.oy + r * 1.5 * L.hexR
    };
  }

  function drawHex(ctx, cx, cy, r) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = Math.PI / 6 + (i * Math.PI) / 3;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  }

  function placeMinesAvoiding(s, firstIdx) {
    s.started = true;
    const first = s.cells[firstIdx];
    const safeSet = new Set([firstIdx]);
    for (const [nc, nr] of getNeighbors(first.c, first.r, s.cols, s.rows)) {
      safeSet.add(nr * s.cols + nc);
    }
    const pool = [];
    for (let i = 0; i < s.cells.length; i++) {
      if (!safeSet.has(i)) pool.push(i);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    for (let i = 0; i < Math.min(s.mineCount, pool.length); i++) {
      s.cells[pool[i]].mine = true;
    }
    for (const cell of s.cells) {
      if (cell.mine) continue;
      let cnt = 0;
      for (const [nc, nr] of getNeighbors(cell.c, cell.r, s.cols, s.rows)) {
        if (s.cells[nr * s.cols + nc].mine) cnt++;
      }
      cell.number = cnt;
    }
  }

  function spawnParticles(s, x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 90;
      s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, maxLife: 0.45, color });
    }
  }

  function revealCell(s, idx, api) {
    if (s.finished) return;
    const cell = s.cells[idx];
    if (!cell || cell.revealed || cell.flagged) return;
    if (!s.started) placeMinesAvoiding(s, idx);

    const L = computeLayout(s.W, s.H, s.safeTop, s.cols, s.rows);
    const queue = [idx];
    let openedNow = 0;
    while (queue.length > 0) {
      const curIdx = queue.shift();
      const cur = s.cells[curIdx];
      if (!cur || cur.revealed || cur.flagged) continue;
      cur.revealed = true;
      const pos = cellCenter(L, cur.c, cur.r);

      if (cur.mine) {
        cur.exploded = true;
        s.finished = true;
        for (const other of s.cells) {
          if (other.mine) other.revealed = true;
        }
        spawnParticles(s, pos.x, pos.y, "#ef4444", 18);
        if (api.audio && api.audio.playBoom) api.audio.playBoom();
        api.fail("Mine magma déclenchée !", { score: s.score, dinosSaved: s.dinosSaved });
        return;
      }

      openedNow++;
      s.revealedSafe++;
      s.score += 15;
      if (api.addScore) api.addScore(15);
      if (s.revealedSafe % 4 === 0) {
        s.dinosSaved += 1;
        if (api.saveDino) api.saveDino(1);
      }
      spawnParticles(s, pos.x, pos.y, "#38bdf8", 5);

      if (cur.number === 0) {
        for (const [nc, nr] of getNeighbors(cur.c, cur.r, s.cols, s.rows)) {
          const nIdx = nr * s.cols + nc;
          if (!s.cells[nIdx].revealed && !s.cells[nIdx].flagged) {
            queue.push(nIdx);
          }
        }
      }
    }

    if (openedNow > 0) {
      if (api.audio && api.audio.playCoin) api.audio.playCoin();
    }
    api.setProgress(Math.min(1, s.revealedSafe / s.totalSafe));

    if (s.revealedSafe >= s.totalSafe) {
      s.finished = true;
      const noMisflags = s.cells.every((c) => !c.flagged || c.mine);
      const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
      s.score += 60 + timeBonus;
      if (api.addScore) api.addScore(60 + timeBonus);
      if (api.saveDino) {
        s.dinosSaved += 2;
        api.saveDino(2);
      }
      api.win("Champ magma sécurisé !", {
        score: s.score,
        dinosSaved: s.dinosSaved,
        perfect: noMisflags && (s.flaggedCount === s.mineCount || (Number(api.remaining) || 0) >= 15)
      });
    }
  }

  function chordCell(s, idx, api) {
    const cell = s.cells[idx];
    if (!cell || !cell.revealed || cell.number === 0) return;
    let flags = 0;
    const toOpen = [];
    for (const [nc, nr] of getNeighbors(cell.c, cell.r, s.cols, s.rows)) {
      const nIdx = nr * s.cols + nc;
      const nb = s.cells[nIdx];
      if (nb.flagged) flags++;
      else if (!nb.revealed) toOpen.push(nIdx);
    }
    if (flags === cell.number) {
      for (const nIdx of toOpen) {
        if (s.finished) break;
        revealCell(s, nIdx, api);
      }
    }
  }

  function toggleFlag(s, idx, api) {
    if (s.finished) return;
    const cell = s.cells[idx];
    if (!cell || cell.revealed) return;
    cell.flagged = !cell.flagged;
    s.flaggedCount += cell.flagged ? 1 : -1;
    if (api.audio && api.audio.playTick) api.audio.playTick();
  }

  function findCellAt(s, px, py) {
    const L = computeLayout(s.W, s.H, s.safeTop, s.cols, s.rows);
    let best = -1;
    let bestD = L.hexR * 0.96;
    for (let i = 0; i < s.cells.length; i++) {
      const p = cellCenter(L, s.cells[i].c, s.cells[i].r);
      const d = Math.hypot(px - p.x, py - p.y);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  window.DinoAlienGames.register("demineur_hex", {
    init(env) {
      const p = env.params || {};
      const cols = Math.max(4, Math.min(6, Math.floor(Number(p.cols) || 5)));
      const rows = Math.max(4, Math.min(6, Math.floor(Number(p.rows) || 5)));
      const total = cols * rows;
      const mineCount = Math.max(3, Math.min(total - 8, Math.floor(Number(p.mineCount) || 5)));
      const cells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          cells.push({ c, r, mine: false, number: 0, revealed: false, flagged: false, exploded: false });
        }
      }
      return {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        cols,
        rows,
        mineCount,
        totalSafe: total - mineCount,
        revealedSafe: 0,
        flaggedCount: 0,
        started: false,
        flagMode: false,
        cells,
        curIdx: Math.floor(total / 2),
        hoverIdx: -1,
        particles: [],
        score: 0,
        dinosSaved: 0,
        time: 0,
        finished: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      s.safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      s.time += dt;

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

      const L = computeLayout(s.W, s.H, s.safeTop, s.cols, s.rows);
      s.hoverIdx = findCellAt(s, input.x, input.y);

      // Clavier
      let dx = 0;
      let dy = 0;
      if (input.justKeys.left) dx = -1;
      if (input.justKeys.right) dx = 1;
      if (input.justKeys.up) dy = -1;
      if (input.justKeys.down) dy = 1;
      if (dx !== 0 || dy !== 0) {
        const cur = s.cells[s.curIdx];
        const curPos = cellCenter(L, cur.c, cur.r);
        const tx = curPos.x + dx * L.hexW;
        const ty = curPos.y + dy * L.hexR * 1.5;
        let best = s.curIdx;
        let bestD = Infinity;
        for (let i = 0; i < s.cells.length; i++) {
          if (i === s.curIdx) continue;
          const cp = cellCenter(L, s.cells[i].c, s.cells[i].r);
          const d = Math.hypot(cp.x - tx, cp.y - ty);
          if (d < bestD) { bestD = d; best = i; }
        }
        s.curIdx = best;
      }

      if (input.justKeys.action) {
        const c = s.cells[s.curIdx];
        if (s.flagMode && !c.revealed) toggleFlag(s, s.curIdx, api);
        else if (c.revealed) chordCell(s, s.curIdx, api);
        else revealCell(s, s.curIdx, api);
        return;
      }

      // Clic droit -> drapeau direct
      if (input.justRightDown) {
        const idx = findCellAt(s, input.x, input.y);
        if (idx >= 0) {
          s.curIdx = idx;
          if (!s.cells[idx].revealed) toggleFlag(s, idx, api);
          else chordCell(s, idx, api);
        }
        return;
      }

      // Tap / Clic gauche
      if (input.justDown) {
        const b = L.btnRect;
        if (input.x >= b.x && input.x <= b.x + b.w && input.y >= b.y && input.y <= b.y + b.h) {
          s.flagMode = !s.flagMode;
          if (api.audio && api.audio.playTick) api.audio.playTick();
          return;
        }
        const idx = findCellAt(s, input.x, input.y);
        if (idx >= 0) {
          s.curIdx = idx;
          const cell = s.cells[idx];
          if (s.flagMode) {
            if (!cell.revealed) toggleFlag(s, idx, api);
            else chordCell(s, idx, api);
          } else {
            if (cell.revealed) chordCell(s, idx, api);
            else revealCell(s, idx, api);
          }
        }
      }
    },
    draw(ctx, s) {
      const L = computeLayout(s.W, s.H, s.safeTop, s.cols, s.rows);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#140c18");
      g.addColorStop(1, "#2a1215");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      for (let i = 0; i < s.cells.length; i++) {
        const cell = s.cells[i];
        const pos = cellCenter(L, cell.c, cell.r);
        const isHover = i === s.hoverIdx;
        const isCur = i === s.curIdx;

        ctx.save();
        drawHex(ctx, pos.x, pos.y, L.hexR - 2.5);
        if (!cell.revealed) {
          ctx.fillStyle = isHover ? "#475569" : "#273449";
          ctx.fill();
          ctx.strokeStyle = isCur ? "#fde047" : (isHover ? "#fb923c" : "#64748b");
          ctx.lineWidth = isCur ? 3 : 1.8;
          ctx.stroke();

          if (cell.flagged) {
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(pos.x - 4, pos.y - L.hexR * 0.42, 3, L.hexR * 0.8);
            ctx.fillStyle = "#f97316";
            ctx.beginPath();
            ctx.moveTo(pos.x - 1, pos.y - L.hexR * 0.42);
            ctx.lineTo(pos.x + L.hexR * 0.44, pos.y - L.hexR * 0.2);
            ctx.lineTo(pos.x - 1, pos.y + L.hexR * 0.04);
            ctx.closePath();
            ctx.fill();
          }
        } else if (cell.mine) {
          ctx.fillStyle = cell.exploded ? "#dc2626" : "#7f1d1d";
          ctx.fill();
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.fillStyle = "#18181b";
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, L.hexR * 0.34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, L.hexR * 0.16, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "#111827";
          ctx.fill();
          ctx.strokeStyle = isCur ? "#fde047" : "#334155";
          ctx.lineWidth = isCur ? 2.5 : 1.2;
          ctx.stroke();

          if (cell.number > 0) {
            ctx.fillStyle = NUM_COLORS[cell.number] || "#f8fafc";
            ctx.font = "900 " + Math.round(L.hexR * 0.72) + "px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(String(cell.number), pos.x, pos.y + 1);
          }
        }
        ctx.restore();
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, s.W - 36, L.hudY + 6, { scale: 0.54, time: s.time });
      }

      ctx.fillStyle = "#fed7aa";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🚩 " + s.flaggedCount + "/" + s.mineCount + "  •  Sûres " + s.revealedSafe + "/" + s.totalSafe, 22, L.hudY);

      // Bouton toggle Creuser / Drapeau
      const b = L.btnRect;
      ctx.fillStyle = s.flagMode ? "#9a3412" : "#1e293b";
      ctx.strokeStyle = s.flagMode ? "#fb923c" : "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.flagMode ? "🚩 Mode : DRAPEAU" : "⛏️ Mode : CREUSER", b.x + b.w * 0.5, b.y + b.h * 0.5);
    }
  });
})();
