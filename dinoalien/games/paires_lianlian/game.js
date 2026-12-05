// Paires 3-Segments — LianLianKan Dino (games/paires_lianlian/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const SYMBOLS = [
    { id: 1, label: "DINO", ch: "D", bg: "#064e3b", fg: "#4ade80", border: "#86efac" },
    { id: 2, label: "ALIEN", ch: "A", bg: "#0c4a6e", fg: "#38bdf8", border: "#7dd3fc" },
    { id: 3, label: "STAR", ch: "★", bg: "#451a03", fg: "#facc15", border: "#fde047" },
    { id: 4, label: "GEM", ch: "◆", bg: "#500724", fg: "#f472b6", border: "#fbcfe8" },
    { id: 5, label: "VOLC", ch: "▲", bg: "#431407", fg: "#fb923c", border: "#fdba74" },
    { id: 6, label: "BOLT", ch: "⚡", bg: "#3b0764", fg: "#c084fc", border: "#e9d5ff" }
  ];

  function computeLayout(W, H, safeTop, gw, gh) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 24);
    const playTop = hudY + 32;
    const playBot = H - 30;
    const availW = Math.max(180, W - 24);
    const availH = Math.max(140, playBot - playTop);
    const cell = Math.max(26, Math.min(72, Math.floor(Math.min(availW / gw, availH / gh))));
    const boardW = cell * gw;
    const boardH = cell * gh;
    const ox = Math.round((W - boardW) * 0.5);
    const oy = Math.round(playTop + (availH - boardH) * 0.5);
    return { safeTop: top, hudY, cell, boardW, boardH, ox, oy };
  }

  function simplifyPath(pts) {
    if (pts.length <= 2) return pts;
    const out = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = out[out.length - 1];
      const b = pts[i];
      const c = pts[i + 1];
      if ((a[0] === b[0] && b[0] === c[0]) || (a[1] === b[1] && b[1] === c[1])) continue;
      out.push(b);
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  function findPath(data, gw, gh, srcIdx, dstIdx) {
    if (srcIdx === dstIdx || data[srcIdx] <= 0 || data[srcIdx] !== data[dstIdx]) return null;
    const sx = srcIdx % gw;
    const sy = Math.floor(srcIdx / gw);
    const bestTurns = new Int8Array(gw * gh * 4).fill(99);
    const queue = [];

    for (let d = 0; d < 4; d++) {
      const nx = sx + DIRS[d][0];
      const ny = sy + DIRS[d][1];
      if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) continue;
      const ni = ny * gw + nx;
      if (ni === dstIdx) return [[sx, sy], [nx, ny]];
      if (data[ni] === 0) {
        bestTurns[ni * 4 + d] = 0;
        queue.push({ x: nx, y: ny, dir: d, turns: 0, path: [[sx, sy], [nx, ny]] });
      }
    }

    let head = 0;
    let bestResult = null;
    let bestTurnsFound = 99;
    while (head < queue.length) {
      const cur = queue[head++];
      for (let d = 0; d < 4; d++) {
        if (d === (cur.dir ^ 1)) continue;
        const nTurns = cur.turns + (d === cur.dir ? 0 : 1);
        if (nTurns >= 3) continue;
        const nx = cur.x + DIRS[d][0];
        const ny = cur.y + DIRS[d][1];
        if (nx < 0 || nx >= gw || ny < 0 || ny >= gh) continue;
        const ni = ny * gw + nx;

        if (ni === dstIdx) {
          const cand = cur.path.concat([[nx, ny]]);
          if (!bestResult || nTurns < bestTurnsFound || (nTurns === bestTurnsFound && cand.length < bestResult.length)) {
            bestResult = cand;
            bestTurnsFound = nTurns;
          }
          continue;
        }

        if (data[ni] === 0) {
          const key = ni * 4 + d;
          if (nTurns < bestTurns[key]) {
            bestTurns[key] = nTurns;
            queue.push({ x: nx, y: ny, dir: d, turns: nTurns, path: cur.path.concat([[nx, ny]]) });
          }
        }
      }
    }
    return bestResult ? simplifyPath(bestResult) : null;
  }

  function findAnyValidPair(data, gw, gh) {
    const byType = new Map();
    for (let i = 0; i < data.length; i++) {
      const v = data[i];
      if (v <= 0) continue;
      if (!byType.has(v)) byType.set(v, []);
      byType.get(v).push(i);
    }
    for (const list of byType.values()) {
      for (let a = 0; a < list.length; a++) {
        for (let b = a + 1; b < list.length; b++) {
          const p = findPath(data, gw, gh, list[a], list[b]);
          if (p) return { a: list[a], b: list[b], path: p };
        }
      }
    }
    return null;
  }

  function shuffleRemaining(s) {
    const slots = [];
    const vals = [];
    for (let i = 0; i < s.data.length; i++) {
      if (s.data[i] > 0) {
        slots.push(i);
        vals.push(s.data[i]);
      }
    }
    if (vals.length < 2) return;
    for (let tries = 0; tries < 25; tries++) {
      for (let i = vals.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = vals[i]; vals[i] = vals[j]; vals[j] = tmp;
      }
      for (let k = 0; k < slots.length; k++) s.data[slots[k]] = vals[k];
      if (findAnyValidPair(s.data, s.gw, s.gh)) break;
    }
    s.selected = -1;
  }

  function buildBoard(cols, rows, pairTypes) {
    const gw = cols + 2;
    const gh = rows + 2;
    const data = new Array(gw * gh).fill(0);
    const totalPairs = Math.floor((cols * rows) / 2);
    const pool = [];
    for (let p = 0; p < totalPairs; p++) {
      const sym = (p % pairTypes) + 1;
      pool.push(sym, sym);
    }
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    let k = 0;
    for (let y = 1; y <= rows; y++) {
      for (let x = 1; x <= cols; x++) {
        data[y * gw + x] = pool[k++];
      }
    }
    return { gw, gh, data, totalPairs };
  }

  function selectTile(s, gx, gy, api) {
    if (s.finished) return;
    if (gx < 1 || gx >= s.gw - 1 || gy < 1 || gy >= s.gh - 1) return;
    const idx = gy * s.gw + gx;
    const val = s.data[idx];
    if (val <= 0) {
      s.selected = -1;
      return;
    }
    if (s.selected === -1) {
      s.selected = idx;
      if (api.audio && api.audio.playTick) api.audio.playTick();
      return;
    }
    if (s.selected === idx) {
      s.selected = -1;
      if (api.audio && api.audio.playTick) api.audio.playTick();
      return;
    }

    if (s.data[s.selected] === val) {
      const path = findPath(s.data, s.gw, s.gh, s.selected, idx);
      if (path) {
        const L = computeLayout(s.W, s.H, s.safeTop, s.gw, s.gh);
        const sym = SYMBOLS[val - 1];
        for (const ti of [s.selected, idx]) {
          const tx = L.ox + (ti % s.gw + 0.5) * L.cell;
          const ty = L.oy + (Math.floor(ti / s.gw) + 0.5) * L.cell;
          for (let k = 0; k < 8; k++) {
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 110;
            s.particles.push({ x: tx, y: ty, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, maxLife: 0.45, color: sym.fg });
          }
        }
        s.data[s.selected] = 0;
        s.data[idx] = 0;
        s.selected = -1;
        s.pairsCleared++;
        s.combo++;
        s.comboTimer = 3.5;
        const pts = 30 + Math.min(4, s.combo - 1) * 10;
        s.score += pts;
        if (api.addScore) api.addScore(pts);
        if (s.pairsCleared % 2 === 0) {
          s.dinosSaved++;
          if (api.saveDino) api.saveDino(1);
        }
        s.pathTrace = { pts: path, ttl: 0.42 };
        if (api.audio && api.audio.playCoin) api.audio.playCoin();
        api.setProgress(Math.min(1, s.pairsCleared / s.totalPairs));

        if (s.pairsCleared >= s.totalPairs) {
          s.finished = true;
          const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
          s.score += timeBonus;
          if (api.addScore) api.addScore(timeBonus);
          api.win("Plateau vidé en 3 segments !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: s.mistakes === 0
          });
          return;
        }
        if (!findAnyValidPair(s.data, s.gw, s.gh)) {
          shuffleRemaining(s);
          s.notice = "AUTO-MÉLANGE !";
          s.noticeTtl = 1.1;
        }
        return;
      } else {
        s.mistakes++;
        s.combo = 0;
        s.notice = "> 3 segments !";
        s.noticeTtl = 0.85;
        if (api.audio && api.audio.playFail) api.audio.playFail();
      }
    }
    s.selected = idx;
    if (api.audio && api.audio.playTick) api.audio.playTick();
  }

  window.DinoAlienGames.register("paires_lianlian", {
    init(env) {
      const p = env.params || {};
      const cols = Math.max(4, Math.min(8, Math.floor(Number(p.cols) || 6)));
      const rows = Math.max(4, Math.min(6, Math.floor(Number(p.rows) || 4)));
      const pairTypes = Math.max(4, Math.min(SYMBOLS.length, Math.floor(Number(p.pairTypes) || 6)));
      const board = buildBoard(cols, rows, pairTypes);
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        cols, rows,
        gw: board.gw,
        gh: board.gh,
        data: board.data,
        totalPairs: board.totalPairs,
        pairsCleared: 0,
        selected: -1,
        curX: 1,
        curY: 1,
        pathTrace: null,
        particles: [],
        combo: 0,
        comboTimer: 0,
        mistakes: 0,
        notice: "",
        noticeTtl: 0,
        score: 0,
        dinosSaved: 0,
        time: 0,
        finished: false
      };
      if (!findAnyValidPair(state.data, state.gw, state.gh)) shuffleRemaining(state);
      return state;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      s.safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      s.time += dt;

      if (s.comboTimer > 0) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) s.combo = 0;
      }
      if (s.pathTrace) {
        s.pathTrace.ttl -= dt;
        if (s.pathTrace.ttl <= 0) s.pathTrace = null;
      }
      if (s.noticeTtl > 0) {
        s.noticeTtl -= dt;
        if (s.noticeTtl <= 0) s.notice = "";
      }
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.finished) return;

      if (input.justKeys.left) s.curX = Math.max(1, s.curX - 1);
      if (input.justKeys.right) s.curX = Math.min(s.gw - 2, s.curX + 1);
      if (input.justKeys.up) s.curY = Math.max(1, s.curY - 1);
      if (input.justKeys.down) s.curY = Math.min(s.gh - 2, s.curY + 1);
      if (input.justKeys.action) {
        selectTile(s, s.curX, s.curY, api);
        return;
      }

      if (input.justDown) {
        const L = computeLayout(s.W, s.H, s.safeTop, s.gw, s.gh);
        const gx = Math.floor((input.x - L.ox) / L.cell);
        const gy = Math.floor((input.y - L.oy) / L.cell);
        if (gx >= 1 && gx < s.gw - 1 && gy >= 1 && gy < s.gh - 1) {
          s.curX = gx;
          s.curY = gy;
          selectTile(s, gx, gy, api);
        }
      }
    },
    draw(ctx, s) {
      const L = computeLayout(s.W, s.H, s.safeTop, s.gw, s.gh);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#160b24");
      g.addColorStop(1, "#090d1f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      // Couloir extérieur vide (pour chemins <=3 segments)
      ctx.strokeStyle = "rgba(236, 72, 153, 0.2)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(L.ox, L.oy, L.boardW, L.boardH);
      ctx.strokeStyle = "rgba(236, 72, 153, 0.35)";
      ctx.strokeRect(L.ox + L.cell, L.oy + L.cell, (s.gw - 2) * L.cell, (s.gh - 2) * L.cell);

      // Tuiles
      for (let y = 1; y < s.gh - 1; y++) {
        for (let x = 1; x < s.gw - 1; x++) {
          const i = y * s.gw + x;
          const v = s.data[i];
          const px = L.ox + x * L.cell;
          const py = L.oy + y * L.cell;
          if (v <= 0) {
            ctx.fillStyle = "rgba(30, 41, 59, 0.25)";
            ctx.fillRect(px + 3, py + 3, L.cell - 6, L.cell - 6);
            continue;
          }
          const sym = SYMBOLS[v - 1];
          const isSel = s.selected === i;
          ctx.save();
          ctx.beginPath();
          ctx.roundRect(px + 3, py + 3, L.cell - 6, L.cell - 6, 8);
          ctx.fillStyle = sym.bg;
          ctx.fill();
          ctx.lineWidth = isSel ? 3 : 1.6;
          ctx.strokeStyle = isSel ? "#fde047" : sym.border;
          if (isSel) {
            ctx.shadowColor = "#fde047";
            ctx.shadowBlur = 12;
          }
          ctx.stroke();

          const cx = px + L.cell * 0.5;
          const cy = py + L.cell * 0.5;
          if (v === 1 && window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawDino(ctx, cx - 1, cy + 2, { scale: Math.min(0.55, L.cell / 95), time: s.time + x });
          } else if (v === 2 && window.DinoAlienVisuals) {
            window.DinoAlienVisuals.drawAlienHero(ctx, cx, cy + 2, { scale: Math.min(0.55, L.cell / 95), time: s.time + y });
          } else {
            ctx.fillStyle = sym.fg;
            ctx.font = "900 " + Math.round(L.cell * 0.5) + "px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText(sym.ch, cx, cy + 1);
          }
          ctx.restore();
        }
      }

      // Curseur discret
      ctx.strokeStyle = "rgba(255, 255, 255, 0.38)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(L.ox + s.curX * L.cell + 1, L.oy + s.curY * L.cell + 1, L.cell - 2, L.cell - 2);
      ctx.setLineDash([]);

      // Éclair de liaison <=3 segments
      if (s.pathTrace && s.pathTrace.pts.length >= 2) {
        ctx.save();
        ctx.strokeStyle = "#38bdf8";
        ctx.shadowColor = "#ec4899";
        ctx.shadowBlur = 14;
        ctx.lineWidth = 5;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        s.pathTrace.pts.forEach(([gx, gy], idx) => {
          const cx = L.ox + (gx + 0.5) * L.cell;
          const cy = L.oy + (gy + 0.5) * L.cell;
          if (idx === 0) ctx.moveTo(cx, cy);
          else ctx.lineTo(cx, cy);
        });
        ctx.stroke();
        ctx.restore();
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#fbcfe8";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const comboTxt = s.combo > 1 ? "  •  COMBO ×" + s.combo : "";
      ctx.fillText("🀄 Paires " + s.pairsCleared + "/" + s.totalPairs + comboTxt, 20, L.hudY);

      if (s.notice) {
        ctx.fillStyle = "#fde047";
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.notice, s.W * 0.5, s.H - 16);
      }
    }
  });
})();
