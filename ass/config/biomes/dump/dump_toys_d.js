// Jouets interactifs 16 à 20 du biome La Décharge :
// 16. pyro_fuse (Cordon de Pétards)
// 17. ik_tentacle (Bras Robotiques IK)
// 18. boids_pond (Bassin de Têtards)
// 19. rutherford_beam (Déflecteur Laser / Particules)
// 20. pixel_pinball (Mini Pachinko Musical)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 16. CORDON DE PÉTARDS (inspiré de minigame14_trempette/pyro_fuse_chain)
  // =========================================================================
  D.toys.pyro_fuse = {
    create() {
      return { chains: [], current: null, blasts: [] };
    },
    onDown(zone, st, lx, ly) {
      const c = { nodes: [{ x: lx, y: ly }], lit: false, burnIdx: 0, timer: 0 };
      st.current = c;
      st.chains.push(c);
      if (st.chains.length > 5) st.chains.shift();
      if (D.audio) D.audio.playSpark();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed || !st.current) return;
      const nodes = st.current.nodes;
      const last = nodes[nodes.length - 1];
      if (!last || Math.hypot(lx - last.x, ly - last.y) > 16) {
        if (nodes.length < 28) nodes.push({ x: lx, y: ly });
      }
    },
    onUp(zone, st) {
      if (st.current) {
        st.current.lit = true;
        st.current.timer = 0.06;
        st.current = null;
      }
    },
    update(zone, st, dt) {
      for (let i = st.chains.length - 1; i >= 0; i--) {
        const c = st.chains[i];
        if (!c.lit) continue;
        c.timer -= dt;
        if (c.timer <= 0) {
          const n = c.nodes[c.burnIdx];
          if (n) {
            st.blasts.push({ x: n.x, y: n.y, r: 6, life: 0.42, hue: 10 + Math.random() * 45 });
            if (D.audio) D.audio.playBoom();
          }
          c.burnIdx++;
          c.timer = 0.085;
          if (c.burnIdx >= c.nodes.length) {
            st.chains.splice(i, 1);
          }
        }
      }
      for (let i = st.blasts.length - 1; i >= 0; i--) {
        const b = st.blasts[i];
        b.r += dt * 78;
        b.life -= dt;
        if (b.life <= 0) st.blasts.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#ef4444", bg: "rgba(26, 12, 14, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      for (const c of st.chains) {
        const start = c.burnIdx;
        if (start < c.nodes.length - 1) {
          ctx.strokeStyle = "#fde68a";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(c.nodes[start].x, c.nodes[start].y);
          for (let k = start + 1; k < c.nodes.length; k++) {
            ctx.lineTo(c.nodes[k].x, c.nodes[k].y);
          }
          ctx.stroke();
        }
        for (let k = start; k < c.nodes.length; k++) {
          const n = c.nodes[k];
          ctx.fillStyle = k === start && c.lit ? "#fef08a" : "#ef4444";
          ctx.beginPath();
          ctx.arc(n.x, n.y, k === start && c.lit ? 7 : 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (const b of st.blasts) {
        const a = U.clamp(b.life * 2.4, 0, 1);
        ctx.fillStyle = `hsla(${b.hue}, 96%, 62%, ${(a * 0.45).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `hsla(${b.hue + 20}, 98%, 78%, ${a.toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 17. BRAS ROBOTIQUES IK (inspiré de minigame10/ik_seal_tentacles)
  // =========================================================================
  function solveIK(segs, tx, ty, baseX, baseY) {
    // Passe avant : tire vers la cible
    let cx = tx;
    let cy = ty;
    for (let i = segs.length - 1; i >= 0; i--) {
      const s = segs[i];
      const a = Math.atan2(cy - s.y, cx - s.x);
      s.angle = a;
      s.x = cx - Math.cos(a) * s.len;
      s.y = cy - Math.sin(a) * s.len;
      cx = s.x;
      cy = s.y;
    }
    // Passe arrière : réancre à la base
    let bx = baseX;
    let by = baseY;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      s.x = bx;
      s.y = by;
      bx = s.x + Math.cos(s.angle) * s.len;
      by = s.y + Math.sin(s.angle) * s.len;
    }
    return { tipX: bx, tipY: by };
  }

  D.toys.ik_tentacle = {
    create(zone) {
      const arms = [];
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + Math.PI * 0.5;
        const bx = Math.cos(a) * (zone.radius * 0.85);
        const by = Math.sin(a) * (zone.radius * 0.85);
        const segs = [];
        for (let i = 0; i < 4; i++) {
          segs.push({ x: bx, y: by, angle: a + Math.PI, len: 24 });
        }
        arms.push({ bx, by, segs, hue: 200 + k * 40 });
      }
      return {
        arms,
        tx: 0,
        ty: 0,
        hasTarget: false,
        ball: { x: 0, y: -18, vx: 65, vy: -45, r: 12 },
      };
    },
    onDown(zone, st, lx, ly) {
      st.hasTarget = true;
      st.tx = lx;
      st.ty = ly;
      st.ball.vx += (lx - st.ball.x) * 2.2;
      st.ball.vy += (ly - st.ball.y) * 2.2 - 80;
      if (D.audio) D.audio.playBoing();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.tx = lx;
      st.ty = ly;
      st.hasTarget = pressed || Math.hypot(lx, ly) < zone.radius * 0.9;
    },
    onUp(zone, st) {
      st.hasTarget = false;
    },
    update(zone, st, dt) {
      const b = st.ball;
      b.vy += 170 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const lim = zone.radius - b.r - 4;
      const d = Math.hypot(b.x, b.y);
      if (d > lim && d > 0.001) {
        const nx = b.x / d;
        const ny = b.y / d;
        b.x = nx * lim;
        b.y = ny * lim;
        const dot = b.vx * nx + b.vy * ny;
        b.vx -= 1.85 * dot * nx;
        b.vy -= 1.85 * dot * ny;
      }

      const goalX = st.hasTarget ? st.tx : b.x;
      const goalY = st.hasTarget ? st.ty : b.y;
      for (const arm of st.arms) {
        const tip = solveIK(arm.segs, goalX, goalY, arm.bx, arm.by);
        const db = Math.hypot(b.x - tip.tipX, b.y - tip.tipY);
        if (db < b.r + 10 && db > 0.01) {
          const nx = (b.x - tip.tipX) / db;
          const ny = (b.y - tip.tipY) / db;
          b.vx = nx * 165;
          b.vy = ny * 165 - 60;
          if (zone.isVisible && zone.isNearAlien && D.audio) D.audio.playPop(500);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#60a5fa", bg: "rgba(12, 18, 32, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      for (const arm of st.arms) {
        ctx.lineCap = "round";
        for (let i = 0; i < arm.segs.length; i++) {
          const s = arm.segs[i];
          const ex = s.x + Math.cos(s.angle) * s.len;
          const ey = s.y + Math.sin(s.angle) * s.len;
          ctx.strokeStyle = `hsl(${arm.hue}, 85%, ${55 + i * 7}%)`;
          ctx.lineWidth = 8 - i * 1.4;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.fillStyle = "#e2e8f0";
          ctx.beginPath();
          ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Balle de jonglage lumineuse
      const b = st.ball;
      ctx.fillStyle = "#f472b6";
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fbcfe8";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    },
  };

  // =========================================================================
  // 18. BASSIN DE TÊTARDS / BOIDS (inspiré de aquarium_tadpole_pond & boids_shark_tank)
  // =========================================================================
  D.toys.boids_pond = {
    create(zone, rng) {
      const fish = [];
      for (let i = 0; i < 22; i++) {
        const a = rng() * Math.PI * 2;
        const rad = rng() * (zone.radius * 0.7);
        fish.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: Math.cos(a + 1.5) * 65,
          vy: Math.sin(a + 1.5) * 65,
          hue: 175 + rng() * 55,
          phase: rng() * Math.PI * 2,
        });
      }
      return { fish, ripples: [], mx: 0, my: 0, active: false };
    },
    onDown(zone, st, lx, ly) {
      st.active = true;
      st.mx = lx;
      st.my = ly;
      st.ripples.push({ x: lx, y: ly, r: 4, life: 0.85 });
      // Effraye légèrement les têtards très proches puis les attire
      for (const f of st.fish) {
        const dx = f.x - lx;
        const dy = f.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 70) {
          f.vx += (dx / d) * 140;
          f.vy += (dy / d) * 140;
        }
      }
      if (D.audio) D.audio.playPop(540);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.mx = lx;
      st.my = ly;
      st.active = pressed;
      if (pressed && Math.random() < 0.25) {
        st.ripples.push({ x: lx, y: ly, r: 3, life: 0.6 });
      }
    },
    onUp(zone, st) {
      st.active = false;
    },
    update(zone, st, dt) {
      const lim = zone.radius - 14;
      for (let i = 0; i < st.fish.length; i++) {
        const f = st.fish[i];
        let ax = 0, ay = 0, cx = 0, cy = 0, vxAvg = 0, vyAvg = 0, n = 0;
        for (let j = 0; j < st.fish.length; j++) {
          if (i === j) continue;
          const o = st.fish[j];
          const dx = o.x - f.x;
          const dy = o.y - f.y;
          const d = Math.hypot(dx, dy);
          if (d < 46 && d > 0.01) {
            cx += o.x; cy += o.y;
            vxAvg += o.vx; vyAvg += o.vy;
            n++;
            if (d < 16) {
              ax -= (dx / d) * 160;
              ay -= (dy / d) * 160;
            }
          }
        }
        if (n > 0) {
          ax += ((cx / n) - f.x) * 1.1 + ((vxAvg / n) - f.vx) * 1.4;
          ay += ((cy / n) - f.y) * 1.1 + ((vyAvg / n) - f.vy) * 1.4;
        }
        if (st.active) {
          ax += (st.mx - f.x) * 3.4;
          ay += (st.my - f.y) * 3.4;
        }
        const d = Math.hypot(f.x, f.y);
        if (d > lim - 18) {
          ax -= (f.x / (d || 1)) * 220;
          ay -= (f.y / (d || 1)) * 220;
        }
        f.vx += ax * dt;
        f.vy += ay * dt;
        const spd = Math.hypot(f.vx, f.vy) || 1;
        const clamped = U.clamp(spd, 45, 135);
        f.vx = (f.vx / spd) * clamped;
        f.vy = (f.vy / spd) * clamped;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
      }
      for (let i = st.ripples.length - 1; i >= 0; i--) {
        st.ripples[i].r += dt * 52;
        st.ripples[i].life -= dt;
        if (st.ripples[i].life <= 0) st.ripples.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#22d3ee", bg: "rgba(8, 24, 34, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      for (const r of st.ripples) {
        ctx.strokeStyle = `rgba(103, 232, 249, ${(r.life * 0.8).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const f of st.fish) {
        const ang = Math.atan2(f.vy, f.vx);
        const wag = Math.sin(timeSec * 14 + f.phase) * 0.45;
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(ang);
        ctx.strokeStyle = `hsl(${f.hue}, 92%, 72%)`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-7, wag * 8, -12, -wag * 6);
        ctx.stroke();
        ctx.fillStyle = `hsl(${f.hue}, 95%, 68%)`;
        ctx.beginPath();
        ctx.ellipse(0, 0, 5, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 19. DÉFLECTEUR PARTICULES RUTHERFORD (inspiré de minigame8/rutherford_beam)
  // =========================================================================
  D.toys.rutherford_beam = {
    create() {
      return { cx: 12, cy: 0, charge: 1, particles: [], emitTimer: 0 };
    },
    onDown(zone, st, lx, ly) {
      // Un tap près du noyau inverse sa polarité (+ répulsion / - attraction)
      if (Math.hypot(lx - st.cx, ly - st.cy) < 26) {
        st.charge *= -1;
      } else {
        st.cx = U.clamp(lx, -zone.radius * 0.7, zone.radius * 0.7);
        st.cy = U.clamp(ly, -zone.radius * 0.7, zone.radius * 0.7);
      }
      if (D.audio) D.audio.playNote(st.charge > 0 ? 0.2 : 0.75, "sine", 0.07);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed) {
        st.cx = U.clamp(lx, -zone.radius * 0.72, zone.radius * 0.72);
        st.cy = U.clamp(ly, -zone.radius * 0.72, zone.radius * 0.72);
      }
    },
    onUp() {},
    update(zone, st, dt) {
      st.emitTimer -= dt;
      if (st.emitTimer <= 0 && st.particles.length < 48) {
        st.emitTimer = 0.055;
        st.particles.push({
          x: -zone.radius + 14,
          y: (Math.random() - 0.5) * 90,
          vx: 155,
          vy: 0,
          trail: [],
          hue: st.charge > 0 ? 295 : 190,
        });
      }
      for (let i = st.particles.length - 1; i >= 0; i--) {
        const p = st.particles[i];
        const dx = p.x - st.cx;
        const dy = p.y - st.cy;
        const dSq = dx * dx + dy * dy + 220;
        const d = Math.sqrt(dSq);
        const f = (st.charge * 150000) / dSq;
        p.vx += (dx / d) * f * dt;
        p.vy += (dy / d) * f * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.trail.push([p.x, p.y]);
        if (p.trail.length > 10) p.trail.shift();
        if (Math.hypot(p.x, p.y) > zone.radius + 8) {
          st.particles.splice(i, 1);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#e879f9", bg: "rgba(20, 10, 26, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Particules alpha et traînées courbées
      for (const p of st.particles) {
        if (p.trail.length > 1) {
          ctx.strokeStyle = `hsla(${p.hue}, 95%, 70%, 0.65)`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.trail[0][0], p.trail[0][1]);
          for (let k = 1; k < p.trail.length; k++) ctx.lineTo(p.trail[k][0], p.trail[k][1]);
          ctx.stroke();
        }
        ctx.fillStyle = "#fdf4ff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Noyau magnétique déplaçable
      const coreCol = st.charge > 0 ? "#e879f9" : "#38bdf8";
      const g = ctx.createRadialGradient(st.cx, st.cy, 4, st.cx, st.cy, 30);
      g.addColorStop(0, coreCol);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(st.cx, st.cy, 30, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = coreCol;
      ctx.beginPath();
      ctx.arc(st.cx, st.cy, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#0f172a";
      ctx.font = "bold 14px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.charge > 0 ? "+" : "−", st.cx, st.cy + 0.5);
      ctx.restore();
    },
  };

  // =========================================================================
  // 20. MINI PACHINKO MUSICAL (inspiré de corinth_pinball & pachinko_gear_pinball)
  // =========================================================================
  D.toys.pixel_pinball = {
    create(zone) {
      const pegs = [];
      const rows = [
        { y: -44, xs: [-36, 0, 36] },
        { y: -6,  xs: [-56, -18, 18, 56] },
        { y: 32,  xs: [-36, 0, 36] },
        { y: 66,  xs: [-50, -16, 16, 50] },
      ];
      let idx = 0;
      for (const row of rows) {
        for (const x of row.xs) {
          pegs.push({ x, y: row.y, r: 7, flash: 0, note: (idx++ % 10) / 10 });
        }
      }
      return { pegs, balls: [], gearAngle: 0 };
    },
    onDown(zone, st, lx, ly) {
      if (st.balls.length > 10) st.balls.shift();
      st.balls.push({
        x: U.clamp(lx, -70, 70),
        y: Math.min(ly, -55),
        vx: (Math.random() - 0.5) * 45,
        vy: 15,
        r: 6.5,
        hue: Math.random() * 360,
      });
      if (D.audio) D.audio.playPop(560);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      for (const b of st.balls) {
        if (Math.hypot(b.x - lx, b.y - ly) < 34) {
          b.vx += vx * 0.2;
          b.vy += vy * 0.2;
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      st.gearAngle += dt * 1.8;
      for (const p of st.pegs) {
        if (p.flash > 0) p.flash = Math.max(0, p.flash - dt * 4);
      }
      const lim = zone.radius - 8;
      for (let i = st.balls.length - 1; i >= 0; i--) {
        const b = st.balls[i];
        b.vy += 260 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        for (const p of st.pegs) {
          const dx = b.x - p.x;
          const dy = b.y - p.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const minD = b.r + p.r;
          if (d < minD) {
            const nx = dx / d;
            const ny = dy / d;
            b.x = p.x + nx * minD;
            b.y = p.y + ny * minD;
            const dot = b.vx * nx + b.vy * ny;
            b.vx = (b.vx - 1.75 * dot * nx) + (Math.random() - 0.5) * 20;
            b.vy = (b.vy - 1.75 * dot * ny);
            p.flash = 1;
            if (zone.isVisible && zone.isNearAlien && D.audio) {
              D.audio.playNote(p.note, "triangle", 0.055);
            }
          }
        }

        const rad = Math.hypot(b.x, b.y);
        if (rad + b.r > lim) {
          if (b.y > zone.radius * 0.65) {
            // Re-lancement en haut pour boucle fun !
            b.y = -zone.radius * 0.72;
            b.x = (Math.random() - 0.5) * 65;
            b.vx = (Math.random() - 0.5) * 40;
            b.vy = 20;
          } else {
            const nx = b.x / (rad || 1);
            const ny = b.y / (rad || 1);
            b.x = nx * (lim - b.r);
            b.y = ny * (lim - b.r);
            const dot = b.vx * nx + b.vy * ny;
            b.vx -= 1.6 * dot * nx;
            b.vy -= 1.6 * dot * ny;
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fb923c", bg: "rgba(24, 16, 14, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      for (const p of st.pegs) {
        ctx.fillStyle = p.flash > 0.1 ? "#fef08a" : "#fb923c";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + p.flash * 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fff7ed";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      for (const b of st.balls) {
        ctx.fillStyle = `hsl(${b.hue}, 92%, 68%)`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(b.x - 2, b.y - 2, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };
})();
