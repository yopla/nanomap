// Taquin Fossile — Fresque Dino-Alien (games/taquin_fossile/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 44;
    const availW = Math.max(200, (s.W || 600) - 32);
    const availH = Math.max(200, (s.H || 600) - topY - 30);
    const boardPx = Math.min(availW, availH, 420);
    const cell = boardPx / s.N;
    const ox = ((s.W || 600) - boardPx) * 0.5;
    const oy = topY + (availH - boardPx) * 0.5;
    return { safeTop, hudY: Math.round(safeTop + 20), boardPx, cell, ox, oy };
  }

  function isSolved(tiles) {
    for (let i = 0; i < tiles.length; i++) {
      if (tiles[i] !== i) return false;
    }
    return true;
  }

  function countCorrect(tiles) {
    let ok = 0;
    for (let i = 0; i < tiles.length - 1; i++) {
      if (tiles[i] === i) ok++;
    }
    return ok;
  }

  function shuffleBoard(N, steps) {
    const total = N * N;
    const tiles = Array.from({ length: total }, (_, i) => i);
    let hole = total - 1;
    let prevHole = -1;
    for (let i = 0; i < steps; i++) {
      const hr = Math.floor(hole / N);
      const hc = hole % N;
      const neigh = [];
      if (hr > 0) neigh.push(hole - N);
      if (hr < N - 1) neigh.push(hole + N);
      if (hc > 0) neigh.push(hole - 1);
      if (hc < N - 1) neigh.push(hole + 1);
      const filtered = neigh.filter((idx) => idx !== prevHole);
      const pick = filtered[Math.floor(Math.random() * filtered.length)];
      tiles[hole] = tiles[pick];
      tiles[pick] = total - 1;
      prevHole = hole;
      hole = pick;
    }
    if (isSolved(tiles)) {
      // Éviter un état déjà résolu
      const pick = hole >= N ? hole - N : hole + N;
      tiles[hole] = tiles[pick];
      tiles[pick] = total - 1;
    }
    return tiles;
  }

  function playTone(api, freq, dur) {
    const a = api && api.audio;
    if (!a) return;
    if (typeof a.playNote === "function") a.playNote(freq, dur || 0.08, "triangle");
    else if (typeof a.beep === "function") a.beep(freq, dur || 0.08);
  }

  function drawArtworkSlice(ctx, tileId, boardPx, dx, dy, cell, N) {
    const srcR = Math.floor(tileId / N);
    const srcC = tileId % N;
    ctx.save();
    ctx.beginPath();
    ctx.rect(dx + 2, dy + 2, cell - 4, cell - 4);
    ctx.clip();

    // Translation pour dessiner la portion exacte de la fresque
    ctx.translate(dx - srcC * cell, dy - srcR * cell);

    // Fond ciel cosmique
    const grad = ctx.createLinearGradient(0, 0, boardPx, boardPx);
    grad.addColorStop(0, "#0f172a");
    grad.addColorStop(0.55, "#1e1b4b");
    grad.addColorStop(1, "#3b0764");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, boardPx, boardPx);

    // Anneau / planète en haut à gauche
    ctx.fillStyle = "#f472b6";
    ctx.beginPath();
    ctx.arc(boardPx * 0.22, boardPx * 0.22, boardPx * 0.11, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = Math.max(2, boardPx * 0.015);
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.22, boardPx * 0.22, boardPx * 0.18, boardPx * 0.05, -0.35, 0, Math.PI * 2);
    ctx.stroke();

    // Soucoupe & faisceau en haut à droite
    ctx.fillStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.moveTo(boardPx * 0.78, boardPx * 0.24);
    ctx.lineTo(boardPx * 0.64, boardPx * 0.62);
    ctx.lineTo(boardPx * 0.92, boardPx * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.78, boardPx * 0.22, boardPx * 0.13, boardPx * 0.045, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#a5f3fc";
    ctx.beginPath();
    ctx.arc(boardPx * 0.78, boardPx * 0.19, boardPx * 0.06, Math.PI, 0);
    ctx.fill();

    // Sol volcanique & cristaux en bas
    ctx.fillStyle = "#312e81";
    ctx.fillRect(0, boardPx * 0.74, boardPx, boardPx * 0.26);
    ctx.fillStyle = "#22d3ee";
    ctx.beginPath();
    ctx.moveTo(boardPx * 0.12, boardPx * 0.78);
    ctx.lineTo(boardPx * 0.18, boardPx * 0.62);
    ctx.lineTo(boardPx * 0.25, boardPx * 0.78);
    ctx.closePath();
    ctx.fill();

    // Dino-Alien héros au centre
    // Queue & corps vert néon
    ctx.fillStyle = "#4ade80";
    ctx.strokeStyle = "#064e3b";
    ctx.lineWidth = Math.max(2, boardPx * 0.012);
    ctx.beginPath();
    ctx.moveTo(boardPx * 0.28, boardPx * 0.68);
    ctx.quadraticCurveTo(boardPx * 0.15, boardPx * 0.62, boardPx * 0.22, boardPx * 0.52);
    ctx.lineTo(boardPx * 0.42, boardPx * 0.56);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(boardPx * 0.48, boardPx * 0.62, boardPx * 0.17, boardPx * 0.19, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Ventre doré
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.51, boardPx * 0.64, boardPx * 0.09, boardPx * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tête Dino + antenne alien
    ctx.fillStyle = "#4ade80";
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.52, boardPx * 0.39, boardPx * 0.16, boardPx * 0.13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Crête dorsale magenta
    ctx.fillStyle = "#f472b6";
    for (let i = 0; i < 3; i++) {
      const sy = boardPx * (0.38 + i * 0.09);
      const sx = boardPx * (0.36 - i * 0.02);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - boardPx * 0.07, sy - boardPx * 0.03);
      ctx.lineTo(sx, sy + boardPx * 0.05);
      ctx.closePath();
      ctx.fill();
    }

    // Antenne lumineuse
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = Math.max(2, boardPx * 0.012);
    ctx.beginPath();
    ctx.moveTo(boardPx * 0.50, boardPx * 0.27);
    ctx.lineTo(boardPx * 0.48, boardPx * 0.16);
    ctx.stroke();
    ctx.fillStyle = "#fde047";
    ctx.beginPath();
    ctx.arc(boardPx * 0.48, boardPx * 0.15, boardPx * 0.032, 0, Math.PI * 2);
    ctx.fill();

    // Grands yeux alien
    ctx.fillStyle = "#0f172a";
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.57, boardPx * 0.37, boardPx * 0.04, boardPx * 0.055, 0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.arc(boardPx * 0.58, boardPx * 0.355, boardPx * 0.015, 0, Math.PI * 2);
    ctx.fill();

    // Œuf brillant en bas à droite
    ctx.fillStyle = "#facc15";
    ctx.strokeStyle = "#f97316";
    ctx.beginPath();
    ctx.ellipse(boardPx * 0.80, boardPx * 0.82, boardPx * 0.07, boardPx * 0.095, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function trySlide(s, idx, api) {
    if (s.done) return false;
    const N = s.N;
    const hole = s.tiles.indexOf(N * N - 1);
    const hr = Math.floor(hole / N), hc = hole % N;
    const tr = Math.floor(idx / N), tc = idx % N;
    if (Math.abs(hr - tr) + Math.abs(hc - tc) !== 1) return false;

    const movedId = s.tiles[idx];
    s.tiles[hole] = movedId;
    s.tiles[idx] = N * N - 1;
    s.moves += 1;
    s.anim = { tileId: movedId, fromR: tr, fromC: tc, toR: hr, toC: hc, t: 0, dur: 0.1 };
    playTone(api, 340 + countCorrect(s.tiles) * 35, 0.07);
    if (api && api.addScore) api.addScore(5);

    if (isSolved(s.tiles) && !s.done) {
      s.done = true;
      const fastBonus = Math.max(40, Math.round((api && api.remaining ? api.remaining : 15) * 4));
      s.score += 140 + fastBonus;
      if (api && api.addScore) api.addScore(140 + fastBonus);
      if (api && api.saveDino) api.saveDino(3);
      if (api && api.setProgress) api.setProgress(1);
      if (api && api.win) {
        api.win("Fresque Dino-Alien reconstituée !", {
          dinosSaved: 3,
          perfect: s.moves <= 36,
          stars: s.moves <= 30 ? 10 : 8
        });
      }
    }
    return true;
  }

  window.DinoAlienGames.register("taquin_fossile", {
    init(env) {
      const p = (env && env.params) || {};
      const N = Math.max(3, Math.min(4, Math.floor(Number(p.size) || 3)));
      const shuffleMoves = Math.max(16, Math.floor(Number(p.shuffleMoves) || 32));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        N,
        tiles: shuffleBoard(N, shuffleMoves),
        moves: 0,
        score: 0,
        anim: null,
        dragIdx: -1,
        dragX: 0,
        dragY: 0,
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
      if (s.anim) {
        s.anim.t += dt;
        if (s.anim.t >= s.anim.dur) s.anim = null;
      }

      const correct = countCorrect(s.tiles);
      if (api && api.setProgress) {
        api.setProgress(s.done ? 1 : correct / (s.N * s.N - 1));
      }
      if (s.done) return;

      const lay = getLayout(s);
      const c = Math.floor((input.x - lay.ox) / lay.cell);
      const r = Math.floor((input.y - lay.oy) / lay.cell);
      const inside = r >= 0 && r < s.N && c >= 0 && c < s.N;

      if (input.justDown && inside) {
        const idx = r * s.N + c;
        if (trySlide(s, idx, api)) {
          s.dragIdx = -1;
          return;
        }
        s.dragIdx = idx;
        s.dragX = input.x;
        s.dragY = input.y;
      }

      if (input.down && s.dragIdx >= 0) {
        if (Math.hypot(input.x - s.dragX, input.y - s.dragY) > lay.cell * 0.25) {
          trySlide(s, s.dragIdx, api);
          s.dragIdx = -1;
        }
      }
      if (input.justUp) s.dragIdx = -1;

      // Clavier : les flèches poussent la tuile voisine vers le trou
      const jk = input.justKeys || {};
      const hole = s.tiles.indexOf(s.N * s.N - 1);
      const hr = Math.floor(hole / s.N), hc = hole % s.N;
      if (jk.left && hc < s.N - 1) trySlide(s, hole + 1, api);
      else if (jk.right && hc > 0) trySlide(s, hole - 1, api);
      else if (jk.up && hr < s.N - 1) trySlide(s, hole + s.N, api);
      else if (jk.down && hr > 0) trySlide(s, hole - s.N, api);
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.7);
      bg.addColorStop(0, "#172554");
      bg.addColorStop(1, "#060919");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.fillStyle = "#090d1e";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.fillRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);
      ctx.strokeRect(lay.ox - 6, lay.oy - 6, lay.boardPx + 12, lay.boardPx + 12);

      const N = s.N;
      const holeVal = N * N - 1;
      for (let i = 0; i < s.tiles.length; i++) {
        const id = s.tiles[i];
        const r = Math.floor(i / N);
        const c = i % N;
        let dx = lay.ox + c * lay.cell;
        let dy = lay.oy + r * lay.cell;

        if (id === holeVal) {
          ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
          ctx.fillRect(dx + 3, dy + 3, lay.cell - 6, lay.cell - 6);
          ctx.strokeStyle = "rgba(56, 189, 248, 0.3)";
          ctx.lineWidth = 1.5;
          ctx.strokeRect(dx + 4, dy + 4, lay.cell - 8, lay.cell - 8);
          continue;
        }

        if (s.anim && s.anim.tileId === id) {
          const p = Math.min(1, s.anim.t / s.anim.dur);
          dx = lay.ox + (s.anim.fromC + (s.anim.toC - s.anim.fromC) * p) * lay.cell;
          dy = lay.oy + (s.anim.fromR + (s.anim.toR - s.anim.fromR) * p) * lay.cell;
        }

        drawArtworkSlice(ctx, id, lay.boardPx, dx, dy, lay.cell, N);

        ctx.strokeStyle = id === i ? "#4ade80" : "#7dd3fc";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(dx + 2, dy + 2, lay.cell - 4, lay.cell - 4);

        // Petit numéro repère
        ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
        ctx.fillRect(dx + 5, dy + 5, 20, 20);
        ctx.fillStyle = id === i ? "#4ade80" : "#e2e8f0";
        ctx.font = "900 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(id + 1), dx + 15, dy + 15);
      }

      ctx.fillStyle = "#bae6fd";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("🦕 Dalles " + countCorrect(s.tiles) + "/" + (N * N - 1), 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText("Coups: " + s.moves, s.W - 18, lay.hudY);
    }
  });
})();
