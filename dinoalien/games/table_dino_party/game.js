// Banquet Dino — Face à Face (games/table_dino_party/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  const GUEST_COLORS = [
    { name: "ROSE", sym: "♥", hex: "#f472b6", dark: "#4a1230" },
    { name: "CYAN", sym: "◆", hex: "#38bdf8", dark: "#0c354d" },
    { name: "OR", sym: "★", hex: "#fbbf24", dark: "#452e07" },
    { name: "VERT", sym: "♣", hex: "#4ade80", dark: "#0e3c22" }
  ];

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
    const hudY = Math.round(top + 20);
    const cols = s.cols || 4;
    const padX = Math.max(14, Math.round(W * 0.04));
    const stageW = Math.min(580, W - padX * 2);
    const stageX = (W - stageW) * 0.5;
    const arenaTop = top + 44;
    const arenaBottom = H - 22;
    const stageH = Math.min(340, Math.max(220, arenaBottom - arenaTop - 44));
    const stageY = arenaTop + Math.max(6, (arenaBottom - arenaTop - stageH - 34) * 0.5);

    const slotW = Math.min(82, (stageW - 24) / cols);
    const rowStartX = stageX + (stageW - cols * slotW) * 0.5;
    const midY = stageY + stageH * 0.5;
    const tableH = Math.max(30, Math.min(44, stageH * 0.16));
    const upperY = midY - tableH * 0.5 - slotW * 0.56 - 6;
    const lowerY = midY + tableH * 0.5 + slotW * 0.56 + 6;

    s.layout = {
      hudY,
      stageX,
      stageY,
      stageW,
      stageH,
      slotW,
      rowStartX,
      midY,
      tableH,
      upperY,
      lowerY,
      hintY: stageY + stageH + 22
    };
  }

  function countMatches(upper, lower) {
    let m = 0;
    for (let i = 0; i < upper.length; i++) {
      if (upper[i].colorIdx === lower[i].colorIdx) m++;
    }
    return m;
  }

  function buildStage(s, idx) {
    const configs = [
      { cols: 4, numColors: 3, scrambles: 4 },
      { cols: 5, numColors: 4, scrambles: 6 },
      { cols: 6, numColors: 4, scrambles: 8 }
    ];
    const cfg = configs[Math.min(idx, configs.length - 1)];
    const cols = cfg.cols;
    const numColors = cfg.numColors;

    const base = [];
    for (let i = 0; i < cols; i++) {
      base.push(i < numColors ? i : Math.floor(Math.random() * numColors));
    }
    // Shuffle base pairs so order feels fresh
    for (let i = base.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = base[i];
      base[i] = base[j];
      base[j] = t;
    }

    const upper = base.map((c, i) => ({ colorIdx: c, animX: 0, id: "u" + i }));
    const lower = base.map((c, i) => ({ colorIdx: c, animX: 0, id: "l" + i }));

    // Scramble by adjacent swaps within rows (guarantees solvability via adjacent swaps)
    let swapsDone = 0;
    let guard = 0;
    while ((swapsDone < cfg.scrambles || countMatches(upper, lower) >= cols - 1) && guard < 60) {
      guard++;
      const row = Math.random() < 0.5 ? upper : lower;
      const pos = Math.floor(Math.random() * (cols - 1));
      if (row[pos].colorIdx === row[pos + 1].colorIdx) continue;
      const tmp = row[pos];
      row[pos] = row[pos + 1];
      row[pos + 1] = tmp;
      swapsDone++;
    }

    s.tableIdx = idx;
    s.cols = cols;
    s.upper = upper;
    s.lower = lower;
    s.selected = null;
    s.cursor = { row: 0, col: 0 };
    s.moves = 0;
    s.parMoves = Math.max(3, cfg.scrambles + 1);
    s.stageClearTimer = 0;
    s.dragStart = null;
    computeLayout(s);
  }

  function performSwap(s, rowIdx, colA, colB, api) {
    if (s.ended || s.stageClearTimer > 0) return;
    if (Math.abs(colA - colB) !== 1) return;
    if (colA < 0 || colB < 0 || colA >= s.cols || colB >= s.cols) return;
    const arr = rowIdx === 0 ? s.upper : s.lower;
    const prevMatches = countMatches(s.upper, s.lower);

    const tmp = arr[colA];
    arr[colA] = arr[colB];
    arr[colB] = tmp;

    // Visual slide offset
    const slotW = s.layout ? s.layout.slotW : 60;
    arr[colA].animX = (colB - colA) * slotW;
    arr[colB].animX = (colA - colB) * slotW;

    s.moves++;
    s.totalMoves++;
    s.selected = null;
    s.cursor = { row: rowIdx, col: colB };

    const nowMatches = countMatches(s.upper, s.lower);
    if (nowMatches > prevMatches) {
      const pts = 20 * (nowMatches - prevMatches);
      s.score += pts;
      api.addScore(pts);
      if (api && api.audio && api.audio.playNote) {
        api.audio.playNote(480 + nowMatches * 60, 0.09, "triangle");
      }
    } else if (api && api.audio && api.audio.playTick) {
      api.audio.playTick();
    }

    if (nowMatches === s.cols) {
      const tableBonus = Math.max(30, 85 - Math.max(0, s.moves - s.parMoves) * 8);
      s.score += tableBonus;
      api.addScore(tableBonus);
      s.dinosSaved += 2;
      api.saveDino(2);
      if (s.moves > s.parMoves + 2) s.perfectRun = false;
      if (api && api.audio && api.audio.playCoin) api.audio.playCoin();

      if (s.tableIdx + 1 >= s.levelCount) {
        const timeBonus = Math.round(Math.max(0, api.remaining || 0) * 4);
        s.score += timeBonus + 60;
        api.addScore(timeBonus + 60);
        api.setProgress(1);
        s.ended = true;
        api.win("Banquet dino parfaitement assorti !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.perfectRun
        });
      } else {
        s.stageClearTimer = 0.72;
      }
    }

    const baseRatio = s.tableIdx / s.levelCount;
    const curRatio = (nowMatches / s.cols) * (0.9 / s.levelCount);
    api.setProgress(Math.min(1, baseRatio + curRatio));
  }

  function hitSeat(s, px, py) {
    const lay = s.layout;
    if (!lay) return null;
    const halfH = lay.slotW * 0.62;
    for (let c = 0; c < s.cols; c++) {
      const sx = lay.rowStartX + c * lay.slotW;
      if (px >= sx && px <= sx + lay.slotW) {
        if (Math.abs(py - lay.upperY) <= halfH) return { row: 0, col: c };
        if (Math.abs(py - lay.lowerY) <= halfH) return { row: 1, col: c };
      }
    }
    return null;
  }

  window.DinoAlienGames.register("table_dino_party", {
    init(env) {
      const p = env.params || {};
      const levelCount = Math.max(1, Math.min(5, Math.floor(Number(p.levelCount) || 3)));
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const state = {
        W,
        H,
        safeTop,
        levelCount,
        tableIdx: 0,
        cols: 4,
        upper: [],
        lower: [],
        selected: null,
        cursor: { row: 0, col: 0 },
        moves: 0,
        totalMoves: 0,
        parMoves: 4,
        perfectRun: true,
        stageClearTimer: 0,
        dragStart: null,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false,
        layout: null
      };
      buildStage(state, 0);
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

      // Animate swap slide offsets back to 0
      const decay = Math.pow(0.0005, dt);
      for (const g of s.upper) g.animX *= decay;
      for (const g of s.lower) g.animX *= decay;

      if (s.stageClearTimer > 0) {
        s.stageClearTimer -= dt;
        if (s.stageClearTimer <= 0) {
          buildStage(s, s.tableIdx + 1);
          api.setProgress(s.tableIdx / s.levelCount);
        }
        return;
      }

      // Pointer tap / drag-swap
      if (input.justDown) {
        const hit = hitSeat(s, input.x, input.y);
        if (hit) {
          s.cursor = { row: hit.row, col: hit.col };
          s.dragStart = { row: hit.row, col: hit.col, x: input.x, y: input.y, swapped: false };
          if (s.selected && s.selected.row === hit.row && Math.abs(s.selected.col - hit.col) === 1) {
            performSwap(s, hit.row, s.selected.col, hit.col, api);
            s.dragStart.swapped = true;
          } else if (s.selected && s.selected.row === hit.row && s.selected.col === hit.col) {
            s.selected = null;
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          } else {
            s.selected = { row: hit.row, col: hit.col };
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
          }
        } else {
          s.selected = null;
          s.dragStart = null;
        }
      }

      if (s.dragStart && !s.dragStart.swapped && input.down) {
        const dx = input.x - s.dragStart.x;
        const thresh = Math.max(18, s.layout.slotW * 0.34);
        if (Math.abs(dx) >= thresh) {
          const targetCol = s.dragStart.col + (dx > 0 ? 1 : -1);
          if (targetCol >= 0 && targetCol < s.cols) {
            performSwap(s, s.dragStart.row, s.dragStart.col, targetCol, api);
            s.dragStart.swapped = true;
          }
        }
      }
      if (input.justUp) s.dragStart = null;

      // Keyboard controls
      if (input.justKeys.up) {
        s.cursor.row = 0;
        s.selected = null;
      }
      if (input.justKeys.down) {
        s.cursor.row = 1;
        s.selected = null;
      }
      if (input.justKeys.left) {
        if (s.selected && s.selected.row === s.cursor.row && s.selected.col > 0) {
          performSwap(s, s.selected.row, s.selected.col, s.selected.col - 1, api);
        } else {
          s.cursor.col = Math.max(0, s.cursor.col - 1);
          s.selected = null;
        }
      }
      if (input.justKeys.right) {
        if (s.selected && s.selected.row === s.cursor.row && s.selected.col < s.cols - 1) {
          performSwap(s, s.selected.row, s.selected.col, s.selected.col + 1, api);
        } else {
          s.cursor.col = Math.min(s.cols - 1, s.cursor.col + 1);
          s.selected = null;
        }
      }
      if (input.justKeys.action) {
        if (s.selected && s.selected.row === s.cursor.row && s.selected.col === s.cursor.col) {
          s.selected = null;
        } else {
          s.selected = { row: s.cursor.row, col: s.cursor.col };
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }
    },

    draw(ctx, s, drawApi) {
      if (!s.layout) computeLayout(s);
      const lay = s.layout;
      const top = getSafeTop(s, null, drawApi);
      const hudY = Math.round(top + 20);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#1c1028");
      bg.addColorStop(1, "#090714");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Stage panel
      ctx.fillStyle = "rgba(18, 13, 34, 0.92)";
      ctx.strokeStyle = "rgba(244, 114, 182, 0.45)";
      ctx.lineWidth = 2;
      rrectPath(ctx, lay.stageX, lay.stageY, lay.stageW, lay.stageH, 16);
      ctx.fill();
      ctx.stroke();

      // Banquet table strip across the middle
      const tblPad = 14;
      const tblW = lay.stageW - tblPad * 2;
      ctx.fillStyle = "#2b163c";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 2;
      rrectPath(ctx, lay.stageX + tblPad, lay.midY - lay.tableH * 0.5, tblW, lay.tableH, 10);
      ctx.fill();
      ctx.stroke();

      const matches = countMatches(s.upper, s.lower);
      const pulse = Math.sin(s.time * 6) * 1.5;

      function drawGuest(guest, x, y, rowIdx, colIdx, matched) {
        const col = GUEST_COLORS[guest.colorIdx];
        const isSel = s.selected && s.selected.row === rowIdx && s.selected.col === colIdx;
        const isCur = s.cursor.row === rowIdx && s.cursor.col === colIdx;
        const isAdjToSel = s.selected && s.selected.row === rowIdx && Math.abs(s.selected.col - colIdx) === 1;
        const boxS = Math.min(lay.slotW * 0.86, 68);

        ctx.save();
        ctx.translate(x + guest.animX, y);

        // Seat plate
        ctx.fillStyle = matched ? "rgba(74, 222, 128, 0.14)" : col.dark;
        ctx.strokeStyle = isSel ? "#ffffff" : (isAdjToSel ? "#fde047" : (matched ? "#4ade80" : col.hex));
        ctx.lineWidth = isSel ? 3.2 : (isAdjToSel ? 2.4 : 2);
        rrectPath(ctx, -boxS * 0.5, -boxS * 0.5, boxS, boxS, 12);
        ctx.fill();
        ctx.stroke();

        if (isCur && !isSel) {
          ctx.strokeStyle = "rgba(255,255,255,0.45)";
          ctx.lineWidth = 1.5;
          ctx.setLineDash([4, 3]);
          rrectPath(ctx, -boxS * 0.5 - 3, -boxS * 0.5 - 3, boxS + 6, boxS + 6, 14);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        // Color badge dot
        ctx.fillStyle = col.hex;
        ctx.beginPath();
        ctx.arc(0, boxS * 0.34, 4.5, 0, Math.PI * 2);
        ctx.fill();

        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, -2, -3, {
            scale: Math.min(0.68, boxS / 86),
            color: col.hex,
            time: s.time + colIdx * 0.5
          });
        } else {
          ctx.fillStyle = col.hex;
          ctx.beginPath();
          ctx.arc(0, 0, boxS * 0.28, 0, Math.PI * 2);
          ctx.fill();
        }

        // Adjacent swap cue arrow
        if (isAdjToSel && s.selected) {
          const dir = colIdx > s.selected.col ? "⇄" : "⇄";
          ctx.fillStyle = "#fde047";
          ctx.font = "900 13px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(dir, colIdx > s.selected.col ? -boxS * 0.54 : boxS * 0.54, 0);
        }

        ctx.restore();
      }

      // Draw rows + heart/cross indicators on table
      for (let c = 0; c < s.cols; c++) {
        const cx = lay.rowStartX + (c + 0.5) * lay.slotW;
        const ok = s.upper[c].colorIdx === s.lower[c].colorIdx;
        drawGuest(s.upper[c], cx, lay.upperY, 0, c, ok);
        drawGuest(s.lower[c], cx, lay.lowerY, 1, c, ok);

        ctx.save();
        ctx.translate(cx, lay.midY + (ok ? pulse * 0.5 : 0));
        if (ok) {
          ctx.fillStyle = "#f43f5e";
          ctx.font = "900 20px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("♥", 0, 0);
        } else {
          ctx.strokeStyle = "rgba(248, 113, 113, 0.7)";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(-6, -6);
          ctx.lineTo(6, 6);
          ctx.moveTo(6, -6);
          ctx.lineTo(-6, 6);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (s.stageClearTimer > 0) {
        ctx.fillStyle = "rgba(10, 6, 20, 0.72)";
        rrectPath(ctx, lay.stageX, lay.stageY, lay.stageW, lay.stageH, 16);
        ctx.fill();
        ctx.fillStyle = "#4ade80";
        ctx.font = "900 26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("TABLE ASSORTIE ! ♥", s.W * 0.5, lay.midY);
      }

      // Hint below stage
      ctx.fillStyle = "#f9a8d4";
      ctx.font = "700 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(
        s.selected ? "Tapote un voisin adjacent pour échanger !" : "Tapote ou glisse 2 dinos voisins pour les aligner",
        s.W * 0.5,
        lay.hintY
      );

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 34, hudY + 2, { scale: 0.44, time: s.time });
      }

      ctx.fillStyle = "#fbcfe8";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🍽️ TABLE ${s.tableIdx + 1}/${s.levelCount}   PAIRES ${matches}/${s.cols}`, 18, hudY);
    }
  });
})();
