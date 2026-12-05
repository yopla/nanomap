// Désert Ionique — Éclairs Nomades (games/desert_ionique/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function getBounds(W, H, safeTop) {
    const topY = Math.max(108, Number(safeTop) || 108) + 40;
    return {
      left: 26,
      right: Math.max(120, W - 26),
      top: topY + 26,
      bottom: Math.max(topY + 120, H - 24),
      topY
    };
  }

  function spawnCrystal(s, b) {
    let cx = b.left + 30 + Math.random() * Math.max(40, b.right - b.left - 60);
    let cy = b.top + 30 + Math.random() * Math.max(40, b.bottom - b.top - 60);
    for (let k = 0; k < 6; k++) {
      if (Math.hypot(cx - s.px, cy - s.py) > 95) break;
      cx = b.left + 30 + Math.random() * Math.max(40, b.right - b.left - 60);
      cy = b.top + 30 + Math.random() * Math.max(40, b.bottom - b.top - 60);
    }
    s.crystals.push({
      x: cx,
      y: cy,
      r: 14,
      phase: Math.random() * Math.PI * 2,
      shimmer: 0
    });
  }

  function spawnBolt(s, b) {
    const aimPlayer = Math.random() < 0.45;
    let bx = aimPlayer
      ? s.px + (Math.random() - 0.5) * 90
      : b.left + 36 + Math.random() * Math.max(40, b.right - b.left - 72);
    let by = aimPlayer
      ? s.py + (Math.random() - 0.5) * 90
      : b.top + 36 + Math.random() * Math.max(40, b.bottom - b.top - 72);
    bx = Math.max(b.left + 24, Math.min(b.right - 24, bx));
    by = Math.max(b.top + 24, Math.min(b.bottom - 24, by));
    const telegraph = Math.max(0.85, 1.32 - (s.collected / s.target) * 0.25);
    s.bolts.push({
      x: bx,
      y: by,
      r: 40 + Math.random() * 14,
      age: 0,
      telegraph,
      strikeDur: 0.24,
      didDamage: false,
      seed: Math.random() * 100
    });
  }

  function addBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 50 + Math.random() * 130;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.45,
        maxLife: 0.45,
        col
      });
    }
  }

  window.DinoAlienGames.register("desert_ionique", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const b = getBounds(W, H, safeTop);
      const s = {
        W, H, safeTop,
        px: (b.left + b.right) * 0.5,
        py: (b.top + b.bottom) * 0.5,
        targetX: null,
        targetY: null,
        hp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        maxHp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        invuln: 0,
        collected: 0,
        target: Math.max(4, Math.floor(Number(p.targetCrystals) || 10)),
        crystals: [],
        bolts: [],
        particles: [],
        boltInterval: Number(p.boltInterval) || 0.95,
        boltTimer: 0.55,
        hitFlash: 0,
        time: 0,
        done: false
      };
      for (let i = 0; i < 3; i++) spawnCrystal(s, b);
      return s;
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const b = getBounds(W, H, s.safeTop);
      s.px = Math.max(b.left + 16, Math.min(b.right - 16, (Number.isFinite(s.px) ? s.px : W * 0.5) * sx));
      s.py = Math.max(b.top + 16, Math.min(b.bottom - 16, (Number.isFinite(s.py) ? s.py : H * 0.5) * sy));
      if (s.targetX !== null) {
        s.targetX = Math.max(b.left + 16, Math.min(b.right - 16, s.targetX * sx));
        s.targetY = Math.max(b.top + 16, Math.min(b.bottom - 16, s.targetY * sy));
      }
      for (const c of s.crystals) {
        c.x = Math.max(b.left + 20, Math.min(b.right - 20, c.x * sx));
        c.y = Math.max(b.top + 20, Math.min(b.bottom - 20, c.y * sy));
      }
      for (const bt of s.bolts) {
        bt.x = Math.max(b.left + 20, Math.min(b.right - 20, bt.x * sx));
        bt.y = Math.max(b.top + 20, Math.min(b.bottom - 20, bt.y * sy));
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 2.5);

      const b = getBounds(s.W, s.H, s.safeTop);
      const speed = 310;

      // Déplacement au pointeur (glisser/tap) ou clavier
      if (input.down || input.justDown) {
        s.targetX = Math.max(b.left + 16, Math.min(b.right - 16, input.x));
        s.targetY = Math.max(b.top + 16, Math.min(b.bottom - 16, input.y));
      }
      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        s.targetX = null;
        s.targetY = null;
        const m = Math.hypot(kx, ky) || 1;
        s.px += (kx / m) * speed * dt;
        s.py += (ky / m) * speed * dt;
      } else if (s.targetX !== null && s.targetY !== null) {
        const dx = s.targetX - s.px;
        const dy = s.targetY - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 4) {
          const step = Math.min(dist, speed * 1.12 * dt);
          s.px += (dx / dist) * step;
          s.py += (dy / dist) * step;
        } else if (!input.down) {
          s.targetX = null;
          s.targetY = null;
        }
      }
      s.px = Math.max(b.left + 16, Math.min(b.right - 16, s.px));
      s.py = Math.max(b.top + 16, Math.min(b.bottom - 16, s.py));

      // Collecte cristaux de mirage
      for (let i = s.crystals.length - 1; i >= 0; i--) {
        const c = s.crystals[i];
        c.phase += dt * 4;
        if (Math.hypot(s.px - c.x, s.py - c.y) <= c.r + 20) {
          s.crystals.splice(i, 1);
          s.collected += 1;
          if (api && api.addScore) api.addScore(45);
          if (s.collected % 3 === 0 && api && api.saveDino) api.saveDino(1);
          if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
          addBurst(s, c.x, c.y, "#fde047", 14);
          if (s.collected < s.target) spawnCrystal(s, b);
        }
      }

      // Éclairs nomades télégraphiés
      s.boltTimer -= dt;
      if (s.boltTimer <= 0) {
        spawnBolt(s, b);
        if (Math.random() < 0.35 && s.collected >= 4) spawnBolt(s, b);
        s.boltTimer = Math.max(0.55, s.boltInterval - s.collected * 0.03);
      }

      for (let i = s.bolts.length - 1; i >= 0; i--) {
        const bt = s.bolts[i];
        bt.age += dt;
        const striking = bt.age >= bt.telegraph && bt.age <= bt.telegraph + bt.strikeDur;
        if (striking && !bt.didDamage) {
          if (bt.age - dt < bt.telegraph) {
            addBurst(s, bt.x, bt.y, "#3df2ff", 10);
            if (api && api.audio && typeof api.audio.playBoom === "function") api.audio.playBoom();
          }
          if (s.invuln <= 0 && Math.hypot(s.px - bt.x, s.py - bt.y) <= bt.r + 12) {
            bt.didDamage = true;
            s.hp -= 1;
            s.invuln = 1.1;
            s.hitFlash = 1.0;
            addBurst(s, s.px, s.py, "#ef4444", 16);
            if (api && api.audio && typeof api.audio.playFail === "function") api.audio.playFail();
          }
        }
        if (bt.age >= bt.telegraph + bt.strikeDur) {
          s.bolts.splice(i, 1);
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) api.setProgress(Math.min(1, s.collected / s.target));

      if (s.hp <= 0 && !s.done) {
        s.done = true;
        if (api && api.fail) api.fail("Foudroyé dans le Désert Ionique !", { dinosSaved: Math.floor(s.collected / 3) });
      } else if (s.collected >= s.target && !s.done) {
        s.done = true;
        const perfect = s.hp === s.maxHp;
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(120 + s.hp * 40);
        if (api && api.win) {
          api.win("Mirages du Désert Ionique récoltés !", {
            dinosSaved: Math.floor(s.collected / 3) + 1,
            perfect
          });
        }
      }
    },

    draw(ctx, s) {
      const b = getBounds(s.W, s.H, s.safeTop);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#0e1b2e");
      bg.addColorStop(0.55, "#162d47");
      bg.addColorStop(1, "#2a2314");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Dunes d'or électrique ondulantes
      for (let k = 0; k < 4; k++) {
        const baseY = b.top + 45 + k * ((b.bottom - b.top) / 4);
        ctx.strokeStyle = k % 2 === 0 ? "rgba(250, 204, 21, 0.25)" : "rgba(61, 242, 255, 0.16)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let x = 0; x <= s.W; x += 28) {
          const y = baseY + Math.sin(x * 0.012 + k * 1.6 + s.time * 0.5) * 14;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      // Cristaux de mirage
      for (const c of s.crystals) {
        const pulse = 1 + Math.sin(c.phase) * 0.12;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.strokeStyle = "rgba(250, 204, 21, 0.55)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, c.r * 1.45 * pulse, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#3df2ff";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(0, -c.r * pulse);
        ctx.lineTo(c.r * 0.78 * pulse, 0);
        ctx.lineTo(0, c.r * pulse);
        ctx.lineTo(-c.r * 0.78 * pulse, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Zones d'éclairs télégraphiés & arcs
      for (const bt of s.bolts) {
        const ratio = Math.min(1, bt.age / bt.telegraph);
        const striking = bt.age >= bt.telegraph;
        ctx.save();
        if (!striking) {
          ctx.fillStyle = "rgba(61, 242, 255, 0.14)";
          ctx.strokeStyle = "#3df2ff";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bt.x, bt.y, bt.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = "rgba(250, 204, 21, 0.34)";
          ctx.beginPath();
          ctx.arc(bt.x, bt.y, bt.r * ratio, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
          ctx.beginPath();
          ctx.arc(bt.x, bt.y, bt.r, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(bt.x + 12, b.topY);
          ctx.lineTo(bt.x - 14, (b.topY + bt.y) * 0.5);
          ctx.lineTo(bt.x + 10, bt.y - 24);
          ctx.lineTo(bt.x, bt.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Ligne cible pointeur
      if (s.targetX !== null && s.targetY !== null) {
        ctx.strokeStyle = "rgba(61, 242, 255, 0.35)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.px, s.py);
        ctx.lineTo(s.targetX, s.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Joueur Alien
      const blink = s.invuln > 0 && Math.floor(s.time * 16) % 2 === 0;
      if (!blink) {
        if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawAlienHero === "function") {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.78, time: s.time });
        }
        ctx.strokeStyle = "#3df2ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.px, s.py, 17, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.28})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      ctx.fillStyle = "#fef08a";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`💎 Cristaux ${s.collected}/${s.target}`, 18, b.topY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fca5a5" : "#3df2ff";
      ctx.fillText(`⚡ PV ${"❤️".repeat(Math.max(0, s.hp))}`, s.W - 18, b.topY + 12);
    }
  });
})();
