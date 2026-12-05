// Atari-Go — Capture Cosmique (games/go_atari/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function playTone(api, freq, dur) {
    const a = api && api.audio;
    if (!a) return;
    if (typeof a.playNote === "function") a.playNote(freq, dur || 0.09, "triangle");
    else if (typeof a.beep === "function") a.beep(freq, dur || 0.09);
  }

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 44;
    const availW = Math.max(200, (s.W || 600) - 36);
    const availH = Math.max(200, (s.H || 600) - topY - 38);
    const boardPx = Math.min(availW, availH, 420);
    const step = boardPx / s.N;
    const ox = ((s.W || 600) - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;
    return { safeTop, hudY: Math.round(safeTop + 20), boardPx, step, ox, oy };
  }

  function cloneBoard(b) {
    return b.map((row) => row.slice());
  }

  function getGroup(board, N, sr, sc) {
    const color = board[sr][sc];
    if (color === 0) return { stones: [], liberties: 0 };
    const vis = new Set([sr * N + sc]);
    const libSet = new Set();
    const stack = [[sr, sc]];
    const stones = [];
    while (stack.length > 0) {
      const [r, c] = stack.pop();
      stones.push([r, c]);
      for (const [dr, dc] of ORTHO) {
        const nr = r + dr, nc = c + dc;
        if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
        const v = board[nr][nc];
        if (v === 0) libSet.add(nr * N + nc);
        else if (v === color) {
          const k = nr * N + nc;
          if (!vis.has(k)) {
            vis.add(k);
            stack.push([nr, nc]);
          }
        }
      }
    }
    return { stones, liberties: libSet.size };
  }

  function tryMove(board, N, r, c, player) {
    if (board[r][c] !== 0) return null;
    const next = cloneBoard(board);
    next[r][c] = player;
    const opp = player === 1 ? 2 : 1;
    let captured = 0;

    for (const [dr, dc] of ORTHO) {
      const nr = r + dr, nc = c + dc;
      if (nr < 0 || nr >= N || nc < 0 || nc >= N) continue;
      if (next[nr][nc] === opp) {
        const g = getGroup(next, N, nr, nc);
        if (g.liberties === 0) {
          captured += g.stones.length;
          for (const [sr, sc] of g.stones) next[sr][sc] = 0;
        }
      }
    }

    const selfG = getGroup(next, N, r, c);
    if (selfG.liberties === 0 && captured === 0) {
      // Coup suicide interdit
      return null;
    }
    return { board: next, captured, selfLiberties: selfG.liberties };
  }

  function getMinLiberties(board, N, player) {
    const seen = new Set();
    let minL = 99;
    let atariStones = [];
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (board[r][c] !== player) continue;
        const k = r * N + c;
        if (seen.has(k)) continue;
        const g = getGroup(board, N, r, c);
        for (const [sr, sc] of g.stones) seen.add(sr * N + sc);
        if (g.liberties < minL) minL = g.liberties;
        if (g.liberties === 1) atariStones = atariStones.concat(g.stones);
      }
    }
    return { minL, atariStones };
  }

  function pickBotMove(board, N) {
    const center = (N - 1) * 0.5;
    const prevSelf = getMinLiberties(board, N, 2).minL;
    let best = null;
    let bestScore = -1e9;

    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        const res = tryMove(board, N, r, c, 2);
        if (!res) continue;

        let sc = 0;
        if (res.captured > 0) sc += 1000 + res.captured * 100;
        const nextSelf = getMinLiberties(res.board, N, 2).minL;
        const nextOpp = getMinLiberties(res.board, N, 1).minL;

        // Sauver un groupe en atari
        if (prevSelf === 1 && nextSelf >= 2) sc += 320;
        // Mettre un groupe adverse en atari sans se mettre soi-même en atari
        if (nextOpp === 1 && nextSelf >= 2) sc += 140;
        // Éviter de rester avec 1 liberté
        if (res.selfLiberties === 1) sc -= 180;

        sc += (4 - Math.min(4, nextOpp)) * 22;
        sc += Math.min(4, nextSelf) * 14;
        // Bonus de proximité du centre et des pierres existantes
        let adj = 0;
        for (const [dr, dc] of ORTHO) {
          const nr = r + dr, nc = c + dc;
          if (nr >= 0 && nr < N && nc >= 0 && nc < N && board[nr][nc] !== 0) adj++;
        }
        sc += adj * 10 - (Math.abs(r - center) + Math.abs(c - center)) * 2.5;
        sc += Math.random() * 1.5;

        if (sc > bestScore) {
          bestScore = sc;
          best = { r, c, res };
        }
      }
    }
    return best;
  }

  function resolveMove(s, r, c, player, api) {
    const res = tryMove(s.board, s.N, r, c, player);
    if (!res) {
      if (player === 1) {
        s.notice = "Coup suicide interdit !";
        s.noticeTimer = 1.0;
        playTone(api, 160, 0.1);
      }
      return false;
    }
    s.board = res.board;
    s.lastMove = { r, c };
    if (player === 1) {
      s.moves += 1;
      s.score += 12;
      if (api && api.addScore) api.addScore(12);
      playTone(api, 460, 0.08);
    } else {
      playTone(api, 290, 0.08);
    }

    if (res.captured > 0 && !s.done) {
      s.done = true;
      if (player === 1) {
        const bonus = 100 + res.captured * 30;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(Math.max(1, res.captured));
        if (api && api.setProgress) api.setProgress(1);
        if (api && api.win) {
          api.win("Capture réussie (" + res.captured + " pierre" + (res.captured > 1 ? "s" : "") + ") !", {
            dinosSaved: Math.max(1, res.captured),
            perfect: s.moves <= 8,
            stars: s.moves <= 6 ? 10 : undefined
          });
        }
      } else {
        if (api && api.fail) {
          api.fail("L'Alien a capturé ton groupe en premier !", { score: s.score });
        }
      }
      return true;
    }
    return true;
  }

  window.DinoAlienGames.register("go_atari", {
    init(env) {
      const p = (env && env.params) || {};
      const N = 7;
      const board = Array.from({ length: N }, () => Array(N).fill(0));
      // Croix centrale de départ (Atari-Go classique)
      board[2][2] = 1;
      board[3][3] = 1;
      board[2][3] = 2;
      board[3][2] = 2;
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        N,
        board,
        turn: 1,
        botDelay: Math.max(0.2, Number(p.botDelay) || 0.35),
        botTimer: 0,
        cursor: { r: 2, c: 4 },
        lastMove: null,
        notice: "",
        noticeTimer: 0,
        moves: 0,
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

      const oppInfo = getMinLiberties(s.board, s.N, 2);
      if (api && api.setProgress) {
        const prog = s.done ? 1 : Math.max(0.05, Math.min(0.92, 1 - (oppInfo.minL - 1) / 5));
        api.setProgress(prog);
      }
      if (s.done) return;

      if (s.turn === 2) {
        s.botTimer -= dt;
        if (s.botTimer <= 0) {
          const pick = pickBotMove(s.board, s.N);
          if (pick) {
            resolveMove(s, pick.r, pick.c, 2, api);
          } else if (!s.done) {
            s.done = true;
            if (api && api.win) api.win("L'Alien n'a plus de coup légal !", { dinosSaved: 1 });
          }
          s.turn = 1;
        }
        return;
      }

      const lay = getLayout(s);
      if (input.justDown) {
        const c = Math.round((input.x - (lay.ox + lay.step * 0.5)) / lay.step);
        const r = Math.round((input.y - (lay.oy + lay.step * 0.5)) / lay.step);
        if (r >= 0 && r < s.N && c >= 0 && c < s.N) {
          s.cursor = { r, c };
          if (s.board[r][c] === 0 && resolveMove(s, r, c, 1, api)) {
            if (!s.done) {
              s.turn = 2;
              s.botTimer = s.botDelay;
            }
          }
        }
      }

      const jk = input.justKeys || {};
      if (jk.left) s.cursor.c = (s.cursor.c + s.N - 1) % s.N;
      if (jk.right) s.cursor.c = (s.cursor.c + 1) % s.N;
      if (jk.up) s.cursor.r = (s.cursor.r + s.N - 1) % s.N;
      if (jk.down) s.cursor.r = (s.cursor.r + 1) % s.N;
      if (jk.action && s.board[s.cursor.r][s.cursor.c] === 0) {
        if (resolveMove(s, s.cursor.r, s.cursor.c, 1, api)) {
          if (!s.done) {
            s.turn = 2;
            s.botTimer = s.botDelay;
          }
        }
      }
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.7);
      bg.addColorStop(0, "#1c1917");
      bg.addColorStop(1, "#09090b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(44, lay.ox - 28), lay.oy + lay.boardPx * 0.5, { scale: 0.6, time: s.time });
      }

      // Plateau bois cosmique
      ctx.fillStyle = "#292018";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox, lay.oy, lay.boardPx, lay.boardPx);
      ctx.strokeRect(lay.ox, lay.oy, lay.boardPx, lay.boardPx);

      const startX = lay.ox + lay.step * 0.5;
      const startY = lay.oy + lay.step * 0.5;
      const span = lay.step * (s.N - 1);

      ctx.strokeStyle = "rgba(253, 224, 71, 0.42)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < s.N; i++) {
        const p = i * lay.step;
        ctx.beginPath();
        ctx.moveTo(startX, startY + p);
        ctx.lineTo(startX + span, startY + p);
        ctx.moveTo(startX + p, startY);
        ctx.lineTo(startX + p, startY + span);
        ctx.stroke();
      }

      // Groupes en Atari (1 liberté)
      const p1Atari = new Set(getMinLiberties(s.board, s.N, 1).atariStones.map(([r, c]) => r * s.N + c));
      const p2Atari = new Set(getMinLiberties(s.board, s.N, 2).atariStones.map(([r, c]) => r * s.N + c));

      for (let r = 0; r < s.N; r++) {
        for (let c = 0; c < s.N; c++) {
          const v = s.board[r][c];
          if (v === 0) continue;
          const cx = startX + c * lay.step;
          const cy = startY + r * lay.step;
          const rad = lay.step * 0.4;

          ctx.fillStyle = v === 1 ? "#38bdf8" : "#fb7185";
          ctx.strokeStyle = v === 1 ? "#e0f2fe" : "#ffe4e6";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          if (p1Atari.has(r * s.N + c) || p2Atari.has(r * s.N + c)) {
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(cx, cy, rad * (1.1 + 0.12 * Math.sin(s.time * 10)), 0, Math.PI * 2);
            ctx.stroke();
          }

          if (s.lastMove && s.lastMove.r === r && s.lastMove.c === c) {
            ctx.fillStyle = "#ffffff";
            ctx.beginPath();
            ctx.arc(cx, cy, rad * 0.25, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      const p1Min = getMinLiberties(s.board, s.N, 1).minL;
      const p2Min = getMinLiberties(s.board, s.N, 2).minL;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#7dd3fc";
      ctx.fillText("🦕 Lib. min: " + (p1Min > 20 ? "-" : p1Min), 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fda4af";
      ctx.fillText("👾 Lib. min: " + (p2Min > 20 ? "-" : p2Min), s.W - 18, lay.hudY);

      ctx.textAlign = "center";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillStyle = s.noticeTimer > 0 ? "#f87171" : "#fde047";
      const msg = s.noticeTimer > 0 ? s.notice : (s.turn === 1 ? "Première capture gagne ! Pose ta pierre bleue" : "L'Alien joue...");
      ctx.fillText(msg, s.W * 0.5, lay.oy + lay.boardPx + 20);
    }
  });
})();
