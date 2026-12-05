// Grappin Liane — Vol Pendulaire (games/grappin_liane/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const VW = 560;
  const VH = 440;

  function getLayout(s, drawApi) {
    const safeTop = Math.max(108, Number((s && s.safeTop) || (drawApi && drawApi.safeTop)) || 108);
    const hudY = Math.round(safeTop + 20);
    const topY = safeTop + 40;
    const availW = Math.max(220, (s.W || 600) - 16);
    const availH = Math.max(200, (s.H || 600) - topY - 12);
    const scale = Math.min(availW / VW, availH / VH);
    const ox = ((s.W || 600) - VW * scale) * 0.5;
    const oy = topY + (availH - VH * scale) * 0.5;
    return { safeTop, hudY, topY, scale, ox, oy };
  }

  function buildAnchors(goalX) {
    const anchors = [];
    let x = 210;
    let idx = 0;
    while (x < goalX - 90) {
      anchors.push({
        id: idx,
        x,
        y: 66 + ((idx * 37) % 68),
        r: 12,
        used: false
      });
      x += 175 + ((idx * 29) % 45);
      idx++;
    }
    return anchors;
  }

  function findBestAnchor(s) {
    let best = null;
    let bestScore = Infinity;
    for (const a of s.anchors) {
      const dx = a.x - s.dino.x;
      const dy = a.y - s.dino.y;
      const dist = Math.hypot(dx, dy);
      if (dx >= -50 && dist <= 315) {
        const score = dist - (dx > 15 ? 55 : 0);
        if (score < bestScore) {
          bestScore = score;
          best = a;
        }
      }
    }
    return best;
  }

  function spawnTrail(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 30 + Math.random() * 90;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.42,
        maxLife: 0.42,
        col
      });
    }
  }

  window.DinoAlienGames.register("grappin_liane", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 600;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const goalX = Math.max(1400, Number(p.goalDist) || 2650);
      const gravity = Math.max(480, Number(p.gravity) || 740);

      return {
        W, H, safeTop,
        vw: VW, vh: VH,
        goalX,
        gravity,
        camX: 0,
        dino: { x: 65, y: 230, vx: 135, vy: 0, r: 14 },
        anchors: buildAnchors(goalX),
        hook: null,
        ropeLen: 120,
        wasHolding: false,
        bestAnchorId: -1,
        particles: [],
        trailTimer: 0,
        swings: 0,
        dinosSaved: 0,
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      const holding = Boolean(
        input.down ||
        (input.keys && (input.keys.action || input.keys.up || input.keys.right))
      );

      const candidate = findBestAnchor(s);
      s.bestAnchorId = candidate ? candidate.id : -1;

      // Accrochage
      if (holding && !s.hook && candidate) {
        const dist = Math.hypot(candidate.x - s.dino.x, candidate.y - s.dino.y);
        s.hook = candidate;
        s.ropeLen = Math.max(72, Math.min(215, dist));
        if (!candidate.used) {
          candidate.used = true;
          s.swings += 1;
          if (api && api.addScore) api.addScore(25);
          if (s.swings % 4 === 0) {
            s.dinosSaved += 1;
            if (api && api.saveDino) api.saveDino(1);
          }
        }
        if (s.dino.vx < 90) s.dino.vx += 85;
        spawnTrail(s, candidate.x, candidate.y, "#2dd4bf", 8);
        if (api && api.audio && api.audio.playTick) api.audio.playTick();
      } else if (!holding && s.hook) {
        // Relâchement propulsé
        if (s.dino.vx > 30) {
          s.dino.vx = Math.min(480, s.dino.vx * 1.07 + 28);
          s.dino.vy -= 42;
        }
        spawnTrail(s, s.dino.x, s.dino.y, "#fde047", 6);
        s.hook = null;
        if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
      }
      s.wasHolding = holding;

      // Gravité + mouvement
      s.dino.vy += s.gravity * dt;
      s.dino.x += s.dino.vx * dt;
      s.dino.y += s.dino.vy * dt;

      // Plateforme de départ
      if (s.dino.x >= 0 && s.dino.x <= 185 && s.dino.y + s.dino.r >= 254 && s.dino.y <= 270 && s.dino.vy >= 0) {
        s.dino.y = 254 - s.dino.r;
        s.dino.vy = 0;
        s.dino.vx = Math.max(135, s.dino.vx);
      }

      // Contrainte pendulaire si accroché
      if (s.hook) {
        if (s.ropeLen > 125) s.ropeLen -= 18 * dt;
        const rx = s.dino.x - s.hook.x;
        const ry = s.dino.y - s.hook.y;
        const d = Math.hypot(rx, ry) || 1;
        const nx = rx / d;
        const ny = ry / d;
        if (d > s.ropeLen) {
          s.dino.x = s.hook.x + nx * s.ropeLen;
          s.dino.y = s.hook.y + ny * s.ropeLen;
          const vRad = s.dino.vx * nx + s.dino.vy * ny;
          if (vRad > 0) {
            s.dino.vx -= vRad * nx;
            s.dino.vy -= vRad * ny;
          }
        }
        // Assistance tangentielle vers la droite en bas de l'arc
        if (ny > 0.1) {
          const tx = ny;
          const ty = -nx;
          s.dino.vx += tx * 165 * dt;
          s.dino.vy += ty * 165 * dt;
        }
        s.dino.vx *= Math.pow(0.96, dt * 60);
      }

      // Plafond doux
      if (s.dino.y < 20) {
        s.dino.y = 20;
        s.dino.vy = Math.abs(s.dino.vy) * 0.4;
      }
      if (s.dino.x < 18) {
        s.dino.x = 18;
        s.dino.vx = Math.abs(s.dino.vx);
      }

      // Caméra
      const targetCam = Math.max(0, Math.min(s.goalX - VW + 90, s.dino.x - VW * 0.28));
      s.camX += (targetCam - s.camX) * Math.min(1, dt * 8);

      // Trainée
      s.trailTimer += dt;
      if (s.trailTimer >= 0.045) {
        s.trailTimer = 0;
        s.particles.push({
          x: s.dino.x,
          y: s.dino.y,
          vx: -s.dino.vx * 0.12,
          vy: (Math.random() - 0.5) * 24,
          life: 0.3,
          maxLife: 0.3,
          col: s.hook ? "#2dd4bf" : "#38bdf8"
        });
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      if (api && api.setProgress) {
        api.setProgress(Math.max(0, Math.min(1, s.dino.x / s.goalX)));
      }

      // Chute dans le vide laser
      if (s.dino.y + s.dino.r >= VH - 14) {
        s.done = true;
        spawnTrail(s, s.dino.x, VH - 18, "#ef4444", 16);
        if (api && api.audio && api.audio.playFail) api.audio.playFail();
        if (api && api.fail) {
          api.fail("Tombé dans le vide laser !", { dist: Math.floor(s.dino.x), dinosSaved: s.dinosSaved });
        }
        return;
      }

      // Portail atteint
      if (s.dino.x >= s.goalX - 24) {
        s.done = true;
        s.dinosSaved += 1;
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(200);
        if (api && api.audio && api.audio.playWin) api.audio.playWin();
        if (api && api.win) {
          api.win("Portail atteint au grappin !", {
            dinosSaved: s.dinosSaved,
            perfect: api.remaining > 15,
            stars: api.remaining > 16 ? 10 : 8
          });
        }
      }
    },

    draw(ctx, s, drawApi) {
      const lay = getLayout(s, drawApi);

      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#081426");
      bg.addColorStop(1, "#040711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(lay.ox, lay.oy);
      ctx.scale(lay.scale, lay.scale);

      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      ctx.clip();

      ctx.fillStyle = "rgba(9, 17, 36, 0.9)";
      ctx.fillRect(0, 0, VW, VH);

      // Parallaxe étoiles
      ctx.fillStyle = "rgba(148, 163, 184, 0.22)";
      for (let i = 0; i < 24; i++) {
        const sx = ((i * 97 - s.camX * 0.25) % VW + VW) % VW;
        const sy = 28 + ((i * 53) % (VH - 80));
        ctx.fillRect(sx, sy, 2.5, 2.5);
      }

      ctx.save();
      ctx.translate(-s.camX, 0);

      // Plateforme de départ
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2.5;
      ctx.fillRect(10, 254, 175, 16);
      ctx.strokeRect(10, 254, 175, 16);

      // Ancres lumineuses
      for (const a of s.anchors) {
        if (a.x < s.camX - 40 || a.x > s.camX + VW + 40) continue;
        const isBest = a.id === s.bestAnchorId && !s.hook;
        const isHooked = s.hook && s.hook.id === a.id;
        ctx.strokeStyle = isHooked ? "#fde047" : isBest ? "#2dd4bf" : "rgba(45, 212, 191, 0.45)";
        ctx.lineWidth = isHooked || isBest ? 3 : 2;
        ctx.beginPath();
        ctx.arc(a.x, a.y, isBest ? 17 + Math.sin(s.time * 8) * 2.5 : 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = isHooked ? "#fde047" : a.used ? "#5eead4" : "#14b8a6";
        ctx.beginPath();
        ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Liane laser du grappin
      if (s.hook) {
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s.dino.x, s.dino.y - 4);
        ctx.lineTo(s.hook.x, s.hook.y);
        ctx.stroke();
      }

      // Portail final
      const gx = s.goalX;
      const gy = VH * 0.45;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(s.time * 2.4);
      ctx.strokeStyle = "#4ade80";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 1.65);
      ctx.stroke();
      ctx.rotate(-s.time * 4.2);
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 1.5);
      ctx.stroke();
      ctx.restore();

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 2.5, pt.y - 2.5, 5, 5);
      }
      ctx.globalAlpha = 1;

      // Dino
      if (window.DinoAlienVisuals && window.DinoAlienVisuals.drawDino) {
        window.DinoAlienVisuals.drawDino(ctx, s.dino.x, s.dino.y, {
          scale: 0.46,
          mood: s.hook ? "happy" : "normal",
          color: "#4ade80",
          time: s.time
        });
      } else {
        ctx.fillStyle = "#4ade80";
        ctx.beginPath();
        ctx.arc(s.dino.x, s.dino.y, s.dino.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Vide laser au bas
      const laserPulse = 0.65 + 0.35 * Math.sin(s.time * 9);
      ctx.fillStyle = `rgba(239, 68, 68, ${0.32 * laserPulse})`;
      ctx.fillRect(0, VH - 24, VW, 24);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, VH - 14);
      ctx.lineTo(VW, VH - 14);
      ctx.stroke();

      ctx.strokeStyle = "rgba(45, 212, 191, 0.45)";
      ctx.lineWidth = 2.2;
      ctx.strokeRect(0, 0, VW, VH);
      ctx.restore();

      // HUD
      const pct = Math.min(100, Math.max(0, Math.round((s.dino.x / s.goalX) * 100)));
      ctx.fillStyle = "#ccfbf1";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🪝 Distance ${pct}%`, 18, lay.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hook ? "#fde047" : "#5eead4";
      ctx.fillText(s.hook ? "⚡ Accroché !" : "Maintiens pour grappin", s.W - 18, lay.hudY);
    }
  });
})();
