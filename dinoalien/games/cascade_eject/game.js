// Dédoublement — Cascade d'Œufs (games/cascade_eject/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const n = s.gridSize;
    const hudH = 38;
    const btnH = 44;
    const availW = Math.max(200, s.W - 28);
    const availH = Math.max(200, s.H - top - hudH - btnH - 22);
    const boardPx = Math.min(availW, availH);
    const cell = boardPx / n;
    const ox = (s.W - boardPx) * 0.5;
    const oy = top + hudH + (availH - boardPx) * 0.5;
    const btnY = oy + boardPx + 10;
    const undoBtn = { x: ox, y: btnY, w: Math.min(130, boardPx * 0.45), h: 32 };
    const resetBtn = { x: ox + boardPx - Math.min(130, boardPx * 0.45), y: btnY, w: Math.min(130, boardPx * 0.45), h: 32 };
    return { top, hudY: Math.round(top + 20), cell, boardPx, ox, oy, undoBtn, resetBtn };
  }

  function keyOf(x, y) {
    return x + "," + y;
  }

  function inBlueZone(s, x, y) {
    if (s.stage === 1) return x + y <= 1; // 3 cases : (0,0), (1,0), (0,1)
    return x <= 1 && y <= 1; // 4 cases 2x2 : (0,0), (1,0), (0,1), (1,1)
  }

  function countInZone(s) {
    let c = 0;
    for (const b of s.eggs.values()) {
      if (inBlueZone(s, b.x, b.y)) c++;
    }
    return c;
  }

  function canSplit(s, b) {
    if (!b) return false;
    const nx = b.x + 1;
    const ny = b.y + 1;
    if (nx >= s.gridSize || ny >= s.gridSize) return false;
    return !s.eggs.has(keyOf(nx, b.y)) && !s.eggs.has(keyOf(b.x, ny));
  }

  function createEgg(x, y, dx, dy) {
    return {
      x,
      y,
      dx,
      dy,
      vx: x - dx,
      vy: y - dy,
      animT: (dx !== 0 || dy !== 0) ? 0 : 1,
      flutterT: 0,
      fdx: 0,
      fdy: 0
    };
  }

  function setupStage(s, stageNum) {
    s.stage = stageNum;
    s.eggs = new Map();
    s.history = [];
    s.eggs.set("0,0", createEgg(0, 0, 0, 0));
    s.selectedKey = "0,0";
  }

  function ensureSelection(s) {
    if (s.eggs.has(s.selectedKey)) return;
    let best = "";
    let bestScore = Infinity;
    for (const [k, b] of s.eggs.entries()) {
      const sc = (canSplit(s, b) ? 0 : 100) + b.x + b.y;
      if (sc < bestScore) { bestScore = sc; best = k; }
    }
    s.selectedKey = best;
  }

  function undoMove(s, api) {
    if (s.ended || s.history.length === 0) return;
    const snap = s.history.pop();
    s.eggs = new Map();
    for (const [bx, by] of snap.keys) {
      s.eggs.set(keyOf(bx, by), createEgg(bx, by, 0, 0));
    }
    s.moves = snap.moves;
    s.undos += 1;
    ensureSelection(s);
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  function updateProgress(s, api) {
    if (!api || !api.setProgress) return;
    const inZ = countInZone(s);
    if (s.stage === 1) {
      api.setProgress(0.4 * (1 - inZ / 3));
    } else {
      api.setProgress(0.4 + 0.6 * (1 - inZ / 4));
    }
  }

  function splitEggAt(s, x, y, api) {
    if (s.ended) return;
    const k0 = keyOf(x, y);
    const b = s.eggs.get(k0);
    if (!b) return;

    const kRight = keyOf(x + 1, y);
    const kUp = keyOf(x, y + 1);
    if (x + 1 < s.gridSize && y + 1 < s.gridSize && !s.eggs.has(kRight) && !s.eggs.has(kUp)) {
      s.history.push({
        keys: Array.from(s.eggs.values()).map((o) => [o.x, o.y]),
        moves: s.moves
      });
      s.eggs.delete(k0);
      s.eggs.set(kRight, createEgg(x + 1, y, 1, 0));
      s.eggs.set(kUp, createEgg(x, y + 1, 0, 1));
      s.selectedKey = kRight;
      s.moves += 1;

      const pts = 12;
      s.score += pts;
      if (api && api.addScore) api.addScore(pts);
      if (api && api.audio && api.audio.playTick) api.audio.playTick();
      s.sparks.push({ x: x + 0.5, y: y + 0.5, life: 0.45 });

      const remaining = countInZone(s);
      updateProgress(s, api);

      if (remaining === 0) {
        if (s.stage === 1) {
          const stagePts = 80;
          s.score += stagePts;
          if (api && api.addScore) api.addScore(stagePts);
          s.dinosSaved += 1;
          if (api && api.saveDino) api.saveDino(1);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          s.stageBannerT = 0.85;
          setupStage(s, 2);
          updateProgress(s, api);
        } else {
          const bonus = Math.max(80, 180 - Math.min(80, s.moves * 3) - s.undos * 10);
          s.score += bonus;
          if (api && api.addScore) api.addScore(bonus);
          s.dinosSaved += 2;
          if (api && api.saveDino) api.saveDino(2);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          s.ended = true;
          if (api && api.win) {
            api.win("Zone bleue entièrement vidée !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.undos === 0 && s.resets === 0
            });
          }
        }
      }
    } else {
      b.flutterT = 0.28;
      b.fdx = (x + 1 >= s.gridSize || s.eggs.has(kRight)) ? 1 : 0;
      b.fdy = (y + 1 >= s.gridSize || s.eggs.has(kUp)) ? 1 : 0;
      if (api && api.audio && api.audio.playFail) api.audio.playFail();
    }
  }

  function moveSelection(s, dx, dy) {
    ensureSelection(s);
    const cur = s.eggs.get(s.selectedKey);
    if (!cur) return;
    let bestKey = s.selectedKey;
    let bestScore = Infinity;
    for (const [k, b] of s.eggs.entries()) {
      if (k === s.selectedKey) continue;
      const vx = b.x - cur.x;
      const vy = b.y - cur.y;
      const dot = vx * dx + vy * dy;
      if (dot <= 0) continue;
      const perp = Math.abs(vx * dy - vy * dx);
      const sc = dot + perp * 2.2;
      if (sc < bestScore) { bestScore = sc; bestKey = k; }
    }
    s.selectedKey = bestKey;
  }

  function hitRect(px, py, r) {
    return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
  }

  window.DinoAlienGames.register("cascade_eject", {
    init(env) {
      const p = (env && env.params) || {};
      const gridSize = Math.max(6, Math.min(10, Math.floor(Number(p.gridSize) || 8)));
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        gridSize,
        stage: 1,
        eggs: new Map(),
        history: [],
        selectedKey: "0,0",
        moves: 0,
        undos: 0,
        resets: 0,
        score: 0,
        dinosSaved: 0,
        sparks: [],
        stageBannerT: 0,
        time: 0,
        ended: false
      };
      setupStage(state, 1);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;
      if (s.stageBannerT > 0) s.stageBannerT = Math.max(0, s.stageBannerT - dt);

      const lay = getLayout(s, api);

      // Animation des œufs
      for (const b of s.eggs.values()) {
        if (b.animT < 1) {
          b.animT = Math.min(1, b.animT + dt * 7.5);
          const rem = 1 - b.animT;
          b.vx = b.x - b.dx * rem * rem;
          b.vy = b.y - b.dy * rem * rem;
        } else {
          b.vx = b.x;
          b.vy = b.y;
        }
        if (b.flutterT > 0) {
          b.flutterT = Math.max(0, b.flutterT - dt);
          const ratio = b.flutterT / 0.28;
          const shake = Math.sin(s.time * 65) * 0.14 * ratio;
          b.vx += b.fdx * 0.12 * ratio + shake;
          b.vy += b.fdy * 0.12 * ratio;
        }
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        s.sparks[i].life -= dt;
        if (s.sparks[i].life <= 0) s.sparks.splice(i, 1);
      }

      // Clic droit => Annuler
      if (input.justRightDown) {
        undoMove(s, api);
        return;
      }

      // Clic / Tap
      if (input.justDown) {
        if (hitRect(input.x, input.y, lay.undoBtn)) {
          undoMove(s, api);
          return;
        }
        if (hitRect(input.x, input.y, lay.resetBtn)) {
          s.resets += 1;
          setupStage(s, s.stage);
          updateProgress(s, api);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
          return;
        }

        const gx = Math.floor((input.x - lay.ox) / lay.cell);
        const gyFromTop = Math.floor((input.y - lay.oy) / lay.cell);
        const gy = s.gridSize - 1 - gyFromTop; // (0,0) en bas-gauche => haut = y+1, droite = x+1
        if (gx >= 0 && gx < s.gridSize && gy >= 0 && gy < s.gridSize) {
          const k = keyOf(gx, gy);
          if (s.eggs.has(k)) {
            s.selectedKey = k;
            splitEggAt(s, gx, gy, api);
          }
        }
      }

      // Clavier : flèches pour choisir un œuf, Espace/Entrée pour dédoubler
      if (input.justKeys) {
        if (input.justKeys.left) moveSelection(s, -1, 0);
        else if (input.justKeys.right) moveSelection(s, 1, 0);
        else if (input.justKeys.up) moveSelection(s, 0, 1);
        else if (input.justKeys.down) moveSelection(s, 0, -1);
        else if (input.justKeys.action) {
          ensureSelection(s);
          const selEgg = s.eggs.get(s.selectedKey);
          if (selEgg) splitEggAt(s, selEgg.x, selEgg.y, api);
        }
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);
      const n = s.gridSize;
      const cell = lay.cell;

      // Fond cosmique violet-nuit
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#100c24");
      bg.addColorStop(1, "#060814");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Grille
      for (let x = 0; x < n; x++) {
        for (let y = 0; y < n; y++) {
          const px = lay.ox + x * cell;
          const py = lay.oy + (n - 1 - y) * cell;
          const inBlue = inBlueZone(s, x, y);
          ctx.fillStyle = inBlue ? "#1d4ed8" : "#11182d";
          ctx.strokeStyle = inBlue ? "#93c5fd" : "#263352";
          ctx.lineWidth = Math.max(1, cell * 0.035);
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
          ctx.strokeRect(px + 1, py + 1, cell - 2, cell - 2);
          if (inBlue) {
            ctx.fillStyle = "rgba(191, 219, 254, 0.16)";
            ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
          }
        }
      }

      // Ondes de dédoublement
      for (const sp of s.sparks) {
        const sx = lay.ox + sp.x * cell;
        const sy = lay.oy + (n - sp.y) * cell;
        const prog = 1 - sp.life / 0.45;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(sx, sy, cell * (0.3 + prog * 0.9), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Œufs dinos
      const pulse = 0.5 + 0.5 * Math.sin(s.time * 5);
      for (const [k, b] of s.eggs.entries()) {
        const cx = lay.ox + (b.vx + 0.5) * cell;
        const cy = lay.oy + (n - 0.5 - b.vy) * cell;
        const rx = cell * 0.30;
        const ry = cell * 0.37;
        const ready = canSplit(s, b);
        const inBlue = inBlueZone(s, b.x, b.y);
        const isSel = k === s.selectedKey;

        ctx.save();
        if (isSel) {
          ctx.strokeStyle = "#c084fc";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(cx, cy, cell * 0.44, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Indique les 2 cases cibles libres (haut & droite) si prêt
        if (ready && inBlue) {
          ctx.fillStyle = `rgba(253, 224, 71, ${0.18 + 0.16 * pulse})`;
          ctx.fillRect(lay.ox + (b.x + 1) * cell + 4, lay.oy + (n - 1 - b.y) * cell + 4, cell - 8, cell - 8);
          ctx.fillRect(lay.ox + b.x * cell + 4, lay.oy + (n - 1 - (b.y + 1)) * cell + 4, cell - 8, cell - 8);
        }

        // Coquille d'œuf
        ctx.fillStyle = b.flutterT > 0 ? "#fb7185" : (ready ? "#fef08a" : "#cbd5e1");
        ctx.strokeStyle = inBlue ? "#f59e0b" : "#475569";
        ctx.lineWidth = inBlue ? 2.4 : 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Tache dino sur l'œuf
        ctx.fillStyle = b.flutterT > 0 ? "#be123c" : (ready ? "#a855f7" : "#64748b");
        ctx.beginPath();
        ctx.arc(cx - rx * 0.25, cy - ry * 0.15, rx * 0.28, 0, Math.PI * 2);
        ctx.arc(cx + rx * 0.28, cy + ry * 0.25, rx * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Petit dino spectateur dans le coin libre haut-droit
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, lay.ox + lay.boardPx - cell * 0.55, lay.oy + cell * 0.65, {
          scale: Math.max(0.32, cell / 92),
          time: s.time,
          flipX: true
        });
      }

      // Boutons tactiles Annuler / Reset
      const drawPill = (rect, label, active) => {
        ctx.fillStyle = active ? "#2e1f4d" : "#16192c";
        ctx.strokeStyle = active ? "#c084fc" : "#334155";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(rect.x, rect.y, rect.w, rect.h, 8);
        else ctx.rect(rect.x, rect.y, rect.w, rect.h);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = active ? "#f3e8ff" : "#64748b";
        ctx.font = "700 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, rect.x + rect.w * 0.5, rect.y + rect.h * 0.5);
      };
      drawPill(lay.undoBtn, "↩ Annuler", s.history.length > 0);
      drawPill(lay.resetBtn, "🔄 Recommencer", true);

      if (s.stageBannerT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, s.stageBannerT * 1.6);
        ctx.fillStyle = "rgba(16, 12, 36, 0.86)";
        ctx.fillRect(lay.ox, lay.oy + lay.boardPx * 0.36, lay.boardPx, 48);
        ctx.fillStyle = "#4ade80";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("NIVEAU 2 : CARRÉ 2×2 !", s.W * 0.5, lay.oy + lay.boardPx * 0.36 + 24);
        ctx.restore();
      }

      // HUD
      const inZone = countInZone(s);
      ctx.fillStyle = "#e9d5ff";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🥚 Zone bleue: ${inZone}  (Niv.${s.stage}/2)`, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#cbd5e1";
      ctx.fillText(`Coups: ${s.moves}`, s.W - 18, lay.hudY);
    }
  });
})();
