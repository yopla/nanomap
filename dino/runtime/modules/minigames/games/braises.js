// Braises — Lucioles du Sanctuaire (games/braises/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const FORCE_RADIUS = 120;

  let _fireflyGlowStamp = null;
  let _toxicHazeStamp = null;

  function getFireflyGlowStamp() {
    if (_fireflyGlowStamp) return _fireflyGlowStamp;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext && c.getContext("2d");
    if (!g || typeof g.createRadialGradient !== "function") return null;
    const grad = g.createRadialGradient(32, 32, 1, 32, 32, 32);
    grad.addColorStop(0, "rgba(255, 255, 255, 0.95)");
    grad.addColorStop(0.28, "rgba(253, 224, 71, 0.78)");
    grad.addColorStop(0.62, "rgba(245, 158, 11, 0.32)");
    grad.addColorStop(1, "rgba(245, 158, 11, 0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, 32, 0, Math.PI * 2);
    g.fill();
    _fireflyGlowStamp = c;
    return c;
  }

  function getToxicHazeStamp() {
    if (_toxicHazeStamp) return _toxicHazeStamp;
    if (typeof document === "undefined" || typeof document.createElement !== "function") return null;
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const g = c.getContext && c.getContext("2d");
    if (!g || typeof g.createRadialGradient !== "function") return null;
    const grad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grad.addColorStop(0, "rgba(225, 29, 72, 0.52)");
    grad.addColorStop(0.55, "rgba(136, 19, 55, 0.25)");
    grad.addColorStop(1, "rgba(76, 5, 25, 0)");
    g.fillStyle = grad;
    g.beginPath();
    g.arc(32, 32, 32, 0, Math.PI * 2);
    g.fill();
    _toxicHazeStamp = c;
    return c;
  }

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function hash01(n) {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  function makeParticle(W, H, toxic, fromBottom) {
    const x = 60 + Math.random() * Math.max(40, W - 120);
    const y = fromBottom ? (H - 36) : (H * 0.55 + Math.random() * (H * 0.35));
    return {
      x,
      y,
      vx: (Math.random() - 0.5) * 40,
      vy: fromBottom ? (-42 - Math.random() * 18) : (-35 - Math.random() * 45),
      toxic,
      r: 8,
      scale: 0.86 + Math.random() * 0.3,
      phase: Math.random() * Math.PI * 2,
      pushed: 0,
      trail: []
    };
  }

  function spawnRipple(s, x, y, maxR, color, opts) {
    const o = opts || {};
    if (s.ripples.length > 26) s.ripples.shift();
    s.ripples.push({
      x,
      y,
      r: o.startR != null ? o.startR : 10,
      maxR: maxR || FORCE_RADIUS,
      life: o.life || 0.52,
      maxLife: o.life || 0.52,
      color: color || "#67e8f9",
      lineWidth: o.lineWidth || 2.6,
      inward: Boolean(o.inward)
    });
  }

  function spawnSpark(s, x, y, vx, vy, color, r, life, kind) {
    if (s.sparks.length > 110) s.sparks.shift();
    s.sparks.push({
      x,
      y,
      vx,
      vy,
      color,
      r: r || 2.5,
      life: life || 0.55,
      maxLife: life || 0.55,
      kind: kind || "dot"
    });
  }

  function computeGoalLayout(W, H, safeTop) {
    const top = Math.max(108, Number(safeTop) || 108);
    const goalR = Math.min(52, Math.max(34, Math.min(W, H) * 0.088));
    const goalX = W * 0.5;
    // Sur écran étroit, évite aussi que la pilule compteur (x=18..202, y=top+6..top+50) ne chevauche le sanctuaire
    const hudRight = 18 + 184 + 14;
    const clearY = (goalX - goalR - 14 < hudRight) ? (top + 54) : top;
    // Garde tout le sanctuaire (anneaux externes + saut du dino) nettement sous la barre de temps
    const minGoalY = clearY + goalR + 20;
    const goalY = Math.max(minGoalY, Math.min(minGoalY + 20, H * 0.27));
    return { goalX, goalY, goalR, top };
  }

  window.DinoAlienGames.register("braises", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = Math.max(108, Number(env.safeTop) || 108);
      const goal = computeGoalLayout(W, H, safeTop);
      const particles = [];
      const toxicRatio = clamp(Number(p.toxicRatio) || 0.3, 0.1, 0.6);
      for (let i = 0; i < 24; i++) {
        particles.push(makeParticle(W, H, i < 24 * toxicRatio, false));
      }

      const stars = [];
      for (let i = 0; i < 48; i++) {
        stars.push({
          nx: hash01(i * 3.1 + 1.7),
          ny: hash01(i * 7.3 + 5.2) * 0.78,
          r: 0.7 + hash01(i * 11.9 + 2.1) * 1.7,
          phase: hash01(i * 19.3) * Math.PI * 2,
          speed: 1.2 + hash01(i * 23.7) * 2.6,
          tint: i % 5 === 0 ? "#c4b5fd" : (i % 7 === 0 ? "#99f6e4" : "#fef3c7")
        });
      }

      const ambientMotes = [];
      for (let i = 0; i < 20; i++) {
        ambientMotes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vy: -8 - Math.random() * 14,
          r: 1.5 + Math.random() * 3.5,
          phase: Math.random() * Math.PI * 2,
          warm: i % 3 !== 0
        });
      }

      return {
        W,
        H,
        safeTop,
        sceneBackdrop: Boolean(p.sceneBackdrop),
        particles,
        stars,
        ambientMotes,
        saved: 0,
        alerts: 0,
        targetEmbers: Math.max(8, Math.floor(Number(p.targetEmbers) || 18)),
        maxAlerts: Math.max(2, Math.floor(Number(p.maxAlerts) || 6)),
        toxicRatio,
        flowStrength: Number(p.flowStrength) || 360,
        goalX: goal.goalX,
        goalY: goal.goalY,
        goalR: goal.goalR,
        time: 0,
        hasPressed: false,
        sanctuaryPulse: 0,
        alertFlash: 0,
        dinoMoodTimer: 0,
        dinoMood: "normal",
        shake: 0,
        force: {
          active: false,
          pull: false,
          x: W * 0.5,
          y: H * 0.62,
          vx: 0,
          vy: 0,
          speed: 0,
          angle: -Math.PI * 0.5,
          charge: 0,
          intensity: 0,
          holdTime: 0,
          pulseTimer: 0,
          affectedCount: 0
        },
        windTrail: [],
        ripples: [],
        sparks: [],
        tethers: []
      };
    },

    resize(s, W, H, oldW, oldH) {
      const sx = oldW > 0 ? W / oldW : 1;
      const sy = oldH > 0 ? H / oldH : 1;
      s.W = W;
      s.H = H;
      const goal = computeGoalLayout(W, H, s.safeTop);
      s.goalX = goal.goalX;
      s.goalY = goal.goalY;
      s.goalR = goal.goalR;
      for (const pt of s.particles) {
        pt.x = clamp(pt.x * sx, 24, W - 24);
        pt.y = clamp(pt.y * sy, goal.top, H - 24);
        pt.trail = [];
      }
      for (const m of s.ambientMotes) {
        m.x = clamp(m.x * sx, 0, W);
        m.y = clamp(m.y * sy, 0, H);
      }
      s.force.x = clamp(s.force.x * sx, 0, W);
      s.force.y = clamp(s.force.y * sy, 0, H);
    },

    update(dt, s, input, api) {
      s.time += dt;
      const goal = computeGoalLayout(s.W, s.H, (api && api.safeTop) || s.safeTop);
      s.goalX = goal.goalX;
      s.goalY = goal.goalY;
      s.goalR = goal.goalR;
      const f = s.force;
      const pressing = Boolean(input.down || input.rightDown);
      const pulling = Boolean(input.rightDown);

      // Smooth force visual state
      f.active = pressing;
      f.pull = pulling;
      if (pressing) {
        s.hasPressed = true;
        f.x = input.x;
        f.y = input.y;
        f.holdTime += dt;
        f.charge = Math.min(1, f.charge + dt * 11);

        const rawDx = Number(input.dx) || 0;
        const rawDy = Number(input.dy) || 0;
        const blend = 1 - Math.exp(-16 * dt);
        f.vx += (rawDx - f.vx) * blend;
        f.vy += (rawDy - f.vy) * blend;
        const rawSpd = Math.hypot(rawDx, rawDy);
        f.speed += (rawSpd - f.speed) * blend;
        if (Math.hypot(f.vx, f.vy) > 0.35) {
          f.angle = Math.atan2(f.vy, f.vx);
        }

        const speedNorm = clamp(f.speed / 16, 0, 1);
        f.intensity = clamp(f.charge * (0.52 + 0.48 * speedNorm), 0, 1);

        // Initial tactile burst on press
        if (input.justDown || input.justRightDown) {
          const col = pulling ? "#e879f9" : "#67e8f9";
          spawnRipple(s, f.x, f.y, FORCE_RADIUS * 1.08, col, {
            startR: pulling ? FORCE_RADIUS * 0.95 : 14,
            life: 0.42,
            lineWidth: 3.4,
            inward: pulling
          });
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + Math.random() * 0.3;
            const spd = pulling ? -(75 + Math.random() * 65) : (70 + Math.random() * 85);
            const sx = pulling ? f.x + Math.cos(a) * 58 : f.x + Math.cos(a) * 10;
            const sy = pulling ? f.y + Math.sin(a) * 58 : f.y + Math.sin(a) * 10;
            spawnSpark(s, sx, sy, Math.cos(a) * spd, Math.sin(a) * spd, i % 2 === 0 ? col : "#e0e7ff", 2.2 + Math.random() * 1.5, 0.38, "streak");
          }
          f.pulseTimer = 0;
        }

        // Continuous breathing force ripples while holding
        f.pulseTimer += dt * (1 + speedNorm * 0.8);
        if (f.pulseTimer >= 0.24) {
          f.pulseTimer = 0;
          const col = pulling ? "#d946ef" : "#38bdf8";
          spawnRipple(s, f.x, f.y, FORCE_RADIUS * (0.9 + speedNorm * 0.22), col, {
            startR: pulling ? FORCE_RADIUS * 0.96 : 16,
            life: 0.48,
            lineWidth: 1.8 + f.intensity * 1.6,
            inward: pulling
          });
        }

        // Wind ribbon trail + directional gust motes
        const lastNode = s.windTrail[s.windTrail.length - 1];
        if (!lastNode || Math.hypot(f.x - lastNode.x, f.y - lastNode.y) > 4.5) {
          s.windTrail.push({
            x: f.x,
            y: f.y,
            vx: f.vx,
            vy: f.vy,
            width: 8 + f.intensity * 20,
            life: 0.36,
            maxLife: 0.36,
            pull: pulling
          });
          if (s.windTrail.length > 26) s.windTrail.shift();
        }

        // Ambient wind motes swept by force
        if (Math.random() < (0.35 + speedNorm * 0.55)) {
          const ang = (!pulling && f.speed > 1.5)
            ? f.angle + (Math.random() - 0.5) * 0.7
            : Math.random() * Math.PI * 2;
          const dist = pulling ? (48 + Math.random() * 62) : (10 + Math.random() * 44);
          const mx = f.x + Math.cos(ang + (pulling ? 0 : Math.PI * 0.5)) * (pulling ? dist : (Math.random() - 0.5) * 48);
          const my = f.y + Math.sin(ang + (pulling ? 0 : Math.PI * 0.5)) * (pulling ? dist : (Math.random() - 0.5) * 48);
          let mvx, mvy;
          if (pulling) {
            const toX = f.x - mx;
            const toY = f.y - my;
            const td = Math.hypot(toX, toY) || 1;
            mvx = (toX / td) * 140 + (-toY / td) * 65;
            mvy = (toY / td) * 140 + (toX / td) * 65;
          } else if (f.speed > 1.5) {
            const gust = 90 + f.speed * 11;
            mvx = Math.cos(ang) * gust;
            mvy = Math.sin(ang) * gust;
          } else {
            const outAng = Math.random() * Math.PI * 2;
            const gust = 85 + Math.random() * 75;
            mvx = Math.cos(outAng) * gust;
            mvy = Math.sin(outAng) * gust;
          }
          spawnSpark(
            s,
            pulling ? mx : f.x + (Math.random() - 0.5) * 34,
            pulling ? my : f.y + (Math.random() - 0.5) * 34,
            mvx,
            mvy,
            pulling ? "#f0abfc" : (Math.random() < 0.5 ? "#a5f3fc" : "#ddd6fe"),
            1.6 + Math.random() * 1.8,
            0.34 + Math.random() * 0.22,
            "streak"
          );
        }
      } else {
        f.holdTime = 0;
        f.charge = Math.max(0, f.charge - dt * 4.5);
        f.speed *= Math.exp(-10 * dt);
        f.vx *= Math.exp(-10 * dt);
        f.vy *= Math.exp(-10 * dt);
        f.intensity = f.charge * 0.5;
      }

      // Decay juice timers
      s.sanctuaryPulse = Math.max(0, s.sanctuaryPulse - dt * 2.2);
      s.alertFlash = Math.max(0, s.alertFlash - dt * 2.6);
      s.shake = Math.max(0, s.shake - dt * 4.5);
      if (s.dinoMoodTimer > 0) {
        s.dinoMoodTimer = Math.max(0, s.dinoMoodTimer - dt);
        if (s.dinoMoodTimer === 0) s.dinoMood = "normal";
      }

      // Update wind trail
      for (let i = s.windTrail.length - 1; i >= 0; i--) {
        const n = s.windTrail[i];
        n.life -= dt;
        n.x += n.vx * 0.45 * dt;
        n.y += n.vy * 0.45 * dt;
        if (n.life <= 0) s.windTrail.splice(i, 1);
      }

      // Update ripples
      for (let i = s.ripples.length - 1; i >= 0; i--) {
        const rp = s.ripples[i];
        rp.life -= dt;
        const p = 1 - clamp(rp.life / rp.maxLife, 0, 1);
        const eased = 1 - Math.pow(1 - p, 2.2);
        if (rp.inward) {
          rp.r = rp.maxR * (1 - eased) + 8 * eased;
        } else {
          rp.r = 12 + (rp.maxR - 12) * eased;
        }
        if (rp.life <= 0) s.ripples.splice(i, 1);
      }

      // Update sparks
      for (let i = s.sparks.length - 1; i >= 0; i--) {
        const sp = s.sparks[i];
        sp.life -= dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.pow(0.18, dt);
        sp.vy *= Math.pow(0.18, dt);
        if (sp.life <= 0) s.sparks.splice(i, 1);
      }

      // Update ambient background bokeh motes
      for (const m of s.ambientMotes) {
        m.y += m.vy * dt;
        m.x += Math.sin(s.time * 0.8 + m.phase) * 9 * dt;
        if (m.y < -12) {
          m.y = s.H + 12;
          m.x = Math.random() * s.W;
        }
      }

      // Particle physics & force interactions
      s.tethers.length = 0;
      let affectedCount = 0;

      for (const pt of s.particles) {
        pt.vy -= 18 * dt;
        pt.vx += Math.sin(s.time * 2 + pt.y * 0.02 + pt.phase) * 14 * dt;

        let pushStrength = 0;
        if (pressing) {
          const dx = pt.x - input.x;
          const dy = pt.y - input.y;
          const d = Math.hypot(dx, dy);
          if (d < FORCE_RADIUS) {
            affectedCount += 1;
            const falloff = 1 - d / FORCE_RADIUS;
            pushStrength = falloff;
            const sign = pulling ? -1 : 1;
            const k = falloff * s.flowStrength * dt * sign;
            if (!pulling && Math.hypot(input.dx, input.dy) > 1.5) {
              pt.vx += input.dx * 10 * dt;
              pt.vy += input.dy * 10 * dt;
            } else {
              pt.vx += (dx / Math.max(10, d)) * k;
              pt.vy += (dy / Math.max(10, d)) * k;
            }
            s.tethers.push({ x: pt.x, y: pt.y, strength: falloff, toxic: pt.toxic });
          }
        }

        pt.pushed += (pushStrength - pt.pushed) * (1 - Math.exp(-12 * dt));

        pt.vx *= Math.pow(0.45, dt);
        pt.vy *= Math.pow(0.45, dt);
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;

        if (pt.x < 24) { pt.x = 24; pt.vx = Math.abs(pt.vx); }
        if (pt.x > s.W - 24) { pt.x = s.W - 24; pt.vx = -Math.abs(pt.vx); }

        // Record motion trail
        pt.trail.push({ x: pt.x, y: pt.y });
        if (pt.trail.length > 8) pt.trail.shift();

        if (Math.hypot(pt.x - s.goalX, pt.y - s.goalY) < s.goalR) {
          if (pt.toxic) {
            s.alerts += 1;
            s.alertFlash = 1;
            s.shake = 0.75;
            s.dinoMood = "scared";
            s.dinoMoodTimer = 0.85;
            spawnRipple(s, s.goalX, s.goalY, s.goalR * 1.95, "#fb7185", { startR: s.goalR * 0.7, life: 0.5, lineWidth: 4 });
            for (let i = 0; i < 14; i++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 65 + Math.random() * 120;
              spawnSpark(s, pt.x, pt.y, Math.cos(a) * spd, Math.sin(a) * spd, i % 2 === 0 ? "#fb7185" : "#9f1239", 3 + Math.random() * 2.5, 0.55, "dot");
            }
            api.audio.playFail();
            if (s.alerts >= s.maxAlerts) {
              api.fail("Trop de fumée toxique dans le nid !");
              return;
            }
          } else {
            s.saved += 1;
            s.sanctuaryPulse = 1;
            s.dinoMood = "happy";
            s.dinoMoodTimer = 0.85;
            spawnRipple(s, s.goalX, s.goalY, s.goalR * 2.1, "#fde047", { startR: s.goalR * 0.65, life: 0.58, lineWidth: 3.5 });
            spawnRipple(s, s.goalX, s.goalY, s.goalR * 1.6, "#6ee7b7", { startR: s.goalR * 0.5, life: 0.42, lineWidth: 2.2 });
            for (let i = 0; i < 16; i++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 55 + Math.random() * 130;
              spawnSpark(s, pt.x, pt.y, Math.cos(a) * spd, Math.sin(a) * spd, i % 3 === 0 ? "#6ee7b7" : "#fde047", 2 + Math.random() * 2.4, 0.62, "star");
            }
            api.addScore(15);
            api.audio.playCoin();
            if (s.saved % 6 === 0) api.saveDino(1);
            api.setProgress(s.saved / s.targetEmbers);
            if (s.saved >= s.targetEmbers) {
              api.saveDino(1);
              api.win("Sanctuaire illuminé !", { dinosSaved: Math.max(1, Math.floor(s.saved / 6)), perfect: s.alerts === 0 });
              return;
            }
          }
          const respawn = makeParticle(s.W, s.H, pt.toxic, true);
          pt.x = respawn.x;
          pt.y = respawn.y;
          pt.vx = respawn.vx;
          pt.vy = respawn.vy;
          pt.trail = [];
          pt.pushed = 0;
        } else if (pt.y < goal.top) {
          const respawn = makeParticle(s.W, s.H, pt.toxic, true);
          pt.x = respawn.x;
          pt.y = respawn.y;
          pt.vx = respawn.vx;
          pt.vy = respawn.vy;
          pt.trail = [];
          pt.pushed = 0;
        }
      }
      f.affectedCount = affectedCount;
    },

    draw(ctx, s, api) {
      const W = s.W;
      const H = s.H;
      const t = s.time;
      const progress = clamp(s.saved / Math.max(1, s.targetEmbers), 0, 1);
      const transparentBg = Boolean((api && api.sceneBackdrop) || s.sceneBackdrop);

      ctx.save();
      if (s.shake > 0.01) {
        const mag = s.shake * 8;
        ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
      }

      // 1. Nocturnal dreamy twilight sky (or translucent veil on blurred 3D scene)
      if (!transparentBg) {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#070414");
        sky.addColorStop(0.38, "#120a2a");
        sky.addColorStop(0.75, "#1b1035");
        sky.addColorStop(1, "#2d1229");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
      } else {
        const skyVeil = ctx.createLinearGradient(0, 0, 0, H);
        skyVeil.addColorStop(0, "rgba(10, 6, 26, 0.38)");
        skyVeil.addColorStop(0.48, "rgba(22, 12, 42, 0.22)");
        skyVeil.addColorStop(1, "rgba(44, 16, 36, 0.40)");
        ctx.fillStyle = skyVeil;
        ctx.fillRect(0, 0, W, H);

        const vig = ctx.createRadialGradient(
          W * 0.5, H * 0.5, Math.min(W, H) * 0.18,
          W * 0.5, H * 0.5, Math.max(W, H) * 0.72
        );
        vig.addColorStop(0, "rgba(8, 5, 22, 0)");
        vig.addColorStop(1, "rgba(8, 5, 22, 0.46)");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      // Subtle warm ember hearth glow from bottom
      const hearth = ctx.createRadialGradient(W * 0.5, H * 1.05, 10, W * 0.5, H * 1.02, Math.max(W, H) * 0.62);
      hearth.addColorStop(0, "rgba(251, 146, 60, 0.24)");
      hearth.addColorStop(0.45, "rgba(190, 24, 93, 0.12)");
      hearth.addColorStop(1, "rgba(15, 10, 30, 0)");
      ctx.fillStyle = hearth;
      ctx.fillRect(0, 0, W, H);

      // 2. Flowing nocturnal aurora curtains
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < 3; i++) {
        const baseY = H * (0.18 + i * 0.14);
        const amp = 22 + i * 10;
        ctx.beginPath();
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= W; x += Math.max(36, W / 10)) {
          const y = baseY + Math.sin(x * 0.006 + t * (0.45 + i * 0.14) + i * 2.1) * amp;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, baseY + 110);
        ctx.lineTo(0, baseY + 110);
        ctx.closePath();
        const ag = ctx.createLinearGradient(0, baseY - amp, 0, baseY + 110);
        if (i === 0) {
          ag.addColorStop(0, "rgba(52, 211, 153, 0)");
          ag.addColorStop(0.45, "rgba(52, 211, 153, " + (0.055 + progress * 0.045) + ")");
          ag.addColorStop(1, "rgba(52, 211, 153, 0)");
        } else if (i === 1) {
          ag.addColorStop(0, "rgba(168, 85, 247, 0)");
          ag.addColorStop(0.5, "rgba(168, 85, 247, 0.065)");
          ag.addColorStop(1, "rgba(168, 85, 247, 0)");
        } else {
          ag.addColorStop(0, "rgba(56, 189, 248, 0)");
          ag.addColorStop(0.5, "rgba(56, 189, 248, 0.045)");
          ag.addColorStop(1, "rgba(56, 189, 248, 0)");
        }
        ctx.fillStyle = ag;
        ctx.fill();
      }
      ctx.restore();

      // 3. Twinkling starfield
      for (const st of s.stars) {
        const tw = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));
        ctx.globalAlpha = tw * 0.85;
        ctx.fillStyle = st.tint;
        ctx.beginPath();
        ctx.arc(st.nx * W, st.ny * H, st.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 4. Dreamy parallax silhouettes (distant cliffs + sanctuary framing flora)
      drawLandscapeSilhouettes(ctx, W, H, t, transparentBg);

      // 5. Soft background bokeh motes
      for (const m of s.ambientMotes) {
        const a = 0.12 + 0.14 * (0.5 + 0.5 * Math.sin(t * 2.2 + m.phase));
        ctx.fillStyle = m.warm ? ("rgba(253, 224, 71, " + a + ")") : ("rgba(110, 231, 183, " + a + ")");
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Luminous Botanical Sanctuary Nest (top center)
      drawSanctuary(ctx, s, progress);

      // 7. Force Field & Visual Wind Juice (when pressing/dragging)
      drawForceJuice(ctx, s);

      // 8. Ripples (press pulses & sanctuary shockwaves)
      for (const rp of s.ripples) {
        const p = clamp(rp.life / rp.maxLife, 0, 1);
        ctx.save();
        ctx.globalAlpha = p * 0.78;
        ctx.strokeStyle = rp.color;
        ctx.lineWidth = Math.max(1, rp.lineWidth * p);
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, Math.max(2, rp.r), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 9. Embers (Golden Fireflies & Toxic Fumes)
      for (const pt of s.particles) {
        if (pt.toxic) {
          drawToxicFume(ctx, pt, t);
        } else {
          drawGoldenFirefly(ctx, pt, t);
        }
      }

      // 10. Foreground sparks & wind streaks
      drawSparks(ctx, s.sparks);

      // 11. Subtle crimson screen-edge vignette on toxic alert
      if (s.alertFlash > 0.01) {
        const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, Math.min(W, H) * 0.25, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
        vig.addColorStop(0, "rgba(225, 29, 72, 0)");
        vig.addColorStop(1, "rgba(225, 29, 72, " + (s.alertFlash * 0.34) + ")");
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, W, H);
      }

      ctx.restore();

      // 12. Artistic Glassmorphic HUD
      drawHud(ctx, s, progress);
    }
  });

  function drawLandscapeSilhouettes(ctx, W, H, t, transparentBg) {
    // Far mystical mountain ridge
    ctx.fillStyle = transparentBg ? "rgba(16, 10, 36, 0.34)" : "rgba(11, 7, 26, 0.72)";
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.84);
    ctx.quadraticCurveTo(W * 0.16, H * 0.75, W * 0.32, H * 0.86);
    ctx.quadraticCurveTo(W * 0.52, H * 0.94, W * 0.72, H * 0.81);
    ctx.quadraticCurveTo(W * 0.88, H * 0.73, W, H * 0.84);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Near dark-violet sanctuary floor ridge
    if (transparentBg) {
      const ridgeGrad = ctx.createLinearGradient(0, H * 0.88, 0, H);
      ridgeGrad.addColorStop(0, "rgba(14, 9, 32, 0.24)");
      ridgeGrad.addColorStop(1, "rgba(10, 6, 24, 0.62)");
      ctx.fillStyle = ridgeGrad;
    } else {
      ctx.fillStyle = "#080514";
    }
    ctx.beginPath();
    ctx.moveTo(0, H);
    ctx.lineTo(0, H * 0.92);
    ctx.quadraticCurveTo(W * 0.25, H * 0.88, W * 0.5, H * 0.95);
    ctx.quadraticCurveTo(W * 0.75, H * 0.89, W, H * 0.93);
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();

    // Glowing ember-bed cracks along the bottom
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bed = ctx.createLinearGradient(0, H - 36, 0, H);
    bed.addColorStop(0, "rgba(251, 146, 60, 0)");
    bed.addColorStop(1, "rgba(251, 146, 60, 0.22)");
    ctx.fillStyle = bed;
    ctx.fillRect(0, H - 36, W, 36);
    ctx.restore();

    // Swaying bioluminescent fronds at bottom-left and bottom-right corners
    drawFrond(ctx, 18, H + 4, -0.35 + Math.sin(t * 1.1) * 0.05, 76, 1, t, transparentBg);
    drawFrond(ctx, 56, H + 8, -0.08 + Math.sin(t * 1.3 + 1.2) * 0.04, 54, 1, t + 1, transparentBg);
    drawFrond(ctx, W - 18, H + 4, 0.35 + Math.sin(t * 1.15 + 2.4) * 0.05, 78, -1, t + 2, transparentBg);
    drawFrond(ctx, W - 58, H + 8, 0.1 + Math.sin(t * 1.25 + 3.1) * 0.04, 52, -1, t + 3, transparentBg);
  }

  function drawFrond(ctx, x, y, tilt, len, dir, t, transparentBg) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.strokeStyle = transparentBg ? "rgba(22, 16, 48, 0.72)" : "#120c29";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * len * 0.25, -len * 0.55, dir * len * 0.45, -len);
    ctx.stroke();

    // Glowing dewdrops on the frond tip
    const tipX = dir * len * 0.45;
    const tipY = -len;
    const glow = 0.45 + 0.35 * Math.sin(t * 2.5);
    ctx.fillStyle = "rgba(88, 184, 130, " + glow + ")";
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSanctuary(ctx, s, progress) {
    const gx = s.goalX;
    const gy = s.goalY;
    const gr = s.goalR;
    const t = s.time;
    const pulse = s.sanctuaryPulse;
    const alert = s.alertFlash;

    ctx.save();

    // Outer dreamy bioluminescent halo (expands & warms as you save more fireflies)
    const haloR = gr * (1.85 + progress * 0.65 + pulse * 0.35);
    const halo = ctx.createRadialGradient(gx, gy, gr * 0.2, gx, gy, haloR);
    if (alert > 0.1) {
      halo.addColorStop(0, "rgba(251, 113, 133, " + (0.35 * alert + 0.18) + ")");
      halo.addColorStop(0.5, "rgba(190, 24, 93, " + (0.18 * alert) + ")");
      halo.addColorStop(1, "rgba(52, 211, 153, 0)");
    } else {
      halo.addColorStop(0, "rgba(253, 224, 71, " + (0.16 + progress * 0.24 + pulse * 0.22) + ")");
      halo.addColorStop(0.42, "rgba(52, 211, 153, " + (0.22 + progress * 0.15 + pulse * 0.12) + ")");
      halo.addColorStop(1, "rgba(52, 211, 153, 0)");
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(gx, gy, haloR, 0, Math.PI * 2);
    ctx.fill();

    // Sanctuary interior translucent orb
    const inner = ctx.createRadialGradient(gx, gy - gr * 0.25, gr * 0.1, gx, gy, gr);
    inner.addColorStop(0, alert > 0.15 ? "rgba(251, 113, 133, 0.32)" : "rgba(167, 243, 208, 0.26)");
    inner.addColorStop(0.7, "rgba(16, 185, 129, 0.14)");
    inner.addColorStop(1, "rgba(6, 78, 59, 0.32)");
    ctx.fillStyle = inner;
    ctx.beginPath();
    ctx.arc(gx, gy, gr + pulse * 4, 0, Math.PI * 2);
    ctx.fill();

    // Rotating delicate outer petal/rune arcs
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(t * 0.35);
    ctx.strokeStyle = alert > 0.15 ? "rgba(251, 113, 133, 0.55)" : "rgba(110, 231, 183, 0.45)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const a0 = i * Math.PI * 0.5 + 0.18;
      ctx.beginPath();
      ctx.arc(0, 0, gr + 7 + Math.sin(t * 2 + i) * 1.5, a0, a0 + 0.72);
      ctx.stroke();
    }
    ctx.restore();

    // Base perimeter ring
    ctx.strokeStyle = alert > 0.15 ? "rgba(251, 113, 133, 0.85)" : "rgba(52, 211, 153, 0.42)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.stroke();

    // Golden-emerald progress ring around sanctuary
    if (progress > 0) {
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4 + pulse * 2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(gx, gy, gr, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * progress);
      ctx.stroke();
      ctx.restore();
    }

    // Woven crescent nest cradle at bottom of the sanctuary orb
    ctx.strokeStyle = "#065f46";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 2, Math.PI * 0.18, Math.PI * 0.82);
    ctx.stroke();
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(gx, gy, gr - 2, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();

    // Baby dino nestled inside
    if (window.DinoAlienVisuals) {
      const hopY = pulse > 0 ? -Math.sin(pulse * Math.PI) * 9 : 0;
      window.DinoAlienVisuals.drawDino(ctx, gx, gy + 5 + hopY, {
        scale: 0.66 + pulse * 0.08,
        color: alert > 0.2 ? "#fda4af" : "#6ee7b7",
        mood: s.dinoMood || "normal",
        time: t
      });
    }

    // Orbiting saved mini-fireflies around the sanctuary
    const orbCount = Math.min(s.saved, 12);
    if (orbCount > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < orbCount; i++) {
        const a = t * (0.9 + (i % 3) * 0.22) + (i / orbCount) * Math.PI * 2;
        const rad = gr + 12 + Math.sin(t * 2.5 + i * 1.7) * 5;
        const ox = gx + Math.cos(a) * rad;
        const oy = gy + Math.sin(a) * rad;
        ctx.fillStyle = "rgba(253, 224, 71, 0.85)";
        ctx.beginPath();
        ctx.arc(ox, oy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawForceJuice(ctx, s) {
    const f = s.force;
    const t = s.time;

    // 1. Calligraphic glowing wind ribbon trail (visible while dragging & briefly after release)
    if (s.windTrail.length >= 2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 1; i < s.windTrail.length; i++) {
        const a = s.windTrail[i - 1];
        const b = s.windTrail[i];
        const segT = i / s.windTrail.length;
        const lifeT = clamp(b.life / b.maxLife, 0, 1);
        const alpha = segT * lifeT;
        if (alpha <= 0.02) continue;

        // Outer ethereal glow stroke
        ctx.strokeStyle = b.pull
          ? ("rgba(217, 70, 239, " + (alpha * 0.34) + ")")
          : ("rgba(56, 189, 248, " + (alpha * 0.34) + ")");
        ctx.lineWidth = Math.max(2, b.width * segT * lifeT * 1.6);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();

        // Inner crisp silk filament
        ctx.strokeStyle = b.pull
          ? ("rgba(245, 208, 254, " + (alpha * 0.72) + ")")
          : ("rgba(224, 242, 254, " + (alpha * 0.78) + ")");
        ctx.lineWidth = Math.max(1, b.width * segT * lifeT * 0.32);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    if (f.charge <= 0.01) return;

    const fx = f.x;
    const fy = f.y;
    const pull = f.pull;
    const charge = f.charge;
    const intensity = f.intensity;
    const boost = Math.min(1, f.affectedCount / 4);
    const isSwiping = !pull && f.speed > 1.5;
    const fieldR = FORCE_RADIUS * (0.86 + 0.14 * charge + boost * 0.04);

    ctx.save();

    // 2. Soft translucent force-field radial aura showing exact 120px influence zone
    const aura = ctx.createRadialGradient(fx, fy, 4, fx, fy, fieldR);
    if (pull) {
      aura.addColorStop(0, "rgba(240, 171, 252, " + (0.28 * charge) + ")");
      aura.addColorStop(0.45, "rgba(192, 132, 252, " + (0.14 * charge) + ")");
      aura.addColorStop(0.85, "rgba(168, 85, 247, " + (0.06 * charge) + ")");
      aura.addColorStop(1, "rgba(168, 85, 247, 0)");
    } else {
      aura.addColorStop(0, "rgba(224, 242, 254, " + (0.28 * charge + 0.1 * intensity) + ")");
      aura.addColorStop(0.4, "rgba(56, 189, 248, " + (0.15 * charge + 0.07 * boost) + ")");
      aura.addColorStop(0.82, "rgba(167, 139, 250, " + (0.07 * charge) + ")");
      aura.addColorStop(1, "rgba(56, 189, 248, 0)");
    }
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(fx, fy, fieldR, 0, Math.PI * 2);
    ctx.fill();

    // 3. Wind-tether filaments connecting force core to every particle currently being pushed!
    if (s.tethers.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (const th of s.tethers) {
        const mx = (fx + th.x) * 0.5;
        const my = (fy + th.y) * 0.5;
        const dx = th.x - fx;
        const dy = th.y - fy;
        const curve = Math.sin(t * 7 + th.x * 0.05) * 14 * th.strength;
        const cx = mx - dy * 0.14 + curve;
        const cy = my + dx * 0.14 - curve;
        ctx.strokeStyle = th.toxic
          ? ("rgba(251, 113, 133, " + (0.28 * th.strength * charge) + ")")
          : ("rgba(165, 243, 252, " + (0.34 * th.strength * charge) + ")");
        ctx.lineWidth = 1.2 + th.strength * 2.2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.quadraticCurveTo(cx, cy, th.x, th.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 4. Orbiting calligraphic boundary arcs (radius = FORCE_RADIUS)
    ctx.save();
    ctx.translate(fx, fy);
    ctx.globalCompositeOperation = "lighter";
    const spinDir = pull ? -1 : 1;
    const spinSpeed = (1.6 + intensity * 2.8 + boost * 1.2) * spinDir;
    ctx.rotate(t * spinSpeed);
    ctx.lineCap = "round";

    for (let i = 0; i < 4; i++) {
      const a0 = i * (Math.PI * 0.5);
      const span = 0.55 + intensity * 0.35;
      ctx.strokeStyle = pull
        ? ("rgba(232, 121, 249, " + (0.38 * charge + 0.25 * intensity) + ")")
        : ("rgba(103, 232, 249, " + (0.38 * charge + 0.28 * intensity) + ")");
      ctx.lineWidth = 2 + intensity * 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, fieldR, a0, a0 + span);
      ctx.stroke();

      // Inner counter-rotating whisper arc
      ctx.strokeStyle = pull
        ? ("rgba(192, 132, 252, " + (0.24 * charge) + ")")
        : ("rgba(196, 181, 253, " + (0.24 * charge) + ")");
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, fieldR * 0.64, -a0 * 1.4, -a0 * 1.4 + 0.7);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Mode-specific directional force indicators (Swipe Gust vs Radial Push vs Inward Vortex)
    ctx.save();
    ctx.translate(fx, fy);
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (pull) {
      // Inward spiraling vortex arms
      const arms = 5;
      for (let i = 0; i < arms; i++) {
        const baseA = (i / arms) * Math.PI * 2 - t * 3.4;
        ctx.strokeStyle = "rgba(240, 171, 252, " + (0.42 * charge) + ")";
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let step = 0; step <= 8; step++) {
          const u = step / 8;
          const r = (1 - u) * fieldR * 0.85 + 14;
          const a = baseA + u * 1.15;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (step === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
    } else if (isSwiping) {
      // Directional wind gust chevrons & velocity flow lines pointing in swipe direction
      ctx.rotate(f.angle);
      const chevCount = 3;
      const travel = (t * 6.5) % 1;
      for (let i = 0; i < chevCount; i++) {
        const p = (i / chevCount + travel) % 1;
        const cx = 18 + p * (fieldR * 0.74);
        const halfH = 12 + p * 18 * (0.7 + intensity * 0.5);
        const alpha = Math.sin(p * Math.PI) * (0.45 + intensity * 0.5) * charge;
        ctx.strokeStyle = "rgba(165, 243, 252, " + alpha + ")";
        ctx.lineWidth = 2 + intensity * 2;
        ctx.beginPath();
        ctx.moveTo(cx - 10, -halfH);
        ctx.quadraticCurveTo(cx + 6, 0, cx - 10, halfH);
        ctx.stroke();
      }
    } else {
      // Radial push breath rays expanding outward
      const rays = 6;
      const phase = (t * 2.6) % 1;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2 + t * 0.45;
        const r0 = 18 + phase * 34;
        const r1 = r0 + 18 + intensity * 22;
        const alpha = (1 - phase) * 0.55 * charge;
        ctx.strokeStyle = "rgba(165, 243, 252, " + alpha + ")";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
        ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
        ctx.stroke();
      }
    }
    ctx.restore();

    // 6. Central tactile Force Core Orb + Live Strength Gauge Arc
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const coreR = 9 + intensity * 7 + Math.sin(t * 14) * 1.2;
    const coreGrad = ctx.createRadialGradient(fx, fy, 1, fx, fy, coreR * 2.2);
    coreGrad.addColorStop(0, "rgba(255, 255, 255, " + (0.95 * charge) + ")");
    coreGrad.addColorStop(0.4, pull ? ("rgba(232, 121, 249, " + (0.72 * charge) + ")") : ("rgba(103, 232, 249, " + (0.75 * charge) + ")"));
    coreGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, coreR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Live strength meter ring right around the cursor/finger
    const gaugeR = 22 + intensity * 5;
    ctx.strokeStyle = "rgba(255, 255, 255, " + (0.18 * charge) + ")";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(fx, fy, gaugeR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = pull ? "#f0abfc" : "#a5f3fc";
    ctx.lineWidth = 3;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(fx, fy, gaugeR, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * clamp(0.18 + intensity * 0.82, 0, 1));
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }

  function drawGoldenFirefly(ctx, pt, t) {
    const r = pt.r * pt.scale;
    const pushed = pt.pushed || 0;
    const speed = Math.hypot(pt.vx, pt.vy);

    ctx.save();

    // Tapered golden comet tail
    if (pt.trail && pt.trail.length >= 2) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let i = 1; i < pt.trail.length; i++) {
        const a = pt.trail[i - 1];
        const b = pt.trail[i];
        const u = i / pt.trail.length;
        ctx.strokeStyle = "rgba(253, 224, 71, " + (u * (0.34 + pushed * 0.3)) + ")";
        ctx.lineWidth = Math.max(1, r * u * (0.95 + pushed * 0.45));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Multi-layered warm bioluminescent glow
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const glowR = r * (2.6 + pushed * 1.1 + Math.sin(t * 7 + pt.phase) * 0.25);
    const ffStamp = typeof ctx.drawImage === "function" ? getFireflyGlowStamp() : null;
    if (ffStamp) {
      ctx.drawImage(ffStamp, pt.x - glowR, pt.y - glowR, glowR * 2, glowR * 2);
    } else {
      const glow = ctx.createRadialGradient(pt.x, pt.y, 1, pt.x, pt.y, glowR);
      glow.addColorStop(0, "rgba(255, 255, 255, 0.95)");
      glow.addColorStop(0.28, "rgba(253, 224, 71, 0.78)");
      glow.addColorStop(0.62, "rgba(245, 158, 11, " + (0.28 + pushed * 0.22) + ")");
      glow.addColorStop(1, "rgba(245, 158, 11, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, glowR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Delicate fluttering translucent wings
    const wingFlap = Math.sin(t * 22 + pt.phase) * 0.45;
    ctx.translate(pt.x, pt.y);
    if (speed > 25) {
      const stretch = 1 + Math.min(0.28, speed / 320);
      ctx.rotate(Math.atan2(pt.vy, pt.vx));
      ctx.scale(stretch, 1 / Math.sqrt(stretch));
    }
    ctx.fillStyle = "rgba(254, 249, 195, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-2, -r * 0.75, r * 0.65, r * 0.34, -0.5 + wingFlap, 0, Math.PI * 2);
    ctx.ellipse(-2, r * 0.75, r * 0.65, r * 0.34, 0.5 - wingFlap, 0, Math.PI * 2);
    ctx.fill();

    // Bright incandescent firefly body
    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.58, 0, Math.PI * 2);
    ctx.fill();

    // Crisp sparkle cross when pushed by the wind
    if (pushed > 0.2) {
      ctx.strokeStyle = "rgba(255, 255, 255, " + (pushed * 0.85) + ")";
      ctx.lineWidth = 1.4;
      const arm = r * (1.2 + pushed * 0.9);
      ctx.beginPath();
      ctx.moveTo(-arm, 0);
      ctx.lineTo(arm, 0);
      ctx.moveTo(0, -arm);
      ctx.lineTo(0, arm);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore();
  }

  function drawToxicFume(ctx, pt, t) {
    const r = pt.r * pt.scale;
    const pushed = pt.pushed || 0;

    ctx.save();

    // Smoky dark-crimson trailing wisp
    if (pt.trail && pt.trail.length >= 2) {
      for (let i = 1; i < pt.trail.length; i++) {
        const a = pt.trail[i - 1];
        const b = pt.trail[i];
        const u = i / pt.trail.length;
        ctx.strokeStyle = "rgba(159, 18, 57, " + (u * 0.4) + ")";
        ctx.lineWidth = Math.max(2, r * u * 1.4);
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    // Eerie crimson toxic haze
    const hazeR = r * (2.3 + pushed * 0.7);
    const thStamp = typeof ctx.drawImage === "function" ? getToxicHazeStamp() : null;
    if (thStamp) {
      ctx.drawImage(thStamp, pt.x - hazeR, pt.y - hazeR, hazeR * 2, hazeR * 2);
    } else {
      const haze = ctx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, hazeR);
      haze.addColorStop(0, "rgba(225, 29, 72, 0.52)");
      haze.addColorStop(0.55, "rgba(136, 19, 55, 0.25)");
      haze.addColorStop(1, "rgba(76, 5, 25, 0)");
      ctx.fillStyle = haze;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, hazeR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Undulating organic smoke puffs around dark plum core
    ctx.translate(pt.x, pt.y);
    for (let i = 0; i < 4; i++) {
      const a = t * 2.4 + pt.phase + i * (Math.PI * 0.5);
      const ox = Math.cos(a) * (r * 0.48);
      const oy = Math.sin(a) * (r * 0.48);
      ctx.fillStyle = i % 2 === 0 ? "rgba(190, 24, 93, 0.82)" : "rgba(251, 113, 133, 0.72)";
      ctx.beginPath();
      ctx.arc(ox, oy, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dark venomous core + hot rose rim
    ctx.fillStyle = "#3b0720";
    ctx.strokeStyle = pushed > 0.15 ? "#fda4af" : "#fb7185";
    ctx.lineWidth = 1.6 + pushed * 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawSparks(ctx, sparks) {
    if (!sparks.length) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    for (const sp of sparks) {
      const p = clamp(sp.life / sp.maxLife, 0, 1);
      ctx.globalAlpha = p;
      if (sp.kind === "streak") {
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = Math.max(1, sp.r * p);
        ctx.beginPath();
        ctx.moveTo(sp.x, sp.y);
        ctx.lineTo(sp.x - sp.vx * 0.045, sp.y - sp.vy * 0.045);
        ctx.stroke();
      } else if (sp.kind === "star") {
        ctx.strokeStyle = sp.color;
        ctx.lineWidth = 1.5;
        const arm = sp.r * (1.2 + p);
        ctx.beginPath();
        ctx.moveTo(sp.x - arm, sp.y);
        ctx.lineTo(sp.x + arm, sp.y);
        ctx.moveTo(sp.x, sp.y - arm);
        ctx.lineTo(sp.x, sp.y + arm);
        ctx.stroke();
      } else {
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, Math.max(0.8, sp.r * p), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function drawPaperCutTag(ctx, x, y, w, h) {
    ctx.beginPath();
    ctx.moveTo(x + w * 0.04, y + h * 0.08);
    ctx.lineTo(x + w * 0.52, y + h * 0.01);
    ctx.lineTo(x + w * 0.96, y + h * 0.09);
    ctx.lineTo(x + w * 0.995, y + h * 0.54);
    ctx.lineTo(x + w * 0.94, y + h * 0.93);
    ctx.lineTo(x + w * 0.48, y + h * 0.99);
    ctx.lineTo(x + w * 0.05, y + h * 0.91);
    ctx.lineTo(x + w * 0.005, y + h * 0.47);
    ctx.closePath();
  }

  function drawHud(ctx, s, progress) {
    ctx.save();
    const x = 16;
    const y = Math.round(Math.max(108, Number(s.safeTop) || 108) + 6);
    const w = 188;
    const h = 46;

    // Ombre papier découpé
    ctx.save();
    ctx.translate(x, y + 3);
    drawPaperCutTag(ctx, 0, 0, w, h);
    ctx.fillStyle = "rgba(7, 9, 22, 0.72)";
    ctx.fill();
    ctx.restore();

    // Pastille carton nuit découpée aux ciseaux
    ctx.save();
    ctx.translate(x + w * 0.5, y + h * 0.5);
    ctx.rotate(-0.012);
    drawPaperCutTag(ctx, -w * 0.5, -h * 0.5, w, h);
    ctx.fillStyle = "rgba(42, 36, 79, 0.92)";
    ctx.fill();
    ctx.strokeStyle = s.alertFlash > 0.15 ? "#df6b61" : "rgba(240, 223, 170, 0.42)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const lx = -w * 0.5;
    const ly = -h * 0.5;

    // Compteur braises dorées (jaune lanterne)
    ctx.fillStyle = "#f6de78";
    ctx.font = "800 13.5px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("✨ " + s.saved + "/" + s.targetEmbers, lx + 14, ly + 17);

    // Compteur alertes (corail / crème adouci)
    ctx.fillStyle = s.alerts > 0 ? "#df6b61" : "#c9bfdf";
    ctx.textAlign = "right";
    ctx.fillText("☠ " + s.alerts + "/" + s.maxAlerts, lx + w - 14, ly + 17);

    // Barre de progression papier découpé (menthe -> jaune lanterne)
    const barX = lx + 14;
    const barY = ly + 31;
    const barW = w - 28;
    const barH = 6.5;
    drawRoundedRect(ctx, barX, barY, barW, barH, 3);
    ctx.fillStyle = "rgba(29, 24, 57, 0.9)";
    ctx.fill();
    if (progress > 0) {
      const fillW = Math.max(6, barW * progress);
      const bg = ctx.createLinearGradient(barX, 0, barX + barW, 0);
      bg.addColorStop(0, "#58b882");
      bg.addColorStop(1, "#f6de78");
      drawRoundedRect(ctx, barX, barY, fillW, barH, 3);
      ctx.fillStyle = bg;
      ctx.fill();
    }
    ctx.restore();

    // Pastille Record & Nom du champion (Firebase, 5 car. max)
    const hsVal = Math.max(0, Math.floor(Number(s.highScore) || 0));
    if (hsVal > 0) {
      const hsName = String(s.highScoreName || "").trim().slice(0, 5).toUpperCase();
      const recText = hsName ? ("👑 " + hsVal + " · " + hsName) : ("👑 " + hsVal);
      const rw = Math.max(122, Math.min(204, 62 + recText.length * 7.6));
      const rh = 24;
      const rx = x;
      const ry = y + h + 7;
      ctx.save();
      ctx.translate(rx + rw * 0.5, ry + rh * 0.5);
      ctx.rotate(0.01);
      drawPaperCutTag(ctx, -rw * 0.5, -rh * 0.5, rw, rh);
      ctx.fillStyle = "rgba(42, 36, 79, 0.86)";
      ctx.fill();
      ctx.strokeStyle = "rgba(246, 222, 120, 0.55)";
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.fillStyle = "#f6de78";
      ctx.font = "800 11.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(recText, 0, 0.5);
      ctx.restore();
    }

    // Gentle on-screen gesture cue before first press
    if (!s.hasPressed && s.time < 7) {
      const fade = s.time < 5.5 ? 1 : clamp((7 - s.time) / 1.5, 0, 1);
      const bob = Math.sin(s.time * 3.5) * 4;
      ctx.globalAlpha = fade * 0.9;
      ctx.fillStyle = "#f6eed9";
      ctx.font = "700 13.5px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Appuie ou glisse pour souffler les lucioles", s.W * 0.5, s.H - 28 + bob);
    }

    ctx.restore();
  }
})();
