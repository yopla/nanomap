// Champ d'Éoliennes — Rafales (games/eoliennes_rafales/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 500;
  const VH = 520;
  const COLS = 6;
  const ROWS = 6;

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

  function spawnWind(s, x, y, vx, vy) {
    if (s.windBalls.length > 160) s.windBalls.shift();
    s.windBalls.push({ x, y, vx, vy, life: 1.4 });
  }

  window.DinoAlienGames.register("eoliennes_rafales", {
    init(env) {
      const p = (env && env.params) || {};
      const turbineCount = Math.max(2, Math.min(6, Math.floor(Number(p.turbineCount) || 6)));
      const fans = [];
      const pad = 64;
      const stepX = (VW - pad * 2) / (COLS - 1);
      const stepY = (VH - pad * 2 - 64) / (ROWS - 1);
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const capIdx = (Math.floor(r / 2) * 2 + Math.floor(c / 3)) % turbineCount;
          fans.push({
            x: pad + c * stepX,
            y: pad + r * stepY,
            angle: Math.random() * Math.PI * 2,
            omega: 0.45,
            capIdx
          });
        }
      }

      const capW = Math.floor((VW - 48) / turbineCount) - 8;
      const caps = [];
      for (let i = 0; i < turbineCount; i++) {
        caps.push({
          id: i,
          charge: 0,
          done: false,
          x: 28 + i * ((VW - 48) / turbineCount),
          y: VH - 42,
          w: capW,
          h: 26
        });
      }

      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: getSafeTop(null, env, null),
        VW,
        VH,
        turbineCount,
        fans,
        caps,
        windBalls: [],
        storms: [
          { x: 155, y: 170, vx: 44, vy: 30, r: 34 },
          { x: 345, y: 270, vx: -38, vy: -34, r: 34 }
        ],
        ptrX: VW * 0.5,
        ptrY: VH * 0.42,
        prevPtrX: VW * 0.5,
        prevPtrY: VH * 0.42,
        kbX: VW * 0.5,
        kbY: VH * 0.42,
        score: 0,
        scoreAcc: 0,
        dinosSaved: 0,
        fullCount: 0,
        avgPct: 0,
        hadDrain: false,
        time: 0,
        ended: false
      };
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
      s.ptrX = Math.max(12, Math.min(VW - 12, (input.x - lay.ox) / (lay.scale || 1)));
      s.ptrY = Math.max(12, Math.min(VH - 64, (input.y - lay.oy) / (lay.scale || 1)));

      // Keyboard blower
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0 || input.keys.action) {
        s.kbX = Math.max(30, Math.min(VW - 30, s.kbX + kx * 260 * dt));
        s.kbY = Math.max(30, Math.min(VH - 70, s.kbY + ky * 260 * dt));
        const count = input.keys.action ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const vx = kx !== 0 ? kx * 185 + Math.cos(ang) * 45 : Math.cos(ang) * 145;
          const vy = ky !== 0 ? ky * 185 + Math.sin(ang) * 45 : Math.sin(ang) * 145;
          spawnWind(s, s.kbX, s.kbY, vx, vy);
        }
      }

      // Pointer sweep / hold gusts
      const mvx = (s.ptrX - s.prevPtrX) / Math.max(0.008, dt);
      const mvy = (s.ptrY - s.prevPtrY) / Math.max(0.008, dt);
      const moveSpd = Math.hypot(mvx, mvy);
      if (input.down || moveSpd > 30) {
        const count = input.down ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const vx = moveSpd > 30 ? mvx * 0.45 + Math.cos(ang) * 50 : Math.cos(ang) * 150;
          const vy = moveSpd > 30 ? mvy * 0.45 + Math.sin(ang) * 50 : Math.sin(ang) * 150;
          spawnWind(s, s.ptrX + (Math.random() - 0.5) * 18, s.ptrY + (Math.random() - 0.5) * 18, vx, vy);
        }
      }
      s.prevPtrX = s.ptrX;
      s.prevPtrY = s.ptrY;

      // Storms move
      for (const st of s.storms) {
        st.x += st.vx * dt;
        st.y += st.vy * dt;
        if (st.x < 48 || st.x > VW - 48) st.vx *= -1;
        if (st.y < 48 || st.y > VH - 90) st.vy *= -1;
      }

      // Wind balls propel fans
      for (let i = s.windBalls.length - 1; i >= 0; i--) {
        const b = s.windBalls[i];
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.pow(0.45, dt);
        b.vy *= Math.pow(0.45, dt);
        b.life -= dt;
        if (b.x < 10 || b.x > VW - 10) b.vx *= -0.8;
        if (b.y < 10 || b.y > VH - 64) b.vy *= -0.8;
        if (b.life <= 0) {
          s.windBalls.splice(i, 1);
          continue;
        }
        for (const f of s.fans) {
          const d = Math.hypot(b.x - f.x, b.y - f.y);
          if (d < 36) {
            const speed = Math.hypot(b.vx, b.vy);
            f.omega = Math.min(26, f.omega + (speed * 0.015 + 1.0) * dt * 11);
          }
        }
      }

      // Update fans & capacitors
      const sectorPower = new Float32Array(s.turbineCount);
      for (const f of s.fans) {
        for (const st of s.storms) {
          if (Math.hypot(f.x - st.x, f.y - st.y) < st.r + 22) {
            f.omega = Math.max(0.2, f.omega - 13 * dt);
            s.hadDrain = true;
          }
        }
        f.angle += f.omega * dt;
        f.omega = Math.max(0.25, f.omega * Math.pow(0.65, dt));
        if (f.omega > 4.2) {
          sectorPower[f.capIdx] += (f.omega - 3.8) * 1.15;
        }
      }

      let totalCharge = 0;
      let fullCount = 0;
      for (let i = 0; i < s.turbineCount; i++) {
        const cap = s.caps[i];
        if (sectorPower[i] > 0) {
          cap.charge = Math.min(100, cap.charge + sectorPower[i] * dt * 2.9);
          s.scoreAcc += sectorPower[i] * dt * 0.65;
        } else {
          cap.charge = Math.max(0, cap.charge - 1.6 * dt);
        }
        if (cap.charge >= 99.5) {
          cap.charge = 100;
          if (!cap.done) {
            cap.done = true;
            s.scoreAcc += 25;
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
            if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          }
        }
        if (cap.charge >= 100) fullCount += 1;
        totalCharge += cap.charge;
      }

      const deltaPts = Math.floor(s.scoreAcc) - s.score;
      if (deltaPts > 0) {
        s.score += deltaPts;
        if (api && api.addScore) api.addScore(deltaPts);
      }

      s.fullCount = fullCount;
      s.avgPct = totalCharge / s.turbineCount;
      if (api && api.setProgress) api.setProgress(Math.min(1, s.avgPct / 100));

      if (fullCount >= s.turbineCount) {
        s.ended = true;
        const bonus = 100;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        api.win("Les 6 éoliennes sont chargées !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: !s.hadDrain
        });
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      ctx.fillStyle = "#06101e";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.fillStyle = "#050a14";
      ctx.fillRect(0, 0, VW, VH);

      // 6 Sector zones
      const secW = (VW - 36) / 2;
      const secH = (VH - 82) / 3;
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.setLineDash([4, 4]);
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 2; c++) {
          const idx = r * 2 + c;
          const cap = s.caps[idx];
          if (cap && cap.charge >= 100) {
            ctx.fillStyle = "rgba(74, 222, 128, 0.08)";
            ctx.fillRect(18 + c * secW, 18 + r * secH, secW, secH);
          }
          ctx.strokeRect(18 + c * secW, 18 + r * secH, secW, secH);
        }
      }
      ctx.setLineDash([]);

      // Storms
      for (const st of s.storms) {
        const g = ctx.createRadialGradient(st.x, st.y, 4, st.x, st.y, st.r);
        g.addColorStop(0, "rgba(244, 63, 94, 0.55)");
        g.addColorStop(1, "rgba(244, 63, 94, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(251, 113, 133, 0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r * 0.65, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Wind balls
      for (const b of s.windBalls) {
        ctx.fillStyle = `rgba(125, 211, 252, ${Math.min(0.85, b.life * 0.6)})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Fans / Windmills
      for (const f of s.fans) {
        const hot = Math.min(1, f.omega / 16);
        const color = hot > 0.6 ? "#4ade80" : (hot > 0.28 ? "#38bdf8" : "#64748b");
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.angle);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.6;
        for (let k = 0; k < 3; k++) {
          const a = (k * Math.PI * 2) / 3;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20);
          ctx.stroke();
        }
        ctx.fillStyle = hot > 0.5 ? "#fde047" : "#94a3b8";
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Alien hero blower indicator
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.ptrX, s.ptrY, { scale: 0.36, doodle: false, time: s.time });
      }

      // Bottom sector capacitors
      ctx.fillStyle = "#0b1322";
      ctx.fillRect(0, VH - 54, VW, 54);
      for (const c of s.caps) {
        ctx.fillStyle = "#17253d";
        ctx.fillRect(c.x, c.y, c.w, c.h);
        ctx.fillStyle = c.charge >= 100 ? "#4ade80" : "#38bdf8";
        ctx.fillRect(c.x + 2, c.y + 2, (c.w - 4) * (c.charge / 100), c.h - 4);
        ctx.strokeStyle = c.charge >= 100 ? "#86efac" : "#2b597a";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(c.x, c.y, c.w, c.h);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(`E${c.id + 1} ${Math.round(c.charge)}%`, c.x + c.w * 0.5, c.y + c.h * 0.5 + 4);
      }

      ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
      ctx.lineWidth = 2;
      ctx.strokeRect(0, 0, VW, VH);

      ctx.restore();

      // HUD
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(`🌬️ ${s.fullCount}/${s.turbineCount}   ⚡ ${Math.round(s.avgPct)}%   ⭐ ${s.score}`, 18, lay.hudY);
    }
  });
})();
