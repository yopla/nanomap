// Billard Cosmique — Œufs en Poche (games/billard_cosmique/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const TW = 520;
  const TH = 300;
  const WALL = 12;
  const BALL_R = 13;
  const POCKET_R = 20;
  const MAX_SPEED = 820;

  const POCKETS = [
    { x: 14, y: 14 },
    { x: TW * 0.5, y: 10 },
    { x: TW - 14, y: 14 },
    { x: 14, y: TH - 14 },
    { x: TW * 0.5, y: TH - 10 },
    { x: TW - 14, y: TH - 14 }
  ];

  const EGG_COLORS = ["#22d3ee", "#4ade80", "#f472b6", "#facc15", "#c084fc", "#fb7185"];

  function getTransform(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const topY = safeTop + 40;
    const W = Math.max(260, Number(s && s.W) || 600);
    const H = Math.max(topY + 180, Number(s && s.H) || 600);
    const availW = Math.max(220, W - 36);
    const availH = Math.max(150, H - topY - 30);
    const scale = Math.min(availW / TW, availH / TH);
    const ox = (W - TW * scale) * 0.5;
    const oy = topY + (availH - TH * scale) * 0.5;
    return { safeTop, topY, W, H, scale, ox, oy };
  }

  function createBalls() {
    const balls = [{
      id: 0,
      cue: true,
      x: 132,
      y: TH * 0.5,
      vx: 0,
      vy: 0,
      r: BALL_R,
      col: "#f8fafc",
      active: true
    }];

    const startX = 345;
    const midY = TH * 0.5;
    const dx = BALL_R * 1.92;
    const dy = BALL_R * 1.15;
    const positions = [
      { x: startX, y: midY },
      { x: startX + dx, y: midY - dy },
      { x: startX + dx, y: midY + dy },
      { x: startX + dx * 2, y: midY - dy * 2 },
      { x: startX + dx * 2, y: midY },
      { x: startX + dx * 2, y: midY + dy * 2 }
    ];
    for (let i = 0; i < positions.length; i++) {
      balls.push({
        id: i + 1,
        cue: false,
        x: positions[i].x,
        y: positions[i].y,
        vx: 0,
        vy: 0,
        r: BALL_R,
        col: EGG_COLORS[i % EGG_COLORS.length],
        active: true
      });
    }
    return balls;
  }

  function emitBurst(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 145;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 2.5,
        life: 0.45,
        maxLife: 0.45,
        col
      });
    }
  }

  function respawnCueBall(s) {
    const cue = s.balls[0];
    let x = 132;
    let y = TH * 0.5;
    for (let tries = 0; tries < 10; tries++) {
      let clear = true;
      for (let i = 1; i < s.balls.length; i++) {
        const b = s.balls[i];
        if (b.active && Math.hypot(b.x - x, b.y - y) < BALL_R * 2.3) {
          clear = false;
          break;
        }
      }
      if (clear) break;
      y = TH * 0.25 + ((tries * 37) % (TH * 0.5));
    }
    cue.x = x;
    cue.y = y;
    cue.vx = 0;
    cue.vy = 0;
    cue.active = true;
    s.cueScratch = false;
  }

  function shootCue(s, angle, powerRatio, api) {
    const cue = s.balls[0];
    if (!cue || !cue.active || s.moving || s.done) return;
    const p = Math.max(0.12, Math.min(1, powerRatio));
    const speed = p * MAX_SPEED;
    cue.vx = Math.cos(angle) * speed;
    cue.vy = Math.sin(angle) * speed;
    s.shots += 1;
    s.moving = true;
    s.aiming = false;
    if (api && api.audio && api.audio.play) api.audio.play("hit");
  }

  window.DinoAlienGames.register("billard_cosmique", {
    init(env) {
      const p = (env && env.params) || {};
      return {
        W: (env && env.W) || 600,
        H: (env && env.H) || 600,
        safeTop: Math.max(108, Number(env && env.safeTop) || 108),
        tw: TW,
        th: TH,
        maxShots: Math.max(6, Math.floor(Number(p.maxShots) || 12)),
        targetEggs: Math.max(3, Math.floor(Number(p.targetEggs) || 6)),
        shots: 0,
        pocketed: 0,
        score: 0,
        balls: createBalls(),
        particles: [],
        moving: false,
        cueScratch: false,
        aiming: false,
        dragStartX: 0,
        dragStartY: 0,
        aimAngle: 0,
        aimPower: 0,
        kbAngle: 0,
        kbPower: 0.65,
        statusMsg: "",
        statusTimer: 0,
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
      if (s.statusTimer > 0) s.statusTimer = Math.max(0, s.statusTimer - dt);

      const tr = getTransform(s);
      const tx = (input.x - tr.ox) / tr.scale;
      const ty = (input.y - tr.oy) / tr.scale;

      // Contrôles quand les billes sont immobiles
      if (!s.moving) {
        if (input.justDown) {
          s.aiming = true;
          s.dragStartX = tx;
          s.dragStartY = ty;
          s.aimPower = 0;
        }
        if (s.aiming && input.down) {
          const dx = s.dragStartX - tx;
          const dy = s.dragStartY - ty;
          const dist = Math.hypot(dx, dy);
          if (dist > 4) {
            s.aimAngle = Math.atan2(dy, dx);
            s.aimPower = Math.min(1, dist / 120);
          } else {
            s.aimPower = 0;
          }
        }
        if (s.aiming && (input.justUp || !input.down)) {
          if (s.aimPower > 0.08) {
            shootCue(s, s.aimAngle, s.aimPower, api);
          } else {
            s.aiming = false;
            s.aimPower = 0;
          }
        }

        // Clavier en bonus
        if (input.keys.left) s.kbAngle -= 2.2 * dt;
        if (input.keys.right) s.kbAngle += 2.2 * dt;
        if (input.keys.up) s.kbPower = Math.min(1, s.kbPower + 0.7 * dt);
        if (input.keys.down) s.kbPower = Math.max(0.15, s.kbPower - 0.7 * dt);
        if (input.justKeys && input.justKeys.action) {
          shootCue(s, s.kbAngle, s.kbPower, api);
        }
      }

      // Physique sous-échantillonnée
      if (s.moving) {
        const subSteps = 4;
        const subDt = dt / subSteps;
        const damp = Math.exp(-1.45 * subDt);

        for (let step = 0; step < subSteps; step++) {
          for (const b of s.balls) {
            if (!b.active) continue;
            b.x += b.vx * subDt;
            b.y += b.vy * subDt;
            b.vx *= damp;
            b.vy *= damp;

            // Vérifier les 6 poches
            let inPocket = false;
            for (const pk of POCKETS) {
              if (Math.hypot(b.x - pk.x, b.y - pk.y) <= POCKET_R) {
                inPocket = true;
                b.active = false;
                b.vx = 0;
                b.vy = 0;
                if (b.cue) {
                  s.cueScratch = true;
                  s.statusMsg = "Faute ! Bille blanche replacée";
                  s.statusTimer = 1.4;
                  emitBurst(s, pk.x, pk.y, "#f8fafc", 14);
                } else {
                  s.pocketed += 1;
                  s.score += 60;
                  if (api && api.addScore) api.addScore(60);
                  if (api && api.saveDino) api.saveDino(1);
                  if (api && api.audio && api.audio.play) api.audio.play("coin");
                  s.statusMsg = `Œuf empoché ! (${s.pocketed}/${s.targetEggs})`;
                  s.statusTimer = 1.2;
                  emitBurst(s, pk.x, pk.y, b.col, 18);
                }
                break;
              }
            }
            if (inPocket) continue;

            // Rebonds sur les bandes
            if (b.x < WALL + b.r) { b.x = WALL + b.r; b.vx = Math.abs(b.vx) * 0.88; }
            if (b.x > TW - WALL - b.r) { b.x = TW - WALL - b.r; b.vx = -Math.abs(b.vx) * 0.88; }
            if (b.y < WALL + b.r) { b.y = WALL + b.r; b.vy = Math.abs(b.vy) * 0.88; }
            if (b.y > TH - WALL - b.r) { b.y = TH - WALL - b.r; b.vy = -Math.abs(b.vy) * 0.88; }
          }

          // Collisions élastiques bille-bille
          for (let i = 0; i < s.balls.length; i++) {
            const a = s.balls[i];
            if (!a.active) continue;
            for (let j = i + 1; j < s.balls.length; j++) {
              const b = s.balls[j];
              if (!b.active) continue;
              const dx = b.x - a.x;
              const dy = b.y - a.y;
              const dist = Math.hypot(dx, dy);
              const minD = a.r + b.r;
              if (dist < minD) {
                const nx = dist > 0.0001 ? dx / dist : 1;
                const ny = dist > 0.0001 ? dy / dist : 0;
                const overlap = (minD - dist) * 0.5;
                a.x -= nx * overlap;
                a.y -= ny * overlap;
                b.x += nx * overlap;
                b.y += ny * overlap;

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const vn = rvx * nx + rvy * ny;
                if (vn < 0) {
                  const imp = -vn * 0.96;
                  a.vx -= imp * nx;
                  a.vy -= imp * ny;
                  b.vx += imp * nx;
                  b.vy += imp * ny;
                }
              }
            }
          }
        }

        let anyMoving = false;
        for (const b of s.balls) {
          if (!b.active) continue;
          if (Math.hypot(b.vx, b.vy) < 7) {
            b.vx = 0;
            b.vy = 0;
          } else {
            anyMoving = true;
          }
        }
        s.moving = anyMoving;

        if (!s.moving) {
          if (s.pocketed >= s.targetEggs && !s.done) {
            s.done = true;
            const bonus = (s.maxShots - s.shots) * 25;
            if (bonus > 0) api.addScore(bonus);
            api.setProgress(1);
            api.win("6 œufs empochés !", {
              dinosSaved: s.pocketed,
              perfect: s.shots <= 8
            });
            return;
          }
          if (s.cueScratch) {
            respawnCueBall(s);
          }
          if (s.shots >= s.maxShots && !s.done) {
            s.done = true;
            api.fail("Plus de coups disponibles !", {
              pocketed: s.pocketed,
              shots: s.shots
            });
            return;
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      api.setProgress(Math.min(1, s.pocketed / s.targetEggs));
    },

    draw(ctx, s) {
      const tr = getTransform(s);

      const bg = ctx.createRadialGradient(tr.W * 0.5, tr.H * 0.5, 20, tr.W * 0.5, tr.H * 0.5, Math.max(tr.W, tr.H) * 0.75);
      bg.addColorStop(0, "#0f172a");
      bg.addColorStop(1, "#040711");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, tr.W, tr.H);

      ctx.save();
      ctx.translate(tr.ox, tr.oy);
      ctx.scale(tr.scale, tr.scale);

      // Cadre extérieur néon de la table
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 4;
      ctx.fillRect(0, 0, TW, TH);
      ctx.strokeRect(0, 0, TW, TH);

      // Tapis cosmique
      ctx.fillStyle = "#082026";
      ctx.fillRect(WALL, WALL, TW - WALL * 2, TH - WALL * 2);

      // Ligne et repère de casse
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(132, WALL);
      ctx.lineTo(132, TH - WALL);
      ctx.stroke();

      // 6 Poches
      for (const pk of POCKETS) {
        ctx.fillStyle = "#020617";
        ctx.strokeStyle = "#4ade80";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, POCKET_R, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Ligne de visée
      const cue = s.balls[0];
      if (!s.moving && cue && cue.active) {
        const angle = s.aiming && s.aimPower > 0.05 ? s.aimAngle : s.kbAngle;
        const power = s.aiming && s.aimPower > 0.05 ? s.aimPower : (s.aiming ? 0 : s.kbPower * 0.45);
        const rayLen = 45 + power * 180;
        ctx.save();
        ctx.strokeStyle = s.aiming ? "#facc15" : "rgba(148, 163, 184, 0.35)";
        ctx.lineWidth = s.aiming ? 2.6 : 1.5;
        ctx.setLineDash([7, 6]);
        ctx.beginPath();
        ctx.moveTo(cue.x, cue.y);
        ctx.lineTo(cue.x + Math.cos(angle) * rayLen, cue.y + Math.sin(angle) * rayLen);
        ctx.stroke();
        ctx.setLineDash([]);

        if (s.aiming && s.aimPower > 0.05) {
          // Queue de billard derrière la bille blanche
          const pullOffset = 18 + s.aimPower * 42;
          const stickLen = 95;
          ctx.strokeStyle = "#38bdf8";
          ctx.lineWidth = 5;
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(cue.x - Math.cos(angle) * pullOffset, cue.y - Math.sin(angle) * pullOffset);
          ctx.lineTo(cue.x - Math.cos(angle) * (pullOffset + stickLen), cue.y - Math.sin(angle) * (pullOffset + stickLen));
          ctx.stroke();
        }
        ctx.restore();
      }

      // Billes & Œufs
      for (const b of s.balls) {
        if (!b.active) continue;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = b.col;
        ctx.strokeStyle = b.cue ? "#94a3b8" : "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Reflet lumineux
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.beginPath();
        ctx.arc(-b.r * 0.32, -b.r * 0.32, b.r * 0.28, 0, Math.PI * 2);
        ctx.fill();

        if (!b.cue) {
          // Motif tache d'œuf dino
          ctx.fillStyle = "rgba(15, 23, 42, 0.35)";
          ctx.beginPath();
          ctx.arc(b.r * 0.25, b.r * 0.2, b.r * 0.22, 0, Math.PI * 2);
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
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();

      // HUD
      const hudY = tr.safeTop + 20;
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#86efac";
      ctx.fillText(`🥚 Œufs ${s.pocketed}/${s.targetEggs}`, 18, hudY);

      ctx.textAlign = "right";
      const leftShots = Math.max(0, s.maxShots - s.shots);
      ctx.fillStyle = leftShots <= 3 ? "#fca5a5" : "#bae6fd";
      ctx.fillText(`🎱 Coups ${s.shots}/${s.maxShots}`, tr.W - 18, hudY);

      if (s.statusTimer > 0 && s.statusMsg) {
        ctx.textAlign = "center";
        ctx.fillStyle = "#fde047";
        ctx.font = "800 14px system-ui, sans-serif";
        ctx.fillText(s.statusMsg, tr.W * 0.5, hudY);
      }
    }
  });
})();
