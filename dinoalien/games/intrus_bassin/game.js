// Chasse à l'Intrus — Bassin Caméléon (games/intrus_bassin/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const PALETTES = [
    { body: "#22d3ee", crest: "#0284c7", altBody: "#fb7185", altCrest: "#facc15" },
    { body: "#34d399", crest: "#059669", altBody: "#f472b6", altCrest: "#fde047" },
    { body: "#818cf8", crest: "#4f46e5", altBody: "#fbbf24", altCrest: "#f97316" },
    { body: "#38bdf8", crest: "#0369a1", altBody: "#a3e635", altCrest: "#ef4444" }
  ];

  const ANOMALIES = ["color", "glasses", "antenna", "reverse", "aura"];

  function computeBounds(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const minX = 34;
    const maxX = Math.max(minX + 80, W - 34);
    const minY = hudY + 34;
    const maxY = Math.max(minY + 120, H - 34);
    return { top, hudY, minX, maxX, minY, maxY };
  }

  function spawnRound(round, W, H, safeTop) {
    const b = computeBounds(W, H, safeTop);
    const counts = [9, 11, 14, 17, 19, 22];
    const count = counts[Math.min(counts.length - 1, round - 1)];
    const pal = PALETTES[(round - 1) % PALETTES.length];
    const anomaly = ANOMALIES[(round - 1) % ANOMALIES.length];
    const groupDir = round % 2 === 0 ? -1 : 1;
    const intruderIdx = Math.floor(Math.random() * count);
    const swimmers = [];

    for (let i = 0; i < count; i++) {
      const isIntruder = i === intruderIdx;
      const dir = (isIntruder && anomaly === "reverse") ? -groupDir : groupDir;
      const spd = (46 + round * 9 + Math.random() * 24) * dir;
      const x = b.minX + 18 + Math.random() * Math.max(40, b.maxX - b.minX - 36);
      const y = b.minY + 18 + Math.random() * Math.max(40, b.maxY - b.minY - 36);
      swimmers.push({
        x, y,
        vx: spd,
        vy: (Math.random() - 0.5) * (24 + round * 5),
        r: Math.max(17, Math.min(25, (Math.min(W, H) / 24))),
        phase: Math.random() * Math.PI * 2,
        isIntruder,
        anomaly: isIntruder ? anomaly : "none",
        bodyCol: (isIntruder && anomaly === "color") ? pal.altBody : pal.body,
        crestCol: (isIntruder && anomaly === "color") ? pal.altCrest : pal.crest,
        errT: 0
      });
    }
    return { swimmers, anomaly };
  }

  window.DinoAlienGames.register("intrus_bassin", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetRounds = Math.max(3, Math.floor(Number(p.targetRounds) || 6));
      const maxErrors = Math.max(1, Math.floor(Number(p.maxErrors) || 3));
      const r1 = spawnRound(1, W, H, safeTop);
      return {
        W, H, safeTop,
        targetRounds,
        round: 1,
        maxErrors,
        errors: 0,
        swimmers: r1.swimmers,
        anomaly: r1.anomaly,
        roundElapsed: 0,
        ripples: [],
        cursorX: W * 0.5,
        cursorY: Math.max(safeTop + 80, H * 0.55),
        flashErrT: 0,
        score: 0,
        dinosSaved: 0,
        time: 0
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const b = computeBounds(W, H, s.safeTop);
      s.cursorX = Math.max(b.minX, Math.min(b.maxX, s.cursorX * sx));
      s.cursorY = Math.max(b.minY, Math.min(b.maxY, s.cursorY * sy));
      for (const sw of s.swimmers) {
        sw.x = Math.max(b.minX + 10, Math.min(b.maxX - 10, sw.x * sx));
        sw.y = Math.max(b.minY + 10, Math.min(b.maxY - 10, sw.y * sy));
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      s.roundElapsed += dt;
      if (s.flashErrT > 0) s.flashErrT = Math.max(0, s.flashErrT - dt);

      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      const b = computeBounds(s.W, s.H, safeTop);

      // Déplacement curseur clavier
      const kSpd = 340;
      if (input.keys.left) s.cursorX -= kSpd * dt;
      if (input.keys.right) s.cursorX += kSpd * dt;
      if (input.keys.up) s.cursorY -= kSpd * dt;
      if (input.keys.down) s.cursorY += kSpd * dt;
      s.cursorX = Math.max(b.minX, Math.min(b.maxX, s.cursorX));
      s.cursorY = Math.max(b.minY, Math.min(b.maxY, s.cursorY));

      for (const sw of s.swimmers) {
        if (sw.errT > 0) sw.errT = Math.max(0, sw.errT - dt);
        sw.x += sw.vx * dt;
        sw.y += sw.vy * dt + Math.sin(s.time * 3 + sw.phase) * 14 * dt;

        if (sw.x < b.minX) { sw.x = b.minX; sw.vx = Math.abs(sw.vx); }
        if (sw.x > b.maxX) { sw.x = b.maxX; sw.vx = -Math.abs(sw.vx); }
        if (sw.y < b.minY) { sw.y = b.minY; sw.vy = Math.abs(sw.vy); }
        if (sw.y > b.maxY) { sw.y = b.maxY; sw.vy = -Math.abs(sw.vy); }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 140 * dt;
        rp.a -= 2.2 * dt;
        if (rp.a <= 0) s.ripples.splice(i, 1);
      }

      const trySelect = (px, py) => {
        s.ripples.push({ x: px, y: py, r: 6, a: 0.85, col: "#38bdf8" });
        let hit = null;
        let bestD = Infinity;
        for (const sw of s.swimmers) {
          const d = Math.hypot(px - sw.x, py - sw.y);
          if (d <= sw.r + 14) {
            if (sw.isIntruder) { hit = sw; break; }
            if (d < bestD) { bestD = d; hit = sw; }
          }
        }
        if (!hit) return;

        if (hit.isIntruder) {
          const speedBonus = Math.round(Math.max(0, 6 - s.roundElapsed) * 3);
          const pts = 50 + speedBonus;
          s.score += pts;
          s.dinosSaved += 1;
          api.addScore(pts);
          api.saveDino(1);
          api.setProgress(s.round / s.targetRounds);
          s.ripples.push({ x: hit.x, y: hit.y, r: 10, a: 1, col: "#4ade80" });
          if (api.audio) api.audio.playCoin();

          if (s.round >= s.targetRounds) {
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 2);
            if (timeBonus > 0) {
              s.score += timeBonus;
              api.addScore(timeBonus);
            }
            api.win("Tous les intrus repérés !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.errors === 0
            });
            return;
          }

          s.round += 1;
          s.roundElapsed = 0;
          const next = spawnRound(s.round, s.W, s.H, safeTop);
          s.swimmers = next.swimmers;
          s.anomaly = next.anomaly;
        } else {
          hit.errT = 0.45;
          s.errors += 1;
          s.flashErrT = 0.28;
          s.ripples.push({ x: hit.x, y: hit.y, r: 10, a: 0.9, col: "#fb7185" });
          if (api.audio) api.audio.playFail();
          if (s.errors >= s.maxErrors) {
            api.fail("Trop d'erreurs dans le bassin !", {
              score: s.score,
              dinosSaved: s.dinosSaved
            });
          }
        }
      };

      if (input.justDown) {
        s.cursorX = input.x;
        s.cursorY = input.y;
        trySelect(input.x, input.y);
      } else if (input.justKeys.action) {
        trySelect(s.cursorX, s.cursorY);
      }
    },
    draw(ctx, s) {
      const b = computeBounds(s.W, s.H, s.safeTop);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#042f4b");
      bg.addColorStop(1, "#075985");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Caustiques cristallines du bassin
      ctx.strokeStyle = "rgba(186, 230, 253, 0.14)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const wy = b.minY + ((i + 0.5) / 6) * (b.maxY - b.minY);
        ctx.beginPath();
        for (let x = 20; x <= s.W - 20; x += 30) {
          const y = wy + Math.sin(x * 0.03 + s.time * 2 + i) * 7;
          if (x === 20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Dino-poissons nageurs
      for (const sw of s.swimmers) {
        const dir = sw.vx >= 0 ? 1 : -1;
        const wag = Math.sin(s.time * 10 + sw.phase) * 5;
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.scale(dir, 1);

        if (sw.anomaly === "aura") {
          ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
          ctx.beginPath();
          ctx.arc(0, 0, sw.r * 1.45, 0, Math.PI * 2);
          ctx.fill();
        }

        // Queue
        ctx.fillStyle = sw.errT > 0 ? "#ef4444" : sw.crestCol;
        ctx.beginPath();
        ctx.moveTo(-sw.r * 0.65, 0);
        ctx.lineTo(-sw.r * 1.35, -sw.r * 0.5 + wag * 0.6);
        ctx.lineTo(-sw.r * 1.35, sw.r * 0.5 + wag * 0.6);
        ctx.closePath();
        ctx.fill();

        // Crête dorsale dino
        ctx.fillStyle = sw.crestCol;
        ctx.beginPath();
        ctx.moveTo(-6, -sw.r * 0.65);
        ctx.lineTo(-1, -sw.r * 1.08);
        ctx.lineTo(5, -sw.r * 0.65);
        ctx.closePath();
        ctx.fill();

        // Corps
        ctx.fillStyle = sw.errT > 0 ? "#fb7185" : sw.bodyCol;
        ctx.strokeStyle = "#082f49";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, sw.r, sw.r * 0.68, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Oeil
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(sw.r * 0.42, -sw.r * 0.16, sw.r * 0.22, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(sw.r * 0.47, -sw.r * 0.16, sw.r * 0.11, 0, Math.PI * 2);
        ctx.fill();

        // Anomalies spéciales
        if (sw.anomaly === "glasses") {
          ctx.fillStyle = "#0f172a";
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2;
          ctx.fillRect(sw.r * 0.16, -sw.r * 0.36, sw.r * 0.58, sw.r * 0.32);
          ctx.strokeRect(sw.r * 0.16, -sw.r * 0.36, sw.r * 0.58, sw.r * 0.32);
        } else if (sw.anomaly === "antenna") {
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(sw.r * 0.25, -sw.r * 0.6);
          ctx.quadraticCurveTo(sw.r * 0.55, -sw.r * 1.2, sw.r * 0.72, -sw.r * 1.15);
          ctx.stroke();
          ctx.fillStyle = "#4ade80";
          ctx.beginPath();
          ctx.arc(sw.r * 0.72, -sw.r * 1.15, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const rp of s.ripples) {
        ctx.strokeStyle = rp.col;
        ctx.globalAlpha = Math.max(0, rp.a);
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.W - 36, s.H - 36, { scale: 0.54, time: s.time });
        window.DinoAlienVisuals.drawDino(ctx, 40, s.H - 36, { scale: 0.52, time: s.time });
      }

      if (s.flashErrT > 0) {
        ctx.fillStyle = "rgba(239, 68, 68, " + (s.flashErrT * 0.7) + ")";
        ctx.fillRect(0, 0, s.W, s.H);
      }

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      const hearts = Math.max(0, s.maxErrors - s.errors);
      ctx.fillText("🔍 Manche " + s.round + "/" + s.targetRounds + "  •  Essais " + "💙".repeat(hearts) + "  •  ⭐ " + s.score, 22, b.hudY);
    }
  });
})();
