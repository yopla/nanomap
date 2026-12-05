// Trou Magnétique — Aimant Orbital (games/trou_magnetique/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getBounds(s) {
    const safeTop = Math.max(108, Number(s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(240, s.W || 600);
    const H = Math.max(320, s.H || 600);
    const left = 24;
    const right = W - 24;
    const top = topY + 28;
    const bot = H - 24;
    const cx = (left + right) * 0.5;
    const cy = (top + bot) * 0.5;
    const holeR = 26;
    return { topY, W, H, left, right, top, bot, cx, cy, holeR };
  }

  function spawnParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 120;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.45, maxLife: 0.45, col
      });
    }
  }

  window.DinoAlienGames.register("trou_magnetique", {
    init(env) {
      const p = (env && env.params) || {};
      const metalCount = Math.max(4, Math.min(12, Math.floor(Number(p.metalCount) || 8)));
      const bombCount = Math.max(2, Math.min(8, Math.floor(Number(p.bombCount) || 5)));
      const maxBombs = Math.max(1, Math.floor(Number(p.maxBombs) || 2));
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const b = getBounds({ W, H, safeTop });
      const maxR = Math.max(70, Math.min(b.right - b.cx, b.bot - b.cy) - 24);

      const marbles = [];
      for (let i = 0; i < metalCount + bombCount; i++) {
        const isBomb = i >= metalCount;
        const a = (i / (metalCount + bombCount)) * Math.PI * 2 + Math.random() * 0.3;
        const dist = b.holeR + 58 + Math.random() * Math.max(30, maxR - b.holeR - 58);
        marbles.push({
          kind: isBomb ? "bomb" : (i % 2 === 0 ? "blue" : "gold"),
          x: b.cx + Math.cos(a) * dist,
          y: b.cy + Math.sin(a) * dist,
          vx: (Math.random() - 0.5) * 35,
          vy: (Math.random() - 0.5) * 35,
          r: isBomb ? 14 : 12,
          alive: true
        });
      }

      return {
        W, H, safeTop,
        metalCount,
        bombCount,
        maxBombs,
        marbles,
        sunk: 0,
        bombsHit: 0,
        magnet: { x: b.cx - 80, y: b.cy, active: false },
        flashRed: 0,
        particles: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const b = getBounds(s);
      for (const m of s.marbles) {
        m.x = Math.max(b.left + m.r, Math.min(b.right - m.r, m.x * sx));
        m.y = Math.max(b.top + m.r, Math.min(b.bot - m.r, m.y * sy));
      }
      s.magnet.x = Math.max(b.left, Math.min(b.right, s.magnet.x * sx));
      s.magnet.y = Math.max(b.top, Math.min(b.bot, s.magnet.y * sy));
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      s.time += dt;
      if (s.flashRed > 0) s.flashRed = Math.max(0, s.flashRed - dt);

      const prog = Math.max(0, Math.min(1, s.sunk / Math.max(1, s.metalCount)));
      if (api && api.setProgress) api.setProgress(s.done && s.sunk >= s.metalCount ? 1 : prog);

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (s.done) return;

      const b = getBounds(s);
      if (input.down || Math.hypot(input.dx, input.dy) > 0.5) {
        s.magnet.x = Math.max(b.left, Math.min(b.right, input.x));
        s.magnet.y = Math.max(b.top, Math.min(b.bot, input.y));
      }
      let kx = 0, ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;
      if (kx !== 0 || ky !== 0) {
        const km = Math.hypot(kx, ky) || 1;
        s.magnet.x = Math.max(b.left, Math.min(b.right, s.magnet.x + (kx / km) * 280 * dt));
        s.magnet.y = Math.max(b.top, Math.min(b.bot, s.magnet.y + (ky / km) * 280 * dt));
      }
      s.magnet.active = Boolean(input.down || (input.keys && input.keys.action));

      const damp = Math.pow(0.28, dt);
      const magRadius = 175;
      const bombRadius = 135;

      for (const m of s.marbles) {
        if (!m.alive) continue;

        // Attraction magnétique
        if (s.magnet.active) {
          const dx = s.magnet.x - m.x;
          const dy = s.magnet.y - m.y;
          const d = Math.hypot(dx, dy);
          const effR = m.kind === "bomb" ? bombRadius : magRadius;
          if (d < effR && d > 4) {
            const pull = (m.kind === "bomb" ? 560 : 680) * (1 - d / effR);
            m.vx += (dx / d) * pull * dt;
            m.vy += (dy / d) * pull * dt;
          }
        }

        // Aspiration du vortex central tout près du bord
        const vdx = b.cx - m.x;
        const vdy = b.cy - m.y;
        const vd = Math.hypot(vdx, vdy);
        if (vd < b.holeR + 18 && vd > 0.001) {
          const suction = 260 * (1 - vd / (b.holeR + 18));
          m.vx += (vdx / vd) * suction * dt;
          m.vy += (vdy / vd) * suction * dt;
        }

        m.vx *= damp;
        m.vy *= damp;
        m.x += m.vx * dt;
        m.y += m.vy * dt;

        // Rebond bords
        if (m.x < b.left + m.r) { m.x = b.left + m.r; m.vx = Math.abs(m.vx) * 0.8; }
        if (m.x > b.right - m.r) { m.x = b.right - m.r; m.vx = -Math.abs(m.vx) * 0.8; }
        if (m.y < b.top + m.r) { m.y = b.top + m.r; m.vy = Math.abs(m.vy) * 0.8; }
        if (m.y > b.bot - m.r) { m.y = b.bot - m.r; m.vy = -Math.abs(m.vy) * 0.8; }
      }

      // Collisions élastiques entre billes
      for (let i = 0; i < s.marbles.length; i++) {
        const a = s.marbles[i];
        if (!a.alive) continue;
        for (let j = i + 1; j < s.marbles.length; j++) {
          const c = s.marbles[j];
          if (!c.alive) continue;
          const dx = c.x - a.x;
          const dy = c.y - a.y;
          const d = Math.hypot(dx, dy);
          const minD = a.r + c.r;
          if (d < minD && d > 0.001) {
            const nx = dx / d;
            const ny = dy / d;
            const overlap = (minD - d) * 0.5;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            c.x += nx * overlap;
            c.y += ny * overlap;
            const relVx = a.vx - c.vx;
            const relVy = a.vy - c.vy;
            const sepVel = relVx * nx + relVy * ny;
            if (sepVel > 0) {
              const imp = sepVel * 0.85;
              a.vx -= nx * imp;
              a.vy -= ny * imp;
              c.vx += nx * imp;
              c.vy += ny * imp;
            }
          }
        }
      }

      // Vérifier chute dans le vortex central
      for (const m of s.marbles) {
        if (!m.alive) continue;
        if (Math.hypot(m.x - b.cx, m.y - b.cy) <= b.holeR) {
          m.alive = false;
          if (m.kind === "bomb") {
            s.bombsHit += 1;
            s.flashRed = 0.35;
            spawnParticles(s, b.cx, b.cy, "#ef4444", 18);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(130, 0.2, "sawtooth");
            if (s.bombsHit >= s.maxBombs && !s.done) {
              s.done = true;
              if (api && api.fail) api.fail("Trop de bombes aspirées dans le vortex !");
              return;
            }
          } else {
            s.sunk += 1;
            const col = m.kind === "blue" ? "#38bdf8" : "#facc15";
            spawnParticles(s, b.cx, b.cy, col, 12);
            if (api && api.addScore) api.addScore(35);
            if (api && api.saveDino && s.sunk % 2 === 0) api.saveDino(1);
            if (api && api.audio && api.audio.playNote) api.audio.playNote(440 + s.sunk * 32, 0.1, "sine");
            if (s.sunk >= s.metalCount && !s.done) {
              s.done = true;
              if (api && api.addScore) api.addScore(s.bombsHit === 0 ? 150 : 80);
              if (api && api.setProgress) api.setProgress(1);
              if (api && api.win) {
                api.win("Toutes les billes aimantées !", {
                  dinosSaved: 4,
                  perfect: s.bombsHit === 0
                });
              }
              return;
            }
          }
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s);
      const bg = ctx.createRadialGradient(b.cx, b.cy, 15, b.cx, b.cy, Math.max(b.W, b.H) * 0.78);
      bg.addColorStop(0, s.flashRed > 0 ? "#450a0a" : "#0c1b3a");
      bg.addColorStop(1, "#050712");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, b.W, b.H);

      ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
      ctx.lineWidth = 2;
      ctx.strokeRect(b.left, b.top, b.right - b.left, b.bot - b.top);

      // Vortex central
      ctx.save();
      ctx.fillStyle = "#020617";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.holeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = "rgba(192, 132, 252, 0.55)";
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 7]);
      ctx.beginPath();
      ctx.arc(b.cx, b.cy, b.holeR + 12, s.time * 2.2, s.time * 2.2 + Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Champ magnétique du curseur
      ctx.save();
      const ringR = s.magnet.active ? 150 : 42;
      ctx.strokeStyle = s.magnet.active ? "rgba(56, 189, 248, 0.65)" : "rgba(148, 163, 184, 0.45)";
      ctx.fillStyle = s.magnet.active ? "rgba(56, 189, 248, 0.1)" : "rgba(148, 163, 184, 0.05)";
      ctx.lineWidth = s.magnet.active ? 2.4 : 1.5;
      ctx.beginPath();
      ctx.arc(s.magnet.x, s.magnet.y, ringR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.magnet.x, s.magnet.y, { scale: 0.5, time: s.time });
      } else {
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(s.magnet.x, s.magnet.y, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Billes & bombes
      for (const m of s.marbles) {
        if (!m.alive) continue;
        ctx.save();
        if (m.kind === "bomb") {
          ctx.fillStyle = "#dc2626";
          ctx.strokeStyle = "#fca5a5";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 12px system-ui, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText("!", m.x, m.y);
        } else {
          ctx.fillStyle = m.kind === "blue" ? "#38bdf8" : "#facc15";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.beginPath();
          ctx.arc(m.x - 3.5, m.y - 3.5, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Particules
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillText(`🧲 Billes : ${s.sunk}/${s.metalCount}`, b.left, b.topY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = s.bombsHit > 0 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`💣 Bombes : ${s.bombsHit}/${s.maxBombs}`, b.right, b.topY + 12);
    }
  });
})();
