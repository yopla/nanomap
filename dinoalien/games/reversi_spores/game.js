// Reversi Spores — Duel 6x6 (games/reversi_spores/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const DIRS = [
    [-1, -1], [-1, 0], [-1, 1],
    [0, -1],           [0, 1],
    [1, -1],  [1, 0],  [1, 1]
  ];

  function playTone(api, freq, dur) {
    const a = api && api.audio;
    if (!a) return;
    if (typeof a.playNote === "function") a.playNote(freq, dur || 0.09, "sine");
    else if (typeof a.beep === "function") a.beep(freq, dur || 0.09);
  }

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 44;
    const availW = Math.max(200, (s.W || 600) - 32);
    const availH = Math.max(200, (s.H || 600) - topY - 34);
    const boardPx = Math.min(availW, availH, 420);
    const cell = boardPx / s.N;
    const ox = ((s.W || 600) - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;
    return { safeTop, hudY: Math.round(safeTop + 20), boardPx, cell, ox, oy };
  }

  function getFlips(board, N, r, c, player) {
    if (board[r][c] !== 0) return [];
    const opp = player === 1 ? 2 : 1;
    const flips = [];
    for (const [dr, dc] of DIRS) {
      let nr = r + dr, nc = c + dc;
      const line = [];
      while (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] === opp) {
        line.push([nr, nc]);
        nr += dr;
        nc += dc;
      }
      if (line.length > 0 && nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] === player) {
        for (const cell of line) flips.push(cell);
      }
    }
    return flips;
  }

  function getAllMoves(board, N, player) {
    const moves = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const flips = getFlips(board, N, r, c, player);
        if (flips.length > 0) moves.push({ r, c, flips });
      }
    }
    return moves;
  }

  function countPieces(board, N) {
    let p1 = 0, p2 = 0, empty = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] === 1) p1++;
        else if (board[r][c] === 2) p2++;
        else empty++;
      }
    }
    return { p1, p2, empty };
  }

  function pickBotMove(board, N, moves) {
    let best = moves[0];
    let bestVal = -1e9;
    for (const m of moves) {
      let val = m.flips.length * 1.6;
      const isCorner = (m.r === 0 || m.r === N - 1) && (m.c === 0 || m.c === N - 1);
      const isEdge = m.r === 0 || m.r === N - 1 || m.c === 0 || m.c === N - 1;
      const nearCorner =
        (m.r <= 1 && m.c <= 1 && board[0][0] === 0) ||
        (m.r <= 1 && m.c >= N - 2 && board[0][N - 1] === 0) ||
        (m.r >= N - 2 && m.c <= 1 && board[N - 1][0] === 0) ||
        (m.r >= N - 2 && m.c >= N - 2 && board[N - 1][N - 1] === 0);
      if (isCorner) val += 18;
      else if (nearCorner) val -= 5;
      else if (isEdge) val += 3;
      val += Math.random() * 0.4;
      if (val > bestVal) {
        bestVal = val;
        best = m;
      }
    }
    return best;
  }

  function applyMove(s, move, player, api) {
    s.board[move.r][move.c] = player;
    s.flipAnim[move.r][move.c] = 1;
    for (const [fr, fc] of move.flips) {
      s.board[fr][fc] = player;
      s.flipAnim[fr][fc] = 1;
    }
    if (player === 1) {
      const pts = 10 + move.flips.length * 8;
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      playTone(api, 440 + move.flips.length * 30, 0.1);
    } else {
      playTone(api, 260, 0.09);
    }
  }

  function checkEndOrPass(s, api) {
    const counts = countPieces(s.board, s.N);
    const m1 = getAllMoves(s.board, s.N, 1);
    const m2 = getAllMoves(s.board, s.N, 2);

    if (counts.empty === 0 || (m1.length === 0 && m2.length === 0)) {
      if (!s.done) {
        s.done = true;
        if (api && api.setProgress) api.setProgress(counts.p1 > counts.p2 ? 1 : 0);
        if (counts.p1 > counts.p2) {
          const bonus = 80 + (counts.p1 - counts.p2) * 8;
          s.score += bonus;
          if (api && api.addScore) api.addScore(bonus);
          if (api && api.saveDino) api.saveDino(Math.max(1, Math.floor((counts.p1 - counts.p2) / 3)));
          if (api && api.win) {
            api.win("Victoire des spores Dino ! (" + counts.p1 + " à " + counts.p2 + ")", {
              dinosSaved: Math.max(1, Math.floor((counts.p1 - counts.p2) / 3)),
              perfect: counts.p1 >= counts.p2 + 12,
              stars: counts.p1 >= counts.p2 + 14 ? 10 : undefined
            });
          }
        } else {
          if (api && api.fail) {
            api.fail(
              counts.p1 === counts.p2
                ? "Égalité (" + counts.p1 + " - " + counts.p2 + "), majorité requise !"
                : "Les spores Alien dominent (" + counts.p2 + " à " + counts.p1 + ") !",
              { score: s.score }
            );
          }
        }
      }
      return;
    }

    if (s.turn === 1 && m1.length === 0) {
      s.notice = "Aucun coup cyan — Tour Alien !";
      s.noticeTimer = 1.1;
      s.turn = 2;
      s.botTimer = s.botDelay;
    } else if (s.turn === 2 && m2.length === 0) {
      s.notice = "Alien bloqué — À toi de jouer !";
      s.noticeTimer = 1.1;
      s.turn = 1;
    }
  }

  window.DinoAlienGames.register("reversi_spores", {
    init(env) {
      const p = (env && env.params) || {};
      const N = 6;
      const board = Array.from({ length: N }, () => Array(N).fill(0));
      const mid = N / 2;
      board[mid - 1][mid - 1] = 2;
      board[mid - 1][mid] = 1;
      board[mid][mid - 1] = 1;
      board[mid][mid] = 2;
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        N,
        board,
        flipAnim: Array.from({ length: N }, () => Array(N).fill(0)),
        turn: 1,
        botDelay: Math.max(0.2, Number(p.botDelay) || 0.38),
        botTimer: 0,
        cursor: { r: 1, c: 2 },
        notice: "",
        noticeTimer: 0,
        score: 0,
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.noticeTimer > 0) s.noticeTimer = Math.max(0, s.noticeTimer - dt);

      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          if (s.flipAnim[r][c] > 0) s.flipAnim[r][c] = Math.max(0, s.flipAnim[r][c] - dt * 4);
        }
      }

      const counts = countPieces(s.board, s.N);
      if (api && api.setProgress) {
        const filled = (counts.p1 + counts.p2) / (s.N * s.N);
        const lead = counts.p1 / Math.max(1, counts.p1 + counts.p2);
        api.setProgress(Math.max(0, Math.min(1, filled * 0.65 + lead * 0.35)));
      }
      if (s.done) return;

      if (s.turn === 2) {
        s.botTimer -= dt;
        if (s.botTimer <= 0) {
          const moves = getAllMoves(s.board, s.N, 2);
          if (moves.length > 0) {
            const pick = pickBotMove(s.board, s.N, moves);
            applyMove(s, pick, 2, api);
          }
          s.turn = 1;
          checkEndOrPass(s, api);
        }
        return;
      }

      const lay = getLayout(s);
      const validMoves = getAllMoves(s.board, s.N, 1);

      if (input.justDown) {
        const c = Math.floor((input.x - lay.ox) / lay.cell);
        const r = Math.floor((input.y - lay.oy) / lay.cell);
        if (r >= 0 && r < s.N && c >= 0 && c < s.N) {
          s.cursor = { r, c };
          const found = validMoves.find((m) => m.r === r && m.c === c);
          if (found) {
            applyMove(s, found, 1, api);
            s.turn = 2;
            s.botTimer = s.botDelay;
            checkEndOrPass(s, api);
            return;
          }
        }
      }

      const jk = input.justKeys || {};
      if (jk.left) s.cursor.c = (s.cursor.c + s.N - 1) % s.N;
      if (jk.right) s.cursor.c = (s.cursor.c + 1) % s.N;
      if (jk.up) s.cursor.r = (s.cursor.r + s.N - 1) % s.N;
      if (jk.down) s.cursor.r = (s.cursor.r + 1) % s.N;
      if (jk.action) {
        const found = validMoves.find((m) => m.r === s.cursor.r && m.c === s.cursor.c);
        if (found) {
          applyMove(s, found, 1, api);
          s.turn = 2;
          s.botTimer = s.botDelay;
          checkEndOrPass(s, api);
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#071422");
      bg.addColorStop(1, "#180b28");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, Math.max(44, lay.ox - 28), lay.oy + lay.boardPx * 0.5, { scale: 0.6, time: s.time });
      }

      ctx.fillStyle = "#0b192c";
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);
      ctx.strokeRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);

      const validMoves = s.turn === 1 && !s.done ? getAllMoves(s.board, s.N, 1) : [];
      const validSet = new Set(validMoves.map((m) => m.r * s.N + m.c));

      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          const x = lay.ox + c * lay.cell;
          const y = lay.oy + r * lay.cell;
          ctx.fillStyle = (r + c) % 2 === 0 ? "#102a3f" : "#0c2033";
          ctx.fillRect(x, y, lay.cell, lay.cell);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
          ctx.lineWidth = 1;
          ctx.strokeRect(x, y, lay.cell, lay.cell);

          const cx = x + lay.cell * 0.5;
          const cy = y + lay.cell * 0.5;
          const val = s.board[r][c];
          if (val !== 0) {
            const anim = s.flipAnim[r][c] || 0;
            const scaleX = Math.max(0.25, Math.abs(Math.cos(anim * Math.PI * 0.5)));
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(scaleX, 1);
            ctx.fillStyle = val === 1 ? "#22d3ee" : "#e879f9";
            ctx.strokeStyle = val === 1 ? "#cffafe" : "#fae8ff";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(0, 0, lay.cell * 0.36, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          } else if (validSet.has(r * s.N + c)) {
            const pulse = 0.22 + 0.06 * Math.sin(s.time * 6);
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, cy, lay.cell * pulse, 0, Math.PI * 2);
            ctx.stroke();
          }
        }
      }

      const counts = countPieces(s.board, s.N);
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#67e8f9";
      ctx.fillText("🦕 Cyan: " + counts.p1, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#f0abfc";
      ctx.fillText("👾 Alien: " + counts.p2, s.W - 18, lay.hudY);

      ctx.textAlign = "center";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillStyle = s.noticeTimer > 0 ? "#fde047" : (s.turn === 1 ? "#67e8f9" : "#f0abfc");
      const msg = s.noticeTimer > 0 ? s.notice : (s.turn === 1 ? "À toi : tapote un cercle doré" : "L'Alien réfléchit...");
      ctx.fillText(msg, s.W * 0.5, lay.oy + lay.boardPx + 20);
    }
  });
})();
