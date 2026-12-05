// Sphère 3D — Glyphes Cinétiques (games/sphere_glyphes_3d/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || { _map: {}, register(id, def) { this._map[id] = def; }, get(id) { return this._map[id]; } };

  const SVG_GLYPHS = [
    [[-50, -50], [0, -70], [50, -50], [30, 40], [-30, 40], [-50, -50]],
    [[-55, 0], [0, -60], [55, 0], [0, 60], [-55, 0]],
    [[-45, -55], [45, -55], [-45, 55], [45, 55]],
    [[0, -65], [55, 45], [-55, 45], [0, -65], [-15, 10], [15, 10]],
    [[-50, -40], [0, -60], [50, -40], [50, 30], [0, 60], [-50, 30], [-50, -40]]
  ];

  function getSafeTop(s, env) {
    return Math.max(108, Number((s && s.safeTop) || (env && env.safeTop)) || 108);
  }

  function getLayout(W, H, top) {
    const minY = top + 40;
    const cx = W * 0.5;
    const cy = minY + Math.max(120, H - minY) * 0.5;
    const radius = Math.max(92, Math.min(W, Math.max(180, H - minY)) * 0.36);
    return { cx, cy, radius, minY };
  }

  function buildSphere() {
    const squares = [];
    for (let i = 0; i < 140; i++) {
      const phi = Math.acos(1 - 2 * (i + 0.5) / 140);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      squares.push({
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.sin(phi) * Math.sin(theta),
        z: Math.cos(phi),
        s: 7 + (i % 5) * 2
      });
    }
    return squares;
  }

  function project3D(nx, ny, nz, s) {
    const cy = Math.cos(s.rotY);
    const sy = Math.sin(s.rotY);
    const x1 = nx * cy - nz * sy;
    const z1 = nx * sy + nz * cy;
    const cx = Math.cos(s.rotX);
    const sx = Math.sin(s.rotX);
    const y2 = ny * cx - z1 * sx;
    const z2 = ny * sx + z1 * cx;
    const persp = 440 / (440 - z2 * s.radius * 0.55);
    return {
      x: s.cx + x1 * s.radius * persp,
      y: s.cy + y2 * s.radius * persp,
      z: z2,
      scale: persp
    };
  }

  function assignParticleTargets(s) {
    const stroke = SVG_GLYPHS[s.curGlyphIdx];
    const kScale = s.radius / 175;
    for (let i = 0; i < s.particles.length; i++) {
      const t = (i / s.particles.length) * (stroke.length - 1);
      const k = Math.min(stroke.length - 2, Math.floor(t));
      const frac = t - k;
      const gx = stroke[k][0] + (stroke[k + 1][0] - stroke[k][0]) * frac;
      const gy = stroke[k][1] + (stroke[k + 1][1] - stroke[k][1]) * frac;
      s.particles[i].tx = s.cx + gx * kScale;
      s.particles[i].ty = s.cy + gy * kScale;
    }
  }

  function loadNextGlyph(s) {
    s.curGlyphIdx = (s.curGlyphIdx + 1) % SVG_GLYPHS.length;
    s.beacons = [];
    for (let i = 0; i < 3; i++) {
      const phi = 0.65 + Math.random() * (Math.PI - 1.3);
      const theta = Math.random() * Math.PI * 2;
      s.beacons.push({
        nx: Math.sin(phi) * Math.cos(theta),
        ny: Math.sin(phi) * Math.sin(theta),
        nz: Math.cos(phi),
        locked: false
      });
    }
    assignParticleTargets(s);
    s.coherence = 0;
  }

  window.DinoAlienGames.register("sphere_glyphes_3d", {
    init(env) {
      const p = env.params || {};
      const W = env.W || 600;
      const H = env.H || 600;
      const safeTop = getSafeTop(null, env);
      const layout = getLayout(W, H, safeTop);
      const targetGlyphs = Math.max(3, Math.floor(Number(p.targetGlyphs) || 6));

      const particles = [];
      for (let i = 0; i < 84; i++) {
        particles.push({
          x: layout.cx + (Math.random() - 0.5) * layout.radius * 1.8,
          y: layout.cy + (Math.random() - 0.5) * layout.radius * 1.8,
          vx: 0,
          vy: 0,
          tx: layout.cx,
          ty: layout.cy
        });
      }

      const s = {
        W,
        H,
        safeTop,
        cx: layout.cx,
        cy: layout.cy,
        radius: layout.radius,
        rotX: 0,
        rotY: 0,
        targetRotX: 0,
        targetRotY: 0,
        sphereSquares: buildSphere(),
        particles,
        beacons: [],
        curGlyphIdx: -1,
        coherence: 0,
        stabilized: 0,
        targetGlyphs,
        score: 0,
        dinosSaved: 0,
        bursts: [],
        time: 0,
        ended: false
      };
      loadNextGlyph(s);
      return s;
    },
    resize(s, W, H) {
      s.W = W;
      s.H = H;
      const top = getSafeTop(s);
      const layout = getLayout(W, H, top);
      const oldCx = s.cx;
      const oldCy = s.cy;
      s.cx = layout.cx;
      s.cy = layout.cy;
      s.radius = layout.radius;
      for (const pt of s.particles) {
        pt.x += s.cx - oldCx;
        pt.y += s.cy - oldCy;
      }
      assignParticleTargets(s);
    },
    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, dt || 0));
      if (s.ended) return;

      s.time += dt;

      let kx = 0;
      let ky = 0;
      if (input.keys.left) kx -= 1;
      if (input.keys.right) kx += 1;
      if (input.keys.up) ky -= 1;
      if (input.keys.down) ky += 1;

      if (kx !== 0 || ky !== 0) {
        s.targetRotY += kx * 2.7 * dt;
        s.targetRotX += ky * 2.7 * dt;
      } else if (input.down) {
        s.targetRotY += (input.dx || 0) * 0.011;
        s.targetRotX += (input.dy || 0) * 0.011;
      }

      s.rotX += (s.targetRotX - s.rotX) * Math.min(1, dt * 8);
      s.rotY += (s.targetRotY - s.rotY) * Math.min(1, dt * 8);

      const autoDist = 33 * (s.radius / 175);
      const pulseDist = 52 * (s.radius / 175);
      const pulsed = input.justKeys.action || input.justDown;

      let lockedCount = 0;
      for (const b of s.beacons) {
        if (!b.locked) {
          const pr = project3D(b.nx, b.ny, b.nz, s);
          const dist = Math.hypot(pr.x - s.cx, pr.y - s.cy);
          if (pr.z > 0.12 && (dist < autoDist || (pulsed && dist < pulseDist))) {
            b.locked = true;
            s.score += 20;
            api.addScore(20);
            s.bursts.push({ x: pr.x, y: pr.y, r: 10, life: 1, col: "#4ade80" });
            if (api && api.audio) api.audio.playNote(520 + lockedCount * 110, 0.07, "sine");
          }
        }
        if (b.locked) lockedCount += 1;
      }

      s.coherence = s.beacons.length ? lockedCount / s.beacons.length : 0;

      // Particules cinetiques wNFx
      for (let i = 0; i < s.particles.length; i++) {
        const pt = s.particles[i];
        if (s.coherence > 0.05) {
          const pull = 3.0 + s.coherence * 10;
          pt.vx += (pt.tx - pt.x) * pull * dt;
          pt.vy += (pt.ty - pt.y) * pull * dt;
        } else {
          pt.vx += Math.cos(s.time * 2 + i) * 44 * dt;
          pt.vy += Math.sin(s.time * 2 + i) * 44 * dt;
        }
        pt.vx *= 0.88;
        pt.vy *= 0.88;
        pt.x += pt.vx * dt * 7.2;
        pt.y += pt.vy * dt * 7.2;
      }

      for (let i = s.bursts.length - 1; i >= 0; i--) {
        s.bursts[i].r += 95 * dt;
        s.bursts[i].life -= 2.4 * dt;
        if (s.bursts[i].life <= 0) s.bursts.splice(i, 1);
      }

      if (lockedCount >= s.beacons.length) {
        s.stabilized += 1;
        s.score += 45;
        api.addScore(45);
        s.dinosSaved += 1;
        api.saveDino(1);
        if (api && api.audio) api.audio.playCoin();
        s.bursts.push({ x: s.cx, y: s.cy, r: 18, life: 1, col: "#38d6ff" });
        api.setProgress(Math.min(1, s.stabilized / s.targetGlyphs));
        if (s.stabilized >= s.targetGlyphs) {
          const bonus = 80;
          s.score += bonus;
          api.addScore(bonus);
          s.ended = true;
          api.win("Glyphes 3D stabilisés !", {
            score: s.score,
            dinosSaved: s.dinosSaved,
            perfect: api.remaining > api.duration * 0.3
          });
          return;
        }
        loadNextGlyph(s);
      } else {
        api.setProgress(Math.min(1, (s.stabilized + s.coherence * 0.8) / s.targetGlyphs));
      }
    },
    draw(ctx, s, drawApi) {
      const top = getSafeTop(s, drawApi);
      const hudY = Math.round(top + 20);

      ctx.fillStyle = "#050a12";
      ctx.fillRect(0, 0, s.W, s.H);

      ctx.strokeStyle = "rgba(56, 214, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, top + 40);
      ctx.lineTo(s.W, top + 40);
      ctx.stroke();

      const halo = ctx.createRadialGradient(s.cx, s.cy, s.radius * 0.5, s.cx, s.cy, s.radius * 1.25);
      halo.addColorStop(0, "rgba(56, 214, 255, 0.08)");
      halo.addColorStop(0.75, "rgba(56, 214, 255, 0.22)");
      halo.addColorStop(1, "rgba(56, 214, 255, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, s.radius * 1.25, 0, Math.PI * 2);
      ctx.fill();

      // Tuiles 3D sWcW
      const proj = s.sphereSquares.map((sq) => ({ sq, p: project3D(sq.x, sq.y, sq.z, s) }));
      proj.sort((a, b) => a.p.z - b.p.z);
      for (let i = 0; i < proj.length; i++) {
        const it = proj[i];
        const alpha = Math.max(0.08, (it.p.z + 1) * 0.34);
        const sz = it.sq.s * it.p.scale * (s.radius / 175);
        ctx.strokeStyle = "rgba(56, 214, 255, " + alpha.toFixed(2) + ")";
        ctx.lineWidth = 1;
        ctx.strokeRect(it.p.x - sz * 0.5, it.p.y - sz * 0.5, sz, sz);
      }

      // Trace vectoriel by9z
      const stroke = SVG_GLYPHS[s.curGlyphIdx];
      const kScale = s.radius / 175;
      const progress = Math.min(1, 0.28 + s.coherence * 0.72);
      ctx.strokeStyle = "rgba(192, 132, 252, 0.65)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(s.cx + stroke[0][0] * kScale, s.cy + stroke[0][1] * kScale);
      const maxSeg = Math.floor((stroke.length - 1) * progress);
      for (let i = 1; i <= maxSeg; i++) {
        ctx.lineTo(s.cx + stroke[i][0] * kScale, s.cy + stroke[i][1] * kScale);
      }
      ctx.stroke();

      // Particules wNFx
      for (const pt of s.particles) {
        ctx.fillStyle = s.coherence > 0.6 ? "#4ade80" : "#fde047";
        ctx.fillRect(pt.x - 1.5, pt.y - 1.5, 3, 3);
      }

      // Balises sur la sphere + fleche guide vers la plus proche
      let nearest = null;
      let nearestDist = Infinity;
      for (const b of s.beacons) {
        const p = project3D(b.nx, b.ny, b.nz, s);
        ctx.save();
        ctx.globalAlpha = p.z < 0 ? 0.25 : 1;
        ctx.fillStyle = b.locked ? "#4ade80" : "#facc15";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, Math.max(6, 9 * p.scale * kScale), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        if (!b.locked) {
          const d = Math.hypot(p.x - s.cx, p.y - s.cy);
          if (d < nearestDist) {
            nearestDist = d;
            nearest = p;
          }
        }
      }

      const retR = Math.max(22, 28 * kScale);
      if (nearest && nearestDist > retR) {
        const ang = Math.atan2(nearest.y - s.cy, nearest.x - s.cx);
        const gx = s.cx + Math.cos(ang) * (retR + 12);
        const gy = s.cy + Math.sin(ang) * (retR + 12);
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(ang);
        ctx.fillStyle = nearest.z < 0 ? "#f87171" : "#facc15";
        ctx.beginPath();
        ctx.moveTo(7, 0);
        ctx.lineTo(-5, -5);
        ctx.lineTo(-5, 5);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Viseur central
      ctx.strokeStyle = "rgba(56, 214, 255, 0.85)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(s.cx, s.cy, retR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(s.cx - 10, s.cy);
      ctx.lineTo(s.cx + 10, s.cy);
      ctx.moveTo(s.cx, s.cy - 10);
      ctx.lineTo(s.cx, s.cy + 10);
      ctx.stroke();

      for (const b of s.bursts) {
        ctx.save();
        ctx.strokeStyle = b.col;
        ctx.globalAlpha = Math.max(0, b.life);
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = "#bae6fd";
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(
        "🌐 " + s.stabilized + "/" + s.targetGlyphs + "  •  Cohérence " + Math.round(s.coherence * 100) + "%",
        20,
        hudY
      );
    }
  });
})();
