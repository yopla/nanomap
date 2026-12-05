// Simon Cristaux — Écho Spatial (games/simon_cristaux/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const CRYSTALS = [
    { color: "#0284c7", lit: "#38bdf8", glow: "#bae6fd", freq: 261.63, label: "←" },
    { color: "#db2777", lit: "#f472b6", glow: "#fbcfe8", freq: 329.63, label: "↑" },
    { color: "#ca8a04", lit: "#facc15", glow: "#fef08a", freq: 392.00, label: "↓" },
    { color: "#16a34a", lit: "#4ade80", glow: "#bbf7d0", freq: 523.25, label: "→" }
  ];

  function playCrystalTone(s, api, drawApi, idx, dur) {
    const a = (api && api.audio) || (drawApi && drawApi.audio) || s.audio;
    if (!a) return;
    const freq = CRYSTALS[idx] ? CRYSTALS[idx].freq : 200;
    try {
      if (typeof a.playNote === "function") a.playNote(freq, dur || 0.2, "sine");
      else if (typeof a.tone === "function") a.tone(freq, dur || 0.2);
      else if (typeof a.beep === "function") a.beep(freq, dur || 0.2);
    } catch (_) {}
  }

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 46;
    const availW = Math.max(200, (s.W || 600) - 36);
    const availH = Math.max(200, (s.H || 600) - topY - 40);
    const box = Math.min(availW, availH, 380);
    const gap = Math.max(12, box * 0.06);
    const padSize = (box - gap) * 0.5;
    const ox = ((s.W || 600) - box) * 0.5;
    const oy = topY + (availH - box) * 0.5;
    const pads = [
      { x: ox, y: oy, w: padSize, h: padSize },
      { x: ox + padSize + gap, y: oy, w: padSize, h: padSize },
      { x: ox, y: oy + padSize + gap, w: padSize, h: padSize },
      { x: ox + padSize + gap, y: oy + padSize + gap, w: padSize, h: padSize }
    ];
    return { safeTop, hudY: Math.round(safeTop + 20), box, ox, oy, pads };
  }

  function appendRandomNote(seq) {
    let next = Math.floor(Math.random() * 4);
    if (seq.length >= 2 && seq[seq.length - 1] === next && seq[seq.length - 2] === next) {
      next = (next + 1 + Math.floor(Math.random() * 3)) % 4;
    }
    seq.push(next);
  }

  function startShow(s) {
    s.phase = "show";
    s.showIdx = 0;
    s.showTimer = 0.25;
    s.showLit = false;
    s.activePad = -1;
    s.playerIdx = 0;
  }

  function handleCrystalInput(s, idx, api) {
    if (s.phase !== "input" || s.done) return;
    s.activePad = idx;
    s.padTimer = 0.2;
    playCrystalTone(s, api, null, idx, 0.18);

    if (idx === s.seq[s.playerIdx]) {
      s.playerIdx += 1;
      s.score += 15;
      if (api && api.addScore) api.addScore(15);

      if (s.playerIdx >= s.seq.length) {
        if (s.seq.length >= s.targetLength) {
          s.done = true;
          const bonus = 100 + s.lives * 30;
          s.score += bonus;
          if (api && api.addScore) api.addScore(bonus);
          if (api && api.saveDino) api.saveDino(2);
          if (api && api.setProgress) api.setProgress(1);
          if (api && api.win) {
            api.win("Mélodie des cristaux maîtrisée !", {
              dinosSaved: 2,
              perfect: s.lives === s.maxLives,
              stars: s.lives === s.maxLives ? 10 : undefined
            });
          }
        } else {
          if (api && api.saveDino) api.saveDino(1);
          appendRandomNote(s.seq);
          s.phase = "pause";
          s.phaseTimer = 0.45;
        }
      }
    } else {
      s.lives -= 1;
      s.errorFlash = 0.45;
      playCrystalTone(s, api, null, -1, 0.22);
      if (s.lives <= 0) {
        s.done = true;
        if (api && api.fail) {
          api.fail("Fausse note fatale ! (Séquence " + s.seq.length + "/" + s.targetLength + ")", { score: s.score });
        }
      } else {
        s.phase = "retry";
        s.phaseTimer = 0.65;
      }
    }
  }

  window.DinoAlienGames.register("simon_cristaux", {
    init(env) {
      const p = (env && env.params) || {};
      const startLength = Math.max(2, Math.min(4, Math.floor(Number(p.startLength) || 3)));
      const targetLength = Math.max(startLength + 2, Math.min(10, Math.floor(Number(p.targetLength) || 8)));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 2));
      const seq = [];
      for (let i = 0; i < startLength; i++) appendRandomNote(seq);
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        audio: env && env.audio,
        startLength,
        targetLength,
        seq,
        maxLives,
        lives: maxLives,
        phase: "show",
        showIdx: 0,
        showTimer: 0.35,
        showLit: false,
        phaseTimer: 0,
        playerIdx: 0,
        activePad: -1,
        padTimer: 0,
        errorFlash: 0,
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
      if (s.padTimer > 0) {
        s.padTimer -= dt;
        if (s.padTimer <= 0 && s.phase !== "show") s.activePad = -1;
      }
      if (s.errorFlash > 0) s.errorFlash = Math.max(0, s.errorFlash - dt);

      const roundsTotal = Math.max(1, s.targetLength - s.startLength + 1);
      const roundDone = Math.max(0, s.seq.length - s.startLength);
      const frac = s.phase === "input" ? (s.playerIdx / Math.max(1, s.seq.length)) : 0;
      if (api && api.setProgress) {
        api.setProgress(s.done ? 1 : Math.min(1, (roundDone + frac) / roundsTotal));
      }
      if (s.done) return;

      if (s.phase === "pause" || s.phase === "retry") {
        s.phaseTimer -= dt;
        if (s.phaseTimer <= 0) startShow(s);
        return;
      }

      if (s.phase === "show") {
        s.showTimer -= dt;
        if (s.showTimer <= 0) {
          const speedFactor = Math.max(0.75, 1 - (s.seq.length - s.startLength) * 0.04);
          if (!s.showLit) {
            if (s.showIdx >= s.seq.length) {
              s.activePad = -1;
              s.phase = "input";
              s.playerIdx = 0;
              return;
            }
            const padIdx = s.seq[s.showIdx];
            s.activePad = padIdx;
            s.showLit = true;
            s.showTimer = 0.25 * speedFactor;
            playCrystalTone(s, api, null, padIdx, 0.2 * speedFactor);
          } else {
            s.activePad = -1;
            s.showLit = false;
            s.showIdx += 1;
            s.showTimer = 0.13 * speedFactor;
          }
        }
        return;
      }

      // Phase input
      const lay = getLayout(s);
      if (input.justDown) {
        for (let i = 0; i < 4; i++) {
          const r = lay.pads[i];
          if (input.x >= r.x && input.x <= r.x + r.w && input.y >= r.y && input.y <= r.y + r.h) {
            handleCrystalInput(s, i, api);
            return;
          }
        }
      }

      const jk = input.justKeys || {};
      if (jk.left) handleCrystalInput(s, 0, api);
      else if (jk.up) handleCrystalInput(s, 1, api);
      else if (jk.down) handleCrystalInput(s, 2, api);
      else if (jk.right) handleCrystalInput(s, 3, api);
    },

    draw(ctx, s) {
      const lay = getLayout(s);
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.52, 20, s.W * 0.5, s.H * 0.52, Math.max(s.W, s.H) * 0.72);
      bg.addColorStop(0, s.errorFlash > 0 ? "#450a0a" : "#0f172a");
      bg.addColorStop(1, "#030712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, Math.max(44, lay.ox - 28), lay.oy + lay.box * 0.5, { scale: 0.62, time: s.time });
      }

      for (let i = 0; i < 4; i++) {
        const pad = lay.pads[i];
        const cr = CRYSTALS[i];
        const isLit = s.activePad === i;
        const cx = pad.x + pad.w * 0.5;
        const cy = pad.y + pad.h * 0.5;
        const rad = pad.w * 0.44;

        ctx.save();
        if (isLit) {
          ctx.fillStyle = cr.glow;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.arc(cx, cy, rad * 1.25, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        ctx.fillStyle = isLit ? cr.lit : cr.color;
        ctx.strokeStyle = isLit ? "#ffffff" : cr.glow;
        ctx.lineWidth = isLit ? 4 : 2.5;
        ctx.beginPath();
        // Forme cristal octogonal
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3 - Math.PI / 6;
          const rx = cx + Math.cos(a) * rad * (isLit ? 1.05 : 0.94);
          const ry = cy + Math.sin(a) * rad * (isLit ? 1.05 : 0.94);
          if (k === 0) ctx.moveTo(rx, ry); else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = isLit ? "#0f172a" : "rgba(255,255,255,0.65)";
        ctx.font = "900 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(cr.label, cx, cy);
        ctx.restore();
      }

      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#bbf7d0";
      ctx.fillText("🔮 Séquence " + s.seq.length + "/" + s.targetLength, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.lives <= 1 ? "#fca5a5" : "#fde047";
      ctx.fillText("Vies: " + "❤️".repeat(Math.max(0, s.lives)), s.W - 18, lay.hudY);

      ctx.textAlign = "center";
      ctx.font = "800 14px system-ui, sans-serif";
      let msg = "Observe la mélodie...";
      let col = "#7dd3fc";
      if (s.phase === "input") {
        msg = "À toi ! (" + s.playerIdx + "/" + s.seq.length + ")";
        col = "#4ade80";
      } else if (s.phase === "retry") {
        msg = "Oups ! Re-regarde la séquence...";
        col = "#fca5a5";
      }
      ctx.fillStyle = col;
      ctx.fillText(msg, s.W * 0.5, lay.oy + lay.box + 22);
    }
  });
})();
