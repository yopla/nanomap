// Jouets interactifs 11 à 15 du biome La Décharge :
// 11. candle_shadows (Lanterne & Ombres)
// 12. soap_bubbles (Bulles Molles)
// 13. sand_reveal (Sable Révélateur)
// 14. star_web (Constellation Magnétique)
// 15. yellowtail_worms (Serpents Vivants)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 11. LANTERNE & OMBRES (inspiré de candle_shadows & push_light_shadows)
  // =========================================================================
  D.toys.candle_shadows = {
    create(zone, rng) {
      const pillars = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rng() * 0.4;
        const rad = 44 + rng() * 44;
        pillars.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          r: 10 + rng() * 8,
        });
      }
      return { lx: 0, ly: 0, tx: 0, ty: 0, dragging: false, pillars };
    },
    onDown(zone, st, lx, ly) {
      st.dragging = true;
      st.tx = lx;
      st.ty = ly;
      if (D.audio) D.audio.playSpark();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (pressed || Math.hypot(lx, ly) < zone.radius * 0.9) {
        st.tx = U.clamp(lx, -zone.radius + 16, zone.radius - 16);
        st.ty = U.clamp(ly, -zone.radius + 16, zone.radius - 16);
      }
    },
    onUp(zone, st) {
      st.dragging = false;
    },
    update(zone, st, dt) {
      st.lx = U.lerp(st.lx, st.tx, U.clamp(dt * 12, 0, 1));
      st.ly = U.lerp(st.ly, st.ty, U.clamp(dt * 12, 0, 1));
      // Évite de rentrer dans un pilier
      for (const p of st.pillars) {
        const dx = st.lx - p.x;
        const dy = st.ly - p.y;
        const d = Math.hypot(dx, dy);
        const minD = p.r + 10;
        if (d < minD && d > 0.001) {
          st.lx = p.x + (dx / d) * minD;
          st.ly = p.y + (dy / d) * minD;
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fde047", bg: "#0d0b14" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const flick = 1 + Math.sin(timeSec * 19 + zone.seed) * 0.05;
      const g = ctx.createRadialGradient(st.lx, st.ly, 4, st.lx, st.ly, zone.radius * 1.45 * flick);
      g.addColorStop(0, "rgba(254, 240, 138, 0.92)");
      g.addColorStop(0.32, "rgba(245, 158, 11, 0.45)");
      g.addColorStop(1, "rgba(13, 11, 20, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(-zone.radius, -zone.radius, zone.radius * 2, zone.radius * 2);

      // Ombres portées analytiques derrière chaque pilier circulaire
      ctx.fillStyle = "rgba(8, 6, 14, 0.88)";
      for (const p of st.pillars) {
        const dx = p.x - st.lx;
        const dy = p.y - st.ly;
        const d = Math.hypot(dx, dy);
        if (d <= p.r + 1) continue;
        const baseA = Math.atan2(dy, dx);
        const spread = Math.asin(Math.min(0.99, p.r / d));
        const a1 = baseA - spread;
        const a2 = baseA + spread;
        const p1x = st.lx + Math.cos(a1) * d;
        const p1y = st.ly + Math.sin(a1) * d;
        const p2x = st.lx + Math.cos(a2) * d;
        const p2y = st.ly + Math.sin(a2) * d;
        const far = zone.radius * 2.5;
        ctx.beginPath();
        ctx.moveTo(p1x, p1y);
        ctx.lineTo(st.lx + Math.cos(a1) * far, st.ly + Math.sin(a1) * far);
        ctx.lineTo(st.lx + Math.cos(a2) * far, st.ly + Math.sin(a2) * far);
        ctx.lineTo(p2x, p2y);
        ctx.closePath();
        ctx.fill();
      }

      // Piliers
      for (const p of st.pillars) {
        ctx.fillStyle = "#334155";
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#94a3b8";
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Flamme / lanterne
      ctx.fillStyle = "#fef9c3";
      ctx.beginPath();
      ctx.arc(st.lx, st.ly, 8 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#f59e0b";
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    },
  };

  // =========================================================================
  // 12. BULLES MOLLES (inspiré de soap_shell_packing & loco_slime_blobs)
  // =========================================================================
  function makeBubble(x, y, r, hue) {
    return { x, y, vx: 0, vy: 0, r, targetR: r, squish: 0, squishVel: 0, hue };
  }

  D.toys.soap_bubbles = {
    create(zone, rng) {
      const bubbles = [];
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        bubbles.push(makeBubble(Math.cos(a) * 44, Math.sin(a) * 44, 18 + rng() * 11, 175 + i * 26));
      }
      return { bubbles, pops: [] };
    },
    onDown(zone, st, lx, ly) {
      // Si on clique pile sur une bulle -> elle grossit puis éclate si > 36
      for (let i = st.bubbles.length - 1; i >= 0; i--) {
        const b = st.bubbles[i];
        if (Math.hypot(lx - b.x, ly - b.y) <= b.r + 6) {
          b.targetR += 7;
          b.squishVel += 14;
          if (b.targetR > 36) {
            st.pops.push({ x: b.x, y: b.y, r: b.r, life: 0.4, hue: b.hue });
            st.bubbles.splice(i, 1);
            if (D.audio) D.audio.playPop(680);
            // Respawn d'une petite bulle ailleurs
            const a = Math.random() * Math.PI * 2;
            st.bubbles.push(makeBubble(Math.cos(a) * 40, Math.sin(a) * 40, 16, Math.random() * 360));
          } else if (D.audio) {
            D.audio.playBoing();
          }
          return;
        }
      }
      // Sinon ajoute une bulle si < 11
      if (st.bubbles.length < 11) {
        st.bubbles.push(makeBubble(lx, ly, 17, 170 + Math.random() * 140));
        if (D.audio) D.audio.playPop(420);
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const f = pressed ? 0.35 : 0.1;
      for (const b of st.bubbles) {
        const dx = b.x - lx;
        const dy = b.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < b.r + 36) {
          b.vx += vx * f;
          b.vy += vy * f;
          b.squishVel += Math.hypot(vx, vy) * 0.015;
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const lim = zone.radius - 6;
      for (let i = 0; i < st.bubbles.length; i++) {
        const a = st.bubbles[i];
        a.r = U.lerp(a.r, a.targetR, dt * 8);
        const sf = -140 * a.squish - 8 * a.squishVel;
        a.squishVel += sf * dt;
        a.squish += a.squishVel * dt;

        // Légère attraction centrale pour rester groupées
        a.vx -= a.x * 0.6 * dt;
        a.vy -= a.y * 0.6 * dt;
        a.vx *= Math.exp(-2.8 * dt);
        a.vy *= Math.exp(-2.8 * dt);
        a.x += a.vx * dt;
        a.y += a.vy * dt;

        // Collision douce entre bulles
        for (let j = i + 1; j < st.bubbles.length; j++) {
          const b = st.bubbles[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.01;
          const minD = a.r + b.r;
          if (d < minD) {
            const ov = (minD - d) * 0.5;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * ov;
            a.y -= ny * ov;
            b.x += nx * ov;
            b.y += ny * ov;
            a.vx -= nx * 28;
            a.vy -= ny * 28;
            b.vx += nx * 28;
            b.vy += ny * 28;
          }
        }

        const d = Math.hypot(a.x, a.y);
        if (d + a.r > lim && d > 0.001) {
          a.x = (a.x / d) * (lim - a.r);
          a.y = (a.y / d) * (lim - a.r);
        }
      }
      for (let i = st.pops.length - 1; i >= 0; i--) {
        st.pops[i].r += dt * 70;
        st.pops[i].life -= dt;
        if (st.pops[i].life <= 0) st.pops.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#67e8f9", bg: "rgba(10, 22, 32, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      for (const p of st.pops) {
        ctx.strokeStyle = `hsla(${p.hue}, 95%, 75%, ${(p.life * 2.5).toFixed(2)})`;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.stroke();
      }

      for (const b of st.bubbles) {
        ctx.save();
        ctx.translate(b.x, b.y);
        const sx = 1 + U.clamp(b.squish * 0.14, -0.28, 0.32);
        ctx.scale(sx, 1 / sx);
        const grad = ctx.createRadialGradient(-b.r * 0.3, -b.r * 0.3, b.r * 0.15, 0, 0, b.r);
        grad.addColorStop(0, `hsla(${b.hue}, 95%, 86%, 0.72)`);
        grad.addColorStop(0.75, `hsla(${b.hue}, 85%, 60%, 0.38)`);
        grad.addColorStop(1, `hsla(${(b.hue + 40) % 360}, 95%, 72%, 0.78)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = `hsla(${b.hue}, 95%, 85%, 0.85)`;
        ctx.lineWidth = 1.6;
        ctx.stroke();

        // Petits yeux rigolos
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-b.r * 0.25, -2, 2.4, 0, Math.PI * 2);
        ctx.arc(b.r * 0.25, -2, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 13. SABLE RÉVÉLATEUR (inspiré de spawn/jeux/minigame13_top/sand_dust_reveal)
  // =========================================================================
  const RELIC_ICONS = ["👑", "💎", "🦖", "🛸", "🔑", "🌟"];

  D.toys.sand_reveal = {
    create(zone, rng) {
      const grains = [];
      for (let i = 0; i < 180; i++) {
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * (zone.radius * 0.88);
        const hx = Math.cos(a) * rad;
        const hy = Math.sin(a) * rad;
        grains.push({
          hx,
          hy,
          x: hx,
          y: hy,
          vx: 0,
          vy: 0,
          r: 4.5 + rng() * 4.5,
          col: rng() < 0.5 ? "#d97706" : (rng() < 0.5 ? "#b45309" : "#f59e0b"),
        });
      }
      return {
        grains,
        relic: RELIC_ICONS[Math.floor(rng() * RELIC_ICONS.length)],
        sparkle: 0,
      };
    },
    onDown(zone, st, lx, ly) {
      for (const g of st.grains) {
        const dx = g.x - lx;
        const dy = g.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 56) {
          const push = (1 - d / 56) * 240;
          g.vx += (dx / d) * push;
          g.vy += (dy / d) * push;
        }
      }
      if (D.audio) D.audio.playSpark();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const rad = pressed ? 52 : 34;
      for (const g of st.grains) {
        const dx = g.x - lx;
        const dy = g.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < rad) {
          const k = 1 - d / rad;
          const push = k * (pressed ? 210 : 80);
          g.vx += (dx / d) * push + vx * 0.14 * k;
          g.vy += (dy / d) * push + vy * 0.14 * k;
        }
      }
    },
    onUp() {},
    update(zone, st, dt) {
      const lim = zone.radius - 8;
      let cleared = 0;
      for (const g of st.grains) {
        // Retour très lent vers la position d'origine (re-ensablement progressif)
        g.vx += (g.hx - g.x) * 0.45 * dt;
        g.vy += (g.hy - g.y) * 0.45 * dt;
        g.vx *= Math.exp(-4.0 * dt);
        g.vy *= Math.exp(-4.0 * dt);
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        const d = Math.hypot(g.x, g.y);
        if (d > lim && d > 0.001) {
          g.x = (g.x / d) * lim;
          g.y = (g.y / d) * lim;
        }
        if (d > 48) cleared++;
      }
      st.sparkle = U.clamp(cleared / st.grains.length, 0, 1);
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#f59e0b", bg: "#1c1917" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Relique brillante cachée au centre
      const pulse = 1 + Math.sin(timeSec * 4) * 0.08;
      const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 56 * pulse);
      g.addColorStop(0, "rgba(253, 224, 71, 0.5)");
      g.addColorStop(1, "rgba(253, 224, 71, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 56 * pulse, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = "48px serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(st.relic, 0, 4);

      // Grains de sable de ferraille par-dessus
      for (const gr of st.grains) {
        ctx.fillStyle = gr.col;
        ctx.beginPath();
        ctx.arc(gr.x, gr.y, gr.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 14. CONSTELLATION MAGNÉTIQUE (inspiré de minigame13_top/magnetic_star_web)
  // =========================================================================
  D.toys.star_web = {
    create(zone, rng) {
      const stars = [];
      for (let i = 0; i < 16; i++) {
        const a = rng() * Math.PI * 2;
        const rad = 20 + rng() * (zone.radius * 0.7);
        stars.push({
          x: Math.cos(a) * rad,
          y: Math.sin(a) * rad,
          vx: (rng() - 0.5) * 28,
          vy: (rng() - 0.5) * 28,
          hue: 210 + rng() * 90,
        });
      }
      return { stars, mx: 0, my: 0, active: false };
    },
    onDown(zone, st, lx, ly) {
      st.active = true;
      st.mx = lx;
      st.my = ly;
      if (D.audio) D.audio.playNote(0.25, "sine", 0.07);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.mx = lx;
      st.my = ly;
      st.active = pressed;
    },
    onUp(zone, st) {
      st.active = false;
    },
    update(zone, st, dt) {
      const lim = zone.radius - 12;
      for (const s of st.stars) {
        if (st.active) {
          const dx = st.mx - s.x;
          const dy = st.my - s.y;
          const d = Math.hypot(dx, dy) + 6;
          if (d < 120) {
            // Attire à moyenne distance, repousse très près
            const f = d < 32 ? -180 : 140;
            s.vx += (dx / d) * f * dt;
            s.vy += (dy / d) * f * dt;
          }
        }
        s.vx *= Math.exp(-1.1 * dt);
        s.vy *= Math.exp(-1.1 * dt);
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const d = Math.hypot(s.x, s.y);
        if (d > lim && d > 0.001) {
          const nx = s.x / d;
          const ny = s.y / d;
          s.x = nx * lim;
          s.y = ny * lim;
          const dot = s.vx * nx + s.vy * ny;
          if (dot > 0) {
            s.vx -= 1.8 * dot * nx;
            s.vy -= 1.8 * dot * ny;
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#818cf8", bg: "rgba(12, 14, 30, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      // Fils lumineux entre étoiles proches
      for (let i = 0; i < st.stars.length; i++) {
        const a = st.stars[i];
        for (let j = i + 1; j < st.stars.length; j++) {
          const b = st.stars[j];
          const d = Math.hypot(b.x - a.x, b.y - a.y);
          if (d < 78) {
            const alpha = (1 - d / 78) * 0.72;
            ctx.strokeStyle = `rgba(129, 140, 248, ${alpha.toFixed(2)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
        if (st.active) {
          const dm = Math.hypot(st.mx - a.x, st.my - a.y);
          if (dm < 90) {
            ctx.strokeStyle = `rgba(196, 181, 253, ${((1 - dm / 90) * 0.9).toFixed(2)})`;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(st.mx, st.my);
            ctx.lineTo(a.x, a.y);
            ctx.stroke();
          }
        }
      }

      for (const s of st.stars) {
        ctx.fillStyle = `hsl(${s.hue}, 95%, 78%)`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 15. SERPENTS VIVANTS YELLOWTAIL (inspiré de minigame14_pietr/yellowtail_doodle_loop)
  // =========================================================================
  D.toys.yellowtail_worms = {
    create(zone, rng) {
      // Un petit serpent de démo déjà vivant
      const demo = [];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 1.4;
        demo.push({ x: Math.cos(a) * 42, y: Math.sin(a) * 32 });
      }
      return {
        worms: [{ pts: demo, dx: 26, dy: 18, hue: 145 + rng() * 60 }],
        drawing: null,
      };
    },
    onDown(zone, st, lx, ly) {
      const w = { pts: [{ x: lx, y: ly }], dx: 0, dy: 0, hue: Math.random() * 360 };
      st.drawing = w;
      st.worms.push(w);
      if (st.worms.length > 6) st.worms.shift();
      if (D.audio) D.audio.playPop(480);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed || !st.drawing) return;
      const pts = st.drawing.pts;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(lx - last.x, ly - last.y) > 7) {
        pts.push({ x: lx, y: ly });
        if (pts.length > 26) pts.shift();
      }
    },
    onUp(zone, st) {
      if (st.drawing && st.drawing.pts.length >= 2) {
        const pts = st.drawing.pts;
        const first = pts[0];
        const last = pts[pts.length - 1];
        const vx = (last.x - first.x) * 0.9;
        const vy = (last.y - first.y) * 0.9;
        const spd = Math.hypot(vx, vy);
        const norm = spd > 10 ? 55 / spd : 0;
        st.drawing.dx = norm ? vx * norm : 35;
        st.drawing.dy = norm ? vy * norm : 20;
      }
      st.drawing = null;
    },
    update(zone, st, dt, timeSec) {
      const lim = zone.radius - 10;
      for (const w of st.worms) {
        if (w === st.drawing || w.pts.length < 2) continue;
        // Fait avancer le serpent en boucle torique à l'intérieur du pad
        const head = w.pts[w.pts.length - 1];
        const wobble = Math.sin(timeSec * 6 + w.hue) * 18;
        const ang = Math.atan2(w.dy, w.dx);
        let nx = head.x + (w.dx - Math.sin(ang) * wobble) * dt;
        let ny = head.y + (w.dy + Math.cos(ang) * wobble) * dt;
        const d = Math.hypot(nx, ny);
        if (d > lim) {
          // Wrap torique doux de l'autre côté du disque
          nx = -nx * 0.92;
          ny = -ny * 0.92;
        }
        w.pts.push({ x: nx, y: ny });
        if (w.pts.length > 24) w.pts.shift();
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#34d399", bg: "rgba(10, 24, 22, 0.92)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      ctx.lineCap = "round";
      for (const w of st.worms) {
        const n = w.pts.length;
        for (let i = 1; i < n; i++) {
          const a = w.pts[i - 1];
          const b = w.pts[i];
          if (Math.hypot(b.x - a.x, b.y - a.y) > 48) continue; // ignore le saut torique
          const t = i / n;
          const thick = Math.sin(t * Math.PI) * 9 + 1.5;
          ctx.strokeStyle = `hsl(${(w.hue + t * 50) % 360}, 90%, 66%)`;
          ctx.lineWidth = thick;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
      ctx.restore();
    },
  };
})();
