// Propulseur Vers — Baies Dino (games/propulseur_vers/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const ARENA = 512;

  function getLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const hudY = Math.round(top + 20);
    const arenaTop = top + 38;
    const availW = Math.max(200, W - 24);
    const availH = Math.max(200, H - arenaTop - 16);
    const size = Math.min(availW, availH);
    const ox = (W - size) * 0.5;
    const oy = arenaTop + (availH - size) * 0.5;
    return { top, hudY, ox, oy, size, scale: size / ARENA };
  }

  function sprayParticles(s, x, y, count, angle, thrust, jitter, color) {
    for (let i = 0; i < count; i++) {
      const a = angle - jitter + Math.random() * jitter * 2;
      const d = thrust * Math.random();
      s.particles.push({
        x, y,
        vx: Math.cos(a) * d,
        vy: Math.sin(a) * d,
        r: 2 + Math.random() * 5,
        alpha: 0.4 + Math.random() * 0.5,
        scale: 1,
        color: color || "#84cc16"
      });
    }
  }

  function spraySparks(s, x, y, count) {
    for (let i = 0; i < count; i++) {
      const vx = -210 + Math.random() * 420;
      const vy = -210 + Math.random() * 420;
      s.sparks.push({
        x, y, vx, vy,
        rot: Math.atan2(vy, vx),
        len: 10 + Math.random() * 16,
        scale: 1
      });
    }
  }

  function addBerry(s) {
    for (let tries = 0; tries < 15; tries++) {
      const x = 34 + Math.random() * (ARENA - 68);
      const y = 34 + Math.random() * (ARENA - 68);
      if (Math.hypot(x - s.player.x, y - s.player.y) > 58) {
        s.berries.push({ x, y, scale: 0.16 });
        return;
      }
    }
    s.berries.push({ x: 34 + Math.random() * (ARENA - 68), y: 34 + Math.random() * (ARENA - 68), scale: 0.16 });
  }

  function addWorm(s, x, y) {
    if (s.worms.length >= 8) s.worms.shift();
    s.worms.push({
      x, y, vx: 0, vy: 0,
      rot: Math.random() * Math.PI * 2,
      t: Math.random() * 10
    });
  }

  function rotateTowards(angle, target, amount) {
    let dif = (target - angle) % (Math.PI * 2);
    if (dif > Math.PI) dif -= Math.PI * 2;
    else if (dif < -Math.PI) dif += Math.PI * 2;
    if (Math.abs(dif) < amount) return target;
    return angle + Math.sign(dif) * amount;
  }

  window.DinoAlienGames.register("propulseur_vers", {
    init(env) {
      const p = env.params || {};
      const targetBerries = Math.max(5, Math.floor(Number(p.targetBerries) || 12));
      const maxLives = Math.max(1, Math.floor(Number(p.maxLives) || 3));
      const state = {
        W: env.W || 600,
        H: env.H || 600,
        safeTop: Math.max(108, Number(env.safeTop) || 108),
        player: { x: 256, y: 256, vx: 0, vy: 0, r: 12 },
        berries: [],
        worms: [],
        particles: [],
        sparks: [],
        spawnAccum: 0,
        eaten: 0,
        targetBerries,
        lives: maxLives,
        maxLives,
        invuln: 0.8,
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
      for (let i = 0; i < 3; i++) addBerry(state);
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
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, s.safeTop);

      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);

      const thrust = 1120 * dt;
      let ax = 0;
      let ay = 0;
      if (input.keys) {
        if (input.keys.left) ax -= 1;
        if (input.keys.right) ax += 1;
        if (input.keys.up) ay -= 1;
        if (input.keys.down) ay += 1;
      }
      if (ax === 0 && ay === 0 && input.down) {
        const mx = (input.x - lay.ox) / lay.scale;
        const my = (input.y - lay.oy) / lay.scale;
        const dx = mx - s.player.x;
        const dy = my - s.player.y;
        const d = Math.hypot(dx, dy);
        if (d > 10) {
          ax = dx / d;
          ay = dy / d;
        }
      }
      if (ax !== 0 && ay !== 0) {
        const mag = Math.hypot(ax, ay) || 1;
        ax /= mag;
        ay /= mag;
      }

      s.player.vx += ax * thrust;
      s.player.vy += ay * thrust;
      const pFric = Math.pow(0.015, dt);
      s.player.vx *= pFric;
      s.player.vy *= pFric;
      s.player.x += s.player.vx * dt;
      s.player.y += s.player.vy * dt;

      // Toroidal wrap-around
      if (s.player.x < -s.player.r) s.player.x = ARENA + s.player.r;
      else if (s.player.x > ARENA + s.player.r) s.player.x = -s.player.r;
      if (s.player.y < -s.player.r) s.player.y = ARENA + s.player.r;
      else if (s.player.y > ARENA + s.player.r) s.player.y = -s.player.r;

      const spd = Math.hypot(s.player.vx, s.player.vy);
      if (spd > 45 && s.particles.length < 90) {
        sprayParticles(s, s.player.x, s.player.y, 1, Math.atan2(s.player.vy, s.player.vx) + Math.PI, spd * 0.45, 0.35, "#38d6ff");
      }

      // Spawn berries
      s.spawnAccum += dt;
      if (s.spawnAccum >= 0.9 && s.berries.length < 6) {
        s.spawnAccum = 0;
        addBerry(s);
      }

      // Update berries (grow -> hatch into worm)
      for (let i = s.berries.length - 1; i >= 0; i--) {
        const b = s.berries[i];
        b.scale += 0.145 * dt;
        const r = 12 * b.scale;
        if (Math.hypot(s.player.x - b.x, s.player.y - b.y) <= s.player.r + Math.max(7, r)) {
          s.eaten += 1;
          const ripeBonus = b.scale > 0.68 ? 15 : 0;
          const pts = 25 + ripeBonus;
          s.score += pts;
          spraySparks(s, b.x, b.y, 10);
          s.berries.splice(i, 1);

          if (s.eaten % 3 === 0) {
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
          }
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.setProgress) api.setProgress(Math.min(1, s.eaten / s.targetBerries));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.eaten >= s.targetBerries) {
            const bonus = 80 + s.lives * 25;
            s.score += bonus;
            s.dinosSaved += 1;
            if (api) {
              if (api.addScore) api.addScore(bonus);
              if (api.saveDino) api.saveDino(1);
            }
            s.ended = true;
            if (api && api.win) {
              api.win("Moisson de baies réussie !", {
                score: s.score,
                dinosSaved: s.dinosSaved,
                perfect: s.lives === s.maxLives
              });
            }
            return;
          }
          continue;
        }
        if (b.scale >= 1.0) {
          sprayParticles(s, b.x, b.y, 14, 0, 130, Math.PI, "#a855f7");
          addWorm(s, b.x, b.y);
          s.berries.splice(i, 1);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }

      // Chasing worms
      const wFric = Math.pow(0.06, dt);
      for (const w of s.worms) {
        w.t += dt * 15;
        const targetAng = Math.atan2(s.player.y - w.y, s.player.x - w.x);
        w.rot = rotateTowards(w.rot, targetAng, 2.25 * dt);
        w.vx += Math.cos(w.rot) * 270 * dt;
        w.vy += Math.sin(w.rot) * 270 * dt;
        w.vx *= wFric;
        w.vy *= wFric;
        w.x += w.vx * dt;
        w.y += w.vy * dt;

        if (s.invuln <= 0 && Math.hypot(w.x - s.player.x, w.y - s.player.y) < s.player.r + 9) {
          s.lives -= 1;
          s.invuln = 1.35;
          spraySparks(s, s.player.x, s.player.y, 14);
          const kb = Math.atan2(w.y - s.player.y, w.x - s.player.x);
          w.vx = Math.cos(kb) * 220;
          w.vy = Math.sin(kb) * 220;
          if (api && api.audio && api.audio.playFail) api.audio.playFail();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Dévoré par les vers aliens !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Particles & sparks
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.25, dt);
        pt.vy *= Math.pow(0.25, dt);
        pt.scale -= 1.6 * dt;
        if (pt.scale <= 0) s.particles.splice(i, 1);
      }
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.05, dt);
        sp.vy *= Math.pow(0.05, dt);
        sp.scale *= Math.pow(0.02, dt);
        if (sp.scale <= 0.04) s.sparks.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const lay = getLayout(s.W, s.H, safeTop);
      const sc = lay.scale;

      ctx.fillStyle = "#080f12";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.fillStyle = "#0e1a1f";
      ctx.fillRect(lay.ox, lay.oy, lay.size, lay.size);

      ctx.save();
      ctx.beginPath();
      ctx.rect(lay.ox, lay.oy, lay.size, lay.size);
      ctx.clip();

      // Subtle grid
      ctx.strokeStyle = "rgba(132, 204, 22, 0.08)";
      ctx.lineWidth = 1;
      for (let i = 32; i < ARENA; i += 48) {
        ctx.beginPath();
        ctx.moveTo(lay.ox + i * sc, lay.oy);
        ctx.lineTo(lay.ox + i * sc, lay.oy + lay.size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(lay.ox, lay.oy + i * sc);
        ctx.lineTo(lay.ox + lay.size, lay.oy + i * sc);
        ctx.stroke();
      }

      // Particles
      for (const pt of s.particles) {
        ctx.save();
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = Math.max(0, pt.alpha * pt.scale);
        ctx.beginPath();
        ctx.arc(lay.ox + pt.x * sc, lay.oy + pt.y * sc, Math.max(1, pt.r * pt.scale * sc), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Sparks
      for (const sp of s.sparks) {
        ctx.save();
        ctx.translate(lay.ox + sp.x * sc, lay.oy + sp.y * sc);
        ctx.rotate(sp.rot);
        ctx.fillStyle = "#fde047";
        ctx.fillRect(0, -1.5 * sc, sp.len * sp.scale * sc, 3 * sc);
        ctx.restore();
      }

      // Berries
      for (const b of s.berries) {
        const bx = lay.ox + b.x * sc;
        const by = lay.oy + b.y * sc;
        const r = Math.max(3.5, 13 * b.scale * sc);
        if (b.scale > 0.62) {
          ctx.strokeStyle = "rgba(248, 113, 113, " + Math.min(1, (b.scale - 0.62) * 2.6).toFixed(2) + ")";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(bx, by, r + (4 + Math.sin(s.time * 16) * 2) * sc, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = b.scale > 0.78 ? "#fb7185" : "#84cc16";
        ctx.beginPath();
        ctx.arc(bx, by, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ecfccb";
        ctx.beginPath();
        ctx.arc(bx - r * 0.28, by - r * 0.28, r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }

      // Worms (6 tapered wiggling segments)
      for (const w of s.worms) {
        ctx.save();
        ctx.translate(lay.ox + w.x * sc, lay.oy + w.y * sc);
        ctx.rotate(w.rot);
        const stretch = 1 + Math.sin(w.t) * 0.18;
        ctx.scale(stretch * sc, sc);
        let currRadius = 6.8;
        let currX = 6;
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = i === 0 ? "#c084fc" : "rgba(168, 85, 247, 0.78)";
          ctx.beginPath();
          ctx.arc(currX, Math.sin(w.t + i * 0.7) * 1.6, Math.max(1.8, currRadius), 0, Math.PI * 2);
          ctx.fill();
          currX -= currRadius * 0.95;
          currRadius -= 0.85;
        }
        ctx.restore();
      }

      // Player glider
      if (s.invuln <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        const px = lay.ox + s.player.x * sc;
        const py = lay.oy + s.player.y * sc;
        ctx.fillStyle = "rgba(56, 214, 255, 0.25)";
        ctx.strokeStyle = "#38d6ff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, s.player.r * sc * 1.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, px, py, { scale: Math.max(0.32, sc * 0.56), time: s.time });
        }
      }
      ctx.restore();

      // Toroidal arena frame
      ctx.strokeStyle = "#84cc16";
      ctx.lineWidth = 2.5;
      ctx.strokeRect(lay.ox, lay.oy, lay.size, lay.size);

      // HUD
      ctx.fillStyle = "#ecfccb";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(
        "🫐 " + s.eaten + "/" + s.targetBerries + "   🐛 " + s.worms.length + "   ⭐ " + s.score + "   " + "❤️".repeat(Math.max(0, s.lives)),
        Math.max(16, lay.ox),
        lay.hudY
      );
    }
  });
})();
