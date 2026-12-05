// Ascension Stomp — Saut vers la Soucoupe (games/stomp_ascension/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function makePlat(x, y, type, W) {
    const w = Math.max(64, Math.min(92, W * 0.18));
    return {
      x,
      y,
      w,
      h: 14,
      type,
      vx: type === "moving" ? (Math.random() < 0.5 ? 105 : -105) : 0,
      broken: false
    };
  }

  function pickPlatType(altRatio) {
    const r = Math.random();
    if (r < 0.14) return "spring";
    if (r < 0.56 - altRatio * 0.22) return "normal";
    return "moving";
  }

  function populateWorld(s) {
    let topY = s.plats.length ? Math.min.apply(null, s.plats.map((p) => p.y)) : s.H - 46;
    const minLimit = -260;
    while (topY > minLimit) {
      const ratio = Math.min(1, s.altitude / Math.max(1, s.targetAltitude));
      const gap = 58 + Math.random() * (34 + ratio * 24);
      const ny = topY - gap;
      const nx = 44 + Math.random() * Math.max(40, s.W - 88);
      const type = pickPlatType(ratio);
      s.plats.push(makePlat(nx, ny, type, s.W));

      if (Math.random() < 0.2 && gap > 68) {
        s.plats.push(makePlat(44 + Math.random() * Math.max(40, s.W - 88), ny + gap * 0.5, "broken", s.W));
      }
      if (Math.random() < 0.22 && ny < s.H * 0.55) {
        s.enemies.push({
          x: 40 + Math.random() * Math.max(40, s.W - 80),
          y: ny - 22,
          vx: (Math.random() < 0.5 ? 1 : -1) * (68 + Math.random() * 48),
          r: 14
        });
      }
      topY = ny;
    }
  }

  window.DinoAlienGames.register("stomp_ascension", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const targetAltitude = Math.max(800, Number(p.targetAltitude) || 1800);
      const maxLives = Math.max(1, Math.floor(Number(p.lives) || 2));
      const startY = H - 56;
      const s = {
        W, H, safeTop,
        targetAltitude,
        altitude: 0,
        lives: maxLives,
        maxLives,
        px: W * 0.5,
        py: startY - 30,
        vx: 0,
        vy: -560,
        flipX: false,
        invulnT: 0,
        plats: [makePlat(W * 0.5, startY, "normal", W)],
        brokenHalves: [],
        enemies: [],
        particles: [],
        bgScroll: 0,
        score: 0,
        dinosSaved: 0,
        lastSavedStep: 0,
        time: 0
      };
      populateWorld(s);
      return s;
    },
    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      s.px = Math.max(16, Math.min(W - 16, s.px * sx));
      s.py = Math.max(Math.max(108, Number(s.safeTop) || 108), Math.min(H - 20, s.py * sy));
      for (const pl of s.plats) {
        pl.x = Math.max(32, Math.min(W - 32, pl.x * sx));
        pl.y *= sy;
        pl.w = Math.max(64, Math.min(92, W * 0.18));
      }
      for (const en of s.enemies) {
        en.x = Math.max(20, Math.min(W - 20, en.x * sx));
        en.y *= sy;
      }
    },
    update(dt, s, input, api) {
      s.time += dt;
      if (s.invulnT > 0) s.invulnT = Math.max(0, s.invulnT - dt);
      const safeTop = Math.max(108, Number(s.safeTop || api.safeTop) || 108);

      const addBurst = (x, y, col, n) => {
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = 50 + Math.random() * 140;
          s.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.45, col });
        }
      };

      // Pilotage horizontal tactile/souris + clavier
      let move = 0;
      if (input.keys.left) move -= 1;
      if (input.keys.right) move += 1;
      if (input.down) {
        const dx = input.x - s.px;
        if (Math.abs(dx) > 8) move = Math.max(-1, Math.min(1, dx / 65));
      }

      s.vx += move * 1900 * dt;
      s.vx *= Math.pow(0.84, dt * 60);
      if (Math.abs(move) > 0.08) s.flipX = move < 0;

      if (input.keys.down) s.vy += 1200 * dt;

      const GRAV = 1040;
      const BOUNCE_V = -600;
      const prevY = s.py;
      s.vy += GRAV * dt;
      s.px += s.vx * dt;

      // Wrap horizontal gauche <-> droite
      if (s.px > s.W + 16) s.px -= s.W + 32;
      if (s.px < -16) s.px += s.W + 32;

      const scrollLine = safeTop + Math.max(110, (s.H - safeTop) * 0.42);
      if (s.py < scrollLine && s.vy < 0) {
        const dyScroll = -s.vy * dt;
        s.altitude += dyScroll;
        s.bgScroll = (s.bgScroll + dyScroll) % 64;
        const ptsGain = dyScroll * 0.14;
        s.score += ptsGain;
        for (const pl of s.plats) pl.y += dyScroll;
        for (const bh of s.brokenHalves) bh.y += dyScroll;
        for (const en of s.enemies) en.y += dyScroll;
        for (const pt of s.particles) pt.y += dyScroll;

        const stepCheck = Math.floor(s.altitude / 600);
        if (stepCheck > s.lastSavedStep) {
          s.lastSavedStep = stepCheck;
          api.addScore(80);
          api.saveDino(1);
          s.dinosSaved += 1;
        }
      } else {
        const sub = 3;
        for (let k = 0; k < sub; k++) {
          s.py += (s.vy * dt) / sub;
          if (s.vy > 0) {
            for (let j = s.plats.length - 1; j >= 0; j--) {
              const pl = s.plats[j];
              if (pl.broken) continue;
              const feet = s.py + 18;
              if (Math.abs(s.px - pl.x) <= pl.w * 0.5 + 12 &&
                  feet >= pl.y - 6 && feet <= pl.y + 12 &&
                  prevY + 18 <= pl.y + 14) {
                if (pl.type === "broken") {
                  pl.broken = true;
                  s.brokenHalves.push(
                    { x: pl.x - 14, y: pl.y, vx: -65, vy: 10 },
                    { x: pl.x + 14, y: pl.y, vx: 65, vy: 10 }
                  );
                  s.plats.splice(j, 1);
                  if (api.audio) api.audio.playTick();
                } else if (pl.type === "spring") {
                  s.py = pl.y - 18;
                  s.vy = BOUNCE_V * 1.48;
                  s.score += 25;
                  api.addScore(25);
                  addBurst(pl.x, pl.y, "#fde047", 12);
                  if (api.audio) {
                    if (typeof api.audio.playNote === "function") api.audio.playNote(760, 0.14, "triangle");
                    else api.audio.playCoin();
                  }
                  break;
                } else {
                  s.py = pl.y - 18;
                  s.vy = BOUNCE_V;
                  if (api.audio) api.audio.playTick();
                  break;
                }
              }
            }
          }
        }
      }

      for (const pl of s.plats) {
        if (pl.type === "moving") {
          pl.x += pl.vx * dt;
          if ((pl.x > s.W - pl.w * 0.5 && pl.vx > 0) || (pl.x < pl.w * 0.5 && pl.vx < 0)) {
            pl.vx *= -1;
          }
        }
      }
      for (let i = s.plats.length - 1; i >= 0; i--) {
        if (s.plats[i].y > s.H + 40) s.plats.splice(i, 1);
      }

      for (let i = s.brokenHalves.length - 1; i >= 0; i--) {
        const bh = s.brokenHalves[i];
        bh.x += bh.vx * dt;
        bh.y += bh.vy * dt;
        bh.vy += GRAV * dt;
        if (bh.y > s.H + 40) s.brokenHalves.splice(i, 1);
      }

      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i];
        en.x += en.vx * dt;
        if (en.x < 20) { en.x = 20; en.vx = Math.abs(en.vx); }
        if (en.x > s.W - 20) { en.x = s.W - 20; en.vx = -Math.abs(en.vx); }
        if (en.y > s.H + 50) { s.enemies.splice(i, 1); continue; }

        if (Math.hypot(s.px - en.x, s.py - en.y) < en.r + 16) {
          if (s.vy > 0 && s.py < en.y + 4) {
            s.vy = BOUNCE_V * 1.18;
            s.score += 50;
            api.addScore(50);
            addBurst(en.x, en.y, "#fde047", 14);
            if (api.audio) api.audio.playCoin();
            s.enemies.splice(i, 1);
          } else if (s.invulnT <= 0) {
            s.lives -= 1;
            s.invulnT = 1.2;
            s.vy = -440;
            addBurst(s.px, s.py, "#fb7185", 14);
            if (api.audio) api.audio.playFail();
            if (s.lives <= 0) {
              api.fail("Touché par un drone !", { score: Math.round(s.score), dinosSaved: s.dinosSaved });
              return;
            }
          }
        }
      }

      if (s.py > s.H + 18) {
        if (s.lives > 1) {
          s.lives -= 1;
          s.invulnT = 1.2;
          s.py = s.H - 42;
          s.vy = BOUNCE_V * 1.15;
          s.plats.push(makePlat(Math.max(44, Math.min(s.W - 44, s.px)), s.H - 24, "normal", s.W));
          addBurst(s.px, s.py, "#fb7185", 14);
          if (api.audio) api.audio.playFail();
        } else {
          if (api.audio) api.audio.playFail();
          api.fail("Chute dans le vide !", { score: Math.round(s.score), dinosSaved: s.dinosSaved });
          return;
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      populateWorld(s);
      const progress = Math.min(1, s.altitude / s.targetAltitude);
      api.setProgress(progress);

      if (s.altitude >= s.targetAltitude) {
        const bonus = 80 + Math.round(Math.max(0, Number(api.remaining) || 0) * 3);
        s.score = Math.round(s.score + bonus);
        s.dinosSaved += 1;
        api.addScore(bonus);
        api.saveDino(1);
        api.win("Sauvé par la soucoupe !", {
          score: s.score,
          dinosSaved: s.dinosSaved,
          perfect: s.lives === s.maxLives
        });
      }
    },
    draw(ctx, s) {
      const top = Math.max(108, Number(s.safeTop) || 108);
      const hudY = Math.round(top + 22);
      const ratio = Math.min(1, s.altitude / Math.max(1, s.targetAltitude));

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#051923");
      bg.addColorStop(1, "#1e293b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Lignes d'altitude
      ctx.strokeStyle = "rgba(148, 163, 184, 0.14)";
      ctx.lineWidth = 1;
      for (let y = (s.bgScroll % 64) + hudY; y < s.H; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s.W, y);
        ctx.stroke();
      }

      // Soucoupe cible en haut à l'approche du sommet
      if (ratio > 0.72) {
        const saucY = hudY + 40 - (1 - ratio) * 180;
        const saucX = s.W * 0.5;
        ctx.fillStyle = "rgba(163, 230, 53, 0.18)";
        ctx.beginPath();
        ctx.moveTo(saucX - 30, saucY + 10);
        ctx.lineTo(saucX + 30, saucY + 10);
        ctx.lineTo(saucX + 54, s.H);
        ctx.lineTo(saucX - 54, s.H);
        ctx.closePath();
        ctx.fill();

        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, saucX, saucY, { scale: 0.75, time: s.time });
        }
      }

      // Plateformes
      for (const pl of s.plats) {
        if (pl.y < top - 10 || pl.y > s.H + 20) continue;
        if (pl.type === "normal") ctx.fillStyle = "#4ade80";
        else if (pl.type === "moving") ctx.fillStyle = "#22d3ee";
        else if (pl.type === "spring") ctx.fillStyle = "#facc15";
        else ctx.fillStyle = "#92400e";

        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(pl.x - pl.w * 0.5, pl.y - pl.h * 0.5, pl.w, pl.h, 6);
        ctx.fill();
        ctx.stroke();

        if (pl.type === "broken") {
          ctx.strokeStyle = "#451a03";
          ctx.beginPath();
          ctx.moveTo(pl.x - 4, pl.y - 6);
          ctx.lineTo(pl.x + 2, pl.y);
          ctx.lineTo(pl.x - 3, pl.y + 6);
          ctx.stroke();
        } else if (pl.type === "spring") {
          ctx.fillStyle = "#ef4444";
          ctx.fillRect(pl.x - 10, pl.y - pl.h * 0.5 - 6, 20, 6);
        }
      }

      for (const bh of s.brokenHalves) {
        ctx.fillStyle = "#92400e";
        ctx.fillRect(bh.x - 14, bh.y - 5, 28, 10);
      }

      // Drones ennemis
      for (const en of s.enemies) {
        if (en.y < top - 10) continue;
        ctx.fillStyle = "#fb7185";
        ctx.strokeStyle = "#fff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(en.x, en.y, en.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.fillRect(en.x - 6, en.y - 3, 4, 4);
        ctx.fillRect(en.x + 2, en.y - 3, 4, 4);
      }

      if (s.invulnT <= 0 || Math.floor(s.time * 16) % 2 === 0) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, s.px, s.py, { scale: 0.68, flipX: s.flipX, time: s.time });
        }
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.45);
        ctx.fillStyle = pt.col;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const pct = Math.min(100, Math.round(ratio * 100));
      ctx.fillStyle = "#ecfccb";
      ctx.font = "900 17px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("🦘 Alt " + pct + "%  " + "🛡️".repeat(Math.max(0, s.lives)) + "  ⭐ " + Math.round(s.score), 22, hudY);
    }
  });
})();
