// Jouets interactifs 6 à 10 du biome La Décharge :
// 6. perlin_arrows (Girouettes Perlin)
// 7. zerog_drums (Percussions Zero-G)
// 8. drawsound_ribbon (Ruban Musical)
// 9. hanabi_fountain (Fontaine d'Artifice)
// 10. confetti_blower (Confettis 3D)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 6. GIROUETTES PERLIN (inspiré de spawn/jeux/minigame8/perlin_arrows.html)
  // =========================================================================
  D.toys.perlin_arrows = {
    create(zone) {
      const arrows = [];
      const rings = [0, 34, 68, 100];
      for (let ri = 0; ri < rings.length; ri++) {
        const rad = rings[ri];
        const n = ri === 0 ? 1 : ri * 7;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          arrows.push({
            x: Math.cos(a) * rad,
            y: Math.sin(a) * rad,
            angle: a,
            spin: 0,
            energy: 0,
          });
        }
      }
      return { arrows };
    },
    onDown(zone, st, lx, ly) {
      for (const ar of st.arrows) {
        const d = Math.hypot(ar.x - lx, ar.y - ly);
        if (d < 95) {
          ar.spin += (1 - d / 95) * 18;
          ar.energy = 1;
        }
      }
      if (D.audio) D.audio.playNote(0.3, "sine", 0.06);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const spd = Math.hypot(vx, vy);
      if (spd < 4) return;
      const flowAngle = Math.atan2(vy, vx);
      const radius = pressed ? 85 : 58;
      for (const ar of st.arrows) {
        const d = Math.hypot(ar.x - lx, ar.y - ly);
        if (d < radius) {
          const k = 1 - d / radius;
          ar.angle = U.lerpAngle(ar.angle, flowAngle, k * (pressed ? 0.55 : 0.25));
          ar.spin += (spd * 0.015) * k;
          ar.energy = Math.min(1, ar.energy + k * 0.5);
        }
      }
    },
    onUp() {},
    update(zone, st, dt, timeSec) {
      for (const ar of st.arrows) {
        const n = U.valueNoise2D(ar.x * 0.015 + timeSec * 0.45, ar.y * 0.015 - timeSec * 0.3, zone.seed);
        const target = n * Math.PI * 4;
        ar.angle = U.lerpAngle(ar.angle, target, dt * 1.4) + ar.spin * dt;
        ar.spin *= Math.exp(-3.2 * dt);
        ar.energy = Math.max(0, ar.energy - dt * 1.1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#2dd4bf", bg: "rgba(10, 24, 26, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.lineCap = "round";
      for (const ar of st.arrows) {
        ctx.save();
        ctx.translate(ar.x, ar.y);
        ctx.rotate(ar.angle);
        const len = 10 + ar.energy * 5;
        ctx.strokeStyle = ar.energy > 0.2 ? "#5eead4" : "rgba(45, 212, 191, 0.65)";
        ctx.lineWidth = 2 + ar.energy * 1.4;
        ctx.beginPath();
        ctx.moveTo(-len * 0.6, 0);
        ctx.lineTo(len * 0.7, 0);
        ctx.lineTo(len * 0.25, -4);
        ctx.moveTo(len * 0.7, 0);
        ctx.lineTo(len * 0.25, 4);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 7. PERCUSSIONS ZERO-G (inspiré de spawn/jeux/minigame8/zerog_percussion)
  // =========================================================================
  D.toys.zerog_drums = {
    create(zone, rng) {
      const pads = [];
      const padCount = 7;
      for (let i = 0; i < padCount; i++) {
        pads.push({
          a0: (i / padCount) * Math.PI * 2,
          a1: ((i + 1) / padCount) * Math.PI * 2,
          hue: (i / padCount) * 320,
          flash: 0,
        });
      }
      const balls = [];
      for (let i = 0; i < 4; i++) {
        const a = rng() * Math.PI * 2;
        balls.push({
          x: Math.cos(a) * 30,
          y: Math.sin(a) * 30,
          vx: (rng() - 0.5) * 140,
          vy: (rng() - 0.5) * 140,
          r: 8,
          hue: i * 85,
        });
      }
      return { pads, balls };
    },
    onDown(zone, st, lx, ly) {
      // Lance une nouvelle bille ou pousse les billes proches
      if (st.balls.length < 9) {
        const a = Math.atan2(-ly, -lx) + (Math.random() - 0.5) * 0.9;
        st.balls.push({
          x: lx,
          y: ly,
          vx: Math.cos(a) * 170,
          vy: Math.sin(a) * 170,
          r: 7 + Math.random() * 3,
          hue: Math.random() * 360,
        });
      } else {
        st.balls.shift();
        st.balls.push({
          x: lx,
          y: ly,
          vx: (Math.random() - 0.5) * 240,
          vy: (Math.random() - 0.5) * 240,
          r: 8,
          hue: Math.random() * 360,
        });
      }
      if (D.audio) D.audio.playNote(Math.random(), "triangle", 0.08);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      for (const b of st.balls) {
        const d = Math.hypot(b.x - lx, b.y - ly);
        if (d < 48) {
          b.vx += vx * 0.25;
          b.vy += vy * 0.25;
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const lim = zone.radius - 14;
      for (const p of st.pads) {
        if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 3.5);
      }
      for (const b of st.balls) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        const spd = Math.hypot(b.vx, b.vy);
        if (spd > 280) {
          b.vx = (b.vx / spd) * 280;
          b.vy = (b.vy / spd) * 280;
        }
        const d = Math.hypot(b.x, b.y);
        if (d + b.r > lim && d > 0.001) {
          const nx = b.x / d;
          const ny = b.y / d;
          b.x = nx * (lim - b.r);
          b.y = ny * (lim - b.r);
          const dot = b.vx * nx + b.vy * ny;
          b.vx -= 2 * dot * nx;
          b.vy -= 2 * dot * ny;
          let ang = Math.atan2(ny, nx);
          if (ang < 0) ang += Math.PI * 2;
          const idx = Math.floor((ang / (Math.PI * 2)) * st.pads.length) % st.pads.length;
          st.pads[idx].flash = 1;
          if (zone.isVisible && zone.isNearAlien && D.audio) {
            D.audio.playNote(idx / st.pads.length, "triangle", 0.055);
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#f472b6", bg: "rgba(24, 12, 24, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      const rArc = zone.radius - 8;
      for (const p of st.pads) {
        ctx.strokeStyle = `hsl(${p.hue}, 90%, ${55 + p.flash * 35}%)`;
        ctx.lineWidth = 6 + p.flash * 5;
        ctx.beginPath();
        ctx.arc(0, 0, rArc, p.a0 + 0.06, p.a1 - 0.06);
        ctx.stroke();
      }

      for (const b of st.balls) {
        ctx.fillStyle = `hsl(${b.hue}, 95%, 68%)`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.beginPath();
        ctx.arc(b.x - 2, b.y - 2, b.r * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 8. RUBAN MUSICAL (inspiré de spawn/jeux/minigame9/drawsound_ribbon.html)
  // =========================================================================
  D.toys.drawsound_ribbon = {
    create() {
      return { strokes: [], current: null, noteCooldown: 0 };
    },
    onDown(zone, st, lx, ly) {
      const s = { hue: (Math.atan2(ly, lx) * 180 / Math.PI + 360) % 360, pts: [{ x: lx, y: ly, life: 1.0 }] };
      st.strokes.push(s);
      if (st.strokes.length > 8) st.strokes.shift();
      st.current = s;
      const normY = U.clamp((ly + zone.radius) / (zone.radius * 2), 0, 1);
      if (D.audio) D.audio.playNote(normY, "sine", 0.09);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed || !st.current) return;
      const pts = st.current.pts;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(lx - last.x, ly - last.y) > 7) {
        pts.push({ x: lx, y: ly, life: 1.0 });
        if (pts.length > 48) pts.shift();
        if (st.noteCooldown <= 0 && D.audio) {
          const normY = U.clamp((ly + zone.radius) / (zone.radius * 2), 0, 1);
          D.audio.playNote(normY, "sine", 0.075);
          st.noteCooldown = 0.09;
        }
      }
    },
    onUp(zone, st) {
      st.current = null;
    },
    update(zone, st, dt) {
      if (st.noteCooldown > 0) st.noteCooldown -= dt;
      for (let i = st.strokes.length - 1; i >= 0; i--) {
        const s = st.strokes[i];
        let anyAlive = false;
        for (const p of s.pts) {
          p.life -= dt * 0.32;
          if (p.life > 0) anyAlive = true;
        }
        if (!anyAlive) st.strokes.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#a78bfa", bg: "rgba(18, 14, 30, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Portée musicale subtile
      ctx.strokeStyle = "rgba(167, 139, 250, 0.16)";
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-zone.radius, i * 24);
        ctx.lineTo(zone.radius, i * 24);
        ctx.stroke();
      }

      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const s of st.strokes) {
        for (let i = 1; i < s.pts.length; i++) {
          const a = s.pts[i - 1];
          const b = s.pts[i];
          const life = Math.max(0, b.life);
          if (life <= 0) continue;
          ctx.strokeStyle = `hsla(${(s.hue + i * 5) % 360}, 92%, 70%, ${life.toFixed(2)})`;
          ctx.lineWidth = 2 + life * 8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 9. FONTAINE D'ARTIFICE (inspiré de spawn/jeux/minigame9/hanabi_fountain)
  // =========================================================================
  function spawnBurst(st, x, y, count) {
    const baseHue = Math.random() * 360;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const spd = 45 + Math.random() * 115;
      st.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        hue: (baseHue + Math.random() * 40) % 360,
        r: 2.2 + Math.random() * 2.4,
        life: 0.7 + Math.random() * 0.5,
        maxLife: 1.1,
      });
    }
    if (st.particles.length > 140) st.particles.splice(0, st.particles.length - 140);
  }

  D.toys.hanabi_fountain = {
    create() {
      return { particles: [], holding: false, hx: 0, hy: 0, sprayTimer: 0 };
    },
    onDown(zone, st, lx, ly) {
      st.holding = true;
      st.hx = lx;
      st.hy = ly;
      spawnBurst(st, lx, ly, 24);
      if (D.audio) D.audio.playBoom();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.hx = lx;
      st.hy = ly;
      st.holding = pressed;
    },
    onUp(zone, st) {
      st.holding = false;
    },
    update(zone, st, dt) {
      if (st.holding) {
        st.sprayTimer -= dt;
        if (st.sprayTimer <= 0) {
          st.sprayTimer = 0.08;
          spawnBurst(st, st.hx, st.hy, 8);
          if (D.audio) D.audio.playSpark();
        }
      }
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        p.vy += 120 * dt;
        p.vx *= Math.exp(-1.5 * dt);
        p.vy *= Math.exp(-1.5 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) st.particles.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fb7185", bg: "rgba(18, 10, 20, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Petit lanceur central
      ctx.fillStyle = "#475569";
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fb7185";
      ctx.lineWidth = 2;
      ctx.stroke();

      for (const p of st.particles) {
        const a = U.clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = `hsla(${p.hue}, 95%, 68%, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.4 + a * 0.8), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 10. CONFETTIS 3D (inspiré de spawn/jeux/minigame9/kamikire_confetti.html)
  // =========================================================================
  D.toys.confetti_blower = {
    create(zone, rng) {
      const bits = [];
      for (let i = 0; i < 46; i++) {
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * (zone.radius * 0.78);
        bits.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: 0,
          vy: 0,
          rot: rng() * Math.PI * 2,
          vrot: (rng() - 0.5) * 4,
          tilt: rng() * Math.PI * 2,
          vtilt: 2 + rng() * 5,
          w: 7 + rng() * 6,
          h: 5 + rng() * 5,
          hue: rng() * 360,
        });
      }
      return { bits };
    },
    onDown(zone, st, lx, ly) {
      for (const b of st.bits) {
        const dx = b.x - lx;
        const dy = b.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 110) {
          const push = (1 - d / 110) * 240;
          b.vx += (dx / d) * push;
          b.vy += (dy / d) * push;
          b.vrot += (Math.random() - 0.5) * 18;
          b.vtilt += 10;
        }
      }
      if (D.audio) D.audio.playPop(620);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const mult = pressed ? 0.45 : 0.16;
      for (const b of st.bits) {
        const d = Math.hypot(b.x - lx, b.y - ly);
        if (d < 78) {
          const k = 1 - d / 78;
          b.vx += vx * mult * k;
          b.vy += vy * mult * k;
          b.vrot += (Math.random() - 0.5) * 10 * k;
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const lim = zone.radius - 12;
      for (const b of st.bits) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.exp(-2.6 * dt);
        b.vy *= Math.exp(-2.6 * dt);
        b.rot += b.vrot * dt;
        b.vrot *= Math.exp(-2.2 * dt);
        b.tilt += b.vtilt * dt;
        b.vtilt = U.lerp(b.vtilt, 1.5, dt * 1.5);
        const d = Math.hypot(b.x, b.y);
        if (d > lim && d > 0.001) {
          const nx = b.x / d;
          const ny = b.y / d;
          b.x = nx * lim;
          b.y = ny * lim;
          const dot = b.vx * nx + b.vy * ny;
          if (dot > 0) {
            b.vx -= 1.6 * dot * nx;
            b.vy -= 1.6 * dot * ny;
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fbbf24", bg: "rgba(24, 20, 18, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      for (const b of st.bits) {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        const flip = Math.cos(b.tilt);
        ctx.scale(1, Math.max(0.18, Math.abs(flip)));
        ctx.fillStyle = flip >= 0 ? `hsl(${b.hue}, 92%, 62%)` : "#f8fafc";
        ctx.fillRect(-b.w * 0.5, -b.h * 0.5, b.w, b.h);
        ctx.restore();
      }
      ctx.restore();
    },
  };
})();
