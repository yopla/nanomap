// Séquence Éclair — Panneaux 1 à 16 (games/sequence_35/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PANEL_COLORS = ["#06b6d4", "#38bdf8", "#818cf8", "#c084fc", "#f472b6", "#fbbf24"];

  function computeLayout(W, H, safeTop, n) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const gridTop = hudY + 26;
    const availH = Math.max(180, H - gridTop - 52);
    const availW = Math.max(180, W - 36);
    const total = Math.floor(Math.min(availW, availH, 420));
    const cell = Math.floor(total / n);
    const realTotal = cell * n;
    const ox = Math.floor((W - realTotal) * 0.5);
    const oy = Math.floor(gridTop + (availH - realTotal) * 0.5);
    return { top, hudY, ox, oy, cell, total: realTotal };
  }

  function buildPanels(n) {
    const vals = [];
    for (let i = 1; i <= n * n; i++) vals.push(i);
    for (let i = vals.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = vals[i];
      vals[i] = vals[j];
      vals[j] = tmp;
    }
    const panels = [];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const num = vals[y * n + x];
        panels.push({
          gx: x,
          gy: y,
          num,
          done: false,
          popT: 0,
          errT: 0,
          col: PANEL_COLORS[(num - 1) % PANEL_COLORS.length]
        });
      }
    }
    return panels;
  }

  window.DinoAlienGames.register("sequence_35", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const n = Math.max(3, Math.min(5, Math.floor(Number(p.gridSize) || 4)));
      return {
        W, H, safeTop,
        n,
        totalPanels: n * n,
        panels: buildPanels(n),
        nextNum: 1,
        combo: 0,
        comboTimer: 0,
        errors: 0,
        cursorX: 0,
        cursorY: 0,
        waves: [],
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
      if (s.comboTimer > 0) {
        s.comboTimer = Math.max(0, s.comboTimer - dt);
        if (s.comboTimer <= 0) s.combo = 0;
      }

      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      const lay = computeLayout(s.W, s.H, safeTop, s.n);

      for (const pn of s.panels) {
        if (pn.popT > 0) pn.popT = Math.max(0, pn.popT - dt * 3.5);
        if (pn.errT > 0) pn.errT = Math.max(0, pn.errT - dt * 2.8);
      }
      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.r += 240 * dt;
        w.a -= 2.1 * dt;
        if (w.a <= 0) s.waves.splice(i, 1);
      }

      const activatePanel = (gx, gy) => {
        if (gx < 0 || gx >= s.n || gy < 0 || gy >= s.n) return;
        const pn = s.panels[gy * s.n + gx];
        if (!pn || pn.done) return;

        const cx = lay.ox + (gx + 0.5) * lay.cell;
        const cy = lay.oy + (gy + 0.5) * lay.cell;

        if (pn.num === s.nextNum) {
          pn.done = true;
          pn.popT = 1;
          s.combo = s.comboTimer > 0 ? Math.min(8, s.combo + 1) : 1;
          s.comboTimer = 1.6;
          const pts = 18 + s.combo * 3;
          s.score += pts;
          api.addScore(pts);
          s.waves.push({ x: cx, y: cy, r: lay.cell * 0.25, a: 0.95, col: pn.col });

          if (s.nextNum % 4 === 0) {
            s.dinosSaved += 1;
            api.saveDino(1);
          }

          if (api.audio) {
            if (typeof api.audio.playNote === "function") {
              api.audio.playNote(280 + s.nextNum * 28, 0.11, "triangle");
            } else {
              api.audio.playCoin();
            }
          }

          s.nextNum += 1;
          api.setProgress((s.nextNum - 1) / s.totalPanels);

          if (s.nextNum > s.totalPanels) {
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 2);
            if (timeBonus > 0) {
              s.score += timeBonus;
              api.addScore(timeBonus);
            }
            if (api.audio) api.audio.playCoin();
            api.win("Séquence 1→" + s.totalPanels + " validée !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.errors === 0
            });
          }
        } else {
          pn.errT = 1;
          s.combo = 0;
          s.comboTimer = 0;
          s.errors += 1;
          if (api.audio) api.audio.playFail();
        }
      };

      if (input.justKeys.left) s.cursorX = (s.cursorX + s.n - 1) % s.n;
      if (input.justKeys.right) s.cursorX = (s.cursorX + 1) % s.n;
      if (input.justKeys.up) s.cursorY = (s.cursorY + s.n - 1) % s.n;
      if (input.justKeys.down) s.cursorY = (s.cursorY + 1) % s.n;
      if (input.justKeys.action) activatePanel(s.cursorX, s.cursorY);

      if (input.justDown) {
        const gx = Math.floor((input.x - lay.ox) / lay.cell);
        const gy = Math.floor((input.y - lay.oy) / lay.cell);
        if (gx >= 0 && gx < s.n && gy >= 0 && gy < s.n) {
          s.cursorX = gx;
          s.cursorY = gy;
          activatePanel(gx, gy);
        }
      }
    },
    draw(ctx, s) {
      const lay = computeLayout(s.W, s.H, s.safeTop, s.n);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#050b16");
      bg.addColorStop(1, "#0f172a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.fillStyle = "#081224";
      ctx.strokeStyle = "#164e63";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(lay.ox - 8, lay.oy - 8, lay.total + 16, lay.total + 16, 14);
      ctx.fill();
      ctx.stroke();

      for (const pn of s.panels) {
        const pad = Math.max(4, Math.floor(lay.cell * 0.08));
        const cx = lay.ox + (pn.gx + 0.5) * lay.cell;
        const cy = lay.oy + (pn.gy + 0.5) * lay.cell;
        const bw = lay.cell - pad * 2;
        const scale = pn.done ? (1 + Math.sin(pn.popT * Math.PI) * 0.18) : 1;
        const isCursor = pn.gx === s.cursorX && pn.gy === s.cursorY;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale, scale);

        if (pn.errT > 0) {
          ctx.fillStyle = "#7f1d1d";
          ctx.strokeStyle = "#f87171";
        } else if (pn.done) {
          ctx.fillStyle = "rgba(34, 197, 94, 0.25)";
          ctx.strokeStyle = "#4ade80";
        } else {
          ctx.fillStyle = "#0f1e36";
          ctx.strokeStyle = pn.col;
        }
        ctx.lineWidth = isCursor ? 3.5 : 2.2;
        ctx.beginPath();
        ctx.roundRect(-bw * 0.5, -bw * 0.5, bw, bw, 10);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = pn.done ? "#4ade80" : (pn.errT > 0 ? "#fecaca" : "#e0f2fe");
        ctx.font = "900 " + Math.max(18, Math.floor(bw * 0.4)) + "px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(pn.num), 0, 1);
        ctx.textBaseline = "alphabetic";
        ctx.restore();
      }

      for (const w of s.waves) {
        ctx.strokeStyle = w.col;
        ctx.globalAlpha = Math.max(0, w.a);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (window.DinoAlienVisuals) {
        const yBot = Math.min(s.H - 28, lay.oy + lay.total + 28);
        window.DinoAlienVisuals.drawAlienHero(ctx, 42, yBot, { scale: 0.5, time: s.time });
        window.DinoAlienVisuals.drawDino(ctx, s.W - 44, yBot, { scale: 0.48, time: s.time, flipX: true });
      }

      const nextShow = Math.min(s.totalPanels, s.nextNum);
      ctx.fillStyle = "#67e8f9";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🔢 Cible: " + nextShow + "/" + s.totalPanels + (s.combo > 1 ? "  ⚡×" + s.combo : "") + "  •  ⭐ " + s.score, 22, lay.hudY);
    }
  });
})();
