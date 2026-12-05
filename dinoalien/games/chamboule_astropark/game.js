// Chamboule AstroPark — Stand Météore (games/chamboule_astropark/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const GRAVITY = 820;
  const BOX_COLORS = ["#ff5c8a", "#ffbe0b", "#4cc9f0", "#72efdd", "#b5179e"];
  const BOX_ICONS = ["🦖", "🦕", "🛸", "🎠", "🌟"];

  function getStandGeom(W, H, safeTop) {
    const topY = Math.max(108, Number(safeTop) || 108) + 40;
    const shelfY = Math.round(topY + (H - topY) * 0.48);
    const shelfW = Math.min(340, Math.max(210, W * 0.56));
    const shelfLeft = (W - shelfW) * 0.5;
    const shelfRight = shelfLeft + shelfW;
    const launchX = W * 0.5;
    const launchY = Math.max(shelfY + 95, H - 56);
    return { topY, shelfY, shelfW, shelfLeft, shelfRight, launchX, launchY };
  }

  function buildPyramid(round, geom) {
    const bw = 42;
    const bh = 36;
    const boxes = [];
    const rows = round === 0 ? [3, 2, 1] : (round === 1 ? [4, 2, 1] : [4, 3, 2]);
    let idx = 0;
    for (let r = 0; r < rows.length; r++) {
      const count = rows[r];
      const rowW = count * (bw + 4) - 4;
      const startX = geom.launchX - rowW * 0.5 + bw * 0.5;
      const cy = geom.shelfY - bh * 0.5 - r * bh;
      for (let c = 0; c < count; c++) {
        boxes.push({
          x: startX + c * (bw + 4),
          y: cy,
          w: bw,
          h: bh,
          vx: 0,
          vy: 0,
          angle: 0,
          va: 0,
          knocked: false,
          fallen: false,
          col: BOX_COLORS[(idx + round) % BOX_COLORS.length],
          icon: BOX_ICONS[(idx + round) % BOX_ICONS.length]
        });
        idx += 1;
      }
    }
    return boxes;
  }

  function addParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 150;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 60,
        life: 0.5,
        maxLife: 0.5,
        col
      });
    }
  }

  function computeLaunchVel(dx, dy) {
    // Supporte fronde (tirer vers le bas) ET swipe vers le haut
    let vx = dx;
    let vy = dy;
    if (vy > 0) {
      vx = -vx;
      vy = -vy;
    }
    const mag = Math.hypot(vx, vy);
    if (mag < 12) return null;
    const scale = 5.8;
    vx *= scale;
    vy *= scale;
    const speed = Math.hypot(vx, vy);
    const maxSpd = 980;
    const minSpd = 460;
    if (speed > maxSpd) {
      vx = (vx / speed) * maxSpd;
      vy = (vy / speed) * maxSpd;
    } else if (speed < minSpd) {
      vx = (vx / speed) * minSpd;
      vy = (vy / speed) * minSpd;
    }
    if (vy > -220) vy = -440;
    return { vx, vy };
  }

  function launchBall(s, vx, vy, geom, api) {
    if (s.ball || s.ballsLeft <= 0 || s.done) return;
    s.ballsLeft -= 1;
    s.settleTimer = 1.6;
    s.ball = {
      x: geom.launchX,
      y: geom.launchY,
      vx,
      vy,
      r: 16,
      age: 0
    };
    if (api && api.audio && typeof api.audio.playTick === "function") api.audio.playTick();
  }

  window.DinoAlienGames.register("chamboule_astropark", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const geom = getStandGeom(W, H, safeTop);
      return {
        W, H, safeTop,
        round: 0,
        totalRounds: Math.max(2, Math.floor(Number(p.pyramidCount) || 3)),
        ballsLeft: Math.max(4, Math.floor(Number(p.maxBalls) || 9)),
        maxBalls: Math.max(4, Math.floor(Number(p.maxBalls) || 9)),
        boxes: buildPyramid(0, geom),
        ball: null,
        dragging: false,
        dragStartX: 0,
        dragStartY: 0,
        dragCurX: 0,
        dragCurY: 0,
        aimAngle: -Math.PI * 0.5,
        aimPower: 760,
        settleTimer: 0,
        particles: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H, oldW, oldH) {
      const dx = (W - (oldW || W)) * 0.5;
      const prevGeom = getStandGeom(oldW || W, oldH || H, s.safeTop);
      s.W = W;
      s.H = H;
      const geom = getStandGeom(W, H, s.safeTop);
      const dy = geom.shelfY - prevGeom.shelfY;
      for (const b of s.boxes) {
        b.x += dx;
        b.y += dy;
      }
      if (s.ball) {
        s.ball.x += dx;
        s.ball.y += dy;
      }
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;

      const geom = getStandGeom(s.W, s.H, s.safeTop);

      // Visée pointeur / swipe
      if (!s.ball && s.ballsLeft > 0) {
        if (input.justDown) {
          s.dragging = true;
          s.dragStartX = input.x;
          s.dragStartY = input.y;
          s.dragCurX = input.x;
          s.dragCurY = input.y;
        }
        if (input.down && s.dragging) {
          s.dragCurX = input.x;
          s.dragCurY = input.y;
        }
        if (input.justUp && s.dragging) {
          s.dragging = false;
          const dx = s.dragCurX - s.dragStartX;
          const dy = s.dragCurY - s.dragStartY;
          const vel = computeLaunchVel(dx, dy);
          if (vel) launchBall(s, vel.vx, vel.vy, geom, api);
        } else if (input.swipeUp) {
          s.dragging = false;
          const dx = Math.max(-240, Math.min(240, (input.x - geom.launchX) * 1.4));
          launchBall(s, dx, -740, geom, api);
        }

        // Clavier bonus
        if (input.keys.left) s.aimAngle = Math.max(-Math.PI * 0.82, s.aimAngle - 1.5 * dt);
        if (input.keys.right) s.aimAngle = Math.min(-Math.PI * 0.18, s.aimAngle + 1.5 * dt);
        if (input.keys.up) s.aimPower = Math.min(960, s.aimPower + 260 * dt);
        if (input.keys.down) s.aimPower = Math.max(480, s.aimPower - 260 * dt);
        if (input.justKeys && input.justKeys.action) {
          launchBall(s, Math.cos(s.aimAngle) * s.aimPower, Math.sin(s.aimAngle) * s.aimPower, geom, api);
        }
      }

      // Physique balle-météore
      if (s.ball) {
        const b = s.ball;
        b.age += dt;
        b.vy += GRAVITY * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        // Rebonds légers sur les bords latéraux
        if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * 0.7; }
        if (b.x > s.W - b.r) { b.x = s.W - b.r; b.vx = -Math.abs(b.vx) * 0.7; }

        // Collision avec les boîtes
        for (const box of s.boxes) {
          if (box.fallen) continue;
          const closestX = Math.max(box.x - box.w * 0.5, Math.min(b.x, box.x + box.w * 0.5));
          const closestY = Math.max(box.y - box.h * 0.5, Math.min(b.y, box.y + box.h * 0.5));
          const dist = Math.hypot(b.x - closestX, b.y - closestY);
          if (dist <= b.r) {
            box.knocked = true;
            box.vx += b.vx * 0.55 + (box.x - b.x) * 4.5;
            box.vy = Math.min(-90, b.vy * 0.45 - 120);
            box.va += (box.x - b.x) * 0.12;
            b.vx *= 0.72;
            b.vy *= 0.62;
            addParticles(s, closestX, closestY, box.col, 10);
            if (api && api.audio && typeof api.audio.playBoom === "function") api.audio.playBoom();
          }
        }

        if (b.y > s.H + 40 || b.age > 3.6) {
          s.ball = null;
        }
      }

      // Effondrement en cascade des boîtes sans support
      for (const box of s.boxes) {
        if (box.fallen || box.knocked) continue;
        if (box.y + box.h * 0.5 >= geom.shelfY - 2) continue;
        const supported = s.boxes.some((other) =>
          other !== box && !other.fallen && !other.knocked &&
          Math.abs(other.x - box.x) < box.w * 0.85 &&
          other.y > box.y && other.y - box.y <= box.h + 4
        );
        if (!supported) {
          box.knocked = true;
          box.vx += (Math.random() - 0.5) * 65;
          box.vy = 20;
          box.va = (Math.random() - 0.5) * 4;
        }
      }

      // Mise à jour boîtes percutées
      let fallenCount = 0;
      for (const box of s.boxes) {
        if (box.fallen) {
          fallenCount += 1;
          continue;
        }
        if (box.knocked) {
          box.vy += GRAVITY * dt;
          box.x += box.vx * dt;
          box.y += box.vy * dt;
          box.angle += box.va * dt;

          // Poussée sur boîtes encore debout
          for (const other of s.boxes) {
            if (other === box || other.fallen || other.knocked) continue;
            if (Math.abs(box.x - other.x) < box.w * 0.85 && Math.abs(box.y - other.y) < box.h * 0.85) {
              other.knocked = true;
              other.vx += box.vx * 0.6 + (other.x - box.x) * 3;
              other.vy = Math.min(-60, box.vy * 0.5);
              other.va += (other.x - box.x) * 0.1;
            }
          }

          if (box.y > geom.shelfY + 34 || box.x < geom.shelfLeft - 22 || box.x > geom.shelfRight + 22) {
            box.fallen = true;
            fallenCount += 1;
            if (api && api.addScore) api.addScore(20);
            addParticles(s, box.x, Math.min(s.H - 20, box.y), "#ffbe0b", 8);
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 360 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      const ratio = s.boxes.length > 0 ? fallenCount / s.boxes.length : 1;
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, (s.round + ratio) / s.totalRounds));
      }

      if (fallenCount >= s.boxes.length && !s.done) {
        if (api && api.saveDino) api.saveDino(1);
        if (api && api.addScore) api.addScore(75);
        if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
        if (s.round + 1 < s.totalRounds) {
          s.round += 1;
          s.boxes = buildPyramid(s.round, geom);
          s.ball = null;
          s.settleTimer = 0;
        } else {
          s.done = true;
          if (api && api.addScore) api.addScore(s.ballsLeft * 30);
          if (api && api.win) {
            api.win("Jackpot AstroPark ! Les 3 pyramides sont au tapis !", {
              dinosSaved: s.totalRounds,
              perfect: s.ballsLeft >= 2
            });
          }
        }
      } else if (s.ballsLeft <= 0 && !s.ball && !s.done) {
        s.settleTimer -= dt;
        if (s.settleTimer <= 0) {
          s.done = true;
          if (api && api.audio && typeof api.audio.playFail === "function") api.audio.playFail();
          if (api && api.fail) api.fail("Plus de balles-météores !", { dinosSaved: s.round });
        }
      }
    },

    draw(ctx, s) {
      const geom = getStandGeom(s.W, s.H, s.safeTop);
      const bg = ctx.createLinearGradient(0, 0, 0, s.H);
      bg.addColorStop(0, "#1d1035");
      bg.addColorStop(1, "#0b0f1f");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      // Guirlande lumineuse du stand AstroPark
      for (let i = 0; i < 12; i++) {
        const lx = (s.W / 13) * (i + 1);
        const ly = geom.topY + 30 + Math.sin(i * 0.7) * 6;
        const on = Math.floor(s.time * 4 + i) % 2 === 0;
        ctx.fillStyle = on ? BOX_COLORS[i % BOX_COLORS.length] : "rgba(255,255,255,0.2)";
        ctx.beginPath();
        ctx.arc(lx, ly, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Socle forain
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#ffbe0b";
      ctx.lineWidth = 3;
      ctx.fillRect(geom.shelfLeft, geom.shelfY, geom.shelfW, 14);
      ctx.strokeRect(geom.shelfLeft, geom.shelfY, geom.shelfW, 14);

      // Boîtes / Peluches
      for (const box of s.boxes) {
        if (box.fallen) continue;
        ctx.save();
        ctx.translate(box.x, box.y);
        ctx.rotate(box.angle);
        ctx.fillStyle = box.col;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(-box.w * 0.5, -box.h * 0.5, box.w, box.h, 6);
        ctx.fill();
        ctx.stroke();
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(box.icon, 0, 1);
        ctx.restore();
      }

      // Trajectoire prédictive
      let previewVel = null;
      if (s.dragging) {
        previewVel = computeLaunchVel(s.dragCurX - s.dragStartX, s.dragCurY - s.dragStartY);
      } else if (!s.ball && s.ballsLeft > 0) {
        previewVel = { vx: Math.cos(s.aimAngle) * s.aimPower, vy: Math.sin(s.aimAngle) * s.aimPower };
      }
      if (previewVel && !s.ball && s.ballsLeft > 0) {
        ctx.fillStyle = "rgba(255, 190, 11, 0.7)";
        for (let k = 1; k <= 8; k++) {
          const t = k * 0.055;
          const px = geom.launchX + previewVel.vx * t;
          const py = geom.launchY + previewVel.vy * t + 0.5 * GRAVITY * t * t;
          ctx.beginPath();
          ctx.arc(px, py, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Balle en vol ou prête au lanceur
      const bx = s.ball ? s.ball.x : geom.launchX;
      const by = s.ball ? s.ball.y : geom.launchY;
      if (s.ball || s.ballsLeft > 0) {
        ctx.fillStyle = "#f97316";
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(bx, by, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;

      // HUD
      ctx.fillStyle = "#fbcfe8";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🎪 Pyramide ${s.round + 1}/${s.totalRounds}`, 18, geom.topY + 10);
      ctx.textAlign = "right";
      ctx.fillStyle = s.ballsLeft <= 2 ? "#fca5a5" : "#fde047";
      ctx.fillText(`☄️ Balles ${s.ballsLeft}/${s.maxBalls}`, s.W - 18, geom.topY + 10);
    }
  });
})();
