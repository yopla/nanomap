// Coffre-Fort Dynamo — Cadran Rotatif (games/coffre_dynamo/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function normAngle(a) {
    let r = a % (Math.PI * 2);
    if (r < -Math.PI) r += Math.PI * 2;
    if (r > Math.PI) r -= Math.PI * 2;
    return r;
  }

  function nextTargetAngle(currentAngle) {
    const offset = 1.25 + Math.random() * (Math.PI * 1.35);
    const dir = Math.random() < 0.5 ? 1 : -1;
    return normAngle(currentAngle + dir * offset);
  }

  function computeLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const playTop = hudY + 26;
    const playH = Math.max(180, H - playTop - 20);
    const cx = W * 0.5;
    const cy = playTop + playH * 0.52;
    const radius = Math.max(68, Math.min(168, Math.min(W * 0.36, playH * 0.41)));
    return { top, hudY, cx, cy, radius };
  }

  window.DinoAlienGames.register("coffre_dynamo", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetLocks = Math.max(2, Math.floor(Number(p.targetLocks) || 4));
      const holdReq = Math.max(0.35, Number(p.holdDuration) || 0.65);
      const baseTol = Math.max(0.14, Number(p.toleranceRad) || 0.22);
      const angle = -Math.PI * 0.5;
      return {
        W, H, safeTop,
        targetLocks,
        holdReq,
        baseTol,
        tol: baseTol,
        locksDone: 0,
        angle,
        omega: 0,
        targetAngle: nextTargetAngle(angle),
        holdT: 0,
        lockElapsed: 0,
        lastBucket: Math.floor(angle / 0.26),
        dragging: false,
        prevPtrX: W * 0.5,
        prevPtrY: H * 0.5,
        flashT: 0,
        unlockPulse: 0,
        sparks: [],
        score: 0,
        dinosSaved: 0,
        perfectEligible: true,
        wasInZone: false,
        time: 0
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      const lay = computeLayout(W, H, s.safeTop);
      s.prevPtrX = Math.max(0, Math.min(W, s.prevPtrX));
      s.prevPtrY = Math.max(lay.top, Math.min(H, s.prevPtrY));
    },
    update(dt, s, input, api) {
      s.time += dt;
      s.lockElapsed += dt;
      if (s.flashT > 0) s.flashT = Math.max(0, s.flashT - dt);
      if (s.unlockPulse > 0) s.unlockPulse = Math.max(0, s.unlockPulse - dt);

      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);
      const lay = computeLayout(s.W, s.H, safeTop);

      if (input.justDown) {
        s.dragging = true;
        s.prevPtrX = input.x;
        s.prevPtrY = input.y;
      }
      if (input.justUp || !input.down) {
        s.dragging = false;
      }

      if (s.dragging && input.down) {
        const rx = s.prevPtrX - lay.cx;
        const ry = s.prevPtrY - lay.cy;
        const dx = input.x - s.prevPtrX;
        const dy = input.y - s.prevPtrY;
        const r2 = Math.max(900, rx * rx + ry * ry);
        const dAngle = (rx * dy - ry * dx) / r2;
        if (Math.abs(dAngle) > 0.0002) {
          s.angle = normAngle(s.angle + dAngle * 1.18);
          s.omega = Math.max(-14, Math.min(14, (dAngle / Math.max(0.008, dt)) * 0.55));
        }
        s.prevPtrX = input.x;
        s.prevPtrY = input.y;
      }

      let keyDir = 0;
      if (input.keys.left) keyDir -= 1;
      if (input.keys.right) keyDir += 1;
      if (keyDir !== 0) {
        s.omega += keyDir * 11.5 * dt;
      }

      s.angle = normAngle(s.angle + s.omega * dt);
      s.omega *= Math.pow(0.11, dt);
      if (Math.abs(s.omega) < 0.02) s.omega = 0;

      const diff = Math.abs(normAngle(s.angle - s.targetAngle));
      const inZone = diff <= s.tol;

      if (s.wasInZone && !inZone && s.holdT > 0.12) {
        s.perfectEligible = false;
      }
      s.wasInZone = inZone;

      const bucket = Math.floor(s.angle / 0.26);
      if (bucket !== s.lastBucket && Math.abs(s.omega) > 0.18) {
        s.lastBucket = bucket;
        if (api.audio) {
          if (diff < s.tol * 2.1 && typeof api.audio.playNote === "function") {
            api.audio.playNote(inZone ? 860 : 620, 0.045, "triangle");
          } else {
            api.audio.playTick();
          }
        }
      }

      if (inZone && Math.abs(s.omega) < 2.4) {
        s.holdT = Math.min(s.holdReq, s.holdT + dt);
        if (s.holdT >= s.holdReq) {
          s.locksDone += 1;
          s.dinosSaved += 1;
          const speedBonus = Math.round(Math.max(0, 12 - s.lockElapsed) * 3);
          const pts = 80 + speedBonus;
          s.score += pts;
          api.addScore(pts);
          api.saveDino(1);
          api.setProgress(s.locksDone / s.targetLocks);
          s.flashT = 0.45;
          s.unlockPulse = 0.5;
          if (api.audio) api.audio.playCoin();

          for (let i = 0; i < 16; i++) {
            const a = (Math.PI * 2 * i) / 16 + Math.random() * 0.25;
            const sp = 90 + Math.random() * 140;
            s.sparks.push({
              x: lay.cx + Math.cos(s.targetAngle) * lay.radius,
              y: lay.cy + Math.sin(s.targetAngle) * lay.radius,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              life: 0.45 + Math.random() * 0.2,
              col: i % 2 === 0 ? "#4ade80" : "#facc15"
            });
          }

          if (s.locksDone >= s.targetLocks) {
            const timeBonus = Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
            if (timeBonus > 0) {
              s.score += timeBonus;
              api.addScore(timeBonus);
            }
            api.win("Coffre-fort déverrouillé !", {
              score: s.score,
              dinosSaved: s.dinosSaved,
              perfect: s.perfectEligible && (Number(api.remaining) || 0) >= 6
            });
            return;
          }

          s.holdT = 0;
          s.lockElapsed = 0;
          s.wasInZone = false;
          s.tol = Math.max(0.15, s.baseTol - s.locksDone * 0.015);
          s.targetAngle = nextTargetAngle(s.angle);
        }
      } else {
        s.holdT = Math.max(0, s.holdT - dt * 1.6);
      }

      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s) {
      const lay = computeLayout(s.W, s.H, s.safeTop);
      const { cx, cy, radius, hudY } = lay;

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#090f1d");
      bg.addColorStop(1, "#172033");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Porte blindée du coffre
      const doorSize = radius * 2.38;
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(cx - doorSize * 0.5, cy - doorSize * 0.5, doorSize, doorSize, 26);
      ctx.fill();
      ctx.stroke();

      // 4 verrous latéraux qui se rétractent
      for (let i = 0; i < s.targetLocks; i++) {
        const sideAng = (i * Math.PI) / 2 - Math.PI / 4;
        const unlocked = i < s.locksDone;
        const dist = radius * 1.12 + (unlocked ? 10 : 0);
        const bx = cx + Math.cos(sideAng) * dist;
        const by = cy + Math.sin(sideAng) * dist;
        ctx.fillStyle = unlocked ? "#4ade80" : "#64748b";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(bx, by, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      const diff = Math.abs(normAngle(s.angle - s.targetAngle));
      const inZone = diff <= s.tol;

      // Zone verte cible
      ctx.strokeStyle = inZone ? "#4ade80" : "rgba(74, 222, 128, 0.42)";
      ctx.lineWidth = 24;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy, radius, s.targetAngle - s.tol, s.targetAngle + s.tol);
      ctx.stroke();
      ctx.lineCap = "butt";

      // Couronne externe du cadran
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, 0, Math.PI * 2);
      ctx.stroke();

      // Graduations & rayons métalliques qui tournent
      for (let k = 0; k < 24; k++) {
        const a = s.angle + (k * Math.PI * 2) / 24;
        const major = k % 6 === 0;
        ctx.strokeStyle = major ? "#facc15" : "rgba(226,232,240,0.3)";
        ctx.lineWidth = major ? 3.5 : 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (radius - (major ? 14 : 9)), cy + Math.sin(a) * (radius - (major ? 14 : 9)));
        ctx.lineTo(cx + Math.cos(a) * (radius + 9), cy + Math.sin(a) * (radius + 9));
        ctx.stroke();
      }

      // Rayons intérieurs de la grosse roue
      ctx.strokeStyle = "#475569";
      ctx.lineWidth = 10;
      for (let k = 0; k < 4; k++) {
        const a = s.angle + (k * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 28, cy + Math.sin(a) * 28);
        ctx.lineTo(cx + Math.cos(a) * (radius - 12), cy + Math.sin(a) * (radius - 12));
        ctx.stroke();
      }

      // Anneau de maintien 0.65s
      const holdRatio = Math.min(1, s.holdT / s.holdReq);
      if (holdRatio > 0) {
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, radius * 0.56, -Math.PI / 2, -Math.PI / 2 + holdRatio * Math.PI * 2);
        ctx.stroke();
      }

      // Repère mobile sur le cadran
      const pinX = cx + Math.cos(s.angle) * radius;
      const pinY = cy + Math.sin(s.angle) * radius;
      ctx.fillStyle = inZone ? "#4ade80" : "#facc15";
      ctx.strokeStyle = "#090f1d";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(pinX, pinY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Moyeu central
      ctx.fillStyle = s.flashT > 0 ? "#14532d" : "#0f172a";
      ctx.strokeStyle = inZone ? "#4ade80" : "#facc15";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.locksDone + "/" + s.targetLocks, cx, cy);
      ctx.textBaseline = "alphabetic";

      if (window.DinoAlienVisuals) {
        const heroX = Math.max(38, cx - doorSize * 0.5 - 26);
        const heroY = Math.min(s.H - 42, cy + doorSize * 0.32);
        if (s.W >= 480) {
          window.DinoAlienVisuals.drawAlienHero(ctx, heroX, heroY, { scale: 0.78, time: s.time });
          window.DinoAlienVisuals.drawDino(ctx, Math.min(s.W - 42, cx + doorSize * 0.5 + 30), heroY, { scale: 0.72, time: s.time, flipX: true });
        } else {
          window.DinoAlienVisuals.drawAlienHero(ctx, 48, Math.min(s.H - 44, cy + radius + 54), { scale: 0.65, time: s.time });
          window.DinoAlienVisuals.drawDino(ctx, s.W - 50, Math.min(s.H - 44, cy + radius + 54), { scale: 0.62, time: s.time, flipX: true });
        }
      }

      for (const sp of s.sparks) {
        ctx.globalAlpha = Math.max(0, sp.life / 0.6);
        ctx.fillStyle = sp.col;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.fillStyle = "#fef08a";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🔐 Verrous " + s.locksDone + "/" + s.targetLocks + "  •  ⭐ " + s.score, 22, hudY);
    }
  });
})();
