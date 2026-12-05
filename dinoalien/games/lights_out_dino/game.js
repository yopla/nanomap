// Cristaux Lights Out — Grille Magique (games/lights_out_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function keyOf(x, y) {
    return x + "," + y;
  }

  function toggleCross(board, n, cx, cy) {
    const pts = [[cx, cy], [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
    for (let i = 0; i < pts.length; i++) {
      const x = pts[i][0];
      const y = pts[i][1];
      if (x >= 0 && x < n && y >= 0 && y < n) {
        board[y][x] = !board[y][x];
      }
    }
  }

  function countUnlit(board, n) {
    let off = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        if (!board[y][x]) off += 1;
      }
    }
    return off;
  }

  function buildLevel(level) {
    const n = level === 1 ? 3 : 4;
    const board = [];
    const anim = [];
    for (let y = 0; y < n; y++) {
      board.push(new Array(n).fill(true));
      anim.push(new Array(n).fill(0));
    }

    const coords = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) coords.push([x, y]);
    }
    for (let i = coords.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = coords[i];
      coords[i] = coords[j];
      coords[j] = tmp;
    }

    const clicks = level === 1 ? 3 : 4 + (Math.random() < 0.5 ? 1 : 0);
    const solution = new Set();
    for (let i = 0; i < clicks; i++) {
      const cx = coords[i][0];
      const cy = coords[i][1];
      toggleCross(board, n, cx, cy);
      solution.add(keyOf(cx, cy));
    }

    if (countUnlit(board, n) === 0) {
      const fx = coords[0][0];
      const fy = coords[0][1];
      toggleCross(board, n, fx, fy);
      if (solution.has(keyOf(fx, fy))) solution.delete(keyOf(fx, fy));
      else solution.add(keyOf(fx, fy));
    }

    return {
      n,
      board,
      anim,
      solution,
      parMoves: solution.size,
      moves: 0,
      cursorX: Math.floor(n / 2),
      cursorY: Math.floor(n / 2),
      hintCell: null
    };
  }

  function computeLayout(W, H, safeTop, n) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const gridTop = hudY + 26;
    const footerH = 66;
    const availH = Math.max(150, H - gridTop - footerH);
    const availW = Math.max(150, W - 44);
    const total = Math.floor(Math.min(availW, availH, 420));
    const cell = Math.floor(total / n);
    const realTotal = cell * n;
    const ox = Math.floor((W - realTotal) * 0.5);
    const oy = Math.floor(gridTop + (availH - realTotal) * 0.5);
    const btnW = Math.min(156, Math.max(116, W * 0.34));
    const btnH = 38;
    const btnX = Math.floor((W - btnW) * 0.5);
    const btnY = Math.min(H - btnH - 12, oy + realTotal + 16);
    return { top, hudY, ox, oy, cell, total: realTotal, btnX, btnY, btnW, btnH };
  }

  window.DinoAlienGames.register("lights_out_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetLevels = Math.max(1, Math.min(3, Math.floor(Number(p.targetLevels) || 2)));
      const lvl = buildLevel(1);
      return {
        W, H, safeTop,
        targetLevels,
        level: 1,
        n: lvl.n,
        board: lvl.board,
        anim: lvl.anim,
        solution: lvl.solution,
        parMoves: lvl.parMoves,
        moves: 0,
        cursorX: lvl.cursorX,
        cursorY: lvl.cursorY,
        hintCell: null,
        hintsUsed: 0,
        clearT: 0,
        ripples: [],
        score: 0,
        dinosSaved: 0,
        time: 0
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },
    update(dt, s, input, api) {
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      const lay = computeLayout(s.W, s.H, safeTop, s.n);

      for (let y = 0; y < s.n; y++) {
        for (let x = 0; x < s.n; x++) {
          if (s.anim[y][x] > 0) s.anim[y][x] = Math.max(0, s.anim[y][x] - dt * 4.5);
        }
      }
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 150 * dt;
        rp.a -= 2.3 * dt;
        if (rp.a <= 0) s.ripples.splice(i, 1);
      }

      if (s.clearT > 0) {
        s.clearT -= dt;
        if (s.clearT <= 0) {
          s.level += 1;
          const next = buildLevel(s.level);
          s.n = next.n;
          s.board = next.board;
          s.anim = next.anim;
          s.solution = next.solution;
          s.parMoves = next.parMoves;
          s.moves = 0;
          s.cursorX = next.cursorX;
          s.cursorY = next.cursorY;
          s.hintCell = null;
        }
        return;
      }

      const flipAt = (cx, cy) => {
        if (cx < 0 || cx >= s.n || cy < 0 || cy >= s.n) return;
        toggleCross(s.board, s.n, cx, cy);
        const k = keyOf(cx, cy);
        if (s.solution.has(k)) s.solution.delete(k);
        else s.solution.add(k);

        const pts = [[cx, cy], [cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]];
        for (let i = 0; i < pts.length; i++) {
          const px = pts[i][0];
          const py = pts[i][1];
          if (px >= 0 && px < s.n && py >= 0 && py < s.n) s.anim[py][px] = 1;
        }

        s.ripples.push({
          x: lay.ox + (cx + 0.5) * lay.cell,
          y: lay.oy + (cy + 0.5) * lay.cell,
          r: 8,
          a: 0.9
        });
        s.moves += 1;
        if (s.hintCell && s.hintCell.x === cx && s.hintCell.y === cy) s.hintCell = null;

        if (api.audio) {
          if (typeof api.audio.playNote === "function") api.audio.playNote(440 + (cx + cy) * 45, 0.08, "triangle");
          else api.audio.playTick();
        }

        if (countUnlit(s.board, s.n) === 0) {
          const eff = Math.max(0, (s.parMoves * 2 - s.moves)) * 12;
          const base = s.level === 1 ? 115 : 155;
          const ptsEarned = base + eff;
          s.score += ptsEarned;
          s.dinosSaved += 1;
          api.addScore(ptsEarned);
          api.saveDino(1);
          api.setProgress(s.level / s.targetLevels);
          if (api.audio) api.audio.playCoin();

          if (s.level >= s.targetLevels) {
            const noHintBonus = s.hintsUsed === 0 ? 30 : 0;
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 2);
            const extra = noHintBonus + timeBonus;
            if (extra > 0) {
              s.score += extra;
              api.addScore(extra);
            }
            api.win("Tous les cristaux allumés !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.hintsUsed === 0
            });
            return;
          }
          s.clearT = 0.6;
        }
      };

      const triggerHint = () => {
        if (s.solution.size === 0) return;
        const first = s.solution.values().next().value;
        const parts = first.split(",");
        s.hintCell = { x: Number(parts[0]), y: Number(parts[1]) };
        s.hintsUsed += 1;
        if (api.audio) api.audio.playTick();
      };

      if (input.justKeys.left) s.cursorX = (s.cursorX + s.n - 1) % s.n;
      if (input.justKeys.right) s.cursorX = (s.cursorX + 1) % s.n;
      if (input.justKeys.up) s.cursorY = (s.cursorY + s.n - 1) % s.n;
      if (input.justKeys.down) s.cursorY = (s.cursorY + 1) % s.n;
      if (input.justKeys.action) flipAt(s.cursorX, s.cursorY);

      if (input.justDown) {
        if (input.x >= lay.btnX && input.x <= lay.btnX + lay.btnW &&
            input.y >= lay.btnY && input.y <= lay.btnY + lay.btnH) {
          triggerHint();
          return;
        }
        const gx = Math.floor((input.x - lay.ox) / lay.cell);
        const gy = Math.floor((input.y - lay.oy) / lay.cell);
        if (gx >= 0 && gx < s.n && gy >= 0 && gy < s.n) {
          s.cursorX = gx;
          s.cursorY = gy;
          flipAt(gx, gy);
        }
      }
    },
    draw(ctx, s) {
      const lay = computeLayout(s.W, s.H, s.safeTop, s.n);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0b1120");
      bg.addColorStop(1, "#1e1b4b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Cadre grille
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lay.ox - 10, lay.oy - 10, lay.total + 20, lay.total + 20, 16);
      ctx.fill();
      ctx.stroke();

      for (let y = 0; y < s.n; y++) {
        for (let x = 0; x < s.n; x++) {
          const lit = s.board[y][x];
          const anim = s.anim[y][x];
          const squeeze = 1 - Math.sin(anim * Math.PI) * 0.35;
          const cx = lay.ox + (x + 0.5) * lay.cell;
          const cy = lay.oy + (y + 0.5) * lay.cell;
          const pad = Math.max(4, Math.floor(lay.cell * 0.08));
          const bw = lay.cell - pad * 2;
          const isHint = s.hintCell && s.hintCell.x === x && s.hintCell.y === y;
          const isCursor = x === s.cursorX && y === s.cursorY;

          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(squeeze, 1);

          if (lit) {
            const g = ctx.createRadialGradient(0, 0, 4, 0, 0, bw * 0.65);
            g.addColorStop(0, "#fef9c3");
            g.addColorStop(0.55, "#fde047");
            g.addColorStop(1, "#ca8a04");
            ctx.fillStyle = g;
            ctx.strokeStyle = "#fef08a";
          } else {
            ctx.fillStyle = "#1e293b";
            ctx.strokeStyle = "#475569";
          }
          ctx.lineWidth = isCursor ? 3.5 : 2;
          ctx.beginPath();
          ctx.roundRect(-bw * 0.5, -bw * 0.5, bw, bw, 12);
          ctx.fill();
          ctx.stroke();

          // Facette cristal
          ctx.fillStyle = lit ? "rgba(255,255,255,0.45)" : "rgba(148,163,184,0.18)";
          ctx.beginPath();
          ctx.moveTo(0, -bw * 0.28);
          ctx.lineTo(bw * 0.24, 0);
          ctx.lineTo(0, bw * 0.28);
          ctx.lineTo(-bw * 0.24, 0);
          ctx.closePath();
          ctx.fill();

          if (isHint) {
            const pulse = 0.5 + 0.5 * Math.sin(s.time * 8);
            ctx.strokeStyle = "rgba(56, 189, 248, " + (0.55 + pulse * 0.45) + ")";
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.roundRect(-bw * 0.5 - 3, -bw * 0.5 - 3, bw + 6, bw + 6, 14);
            ctx.stroke();
          }
          ctx.restore();
        }
      }

      for (const rp of s.ripples) {
        ctx.strokeStyle = "rgba(253, 224, 71, " + Math.max(0, rp.a) + ")";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Bouton discret Indice en bas
      ctx.fillStyle = "rgba(30, 41, 59, 0.85)";
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(lay.btnX, lay.btnY, lay.btnW, lay.btnH, 10);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "700 14px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("💡 Indice", lay.btnX + lay.btnW * 0.5, lay.btnY + lay.btnH * 0.5);
      ctx.textBaseline = "alphabetic";

      if (window.DinoAlienVisuals) {
        const iconY = Math.min(s.H - 34, lay.btnY + 18);
        window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(36, lay.btnX - 42), iconY, { scale: 0.55, time: s.time });
        window.DinoAlienVisuals.drawDino(ctx, Math.min(s.W - 36, lay.btnX + lay.btnW + 42), iconY, { scale: 0.52, time: s.time, flipX: true });
      }

      const off = countUnlit(s.board, s.n);
      ctx.fillStyle = "#fef08a";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("💡 Niv " + s.level + "/" + s.targetLevels + " (" + s.n + "×" + s.n + ")  •  Reste " + off, 22, lay.hudY);
    }
  });
})();
