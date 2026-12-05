// Dino Jongleur IK — Paniers Ciel (games/otarie_jongleuse/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 520;

  function getSafeTop(s, env, drawApi) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop) || (drawApi && drawApi.safeTop)) || 108);
  }

  function getLayout(s, drawApi) {
    const top = getSafeTop(s, null, drawApi);
    const hudY = Math.round(top + 20);
    const playTop = top + 38;
    const availW = Math.max(200, (s.W || 600) - 20);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { top, hudY, scale, ox, oy };
  }

  function getPin(seg) {
    return {
      x: seg.x + Math.cos(seg.angle) * seg.len,
      y: seg.y + Math.sin(seg.angle) * seg.len
    };
  }

  function reachSeg(seg, tx, ty) {
    const dx = tx - seg.x;
    const dy = ty - seg.y;
    seg.angle = Math.atan2(dy, dx);
    const p = getPin(seg);
    return { x: tx - (p.x - seg.x), y: ty - (p.y - seg.y) };
  }

  function solveIKChain(segs, baseX, baseY, targetX, targetY) {
    let t = reachSeg(segs[0], targetX, targetY);
    for (let i = 1; i < segs.length; i++) {
      t = reachSeg(segs[i], t.x, t.y);
    }
    segs[segs.length - 1].x = baseX;
    segs[segs.length - 1].y = baseY;
    for (let i = segs.length - 2; i >= 0; i--) {
      const p = getPin(segs[i + 1]);
      segs[i].x = p.x;
      segs[i].y = p.y;
    }
  }

  function spawnGoldBall(s) {
    if (s.goldBalls.length >= 4) return;
    const fromLeft = Math.random() < 0.5;
    s.goldBalls.push({
      x: fromLeft ? 70 + Math.random() * 80 : VW - 70 - Math.random() * 80,
      y: 44,
      vx: (fromLeft ? 1 : -1) * (58 + Math.random() * 54),
      vy: 15,
      r: 13,
      cooldown: 0.25
    });
  }

  function spawnUrchin(s) {
    if (s.urchins.length >= 5) return;
    s.urchins.push({
      x: 42 + Math.random() * (VW - 84),
      y: -18,
      vx: (Math.random() - 0.5) * 76,
      vy: 66 + Math.random() * 44,
      r: 14,
      spin: Math.random() * Math.PI * 2
    });
  }

  function triggerSmash(s, api) {
    if (s.smashCd > 0 || s.ended) return;
    s.smashTimer = 0.36;
    s.smashCd = 0.44;
    const tip = getPin(s.armSegs[0]);
    s.fx.push({ x: tip.x, y: tip.y, r: 10, maxR: 62, life: 0.32, maxLife: 0.32, col: "#fb923c" });
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
  }

  window.DinoAlienGames.register("otarie_jongleuse", {
    init(env) {
      const p = (env && env.params) || {};
      const targetBaskets = Math.max(3, Math.floor(Number(p.targetBaskets) || 8));
      const maxLives = Math.max(2, Math.floor(Number(p.maxLives) || 4));
      const armSegs = [];
      for (let i = 0; i < 12; i++) {
        armSegs.push({ x: VW * 0.5, y: VH - 20 - i * 18, len: 18, angle: -Math.PI / 2 });
      }
      const captiveSegs = [];
      for (let i = 0; i < 16; i++) {
        captiveSegs.push({ x: 80, y: 320, len: 8, angle: 0 });
      }
      const tentacles = [
        { baseX: 70, baseY: VH - 14, dir: -1, nodes: Array.from({ length: 7 }, (_, i) => ({ x: 70, y: VH - 14 - i * 16 })) },
        { baseX: VW - 70, baseY: VH - 14, dir: 1, nodes: Array.from({ length: 7 }, (_, i) => ({ x: VW - 70, y: VH - 14 - i * 16 })) }
      ];
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        targetBaskets,
        baskets: 0,
        lives: maxLives,
        maxLives,
        score: 0,
        dinosSaved: 0,
        ptrX: VW * 0.5,
        ptrY: VH * 0.48,
        armSegs,
        captiveSegs,
        captiveBall: { x: 130, y: 270, vx: 110, vy: -40, r: 15 },
        tentacles,
        hoops: [
          { x: 145, y: 108, vx: 72, r: 30, flash: 0 },
          { x: 355, y: 156, vx: -80, r: 30, flash: 0 }
        ],
        goldBalls: [],
        urchins: [],
        fx: [],
        smashTimer: 0,
        smashCd: 0,
        invulnT: 0,
        ballTimer: 0.7,
        urchinTimer: 1.5,
        time: 0,
        ended: false
      };
      spawnGoldBall(state);
      spawnGoldBall(state);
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

      const lay = getLayout(s, null);
      if (input.down || input.justDown) {
        const vx = (input.x - lay.ox) / (lay.scale || 1);
        const vy = (input.y - lay.oy) / (lay.scale || 1);
        s.ptrX = Math.max(16, Math.min(VW - 16, vx));
        s.ptrY = Math.max(44, Math.min(VH - 28, vy));
      }

      const spd = 330;
      if (input.keys.left) s.ptrX -= spd * dt;
      if (input.keys.right) s.ptrX += spd * dt;
      if (input.keys.up) s.ptrY -= spd * dt;
      if (input.keys.down) s.ptrY += spd * dt;
      s.ptrX = Math.max(16, Math.min(VW - 16, s.ptrX));
      s.ptrY = Math.max(44, Math.min(VH - 28, s.ptrY));

      if (input.justDown || input.justRightDown || (input.justKeys && input.justKeys.action)) {
        triggerSmash(s, api);
      }

      if (s.smashTimer > 0) s.smashTimer = Math.max(0, s.smashTimer - dt);
      if (s.smashCd > 0) s.smashCd = Math.max(0, s.smashCd - dt);
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);

      const targetLen = s.smashTimer > 0 ? 27 : 18;
      for (const seg of s.armSegs) {
        seg.len += (targetLen - seg.len) * Math.min(1, dt * 18);
      }

      const oldTip = getPin(s.armSegs[0]);
      solveIKChain(s.armSegs, VW * 0.5, VH - 14, s.ptrX, s.ptrY);
      const tip = getPin(s.armSegs[0]);
      const tipVx = (tip.x - oldTip.x) / Math.max(0.008, dt);
      const tipVy = (tip.y - oldTip.y) / Math.max(0.008, dt);

      // Captive tether ball
      const cb = s.captiveBall;
      cb.vy += 310 * dt;
      cb.x += cb.vx * dt;
      cb.y += cb.vy * dt;
      if (cb.x < 18) { cb.x = 18; cb.vx *= -0.9; }
      if (cb.x > VW - 18) { cb.x = VW - 18; cb.vx *= -0.9; }
      if (cb.y < 18) { cb.y = 18; cb.vy *= -0.9; }
      if (cb.y > VH - 18) { cb.y = VH - 18; cb.vy *= -0.9; }
      const anchorX = 46;
      const anchorY = 340;
      const maxCapDist = 136;
      const cdx = cb.x - anchorX;
      const cdy = cb.y - anchorY;
      const cdist = Math.hypot(cdx, cdy) || 1;
      if (cdist > maxCapDist) {
        const nx = cdx / cdist;
        const ny = cdy / cdist;
        cb.x = anchorX + nx * maxCapDist;
        cb.y = anchorY + ny * maxCapDist;
        const dot = cb.vx * nx + cb.vy * ny;
        if (dot > 0) {
          cb.vx -= 1.4 * dot * nx;
          cb.vy -= 1.4 * dot * ny;
        }
      }
      solveIKChain(s.captiveSegs, anchorX, anchorY, cb.x, cb.y);

      // Auxiliary spring tentacles
      for (const tent of s.tentacles) {
        let aimX = tent.baseX + Math.sin(s.time * 2.5 + tent.dir) * 28;
        let aimY = tent.baseY - 95;
        for (const b of s.goldBalls) {
          if (Math.hypot(b.x - tent.baseX, b.y - tent.baseY) < 150) {
            aimX = b.x;
            aimY = b.y;
            break;
          }
        }
        for (let i = 0; i < tent.nodes.length; i++) {
          const n = tent.nodes[i];
          const frac = i / (tent.nodes.length - 1);
          const tx = tent.baseX + (aimX - tent.baseX) * frac + Math.sin(s.time * 4 + i * 0.7) * 8 * frac;
          const ty = tent.baseY + (aimY - tent.baseY) * frac;
          n.x += (tx - n.x) * Math.min(1, dt * 12);
          n.y += (ty - n.y) * Math.min(1, dt * 12);
        }
      }

      // Moving hoops
      for (const h of s.hoops) {
        if (h.flash > 0) h.flash = Math.max(0, h.flash - dt);
        h.x += h.vx * dt;
        if (h.x < 56) { h.x = 56; h.vx = Math.abs(h.vx); }
        if (h.x > VW - 56) { h.x = VW - 56; h.vx = -Math.abs(h.vx); }
      }

      s.ballTimer -= dt;
      if (s.ballTimer <= 0) {
        spawnGoldBall(s);
        s.ballTimer = 1.85;
      }
      s.urchinTimer -= dt;
      if (s.urchinTimer <= 0) {
        spawnUrchin(s);
        s.urchinTimer = Math.max(1.2, 2.2 - s.time * 0.02);
      }

      // Golden meteor balls
      const sealR = s.smashTimer > 0 ? 28 : 20;
      for (let i = s.goldBalls.length - 1; i >= 0; i--) {
        const b = s.goldBalls[i];
        if (b.cooldown > 0) b.cooldown = Math.max(0, b.cooldown - dt);
        b.vy += 300 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        if (b.x - b.r < 0) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.9; }
        if (b.x + b.r > VW) { b.x = VW - b.r; b.vx = -Math.abs(b.vx) * 0.9; }
        if (b.y - b.r < 0) { b.y = b.r; b.vy = Math.abs(b.vy) * 0.9; }
        if (b.y + b.r > VH) { b.y = VH - b.r; b.vy = -Math.max(200, Math.abs(b.vy) * 0.9); }

        // Bounce off Dino IK tip
        const dx = b.x - tip.x;
        const dy = b.y - tip.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < b.r + sealR) {
          const nx = dx / d;
          const ny = dy / d;
          b.x = tip.x + nx * (b.r + sealR + 1);
          b.y = tip.y + ny * (b.r + sealR + 1);
          const boost = s.smashTimer > 0 ? 395 : 285;
          b.vx = nx * boost + Math.max(-180, Math.min(180, tipVx * 0.35));
          b.vy = Math.min(-245, ny * boost + tipVy * 0.25);
          s.fx.push({ x: b.x, y: b.y, r: 6, maxR: 28, life: 0.25, maxLife: 0.25, col: "#fde047" });
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }

        // Bounce off captive ball & tentacles
        const cd = Math.hypot(b.x - cb.x, b.y - cb.y) || 1;
        if (cd < b.r + cb.r) {
          const nx = (b.x - cb.x) / cd;
          const ny = (b.y - cb.y) / cd;
          b.vx = nx * 245;
          b.vy = Math.min(-190, ny * 245);
          cb.vx -= nx * 120;
          cb.vy -= ny * 120;
        }
        for (const tent of s.tentacles) {
          const tTip = tent.nodes[tent.nodes.length - 1];
          if (Math.hypot(b.x - tTip.x, b.y - tTip.y) < b.r + 12) {
            b.vy = -Math.max(245, Math.abs(b.vy));
            b.vx += (VW * 0.5 - b.x) * 0.45;
          }
        }

        // Score in hoops
        let scored = false;
        if (b.cooldown <= 0) {
          for (const h of s.hoops) {
            if (Math.hypot(b.x - h.x, b.y - h.y) < h.r + 4) {
              s.baskets += 1;
              const pts = s.smashTimer > 0 ? 50 : 35;
              s.score += pts;
              if (api && api.addScore) api.addScore(pts);
              if (api && api.saveDino) api.saveDino(1);
              s.dinosSaved += 1;
              h.flash = 0.4;
              s.fx.push({ x: h.x, y: h.y, r: 10, maxR: 50, life: 0.35, maxLife: 0.35, col: "#4ade80" });
              if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
              if (api && api.setProgress) api.setProgress(Math.min(1, s.baskets / s.targetBaskets));
              s.goldBalls.splice(i, 1);
              scored = true;
              if (s.baskets >= s.targetBaskets) {
                s.ended = true;
                const bonus = s.lives * 30;
                s.score += bonus;
                if (api && api.addScore) api.addScore(bonus);
                api.win("Paniers célestes accomplis !", {
                  score: s.score,
                  dinosSaved: s.dinosSaved,
                  perfect: s.lives === s.maxLives
                });
                return;
              }
              break;
            }
          }
        }
        if (scored) continue;
      }

      // Red spiky sea urchins
      for (let i = s.urchins.length - 1; i >= 0; i--) {
        const u = s.urchins[i];
        u.spin += dt * 3;
        u.x += u.vx * dt;
        u.y += u.vy * dt;
        if (u.x < u.r || u.x > VW - u.r) u.vx *= -1;
        if (u.y > VH + 24) { s.urchins.splice(i, 1); continue; }

        const dCap = Math.hypot(u.x - cb.x, u.y - cb.y);
        if (dCap < u.r + cb.r + 4) {
          s.fx.push({ x: u.x, y: u.y, r: 6, maxR: 32, life: 0.25, maxLife: 0.25, col: "#f87171" });
          s.score += 15;
          if (api && api.addScore) api.addScore(15);
          if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
          s.urchins.splice(i, 1);
          continue;
        }

        const dTip = Math.hypot(u.x - tip.x, u.y - tip.y);
        if (dTip < u.r + sealR) {
          if (s.smashTimer > 0) {
            s.fx.push({ x: u.x, y: u.y, r: 8, maxR: 40, life: 0.3, maxLife: 0.3, col: "#38bdf8" });
            s.score += 20;
            if (api && api.addScore) api.addScore(20);
            if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
            s.urchins.splice(i, 1);
            continue;
          } else if (s.invulnT <= 0) {
            s.lives -= 1;
            s.invulnT = 1.1;
            s.fx.push({ x: u.x, y: u.y, r: 8, maxR: 36, life: 0.35, maxLife: 0.35, col: "#ef4444" });
            if (api && api.audio && api.audio.playFail) api.audio.playFail();
            s.urchins.splice(i, 1);
            if (s.lives <= 0) {
              s.ended = true;
              api.fail("Oursins cosmiques !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
          }
        }
      }

      for (let i = s.fx.length - 1; i >= 0; i--) {
        s.fx[i].life -= dt;
        if (s.fx[i].life <= 0) s.fx.splice(i, 1);
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      // Night sky background
      const grad = ctx.createLinearGradient(0, 0, 0, s.H);
      grad.addColorStop(0, "#0b132b");
      grad.addColorStop(1, "#050a14");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      // Arena border
      ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeStyle = "rgba(251, 146, 60, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);

      // Subtle depth arcs
      ctx.strokeStyle = "rgba(56, 189, 248, 0.1)";
      ctx.lineWidth = 1.5;
      for (let r = 80; r <= 320; r += 80) {
        ctx.beginPath();
        ctx.arc(VW * 0.5, VH - 14, r, Math.PI, Math.PI * 2);
        ctx.stroke();
      }

      // Celestial hoops
      for (const h of s.hoops) {
        ctx.strokeStyle = h.flash > 0 ? "#4ade80" : "#fb923c";
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.ellipse(h.x, h.y, h.r, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = h.flash > 0 ? "rgba(74, 222, 128, 0.28)" : "rgba(251, 146, 60, 0.16)";
        ctx.fill();
      }

      // Auxiliary tentacles
      for (const tent of s.tentacles) {
        ctx.strokeStyle = "#a855f7";
        ctx.lineWidth = 7;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(tent.baseX, tent.baseY);
        for (const n of tent.nodes) ctx.lineTo(n.x, n.y);
        ctx.stroke();
        const last = tent.nodes[tent.nodes.length - 1];
        ctx.fillStyle = "#e9d5ff";
        ctx.beginPath();
        ctx.arc(last.x, last.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Captive ball tether
      ctx.strokeStyle = "#64748b";
      ctx.lineWidth = 4;
      ctx.beginPath();
      for (let i = s.captiveSegs.length - 1; i >= 0; i--) {
        const seg = s.captiveSegs[i];
        if (i === s.captiveSegs.length - 1) ctx.moveTo(seg.x, seg.y);
        const p = getPin(seg);
        ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(46, 340, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(s.captiveBall.x, s.captiveBall.y, s.captiveBall.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Main IK neck segments
      for (let i = s.armSegs.length - 1; i >= 0; i--) {
        const seg = s.armSegs[i];
        const p = getPin(seg);
        ctx.strokeStyle = s.invulnT > 0 ? "#fda4af" : (s.smashTimer > 0 ? "#fde047" : "#fb923c");
        ctx.lineWidth = 6 + i * 0.9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(seg.x, seg.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(seg.x, seg.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dino head at tip
      const tip = getPin(s.armSegs[0]);
      ctx.save();
      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      if (s.smashTimer > 0) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 26, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawDino(ctx, tip.x, tip.y, { scale: s.smashTimer > 0 ? 0.68 : 0.56, doodle: false, time: s.time, mood: "happy" });
      } else {
        ctx.fillStyle = s.smashTimer > 0 ? "#fef08a" : "#fb923c";
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, s.smashTimer > 0 ? 20 : 15, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Golden meteor balls
      for (const b of s.goldBalls) {
        const g = ctx.createRadialGradient(b.x - 3, b.y - 3, 2, b.x, b.y, b.r);
        g.addColorStop(0, "#fef9c3");
        g.addColorStop(0.6, "#facc15");
        g.addColorStop(1, "#ca8a04");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red spiky urchins
      for (const u of s.urchins) {
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 8; k++) {
          const a = u.spin + (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(u.x, u.y);
          ctx.lineTo(u.x + Math.cos(a) * (u.r + 5), u.y + Math.sin(a) * (u.r + 5));
          ctx.stroke();
        }
        ctx.fillStyle = "#991b1b";
        ctx.beginPath();
        ctx.arc(u.x, u.y, u.r - 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shockwaves
      for (const f of s.fx) {
        const prog = 1 - f.life / (f.maxLife || 0.35);
        ctx.strokeStyle = f.col;
        ctx.globalAlpha = Math.max(0, 1 - prog);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r + (f.maxR - f.r) * prog, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // HUD
      ctx.fillStyle = "#fff7ed";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🏀 ${s.baskets}/${s.targetBaskets}   ❤️ ${s.lives}   ⭐ ${s.score}`, 18, lay.hudY);
    }
  });
})();
