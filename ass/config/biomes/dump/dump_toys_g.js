// Jouets interactifs 31 à 35 du biome La Décharge :
// 31. ninja_slicer (Lame Trancheuse)
// 32. orbit_magnets (Orbites Gravitationnelles)
// 33. spring_graph (Graphe à Ressorts)
// 34. windmills_field (Champ d'Éoliennes)
// 35. ccd_pool (Mini Billard Élastique)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 31. LAME TRANCHEUSE (inspiré de spawn/jeux/minigame13_boom/ninja_poly_slicer.html)
  // =========================================================================
  D.toys.ninja_slicer = {
    create(zone, rng) {
      const orbs = [];
      for (let i = 0; i < 3; i++) {
        orbs.push({
          x: (rng() - 0.5) * zone.radius * 0.9,
          y: zone.radius * 0.45,
          vx: (rng() - 0.5) * 45,
          vy: -135 - rng() * 35,
          r: 14 + rng() * 6,
          sides: 5 + Math.floor(rng() * 4),
          rot: rng() * Math.PI * 2,
          vrot: (rng() - 0.5) * 3,
          hue: (i * 95 + 340) % 360,
        });
      }
      return {
        orbs,
        halves: [],
        blade: [],
        sparks: [],
        spawnTimer: 0.5,
        combo: 0,
        score: 0,
        lastX: 0,
        lastY: 0,
      };
    },
    onDown(zone, st, lx, ly) {
      st.lastX = lx;
      st.lastY = ly;
      st.blade.push({ x: lx, y: ly, life: 0.25 });
      if (st.blade.length > 14) st.blade.shift();
      // Tranchage immédiat au clic sur orbe proche
      for (let i = st.orbs.length - 1; i >= 0; i--) {
        const o = st.orbs[i];
        if (Math.hypot(o.x - lx, o.y - ly) <= o.r + 12) {
          const ang = Math.random() * Math.PI;
          for (const side of [-1, 1]) {
            st.halves.push({
              x: o.x,
              y: o.y,
              vx: o.vx + side * 48,
              vy: o.vy - 30,
              r: o.r,
              cutAngle: ang,
              side,
              rot: o.rot,
              vrot: side * 4.5,
              hue: o.hue,
              life: 0.95,
            });
          }
          for (let k = 0; k < 8; k++) {
            if (st.sparks.length >= 50) st.sparks.shift();
            const a = Math.random() * Math.PI * 2;
            const sp = 50 + Math.random() * 110;
            st.sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hue: o.hue, life: 0.45 });
          }
          st.orbs.splice(i, 1);
          st.score++;
          if (D.audio) D.audio.playZap();
        }
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      const x0 = st.lastX;
      const y0 = st.lastY;
      st.lastX = lx;
      st.lastY = ly;
      st.blade.push({ x: lx, y: ly, life: 0.24 });
      if (st.blade.length > 14) st.blade.shift();

      const segDx = lx - x0;
      const segDy = ly - y0;
      const segLenSq = segDx * segDx + segDy * segDy;
      if (segLenSq < 9) return;
      const cutAngle = Math.atan2(segDy, segDx);

      for (let i = st.orbs.length - 1; i >= 0; i--) {
        const o = st.orbs[i];
        const t = U.clamp(((o.x - x0) * segDx + (o.y - y0) * segDy) / segLenSq, 0, 1);
        const cx = x0 + t * segDx;
        const cy = y0 + t * segDy;
        if (Math.hypot(o.x - cx, o.y - cy) <= o.r + 6) {
          const nx = -Math.sin(cutAngle);
          const ny = Math.cos(cutAngle);
          for (const side of [-1, 1]) {
            st.halves.push({
              x: o.x + nx * side * 4,
              y: o.y + ny * side * 4,
              vx: o.vx + nx * side * 55 + vx * 0.08,
              vy: o.vy + ny * side * 55 - 25,
              r: o.r,
              cutAngle,
              side,
              rot: o.rot,
              vrot: side * 5.2,
              hue: o.hue,
              life: 0.95,
            });
          }
          for (let k = 0; k < 8; k++) {
            if (st.sparks.length >= 50) st.sparks.shift();
            const a = Math.random() * Math.PI * 2;
            const sp = 55 + Math.random() * 120;
            st.sparks.push({ x: o.x, y: o.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, hue: o.hue, life: 0.48 });
          }
          st.orbs.splice(i, 1);
          st.score++;
          st.combo = Math.min(8, st.combo + 1);
          if (D.audio) D.audio.playNote(U.clamp(st.combo / 8, 0.1, 0.95), "sawtooth", 0.06);
        }
      }
    },
    onUp(zone, st) {
      st.combo = 0;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      st.spawnTimer -= step;
      if (st.spawnTimer <= 0 && st.orbs.length < 5) {
        st.spawnTimer = 0.72 + Math.random() * 0.45;
        const sx = (Math.random() - 0.5) * zone.radius * 0.95;
        st.orbs.push({
          x: sx,
          y: zone.radius * 0.78,
          vx: -sx * 0.45 + (Math.random() - 0.5) * 38,
          vy: -155 - Math.random() * 45,
          r: 13 + Math.random() * 6,
          sides: 5 + Math.floor(Math.random() * 4),
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 3.5,
          hue: Math.floor(Math.random() * 360),
        });
      }

      for (let i = st.orbs.length - 1; i >= 0; i--) {
        const o = st.orbs[i];
        o.vy += 175 * step;
        o.x += o.vx * step;
        o.y += o.vy * step;
        o.rot += o.vrot * step;
        if (o.y > zone.radius + 26) st.orbs.splice(i, 1);
      }

      for (let i = st.halves.length - 1; i >= 0; i--) {
        const h = st.halves[i];
        h.vy += 210 * step;
        h.x += h.vx * step;
        h.y += h.vy * step;
        h.cutAngle += h.vrot * step;
        h.life -= step;
        if (h.life <= 0) st.halves.splice(i, 1);
      }

      for (let i = st.blade.length - 1; i >= 0; i--) {
        st.blade[i].life -= step;
        if (st.blade[i].life <= 0) st.blade.splice(i, 1);
      }

      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const p = st.sparks[i];
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.vx *= Math.exp(-4 * step);
        p.vy *= Math.exp(-4 * step);
        p.life -= step;
        if (p.life <= 0) st.sparks.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#f43f5e", bg: "rgba(26, 10, 18, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Orbes polygonaux entiers
      for (const o of st.orbs) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.rotate(o.rot);
        ctx.fillStyle = `hsla(${o.hue}, 88%, 55%, 0.78)`;
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let k = 0; k < o.sides; k++) {
          const a = (k / o.sides) * Math.PI * 2;
          const px = Math.cos(a) * o.r;
          const py = Math.sin(a) * o.r;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Demi-orbes tranchés
      for (const h of st.halves) {
        const a = U.clamp(h.life / 0.95, 0, 1);
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate(h.cutAngle);
        ctx.fillStyle = `hsla(${h.hue}, 90%, 60%, ${(a * 0.78).toFixed(2)})`;
        ctx.strokeStyle = `rgba(255, 255, 255, ${a.toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (h.side > 0) ctx.arc(0, 0, h.r, 0, Math.PI);
        else ctx.arc(0, 0, h.r, Math.PI, Math.PI * 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Étincelles
      for (const p of st.sparks) {
        ctx.fillStyle = `hsla(${p.hue}, 95%, 72%, ${U.clamp(p.life * 2.2, 0, 1).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Traînée de lame katana
      if (st.blade.length > 1) {
        ctx.lineCap = "round";
        for (let i = 1; i < st.blade.length; i++) {
          const b0 = st.blade[i - 1];
          const b1 = st.blade[i];
          const t = i / st.blade.length;
          ctx.strokeStyle = `rgba(254, 205, 211, ${(t * U.clamp(b1.life * 4, 0, 1)).toFixed(2)})`;
          ctx.lineWidth = 1.5 + t * 5.5;
          ctx.beginPath();
          ctx.moveTo(b0.x, b0.y);
          ctx.lineTo(b1.x, b1.y);
          ctx.stroke();
        }
      }

      ctx.fillStyle = "rgba(254, 205, 211, 0.75)";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(`⚔️ ${st.score}`, 0, zone.radius - 16);

      ctx.restore();
    },
  };

  // =========================================================================
  // 32. ORBITES GRAVITATIONNELLES (inspiré de spawn/jeux/minigame6/orbit_magnets_3d.html)
  // =========================================================================
  D.toys.orbit_magnets = {
    create(zone, rng) {
      const sats = [];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + rng() * 0.4;
        const rad = 42 + i * 16;
        const spd = Math.sqrt(26000 / Math.max(20, rad)) * (0.92 + rng() * 0.16);
        sats.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: -Math.sin(a) * spd,
          vy: Math.cos(a) * spd,
          r: 4.5 + rng() * 2.5,
          hue: (185 + i * 48) % 360,
          trail: [],
        });
      }
      return { mass: 26000, sats, aim: null, bursts: [] };
    },
    onDown(zone, st, lx, ly) {
      st.aim = { sx: lx, sy: ly, cx: lx, cy: ly };
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.aim) {
        st.aim.cx = lx;
        st.aim.cy = ly;
      }
    },
    onUp(zone, st) {
      if (!st.aim) return;
      const dx = st.aim.sx - st.aim.cx;
      const dy = st.aim.sy - st.aim.cy;
      let vx = dx * 2.2;
      let vy = dy * 2.2;
      if (Math.hypot(vx, vy) < 18) {
        const d = Math.max(24, Math.hypot(st.aim.sx, st.aim.sy));
        const spd = Math.sqrt(st.mass / d);
        vx = (-st.aim.sy / d) * spd;
        vy = (st.aim.sx / d) * spd;
      }
      if (st.sats.length >= 10) st.sats.shift();
      st.sats.push({
        x: st.aim.sx,
        y: st.aim.sy,
        vx: U.clamp(vx, -240, 240),
        vy: U.clamp(vy, -240, 240),
        r: 4.8 + Math.random() * 2.4,
        hue: Math.floor(Math.random() * 360),
        trail: [],
      });
      st.aim = null;
      if (D.audio) D.audio.playNote(0.65, "sine", 0.06);
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 8;
      const sub = 2;
      const h = step / sub;

      for (let s = 0; s < sub; s++) {
        for (let i = st.sats.length - 1; i >= 0; i--) {
          const p = st.sats[i];
          const r2 = p.x * p.x + p.y * p.y + 320;
          const d = Math.sqrt(r2);
          const acc = -st.mass / (r2 * d);
          p.vx += p.x * acc * h;
          p.vy += p.y * acc * h;
          p.x += p.vx * h;
          p.y += p.vy * h;

          const distCenter = Math.hypot(p.x, p.y);
          if (distCenter < 16) {
            for (let k = 0; k < 6; k++) {
              if (st.bursts.length >= 30) st.bursts.shift();
              const a = Math.random() * Math.PI * 2;
              st.bursts.push({ x: p.x, y: p.y, vx: Math.cos(a) * 65, vy: Math.sin(a) * 65, hue: p.hue, life: 0.45 });
            }
            st.sats.splice(i, 1);
            if (D.audio) D.audio.playPop(340);
            continue;
          }

          if (distCenter > maxR) {
            const nx = p.x / Math.max(0.001, distCenter);
            const ny = p.y / Math.max(0.001, distCenter);
            p.x = nx * maxR;
            p.y = ny * maxR;
            const dot = p.vx * nx + p.vy * ny;
            if (dot > 0) {
              p.vx -= 1.65 * dot * nx;
              p.vy -= 1.65 * dot * ny;
            }
          }
        }
      }

      for (const p of st.sats) {
        p.trail.push({ x: p.x, y: p.y });
        if (p.trail.length > 22) p.trail.shift();
      }
      for (let i = st.bursts.length - 1; i >= 0; i--) {
        const b = st.bursts[i];
        b.x += b.vx * step;
        b.y += b.vy * step;
        b.life -= step;
        if (b.life <= 0) st.bursts.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#38bdf8", bg: "rgba(6, 12, 24, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Anneaux gravitationnels
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)";
      ctx.lineWidth = 1;
      for (const rr of [40, 75, 110]) {
        ctx.beginPath();
        ctx.arc(0, 0, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Étoile centrale
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 24 + Math.sin(timeSec * 5) * 3);
      g.addColorStop(0, "#fef9c3");
      g.addColorStop(0.5, "#facc15");
      g.addColorStop(1, "rgba(250, 204, 21, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 28, 0, Math.PI * 2);
      ctx.fill();

      // Traînées et satellites
      ctx.lineCap = "round";
      for (const p of st.sats) {
        if (p.trail.length > 1) {
          for (let i = 1; i < p.trail.length; i++) {
            const t = i / p.trail.length;
            ctx.strokeStyle = `hsla(${p.hue}, 90%, 66%, ${(t * 0.55).toFixed(2)})`;
            ctx.lineWidth = t * p.r * 1.1;
            ctx.beginPath();
            ctx.moveTo(p.trail[i - 1].x, p.trail[i - 1].y);
            ctx.lineTo(p.trail[i].x, p.trail[i].y);
            ctx.stroke();
          }
        }
        ctx.fillStyle = `hsl(${p.hue}, 90%, 65%)`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Éclats
      for (const b of st.bursts) {
        ctx.fillStyle = `hsla(${b.hue}, 95%, 72%, ${U.clamp(b.life * 2.2, 0, 1).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Visée fronde
      if (st.aim) {
        ctx.strokeStyle = "rgba(125, 211, 252, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(st.aim.sx, st.aim.sy);
        ctx.lineTo(st.aim.cx, st.aim.cy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#e0f2fe";
        ctx.beginPath();
        ctx.arc(st.aim.sx, st.aim.sy, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 33. GRAPHE À RESSORTS (inspiré de spawn/jeux/minigame10/spring_pendulum_graph.html)
  // =========================================================================
  D.toys.spring_graph = {
    create(zone, rng) {
      const nodes = [{ x: 0, y: 0, vx: 0, vy: 0, hue: 160, r: 9 }];
      const ring = 9;
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * Math.PI * 2;
        const rad = zone.radius * (0.42 + rng() * 0.25);
        nodes.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: 0,
          vy: 0,
          hue: (140 + i * 22) % 360,
          r: 7,
        });
      }
      const edges = [];
      for (let i = 1; i <= ring; i++) {
        edges.push({ a: 0, b: i, rest: 64 });
        edges.push({ a: i, b: i === ring ? 1 : i + 1, rest: 48 });
      }
      return { nodes, edges, dragIdx: -1 };
    },
    onDown(zone, st, lx, ly) {
      let best = -1;
      let bestD = 36;
      for (let i = 0; i < st.nodes.length; i++) {
        const d = Math.hypot(lx - st.nodes[i].x, ly - st.nodes[i].y);
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      }
      st.dragIdx = best;
      if (best >= 0) {
        st.nodes[best].x = lx;
        st.nodes[best].y = ly;
        if (D.audio) D.audio.playBoing();
      } else {
        for (const n of st.nodes) {
          const dx = n.x - lx;
          const dy = n.y - ly;
          const d = Math.max(8, Math.hypot(dx, dy));
          n.vx += (dx / d) * 140;
          n.vy += (dy / d) * 140;
        }
        if (D.audio) D.audio.playNote(0.5, "triangle", 0.06);
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.dragIdx >= 0) {
        const n = st.nodes[st.dragIdx];
        const maxR = zone.radius - 12;
        const d = Math.hypot(lx, ly);
        if (d > maxR) {
          n.x = (lx / d) * maxR;
          n.y = (ly / d) * maxR;
        } else {
          n.x = lx;
          n.y = ly;
        }
        n.vx = vx * 0.25;
        n.vy = vy * 0.25;
      } else if (!pressed) {
        for (const n of st.nodes) {
          const d = Math.hypot(n.x - lx, n.y - ly);
          if (d < 44) {
            n.vx += vx * 0.08;
            n.vy += vy * 0.08;
          }
        }
      }
    },
    onUp(zone, st) {
      st.dragIdx = -1;
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 12;

      // Répulsion pairwise (Eades)
      for (let i = 0; i < st.nodes.length; i++) {
        for (let j = i + 1; j < st.nodes.length; j++) {
          const a = st.nodes[i];
          const b = st.nodes[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d2 = dx * dx + dy * dy + 60;
          const d = Math.sqrt(d2);
          const f = 5200 / d2;
          const fx = (dx / d) * f;
          const fy = (dy / d) * f;
          if (i !== st.dragIdx) { a.vx -= fx * step; a.vy -= fy * step; }
          if (j !== st.dragIdx) { b.vx += fx * step; b.vy += fy * step; }
        }
      }

      // Attraction ressorts Hooke
      for (const e of st.edges) {
        const a = st.nodes[e.a];
        const b = st.nodes[e.b];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.max(0.001, Math.hypot(dx, dy));
        const f = (d - e.rest) * 18;
        const fx = (dx / d) * f;
        const fy = (dy / d) * f;
        if (e.a !== st.dragIdx) { a.vx += fx * step; a.vy += fy * step; }
        if (e.b !== st.dragIdx) { b.vx -= fx * step; b.vy -= fy * step; }
      }

      // Rappel léger vers le centre + intégration
      for (let i = 0; i < st.nodes.length; i++) {
        if (i === st.dragIdx) continue;
        const n = st.nodes[i];
        n.vx -= n.x * 1.4 * step;
        n.vy -= n.y * 1.4 * step;
        n.vx *= Math.exp(-3.2 * step);
        n.vy *= Math.exp(-3.2 * step);
        n.x += n.vx * step;
        n.y += n.vy * step;
        const d = Math.hypot(n.x, n.y);
        if (d > maxR) {
          const nx = n.x / Math.max(0.001, d);
          const ny = n.y / Math.max(0.001, d);
          n.x = nx * maxR;
          n.y = ny * maxR;
          const dot = n.vx * nx + n.vy * ny;
          if (dot > 0) { n.vx -= 1.6 * dot * nx; n.vy -= 1.6 * dot * ny; }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#34d399", bg: "rgba(10, 22, 20, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Liens ressorts colorés selon la tension
      for (const e of st.edges) {
        const a = st.nodes[e.a];
        const b = st.nodes[e.b];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        const tension = U.clamp(Math.abs(d - e.rest) / 45, 0, 1);
        const hue = U.lerp(160, 20, tension);
        ctx.strokeStyle = `hsla(${hue}, 88%, 62%, 0.78)`;
        ctx.lineWidth = 1.8 + tension * 2;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }

      // Nœuds
      for (let i = 0; i < st.nodes.length; i++) {
        const n = st.nodes[i];
        const isDrag = i === st.dragIdx;
        ctx.fillStyle = isDrag ? "#fde047" : `hsl(${n.hue}, 82%, 60%)`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r + (isDrag ? 2.5 : 0), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 34. CHAMP D'ÉOLIENNES (inspiré de spawn/jeux/extra1/ext1_windmills_field.html)
  // =========================================================================
  D.toys.windmills_field = {
    create(zone, rng) {
      const mills = [];
      const coords = [[0, 0]];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        coords.push([Math.cos(a) * 46, Math.sin(a) * 46]);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        coords.push([Math.cos(a) * 90, Math.sin(a) * 90]);
      }
      for (let i = 0; i < coords.length; i++) {
        mills.push({
          x: coords[i][0],
          y: coords[i][1],
          angle: rng() * Math.PI * 2,
          omega: 0.9 + rng() * 0.6,
          hue: (165 + i * 16) % 360,
          energy: 0,
        });
      }
      return { mills, streaks: [] };
    },
    onDown(zone, st, lx, ly) {
      for (const m of st.mills) {
        const d = Math.hypot(m.x - lx, m.y - ly);
        if (d < 90) {
          const boost = (1 - d / 90) * 14;
          m.omega = Math.min(22, m.omega + boost);
          m.energy = Math.min(1, m.energy + (1 - d / 90) * 0.9);
        }
      }
      for (let i = 0; i < 8; i++) {
        if (st.streaks.length >= 40) st.streaks.shift();
        const a = (i / 8) * Math.PI * 2;
        st.streaks.push({ x: lx, y: ly, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 0.45 });
      }
      if (D.audio) D.audio.playPop(510);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const spd = Math.hypot(vx, vy);
      if (spd < 18) return;
      const reach = pressed ? 72 : 48;
      const mul = pressed ? 0.032 : 0.014;
      let hit = false;
      for (const m of st.mills) {
        const d = Math.hypot(m.x - lx, m.y - ly);
        if (d < reach) {
          const factor = 1 - d / reach;
          const sign = vx >= 0 ? 1 : -1;
          m.omega = U.clamp(m.omega + sign * spd * mul * factor, -22, 22);
          m.energy = Math.min(1, m.energy + factor * (pressed ? 0.3 : 0.12));
          hit = true;
        }
      }
      if (st.streaks.length < 40 && Math.random() < (pressed ? 0.6 : 0.25)) {
        st.streaks.push({ x: lx, y: ly, vx: vx * 0.35, vy: vy * 0.35, life: 0.4 });
      }
      if (hit && pressed && spd > 200 && Math.random() < 0.12 && D.audio) {
        D.audio.playNote(U.clamp(1 - (ly + zone.radius) / (zone.radius * 2), 0, 1), "sine", 0.05);
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      for (const m of st.mills) {
        m.angle += m.omega * step;
        m.omega = U.lerp(m.omega, 0.9, U.clamp(step * 1.1, 0, 1));
        m.energy = Math.max(0, m.energy - step * 0.55);
      }
      for (let i = st.streaks.length - 1; i >= 0; i--) {
        const s = st.streaks[i];
        s.x += s.vx * step;
        s.y += s.vy * step;
        s.life -= step;
        if (s.life <= 0) st.streaks.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#2dd4bf", bg: "rgba(10, 24, 28, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Rubans de vent
      ctx.lineCap = "round";
      for (const s of st.streaks) {
        const a = U.clamp(s.life / 0.45, 0, 1);
        ctx.strokeStyle = `rgba(153, 246, 228, ${(a * 0.65).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(s.x - s.vx * 0.08, s.y - s.vy * 0.08);
        ctx.stroke();
      }

      // Éoliennes / moulinets
      for (const m of st.mills) {
        ctx.save();
        ctx.translate(m.x, m.y);
        if (m.energy > 0.1) {
          ctx.strokeStyle = `hsla(${m.hue}, 95%, 68%, ${(m.energy * 0.45).toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(0, 0, 18, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.rotate(m.angle);
        for (let b = 0; b < 4; b++) {
          ctx.rotate(Math.PI * 0.5);
          ctx.fillStyle = `hsla(${(m.hue + b * 18) % 360}, 85%, ${55 + m.energy * 22}%, 0.88)`;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(15, -4);
          ctx.lineTo(16, 4);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = m.energy > 0.25 ? "#fef08a" : "#e2e8f0";
        ctx.beginPath();
        ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 35. MINI BILLARD ÉLASTIQUE (inspiré de spawn/jeux/minigame13_top/ccd_pool_clash.html)
  // =========================================================================
  D.toys.ccd_pool = {
    create() {
      const balls = [
        { x: -46, y: 0, vx: 0, vy: 0, r: 10.5, color: "#f8fafc", num: 0 },
        { x: 18, y: 0, vx: 0, vy: 0, r: 10.5, color: "#facc15", num: 1 },
        { x: 36, y: -11, vx: 0, vy: 0, r: 10.5, color: "#38bdf8", num: 2 },
        { x: 36, y: 11, vx: 0, vy: 0, r: 10.5, color: "#ef4444", num: 3 },
        { x: 54, y: -22, vx: 0, vy: 0, r: 10.5, color: "#a855f7", num: 4 },
        { x: 54, y: 0, vx: 0, vy: 0, r: 10.5, color: "#fb923c", num: 5 },
        { x: 54, y: 22, vx: 0, vy: 0, r: 10.5, color: "#14b8a6", num: 6 },
      ];
      const pockets = [
        { x: -78, y: -78, flash: 0 },
        { x: 78, y: -78, flash: 0 },
        { x: -78, y: 78, flash: 0 },
        { x: 78, y: 78, flash: 0 },
      ];
      return { balls, pockets, aim: null, sparks: [] };
    },
    onDown(zone, st, lx, ly) {
      st.aim = { x: lx, y: ly };
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed && st.aim) {
        st.aim.x = lx;
        st.aim.y = ly;
      }
    },
    onUp(zone, st) {
      if (!st.aim) return;
      const cue = st.balls[0];
      let dx = cue.x - st.aim.x;
      let dy = cue.y - st.aim.y;
      const d = Math.hypot(dx, dy);
      if (d < 8) {
        dx = 1;
        dy = 0;
        cue.vx += 240;
      } else {
        const power = Math.min(440, d * 4.4);
        cue.vx += (dx / d) * power;
        cue.vy += (dy / d) * power;
      }
      st.aim = null;
      if (D.audio) D.audio.playClang();
    },
    update(zone, st, dt) {
      const step = Math.min(dt, 0.05);
      const maxR = zone.radius - 10;
      const sub = 3;
      const h = step / sub;

      for (const pk of st.pockets) {
        if (pk.flash > 0) pk.flash = Math.max(0, pk.flash - step * 2.5);
      }
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const p = st.sparks[i];
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.life -= step;
        if (p.life <= 0) st.sparks.splice(i, 1);
      }

      for (let s = 0; s < sub; s++) {
        for (const b of st.balls) {
          b.x += b.vx * h;
          b.y += b.vy * h;
          b.vx *= Math.exp(-0.95 * h);
          b.vy *= Math.exp(-0.95 * h);
          if (Math.hypot(b.vx, b.vy) < 3) { b.vx = 0; b.vy = 0; }

          const d = Math.hypot(b.x, b.y);
          if (d + b.r > maxR) {
            const nx = b.x / Math.max(0.001, d);
            const ny = b.y / Math.max(0.001, d);
            b.x = nx * (maxR - b.r);
            b.y = ny * (maxR - b.r);
            const dot = b.vx * nx + b.vy * ny;
            if (dot > 0) {
              b.vx -= 1.88 * dot * nx;
              b.vy -= 1.88 * dot * ny;
              if (Math.hypot(b.vx, b.vy) > 40 && D.audio) D.audio.playPop(340);
            }
          }

          for (const pk of st.pockets) {
            const dp = Math.hypot(b.x - pk.x, b.y - pk.y);
            if (dp < 18 && pk.flash < 0.4) {
              pk.flash = 1.0;
              const nx = (b.x - pk.x) / Math.max(0.001, dp);
              const ny = (b.y - pk.y) / Math.max(0.001, dp);
              b.vx += nx * 120;
              b.vy += ny * 120;
              if (st.sparks.length < 36) {
                for (let k = 0; k < 5; k++) {
                  const a = Math.random() * Math.PI * 2;
                  st.sparks.push({ x: pk.x, y: pk.y, vx: Math.cos(a) * 85, vy: Math.sin(a) * 85, life: 0.4 });
                }
              }
              if (D.audio) D.audio.playNote(0.75, "triangle", 0.07);
            }
          }
        }

        // Collisions bille-bille
        for (let i = 0; i < st.balls.length; i++) {
          for (let j = i + 1; j < st.balls.length; j++) {
            const a = st.balls[i];
            const b = st.balls[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const d = Math.hypot(dx, dy);
            const minD = a.r + b.r;
            if (d < minD) {
              const nx = d > 0.001 ? dx / d : 1;
              const ny = d > 0.001 ? dy / d : 0;
              const overlap = (minD - d) * 0.5;
              a.x -= nx * overlap;
              a.y -= ny * overlap;
              b.x += nx * overlap;
              b.y += ny * overlap;
              const rvx = b.vx - a.vx;
              const rvy = b.vy - a.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                const imp = -0.94 * vn;
                a.vx -= imp * nx;
                a.vy -= imp * ny;
                b.vx += imp * nx;
                b.vy += imp * ny;
                if (Math.abs(vn) > 35 && D.audio) D.audio.playPop(460 + Math.min(300, Math.abs(vn)));
              }
            }
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#4ade80", bg: "rgba(10, 42, 28, 0.94)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Bande intérieure bois/laiton
      ctx.strokeStyle = "rgba(180, 120, 60, 0.65)";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 6, 0, Math.PI * 2);
      ctx.stroke();

      // 4 bumpers lumineux aux coins
      for (const pk of st.pockets) {
        ctx.fillStyle = pk.flash > 0.05 ? `rgba(250, 204, 21, ${(0.35 + pk.flash * 0.6).toFixed(2)})` : "rgba(15, 23, 42, 0.72)";
        ctx.strokeStyle = pk.flash > 0.05 ? "#fde047" : "rgba(74, 222, 128, 0.5)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pk.x, pk.y, 13 + pk.flash * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Ligne de visée fronde depuis la bille blanche
      if (st.aim) {
        const cue = st.balls[0];
        ctx.strokeStyle = "rgba(254, 240, 138, 0.85)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(st.aim.x, st.aim.y);
        ctx.lineTo(cue.x, cue.y);
        ctx.lineTo(cue.x + (cue.x - st.aim.x) * 0.6, cue.y + (cue.y - st.aim.y) * 0.6);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Billes
      for (const b of st.balls) {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "rgba(15, 23, 42, 0.55)";
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      for (const p of st.sparks) {
        ctx.fillStyle = `rgba(253, 224, 71, ${U.clamp(p.life * 2.5, 0, 1).toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };
})();
