// Dérive & Rebond — Spirale Stellaire (games/spawn_scroll_dino/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  function addWave(s, x, y, col, maxR) {
    s.waves.push({ x, y, r: 10, maxR: maxR || 64, life: 0.45, maxLife: 0.45, col });
  }

  function buildSector(worldR, targetCapsules) {
    const capsules = [];
    const bumpers = [];
    const mines = [];

    // 8 capsules disposées le long d'une spirale d'Ulam/stellaire
    for (let i = 0; i < targetCapsules; i++) {
      const ang = i * 1.15 + 0.4;
      const dist = 125 + (i / Math.max(1, targetCapsules - 1)) * (worldR - 185);
      capsules.push({
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist,
        r: 21,
        saved: false,
        phase: i * 0.9
      });
    }

    // Bumpers élastiques en anneaux
    const bumperCount = 9;
    for (let i = 0; i < bumperCount; i++) {
      const ang = (Math.PI * 2 * i) / bumperCount + 0.25;
      const dist = i % 2 === 0 ? worldR * 0.38 : worldR * 0.68;
      bumpers.push({
        x: Math.cos(ang) * dist,
        y: Math.sin(ang) * dist,
        r: i % 2 === 0 ? 24 : 28,
        hitAnim: 0
      });
    }

    // Mines rouges entre les anneaux (jamais trop près du centre)
    const mineCount = 7;
    for (let i = 0; i < mineCount; i++) {
      const ang = (Math.PI * 2 * i) / mineCount + 0.62;
      const dist = 195 + (i % 3) * 115;
      const mx = Math.cos(ang) * dist;
      const my = Math.sin(ang) * dist;
      const nearCapsule = capsules.some((c) => Math.hypot(c.x - mx, c.y - my) < 58);
      mines.push({
        x: nearCapsule ? Math.cos(ang + 0.25) * dist : mx,
        y: nearCapsule ? Math.sin(ang + 0.25) * dist : my,
        r: 17,
        phase: i * 1.3
      });
    }

    return { capsules, bumpers, mines };
  }

  window.DinoAlienGames.register("spawn_scroll_dino", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const worldR = Math.max(420, Number(p.worldRadius) || 540);
      const targetCapsules = Math.max(4, Math.floor(Number(p.targetCapsules) || 8));
      const maxLives = Math.max(1, Math.floor(Number(p.lives) || 3));
      const sec = buildSector(worldR, targetCapsules);
      const stars = [];
      for (let i = 0; i < 64; i++) {
        stars.push({ x: (Math.random() - 0.5) * worldR * 2.4, y: (Math.random() - 0.5) * worldR * 2.4, r: 1 + (i % 3) * 0.7 });
      }
      return {
        W, H, safeTop,
        worldR,
        px: 0, py: 0,
        vx: 0, vy: 0,
        camX: 0, camY: 0,
        dragStart: null,
        dragCurr: null,
        lives: maxLives,
        maxLives,
        invuln: 0,
        combo: 0,
        saved: 0,
        targetCapsules,
        capsules: sec.capsules,
        bumpers: sec.bumpers,
        mines: sec.mines,
        stars,
        waves: [],
        score: 0,
        dinosSaved: 0,
        time: 0,
        ended: false
      };
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.safeTop = Math.max(108, Number(s.safeTop) || 108);
    },
    update(dt, s, input, api) {
      if (s.ended) return;
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      s.safeTop = Math.max(108, Number(s.safeTop || (api && api.safeTop)) || 108);

      // Fronde (tire & relâche)
      if (input.justDown) {
        s.dragStart = { x: input.x, y: input.y };
        s.dragCurr = { x: input.x, y: input.y };
      }
      if (input.down && s.dragStart) {
        s.dragCurr = { x: input.x, y: input.y };
      }
      if (input.justUp && s.dragStart && s.dragCurr) {
        const dx = s.dragStart.x - s.dragCurr.x;
        const dy = s.dragStart.y - s.dragCurr.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 10) {
          const power = Math.min(180, dist) / 180;
          const speed = 260 + power * 420;
          s.vx = (dx / dist) * speed;
          s.vy = (dy / dist) * speed;
          addWave(s, s.px, s.py, "#2dd4bf", 46);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
        s.dragStart = null;
        s.dragCurr = null;
      }

      // Contrôle clavier (flèches + Espace pour impulsion)
      if (input.keys) {
        let kx = 0, ky = 0;
        if (input.keys.left) kx -= 1;
        if (input.keys.right) kx += 1;
        if (input.keys.up) ky -= 1;
        if (input.keys.down) ky += 1;
        if (kx !== 0 || ky !== 0) {
          const len = Math.hypot(kx, ky);
          s.vx += (kx / len) * 620 * dt;
          s.vy += (ky / len) * 620 * dt;
        }
      }
      if (input.justKeys && input.justKeys.action) {
        const spd = Math.hypot(s.vx, s.vy);
        if (spd > 10) {
          s.vx = (s.vx / spd) * Math.min(640, spd + 220);
          s.vy = (s.vy / spd) * Math.min(640, spd + 220);
        } else {
          s.vy -= 360;
        }
        addWave(s, s.px, s.py, "#2dd4bf", 46);
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      }

      // Mouvement + frottement spatial léger
      s.px += s.vx * dt;
      s.py += s.vy * dt;
      const damp = Math.pow(0.45, dt);
      s.vx *= damp;
      s.vy *= damp;
      if (Math.hypot(s.vx, s.vy) < 12) s.combo = 0;

      // Rebond bord circulaire du secteur stellaire
      const rDist = Math.hypot(s.px, s.py);
      const maxR = s.worldR - 20;
      if (rDist > maxR) {
        const nx = s.px / rDist;
        const ny = s.py / rDist;
        s.px = nx * maxR;
        s.py = ny * maxR;
        const dot = s.vx * nx + s.vy * ny;
        if (dot > 0) {
          s.vx = (s.vx - 2 * dot * nx) * 0.92;
          s.vy = (s.vy - 2 * dot * ny) * 0.92;
          addWave(s, s.px, s.py, "#38bdf8", 40);
          if (api && api.audio && api.audio.playTick) api.audio.playTick();
        }
      }

      // Bumpers élastiques (ricochet + combo)
      for (const b of s.bumpers) {
        if (b.hitAnim > 0) b.hitAnim = Math.max(0, b.hitAnim - dt);
        const dx = s.px - b.x;
        const dy = s.py - b.y;
        const d = Math.hypot(dx, dy);
        const minD = b.r + 18;
        if (d < minD && d > 0.001) {
          const nx = dx / d;
          const ny = dy / d;
          s.px = b.x + nx * (minD + 2);
          s.py = b.y + ny * (minD + 2);
          const curSpd = Math.max(360, Math.min(680, Math.hypot(s.vx, s.vy) * 1.18));
          s.vx = nx * curSpd;
          s.vy = ny * curSpd;
          b.hitAnim = 0.25;
          s.combo = Math.min(6, s.combo + 1);
          s.score += 10;
          if (api) {
            if (api.addScore) api.addScore(10);
            if (api.audio && api.audio.playNote) api.audio.playNote(380 + s.combo * 70, 0.14, "triangle");
          }
          addWave(s, b.x, b.y, "#a78bfa", 64);
        }
      }

      // Capsules dinos à sauver
      for (const cap of s.capsules) {
        if (cap.saved) continue;
        if (Math.hypot(s.px - cap.x, s.py - cap.y) < cap.r + 22) {
          cap.saved = true;
          s.saved += 1;
          s.dinosSaved += 1;
          s.combo = Math.min(6, s.combo + 1);
          const pts = 35 + s.combo * 10;
          s.score += pts;
          addWave(s, cap.x, cap.y, "#34d399", 72);
          if (api) {
            if (api.addScore) api.addScore(pts);
            if (api.saveDino) api.saveDino(1);
            if (api.setProgress) api.setProgress(Math.min(1, s.saved / s.targetCapsules));
            if (api.audio && api.audio.playCoin) api.audio.playCoin();
          }
          if (s.saved >= s.targetCapsules) {
            s.ended = true;
            const perfect = s.lives === s.maxLives;
            const bonus = s.lives * 25;
            s.score += bonus;
            if (api) {
              if (api.addScore) api.addScore(bonus);
              if (api.win) api.win("8 capsules dinos sauvées !", { score: s.score, dinosSaved: s.dinosSaved, perfect });
            }
            return;
          }
        }
      }

      // Mines rouges (3 vies)
      for (const m of s.mines) {
        const dx = s.px - m.x;
        const dy = s.py - m.y;
        const d = Math.hypot(dx, dy);
        if (d < m.r + 17 && s.invuln <= 0) {
          const nx = d > 0.01 ? dx / d : 1;
          const ny = d > 0.01 ? dy / d : 0;
          s.vx = nx * 320;
          s.vy = ny * 320;
          s.lives -= 1;
          s.combo = 0;
          s.invuln = 1.15;
          addWave(s, m.x, m.y, "#ef4444", 76);
          if (api && api.audio && api.audio.playBoom) api.audio.playBoom();
          if (s.lives <= 0) {
            s.ended = true;
            if (api && api.fail) api.fail("Trop de mines percutées !", { score: s.score, dinosSaved: s.dinosSaved });
            return;
          }
        }
      }

      // Caméra lissée centrée sous safeTop
      s.camX += (s.px - s.camX) * Math.min(1, dt * 8);
      s.camY += (s.py - s.camY) * Math.min(1, dt * 8);

      for (let i = s.waves.length - 1; i >= 0; i--) {
        const w = s.waves[i];
        w.life -= dt;
        if (w.life <= 0) s.waves.splice(i, 1);
      }
    },
    draw(ctx, s, drawApi) {
      const safeTop = Math.max(108, Number(s.safeTop || (drawApi && drawApi.safeTop)) || 108);
      const hudY = Math.round(safeTop + 22);
      const centerX = s.W * 0.5;
      const centerY = safeTop + (s.H - safeTop) * 0.52;

      ctx.fillStyle = "#060d1b";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(centerX - s.camX, centerY - s.camY);

      // Étoiles parallax légères + grille spirale
      for (const st of s.stars) {
        ctx.fillStyle = "rgba(186,230,253,0.45)";
        ctx.beginPath();
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = "rgba(45,212,191,0.18)";
      ctx.lineWidth = 1.5;
      for (let r = 140; r <= s.worldR; r += 130) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, s.worldR, 0, Math.PI * 2);
      ctx.stroke();

      // Bumpers élastiques
      for (const b of s.bumpers) {
        const scale = 1 + (b.hitAnim / 0.25) * 0.28;
        ctx.fillStyle = b.hitAnim > 0 ? "#c4b5fd" : "#312e81";
        ctx.strokeStyle = "#a78bfa";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Mines rouges
      for (const m of s.mines) {
        const pulse = 1 + Math.sin(s.time * 6 + m.phase) * 0.1;
        ctx.fillStyle = "#991b1b";
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#fecaca";
        ctx.beginPath();
        ctx.arc(m.x, m.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Capsules dinos
      for (const cap of s.capsules) {
        if (cap.saved) continue;
        const pulse = Math.sin(s.time * 4 + cap.phase) * 2.5;
        ctx.strokeStyle = "#2dd4bf";
        ctx.fillStyle = "rgba(45,212,191,0.16)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cap.x, cap.y, cap.r + pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawDino(ctx, cap.x, cap.y + 3, { scale: 0.48, color: "#34d399", mood: "happy", time: s.time });
        }
      }

      // Ondes de choc
      for (const w of s.waves) {
        const p = 1 - w.life / w.maxLife;
        ctx.save();
        ctx.globalAlpha = 1 - p;
        ctx.strokeStyle = w.col;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(w.x, w.y, 12 + p * w.maxR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ligne de visée fronde (en espace monde autour de l'alien)
      if (s.dragStart && s.dragCurr) {
        const dx = s.dragStart.x - s.dragCurr.x;
        const dy = s.dragStart.y - s.dragCurr.y;
        const dist = Math.min(180, Math.hypot(dx, dy));
        if (dist > 8) {
          const ang = Math.atan2(dy, dx);
          ctx.save();
          ctx.strokeStyle = "#fde047";
          ctx.lineWidth = 3;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.moveTo(s.px, s.py);
          ctx.lineTo(s.px + Math.cos(ang) * dist, s.py + Math.sin(ang) * dist);
          ctx.stroke();
          ctx.restore();
        }
      }

      // Alien joueur
      if (!(s.invuln > 0 && Math.floor(s.invuln * 14) % 2 === 0)) {
        if (window.DinoAlienVisuals) {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.px, s.py, { scale: 0.72, time: s.time });
        } else {
          ctx.fillStyle = "#2dd4bf";
          ctx.beginPath();
          ctx.arc(s.px, s.py, 16, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Indicateurs radar vers capsules hors écran
      for (const cap of s.capsules) {
        if (cap.saved) continue;
        const sx = centerX + (cap.x - s.camX);
        const sy = centerY + (cap.y - s.camY);
        if (sx < 16 || sx > s.W - 16 || sy < safeTop + 38 || sy > s.H - 16) {
          const ang = Math.atan2(sy - centerY, sx - centerX);
          const rx = Math.max(18, Math.min(s.W - 18, centerX + Math.cos(ang) * (s.W * 0.43)));
          const ry = Math.max(safeTop + 44, Math.min(s.H - 18, centerY + Math.sin(ang) * ((s.H - safeTop) * 0.42)));
          ctx.fillStyle = "#2dd4bf";
          ctx.beginPath();
          ctx.arc(rx, ry, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // HUD sous safeTop
      ctx.fillStyle = "#ccfbf1";
      ctx.font = "900 16px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText("🌀 " + s.saved + "/" + s.targetCapsules + "   ⭐ " + s.score + (s.combo > 1 ? "  x" + s.combo : "") + "   " + "❤️".repeat(Math.max(0, s.lives)), 18, hudY);
    }
  });
})();
