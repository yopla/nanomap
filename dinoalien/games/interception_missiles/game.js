// Interception Missiles — Nids Dinos (games/interception_missiles/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 440;
  const VH = 440;
  const GROUND_Y = VH - 36;

  function getTransform(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const playTop = safeTop + 40;
    const availW = Math.max(200, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - playTop - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = playTop + (availH - VH * scale) * 0.5;
    return { safeTop, hudY: safeTop + 20, scale, ox, oy };
  }

  function playNote(api, freq, dur, type) {
    try {
      if (api && api.audio && api.audio.playNote) api.audio.playNote(freq, dur || 0.09, type || "sine");
      else if (api && api.audio && api.audio.beep) api.audio.beep();
    } catch (e) {}
  }

  function addParticles(s, x, y, col, count, spd) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = (0.3 + Math.random() * 0.9) * (spd || 140);
      s.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        col
      });
    }
  }

  function addPopup(s, x, y, text, col) {
    s.popups.push({ x, y, text, col, life: 0.9 });
  }

  function startWave(s, waveIdx) {
    s.wave = waveIdx;
    const counts = [5, 7, 8, 10];
    const intervals = [0.85, 0.72, 0.62, 0.52];
    const speeds = [64, 78, 92, 106];
    const idx = Math.min(counts.length - 1, waveIdx - 1);
    s.waveToSpawn = counts[idx] + Math.max(0, waveIdx - 4) * 2;
    s.waveTotal = s.waveToSpawn;
    s.waveInterval = intervals[idx];
    s.waveSpeed = speeds[idx];
    s.spawnTimer = 0.25;
    s.waveBanner = 1.25;
  }

  function spawnMeteor(s) {
    const alive = s.nests.filter((n) => n.alive);
    const targetNest = alive.length > 0 ? alive[Math.floor(Math.random() * alive.length)] : s.nests[1];
    const sx = 28 + Math.random() * (VW - 56);
    const tx = Math.max(30, Math.min(VW - 30, targetNest.x + (Math.random() - 0.5) * 24));
    const dx = tx - sx;
    const dy = GROUND_Y;
    const dist = Math.hypot(dx, dy) || 1;
    const spd = s.waveSpeed * (0.88 + Math.random() * 0.26);
    s.meteors.push({
      sx,
      sy: 0,
      x: sx,
      y: 0,
      vx: (dx / dist) * spd,
      vy: (dy / dist) * spd,
      r: 5.5
    });
  }

  function fireInterceptor(s, tx, ty, api) {
    if (s.done || s.fireCd > 0) return;
    const clampedX = Math.max(16, Math.min(VW - 16, tx));
    const clampedY = Math.max(18, Math.min(GROUND_Y - 18, ty));
    const ox = VW * 0.5;
    const oy = GROUND_Y - 10;
    const dist = Math.hypot(clampedX - ox, clampedY - oy) || 1;
    const speed = 480;
    s.interceptors.push({
      sx: ox,
      sy: oy,
      x: ox,
      y: oy,
      tx: clampedX,
      ty: clampedY,
      vx: ((clampedX - ox) / dist) * speed,
      vy: ((clampedY - oy) / dist) * speed,
      ttl: dist / speed
    });
    s.fireCd = 0.16;
    playNote(api, 520, 0.07, "triangle");
  }

  function spawnBlast(s, x, y, maxR, mult, isEnemy) {
    s.blasts.push({
      x,
      y,
      r: 4,
      maxR,
      age: 0,
      dur: isEnemy ? 0.65 : 1.12,
      mult: mult || 1,
      isEnemy: !!isEnemy
    });
  }

  window.DinoAlienGames.register("interception_missiles", {
    init(env) {
      const p = (env && env.params) || {};
      const totalWaves = Math.max(2, Math.min(6, Math.floor(Number(p.totalWaves) || 4)));
      const blastRadius = Math.max(32, Math.min(68, Number(p.blastRadius) || 48));
      const nests = [
        { x: 84, y: GROUND_Y, alive: true },
        { x: VW * 0.5, y: GROUND_Y, alive: true },
        { x: VW - 84, y: GROUND_Y, alive: true }
      ];
      const state = {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        vw: VW,
        vh: VH,
        totalWaves,
        blastRadius,
        nests,
        wave: 1,
        waveToSpawn: 5,
        waveTotal: 5,
        waveInterval: 0.85,
        waveSpeed: 64,
        wavePause: 0,
        waveBanner: 1.2,
        spawnTimer: 0.3,
        fireCd: 0,
        ptr: { x: VW * 0.5, y: VH * 0.45 },
        meteors: [],
        interceptors: [],
        blasts: [],
        particles: [],
        popups: [],
        score: 0,
        destroyedCount: 0,
        time: 0,
        flash: 0,
        done: false,
        won: false
      };
      startWave(state, 1);
      return state;
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.fireCd > 0) s.fireCd = Math.max(0, s.fireCd - dt);
      if (s.waveBanner > 0) s.waveBanner = Math.max(0, s.waveBanner - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const waveProgress = s.waveTotal > 0 ? Math.max(0, (s.waveTotal - s.waveToSpawn - s.meteors.length * 0.5) / s.waveTotal) : 0;
      const prog = Math.max(0, Math.min(1, ((s.wave - 1) + waveProgress) / s.totalWaves));
      if (api && api.setProgress) api.setProgress(prog);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.popups.length - 1; i >= 0; i--) {
        const pp = s.popups[i];
        pp.y -= 28 * dt;
        pp.life -= dt;
        if (pp.life <= 0) s.popups.splice(i, 1);
      }

      if (s.done) return;

      const tr = getTransform(s, api);
      const vxPtr = Math.max(16, Math.min(VW - 16, (input.x - tr.ox) / tr.scale));
      const vyPtr = Math.max(18, Math.min(GROUND_Y - 18, (input.y - tr.oy) / tr.scale));
      if (input.justDown || Math.hypot(input.dx, input.dy) > 0.6) {
        s.ptr.x = vxPtr;
        s.ptr.y = vyPtr;
      }

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const m = Math.hypot(kx, ky) || 1;
        s.ptr.x = Math.max(16, Math.min(VW - 16, s.ptr.x + (kx / m) * 280 * dt));
        s.ptr.y = Math.max(18, Math.min(GROUND_Y - 18, s.ptr.y + (ky / m) * 280 * dt));
      }

      if (input.justDown) {
        fireInterceptor(s, vxPtr, vyPtr, api);
      } else if (input.justKeys && input.justKeys.action) {
        fireInterceptor(s, s.ptr.x, s.ptr.y, api);
      }

      // Wave spawning
      if (s.wavePause > 0) {
        s.wavePause -= dt;
        if (s.wavePause <= 0) {
          startWave(s, s.wave + 1);
        }
      } else if (s.waveToSpawn > 0) {
        s.spawnTimer -= dt;
        if (s.spawnTimer <= 0) {
          s.waveToSpawn -= 1;
          s.spawnTimer = s.waveInterval;
          spawnMeteor(s);
        }
      }

      // Update interceptors
      for (let i = s.interceptors.length - 1; i >= 0; i--) {
        const ic = s.interceptors[i];
        ic.x += ic.vx * dt;
        ic.y += ic.vy * dt;
        ic.ttl -= dt;
        if (ic.ttl <= 0) {
          spawnBlast(s, ic.tx, ic.ty, s.blastRadius, 1, false);
          addParticles(s, ic.tx, ic.ty, "#38bdf8", 10, 120);
          playNote(api, 340, 0.12, "sine");
          s.interceptors.splice(i, 1);
        }
      }

      // Update blasts
      for (let i = s.blasts.length - 1; i >= 0; i--) {
        const b = s.blasts[i];
        b.age += dt;
        const half = b.dur * 0.42;
        if (b.age < half) {
          b.r = 4 + (b.maxR - 4) * (b.age / half);
        } else {
          b.r = Math.max(0, b.maxR * (1 - (b.age - half) / (b.dur - half)));
        }
        if (b.age >= b.dur) {
          s.blasts.splice(i, 1);
        }
      }

      // Update meteors
      for (let i = s.meteors.length - 1; i >= 0; i--) {
        const m = s.meteors[i];
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        // Check interception by player blasts
        let hitBlast = null;
        for (const b of s.blasts) {
          if (b.isEnemy) continue;
          if (Math.hypot(b.x - m.x, b.y - m.y) <= b.r + m.r) {
            hitBlast = b;
            break;
          }
        }
        if (hitBlast) {
          const pts = 35 * hitBlast.mult;
          s.score += pts;
          s.destroyedCount += 1;
          if (api && api.addScore) api.addScore(pts);
          addPopup(s, m.x, m.y - 10, hitBlast.mult > 1 ? "+" + pts + " x" + hitBlast.mult : "+" + pts, "#4ade80");
          addParticles(s, m.x, m.y, "#fde047", 12, 140);
          hitBlast.mult = Math.min(5, hitBlast.mult + 1);
          spawnBlast(s, m.x, m.y, s.blastRadius * 0.72, hitBlast.mult, false);
          playNote(api, 560 + hitBlast.mult * 50, 0.1, "triangle");
          s.meteors.splice(i, 1);
          continue;
        }

        // Check ground impact
        if (m.y >= GROUND_Y) {
          spawnBlast(s, m.x, GROUND_Y, 28, 1, true);
          addParticles(s, m.x, GROUND_Y, "#f87171", 14, 150);
          s.meteors.splice(i, 1);
          for (const n of s.nests) {
            if (n.alive && Math.abs(n.x - m.x) <= 34) {
              n.alive = false;
              s.flash = 0.35;
              addPopup(s, n.x, n.y - 28, "NID DÉTRUIT !", "#f87171");
              playNote(api, 120, 0.25, "sawtooth");
            }
          }
          const aliveCount = s.nests.filter((n) => n.alive).length;
          if (aliveCount <= 0 && !s.done) {
            s.done = true;
            s.won = false;
            if (api && api.fail) api.fail("Tous les nids dinos ont été détruits !", { score: s.score });
            return;
          }
        }
      }

      // Check wave clear
      if (s.waveToSpawn === 0 && s.meteors.length === 0 && s.wavePause <= 0 && !s.done) {
        if (s.wave < s.totalWaves) {
          s.wavePause = 1.05;
          const aliveCount = s.nests.filter((n) => n.alive).length;
          const waveBonus = aliveCount * 30;
          s.score += waveBonus;
          if (api && api.addScore) api.addScore(waveBonus);
          addPopup(s, VW * 0.5, VH * 0.42, "VAGUE " + s.wave + " REPOUSSÉE +" + waveBonus, "#38bdf8");
          playNote(api, 660, 0.16, "sine");
        } else {
          const aliveCount = s.nests.filter((n) => n.alive).length;
          s.done = true;
          s.won = true;
          const bonus = aliveCount * 60 + 80;
          s.score += bonus;
          if (api && api.addScore) api.addScore(bonus);
          const saved = aliveCount * 2;
          if (api && api.saveDino) api.saveDino(saved);
          if (api && api.setProgress) api.setProgress(1);
          playNote(api, 820, 0.24, "sine");
          if (api && api.win) {
            api.win("Ciel défendu sur les 4 vagues !", {
              dinosSaved: saved,
              perfect: aliveCount === s.nests.length
            });
          }
          return;
        }
      }
    },

    draw(ctx, s, drawApi) {
      const tr = getTransform(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, s.flash > 0 ? "#3f1420" : "#070b1a");
      bg.addColorStop(1, "#111827");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      ctx.fillStyle = "rgba(5, 10, 22, 0.9)";
      ctx.strokeStyle = "rgba(244, 63, 94, 0.45)";
      ctx.lineWidth = 2;
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeRect(0, 0, VW, VH);

      // Ground
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(0, GROUND_Y, VW, VH - GROUND_Y);
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(VW, GROUND_Y);
      ctx.stroke();

      // Dino Nests
      for (const n of s.nests) {
        if (n.alive) {
          ctx.fillStyle = "rgba(74, 222, 128, 0.25)";
          ctx.strokeStyle = "#4ade80";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(n.x, n.y, 24, Math.PI, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
            window.DinoAlienVisuals.drawDino(ctx, n.x, n.y - 12, { scale: 0.42, time: s.time });
          } else {
            ctx.fillStyle = "#fde047";
            ctx.beginPath();
            ctx.ellipse(n.x, n.y - 10, 8, 10, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        } else {
          ctx.strokeStyle = "#64748b";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(n.x - 16, n.y - 2);
          ctx.lineTo(n.x + 16, n.y - 2);
          ctx.stroke();
        }
      }

      // Central launcher turret
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.arc(VW * 0.5, GROUND_Y - 6, 9, Math.PI, 0);
      ctx.fill();

      // Enemy meteors
      for (const m of s.meteors) {
        ctx.strokeStyle = "rgba(248, 113, 113, 0.72)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(m.sx, m.sy);
        ctx.lineTo(m.x, m.y);
        ctx.stroke();

        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Interceptors
      for (const ic of s.interceptors) {
        ctx.strokeStyle = "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(ic.sx, ic.sy);
        ctx.lineTo(ic.x, ic.y);
        ctx.stroke();

        // Target X
        ctx.strokeStyle = "#67e8f9";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(ic.tx - 6, ic.ty - 6); ctx.lineTo(ic.tx + 6, ic.ty + 6);
        ctx.moveTo(ic.tx + 6, ic.ty - 6); ctx.lineTo(ic.tx - 6, ic.ty + 6);
        ctx.stroke();

        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.arc(ic.x, ic.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Shockwave blasts
      for (const b of s.blasts) {
        const alpha = Math.max(0, 1 - b.age / b.dur);
        ctx.save();
        ctx.globalAlpha = alpha * 0.35;
        ctx.fillStyle = b.isEnemy ? "#ef4444" : (b.mult > 1 ? "#fde047" : "#38bdf8");
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = alpha * 0.95;
        ctx.strokeStyle = b.isEnemy ? "#fca5a5" : "#e0f2fe";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.restore();
      }

      // Particles & Popups
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;
      ctx.font = "800 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      for (const pp of s.popups) {
        ctx.globalAlpha = Math.max(0, pp.life);
        ctx.fillStyle = pp.col;
        ctx.fillText(pp.text, pp.x, pp.y);
      }
      ctx.globalAlpha = 1;

      // Aim reticle
      ctx.strokeStyle = "rgba(56, 189, 248, 0.7)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(s.ptr.x, s.ptr.y, 10, 0, Math.PI * 2);
      ctx.stroke();

      // Wave banner
      if (s.waveBanner > 0) {
        ctx.globalAlpha = Math.min(1, s.waveBanner);
        ctx.fillStyle = "#fde047";
        ctx.font = "900 22px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("VAGUE " + s.wave + " / " + s.totalWaves, VW * 0.5, VH * 0.25);
        ctx.globalAlpha = 1;
      }

      ctx.restore();

      // HUD
      const aliveCount = s.nests.filter((n) => n.alive).length;
      ctx.fillStyle = "#fecdd3";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("☄️ Vague " + s.wave + "/" + s.totalWaves, 18, tr.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = aliveCount <= 1 ? "#fca5a5" : "#86efac";
      ctx.fillText("🥚 Nids " + aliveCount + "/" + s.nests.length, s.W - 18, tr.hudY);
    }
  });
})();
