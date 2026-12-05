// Glisse Rangées — Totems Dinos (games/glisse_rangees/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 480;
  const VH = 440;
  const N = 6;
  const CELL = 60;
  const BOARD = N * CELL;
  const OX = (VW - BOARD) * 0.5;
  const OY = 48;

  const SYMBOLS = [
    { fill: "#0ea5e9", light: "#7dd3fc", icon: "🥚", name: "Œuf" },
    { fill: "#22c55e", light: "#86efac", icon: "🦖", name: "Dino" },
    { fill: "#a855f7", light: "#e9d5ff", icon: "🛸", name: "Ovni" },
    { fill: "#f43f5e", light: "#fda4af", icon: "🔥", name: "Lave" },
    { fill: "#eab308", light: "#fef08a", icon: "⭐", name: "Astre" }
  ];

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getTransform(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 40;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function buildInitialBoard() {
    const grid = Array.from({ length: N }, () => Array(N).fill(0));
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        let v = Math.floor(Math.random() * SYMBOLS.length);
        let guard = 0;
        while (guard++ < 15) {
          const badH = c >= 2 && grid[r][c - 1] === v && grid[r][c - 2] === v;
          const badV = r >= 2 && grid[r - 1][c] === v && grid[r - 2][c] === v;
          if (!badH && !badV) break;
          v = (v + 1) % SYMBOLS.length;
        }
        grid[r][c] = v;
      }
    }
    return grid;
  }

  function findMatches(grid) {
    const matched = Array.from({ length: N }, () => Array(N).fill(false));
    let count = 0;
    // Lignes
    for (let r = 0; r < N; r++) {
      let run = 1;
      for (let c = 1; c <= N; c++) {
        if (c < N && grid[r][c] >= 0 && grid[r][c] === grid[r][c - 1]) {
          run++;
        } else {
          if (run >= 3 && grid[r][c - 1] >= 0) {
            for (let k = c - run; k < c; k++) {
              if (!matched[r][k]) { matched[r][k] = true; count++; }
            }
          }
          run = 1;
        }
      }
    }
    // Colonnes
    for (let c = 0; c < N; c++) {
      let run = 1;
      for (let r = 1; r <= N; r++) {
        if (r < N && grid[r][c] >= 0 && grid[r][c] === grid[r - 1][c]) {
          run++;
        } else {
          if (run >= 3 && grid[r - 1][c] >= 0) {
            for (let k = r - run; k < r; k++) {
              if (!matched[k][c]) { matched[k][c] = true; count++; }
            }
          }
          run = 1;
        }
      }
    }
    return { matched, count };
  }

  function playTone(api, freq, dur) {
    if (!api || !api.audio) return;
    if (api.audio.playNote) api.audio.playNote(freq, dur || 0.1, "sine");
    else if (api.audio.beep) api.audio.beep(freq, dur || 0.1);
  }

  function resolveMatches(s, api) {
    const { matched, count } = findMatches(s.grid);
    if (count === 0) {
      s.combo = 0;
      return false;
    }

    s.combo += 1;
    const prevSaved = Math.floor(s.cleared / 5);
    s.cleared += count;
    const newSaved = Math.floor(s.cleared / 5);
    if (newSaved > prevSaved && api && api.saveDino) {
      api.saveDino(newSaved - prevSaved);
    }

    const pts = count * 15 * s.combo;
    s.score += pts;
    if (api && api.addScore) api.addScore(pts);
    playTone(api, 360 + Math.min(8, s.combo) * 65, 0.13);

    let sumX = 0, sumY = 0;
    for (let r = 0; r < N; r++) {
      for (let c = 0; c < N; c++) {
        if (!matched[r][c]) continue;
        const col = SYMBOLS[s.grid[r][c]] || SYMBOLS[0];
        const cx = OX + (c + 0.5) * CELL;
        const cy = OY + (r + 0.5) * CELL;
        sumX += cx;
        sumY += cy;
        for (let k = 0; k < 5; k++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 45 + Math.random() * 115;
          s.particles.push({
            x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
            life: 0.45, maxLife: 0.45, color: col.light
          });
        }
        s.grid[r][c] = -1;
      }
    }
    s.floats.push({
      x: sumX / count,
      y: sumY / count,
      text: s.combo > 1 ? `×${s.combo} +${pts}` : `+${pts}`,
      color: s.combo > 1 ? "#fde047" : "#4ade80",
      life: 0.9
    });

    // Gravité vers le bas + remplacement en haut
    for (let c = 0; c < N; c++) {
      let writeR = N - 1;
      for (let r = N - 1; r >= 0; r--) {
        if (s.grid[r][c] >= 0) {
          if (writeR !== r) {
            s.grid[writeR][c] = s.grid[r][c];
            s.yOff[writeR][c] = (r - writeR) * CELL;
            s.grid[r][c] = -1;
          }
          writeR--;
        }
      }
      let spawnIdx = 0;
      for (let r = writeR; r >= 0; r--) {
        s.grid[r][c] = Math.floor(Math.random() * SYMBOLS.length);
        s.yOff[r][c] = -(spawnIdx + 1) * CELL * 0.9;
        spawnIdx++;
      }
    }

    s.cascadeTimer = 0.22;

    if (s.cleared >= s.targetTiles && !s.done) {
      if (api && api.setProgress) api.setProgress(1);
      s.done = true;
      const bonus = Math.round(Math.max(0, (api && api.remaining) || 0) * 8);
      if (api && api.addScore) api.addScore(bonus);
      if (api && api.win) {
        api.win(`${s.cleared} symboles dinos éclatés !`, {
          dinosSaved: Math.max(1, Math.floor(s.cleared / 5)),
          perfect: s.moves <= 14
        });
      }
    }
    return true;
  }

  function shiftLine(s, isVert, index, steps, api) {
    const st = ((steps % N) + N) % N;
    if (st === 0 || s.done) return false;
    if (isVert) {
      const col = Array.from({ length: N }, (_, r) => s.grid[r][index]);
      for (let r = 0; r < N; r++) {
        s.grid[(r + st) % N][index] = col[r];
      }
    } else {
      const row = Array.from({ length: N }, (_, c) => s.grid[index][c]);
      for (let c = 0; c < N; c++) {
        s.grid[index][(c + st) % N] = row[c];
      }
    }
    s.moves += 1;
    s.combo = 0;
    playTone(api, 260, 0.06);
    resolveMatches(s, api);
    return true;
  }

  window.DinoAlienGames.register("glisse_rangees", {
    init(env) {
      const p = (env && env.params) || {};
      const targetTiles = Math.max(12, Math.floor(Number(p.targetTiles) || 30));
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        N,
        grid: buildInitialBoard(),
        yOff: Array.from({ length: N }, () => Array(N).fill(0)),
        targetTiles,
        cleared: 0,
        score: 0,
        moves: 0,
        combo: 0,
        cascadeTimer: 0,
        cursor: { c: 2, r: 2 },
        drag: { active: false, c: 0, r: 0, startX: 0, startY: 0, dx: 0, dy: 0, locked: null },
        particles: [],
        floats: [],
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
      if (s.done) return;
      s.time += dt;

      const tr = getTransform(s, api);
      const px = (input.x - tr.ox) / tr.scale;
      const py = (input.y - tr.oy) / tr.scale;

      // Cascade automatique après gravité
      if (s.cascadeTimer > 0) {
        s.cascadeTimer -= dt;
        if (s.cascadeTimer <= 0) {
          resolveMatches(s, api);
          if (s.done) return;
        }
      }

      // Animation de chute
      const k = Math.exp(-16 * dt);
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          if (Math.abs(s.yOff[r][c]) > 0.5) s.yOff[r][c] *= k;
          else s.yOff[r][c] = 0;
        }
      }

      // Contrôle pointeur : glisser rangée ou colonne en boucle torique
      if (input.justDown && s.cascadeTimer <= 0) {
        const gc = Math.floor((px - OX) / CELL);
        const gr = Math.floor((py - OY) / CELL);
        if (gc >= 0 && gc < N && gr >= 0 && gr < N) {
          s.cursor.c = gc;
          s.cursor.r = gr;
          s.drag.active = true;
          s.drag.c = gc;
          s.drag.r = gr;
          s.drag.startX = px;
          s.drag.startY = py;
          s.drag.dx = 0;
          s.drag.dy = 0;
          s.drag.locked = null;
        }
      }

      if (s.drag.active && input.down) {
        s.drag.dx = px - s.drag.startX;
        s.drag.dy = py - s.drag.startY;
        if (!s.drag.locked && (Math.abs(s.drag.dx) > 8 || Math.abs(s.drag.dy) > 8)) {
          s.drag.locked = Math.abs(s.drag.dy) > Math.abs(s.drag.dx) ? "v" : "h";
        }
      }

      if (s.drag.active && (input.justUp || !input.down)) {
        const isVert = s.drag.locked === "v" || (!s.drag.locked && Math.abs(s.drag.dy) > Math.abs(s.drag.dx));
        const delta = isVert ? s.drag.dy : s.drag.dx;
        const steps = Math.round(delta / CELL);
        const idx = isVert ? s.drag.c : s.drag.r;
        s.drag.active = false;
        s.drag.locked = null;
        if (steps !== 0) {
          shiftLine(s, isVert, idx, steps, api);
          if (s.done) return;
        }
      }

      // Bonus clavier : Flèches pour déplacer le curseur, Espace + Flèches pour glisser la ligne/colonne
      if (s.cascadeTimer <= 0 && !s.drag.active && input.justKeys) {
        const shiftMode = Boolean(input.keys && input.keys.action);
        let dx = 0, dy = 0;
        if (input.justKeys.left) dx = -1;
        else if (input.justKeys.right) dx = 1;
        else if (input.justKeys.up) dy = -1;
        else if (input.justKeys.down) dy = 1;
        if (dx !== 0 || dy !== 0) {
          if (shiftMode) {
            if (dx !== 0) shiftLine(s, false, s.cursor.r, dx, api);
            else shiftLine(s, true, s.cursor.c, dy, api);
            if (s.done) return;
          }
          s.cursor.c = (s.cursor.c + dx + N) % N;
          s.cursor.r = (s.cursor.r + dy + N) % N;
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.floats.length - 1; i >= 0; i--) {
        s.floats[i].y -= 28 * dt;
        s.floats[i].life -= dt;
        if (s.floats[i].life <= 0) s.floats.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.cleared / s.targetTiles));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 25, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#0c221d");
      bg.addColorStop(1, "#040812");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Cadre du plateau
      ctx.fillStyle = "#081221";
      ctx.strokeStyle = "#38d6ff";
      ctx.lineWidth = 2;
      rrect(ctx, OX - 8, OY - 8, BOARD + 16, BOARD + 16, 12);
      ctx.fill();
      ctx.stroke();

      // Damier de fond
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? "#0e1d33" : "#12243f";
          ctx.fillRect(OX + c * CELL + 1, OY + r * CELL + 1, CELL - 2, CELL - 2);
        }
      }

      // Bande active lors du glissement
      if (s.drag.active) {
        const isVert = s.drag.locked === "v" || (!s.drag.locked && Math.abs(s.drag.dy) > Math.abs(s.drag.dx));
        ctx.fillStyle = "rgba(74, 222, 128, 0.16)";
        if (isVert) ctx.fillRect(OX + s.drag.c * CELL, OY, CELL, BOARD);
        else ctx.fillRect(OX, OY + s.drag.r * CELL, BOARD, CELL);
      }

      // Zone clippée pour le défilement torique fluide
      ctx.save();
      rrect(ctx, OX, OY, BOARD, BOARD, 8);
      ctx.clip();

      const drawTile = (px, py, symIdx) => {
        const sym = SYMBOLS[symIdx];
        if (!sym) return;
        const pad = 4;
        const x = px + pad, y = py + pad, w = CELL - pad * 2;
        ctx.fillStyle = sym.fill;
        ctx.strokeStyle = sym.light;
        ctx.lineWidth = 2;
        rrect(ctx, x, y, w, w, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255,255,255,0.22)";
        rrect(ctx, x + 4, y + 4, w - 8, w * 0.34, 5);
        ctx.fill();

        ctx.font = "26px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(sym.icon, px + CELL * 0.5, py + CELL * 0.5 + 2);
      };

      const isVertDrag = s.drag.active && (s.drag.locked === "v" || (!s.drag.locked && Math.abs(s.drag.dy) > Math.abs(s.drag.dx)));
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const val = s.grid[r][c];
          if (val < 0) continue;
          let ox = 0, oy = s.yOff[r][c];
          if (s.drag.active) {
            if (isVertDrag && c === s.drag.c) oy += s.drag.dy;
            else if (!isVertDrag && r === s.drag.r) ox += s.drag.dx;
          }
          if (ox !== 0) {
            const rx = ((c * CELL + ox) % BOARD + BOARD) % BOARD;
            drawTile(OX + rx, OY + r * CELL + oy, val);
            if (rx > BOARD - CELL) drawTile(OX + rx - BOARD, OY + r * CELL + oy, val);
          } else if (oy !== 0 && s.drag.active && isVertDrag && c === s.drag.c) {
            const ry = ((r * CELL + oy) % BOARD + BOARD) % BOARD;
            drawTile(OX + c * CELL, OY + ry, val);
            if (ry > BOARD - CELL) drawTile(OX + c * CELL, OY + ry - BOARD, val);
          } else {
            drawTile(OX + c * CELL + ox, OY + r * CELL + oy, val);
          }
        }
      }
      ctx.restore();

      // Curseur
      ctx.strokeStyle = "rgba(253, 224, 71, 0.75)";
      ctx.lineWidth = 2;
      rrect(ctx, OX + s.cursor.c * CELL + 2, OY + s.cursor.r * CELL + 2, CELL - 4, CELL - 4, 8);
      ctx.stroke();

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of s.floats) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#94a3b8";
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Glisse une rangée ou colonne en boucle pour aligner ≥ 3 symboles", VW * 0.5, OY + BOARD + 22);

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#86efac";
      ctx.fillText(`🦎 Tuiles ${s.cleared}/${s.targetTiles}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#bae6fd";
      ctx.fillText(`Glisses ${s.moves}`, s.W - 18, tr.hudY);
    }
  });
})();
