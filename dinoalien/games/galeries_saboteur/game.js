// Galeries Saboteur — Filon Doré (games/galeries_saboteur/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 520;
  const VH = 440;
  const COLS = 7;
  const ROWS = 5;
  const CELL = 56;
  const OX = (VW - COLS * CELL) * 0.5;
  const OY = 20;

  const E = 1, N = 2, W = 4, S = 8;
  const DIRS = [
    { bit: E, opp: W, dc: 1, dr: 0 },
    { bit: N, opp: S, dc: 0, dr: -1 },
    { bit: W, opp: E, dc: -1, dr: 0 },
    { bit: S, opp: N, dc: 0, dr: 1 }
  ];

  const SHAPES = [N | S, E | W, N | E, E | S, N | E | S, E | S | W, N | E | S | W];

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

  function rotateMask(mask, times) {
    let m = mask;
    const n = times || 1;
    for (let t = 0; t < n; t++) {
      m = ((m & N) ? E : 0) | ((m & E) ? S : 0) | ((m & S) ? W : 0) | ((m & W) ? N : 0);
    }
    return m;
  }

  function drawCard() {
    const base = SHAPES[Math.floor(Math.random() * SHAPES.length)];
    return { mask: rotateMask(base, Math.floor(Math.random() * 4)) };
  }

  function pathExistsIgnoreTunnels(board, goalRow) {
    const seen = new Set(["0,2"]);
    const q = [[0, 2]];
    while (q.length > 0) {
      const [c, r] = q.shift();
      if (c === COLS - 1 && r === goalRow) return true;
      for (const d of DIRS) {
        const nc = c + d.dc;
        const nr = r + d.dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const k = nc + "," + nr;
        if (seen.has(k)) continue;
        if (board[nr][nc].type === "rock") continue;
        seen.add(k);
        q.push([nc, nr]);
      }
    }
    return false;
  }

  function recomputeConnected(s) {
    const conn = new Set(["0,2"]);
    const q = [[0, 2]];
    let reachedGoal = false;
    while (q.length > 0) {
      const [c, r] = q.shift();
      const cur = s.board[r][c];
      for (const d of DIRS) {
        if (!(cur.mask & d.bit)) continue;
        const nc = c + d.dc;
        const nr = r + d.dr;
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const nb = s.board[nr][nc];
        const k = nc + "," + nr;
        if ((nb.type === "tile" || nb.type === "start" || nb.type === "goal") && (nb.mask & d.opp) && !conn.has(k)) {
          conn.add(k);
          if (nb.type === "goal") reachedGoal = true;
          else q.push([nc, nr]);
        }
      }
    }
    s.connected = conn;
    return reachedGoal;
  }

  function canPlaceAt(s, c, r, mask) {
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) return false;
    if (s.board[r][c].type !== "empty") return false;
    let touchesConn = false;
    for (const d of DIRS) {
      const nc = c + d.dc;
      const nr = r + d.dr;
      if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
      const nb = s.board[nr][nc];
      if (nb.type === "tile" || nb.type === "start") {
        const myOpen = Boolean(mask & d.bit);
        const nbOpen = Boolean(nb.mask & d.opp);
        if (myOpen !== nbOpen) return false;
        if (myOpen && s.connected.has(nc + "," + nr)) touchesConn = true;
      }
    }
    return touchesConn;
  }

  function calcProgress(s) {
    let minD = COLS + ROWS;
    for (const k of s.connected) {
      const parts = k.split(",");
      const c = Number(parts[0]);
      const r = Number(parts[1]);
      const d = Math.abs(COLS - 1 - c) + Math.abs(s.goalRow - r);
      if (d < minD) minD = d;
    }
    const startD = (COLS - 1) + Math.abs(s.goalRow - 2);
    return Math.max(0, Math.min(0.95, 1 - minD / Math.max(1, startD)));
  }

  function playTone(api, freq, dur) {
    if (!api || !api.audio) return;
    if (api.audio.playNote) api.audio.playNote(freq, dur || 0.1, "triangle");
    else if (api.audio.beep) api.audio.beep(freq, dur || 0.1);
  }

  function getHandCardRect(i) {
    return { x: 42 + i * 96, y: 332, w: 80, h: 80 };
  }

  function getRotateBtnRect() {
    return { x: 342, y: 334, w: 136, h: 36 };
  }

  function getDiscardBtnRect() {
    return { x: 342, y: 378, w: 136, h: 36 };
  }

  function hitRect(px, py, rect) {
    return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
  }

  function rotateSelected(s, api) {
    const card = s.hand[s.selectedIdx];
    if (!card) return;
    card.mask = rotateMask(card.mask, 1);
    playTone(api, 440, 0.05);
  }

  function discardSelected(s, api) {
    if (s.done || s.cardsUsed >= s.maxCards) return;
    s.cardsUsed += 1;
    s.discards += 1;
    s.hand[s.selectedIdx] = drawCard();
    s.floats.push({ x: 410, y: 324, text: "Défaussée", color: "#fbbf24", life: 0.7 });
    playTone(api, 240, 0.08);
    if (s.cardsUsed >= s.maxCards && !s.done) {
      s.done = true;
      if (api && api.fail) api.fail("Budget de 20 cartes épuisé !", { dinosSaved: 0 });
    }
  }

  function placeCardAt(s, c, r, api) {
    if (s.done) return false;
    const card = s.hand[s.selectedIdx];
    if (!card || !canPlaceAt(s, c, r, card.mask)) return false;

    s.board[r][c] = { type: "tile", mask: card.mask };
    s.cardsUsed += 1;
    s.score += 35;
    if (api && api.addScore) api.addScore(35);
    playTone(api, 520, 0.1);

    const cx = OX + (c + 0.5) * CELL;
    const cy = OY + (r + 0.5) * CELL;
    for (let k = 0; k < 6; k++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 35 + Math.random() * 90;
      s.particles.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, maxLife: 0.4, color: "#38d6ff" });
    }

    const wonNow = recomputeConnected(s);
    if (wonNow) {
      if (api && api.setProgress) api.setProgress(1);
      s.done = true;
      const bonus = 220 + (s.maxCards - s.cardsUsed) * 20;
      s.score += bonus;
      if (api && api.addScore) api.addScore(bonus);
      if (api && api.saveDino) api.saveDino(3);
      if (api && api.win) {
        api.win(`Filon doré relié en ${s.cardsUsed} cartes !`, {
          dinosSaved: 3,
          perfect: s.cardsUsed <= 10
        });
      }
      return true;
    }

    if (s.cardsUsed >= s.maxCards) {
      s.done = true;
      if (api && api.fail) api.fail("Budget de 20 cartes épuisé !", { dinosSaved: 0 });
      return true;
    }

    s.hand[s.selectedIdx] = drawCard();
    return true;
  }

  function drawTunnel(ctx, cx, cy, sz, mask, lineCol, bgCol) {
    if (bgCol && bgCol !== "transparent") {
      ctx.fillStyle = bgCol;
      ctx.fillRect(cx - sz * 0.5, cy - sz * 0.5, sz, sz);
    }
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = Math.max(6, sz * 0.24);
    ctx.lineCap = "round";
    ctx.beginPath();
    if (mask & E) { ctx.moveTo(cx, cy); ctx.lineTo(cx + sz * 0.5, cy); }
    if (mask & W) { ctx.moveTo(cx, cy); ctx.lineTo(cx - sz * 0.5, cy); }
    if (mask & N) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy - sz * 0.5); }
    if (mask & S) { ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + sz * 0.5); }
    ctx.stroke();
  }

  window.DinoAlienGames.register("galeries_saboteur", {
    init(env) {
      const p = (env && env.params) || {};
      const maxCards = Math.max(10, Math.floor(Number(p.maxCards) || 20));
      const goalRow = [1, 2, 3][Math.floor(Math.random() * 3)];

      const board = Array.from({ length: ROWS }, () =>
        Array.from({ length: COLS }, () => ({ type: "empty", mask: 0 }))
      );
      board[2][0] = { type: "start", mask: N | E | S | W };
      board[goalRow][COLS - 1] = { type: "goal", mask: N | E | S | W };

      let rocks = 0;
      let tries = 0;
      while (rocks < 4 && tries++ < 40) {
        const rc = 2 + Math.floor(Math.random() * (COLS - 4));
        const rr = Math.floor(Math.random() * ROWS);
        if (board[rr][rc].type === "empty") {
          board[rr][rc] = { type: "rock", mask: 0 };
          if (pathExistsIgnoreTunnels(board, goalRow)) rocks++;
          else board[rr][rc] = { type: "empty", mask: 0 };
        }
      }

      const hand = [drawCard(), drawCard(), drawCard()];
      const s = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        vw: VW,
        vh: VH,
        COLS,
        ROWS,
        board,
        goalRow,
        connected: new Set(["0,2"]),
        hand,
        selectedIdx: 0,
        maxCards,
        cardsUsed: 0,
        discards: 0,
        score: 0,
        cursor: { c: 1, r: 2 },
        particles: [],
        floats: [],
        time: 0,
        done: false
      };
      recomputeConnected(s);
      return s;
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

      const hc = Math.floor((px - OX) / CELL);
      const hr = Math.floor((py - OY) / CELL);
      if (hc >= 0 && hc < COLS && hr >= 0 && hr < ROWS) {
        s.cursor.c = hc;
        s.cursor.r = hr;
      }

      if (input.justRightDown) {
        rotateSelected(s, api);
      }

      if (input.justDown) {
        // Clic sur les 3 cartes en main
        let handled = false;
        for (let i = 0; i < s.hand.length; i++) {
          if (hitRect(px, py, getHandCardRect(i))) {
            if (s.selectedIdx === i) rotateSelected(s, api);
            else s.selectedIdx = i;
            handled = true;
            break;
          }
        }
        // Bouton Pivoter
        if (!handled && hitRect(px, py, getRotateBtnRect())) {
          rotateSelected(s, api);
          handled = true;
        }
        // Bouton Défausse
        if (!handled && hitRect(px, py, getDiscardBtnRect())) {
          discardSelected(s, api);
          handled = true;
        }
        // Pose sur la grille 7x5
        if (!handled && hc >= 0 && hc < COLS && hr >= 0 && hr < ROWS) {
          placeCardAt(s, hc, hr, api);
          if (s.done) return;
        }
      }

      // Bonus clavier
      if (input.justKeys) {
        if (input.justKeys.left) s.cursor.c = Math.max(0, s.cursor.c - 1);
        else if (input.justKeys.right) s.cursor.c = Math.min(COLS - 1, s.cursor.c + 1);
        else if (input.justKeys.up) s.cursor.r = Math.max(0, s.cursor.r - 1);
        else if (input.justKeys.down) s.cursor.r = Math.min(ROWS - 1, s.cursor.r + 1);
        else if (input.justKeys.action) {
          if (!placeCardAt(s, s.cursor.c, s.cursor.r, api)) {
            rotateSelected(s, api);
          }
          if (s.done) return;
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
        s.floats[i].y -= 26 * dt;
        s.floats[i].life -= dt;
        if (s.floats[i].life <= 0) s.floats.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(calcProgress(s));
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 30, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, "#24160b");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      const selCard = s.hand[s.selectedIdx];

      // Plateau 7x5
      ctx.fillStyle = "#081221";
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2;
      rrect(ctx, OX - 6, OY - 6, COLS * CELL + 12, ROWS * CELL + 12, 10);
      ctx.fill();
      ctx.stroke();

      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const x = OX + c * CELL;
          const y = OY + r * CELL;
          const cell = s.board[r][c];

          if (cell.type === "empty") {
            const valid = selCard && canPlaceAt(s, c, r, selCard.mask);
            ctx.fillStyle = valid ? "rgba(74, 222, 128, 0.18)" : "#0d182b";
            ctx.fillRect(x + 2, y + 2, CELL - 4, CELL - 4);
            ctx.strokeStyle = valid ? "#4ade80" : "#1e293b";
            ctx.lineWidth = valid ? 2 : 1;
            ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4);
            if (valid && s.cursor.c === c && s.cursor.r === r) {
              drawTunnel(ctx, x + CELL * 0.5, y + CELL * 0.5, CELL - 8, selCard.mask, "rgba(74, 222, 128, 0.75)", "transparent");
            }
          } else if (cell.type === "rock") {
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
            ctx.font = "24px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🪨", x + CELL * 0.5, y + CELL * 0.5 + 1);
          } else if (cell.type === "start") {
            drawTunnel(ctx, x + CELL * 0.5, y + CELL * 0.5, CELL - 4, cell.mask, "#38d6ff", "#102a44");
            ctx.font = "20px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🛸", x + CELL * 0.5, y + CELL * 0.5 + 1);
          } else if (cell.type === "goal") {
            ctx.fillStyle = "#422006";
            ctx.fillRect(x + 3, y + 3, CELL - 6, CELL - 6);
            ctx.strokeStyle = "#facc15";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 3, y + 3, CELL - 6, CELL - 6);
            ctx.font = "24px system-ui, sans-serif";
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";
            ctx.fillText("🥚", x + CELL * 0.5, y + CELL * 0.5 + 1);
          } else if (cell.type === "tile") {
            const isConn = s.connected.has(c + "," + r);
            drawTunnel(ctx, x + CELL * 0.5, y + CELL * 0.5, CELL - 4, cell.mask, isConn ? "#38d6ff" : "#64748b", "#0f2036");
          }
        }
      }

      // Main de 3 cartes + boutons Pivoter & Défausser
      ctx.fillStyle = "#0b1322";
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 1.8;
      rrect(ctx, 24, 318, VW - 48, 108, 12);
      ctx.fill();
      ctx.stroke();

      for (let i = 0; i < s.hand.length; i++) {
        const rc = getHandCardRect(i);
        const sel = i === s.selectedIdx;
        ctx.fillStyle = sel ? "#163454" : "#0f1c30";
        ctx.strokeStyle = sel ? "#fde047" : "#38d6ff";
        ctx.lineWidth = sel ? 3 : 1.5;
        rrect(ctx, rc.x, rc.y, rc.w, rc.h, 10);
        ctx.fill();
        ctx.stroke();
        drawTunnel(ctx, rc.x + rc.w * 0.5, rc.y + rc.h * 0.5, 58, s.hand[i].mask, "#38d6ff", "transparent");
      }

      const rotBtn = getRotateBtnRect();
      ctx.fillStyle = "#1a3350";
      ctx.strokeStyle = "#38d6ff";
      ctx.lineWidth = 1.8;
      rrect(ctx, rotBtn.x, rotBtn.y, rotBtn.w, rotBtn.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("↻ Pivoter 90°", rotBtn.x + rotBtn.w * 0.5, rotBtn.y + rotBtn.h * 0.5);

      const disBtn = getDiscardBtnRect();
      ctx.fillStyle = "#3b151e";
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 1.8;
      rrect(ctx, disBtn.x, disBtn.y, disBtn.w, disBtn.h, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fecdd3";
      ctx.fillText("🗑️ Défausser", disBtn.x + disBtn.w * 0.5, disBtn.y + disBtn.h * 0.5);

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      for (const ft of s.floats) {
        ctx.globalAlpha = Math.max(0, ft.life);
        ctx.fillStyle = ft.color;
        ctx.font = "800 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      // HUD
      ctx.textBaseline = "middle";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillStyle = "#fed7aa";
      ctx.fillText(`⛏️ Cartes ${s.cardsUsed}/${s.maxCards}`, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fde047";
      ctx.fillText("Relie 🛸 → 🥚", s.W - 18, tr.hudY);
    }
  });
})();
