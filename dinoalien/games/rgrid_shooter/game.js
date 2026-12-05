// Grille Laser RGrid — Défense 360° (games/rgrid_shooter/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function spawnDrone(s, safeTop) {
    const playTop = safeTop + 48;
    const edge = Math.floor(Math.random() * 4);
    let x = s.W * 0.5, y = playTop + 16;
    if (edge === 0) { x = 20 + Math.random() * Math.max(40, s.W - 40); y = playTop + 10; }
    else if (edge === 1) { x = s.W - 18; y = playTop + Math.random() * Math.max(60, s.H - playTop - 30); }
    else if (edge === 2) { x = 20 + Math.random() * Math.max(40, s.W - 40); y = s.H - 18; }
    else { x = 18; y = playTop + Math.random() * Math.max(60, s.H - playTop - 30); }

    const isTurret = s.kills >= 4 && Math.random() < 0.35;
    s.drones.push({
      x, y,
      vx: 0, vy: 0,
      kind: isTurret ? "turret" : "chaser",
      speed: isTurret ? 66 : (88 + Math.min(45, s.kills * 2.5)),
      r: isTurret ? 15 : 13,
      angle: Math.random() * Math.PI * 2,
      fireT: 1.1 + Math.random() * 1.0
    });
  }

  window.DinoAlienGames.register("rgrid_shooter", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const maxShields = Math.max(1, Math.floor(Number(p.initialShields) || 3));
      const playTop = safeTop + 48;
      return {
        W, H, safeTop,
        px: W * 0.5,
        py: playTop + Math.max(80, (H - playTop) * 0.5),
        vx: 0, vy: 0,
        gx: 0, gy: 0,
        shields: maxShields,
        maxShields,
        kills: 0,
        targetKills: Math.max(8, Math.floor(Number(p.targetKills) || 16)),
        autoFireRate: Number(p.autoFireRate) || 0.28,
        burstCooldown: Number(p.burstCooldown) || 1.6,
        fireT: 0.15,
        burstT: 0,
        invulnT: 0,
        spawnT: 0.25,
        drones: [],
        shots: [],
        enemyOrbs: [],
        particles: [],
        ripples: [],
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      const safeTop = Math.max(108, Number(s.safeTop) || 108);
      const playTop = safeTop + 48;
      s.W = W;
      s.H = H;
      s.px = Math.max(24, Math.min(W - 24, s.px * sx));
      s.py = Math.max(playTop + 18, Math.min(H - 24, s.py * sy));
      for (const dr of s.drones) {
        dr.x = Math.max(20, Math.min(W - 20, dr.x * sx));
        dr.y = Math.max(playTop + 16, Math.min(H - 20, dr.y * sy));
      }
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      const safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const playTop = safeTop + 48;
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);
      if (s.burstT > 0) s.burstT = Math.max(0, s.burstT - dt);

      const spd = 270;
      let mx = 0, my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      const prevX = s.px, prevY = s.py;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my) || 1;
        s.px += (mx / len) * spd * dt;
        s.py += (my / len) * spd * dt;
      } else if (input.down) {
        const ty = Math.max(playTop + 18, input.y);
        const dx = input.x - s.px;
        const dy = ty - s.py;
        const dist = Math.hypot(dx, dy);
        if (dist > 3) {
          const step = Math.min(dist, spd * 1.25 * dt);
          s.px += (dx / dist) * step;
          s.py += (dy / dist) * step;
        }
      }
      s.px = Math.max(24, Math.min(s.W - 24, s.px));
      s.py = Math.max(playTop + 18, Math.min(s.H - 24, s.py));
      s.vx = (s.px - prevX) / Math.max(0.001, dt);
      s.vy = (s.py - prevY) / Math.max(0.001, dt);
      s.gx += s.vx * dt * 0.45;
      s.gy += s.vy * dt * 0.45;

      // Rafale 360° au tap / clic / Espace
      if ((input.justDown || input.justRightDown || input.justKeys.action) && s.burstT <= 0) {
        s.burstT = s.burstCooldown;
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + s.time * 0.5;
          s.shots.push({
            x: s.px,
            y: s.py,
            vx: Math.cos(a) * 430,
            vy: Math.sin(a) * 430,
            r: 5,
            burst: true
          });
        }
        s.ripples.push({ x: s.px, y: s.py, r: 12, alpha: 0.85, col: "#22d3ee" });
        if (api.audio) api.audio.playTick();
      }

      // Auto-tir vers le drone le plus proche
      s.fireT -= dt;
      if (s.fireT <= 0 && s.drones.length > 0) {
        let best = null;
        let bestD = Infinity;
        for (const dr of s.drones) {
          const d = Math.hypot(dr.x - s.px, dr.y - s.py);
          if (d < bestD) { bestD = d; best = dr; }
        }
        if (best) {
          const ang = Math.atan2(best.y - s.py, best.x - s.px);
          s.shots.push({
            x: s.px + Math.cos(ang) * 14,
            y: s.py + Math.sin(ang) * 14,
            vx: Math.cos(ang) * 460,
            vy: Math.sin(ang) * 460,
            r: 4.5,
            burst: false
          });
          s.fireT = s.autoFireRate;
        }
      }

      // Apparition des vagues
      s.spawnT -= dt;
      const remainingToWin = s.targetKills - s.kills;
      if (s.spawnT <= 0 && s.drones.length < Math.min(7, remainingToWin + 2)) {
        spawnDrone(s, safeTop);
        s.spawnT = Math.max(0.55, 1.05 - s.kills * 0.025);
      }

      // Tirs joueur
      for (let i = s.shots.length - 1; i >= 0; i--) {
        const sh = s.shots[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        let hit = false;
        for (let j = s.drones.length - 1; j >= 0; j--) {
          const dr = s.drones[j];
          if (Math.hypot(dr.x - sh.x, dr.y - sh.y) < dr.r + sh.r + 4) {
            for (let k = 0; k < 10; k++) {
              const a = Math.random() * Math.PI * 2;
              const sp = 50 + Math.random() * 140;
              s.particles.push({ x: dr.x, y: dr.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4, col: dr.kind === "turret" ? "#f472b6" : "#fb7185" });
            }
            s.ripples.push({ x: dr.x, y: dr.y, r: 8, alpha: 0.85, col: "#34d399" });
            s.drones.splice(j, 1);
            s.kills += 1;
            s.score += 20;
            api.addScore(20);
            if (s.kills % 4 === 0) {
              s.dinosSaved += 1;
              api.saveDino(1);
            }
            api.setProgress(s.kills / s.targetKills);
            if (api.audio) api.audio.playCoin();
            hit = true;
            if (s.kills >= s.targetKills) {
              const bonus = s.shields * 25;
              s.score += bonus;
              api.addScore(bonus);
              s.ended = true;
              api.win("Grille sécurisée !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.shields === s.maxShields
              });
              return;
            }
            break;
          }
        }
        if (hit || sh.x < -20 || sh.x > s.W + 20 || sh.y < playTop - 20 || sh.y > s.H + 20) {
          s.shots.splice(i, 1);
        }
      }

      // Drones & Tourelles
      for (let i = s.drones.length - 1; i >= 0; i--) {
        const dr = s.drones[i];
        const dx = s.px - dr.x;
        const dy = s.py - dr.y;
        const dist = Math.hypot(dx, dy) || 1;
        dr.angle += dt * (dr.kind === "turret" ? 2.5 : 4.0);
        if (dr.kind === "turret") {
          const desired = 140;
          const push = dist > desired ? 1 : -0.45;
          dr.x += (dx / dist) * dr.speed * push * dt + (-dy / dist) * 42 * dt;
          dr.y += (dy / dist) * dr.speed * push * dt + (dx / dist) * 42 * dt;
          dr.fireT -= dt;
          if (dr.fireT <= 0) {
            dr.fireT = 2.0;
            s.enemyOrbs.push({
              x: dr.x,
              y: dr.y,
              vx: (dx / dist) * 165,
              vy: (dy / dist) * 165,
              r: 6
            });
          }
        } else {
          dr.x += (dx / dist) * dr.speed * dt;
          dr.y += (dy / dist) * dr.speed * dt;
        }
        dr.x = Math.max(16, Math.min(s.W - 16, dr.x));
        dr.y = Math.max(playTop + 14, Math.min(s.H - 16, dr.y));

        if (dist < dr.r + 15) {
          s.drones.splice(i, 1);
          if (s.invulnT <= 0) {
            s.shields -= 1;
            s.invulnT = 1.2;
            s.ripples.push({ x: s.px, y: s.py, r: 10, alpha: 1, col: "#fb7185" });
            if (api.audio) api.audio.playBoom();
            if (s.shields <= 0) {
              s.ended = true;
              api.fail("Boucliers détruits !", { score: s.score, dinosSaved: s.dinosSaved });
              return;
            }
          }
        }
      }

      // Orbes ennemis
      for (let i = s.enemyOrbs.length - 1; i >= 0; i--) {
        const ob = s.enemyOrbs[i];
        ob.x += ob.vx * dt;
        ob.y += ob.vy * dt;
        if (s.invulnT <= 0 && Math.hypot(ob.x - s.px, ob.y - s.py) < ob.r + 13) {
          s.enemyOrbs.splice(i, 1);
          s.shields -= 1;
          s.invulnT = 1.2;
          s.ripples.push({ x: s.px, y: s.py, r: 10, alpha: 1, col: "#fb7185" });
          if (api.audio) api.audio.playFail();
          if (s.shields <= 0) {
            s.ended = true;
            api.fail("Boucliers détruits !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
          continue;
        }
        if (ob.x < -16 || ob.x > s.W + 16 || ob.y < playTop - 16 || ob.y > s.H + 16) {
          s.enemyOrbs.splice(i, 1);
        }
      }

      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.r += 210 * dt;
        rp.alpha -= 1.8 * dt;
        if (rp.alpha <= 0) s.ripples.splice(i, 1);
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(safeTop + 22);
      const playTop = safeTop + 40;

      ctx.fillStyle = "#050a14";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, playTop, s.W, Math.max(10, s.H - playTop));
      ctx.clip();

      // Grille néon dynamique inclinée selon le mouvement
      const tilt = Math.max(-0.08, Math.min(0.08, -s.vx * 0.0002));
      const pulse = 0.22 + 0.08 * Math.sin(s.time * 4);
      ctx.save();
      ctx.translate(s.W * 0.5, (playTop + s.H) * 0.5);
      ctx.rotate(tilt);
      ctx.translate(-s.W * 0.5, -(playTop + s.H) * 0.5);
      ctx.strokeStyle = "rgba(34, 211, 238, " + pulse.toFixed(2) + ")";
      ctx.lineWidth = 1.3;
      const cell = 56;
      const offX = ((-s.gx % cell) + cell) % cell;
      const offY = ((-s.gy % cell) + cell) % cell;
      for (let x = -cell + offX; x < s.W + cell; x += cell) {
        ctx.beginPath(); ctx.moveTo(x, playTop - 40); ctx.lineTo(x, s.H + 40); ctx.stroke();
      }
      for (let y = playTop - cell + offY; y < s.H + cell; y += cell) {
        ctx.beginPath(); ctx.moveTo(-40, y); ctx.lineTo(s.W + 40, y); ctx.stroke();
      }
      ctx.restore();

      // Ondes sur la grille
      for (const rp of s.ripples) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, rp.alpha * 0.75);
        ctx.strokeStyle = rp.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / 0.4);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
        ctx.restore();
      }

      // Tirs laser
      for (const sh of s.shots) {
        ctx.fillStyle = sh.burst ? "#fde047" : "#67e8f9";
        ctx.beginPath();
        ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbes ennemis
      for (const ob of s.enemyOrbs) {
        ctx.fillStyle = "#fb7185";
        ctx.strokeStyle = "#fff1f2";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ob.x, ob.y, ob.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Drones géométriques
      for (const dr of s.drones) {
        ctx.save();
        ctx.translate(dr.x, dr.y);
        ctx.rotate(dr.angle);
        ctx.fillStyle = dr.kind === "turret" ? "rgba(244, 114, 182, 0.35)" : "rgba(251, 113, 133, 0.35)";
        ctx.strokeStyle = dr.kind === "turret" ? "#f472b6" : "#fb7185";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (dr.kind === "turret") {
          ctx.moveTo(0, -dr.r);
          ctx.lineTo(dr.r, 0);
          ctx.lineTo(0, dr.r);
          ctx.lineTo(-dr.r, 0);
        } else {
          ctx.moveTo(dr.r, 0);
          ctx.lineTo(-dr.r * 0.8, dr.r * 0.85);
          ctx.lineTo(-dr.r * 0.8, -dr.r * 0.85);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Anneau rafale 360° + Alien
      const ready = s.burstT <= 0;
      ctx.save();
      ctx.strokeStyle = ready ? "#fde047" : "rgba(34, 211, 238, 0.45)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const ratio = ready ? 1 : 1 - s.burstT / s.burstCooldown;
      ctx.arc(s.px, s.py, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();

      if (s.invulnT > 0 && Math.floor(s.invulnT * 14) % 2 === 0) ctx.globalAlpha = 0.45;
      if (window.DinoAlienVisuals) {
        window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.65, time: s.time });
      }
      ctx.restore();
      ctx.restore();

      ctx.fillStyle = "#cffafe";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🔫 " + s.kills + "/" + s.targetKills + "   " + "🛡️".repeat(Math.max(0, s.shields)) + "   ⭐ " + s.score, 18, hudY);
    }
  });
})();
