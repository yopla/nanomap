// Jouets interactifs 21 à 25 du biome La Décharge :
// 21. window_raindrops (Gouttes sur Vitre)
// 22. sakura_bonsai (Bonsaï Sakura)
// 23. tornado_funnel (Œil de la Tornade)
// 24. ant_pheromones (Colonie Phéromones)
// 25. kelp_currents (Forêt d'Algues)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 21. GOUTTES SUR VITRE (inspiré de spawn/jeux/minigame9/window_raindrops.html)
  // =========================================================================
  D.toys.window_raindrops = {
    create(zone, rng) {
      const drops = [];
      const rad = zone.radius * 0.85;
      for (let i = 0; i < 36; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.sqrt(rng()) * rad;
        drops.push({
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          r: 2.2 + rng() * 5.2,
          vy: 0,
          trail: [],
        });
      }
      const bokeh = [];
      for (let i = 0; i < 8; i++) {
        bokeh.push({
          x: (rng() - 0.5) * zone.radius * 1.4,
          y: (rng() - 0.5) * zone.radius * 1.4,
          r: 14 + rng() * 22,
          hue: 190 + rng() * 140,
        });
      }
      return { drops, wipes: [], bokeh, spawnTimer: 0 };
    },
    onDown(zone, st, lx, ly) {
      st.wipes.push({ x: lx, y: ly, r: 16, life: 3.5 });
      if (st.wipes.length > 60) st.wipes.shift();
      for (let i = 0; i < 3; i++) {
        if (st.drops.length >= 64) break;
        const ang = Math.random() * Math.PI * 2;
        const dist = Math.random() * 16;
        st.drops.push({
          x: lx + Math.cos(ang) * dist,
          y: ly + Math.sin(ang) * dist,
          r: 3.5 + Math.random() * 4.5,
          vy: 0,
          trail: [],
        });
      }
      if (D.audio) D.audio.playPop(520 + Math.random() * 220);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed) {
        st.wipes.push({ x: lx, y: ly, r: 18, life: 3.5 });
        if (st.wipes.length > 60) st.wipes.shift();
      }
      const reach = pressed ? 46 : 30;
      const pushScale = pressed ? 0.14 : 0.05;
      for (const dr of st.drops) {
        const dx = dr.x - lx;
        const dy = dr.y - ly;
        const d = Math.hypot(dx, dy);
        if (d < reach) {
          const factor = (1 - d / reach) * pushScale;
          dr.x += vx * factor * 0.12 - dx * (pressed ? 0.06 : 0.02);
          dr.y += vy * factor * 0.12 - dy * (pressed ? 0.06 : 0.02);
          if (pressed && dr.r >= 5.5) {
            dr.vy = Math.max(dr.vy, 18);
          }
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 6;

      st.spawnTimer += step;
      if (st.spawnTimer >= 0.42 && st.drops.length < 48) {
        st.spawnTimer = 0;
        const a = Math.random() * Math.PI * 2;
        const d = Math.sqrt(Math.random()) * (maxR * 0.85);
        st.drops.push({
          x: Math.cos(a) * d,
          y: Math.sin(a) * d,
          r: 2.0 + Math.random() * 3.0,
          vy: 0,
          trail: [],
        });
      }

      for (let i = st.wipes.length - 1; i >= 0; i--) {
        st.wipes[i].life -= step;
        if (st.wipes[i].life <= 0) st.wipes.splice(i, 1);
      }

      for (let i = st.drops.length - 1; i >= 0; i--) {
        const dr = st.drops[i];
        if (dr.r >= 5.5) {
          dr.vy = Math.min(115, dr.vy + (dr.r * 5.2) * step);
          dr.y += dr.vy * step;
          if (dr.trail.length === 0 || Math.hypot(dr.x - dr.trail[dr.trail.length - 1].x, dr.y - dr.trail[dr.trail.length - 1].y) > 5) {
            dr.trail.push({ x: dr.x, y: dr.y, life: 1.4 });
            if (dr.trail.length > 14) dr.trail.shift();
          }
        } else {
          dr.vy = 0;
        }
        for (let k = dr.trail.length - 1; k >= 0; k--) {
          dr.trail[k].life -= step;
          if (dr.trail[k].life <= 0) dr.trail.splice(k, 1);
        }
        if (Math.hypot(dr.x, dr.y) > maxR + 6) {
          dr.y = -maxR * 0.85;
          dr.x = (Math.random() - 0.5) * maxR * 1.2;
          dr.r = 2.4 + Math.random() * 2.8;
          dr.vy = 0;
          dr.trail.length = 0;
        }
      }

      // Coalescence
      for (let i = 0; i < st.drops.length; i++) {
        const a = st.drops[i];
        if (!a) continue;
        for (let j = i + 1; j < st.drops.length; j++) {
          const b = st.drops[j];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          if (d < (a.r + b.r) * 0.85) {
            const area = a.r * a.r + b.r * b.r;
            a.r = Math.min(14, Math.sqrt(area));
            a.x = (a.x * a.r + b.x * b.r) / Math.max(0.001, a.r + b.r);
            a.y = (a.y * a.r + b.y * b.r) / Math.max(0.001, a.r + b.r);
            a.vy = Math.max(a.vy, b.vy);
            st.drops.splice(j, 1);
            j--;
            if (D.audio && a.r > 6.5) D.audio.playPop(700 - a.r * 28);
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#38bdf8", bg: "rgba(10, 20, 34, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Lumières bokeh nocturnes derrière la vitre
      for (const b of st.bokeh) {
        const g = ctx.createRadialGradient(b.x, b.y, 2, b.x, b.y, b.r);
        g.addColorStop(0, `hsla(${b.hue}, 85%, 65%, 0.28)`);
        g.addColorStop(1, `hsla(${b.hue}, 85%, 65%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Voile de buée légère
      ctx.fillStyle = "rgba(186, 230, 253, 0.08)";
      ctx.fillRect(-zone.radius, -zone.radius, zone.radius * 2, zone.radius * 2);

      // Traces essuyage
      for (const w of st.wipes) {
        const a = U.clamp(w.life / 3.5, 0, 1);
        ctx.fillStyle = `rgba(12, 26, 44, ${(a * 0.42).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Traînées humides des grosses gouttes
      ctx.lineCap = "round";
      for (const dr of st.drops) {
        if (dr.trail.length > 1) {
          for (let i = 1; i < dr.trail.length; i++) {
            const p0 = dr.trail[i - 1];
            const p1 = dr.trail[i];
            const a = U.clamp(p1.life / 1.4, 0, 1) * 0.42;
            ctx.strokeStyle = `rgba(125, 211, 252, ${a.toFixed(2)})`;
            ctx.lineWidth = Math.max(1.2, dr.r * 0.45);
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(p1.x, p1.y);
            ctx.stroke();
          }
        }
      }

      // Gouttes translucides avec reflet spéculaire
      for (const dr of st.drops) {
        ctx.fillStyle = "rgba(14, 165, 233, 0.25)";
        ctx.strokeStyle = "rgba(186, 230, 253, 0.78)";
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.arc(dr.x, dr.y, dr.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(dr.x - dr.r * 0.3, dr.y - dr.r * 0.3, Math.max(0.9, dr.r * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 22. BONSAÏ SAKURA (inspiré de spawn/jeux/minigame9/sakura_bonsai.html)
  // =========================================================================
  D.toys.sakura_bonsai = {
    create(zone, rng) {
      const branches = [];
      const stack = [{
        parentIdx: -1,
        baseX: 0,
        baseY: zone.radius * 0.64,
        len: 46,
        angle: -Math.PI * 0.5 + (rng() - 0.5) * 0.2,
        depth: 0,
        thick: 9,
      }];
      while (stack.length > 0) {
        const cur = stack.pop();
        const idx = branches.length;
        const ex = cur.baseX + Math.cos(cur.angle) * cur.len;
        const ey = cur.baseY + Math.sin(cur.angle) * cur.len;
        const blossoms = [];
        if (cur.depth >= 2) {
          const count = 3 + Math.floor(rng() * 3);
          for (let i = 0; i < count; i++) {
            blossoms.push({
              u: 0.35 + rng() * 0.65,
              ox: (rng() - 0.5) * 18,
              oy: (rng() - 0.5) * 14,
              size: 4.5 + rng() * 4.5,
              bloom: 0.75 + rng() * 0.25,
              hue: 332 + (rng() - 0.5) * 18,
            });
          }
        }
        branches.push({
          parentIdx: cur.parentIdx,
          baseX: cur.baseX,
          baseY: cur.baseY,
          x0: cur.baseX,
          y0: cur.baseY,
          x1: ex,
          y1: ey,
          len: cur.len,
          baseAngle: cur.angle,
          sway: 0,
          vSway: 0,
          depth: cur.depth,
          thick: cur.thick,
          blossoms,
        });
        if (cur.depth < 3) {
          const spread = 0.44 + rng() * 0.18;
          const nLen = cur.len * (0.72 + rng() * 0.08);
          stack.push({
            parentIdx: idx,
            baseX: ex,
            baseY: ey,
            len: nLen,
            angle: cur.angle - spread + (rng() - 0.5) * 0.14,
            depth: cur.depth + 1,
            thick: Math.max(2, cur.thick * 0.66),
          });
          stack.push({
            parentIdx: idx,
            baseX: ex,
            baseY: ey,
            len: nLen,
            angle: cur.angle + spread + (rng() - 0.5) * 0.14,
            depth: cur.depth + 1,
            thick: Math.max(2, cur.thick * 0.66),
          });
        }
      }
      return { branches, petals: [], wind: 0 };
    },
    onDown(zone, st, lx, ly) {
      let spawned = 0;
      for (const b of st.branches) {
        b.vSway += (lx >= 0 ? -1 : 1) * (1.2 + b.depth * 0.45);
        for (const bl of b.blossoms) {
          const bx = U.lerp(b.x0, b.x1, bl.u) + bl.ox;
          const by = U.lerp(b.y0, b.y1, bl.u) + bl.oy;
          if (Math.hypot(bx - lx, by - ly) < 75) {
            bl.bloom = 1.35;
            if (st.petals.length < 70 && spawned < 10) {
              st.petals.push({
                x: bx,
                y: by,
                vx: (Math.random() - 0.5) * 65,
                vy: -10 + Math.random() * 25,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 5,
                size: 3 + Math.random() * 2.5,
                life: 2.8 + Math.random() * 1.4,
              });
              spawned++;
            }
          }
        }
      }
      if (D.audio) D.audio.playPop(580);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const spd = Math.hypot(vx, vy);
      if (spd < 15) return;
      const force = U.clamp(vx * 0.0026, -2.5, 2.5);
      st.wind = U.clamp(st.wind + force * 0.4, -3, 3);
      for (const b of st.branches) {
        const mx = (b.x0 + b.x1) * 0.5;
        const my = (b.y0 + b.y1) * 0.5;
        if (Math.hypot(mx - lx, my - ly) < (pressed ? 95 : 65)) {
          b.vSway += force * (0.4 + b.depth * 0.28);
          if (b.blossoms.length > 0 && st.petals.length < 70 && Math.random() < (pressed ? 0.35 : 0.14)) {
            const bl = b.blossoms[Math.floor(Math.random() * b.blossoms.length)];
            st.petals.push({
              x: U.lerp(b.x0, b.x1, bl.u) + bl.ox,
              y: U.lerp(b.y0, b.y1, bl.u) + bl.oy,
              vx: vx * 0.16 + (Math.random() - 0.5) * 28,
              vy: vy * 0.08 + 12,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 6,
              size: 3 + Math.random() * 2.5,
              life: 2.6 + Math.random() * 1.4,
            });
          }
        }
      }
      if (pressed && spd > 180 && Math.random() < 0.12 && D.audio) {
        D.audio.playNote(U.clamp(1 - (ly + zone.radius) / (zone.radius * 2), 0, 1), "sine", 0.05);
      }
    },
    onUp() {},
    update(zone, st, dt, timeSec) {
      const step = Math.min(dt, 0.05);
      st.wind *= Math.exp(-2.8 * step);
      const ambientWind = Math.sin(timeSec * 1.4 + zone.seed) * 0.06;

      for (let i = 0; i < st.branches.length; i++) {
        const b = st.branches[i];
        if (b.parentIdx >= 0) {
          const p = st.branches[b.parentIdx];
          b.x0 = p.x1;
          b.y0 = p.y1;
        }
        const target = ambientWind * (1 + b.depth * 0.35) + st.wind * 0.08;
        const accel = (target - b.sway) * 28 - b.vSway * 4.6;
        b.vSway += accel * step;
        b.sway = U.clamp(b.sway + b.vSway * step, -0.55, 0.55);
        const ang = b.baseAngle + b.sway;
        b.x1 = b.x0 + Math.cos(ang) * b.len;
        b.y1 = b.y0 + Math.sin(ang) * b.len;

        for (const bl of b.blossoms) {
          if (bl.bloom > 1) {
            bl.bloom = Math.max(1, bl.bloom - step * 1.2);
          }
        }
      }

      for (let i = st.petals.length - 1; i >= 0; i--) {
        const p = st.petals[i];
        p.vx += (st.wind * 35 + Math.sin(timeSec * 4 + i) * 18) * step;
        p.vy += 26 * step;
        p.vx *= Math.exp(-1.5 * step);
        p.vy = Math.min(55, p.vy);
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.rot += p.vrot * step;
        p.life -= step;
        if (p.life <= 0 || p.y > zone.radius) {
          st.petals.splice(i, 1);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#f472b6", bg: "rgba(24, 14, 28, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Halo lune crépusculaire
      const moon = ctx.createRadialGradient(-36, -42, 4, -36, -42, 58);
      moon.addColorStop(0, "rgba(254, 240, 138, 0.32)");
      moon.addColorStop(1, "rgba(254, 240, 138, 0)");
      ctx.fillStyle = moon;
      ctx.beginPath();
      ctx.arc(-36, -42, 58, 0, Math.PI * 2);
      ctx.fill();

      // Pot céramique du bonsaï
      ctx.fillStyle = "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(-42, zone.radius * 0.62, 84, 22, 6);
      ctx.fill();
      ctx.stroke();

      // Branches
      ctx.lineCap = "round";
      for (const b of st.branches) {
        ctx.strokeStyle = b.depth === 0 ? "#4a2e22" : "#5c3a2a";
        ctx.lineWidth = b.thick;
        ctx.beginPath();
        ctx.moveTo(b.x0, b.y0);
        ctx.lineTo(b.x1, b.y1);
        ctx.stroke();
      }

      // Fleurs de cerisier
      for (const b of st.branches) {
        for (const bl of b.blossoms) {
          const bx = U.lerp(b.x0, b.x1, bl.u) + bl.ox;
          const by = U.lerp(b.y0, b.y1, bl.u) + bl.oy;
          const rad = bl.size * bl.bloom;
          ctx.fillStyle = `hsla(${bl.hue}, 92%, 78%, 0.84)`;
          ctx.beginPath();
          ctx.arc(bx, by, rad, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 241, 242, 0.72)";
          ctx.beginPath();
          ctx.arc(bx - rad * 0.2, by - rad * 0.2, rad * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Pétales flottants
      for (const p of st.petals) {
        const a = U.clamp(p.life / 0.8, 0, 1);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = `rgba(249, 168, 212, ${(a * 0.92).toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 23. ŒIL DE LA TORNADE (inspiré de spawn/jeux/minigame8/tornado_funnel.html)
  // =========================================================================
  D.toys.tornado_funnel = {
    create(zone, rng) {
      const debris = [];
      const colors = ["#94a3b8", "#38bdf8", "#f59e0b", "#e2e8f0"];
      for (let i = 0; i < 42; i++) {
        debris.push({
          h: rng(),
          angle: rng() * Math.PI * 2,
          radMul: 0.75 + rng() * 0.5,
          speed: 2.4 + rng() * 3.2,
          color: colors[i % colors.length],
          size: 1.8 + rng() * 2.6,
        });
      }
      return {
        tx: 0,
        ty: -zone.radius * 0.28,
        ex: 0,
        ey: -zone.radius * 0.28,
        spin: 1.0,
        pulse: 0,
        debris,
      };
    },
    onDown(zone, st, lx, ly) {
      st.tx = U.clamp(lx, -zone.radius * 0.65, zone.radius * 0.65);
      st.ty = U.clamp(ly, -zone.radius * 0.65, zone.radius * 0.45);
      st.pulse = 1.0;
      st.spin = Math.min(3.4, st.spin + 1.0);
      if (D.audio) D.audio.playBoing();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed) {
        st.tx = U.clamp(lx, -zone.radius * 0.65, zone.radius * 0.65);
        st.ty = U.clamp(ly, -zone.radius * 0.65, zone.radius * 0.45);
        const spd = Math.hypot(vx, vy);
        st.spin = Math.min(3.8, st.spin + spd * 0.002);
        if (spd > 240 && Math.random() < 0.14 && D.audio) D.audio.playSpark();
      } else {
        st.tx = U.lerp(st.tx, U.clamp(lx * 0.45, -50, 50), 0.15);
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      st.ex = U.lerp(st.ex, st.tx, U.clamp(step * 7, 0, 1));
      st.ey = U.lerp(st.ey, st.ty, U.clamp(step * 7, 0, 1));
      st.spin = U.lerp(st.spin, 1.0, U.clamp(step * 1.4, 0, 1));
      if (st.pulse > 0) st.pulse = Math.max(0, st.pulse - step * 2.2);

      for (const d of st.debris) {
        d.angle += d.speed * st.spin * (1.5 - d.h * 0.6) * step;
        d.h += (0.14 + st.pulse * 0.25) * step;
        if (d.h > 1) d.h -= 1;
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#94a3b8", bg: "rgba(15, 20, 30, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const baseX = 0;
      const baseY = zone.radius * 0.56;
      const rings = 14;

      // Anneaux tourbillonnants de la tornade (de bas en haut)
      for (let i = 0; i < rings; i++) {
        const u = i / (rings - 1);
        const curve = u * u;
        const wob = Math.sin(timeSec * 5 * st.spin - u * 6) * (6 + st.pulse * 6) * (1 - u * 0.4);
        const cx = U.lerp(baseX, st.ex, curve) + wob;
        const cy = U.lerp(baseY, st.ey, u);
        const rx = 10 + Math.pow(u, 1.25) * 66 + st.pulse * 8 * u;
        const ry = rx * 0.32;

        ctx.strokeStyle = `rgba(148, 163, 184, ${(0.22 + u * 0.42).toFixed(2)})`;
        ctx.lineWidth = 2 + (1 - u) * 1.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Débris aspirés en orbite
      for (const d of st.debris) {
        const u = d.h;
        const curve = u * u;
        const wob = Math.sin(timeSec * 5 * st.spin - u * 6) * (6 + st.pulse * 6) * (1 - u * 0.4);
        const cx = U.lerp(baseX, st.ex, curve) + wob;
        const cy = U.lerp(baseY, st.ey, u);
        const rx = (10 + Math.pow(u, 1.25) * 66) * d.radMul;
        const ry = rx * 0.34;
        const px = cx + Math.cos(d.angle) * rx;
        const py = cy + Math.sin(d.angle) * ry;

        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.55 + Math.sin(d.angle) * 0.35;
        ctx.beginPath();
        ctx.arc(px, py, d.size * (0.7 + u * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.restore();
    },
  };

  // =========================================================================
  // 24. COLONIE PHÉROMONES (inspiré de spawn/jeux/minigame6/ant_pheromones.html)
  // =========================================================================
  D.toys.ant_pheromones = {
    create(zone, rng) {
      const crumbs = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rng() * 0.7;
        const d = zone.radius * (0.48 + rng() * 0.24);
        crumbs.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, amount: 8 });
      }
      const ants = [];
      for (let i = 0; i < 20; i++) {
        const a = rng() * Math.PI * 2;
        ants.push({
          x: Math.cos(a) * 10,
          y: Math.sin(a) * 10,
          angle: a,
          carrying: false,
          wobble: rng() * 10,
        });
      }
      return { crumbs, ants, trails: [] };
    },
    onDown(zone, st, lx, ly) {
      if (st.crumbs.length >= 7) st.crumbs.shift();
      st.crumbs.push({ x: lx, y: ly, amount: 9 });
      if (D.audio) D.audio.playPop(480);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      const last = st.trails[st.trails.length - 1];
      if (!last || Math.hypot(lx - last.x, ly - last.y) > 12) {
        st.trails.push({ x: lx, y: ly, life: 5.0 });
        if (st.trails.length > 65) st.trails.shift();
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 10;

      for (let i = st.trails.length - 1; i >= 0; i--) {
        st.trails[i].life -= step;
        if (st.trails[i].life <= 0) st.trails.splice(i, 1);
      }

      for (const ant of st.ants) {
        ant.wobble += step * 12;
        let targetX = null;
        let targetY = null;

        if (ant.carrying) {
          targetX = 0;
          targetY = 0;
          if (Math.hypot(ant.x, ant.y) < 15) {
            ant.carrying = false;
            ant.angle += Math.PI;
          }
        } else {
          let bestD = 90;
          for (const c of st.crumbs) {
            const d = Math.hypot(c.x - ant.x, c.y - ant.y);
            if (d < bestD) {
              bestD = d;
              targetX = c.x;
              targetY = c.y;
            }
          }
          if (targetX === null) {
            let bestT = 58;
            for (const tr of st.trails) {
              const d = Math.hypot(tr.x - ant.x, tr.y - ant.y);
              if (d < bestT && d > 12) {
                bestT = d;
                targetX = tr.x;
                targetY = tr.y;
              }
            }
          }
        }

        if (targetX !== null) {
          const desired = Math.atan2(targetY - ant.y, targetX - ant.x);
          ant.angle = U.lerpAngle(ant.angle, desired, U.clamp(step * 6, 0, 1));
        } else {
          ant.angle += (Math.random() - 0.5) * 4.5 * step;
        }

        const spd = ant.carrying ? 54 : 64;
        ant.x += Math.cos(ant.angle) * spd * step;
        ant.y += Math.sin(ant.angle) * spd * step;

        // Récolte de miette
        if (!ant.carrying) {
          for (let i = st.crumbs.length - 1; i >= 0; i--) {
            const c = st.crumbs[i];
            if (Math.hypot(c.x - ant.x, c.y - ant.y) < 12) {
              ant.carrying = true;
              c.amount--;
              if (c.amount <= 0) st.crumbs.splice(i, 1);
              break;
            }
          }
        }

        const dist = Math.hypot(ant.x, ant.y);
        if (dist > maxR) {
          const n = 1 / Math.max(0.001, dist);
          ant.x *= maxR * n;
          ant.y *= maxR * n;
          ant.angle = Math.atan2(-ant.y, -ant.x) + (Math.random() - 0.5) * 0.6;
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fb923c", bg: "rgba(26, 18, 12, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Phéromones cyan tracées
      for (const tr of st.trails) {
        const a = U.clamp(tr.life / 5.0, 0, 1) * 0.55;
        ctx.fillStyle = `rgba(34, 211, 238, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nid central
      ctx.fillStyle = "#451a03";
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Miettes sucrées dorées
      for (const c of st.crumbs) {
        const r = 4 + c.amount * 0.8;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Fourmis à 3 segments
      for (const ant of st.ants) {
        ctx.save();
        ctx.translate(ant.x, ant.y);
        ctx.rotate(ant.angle + Math.sin(ant.wobble) * 0.12);
        ctx.fillStyle = ant.carrying ? "#fbbf24" : "#fb923c";
        ctx.beginPath();
        ctx.arc(-4.5, 0, 2.6, 0, Math.PI * 2);
        ctx.arc(0, 0, 2.0, 0, Math.PI * 2);
        ctx.arc(3.8, 0, 2.2, 0, Math.PI * 2);
        ctx.fill();
        if (ant.carrying) {
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(6.8, 0, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 25. FORÊT D'ALGUES (inspiré de spawn/jeux/minigame7/kelp_currents.html)
  // =========================================================================
  D.toys.kelp_currents = {
    create(zone, rng) {
      const stalks = [];
      const count = 11;
      for (let i = 0; i < count; i++) {
        const u = i / (count - 1) - 0.5;
        const bx = u * zone.radius * 1.45;
        const by = Math.sqrt(Math.max(0, (zone.radius * 0.88) ** 2 - bx * bx * 0.72));
        const segLen = 14 + rng() * 6;
        const nodes = [];
        for (let j = 0; j < 7; j++) {
          nodes.push({ x: bx, y: by - j * segLen, vx: 0, vy: 0 });
        }
        stalks.push({
          bx,
          by,
          segLen,
          hue: 145 + rng() * 32,
          phase: rng() * Math.PI * 2,
          nodes,
        });
      }
      return { stalks, bubbles: [] };
    },
    onDown(zone, st, lx, ly) {
      for (let i = 0; i < 6; i++) {
        if (st.bubbles.length >= 40) break;
        st.bubbles.push({
          x: lx + (Math.random() - 0.5) * 20,
          y: ly + (Math.random() - 0.5) * 16,
          r: 2.2 + Math.random() * 3.5,
          vy: -35 - Math.random() * 35,
          life: 1.8 + Math.random() * 0.8,
        });
      }
      if (D.audio) D.audio.playPop(440);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const reach = pressed ? 62 : 42;
      const force = pressed ? 0.55 : 0.22;
      let hitAny = false;
      for (const s of st.stalks) {
        for (let j = 1; j < s.nodes.length; j++) {
          const n = s.nodes[j];
          const d = Math.hypot(n.x - lx, n.y - ly);
          if (d < reach) {
            const k = (1 - d / reach) * force;
            n.vx += vx * k;
            n.vy += vy * k;
            hitAny = true;
          }
        }
      }
      if (hitAny && st.bubbles.length < 40 && Math.random() < (pressed ? 0.45 : 0.16)) {
        st.bubbles.push({
          x: lx + (Math.random() - 0.5) * 14,
          y: ly,
          r: 2 + Math.random() * 3,
          vy: -32 - Math.random() * 28,
          life: 1.6 + Math.random() * 0.8,
        });
      }
      if (hitAny && pressed && Math.hypot(vx, vy) > 200 && Math.random() < 0.12 && D.audio) {
        D.audio.playNote(U.clamp(1 - (ly + zone.radius) / (zone.radius * 2), 0, 1), "sine", 0.05);
      }
    },
    onUp() {},
    update(zone, st, dt, timeSec) {
      const step = Math.min(dt, 0.05);
      for (const s of st.stalks) {
        s.nodes[0].x = s.bx;
        s.nodes[0].y = s.by;
        const sway = Math.sin(timeSec * 1.8 + s.phase) * 24;
        for (let j = 1; j < s.nodes.length; j++) {
          const n = s.nodes[j];
          const prev = s.nodes[j - 1];
          // Flottabilité + courant marin doux
          n.vy -= 140 * step;
          n.vx += (sway * (j / s.nodes.length) - (n.x - s.bx) * 1.5) * step;
          n.vx *= Math.exp(-3.6 * step);
          n.vy *= Math.exp(-3.6 * step);
          n.x += n.vx * step;
          n.y += n.vy * step;

          // Contrainte de longueur de segment
          const dx = n.x - prev.x;
          const dy = n.y - prev.y;
          const d = Math.max(0.001, Math.hypot(dx, dy));
          n.x = prev.x + (dx / d) * s.segLen;
          n.y = prev.y + (dy / d) * s.segLen;
        }
      }

      for (let i = st.bubbles.length - 1; i >= 0; i--) {
        const b = st.bubbles[i];
        b.x += Math.sin(timeSec * 6 + i) * 14 * step;
        b.y += b.vy * step;
        b.life -= step;
        if (b.life <= 0 || b.y < -zone.radius) {
          st.bubbles.splice(i, 1);
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#10b981", bg: "rgba(6, 26, 28, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Rayons aquatiques doux
      for (let i = -1; i <= 1; i++) {
        ctx.fillStyle = "rgba(52, 211, 153, 0.06)";
        ctx.beginPath();
        ctx.moveTo(i * 42 - 18, -zone.radius);
        ctx.lineTo(i * 42 + 12, -zone.radius);
        ctx.lineTo(i * 55 + 42, zone.radius);
        ctx.lineTo(i * 55 - 12, zone.radius);
        ctx.closePath();
        ctx.fill();
      }

      // Algues courbes
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const s of st.stalks) {
        ctx.strokeStyle = `hsla(${s.hue}, 76%, 48%, 0.88)`;
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(s.nodes[0].x, s.nodes[0].y);
        for (let j = 1; j < s.nodes.length - 1; j++) {
          const mx = (s.nodes[j].x + s.nodes[j + 1].x) * 0.5;
          const my = (s.nodes[j].y + s.nodes[j + 1].y) * 0.5;
          ctx.quadraticCurveTo(s.nodes[j].x, s.nodes[j].y, mx, my);
        }
        const tip = s.nodes[s.nodes.length - 1];
        ctx.lineTo(tip.x, tip.y);
        ctx.stroke();

        ctx.fillStyle = `hsla(${s.hue + 14}, 92%, 72%, 0.9)`;
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bulles ascendantes
      for (const b of st.bubbles) {
        const a = U.clamp(b.life / 1.0, 0, 1);
        ctx.strokeStyle = `rgba(167, 243, 208, ${(a * 0.85).toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    },
  };
})();
