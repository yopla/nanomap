// Boussole Astrale — Les 5 Ancres (games/boussole_ancres/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const WORLD_SIZE = 2400;
  const ANCHOR_COLORS = ["#38e0ff", "#ffd166", "#9be564", "#ff6bd6", "#47f2c7"];

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function normAngle(a) {
    let r = (a + Math.PI) % (Math.PI * 2);
    if (r < 0) r += Math.PI * 2;
    return r - Math.PI;
  }

  function addParticles(s, x, y, col, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 45 + Math.random() * 140;
      s.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0.55,
        maxLife: 0.55,
        col
      });
    }
  }

  window.DinoAlienGames.register("boussole_ancres", {
    init(env) {
      const p = (env && env.params) || {};
      const W = (env && env.W) || 800;
      const H = (env && env.H) || 600;
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const anchorCount = Math.max(3, Math.floor(Number(p.anchorCount) || 5));
      const sporeCount = Math.max(10, Math.floor(Number(p.sporeCount) || 24));
      const startX = WORLD_SIZE * 0.5;
      const startY = WORLD_SIZE * 0.5;

      const anchors = [];
      let prevX = startX;
      let prevY = startY;
      let baseAng = Math.random() * Math.PI * 2;
      for (let i = 0; i < anchorCount; i++) {
        baseAng += (Math.random() < 0.5 ? 1 : -1) * (0.9 + Math.random() * 1.1);
        const dist = 420 + Math.random() * 200;
        let ax = clamp(prevX + Math.cos(baseAng) * dist, 160, WORLD_SIZE - 160);
        let ay = clamp(prevY + Math.sin(baseAng) * dist, 160, WORLD_SIZE - 160);
        if (Math.hypot(ax - prevX, ay - prevY) < 320) {
          ax = clamp(startX + (prevX > startX ? -460 : 460), 160, WORLD_SIZE - 160);
          ay = clamp(startY + (prevY > startY ? -420 : 420), 160, WORLD_SIZE - 160);
        }
        anchors.push({
          id: `ancre_${i + 1}`,
          x: ax,
          y: ay,
          r: 34,
          col: ANCHOR_COLORS[i % ANCHOR_COLORS.length],
          done: false
        });
        prevX = ax;
        prevY = ay;
      }

      const spores = [];
      for (let i = 0; i < sporeCount; i++) {
        let sx = 140 + Math.random() * (WORLD_SIZE - 280);
        let sy = 140 + Math.random() * (WORLD_SIZE - 280);
        let safe = Math.hypot(sx - startX, sy - startY) > 150;
        for (const a of anchors) {
          if (Math.hypot(sx - a.x, sy - a.y) < 105) safe = false;
        }
        if (!safe) {
          sx = clamp(sx + 220, 140, WORLD_SIZE - 140);
          sy = clamp(sy + 220, 140, WORLD_SIZE - 140);
        }
        spores.push({
          x: sx,
          y: sy,
          r: 42 + Math.random() * 18,
          phase: Math.random() * Math.PI * 2,
          driftAng: Math.random() * Math.PI * 2
        });
      }

      const landmarks = [];
      for (let i = 0; i < 95; i++) {
        landmarks.push({
          x: Math.random() * WORLD_SIZE,
          y: Math.random() * WORLD_SIZE,
          r: 8 + Math.random() * 22,
          kind: i % 3
        });
      }

      const firstAng = Math.atan2(anchors[0].y - startY, anchors[0].x - startX);
      return {
        W, H, safeTop,
        ax: startX,
        ay: startY,
        vx: 0,
        vy: 0,
        camX: startX - W * 0.5,
        camY: startY - H * 0.5,
        compassAng: firstAng,
        hp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        maxHp: Math.max(1, Math.floor(Number(p.maxHp) || 3)),
        invuln: 0,
        hitFlash: 0,
        activeIdx: 0,
        anchors,
        spores,
        landmarks,
        particles: [],
        time: 0,
        done: false
      };
    },

    resize(s, W, H) {
      s.W = W;
      s.H = H;
      s.camX = s.ax - W * 0.5;
      s.camY = s.ay - H * 0.5;
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.done) return;
      s.time += dt;
      if (s.invuln > 0) s.invuln = Math.max(0, s.invuln - dt);
      if (s.hitFlash > 0) s.hitFlash = Math.max(0, s.hitFlash - dt * 2.4);

      const topY = Math.max(108, Number(s.safeTop) || 108) + 40;
      const viewCenterY = topY + (s.H - topY) * 0.5;
      const viewCenterX = s.W * 0.5;

      let mx = 0;
      let my = 0;
      if (input.keys.left) mx -= 1;
      if (input.keys.right) mx += 1;
      if (input.keys.up) my -= 1;
      if (input.keys.down) my += 1;

      if (mx === 0 && my === 0 && input.down) {
        const dx = input.x - viewCenterX;
        const dy = input.y - viewCenterY;
        const d = Math.hypot(dx, dy);
        if (d > 10) {
          mx = dx / d;
          my = dy / d;
        }
      } else if (mx !== 0 || my !== 0) {
        const m = Math.hypot(mx, my) || 1;
        mx /= m;
        my /= m;
      }

      const moveSpeed = 305;
      s.vx = mx * moveSpeed;
      s.vy = my * moveSpeed;
      s.ax = clamp(s.ax + s.vx * dt, 60, WORLD_SIZE - 60);
      s.ay = clamp(s.ay + s.vy * dt, 60, WORLD_SIZE - 60);

      s.camX = s.ax - viewCenterX;
      s.camY = s.ay - viewCenterY;

      // Flèche de boussole vers l'ancre active
      const curAnchor = s.anchors[s.activeIdx];
      if (curAnchor) {
        const targetAng = Math.atan2(curAnchor.y - s.ay, curAnchor.x - s.ax);
        s.compassAng = normAngle(s.compassAng + normAngle(targetAng - s.compassAng) * Math.min(1, dt * 12));
        if (Math.hypot(curAnchor.x - s.ax, curAnchor.y - s.ay) <= curAnchor.r + 18) {
          curAnchor.done = true;
          s.activeIdx += 1;
          addParticles(s, curAnchor.x, curAnchor.y, curAnchor.col, 24);
          if (api && api.addScore) api.addScore(80);
          if (api && api.saveDino) api.saveDino(1);
          if (api && api.audio && typeof api.audio.playCoin === "function") api.audio.playCoin();
        }
      }

      // Spores toxiques
      for (const sp of s.spores) {
        sp.phase += dt * 2.5;
        sp.x = clamp(sp.x + Math.cos(sp.driftAng + s.time * 0.4) * 14 * dt, 80, WORLD_SIZE - 80);
        sp.y = clamp(sp.y + Math.sin(sp.driftAng + s.time * 0.4) * 14 * dt, 80, WORLD_SIZE - 80);
        if (s.invuln <= 0) {
          const d = Math.hypot(s.ax - sp.x, s.ay - sp.y);
          if (d <= sp.r + 12) {
            s.hp -= 1;
            s.invuln = 1.2;
            s.hitFlash = 1.0;
            const pushA = Math.atan2(s.ay - sp.y, s.ax - sp.x);
            s.ax = clamp(s.ax + Math.cos(pushA) * 32, 60, WORLD_SIZE - 60);
            s.ay = clamp(s.ay + Math.sin(pushA) * 32, 60, WORLD_SIZE - 60);
            addParticles(s, s.ax, s.ay, "#f43f5e", 16);
            if (api && api.audio && typeof api.audio.playFail === "function") api.audio.playFail();
            break;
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

      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.activeIdx / s.anchors.length));
      }

      if (s.hp <= 0 && !s.done) {
        s.done = true;
        if (api && api.fail) api.fail("Intoxiqué par les spores astrales !", { dinosSaved: s.activeIdx });
      } else if (s.activeIdx >= s.anchors.length && !s.done) {
        s.done = true;
        if (api && api.addScore) api.addScore(140 + s.hp * 40);
        if (api && api.win) {
          api.win("Toutes les ancres astrales sont activées !", {
            dinosSaved: s.anchors.length,
            perfect: s.hp === s.maxHp
          });
        }
      }
    },

    draw(ctx, s) {
      const topY = Math.max(108, Number(s.safeTop) || 108) + 40;
      const bg = ctx.createRadialGradient(s.W * 0.5, s.H * 0.55, 20, s.W * 0.5, s.H * 0.55, Math.max(s.W, s.H) * 0.8);
      bg.addColorStop(0, "#2b243d");
      bg.addColorStop(1, "#161426");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.save();
      ctx.translate(-s.camX, -s.camY);

      // Bordure de la plaine astrale
      ctx.strokeStyle = "rgba(56, 224, 255, 0.35)";
      ctx.lineWidth = 4;
      ctx.strokeRect(40, 40, WORLD_SIZE - 80, WORLD_SIZE - 80);

      // Repères au sol pour sentir le défilement
      for (const lm of s.landmarks) {
        if (lm.x < s.camX - 60 || lm.x > s.camX + s.W + 60 || lm.y < s.camY - 60 || lm.y > s.camY + s.H + 60) continue;
        if (lm.kind === 0) {
          ctx.fillStyle = "rgba(56, 224, 255, 0.12)";
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, lm.r, 0, Math.PI * 2);
          ctx.fill();
        } else if (lm.kind === 1) {
          ctx.strokeStyle = "rgba(182, 109, 255, 0.22)";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(lm.x, lm.y, lm.r, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = "rgba(255, 209, 102, 0.24)";
          ctx.fillRect(lm.x - 3, lm.y - 3, 6, 6);
        }
      }

      // Zones de spores toxiques
      for (const sp of s.spores) {
        if (sp.x < s.camX - 90 || sp.x > s.camX + s.W + 90 || sp.y < s.camY - 90 || sp.y > s.camY + s.H + 90) continue;
        const pulse = 1 + Math.sin(sp.phase) * 0.08;
        ctx.fillStyle = "rgba(217, 70, 239, 0.24)";
        ctx.strokeStyle = "#e879f9";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r * pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = "800 18px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("☠️", sp.x, sp.y);
      }

      // Ancres astrales
      for (let i = 0; i < s.anchors.length; i++) {
        const a = s.anchors[i];
        const isActive = i === s.activeIdx;
        if (!a.done && !isActive) continue;
        ctx.save();
        ctx.globalAlpha = a.done ? 0.45 : 1;
        ctx.fillStyle = a.done ? "rgba(74, 222, 128, 0.22)" : "rgba(56, 224, 255, 0.22)";
        ctx.strokeStyle = a.done ? "#4ade80" : a.col;
        ctx.lineWidth = isActive ? 3.5 : 2;
        const r = a.r * (isActive ? 1 + Math.sin(s.time * 5) * 0.1 : 1);
        ctx.beginPath();
        ctx.arc(a.x, a.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 20px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(a.done ? "✅" : "⚓", a.x, a.y);
        ctx.restore();
      }

      // Particules
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.col;
        ctx.fillRect(pt.x - 3, pt.y - 3, 6, 6);
      }
      ctx.globalAlpha = 1;

      // Alien au centre de la caméra
      const blink = s.invuln > 0 && Math.floor(s.time * 16) % 2 === 0;
      if (!blink) {
        if (window.DinoAlienVisuals && typeof window.DinoAlienVisuals.drawAlienHero === "function") {
          window.DinoAlienVisuals.drawAlienHero(ctx, s.ax, s.ay, { scale: 0.8, time: s.time });
        }
      }

      // Anneau & Flèche de boussole autour de l'alien
      const curA = s.anchors[s.activeIdx];
      if (curA) {
        ctx.strokeStyle = "rgba(56, 224, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(s.ax, s.ay, 46, 0, Math.PI * 2);
        ctx.stroke();

        ctx.save();
        ctx.translate(s.ax + Math.cos(s.compassAng) * 52, s.ay + Math.sin(s.compassAng) * 52);
        ctx.rotate(s.compassAng);
        ctx.fillStyle = curA.col;
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(15, 0);
        ctx.lineTo(-9, -9);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-9, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore();

      // Brume astrale en bord d'écran
      const mist = ctx.createRadialGradient(s.W * 0.5, s.H * 0.5, Math.min(s.W, s.H) * 0.25, s.W * 0.5, s.H * 0.5, Math.max(s.W, s.H) * 0.68);
      mist.addColorStop(0, "rgba(43, 36, 61, 0)");
      mist.addColorStop(1, "rgba(17, 15, 34, 0.55)");
      ctx.fillStyle = mist;
      ctx.fillRect(0, 0, s.W, s.H);

      if (s.hitFlash > 0) {
        ctx.fillStyle = `rgba(239, 68, 68, ${s.hitFlash * 0.28})`;
        ctx.fillRect(0, 0, s.W, s.H);
      }

      // HUD
      const distM = curA ? Math.round(Math.hypot(curA.x - s.ax, curA.y - s.ay) / 18) : 0;
      ctx.fillStyle = "#e0f2fe";
      ctx.font = "800 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`🧭 Ancres ${s.activeIdx}/${s.anchors.length} (${distM}m)`, 18, topY + 12);
      ctx.textAlign = "right";
      ctx.fillStyle = s.hp <= 1 ? "#fca5a5" : "#4ade80";
      ctx.fillText(`PV ${"❤️".repeat(Math.max(0, s.hp))}`, s.W - 18, topY + 12);
    }
  });
})();
