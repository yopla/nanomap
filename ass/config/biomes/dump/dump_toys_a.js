// Jouets interactifs 1 à 5 du biome La Décharge :
// 1. tesla_coil (Bobine Tesla)
// 2. vortex_magnet (Grille Magnétique)
// 3. marimo_fuzz (Sphère Poilue)
// 4. cloth_curtain (Toile Déchirable)
// 5. torque_wheel (Roue Dynamo)
(function () {
  const D = (window.DumpBiome = window.DumpBiome || {});
  const U = D.utils;

  // =========================================================================
  // 1. BOBINE TESLA (inspiré de spawn/jeux/minigame5/tesla_arcs.html)
  // =========================================================================
  function buildLightning(x0, y0, x1, y1, jitter, depth, out) {
    if (depth <= 0) {
      out.push([x0, y0, x1, y1]);
      return;
    }
    const mx = (x0 + x1) * 0.5 + (Math.random() - 0.5) * jitter;
    const my = (y0 + y1) * 0.5 + (Math.random() - 0.5) * jitter;
    buildLightning(x0, y0, mx, my, jitter * 0.55, depth - 1, out);
    buildLightning(mx, my, x1, y1, jitter * 0.55, depth - 1, out);
  }

  D.toys.tesla_coil = {
    create(zone, rng) {
      const caps = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + rng() * 0.3;
        caps.push({
          x: Math.cos(a) * (zone.radius * 0.68),
          y: Math.sin(a) * (zone.radius * 0.68),
          charge: 0,
        });
      }
      return {
        tx: 0,
        ty: 0,
        active: false,
        charge: 0,
        caps,
        sparks: [],
        arcTimer: 0,
      };
    },
    onDown(zone, st, lx, ly) {
      st.active = true;
      st.tx = lx;
      st.ty = ly;
      st.charge = Math.min(1, st.charge + 0.35);
      if (D.audio) D.audio.playZap();
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 90;
        st.sparks.push({ x: lx, y: ly, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.45 });
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.tx = lx;
      st.ty = ly;
      if (pressed) {
        st.active = true;
        st.charge = Math.min(1, st.charge + 0.04);
        if (Math.random() < 0.22 && D.audio) D.audio.playZap();
      }
    },
    onUp(zone, st) {
      st.active = false;
    },
    update(zone, st, dt) {
      st.arcTimer += dt;
      if (!st.active) st.charge = Math.max(0, st.charge - dt * 0.9);
      for (const c of st.caps) {
        if (st.active && Math.hypot(st.tx - c.x, st.ty - c.y) < 52) {
          c.charge = Math.min(1, c.charge + dt * 3.5);
        } else {
          c.charge = Math.max(0, c.charge - dt * 0.55);
        }
      }
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const p = st.sparks[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.exp(-4 * dt);
        p.vy *= Math.exp(-4 * dt);
        p.life -= dt;
        if (p.life <= 0) st.sparks.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#38bdf8", bg: "rgba(10, 16, 28, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      // Anneaux conducteurs
      ctx.strokeStyle = "rgba(56, 189, 248, 0.16)";
      ctx.lineWidth = 1.2;
      for (const rr of [0.35, 0.68]) {
        ctx.beginPath();
        ctx.arc(0, 0, zone.radius * rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Condensateurs périphériques
      for (const c of st.caps) {
        ctx.fillStyle = c.charge > 0.15 ? `rgba(56, 189, 248, ${0.35 + c.charge * 0.65})` : "#334155";
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8 + c.charge * 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Éclairs ramifiés vers le doigt ou vers un condensateur proche
      const drawArc = (x0, y0, x1, y1, col, w) => {
        const segs = [];
        buildLightning(x0, y0, x1, y1, 22, 3, segs);
        ctx.strokeStyle = col;
        ctx.lineWidth = w;
        ctx.beginPath();
        for (const s of segs) {
          ctx.moveTo(s[0], s[1]);
          ctx.lineTo(s[2], s[3]);
        }
        ctx.stroke();
      };

      if (st.active) {
        drawArc(0, 0, st.tx, st.ty, "rgba(56, 189, 248, 0.45)", 6);
        drawArc(0, 0, st.tx, st.ty, "#e0f2fe", 2);
        for (const c of st.caps) {
          if (Math.hypot(st.tx - c.x, st.ty - c.y) < 64) {
            drawArc(st.tx, st.ty, c.x, c.y, "#38bdf8", 1.8);
          }
        }
        ctx.fillStyle = "rgba(186, 230, 253, 0.55)";
        ctx.beginPath();
        ctx.arc(st.tx, st.ty, 9 + Math.sin(timeSec * 30) * 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (Math.sin(timeSec * 5 + zone.seed) > 0.72) {
        const c = st.caps[Math.floor(timeSec * 3) % st.caps.length];
        drawArc(0, 0, c.x, c.y, "rgba(56, 189, 248, 0.5)", 1.5);
      }

      // Étincelles
      for (const p of st.sparks) {
        ctx.fillStyle = `rgba(186, 230, 253, ${U.clamp(p.life * 2.2, 0, 1)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bobine centrale
      const glow = 18 + st.charge * 10 + Math.sin(timeSec * 9) * 2;
      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, glow);
      g.addColorStop(0, "#e0f2fe");
      g.addColorStop(0.5, "#38bdf8");
      g.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, glow, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#b45309";
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fde68a";
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.restore();
    },
  };

  // =========================================================================
  // 2. GRILLE MAGNÉTIQUE (inspiré de spawn/jeux/minigame5/vortex_magnet.html)
  // =========================================================================
  D.toys.vortex_magnet = {
    create(zone) {
      const cols = 7;
      const rows = 7;
      const span = zone.radius * 1.42;
      const pts = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const hx = (c / (cols - 1) - 0.5) * span;
          const hy = (r / (rows - 1) - 0.5) * span;
          pts.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0 });
        }
      }
      return { cols, rows, pts, mx: 0, my: 0, active: false, repel: false };
    },
    onDown(zone, st, lx, ly) {
      st.active = true;
      st.mx = lx;
      st.my = ly;
      st.repel = !st.repel;
      // Onde de choc radiale au clic
      for (const p of st.pts) {
        const dx = p.x - lx;
        const dy = p.y - ly;
        const d = Math.hypot(dx, dy) + 1;
        if (d < 110) {
          const push = (1 - d / 110) * (st.repel ? 260 : -220);
          p.vx += (dx / d) * push;
          p.vy += (dy / d) * push;
        }
      }
      if (D.audio) D.audio.playPop(st.repel ? 420 : 280);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      st.mx = lx;
      st.my = ly;
      st.active = pressed;
      if (!pressed) {
        // Légère réaction au survol desktop
        for (const p of st.pts) {
          const dx = p.x - lx;
          const dy = p.y - ly;
          const d = Math.hypot(dx, dy) + 1;
          if (d < 65) {
            p.vx += vx * 0.25 * (1 - d / 65);
            p.vy += vy * 0.25 * (1 - d / 65);
          }
        }
      }
    },
    onUp(zone, st) {
      st.active = false;
    },
    update(zone, st, dt) {
      for (const p of st.pts) {
        // Rappel élastique vers position d'origine
        let fx = (p.hx - p.x) * 48;
        let fy = (p.hy - p.y) * 48;
        if (st.active) {
          const dx = st.mx - p.x;
          const dy = st.my - p.y;
          const d = Math.hypot(dx, dy) + 8;
          if (d < 120) {
            const sign = st.repel ? -1 : 1;
            const mag = sign * 9500 / (d * d + 240);
            fx += dx * mag;
            fy += dy * mag;
          }
        }
        p.vx = (p.vx + fx * dt) * Math.exp(-5.5 * dt);
        p.vy = (p.vy + fy * dt) * Math.exp(-5.5 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#c084fc", bg: "rgba(18, 12, 28, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      const { cols, rows, pts } = st;
      ctx.strokeStyle = st.repel ? "rgba(244, 114, 182, 0.55)" : "rgba(192, 132, 252, 0.58)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const p = pts[r * cols + c];
          if (c < cols - 1) {
            const pr = pts[r * cols + c + 1];
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pr.x, pr.y);
          }
          if (r < rows - 1) {
            const pb = pts[(r + 1) * cols + c];
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pb.x, pb.y);
          }
        }
      }
      ctx.stroke();

      for (const p of pts) {
        const disp = Math.hypot(p.x - p.hx, p.y - p.hy);
        ctx.fillStyle = disp > 10 ? "#f0abfc" : "#a855f7";
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.5 + Math.min(3, disp * 0.08), 0, Math.PI * 2);
        ctx.fill();
      }

      if (st.active) {
        ctx.strokeStyle = st.repel ? "#f472b6" : "#38bdf8";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(st.mx, st.my, 14 + Math.sin(timeSec * 14) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    },
  };

  // =========================================================================
  // 3. SPHÈRE POILUE / MARIMO (inspiré de spawn/jeux/minigame7/marimo_fuzz.html)
  // =========================================================================
  D.toys.marimo_fuzz = {
    create(zone, rng) {
      const hairs = [];
      const count = 64;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.06;
        const rBase = 28 + rng() * 34;
        hairs.push({
          bx: Math.cos(a) * rBase,
          by: Math.sin(a) * rBase,
          baseAngle: a,
          angle: a,
          angVel: 0,
          len: 22 + rng() * 18,
          hue: 105 + rng() * 48,
        });
      }
      return { hairs, spin: 0, spinVel: 0, blink: 0 };
    },
    onDown(zone, st, lx, ly) {
      st.blink = 0.25;
      if (D.audio) D.audio.playPop(520);
      for (const h of st.hairs) {
        const d = Math.hypot(lx - h.bx, ly - h.by);
        if (d < 65) {
          h.angVel += (Math.random() - 0.5) * 24;
        }
      }
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const mult = pressed ? 1.0 : 0.45;
      const spd = Math.hypot(vx, vy);
      if (spd < 5) return;
      const dir = Math.atan2(vy, vx);
      for (const h of st.hairs) {
        const d = Math.hypot(lx - h.bx, ly - h.by);
        if (d < 56) {
          const diff = ((dir - h.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
          h.angVel += diff * mult * 14 * (1 - d / 56);
        }
      }
      if (pressed && Math.random() < 0.14 && D.audio) D.audio.playSpark();
    },
    onUp() {},
    update(zone, st, dt, timeSec) {
      if (st.blink > 0) st.blink = Math.max(0, st.blink - dt);
      for (const h of st.hairs) {
        const target = h.baseAngle + Math.sin(timeSec * 2.2 + h.baseAngle * 3) * 0.12;
        const diff = ((target - h.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        h.angVel += diff * 18 * dt;
        h.angVel *= Math.exp(-4.2 * dt);
        h.angle += h.angVel * dt;
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#4ade80", bg: "rgba(12, 26, 20, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      // Corps doux central
      const grad = ctx.createRadialGradient(-12, -12, 8, 0, 0, 62);
      grad.addColorStop(0, "#4ade80");
      grad.addColorStop(0.65, "#15803d");
      grad.addColorStop(1, "#064e3b");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();

      // Fibres directionnelles ébouriffables
      ctx.lineCap = "round";
      for (const h of st.hairs) {
        const ex = h.bx + Math.cos(h.angle) * h.len;
        const ey = h.by + Math.sin(h.angle) * h.len;
        ctx.strokeStyle = `hsl(${h.hue}, 78%, 62%)`;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(h.bx, h.by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }

      // Petits yeux kawaii au centre
      const eyeH = st.blink > 0 ? 1.5 : 6;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.ellipse(-14, -4, 6, eyeH, 0, 0, Math.PI * 2);
      ctx.ellipse(14, -4, 6, eyeH, 0, 0, Math.PI * 2);
      ctx.fill();
      if (st.blink <= 0) {
        ctx.fillStyle = "#0f172a";
        ctx.beginPath();
        ctx.arc(-13, -4, 3, 0, Math.PI * 2);
        ctx.arc(15, -4, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 4. TOILE DÉCHIRABLE (inspiré de spawn/jeux/minigame7/cloth_cut.html)
  // =========================================================================
  function buildCloth(zone) {
    const cols = 8;
    const rows = 7;
    const spanX = zone.radius * 1.32;
    const spanY = zone.radius * 1.24;
    const pts = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = (c / (cols - 1) - 0.5) * spanX;
        const y = (r / (rows - 1) - 0.5) * spanY;
        pts.push({ x, y, ox: x, oy: y, pinned: r === 0 });
      }
    }
    const links = [];
    const restX = spanX / (cols - 1);
    const restY = spanY / (rows - 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (c < cols - 1) links.push({ a: idx, b: idx + 1, rest: restX, alive: true });
        if (r < rows - 1) links.push({ a: idx, b: idx + cols, rest: restY, alive: true });
      }
    }
    return { pts, links, brokenCount: 0, repairTimer: 0 };
  }

  D.toys.cloth_curtain = {
    create(zone) {
      return buildCloth(zone);
    },
    onDown(zone, st, lx, ly) {
      for (const p of st.pts) {
        if (p.pinned) continue;
        const d = Math.hypot(p.x - lx, p.y - ly);
        if (d < 44) {
          p.x += (p.x - lx) * 0.25;
          p.y += (p.y - ly) * 0.25;
        }
      }
      if (D.audio) D.audio.playPop(300);
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      const spd = Math.hypot(vx, vy);
      for (const p of st.pts) {
        if (p.pinned) continue;
        const d = Math.hypot(p.x - lx, p.y - ly);
        if (d < 36) {
          const f = (1 - d / 36) * (pressed ? 0.14 : 0.04);
          p.x += vx * f * 0.05;
          p.y += vy * f * 0.05;
        }
      }
      // Un glissement rapide coupe les fils !
      if (pressed && spd > 220) {
        for (const lk of st.links) {
          if (!lk.alive) continue;
          const pa = st.pts[lk.a];
          const pb = st.pts[lk.b];
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          if (Math.hypot(mx - lx, my - ly) < 18) {
            lk.alive = false;
            st.brokenCount++;
            st.repairTimer = 4.2;
            if (D.audio) D.audio.playSpark();
          }
        }
      }
    },
    onUp() {},
    update(zone, st, dt, timeSec) {
      if (st.brokenCount > 0) {
        st.repairTimer -= dt;
        if (st.repairTimer <= 0) {
          const fresh = buildCloth(zone);
          st.pts = fresh.pts;
          st.links = fresh.links;
          st.brokenCount = 0;
          st.repairTimer = 0;
          return;
        }
      }
      const wind = Math.sin(timeSec * 1.9 + zone.seed) * 18;
      for (const p of st.pts) {
        if (p.pinned) continue;
        const vx = (p.x - p.ox) * 0.96;
        const vy = (p.y - p.oy) * 0.96;
        p.ox = p.x;
        p.oy = p.y;
        p.x += vx + wind * dt * dt * 3;
        p.y += vy + 240 * dt * dt;
        // Confinement au cercle
        const rad = Math.hypot(p.x, p.y);
        if (rad > zone.radius - 8) {
          p.x = (p.x / rad) * (zone.radius - 8);
          p.y = (p.y / rad) * (zone.radius - 8);
        }
      }
      // 3 itérations de contraintes Verlet
      for (let it = 0; it < 3; it++) {
        for (const lk of st.links) {
          if (!lk.alive) continue;
          const a = st.pts[lk.a];
          const b = st.pts[lk.b];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const d = Math.hypot(dx, dy) || 0.001;
          const diff = (d - lk.rest) / d;
          if (!a.pinned && !b.pinned) {
            a.x += dx * diff * 0.5;
            a.y += dy * diff * 0.5;
            b.x -= dx * diff * 0.5;
            b.y -= dy * diff * 0.5;
          } else if (!a.pinned) {
            a.x += dx * diff;
            a.y += dy * diff;
          } else if (!b.pinned) {
            b.x -= dx * diff;
            b.y -= dy * diff;
          }
        }
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#fb923c", bg: "rgba(26, 16, 14, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);
      ctx.beginPath();
      ctx.arc(0, 0, zone.radius - 2, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const lk of st.links) {
        if (!lk.alive) continue;
        const a = st.pts[lk.a];
        const b = st.pts[lk.b];
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();

      for (const p of st.pts) {
        if (p.pinned) {
          ctx.fillStyle = "#fde68a";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    },
  };

  // =========================================================================
  // 5. ROUE DYNAMO (inspiré de spawn/jeux/extra1/ext1_torque_safe_wheel.html)
  // =========================================================================
  D.toys.torque_wheel = {
    create() {
      return { angle: 0, omega: 0.6, lastAngle: 0, dragging: false, energy: 0, sparks: [] };
    },
    onDown(zone, st, lx, ly) {
      st.dragging = true;
      st.lastAngle = Math.atan2(ly, lx);
      if (D.audio) D.audio.playClang();
    },
    onMove(zone, st, lx, ly, vx, vy, pressed) {
      if (!pressed) return;
      // Produit vectoriel r x v pour un vrai couple de rotation !
      const rSq = lx * lx + ly * ly + 120;
      const torque = (lx * vy - ly * vx) / rSq;
      st.omega = U.clamp(st.omega + torque * 0.42, -24, 24);
      if (Math.abs(st.omega) > 6 && Math.random() < 0.25) {
        const a = Math.random() * Math.PI * 2;
        st.sparks.push({
          x: Math.cos(a) * (zone.radius * 0.68),
          y: Math.sin(a) * (zone.radius * 0.68),
          vx: -Math.sin(a) * st.omega * 14,
          vy: Math.cos(a) * st.omega * 14,
          life: 0.4,
        });
        if (D.audio) D.audio.playSpark();
      }
    },
    onUp(zone, st) {
      st.dragging = false;
    },
    update(zone, st, dt) {
      st.angle += st.omega * dt;
      st.omega *= Math.exp(-0.85 * dt);
      const targetEnergy = U.clamp(Math.abs(st.omega) / 14, 0, 1);
      st.energy = U.lerp(st.energy, targetEnergy, U.clamp(dt * 6, 0, 1));
      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const s = st.sparks[i];
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.life -= dt;
        if (s.life <= 0) st.sparks.splice(i, 1);
      }
    },
    draw(ctx, zone, st, timeSec) {
      U.drawToyPadFrame(ctx, zone, timeSec, { accent: "#facc15", bg: "rgba(24, 20, 12, 0.9)" });
      ctx.save();
      ctx.translate(zone.x, zone.y);

      // Ampoules néon périphériques alimentées par la dynamo
      const bulbs = 12;
      const lit = Math.round(st.energy * bulbs);
      for (let i = 0; i < bulbs; i++) {
        const a = (i / bulbs) * Math.PI * 2 - Math.PI * 0.5;
        const bx = Math.cos(a) * (zone.radius * 0.84);
        const by = Math.sin(a) * (zone.radius * 0.84);
        const on = i < lit;
        ctx.fillStyle = on ? `hsl(${45 + i * 12}, 96%, 60%)` : "#334155";
        ctx.beginPath();
        ctx.arc(bx, by, on ? 6.5 : 4.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Volant cranté rotatif
      ctx.save();
      ctx.rotate(st.angle);
      const rWheel = zone.radius * 0.64;
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 0, rWheel, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, rWheel, 0, Math.PI * 2);
      ctx.stroke();

      // Rayons + poignée
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * rWheel, Math.sin(a) * rWheel);
        ctx.stroke();
      }
      // Poignée rouge bien visible
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(rWheel * 0.72, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Moyeu central
      ctx.fillStyle = st.energy > 0.5 ? "#fef08a" : "#64748b";
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      for (const s of st.sparks) {
        ctx.fillStyle = `rgba(253, 224, 71, ${U.clamp(s.life * 2.5, 0, 1)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    },
  };
})();
