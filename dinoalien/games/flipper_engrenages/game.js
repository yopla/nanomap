// Flipper Engrenages — Pachinko Dino (games/flipper_engrenages/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 360;
  const VH = 500;
  const NOTES = [329.63, 392.0, 440.0, 523.25, 587.33];

  function computeTransform(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 22);
    const playTop = hudY + 20;
    const playBot = H - 14;
    const availW = Math.max(180, W - 20);
    const availH = Math.max(220, playBot - playTop);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = (W - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { safeTop: top, hudY, scale, ox, oy };
  }

  function spawnBall(s) {
    if (s.ballsLeft <= 0) return null;
    s.ballsLeft--;
    const dir = s.ballsLeft % 2 === 0 ? -1 : 1;
    return {
      x: 180 + dir * 115,
      y: 150,
      vx: -dir * (145 + Math.random() * 55),
      vy: -250 - Math.random() * 50,
      r: 9,
      stallT: 0
    };
  }

  function collideCircle(b, cx, cy, cr, rest) {
    const dx = b.x - cx;
    const dy = b.y - cy;
    const dist = Math.hypot(dx, dy);
    const minD = b.r + cr;
    if (dist < minD && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = cx + nx * minD;
      b.y = cy + ny * minD;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= (1 + rest) * vn * nx;
        b.vy -= (1 + rest) * vn * ny;
        return true;
      }
    }
    return false;
  }

  function collideSegment(b, x1, y1, x2, y2, segR, rest, kickUp) {
    const sx = x2 - x1;
    const sy = y2 - y1;
    const len2 = sx * sx + sy * sy || 1;
    const t = Math.max(0, Math.min(1, ((b.x - x1) * sx + (b.y - y1) * sy) / len2));
    const px = x1 + sx * t;
    const py = y1 + sy * t;
    const dx = b.x - px;
    const dy = b.y - py;
    const dist = Math.hypot(dx, dy);
    const minD = b.r + segR;
    if (dist < minD && dist > 0.0001) {
      const nx = dx / dist;
      const ny = dy / dist;
      b.x = px + nx * minD;
      b.y = py + ny * minD;
      const vn = b.vx * nx + b.vy * ny;
      if (vn < 0) {
        b.vx -= (1 + rest) * vn * nx;
        b.vy -= (1 + rest) * vn * ny;
      }
      if (kickUp > 0) {
        b.vy = Math.min(b.vy, -kickUp * (0.65 + 0.35 * t));
        b.vx += nx * kickUp * 0.32;
      }
      return true;
    }
    return false;
  }

  function awardPoints(s, pts, api) {
    s.score += pts;
    if (api.addScore) api.addScore(pts);
    api.setProgress(Math.min(1, s.score / s.targetScore));
    if (s.score >= s.targetScore && !s.finished) {
      s.finished = true;
      s.dinosSaved += 1;
      if (api.saveDino) api.saveDino(1);
      api.win("Jackpot Flipper !", {
        score: s.score,
        dinosSaved: s.dinosSaved,
        perfect: s.ballsLost === 0
      });
    }
  }

  window.DinoAlienGames.register("flipper_engrenages", {
    init(env) {
      const p = env.params || {};
      const maxBalls = Math.max(2, Math.min(5, Math.floor(Number(p.balls) || 3)));
      const targetScore = Math.max(60, Number(p.targetScore) || 120);
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        maxBalls,
        ballsLeft: maxBalls,
        ballsLost: 0,
        targetScore,
        score: 0,
        dinosSaved: 0,
        ball: null,
        respawnTimer: 0,
        leftFlip: { x: 104, y: 438, len: 64, angle: 0.42, rest: 0.42, active: -0.54, movingUp: false },
        rightFlip: { x: 256, y: 438, len: 64, angle: Math.PI - 0.42, rest: Math.PI - 0.42, active: Math.PI + 0.54, movingUp: false },
        leftDown: false,
        rightDown: false,
        bumpers: [
          { x: 112, y: 138, r: 21, pts: 15, flash: 0, note: 0 },
          { x: 180, y: 96, r: 22, pts: 15, flash: 0, note: 2 },
          { x: 248, y: 138, r: 21, pts: 15, flash: 0, note: 4 },
          { x: 142, y: 222, r: 18, pts: 10, flash: 0, note: 1 },
          { x: 218, y: 222, r: 18, pts: 10, flash: 0, note: 3 }
        ],
        gears: [
          { x: 74, y: 292, r: 28, teeth: 6, angle: 0, angVel: 2.3 },
          { x: 286, y: 292, r: 28, teeth: 6, angle: 0.5, angVel: -2.3 }
        ],
        bells: [
          { x: 56, y: 168, r: 15, pts: 20, flash: 0 },
          { x: 304, y: 168, r: 15, pts: 20, flash: 0 }
        ],
        rings: [],
        time: 0,
        finished: false
      };
      state.ball = spawnBall(state);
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

      for (const bm of s.bumpers) bm.flash = Math.max(0, bm.flash - dt * 3.5);
      for (const bl of s.bells) bl.flash = Math.max(0, bl.flash - dt * 3.5);
      for (let i = s.rings.length - 1; i >= 0; i--) {
        s.rings[i].r += 75 * dt;
        s.rings[i].a -= 2.4 * dt;
        if (s.rings[i].a <= 0) s.rings.splice(i, 1);
      }

      if (s.finished) return;

      // Contrôles flippers : tactile gauche/droite + clavier G/D/Espace
      const ptrLeft = input.down && input.x < s.W * 0.5;
      const ptrRight = input.down && input.x >= s.W * 0.5;
      s.leftDown = Boolean(ptrLeft || input.keys.left || input.keys.action);
      s.rightDown = Boolean(ptrRight || input.keys.right || input.keys.action);

      // Mise à jour flippers
      const flipSpeed = 19;
      {
        const f = s.leftFlip;
        const target = s.leftDown ? f.active : f.rest;
        const prev = f.angle;
        if (f.angle > target) f.angle = Math.max(target, f.angle - flipSpeed * dt);
        else if (f.angle < target) f.angle = Math.min(target, f.angle + flipSpeed * dt);
        f.movingUp = f.angle < prev - 0.001;
      }
      {
        const f = s.rightFlip;
        const target = s.rightDown ? f.active : f.rest;
        const prev = f.angle;
        if (f.angle < target) f.angle = Math.min(target, f.angle + flipSpeed * dt);
        else if (f.angle > target) f.angle = Math.max(target, f.angle - flipSpeed * dt);
        f.movingUp = f.angle > prev + 0.001;
      }

      // Engrenages rotatifs
      for (const g of s.gears) g.angle += g.angVel * dt;

      if (!s.ball) {
        s.respawnTimer -= dt;
        if (s.respawnTimer <= 0) {
          s.ball = spawnBall(s);
          if (s.ball && api.audio && api.audio.playTick) api.audio.playTick();
        }
        return;
      }

      const b = s.ball;
      const sub = 4;
      const sdt = Math.min(0.033, dt) / sub;
      for (let step = 0; step < sub; step++) {
        b.vy += 460 * sdt;
        b.vx *= Math.pow(0.92, sdt);
        b.vy *= Math.pow(0.92, sdt);
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 620) {
          b.vx = (b.vx / spd) * 620;
          b.vy = (b.vy / spd) * 620;
        }
        b.x += b.vx * sdt;
        b.y += b.vy * sdt;

        // Murs latéraux + voûte arquée
        if (b.x < 18 + b.r) { b.x = 18 + b.r; b.vx = Math.abs(b.vx) * 0.85; }
        if (b.x > VW - 18 - b.r) { b.x = VW - 18 - b.r; b.vx = -Math.abs(b.vx) * 0.85; }
        if (b.y < 175) {
          const dx = b.x - 180;
          const dy = b.y - 175;
          const dist = Math.hypot(dx, dy);
          const maxR = 162 - b.r;
          if (dist > maxR && dist > 0.001) {
            const nx = -dx / dist;
            const ny = -dy / dist;
            b.x = 180 - nx * maxR;
            b.y = 175 - ny * maxR;
            const vn = b.vx * nx + b.vy * ny;
            if (vn < 0) {
              b.vx -= 1.82 * vn * nx;
              b.vy -= 1.82 * vn * ny;
            }
          }
        }

        // Guides entonnoir vers flippers
        collideSegment(b, 18, 392, 104, 438, 4, 0.82, 0);
        collideSegment(b, VW - 18, 392, 256, 438, 4, 0.82, 0);

        // Bumpers lumineux
        for (const bm of s.bumpers) {
          if (collideCircle(b, bm.x, bm.y, bm.r, 1.18)) {
            bm.flash = 1;
            const curS = Math.hypot(b.vx, b.vy);
            if (curS < 280) {
              const sc = 280 / Math.max(1, curS);
              b.vx *= sc; b.vy *= sc;
            }
            s.rings.push({ x: bm.x, y: bm.y, r: bm.r, a: 1, color: "#fde047" });
            if (api.audio && api.audio.playNote) api.audio.playNote(NOTES[bm.note % NOTES.length], 0.16, "triangle");
            awardPoints(s, bm.pts, api);
            if (s.finished) return;
          }
        }

        // Clochettes bonus
        for (const bl of s.bells) {
          if (collideCircle(b, bl.x, bl.y, bl.r, 1.15)) {
            if (bl.flash <= 0.1) {
              bl.flash = 1;
              s.dinosSaved += 1;
              if (api.saveDino) api.saveDino(1);
              s.rings.push({ x: bl.x, y: bl.y, r: bl.r, a: 1, color: "#34d399" });
              if (api.audio && api.audio.playCoin) api.audio.playCoin();
              awardPoints(s, bl.pts, api);
              if (s.finished) return;
            }
          }
        }

        // 2 Engrenages propulseurs
        for (const g of s.gears) {
          if (collideCircle(b, g.x, g.y, g.r * 0.72, 1.05)) {
            const kickDir = g.x < 180 ? 1 : -1;
            b.vx += kickDir * 120;
            b.vy = Math.min(b.vy, -240);
            s.rings.push({ x: g.x, y: g.y, r: g.r * 0.75, a: 0.9, color: "#38bdf8" });
            if (api.audio && api.audio.playTick) api.audio.playTick();
            awardPoints(s, 5, api);
            if (s.finished) return;
          }
        }

        // 2 Flippers
        for (const f of [s.leftFlip, s.rightFlip]) {
          const tx = f.x + Math.cos(f.angle) * f.len;
          const ty = f.y + Math.sin(f.angle) * f.len;
          const kick = f.movingUp ? 390 : 0;
          if (collideSegment(b, f.x, f.y, tx, ty, 6.5, f.movingUp ? 1.05 : 0.78, kick)) {
            if (f.movingUp && api.audio && api.audio.playTick) api.audio.playTick();
          }
        }
      }

      // Anti-blocage si bille immobile
      if (Math.hypot(b.vx, b.vy) < 30) {
        b.stallT += dt;
        if (b.stallT > 0.55) {
          b.vy -= 180;
          b.vx += (b.x < 180 ? 90 : -90);
          b.stallT = 0;
        }
      } else {
        b.stallT = 0;
      }

      // Perte de bille
      if (b.y > VH + 18) {
        s.ball = null;
        s.ballsLost++;
        if (s.ballsLeft <= 0) {
          s.finished = true;
          if (api.audio && api.audio.playFail) api.audio.playFail();
          api.fail("3 billes perdues !", { score: s.score, dinosSaved: s.dinosSaved });
        } else {
          s.respawnTimer = 0.45;
          if (api.audio && api.audio.playFail) api.audio.playFail();
        }
      }
    },
    draw(ctx, s) {
      const T = computeTransform(s.W, s.H, s.safeTop);
      const g = ctx.createLinearGradient(0, 0, 0, s.H);
      g.addColorStop(0, "#0b091e");
      g.addColorStop(1, "#1f102e");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(T.ox, T.oy);
      ctx.scale(T.scale, T.scale);

      // Fond table + voûte arquée
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.beginPath();
      ctx.moveTo(18, VH);
      ctx.lineTo(18, 175);
      ctx.arc(180, 175, 162, Math.PI, 0, false);
      ctx.lineTo(VW - 18, VH);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(18, VH - 10);
      ctx.lineTo(18, 175);
      ctx.arc(180, 175, 162, Math.PI, 0, false);
      ctx.lineTo(VW - 18, VH - 10);
      ctx.stroke();

      // Guides entonnoir
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(18, 392); ctx.lineTo(104, 438); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(VW - 18, 392); ctx.lineTo(256, 438); ctx.stroke();

      // Anneaux d'impact
      for (const rg of s.rings) {
        ctx.strokeStyle = rg.color;
        ctx.globalAlpha = Math.max(0, rg.a);
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // 2 Engrenages rotatifs
      for (const gr of s.gears) {
        ctx.save();
        ctx.translate(gr.x, gr.y);
        ctx.rotate(gr.angle);
        ctx.fillStyle = "#475569";
        for (let t = 0; t < gr.teeth; t++) {
          ctx.save();
          ctx.rotate((t * Math.PI) / gr.teeth);
          ctx.fillRect(-gr.r, -4.5, gr.r * 2, 9);
          ctx.restore();
        }
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, gr.r * 0.62, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }

      // 5 Bumpers lumineux
      for (const bm of s.bumpers) {
        ctx.fillStyle = bm.flash > 0 ? "#fde047" : "#f43f5e";
        ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = bm.flash > 0 ? "#713f12" : "#fff";
        ctx.font = "900 12px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("+" + bm.pts, bm.x, bm.y + 1);
      }

      // Clochettes bonus
      for (const bl of s.bells) {
        ctx.fillStyle = bl.flash > 0 ? "#4ade80" : "#facc15";
        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(bl.x, bl.y, bl.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#422006";
        ctx.font = "900 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("🔔", bl.x, bl.y + 1);
      }

      // Flippers
      for (const f of [s.leftFlip, s.rightFlip]) {
        const tx = f.x + Math.cos(f.angle) * f.len;
        const ty = f.y + Math.sin(f.angle) * f.len;
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 13;
        ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath(); ctx.arc(f.x, f.y, 4.5, 0, Math.PI * 2); ctx.fill();
      }

      // Bille
      if (s.ball) {
        ctx.fillStyle = "#fde047";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.ball.x, s.ball.y, s.ball.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Déco dino & alien sur la table
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, 180, 152, { scale: 0.56, time: s.time });
        window.DinoAlienVisuals.drawAlienHero(ctx, 180, 326, { scale: 0.56, time: s.time });
      }

      ctx.restore();

      // HUD
      ctx.fillStyle = "#fecdd3";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const activeBalls = (s.ball ? 1 : 0) + s.ballsLeft;
      ctx.fillText("🎰 " + s.score + "/" + s.targetScore + " pts   ⚪ " + activeBalls + "/" + s.maxBalls, 20, T.hudY);
    }
  });
})();
