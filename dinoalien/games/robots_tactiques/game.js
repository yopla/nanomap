// Robots Tactiques — Pièges du Cratère (games/robots_tactiques/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function cellKey(x, y) {
    return x + "," + y;
  }

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const topY = safeTop + 40;
    const btnH = 44;
    const availW = Math.max(200, (s.W || 600) - 24);
    const availH = Math.max(200, (s.H || 600) - topY - btnH - 22);
    const boardSize = Math.min(availW, availH);
    const cell = boardSize / s.gridSize;
    const ox = ((s.W || 600) - boardSize) * 0.5;
    const oy = topY + (availH - boardSize) * 0.5;
    const btnY = oy + boardSize + 10;
    const btnW = Math.min(boardSize, 320);
    const btnX = ((s.W || 600) - btnW) * 0.5;
    return { safeTop, topY, boardSize, cell, ox, oy, btnX, btnY, btnW, btnH };
  }

  function addBurst(s, gx, gy, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 1.4 + Math.random() * 3.2;
      s.particles.push({
        gx: gx + 0.5,
        gy: gy + 0.5,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        col
      });
    }
  }

  function addPopup(s, gx, gy, text, col) {
    s.popups.push({ gx: gx + 0.5, gy: gy + 0.3, text, col, life: 0.85 });
  }

  function playTone(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.1, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function advanceBots(s, api) {
    const occ = new Map();
    const nextBots = [];
    let destroyedThisTurn = 0;

    for (const b of s.bots) {
      const dx = Math.sign(s.player.x - b.x);
      const dy = Math.sign(s.player.y - b.y);
      b.x += dx;
      b.y += dy;

      if (b.x === s.player.x && b.y === s.player.y) {
        s.done = true;
        s.won = false;
        s.flash = 0.5;
        addBurst(s, b.x, b.y, "#f87171", 18);
        playTone(api, 130, 0.25, "sawtooth");
        if (api && api.fail) api.fail("Un robot a capturé l'alien !", { score: s.score });
        return;
      }

      const k = cellKey(b.x, b.y);
      if (s.mines.has(k) || s.debris.has(k)) {
        destroyedThisTurn += 1;
        s.score += 25;
        if (api && api.addScore) api.addScore(25);
        addBurst(s, b.x, b.y, "#f59e0b", 12);
        addPopup(s, b.x, b.y, "+25", "#fbbf24");
        continue;
      }

      if (occ.has(k)) {
        const first = occ.get(k);
        if (first) {
          occ.set(k, null);
          s.debris.add(k);
          destroyedThisTurn += 2;
          s.score += 70;
          if (api && api.addScore) api.addScore(70);
          addBurst(s, b.x, b.y, "#38bdf8", 16);
          addPopup(s, b.x, b.y, "CRASH +70", "#38bdf8");
        } else {
          destroyedThisTurn += 1;
          s.score += 35;
          if (api && api.addScore) api.addScore(35);
          addBurst(s, b.x, b.y, "#38bdf8", 10);
        }
      } else {
        occ.set(k, b);
      }
    }

    for (const val of occ.values()) {
      if (val) nextBots.push(val);
    }
    s.bots = nextBots;

    if (destroyedThisTurn > 0) {
      playTone(api, 480 + destroyedThisTurn * 60, 0.14, "triangle");
    } else {
      playTone(api, 220, 0.05, "sine");
    }

    if (s.bots.length === 0 && !s.done) {
      s.done = true;
      s.won = true;
      const bonus = 120 + s.teleportsLeft * 40;
      s.score += bonus;
      if (api && api.addScore) api.addScore(bonus);
      const saved = 3 + (s.teleportsLeft === s.maxTeleports ? 1 : 0);
      if (api && api.saveDino) api.saveDino(saved);
      if (api && api.setProgress) api.setProgress(1);
      playTone(api, 660, 0.22, "sine");
      if (api && api.win) {
        api.win("Secteur nettoyé ! Tous les robots détruits.", {
          dinosSaved: saved,
          perfect: s.teleportsLeft === s.maxTeleports
        });
      }
    }
  }

  function stepPlayer(s, dx, dy, api) {
    if (s.done) return;
    const nx = Math.max(0, Math.min(s.gridSize - 1, s.player.x + dx));
    const ny = Math.max(0, Math.min(s.gridSize - 1, s.player.y + dy));
    const k = cellKey(nx, ny);

    s.player.x = nx;
    s.player.y = ny;
    s.turns += 1;

    if (s.mines.has(k) || s.debris.has(k)) {
      s.done = true;
      s.won = false;
      s.flash = 0.5;
      addBurst(s, nx, ny, "#ef4444", 18);
      playTone(api, 110, 0.28, "sawtooth");
      if (api && api.fail) api.fail("Tu as marché sur un cratère piégé !", { score: s.score });
      return;
    }

    for (const b of s.bots) {
      if (b.x === nx && b.y === ny) {
        s.done = true;
        s.won = false;
        s.flash = 0.5;
        addBurst(s, nx, ny, "#ef4444", 18);
        playTone(api, 110, 0.28, "sawtooth");
        if (api && api.fail) api.fail("Collision directe avec un robot !", { score: s.score });
        return;
      }
    }

    advanceBots(s, api);
  }

  function doTeleport(s, api) {
    if (s.done || s.teleportsLeft <= 0) return;
    const N = s.gridSize;
    const botSet = new Set(s.bots.map((b) => cellKey(b.x, b.y)));
    let best = null;
    for (let attempt = 0; attempt < 80; attempt++) {
      const tx = Math.floor(Math.random() * N);
      const ty = Math.floor(Math.random() * N);
      const k = cellKey(tx, ty);
      if (s.mines.has(k) || s.debris.has(k) || botSet.has(k)) continue;
      let minDist = 99;
      for (const b of s.bots) {
        const d = Math.max(Math.abs(b.x - tx), Math.abs(b.y - ty));
        if (d < minDist) minDist = d;
      }
      if (minDist >= 2 || attempt > 50) {
        best = { x: tx, y: ty };
        break;
      }
    }
    if (!best) return;
    s.teleportsLeft -= 1;
    addBurst(s, s.player.x, s.player.y, "#a78bfa", 14);
    s.player.x = best.x;
    s.player.y = best.y;
    addBurst(s, s.player.x, s.player.y, "#38bdf8", 16);
    addPopup(s, s.player.x, s.player.y, "TÉLÉPORT !", "#c4b5fd");
    playTone(api, 720, 0.16, "triangle");
    s.turns += 1;
    advanceBots(s, api);
  }

  window.DinoAlienGames.register("robots_tactiques", {
    init(env) {
      const p = (env && env.params) || {};
      const gridSize = Math.max(11, Math.min(19, Math.floor(Number(p.gridSize) || 15)));
      const botCount = Math.max(5, Math.min(16, Math.floor(Number(p.botCount) || 10)));
      const mineCount = Math.max(8, Math.min(28, Math.floor(Number(p.mineCount) || 16)));
      const teleports = Math.max(1, Math.min(4, Math.floor(Number(p.teleports) || 2)));
      const mid = Math.floor(gridSize * 0.5);

      const mines = new Set();
      let guard = 0;
      while (mines.size < mineCount && guard < 400) {
        guard++;
        const x = Math.floor(Math.random() * gridSize);
        const y = Math.floor(Math.random() * gridSize);
        if (Math.hypot(x - mid, y - mid) > 2.4) mines.add(cellKey(x, y));
      }

      const bots = [];
      const used = new Set();
      guard = 0;
      while (bots.length < botCount && guard < 500) {
        guard++;
        const x = Math.floor(Math.random() * gridSize);
        const y = Math.floor(Math.random() * gridSize);
        const k = cellKey(x, y);
        if (Math.hypot(x - mid, y - mid) > 3.6 && !mines.has(k) && !used.has(k)) {
          used.add(k);
          bots.push({ x, y });
        }
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        gridSize,
        player: { x: mid, y: mid },
        bots,
        initialBots: bots.length,
        mines,
        debris: new Set(),
        teleportsLeft: teleports,
        maxTeleports: teleports,
        turns: 0,
        score: 0,
        time: 0,
        flash: 0,
        particles: [],
        popups: [],
        done: false,
        won: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.gx += pt.vx * dt;
        pt.gy += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pp = s.popups[i];
        pp.gy -= 1.5 * dt;
        pp.life -= dt;
        if (pp.life <= 0) s.popups.splice(i, 1);
      }

      const prog = s.initialBots > 0 ? (s.initialBots - s.bots.length) / s.initialBots : 1;
      if (api && api.setProgress) api.setProgress(Math.max(0, Math.min(1, prog)));

      if (s.done) return;

      const lay = getLayout(s, api);
      if (input.justDown) {
        // Check teleport button
        if (
          input.x >= lay.btnX &&
          input.x <= lay.btnX + lay.btnW * 0.62 &&
          input.y >= lay.btnY &&
          input.y <= lay.btnY + lay.btnH
        ) {
          doTeleport(s, api);
          return;
        }
        // Check stay-in-place button
        if (
          input.x > lay.btnX + lay.btnW * 0.65 &&
          input.x <= lay.btnX + lay.btnW &&
          input.y >= lay.btnY &&
          input.y <= lay.btnY + lay.btnH
        ) {
          stepPlayer(s, 0, 0, api);
          return;
        }
        // Check grid tap
        if (
          input.x >= lay.ox &&
          input.x <= lay.ox + lay.boardSize &&
          input.y >= lay.oy &&
          input.y <= lay.oy + lay.boardSize
        ) {
          const gx = Math.max(0, Math.min(s.gridSize - 1, Math.floor((input.x - lay.ox) / lay.cell)));
          const gy = Math.max(0, Math.min(s.gridSize - 1, Math.floor((input.y - lay.oy) / lay.cell)));
          const dx = Math.sign(gx - s.player.x);
          const dy = Math.sign(gy - s.player.y);
          stepPlayer(s, dx, dy, api);
          return;
        }
      }

      if (input.justKeys) {
        if (input.justKeys.left) stepPlayer(s, -1, 0, api);
        else if (input.justKeys.right) stepPlayer(s, 1, 0, api);
        else if (input.justKeys.up) stepPlayer(s, 0, -1, api);
        else if (input.justKeys.down) stepPlayer(s, 0, 1, api);
        else if (input.justKeys.action) doTeleport(s, api);
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, 20, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.75);
      bg.addColorStop(0, s.flash > 0 ? "#3f1420" : "#0f172a");
      bg.addColorStop(1, "#040711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Board
      ctx.fillStyle = "rgba(13, 20, 36, 0.92)";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.fillRect(lay.ox, lay.oy, lay.boardSize, lay.boardSize);
      ctx.strokeRect(lay.ox, lay.oy, lay.boardSize, lay.boardSize);

      // Grid lines
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (let i = 1; i < s.gridSize; i++) {
        const x = lay.ox + i * lay.cell;
        const y = lay.oy + i * lay.cell;
        ctx.beginPath(); ctx.moveTo(x, lay.oy); ctx.lineTo(x, lay.oy + lay.boardSize); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(lay.ox, y); ctx.lineTo(lay.ox + lay.boardSize, y); ctx.stroke();
      }

      // Highlight adjacent cells around player
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const ax = s.player.x + dx;
          const ay = s.player.y + dy;
          if (ax < 0 || ax >= s.gridSize || ay < 0 || ay >= s.gridSize) continue;
          const k = cellKey(ax, ay);
          if (s.mines.has(k) || s.debris.has(k)) continue;
          ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
          ctx.fillRect(lay.ox + ax * lay.cell + 2, lay.oy + ay * lay.cell + 2, lay.cell - 4, lay.cell - 4);
        }
      }

      // Mines (craters)
      for (const mk of s.mines) {
        const parts = mk.split(",");
        const mx = Number(parts[0]);
        const my = Number(parts[1]);
        const cx = lay.ox + (mx + 0.5) * lay.cell;
        const cy = lay.oy + (my + 0.5) * lay.cell;
        ctx.fillStyle = "rgba(245, 158, 11, 0.2)";
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, lay.cell * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(cx, cy, lay.cell * 0.11, 0, Math.PI * 2);
        ctx.fill();
      }

      // Debris (from bot collisions)
      for (const dk of s.debris) {
        const parts = dk.split(",");
        const dx = Number(parts[0]);
        const dy = Number(parts[1]);
        const cx = lay.ox + (dx + 0.5) * lay.cell;
        const cy = lay.oy + (dy + 0.5) * lay.cell;
        ctx.strokeStyle = "#38bdf8";
        ctx.fillStyle = "rgba(248, 113, 113, 0.25)";
        ctx.lineWidth = 2.2;
        const r = lay.cell * 0.3;
        ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
      }

      // Robots
      for (const b of s.bots) {
        const cx = lay.ox + (b.x + 0.5) * lay.cell;
        const cy = lay.oy + (b.y + 0.5) * lay.cell;
        const r = lay.cell * 0.34;
        ctx.fillStyle = "#ef4444";
        ctx.strokeStyle = "#fecaca";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx - r, cy + r * 0.85);
        ctx.lineTo(cx - r * 0.7, cy - r * 0.85);
        ctx.lineTo(cx + r * 0.7, cy - r * 0.85);
        ctx.lineTo(cx + r, cy + r * 0.85);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Robot visor
        ctx.fillStyle = "#fde047";
        ctx.fillRect(cx - r * 0.45, cy - r * 0.35, r * 0.9, r * 0.28);
      }

      // Alien Hero (Player)
      const px = lay.ox + (s.player.x + 0.5) * lay.cell;
      const py = lay.oy + (s.player.y + 0.5) * lay.cell;
      ctx.fillStyle = "rgba(74, 222, 128, 0.22)";
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(px, py, lay.cell * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawAlienHero) {
        window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, lay.cell / 64), time: s.time });
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(px, py, lay.cell * 0.26, 0, Math.PI * 2);
        ctx.fill();
      }

      // Particles & popups
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        const x = lay.ox + pt.gx * lay.cell;
        const y = lay.oy + pt.gy * lay.cell;
        ctx.fillRect(x - 2.5, y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const pp of s.popups) {
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.fillStyle = pp.col;
        ctx.fillText(pp.text, lay.ox + pp.gx * lay.cell, lay.oy + pp.gy * lay.cell);
      }
      ctx.globalAlpha = 1;

      // Action Buttons below board
      const tpW = lay.btnW * 0.62;
      const waitX = lay.btnX + lay.btnW * 0.65;
      const waitW = lay.btnW * 0.35;

      ctx.fillStyle = s.teleportsLeft > 0 ? "rgba(124, 58, 237, 0.35)" : "rgba(30, 41, 59, 0.5)";
      ctx.strokeStyle = s.teleportsLeft > 0 ? "#c084fc" : "#475569";
      ctx.lineWidth = 2;
      ctx.fillRect(lay.btnX, lay.btnY, tpW, lay.btnH);
      ctx.strokeRect(lay.btnX, lay.btnY, tpW, lay.btnH);
      ctx.fillStyle = s.teleportsLeft > 0 ? "#f3e8ff" : "#94a3b8";
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🌀 Téléport ×" + s.teleportsLeft, lay.btnX + tpW * 0.5, lay.btnY + lay.btnH * 0.5);

      ctx.fillStyle = "rgba(14, 116, 144, 0.35)";
      ctx.strokeStyle = "#38bdf8";
      ctx.fillRect(waitX, lay.btnY, waitW, lay.btnH);
      ctx.strokeRect(waitX, lay.btnY, waitW, lay.btnH);
      ctx.fillStyle = "#e0f2fe";
      ctx.fillText("⏳ Passe", waitX + waitW * 0.5, lay.btnY + lay.btnH * 0.5);

      // HUD line above board
      const hudY = lay.safeTop + 20;
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🤖 Robots " + s.bots.length + "/" + s.initialBots, 18, hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#c4b5fd";
      ctx.fillText("🌀 TP " + s.teleportsLeft + " • Tours " + s.turns, s.W - 18, hudY);
    }
  });
})();
