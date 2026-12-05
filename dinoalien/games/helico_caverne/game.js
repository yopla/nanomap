// Hélico Caverne — Soucoupe des Abysses (games/helico_caverne/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const W = Math.max(280, Number(s && s.W) || 600);
    const H = Math.max(360, Number(s && s.H) || 600);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 200));
    const botY = Math.max(topY + 140, H - 18);
    return { W, H, safeTop, topY, botY, playH: botY - topY, hudY: safeTop + 20 };
  }

  function hash1(n, seed) {
    const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453123;
    return v - Math.floor(v);
  }

  function smoothNoise(x, seed) {
    const i = Math.floor(x);
    const f = x - i;
    const u = f * f * (3 - 2 * f);
    return hash1(i, seed) * (1 - u) + hash1(i + 1, seed) * u;
  }

  function fbm(x, seed) {
    return smoothNoise(x, seed) * 0.65 +
      smoothNoise(x * 2.13 + 7.4, seed) * 0.25 +
      smoothNoise(x * 4.3 + 19.1, seed) * 0.1;
  }

  function computeCaveFracs(worldX, thPhase, progress, seed) {
    const n1 = fbm(worldX * 0.0036, seed);
    const n2 = fbm(worldX * 0.009 + 41.2, seed);
    const center = 0.24 + n1 * 0.52 + Math.sin(worldX * 0.0032 + thPhase * 0.25) * 0.06;
    const breath = Math.sin(thPhase + worldX * 0.012) * 0.03;
    const halfGap = Math.max(0.18, 0.30 - progress * 0.085) + (n2 - 0.5) * 0.05 + breath;
    const topFrac = Math.max(0.04, Math.min(0.58, center - halfGap));
    const botFrac = Math.min(0.96, Math.max(topFrac + 0.34, center + halfGap));
    return { topFrac, botFrac };
  }

  function spawnCrystal(s, b) {
    const prog = Math.min(1, s.dist / s.targetDist);
    const cf = computeCaveFracs(s.perlinPhase + b.W + 36, s.thPhase, prog, s.seed);
    const margin = 0.08;
    const lo = cf.topFrac + margin;
    const hi = Math.max(lo + 0.05, cf.botFrac - margin);
    s.crystalsList.push({
      x: b.W + 30,
      yFrac: lo + Math.random() * (hi - lo),
      r: 12,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function spawnWall(s, b, startX) {
    const prog = Math.min(1, s.dist / s.targetDist);
    const cf = computeCaveFracs(s.perlinPhase + startX, s.thPhase, prog, s.seed);
    const gap = cf.botFrac - cf.topFrac;
    const hFrac = Math.min(gap * 0.42, 0.11 + Math.min(0.16, s.walls.length * 0.025));
    const minY = cf.topFrac + 0.04;
    const maxY = Math.max(minY + 0.02, cf.botFrac - hFrac - 0.04);
    s.walls.push({
      x: startX,
      yFrac: minY + Math.random() * (maxY - minY),
      w: 16,
      hFrac,
      inc: 0.022,
      passed: false
    });
  }

  function emitBurst(s, x, y, col, count) {
    for (let i = 0; i < count && s.particles.length < 90; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 140;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        col
      });
    }
  }

  function triggerHit(s, b, api) {
    if (s.invuln > 0 || s.done) return;
    s.hp = Math.max(0, s.hp - 1);
    s.invuln = 1.25;
    s.flash = 0.45;
    s.bombs.push({ x: s.ship.x, y: s.ship.y, r: 8, maxR: 74, alpha: 1, col: "#fb7185" });
    emitBurst(s, s.ship.x, s.ship.y, "#fb7185", 16);
    if (api && api.audio && api.audio.playBoom) api.audio.playBoom();

    // Recentrer doucement la soucoupe dans le couloir local
    let localCol = s.caveCols[0];
    let bestDx = 1e9;
    for (let i = 0; i < s.caveCols.length; i++) {
      const d = Math.abs(s.caveCols[i].x - s.ship.x);
      if (d < bestDx) { bestDx = d; localCol = s.caveCols[i]; }
    }
    if (localCol) {
      const midY = b.topY + ((localCol.topFrac + localCol.botFrac) * 0.5) * b.playH;
      s.ship.y = s.ship.y * 0.3 + midY * 0.7;
    }
    s.ship.vy = 0;

    if (s.hp <= 0) {
      s.done = true;
      if (api && api.fail) {
        api.fail("Soucoupe détruite dans la caverne !", {
          dist: Math.floor(s.dist),
          crystals: s.crystals
        });
      }
    }
  }

  window.DinoAlienGames.register("helico_caverne", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(360, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetDist = Math.max(400, Number(p.targetDist) || 1500);
      const targetCrystals = Math.max(3, Math.floor(Number(p.targetCrystals) || 5));
      const hpMax = Math.max(1, Math.floor(Number(p.hpMax) || 3));
      const seed = 1.2 + Math.random() * 60;

      const s = {
        W, H, safeTop,
        seed,
        targetDist,
        targetCrystals,
        hp: hpMax,
        hpMax,
        dist: 0,
        crystals: 0,
        score: 0,
        perlinPhase: 0,
        thPhase: 0,
        invuln: 1.0,
        flash: 0,
        wallTimer: 1.8,
        crystalTimer: 1.1,
        time: 0,
        thrusting: false,
        done: false,
        caveCols: [],
        trail: [],
        walls: [],
        crystalsList: [],
        bombs: [],
        particles: [],
        ship: { x: 28, targetX: Math.min(180, W * 0.24), y: H * 0.5, vy: 0, r: 12 }
      };

      const b = getBounds(s);
      s.ship.y = b.topY + b.playH * 0.5;
      for (let x = 0; x <= b.W + 24; x += 12) {
        const cf = computeCaveFracs(x, 0, 0, s.seed);
        s.caveCols.push({ x, topFrac: cf.topFrac, botFrac: cf.botFrac });
      }
      return s;
    },

    resize(s, W, H, oldW, oldH) {
      if (!s) return;
      const oldB = getBounds({ W: oldW || s.W, H: oldH || s.H, safeTop: s.safeTop });
      const newB = getBounds({ W, H, safeTop: s.safeTop });
      const yFrac = oldB.playH > 0 ? (s.ship.y - oldB.topY) / oldB.playH : 0.5;
      const sx = oldB.W > 0 ? newB.W / oldB.W : 1;

      s.W = newB.W;
      s.H = newB.H;
      s.ship.targetX = Math.min(180, newB.W * 0.24);
      s.ship.x = Math.max(18, Math.min(newB.W - 24, (Number.isFinite(s.ship.x) ? s.ship.x : 40) * sx));
      s.ship.y = newB.topY + Math.max(0.08, Math.min(0.92, Number.isFinite(yFrac) ? yFrac : 0.5)) * newB.playH;
      s.ship.vy = 0;

      s.caveCols = [];
      const prog = Math.min(1, s.dist / s.targetDist);
      for (let x = 0; x <= newB.W + 24; x += 12) {
        const cf = computeCaveFracs(s.perlinPhase + x, s.thPhase, prog, s.seed);
        s.caveCols.push({ x, topFrac: cf.topFrac, botFrac: cf.botFrac });
      }
      for (const w of s.walls) w.x *= sx;
      for (const c of s.crystalsList) c.x *= sx;
      s.trail = [];
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      const b = getBounds(s);
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.flash > 0) s.flash = Math.max(0, s.flash - dt);

      const isUp = Boolean(
        (input && input.down) ||
        (input && input.keys && (input.keys.up || input.keys.action))
      );
      s.thrusting = isUp;

      s.ship.x += (s.ship.targetX - s.ship.x) * Math.min(1, dt * 2.5);

      const prog = Math.min(1, s.dist / s.targetDist);
      const scrollSpeed = 205 + prog * 115;
      const distStep = scrollSpeed * dt;
      s.perlinPhase += distStep;
      s.thPhase += Math.PI * 0.65 * dt;

      const prevM = Math.floor(s.dist);
      s.dist += distStep * 0.205;
      const newM = Math.floor(s.dist);
      if (newM > prevM && api && api.addScore) {
        const pts = (newM - prevM);
        s.score += pts;
        api.addScore(pts);
      }

      // Physique verticale proportionnelle à playH
      const accel = b.playH * 1.48;
      const maxVy = b.playH * 0.72;
      s.ship.vy += (isUp ? -accel : accel) * dt;
      s.ship.vy = Math.max(-maxVy, Math.min(maxVy, s.ship.vy));
      s.ship.y += s.ship.vy * dt;

      // Défilement colonnes caverne
      for (let i = 0; i < s.caveCols.length; i++) {
        s.caveCols[i].x -= distStep;
      }
      while (s.caveCols.length && s.caveCols[0].x < -20) {
        s.caveCols.shift();
      }
      while (s.caveCols.length === 0 || s.caveCols[s.caveCols.length - 1].x < b.W + 24) {
        const nx = s.caveCols.length ? s.caveCols[s.caveCols.length - 1].x + 12 : 0;
        const cf = computeCaveFracs(s.perlinPhase + nx, s.thPhase, prog, s.seed);
        s.caveCols.push({ x: nx, topFrac: cf.topFrac, botFrac: cf.botFrac });
      }

      // Ruban néon derrière la soucoupe
      s.trail.push({
        x: s.ship.x - 10,
        y: s.ship.y + 2,
        hue: (s.time * 220) % 360,
        w: isUp ? 5.5 : 3.5
      });
      for (let i = s.trail.length - 1; i >= 0; i--) {
        s.trail[i].x -= distStep;
        if (s.trail[i].x < -16) s.trail.splice(i, 1);
      }

      // Monolithes rouges
      s.wallTimer -= dt;
      if (s.wallTimer <= 0 && s.walls.length < 3) {
        spawnWall(s, b, b.W + 30);
        s.wallTimer = Math.max(1.05, 1.85 - prog * 0.55);
      }
      for (let i = s.walls.length - 1; i >= 0; i--) {
        const w = s.walls[i];
        w.x -= distStep;
        const wy = b.topY + w.yFrac * b.playH;
        const wh = w.hFrac * b.playH;
        const cx = Math.max(w.x, Math.min(w.x + w.w, s.ship.x));
        const cy = Math.max(wy, Math.min(wy + wh, s.ship.y));
        if (Math.hypot(s.ship.x - cx, s.ship.y - cy) < s.ship.r) {
          triggerHit(s, b, api);
          s.walls.splice(i, 1);
          continue;
        }
        if (!w.passed && w.x + w.w < s.ship.x) {
          w.passed = true;
          s.score += 15;
          if (api && api.addScore) api.addScore(15);
        }
        if (w.x + w.w < -24) s.walls.splice(i, 1);
      }

      // Cristaux lumineux (plus fréquents si la distance cible est déjà atteinte)
      s.crystalTimer -= dt;
      if (s.crystalTimer <= 0) {
        spawnCrystal(s, b);
        s.crystalTimer = s.dist >= s.targetDist ? 1.15 : (1.9 + Math.random() * 0.9);
      }
      for (let i = s.crystalsList.length - 1; i >= 0; i--) {
        const c = s.crystalsList[i];
        c.x -= distStep;
        c.pulse += dt * 5;
        const cy = b.topY + c.yFrac * b.playH;
        if (Math.hypot(c.x - s.ship.x, cy - s.ship.y) < c.r + s.ship.r + 6) {
          s.crystals += 1;
          s.score += 80;
          if (api && api.addScore) api.addScore(80);
          if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
          s.bombs.push({ x: c.x, y: cy, r: 6, maxR: 40, alpha: 1, col: "#38d6ff" });
          emitBurst(s, c.x, cy, "#fde047", 12);
          s.crystalsList.splice(i, 1);
          continue;
        }
        if (c.x < -30) s.crystalsList.splice(i, 1);
      }

      // Collision plafond / sol caverne
      let col = s.caveCols[0];
      let bestDx = 1e9;
      for (let i = 0; i < s.caveCols.length; i++) {
        const d = Math.abs(s.caveCols[i].x - s.ship.x);
        if (d < bestDx) { bestDx = d; col = s.caveCols[i]; }
      }
      if (col) {
        const ceilY = b.topY + col.topFrac * b.playH;
        const floorY = b.topY + col.botFrac * b.playH;
        if (s.ship.y - s.ship.r <= ceilY || s.ship.y + s.ship.r >= floorY) {
          triggerHit(s, b, api);
        }
      }

      // Ondes & particules
      for (let i = s.bombs.length - 1; i >= 0; i--) {
        const bm = s.bombs[i];
        bm.r += (bm.maxR - bm.r) * Math.min(1, dt * 7);
        bm.alpha -= dt * 1.7;
        if (bm.alpha <= 0) s.bombs.splice(i, 1);
      }
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const pDist = Math.min(1, s.dist / s.targetDist);
      const pCrys = Math.min(1, s.crystals / s.targetCrystals);
      if (api && api.setProgress) api.setProgress(0.55 * pDist + 0.45 * pCrys);

      if (s.dist >= s.targetDist && s.crystals >= s.targetCrystals && !s.done) {
        s.done = true;
        const bonus = s.hp * 60;
        s.score += bonus;
        if (api && api.addScore) api.addScore(bonus);
        if (api && api.saveDino) api.saveDino(2);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Caverne traversée avec brio !", {
            dinosSaved: 2,
            perfect: s.hp === s.hpMax,
            stars: s.hp === s.hpMax ? 10 : 8
          });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      ctx.fillStyle = "#050914";
      ctx.fillRect(0, 0, b.W, b.H);

      // Grille néon subtile
      ctx.strokeStyle = "rgba(56, 214, 255, 0.07)";
      ctx.lineWidth = 1;
      const gxOff = -(s.perlinPhase % 36);
      for (let x = gxOff; x < b.W; x += 36) {
        ctx.beginPath(); ctx.moveTo(x, b.topY); ctx.lineTo(x, b.botY); ctx.stroke();
      }

      // Parois caverne
      if (s.caveCols.length > 1) {
        ctx.fillStyle = "#0f2942";
        ctx.beginPath();
        ctx.moveTo(s.caveCols[0].x, b.topY);
        for (const c of s.caveCols) ctx.lineTo(c.x, b.topY + c.topFrac * b.playH);
        ctx.lineTo(s.caveCols[s.caveCols.length - 1].x, b.topY);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(s.caveCols[0].x, b.botY);
        for (const c of s.caveCols) ctx.lineTo(c.x, b.topY + c.botFrac * b.playH);
        ctx.lineTo(s.caveCols[s.caveCols.length - 1].x, b.botY);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "#38d6ff";
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        s.caveCols.forEach((c, idx) => {
          const y = b.topY + c.topFrac * b.playH;
          if (idx === 0) ctx.moveTo(c.x, y); else ctx.lineTo(c.x, y);
        });
        ctx.stroke();
        ctx.beginPath();
        s.caveCols.forEach((c, idx) => {
          const y = b.topY + c.botFrac * b.playH;
          if (idx === 0) ctx.moveTo(c.x, y); else ctx.lineTo(c.x, y);
        });
        ctx.stroke();
      }

      // Ruban multicolore
      for (let i = 1; i < s.trail.length; i++) {
        const p0 = s.trail[i - 1], p1 = s.trail[i];
        ctx.strokeStyle = `hsl(${p1.hue}, 95%, 62%)`;
        ctx.lineWidth = p1.w;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.stroke();
      }

      // Monolithes rouges
      for (const w of s.walls) {
        const wy = b.topY + w.yFrac * b.playH;
        const wh = w.hFrac * b.playH;
        ctx.fillStyle = "#e11d48";
        ctx.fillRect(w.x, wy, w.w, wh);
        ctx.strokeStyle = "#fda4af";
        ctx.lineWidth = 2;
        ctx.strokeRect(w.x, wy, w.w, wh);
      }

      // Cristaux lumineux
      for (const c of s.crystalsList) {
        const cy = b.topY + c.yFrac * b.playH;
        const r = c.r + Math.sin(c.pulse) * 2;
        ctx.save();
        ctx.translate(c.x, cy);
        ctx.rotate(s.time * 1.8);
        ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
        ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#22d3ee";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(0, -r); ctx.lineTo(r * 0.72, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.72, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Ondes & particules
      for (const bm of s.bombs) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, bm.alpha);
        ctx.strokeStyle = bm.col;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(bm.x, bm.y, bm.r, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      for (const pt of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
        ctx.restore();
      }

      // Soucoupe Alien
      ctx.save();
      if (s.invuln > 0 && Math.floor(s.invuln * 14) % 2 === 0) ctx.globalAlpha = 0.4;
      ctx.translate(s.ship.x, s.ship.y);
      ctx.rotate(Math.max(-0.35, Math.min(0.35, s.ship.vy / (b.playH * 1.1))));
      if (s.thrusting) {
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.moveTo(-14, 4); ctx.lineTo(-24 - Math.random() * 8, 8); ctx.lineTo(-10, 10);
        ctx.closePath();
        ctx.fill();
      }
      // Coupole + soucoupe
      ctx.fillStyle = "rgba(56, 214, 255, 0.32)";
      ctx.strokeStyle = "#bae6fd";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, -4, 11, Math.PI, 0); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#38bdf8";
      ctx.strokeStyle = "#e0f2fe";
      ctx.beginPath(); ctx.ellipse(0, 2, 19, 7, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#4ade80";
      ctx.beginPath(); ctx.arc(0, -5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      if (s.flash > 0) {
        ctx.fillStyle = `rgba(244, 63, 94, ${s.flash * 0.45})`;
        ctx.fillRect(0, 0, b.W, b.H);
      }

      // HUD
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = s.dist >= s.targetDist ? "#4ade80" : "#e0f2fe";
      ctx.fillText(`🛸 ${Math.min(s.targetDist, Math.floor(s.dist))}/${s.targetDist} m`, 18, b.hudY);
      ctx.textAlign = "center";
      ctx.fillStyle = s.crystals >= s.targetCrystals ? "#4ade80" : "#fde047";
      ctx.fillText(`💎 ${s.crystals}/${s.targetCrystals}`, b.W * 0.54, b.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fb7185" : "#86efac";
      ctx.fillText(`🛡️ ${s.hp}/${s.hpMax}`, b.W - 18, b.hudY);
    }
  });
})();
