// Tetris Dino — Blocs Néon (games/tetris_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const COLS = 10;
  const ROWS = 18;

  const SHAPES = [
    { id: "I", col: "#22d3ee", mat: [[0,0,0,0],[1,1,1,1],[0,0,0,0],[0,0,0,0]] },
    { id: "O", col: "#facc15", mat: [[1,1],[1,1]] },
    { id: "T", col: "#c084fc", mat: [[0,1,0],[1,1,1],[0,0,0]] },
    { id: "S", col: "#4ade80", mat: [[0,1,1],[1,1,0],[0,0,0]] },
    { id: "Z", col: "#f43f5e", mat: [[1,1,0],[0,1,1],[0,0,0]] },
    { id: "J", col: "#3b82f6", mat: [[1,0,0],[1,1,1],[0,0,0]] },
    { id: "L", col: "#fb923c", mat: [[0,0,1],[1,1,1],[0,0,0]] }
  ];

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, Number(s && s.W) || 600);
    const H = Math.max(topY + 200, Number(s && s.H) || 600);
    const availH = Math.max(180, H - topY - 22);
    const availW = Math.max(180, W - 36);
    const cell = Math.floor(Math.min(availH / ROWS, availW / (COLS + 4)));
    const bw = cell * COLS;
    const bh = cell * ROWS;
    const ox = Math.floor((W - bw) * 0.5 - cell * 0.8);
    const oy = Math.floor(topY + (availH - bh) * 0.5);
    return { safeTop, topY, W, H, cell, bw, bh, ox, oy };
  }

  function cloneMat(m) {
    return m.map((r) => r.slice());
  }

  function rotateCW(m) {
    const n = m.length;
    const out = [];
    for (let y = 0; y < n; y++) {
      const row = [];
      for (let x = 0; x < n; x++) {
        row.push(m[n - 1 - x][y]);
      }
      out.push(row);
    }
    return out;
  }

  function refillBag(bag) {
    const idx = [0, 1, 2, 3, 4, 5, 6];
    for (let i = idx.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = idx[i];
      idx[i] = idx[j];
      idx[j] = tmp;
    }
    for (const k of idx) bag.push(k);
  }

  function nextShape(s) {
    if (s.bag.length === 0) refillBag(s.bag);
    const sh = SHAPES[s.bag.shift()];
    return { id: sh.id, col: sh.col, mat: cloneMat(sh.mat) };
  }

  function collides(board, mat, px, py) {
    for (let y = 0; y < mat.length; y++) {
      for (let x = 0; x < mat[y].length; x++) {
        if (!mat[y][x]) continue;
        const bx = px + x;
        const by = py + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
    }
    return false;
  }

  function spawnPiece(s, api) {
    const sh = s.next || nextShape(s);
    s.next = nextShape(s);
    const px = Math.floor((COLS - sh.mat[0].length) * 0.5);
    const py = -1;
    s.piece = { id: sh.id, col: sh.col, mat: sh.mat, x: px, y: py };
    s.lockTimer = 0;
    if (collides(s.board, s.piece.mat, s.piece.x, s.piece.y)) {
      if (collides(s.board, s.piece.mat, s.piece.x, s.piece.y + 1) || s.board[0].some(Boolean)) {
        s.done = true;
        api.fail("Empilement saturé !", { lines: s.linesCleared, score: s.score });
        return false;
      }
    }
    return true;
  }

  function emitRowBurst(s, rowY) {
    for (let x = 0; x < COLS; x++) {
      for (let k = 0; k < 2; k++) {
        s.particles.push({
          gx: x + 0.5,
          gy: rowY + 0.5,
          vx: (Math.random() - 0.5) * 8,
          vy: -2 - Math.random() * 6,
          life: 0.45,
          maxLife: 0.45,
          col: "#ffffff"
        });
      }
    }
  }

  function lockPiece(s, api) {
    const p = s.piece;
    if (!p) return;
    let overflow = false;
    for (let y = 0; y < p.mat.length; y++) {
      for (let x = 0; x < p.mat[y].length; x++) {
        if (!p.mat[y][x]) continue;
        const bx = p.x + x;
        const by = p.y + y;
        if (by < 0) {
          overflow = true;
        } else if (by < ROWS && bx >= 0 && bx < COLS) {
          s.board[by][bx] = p.col;
        }
      }
    }

    if (overflow) {
      s.done = true;
      api.fail("Empilement saturé !", { lines: s.linesCleared, score: s.score });
      return;
    }

    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (s.board[y].every(Boolean)) {
        emitRowBurst(s, y);
        s.board.splice(y, 1);
        s.board.unshift(new Array(COLS).fill(null));
        cleared += 1;
        y += 1;
      }
    }

    if (cleared > 0) {
      s.linesCleared += cleared;
      const pts = cleared * cleared * 80;
      s.score += pts;
      api.addScore(pts);
      api.saveDino(cleared);
      if (api && api.audio && api.audio.play) api.audio.play("coin");
      s.flashRowTimer = 0.2;
    } else {
      s.score += 10;
      api.addScore(10);
      if (api && api.audio && api.audio.play) api.audio.play("click");
    }

    // Mesure hauteur max de la pile
    let maxH = 0;
    for (let y = 0; y < ROWS; y++) {
      if (s.board[y].some(Boolean)) {
        maxH = ROWS - y;
        break;
      }
    }
    s.maxHeight = maxH;

    if (s.linesCleared >= s.targetLines && !s.done) {
      s.done = true;
      api.setProgress(1);
      api.win("6 lignes néon effacées !", {
        dinosSaved: s.linesCleared,
        perfect: maxH <= 10
      });
      return;
    }

    spawnPiece(s, api);
  }

  function tryMove(s, dx, dy) {
    const p = s.piece;
    if (!p) return false;
    if (!collides(s.board, p.mat, p.x + dx, p.y + dy)) {
      p.x += dx;
      p.y += dy;
      if (dx !== 0) s.lockTimer = 0;
      return true;
    }
    return false;
  }

  function tryRotate(s) {
    const p = s.piece;
    if (!p || p.id === "O") return false;
    const rot = rotateCW(p.mat);
    const kicks = [0, -1, 1, -2, 2];
    for (const k of kicks) {
      if (!collides(s.board, rot, p.x + k, p.y)) {
        p.mat = rot;
        p.x += k;
        s.lockTimer = 0;
        return true;
      }
    }
    return false;
  }

  function hardDrop(s, api) {
    const p = s.piece;
    if (!p) return;
    while (!collides(s.board, p.mat, p.x, p.y + 1)) {
      p.y += 1;
    }
    lockPiece(s, api);
  }

  function getGhostY(s) {
    const p = s.piece;
    if (!p) return 0;
    let gy = p.y;
    while (!collides(s.board, p.mat, p.x, gy + 1)) {
      gy += 1;
    }
    return gy;
  }

  window.DinoAlienGames.register("tetris_dino", {
    init(env) {
      const p = (env && env.params) || {};
      const board = [];
      for (let y = 0; y < ROWS; y++) board.push(new Array(COLS).fill(null));
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        cols: COLS,
        rows: ROWS,
        board,
        bag: [],
        next: null,
        piece: null,
        targetLines: Math.max(3, Math.floor(Number(p.targetLines) || 6)),
        fallSec: Math.max(0.25, Number(p.fallSec) || 0.52),
        linesCleared: 0,
        maxHeight: 0,
        fallTimer: 0,
        lockTimer: 0,
        dasTimer: 0,
        dasDir: 0,
        ptrDown: false,
        ptrAccX: 0,
        ptrAccY: 0,
        ptrMaxDist: 0,
        ptrDownTime: 0,
        ptrDidAction: false,
        flashRowTimer: 0,
        particles: [],
        score: 0,
        time: 0,
        done: false
      };
      state.next = nextShape(state);
      spawnPiece(state, { fail() {} });
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;

      s.time += dt;
      if (s.flashRowTimer > 0) s.flashRowTimer = Math.max(0, s.flashRowTimer - dt);
      const lay = getLayout(s);

      // Clavier
      if (input.justKeys.left) {
        tryMove(s, -1, 0);
        s.dasDir = -1;
        s.dasTimer = 0.18;
      } else if (input.justKeys.right) {
        tryMove(s, 1, 0);
        s.dasDir = 1;
        s.dasTimer = 0.18;
      } else if (input.keys.left && s.dasDir === -1) {
        s.dasTimer -= dt;
        if (s.dasTimer <= 0) {
          tryMove(s, -1, 0);
          s.dasTimer = 0.06;
        }
      } else if (input.keys.right && s.dasDir === 1) {
        s.dasTimer -= dt;
        if (s.dasTimer <= 0) {
          tryMove(s, 1, 0);
          s.dasTimer = 0.06;
        }
      } else {
        s.dasDir = 0;
      }

      if (input.justKeys.up) tryRotate(s);
      if (input.justKeys.action) {
        hardDrop(s, api);
        if (s.done) return;
      }

      // Swipes directs
      if (input.swipeLeft) tryMove(s, -1, 0);
      if (input.swipeRight) tryMove(s, 1, 0);
      if (input.swipeUp) tryRotate(s);
      if (input.swipeDown) {
        hardDrop(s, api);
        if (s.done) return;
      }

      // Pointeur tactile : glisser pour déplacer / chuter, tap court pour pivoter
      if (input.justDown) {
        s.ptrDown = true;
        s.ptrAccX = 0;
        s.ptrAccY = 0;
        s.ptrMaxDist = 0;
        s.ptrDownTime = 0;
        s.ptrDidAction = false;
      }
      if (s.ptrDown && input.down) {
        s.ptrDownTime += dt;
        const dx = input.dx || 0;
        const dy = input.dy || 0;
        s.ptrAccX += dx;
        s.ptrAccY += dy;
        s.ptrMaxDist += Math.hypot(dx, dy);

        const stepX = Math.max(16, lay.cell * 0.85);
        while (s.ptrAccX >= stepX) {
          tryMove(s, 1, 0);
          s.ptrAccX -= stepX;
          s.ptrDidAction = true;
        }
        while (s.ptrAccX <= -stepX) {
          tryMove(s, -1, 0);
          s.ptrAccX += stepX;
          s.ptrDidAction = true;
        }

        const stepY = Math.max(20, lay.cell * 1.05);
        if (s.ptrAccY >= stepY) {
          while (s.ptrAccY >= stepY) {
            if (!tryMove(s, 0, 1)) {
              lockPiece(s, api);
              if (s.done) return;
              break;
            }
            s.ptrAccY -= stepY;
          }
          s.ptrDidAction = true;
        }
      }
      if (s.ptrDown && (input.justUp || !input.down)) {
        if (!s.ptrDidAction && s.ptrMaxDist < 14 && s.ptrDownTime < 0.3) {
          tryRotate(s);
        }
        s.ptrDown = false;
      }

      // Gravité
      const softDrop = Boolean(input.keys.down);
      const speedMult = 1 - Math.min(0.35, (s.linesCleared / s.targetLines) * 0.3);
      const interval = softDrop ? 0.055 : Math.max(0.22, s.fallSec * speedMult);
      s.fallTimer += dt;
      if (s.fallTimer >= interval) {
        s.fallTimer = 0;
        if (!tryMove(s, 0, 1)) {
          s.lockTimer += interval;
          if (s.lockTimer >= 0.35 || softDrop) {
            lockPiece(s, api);
            if (s.done) return;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.linesCleared / s.targetLines));
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const c = lay.cell;

      ctx.fillStyle = "#060816";
      ctx.fillRect(0, 0, lay.W, lay.H);

      // Plateau
      ctx.fillStyle = "#0b1124";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 3;
      ctx.fillRect(lay.ox, lay.oy, lay.bw, lay.bh);
      ctx.strokeRect(lay.ox, lay.oy, lay.bw, lay.bh);

      ctx.strokeStyle = "rgba(192, 132, 252, 0.1)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < COLS; x++) {
        ctx.moveTo(lay.ox + x * c, lay.oy);
        ctx.lineTo(lay.ox + x * c, lay.oy + lay.bh);
      }
      for (let y = 1; y < ROWS; y++) {
        ctx.moveTo(lay.ox, lay.oy + y * c);
        ctx.lineTo(lay.ox + lay.bw, lay.oy + y * c);
      }
      ctx.stroke();

      // Blocs posés
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          const col = s.board[y][x];
          if (!col) continue;
          ctx.fillStyle = col;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.fillRect(lay.ox + x * c + 1, lay.oy + y * c + 1, c - 2, c - 2);
          ctx.strokeRect(lay.ox + x * c + 1, lay.oy + y * c + 1, c - 2, c - 2);
        }
      }

      // Fantôme + pièce active
      if (s.piece) {
        const gy = getGhostY(s);
        ctx.save();
        ctx.globalAlpha = 0.25;
        ctx.strokeStyle = s.piece.col;
        ctx.lineWidth = 2;
        for (let y = 0; y < s.piece.mat.length; y++) {
          for (let x = 0; x < s.piece.mat[y].length; x++) {
            if (!s.piece.mat[y][x]) continue;
            const by = gy + y;
            if (by >= 0) {
              ctx.strokeRect(lay.ox + (s.piece.x + x) * c + 2, lay.oy + by * c + 2, c - 4, c - 4);
            }
          }
        }
        ctx.restore();

        for (let y = 0; y < s.piece.mat.length; y++) {
          for (let x = 0; x < s.piece.mat[y].length; x++) {
            if (!s.piece.mat[y][x]) continue;
            const by = s.piece.y + y;
            if (by >= 0) {
              ctx.fillStyle = s.piece.col;
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.8;
              ctx.fillRect(lay.ox + (s.piece.x + x) * c + 1, lay.oy + by * c + 1, c - 2, c - 2);
              ctx.strokeRect(lay.ox + (s.piece.x + x) * c + 1, lay.oy + by * c + 1, c - 2, c - 2);
            }
          }
        }
      }

      // Aperçu pièce suivante
      if (s.next) {
        const nx = lay.ox + lay.bw + Math.max(10, c * 0.5);
        const ny = lay.oy + c * 1.4;
        const nc = Math.max(10, Math.floor(c * 0.65));
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "800 12px system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText("SUIVANT", nx, lay.oy + c * 0.8);
        for (let y = 0; y < s.next.mat.length; y++) {
          for (let x = 0; x < s.next.mat[y].length; x++) {
            if (!s.next.mat[y][x]) continue;
            ctx.fillStyle = s.next.col;
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1;
            ctx.fillRect(nx + x * nc, ny + y * nc, nc - 2, nc - 2);
            ctx.strokeRect(nx + x * nc, ny + y * nc, nc - 2, nc - 2);
          }
        }
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(lay.ox + pt.gx * c - 3, lay.oy + pt.gy * c - 3, 6, 6);
      }
      ctx.restore();

      // HUD
      const hudY = lay.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#e9d5ff";
      ctx.fillText(`🧱 Lignes ${s.linesCleared}/${s.targetLines}`, 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText(`Score ${s.score}`, lay.W - 18, hudY);
    }
  });
})();
