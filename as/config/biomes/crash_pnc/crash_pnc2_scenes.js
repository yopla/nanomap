// Rendu des 3 tableaux et particules de la 2e épave PnC : Sonde Sélène (config/biomes/crash_pnc/crash_pnc2_scenes.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r || 0, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function spawnFlake(state, x, y) {
    if (state.flakes.length > 65) return;
    state.flakes.push({
      x: x + (Math.random() - 0.5) * 320,
      y: y - Math.random() * 40,
      vx: (Math.random() - 0.5) * 18,
      vy: 18 + Math.random() * 28,
      r: 1.5 + Math.random() * 2.5,
      life: 0,
      maxLife: 2.4 + Math.random() * 1.8,
    });
  }

  function spawnSpark(state, x, y, color) {
    if (state.sparks.length > 55) return;
    const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
    const spd = 55 + Math.random() * 120;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 16,
      life: 0,
      maxLife: 0.4 + Math.random() * 0.4,
      color: color || "#fbbf24",
    });
  }

  function spawnConfettiBurst(state, x, y, count) {
    const palette = ["#818cf8", "#fbbf24", "#fb7185", "#4ade80", "#38f2e6"];
    const n = count || 32;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 240;
      state.confetti.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 120,
        size: 4 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 10,
        life: 0,
        maxLife: 1.5 + Math.random() * 1.1,
        color: palette[i % palette.length],
      });
    }
  }

  function addRipple(state, x, y, color) {
    state.ripples.push({
      x,
      y,
      r: 6,
      life: 0,
      maxLife: 0.55,
      color: color || "#fbbf24",
    });
  }

  function updateParticles(state, dt, _timeSec) {
    if (state.scene === "hull") {
      if (Math.random() < dt * 6) spawnFlake(state, 640, 120);
      if (!state.hasLens && Math.random() < dt * 4) spawnSpark(state, 495, 510, "#fbbf24");
      if (state.solved && Math.random() < dt * 4) spawnSpark(state, 170, 445, "#4ade80");
    } else if (state.scene === "lab") {
      if (!state.lensPlaced && Math.random() < dt * 9) spawnFlake(state, 515, 360);
      if (state.lensPlaced && Math.random() < dt * 7) spawnSpark(state, 515, 420, "#38f2e6");
    } else if (state.scene === "bridge") {
      if (Math.random() < dt * 4) spawnSpark(state, 420, 240, "#818cf8");
    }

    for (let i = state.flakes.length - 1; i >= 0; i--) {
      const p = state.flakes[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.life >= p.maxLife) state.flakes.splice(i, 1);
    }
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 240 * dt;
      if (s.life >= s.maxLife) state.sparks.splice(i, 1);
    }
    for (let i = state.confetti.length - 1; i >= 0; i--) {
      const c = state.confetti[i];
      c.life += dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy += 320 * dt;
      c.rot += c.vrot * dt;
      if (c.life >= c.maxLife) state.confetti.splice(i, 1);
    }
    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.life += dt;
      r.r += 58 * dt;
      if (r.life >= r.maxLife) state.ripples.splice(i, 1);
    }
  }

  function drawAuroraSky(ctx, state, timeSec) {
    const SM = C.pnc2StateMod;
    const grad = ctx.createLinearGradient(0, 0, 0, SM.STAGE_H);
    grad.addColorStop(0, "#090f24");
    grad.addColorStop(0.55, "#151e3d");
    grad.addColorStop(1, "#1b2848");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SM.STAGE_W, SM.STAGE_H);

    // Stars
    for (const st of state.stars) {
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(timeSec * st.speed + st.phase));
      ctx.fillStyle = `rgba(226, 238, 255, ${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Aurora ribbons
    ctx.save();
    for (let band = 0; band < 2; band++) {
      ctx.beginPath();
      ctx.moveTo(0, 140 + band * 45);
      for (let x = 0; x <= SM.STAGE_W; x += 64) {
        const y = 125 + band * 42 + Math.sin(x * 0.007 + timeSec * (0.6 + band * 0.3)) * 28;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(SM.STAGE_W, 0);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.fillStyle = band === 0 ? "rgba(56, 242, 230, 0.08)" : "rgba(129, 140, 248, 0.09)";
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHotspotHighlights(ctx, state, timeSec) {
    const SM = C.pnc2StateMod;
    const hotspots = SM.getHotspotsForScene(state);
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 4.5);
    for (const hs of hotspots) {
      const hovered = state.hoveredHotspotId === hs.id;
      const col = hs.kind === "exit"
        ? "rgba(56, 242, 230, "
        : (hs.kind === "pickup" ? "rgba(251, 191, 36, " : "rgba(129, 140, 248, ");
      ctx.save();
      ctx.strokeStyle = col + (hovered ? "0.85)" : (0.18 + pulse * 0.14).toFixed(2) + ")");
      ctx.lineWidth = hovered ? 2.8 : 1.5;
      ctx.setLineDash(hovered ? [] : [8, 6]);
      roundRectPath(ctx, hs.x, hs.y, hs.w, hs.h, 12);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHullScene(ctx, state, timeSec) {
    const SM = C.pnc2StateMod;
    drawAuroraSky(ctx, state, timeSec);

    // Distant icy peaks
    ctx.fillStyle = "#1c2646";
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(190, 390);
    ctx.lineTo(390, 475);
    ctx.lineTo(660, 360);
    ctx.lineTo(960, 470);
    ctx.lineTo(1160, 385);
    ctx.lineTo(1280, 490);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();

    // Lunar snow/regolith ground
    const groundGrad = ctx.createLinearGradient(0, 480, 0, SM.STAGE_H);
    groundGrad.addColorStop(0, "#334155");
    groundGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, 495, SM.STAGE_W, SM.STAGE_H - 495);

    // Sonde Sélène golden hull tilted in ice
    ctx.save();
    ctx.translate(820, 395);
    ctx.rotate(-0.08);
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 3;
    roundRectPath(ctx, -290, -110, 560, 210, 42);
    ctx.fill();
    ctx.stroke();

    // Golden solar stripes
    ctx.fillStyle = "rgba(251, 191, 36, 0.22)";
    roundRectPath(ctx, -260, -86, 480, 36, 12);
    ctx.fill();

    // Lab breach door
    ctx.fillStyle = "#0f172a";
    roundRectPath(ctx, -100, -36, 155, 160, 22);
    ctx.fill();
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Dome glass canopy on right
    ctx.fillStyle = state.solved ? "rgba(74, 222, 128, 0.35)" : "rgba(129, 140, 248, 0.32)";
    ctx.strokeStyle = "#93c5fd";
    ctx.beginPath();
    ctx.arc(200, -90, 95, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Distress dish (left)
    ctx.save();
    ctx.translate(168, 495);
    ctx.fillStyle = "#475569";
    ctx.fillRect(-10, -25, 20, 80);
    ctx.beginPath();
    ctx.arc(0, -45, 42, Math.PI * 0.15, Math.PI * 0.85);
    ctx.strokeStyle = state.solved ? "#4ade80" : "#fbbf24";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = state.solved ? "#4ade80" : "#fb7185";
    ctx.beginPath();
    ctx.arc(0, -45, 6 + Math.sin(timeSec * 6) * 1.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Broken solar wing / prism mirror
    ctx.save();
    ctx.translate(492, 518);
    ctx.fillStyle = "#1e3a5f";
    ctx.strokeStyle = "#60a5fa";
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, -64, -36, 128, 72, 10);
    ctx.fill();
    ctx.stroke();
    if (!state.hasLens) {
      const shimmer = 0.65 + 0.35 * Math.sin(timeSec * 5);
      ctx.fillStyle = `rgba(251, 191, 36, ${shimmer.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.lineTo(20, 0);
      ctx.lineTo(0, 22);
      ctx.lineTo(-20, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawLabScene(ctx, state, timeSec) {
    const SM = C.pnc2StateMod;
    // Interior cryo-lab backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, SM.STAGE_H);
    bg.addColorStop(0, "#0b132b");
    bg.addColorStop(0.6, "#162447");
    bg.addColorStop(1, "#1f4068");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, SM.STAGE_W, SM.STAGE_H);

    // Metallic arches
    ctx.strokeStyle = "rgba(129, 140, 248, 0.25)";
    ctx.lineWidth = 6;
    for (let x = 180; x <= 1100; x += 230) {
      ctx.beginPath();
      ctx.arc(x, 420, 190, Math.PI, 0);
      ctx.stroke();
    }

    // Floor
    ctx.fillStyle = "#182848";
    ctx.fillRect(0, 520, SM.STAGE_W, 200);
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(SM.STAGE_W, 520);
    ctx.stroke();

    // Star mural (top center-right)
    ctx.save();
    ctx.fillStyle = state.lensPlaced ? "rgba(15, 23, 42, 0.92)" : "rgba(15, 23, 42, 0.55)";
    ctx.strokeStyle = state.lensPlaced ? "#fbbf24" : "#475569";
    ctx.lineWidth = 3;
    roundRectPath(ctx, 615, 122, 245, 215, 18);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    if (state.lensPlaced) {
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 16px system-ui, sans-serif";
      ctx.fillText("FRESQUE STELLAIRE", 737, 158);
      for (let i = 0; i < 3; i++) {
        const g = SM.GLYPHS[SM.TARGET_CODE[i]];
        ctx.fillStyle = g.color;
        ctx.font = "900 42px system-ui, sans-serif";
        ctx.fillText(g.symbol, 668 + i * 69, 238);
      }
    } else {
      ctx.fillStyle = "#64748b";
      ctx.font = "700 15px system-ui, sans-serif";
      ctx.fillText("Fresque éteinte (sombre)", 737, 230);
    }
    ctx.restore();

    // Laser emitter (left)
    ctx.save();
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = state.lensPlaced ? "#fbbf24" : "#64748b";
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, 224, 348, 124, 145, 14);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = state.lensPlaced ? "#fbbf24" : "#1e293b";
    ctx.beginPath();
    ctx.arc(322, 412, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Cryo capsule (center-left)
    ctx.save();
    ctx.fillStyle = state.lensPlaced ? "rgba(56, 242, 230, 0.18)" : "rgba(147, 197, 253, 0.42)";
    ctx.strokeStyle = state.lensPlaced ? "#38f2e6" : "#bae6fd";
    ctx.lineWidth = 3;
    roundRectPath(ctx, 456, 378, 120, 134, 16);
    ctx.fill();
    ctx.stroke();
    if (!state.lensPlaced) {
      // Ice shards over capsule
      ctx.fillStyle = "rgba(224, 242, 254, 0.65)";
      ctx.beginPath();
      ctx.moveTo(465, 505);
      ctx.lineTo(492, 395);
      ctx.lineTo(518, 495);
      ctx.lineTo(548, 388);
      ctx.lineTo(568, 505);
      ctx.closePath();
      ctx.fill();
    } else if (!state.hasKey) {
      ctx.font = "34px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🔑", 516, 444 + Math.sin(timeSec * 4) * 3);
    }
    ctx.restore();

    // Prismatic laser beam when lensPlaced
    if (state.lensPlaced) {
      ctx.save();
      ctx.strokeStyle = "rgba(251, 191, 36, 0.85)";
      ctx.lineWidth = 6 + Math.sin(timeSec * 14) * 1.5;
      ctx.beginPath();
      ctx.moveTo(340, 412);
      ctx.lineTo(516, 444);
      ctx.lineTo(737, 238);
      ctx.stroke();
      ctx.restore();
    }

    // Exits
    ctx.fillStyle = "rgba(56, 242, 230, 0.16)";
    roundRectPath(ctx, 82, 450, 108, 178, 14);
    ctx.fill();
    roundRectPath(ctx, 1010, 266, 135, 272, 18);
    ctx.fill();
  }

  function drawBridgeScene(ctx, state, timeSec) {
    const SM = C.pnc2StateMod;
    drawAuroraSky(ctx, state, timeSec);

    // Circular dome floor
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(640, 470, 460, 175, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Console deck
    ctx.fillStyle = "#0f172a";
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.5;
    roundRectPath(ctx, 496, 206, 304, 174, 20);
    ctx.fill();
    ctx.stroke();

    // ORION-4 Hologram
    ctx.save();
    const floatY = Math.sin(timeSec * 3.2) * 6;
    ctx.fillStyle = "rgba(129, 140, 248, 0.25)";
    ctx.strokeStyle = "#818cf8";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(423, 245 + floatY, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#e0e7ff";
    ctx.font = "900 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("ORION-4", 423, 250 + floatY);
    ctx.restore();

    // Boîte Noire Sélène (vault_box)
    ctx.save();
    ctx.fillStyle = state.vaultUnlocked ? "#162d38" : "#1e1b2e";
    ctx.strokeStyle = state.vaultUnlocked ? "#4ade80" : "#fb7185";
    ctx.lineWidth = 3;
    roundRectPath(ctx, 228, 398, 132, 108, 16);
    ctx.fill();
    ctx.stroke();
    ctx.font = "34px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.vaultUnlocked ? "🔓" : "🔒", 294, 444);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "800 12px system-ui, sans-serif";
    ctx.fillText("BOÎTE NOIRE", 294, 486);
    ctx.restore();

    // 3 Resonator chimes
    for (let i = 0; i < 3; i++) {
      const x = 525 + i * 87;
      const y = 228;
      const g = SM.GLYPHS[state.chimes[i]];
      ctx.fillStyle = state.vaultUnlocked ? "rgba(15, 23, 42, 0.96)" : "rgba(15, 23, 42, 0.65)";
      roundRectPath(ctx, x, y, 76, 82, 14);
      ctx.fill();
      ctx.strokeStyle = state.vaultUnlocked ? g.color : "#475569";
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.fillStyle = state.vaultUnlocked ? g.color : "#64748b";
      ctx.font = "900 32px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(g.symbol, x + 38, y + 41);
    }

    // Decode button
    ctx.fillStyle = state.solved ? "#15803d" : (state.vaultUnlocked ? "#0f766e" : "#334155");
    roundRectPath(ctx, 565, 318, 170, 44, 12);
    ctx.fill();
    ctx.strokeStyle = state.solved ? "#4ade80" : "#fbbf24";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 15px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.solved ? "DÉCODÉE ✓" : "DÉCODER", 650, 341);
  }

  function drawScene(ctx, state, timeSec, viewW, viewH, tf) {
    ctx.save();
    ctx.fillStyle = "#070b1a";
    ctx.fillRect(0, 0, viewW, viewH);
    ctx.translate(tf.offsetX, tf.offsetY);
    ctx.scale(tf.scale, tf.scale);

    if (state.scene === "hull") drawHullScene(ctx, state, timeSec);
    else if (state.scene === "lab") drawLabScene(ctx, state, timeSec);
    else drawBridgeScene(ctx, state, timeSec);

    drawHotspotHighlights(ctx, state, timeSec);

    // Particles in stage space
    for (const r of state.ripples) {
      const alpha = Math.max(0, 1 - r.life / r.maxLife);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = alpha * 0.7;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const f of state.flakes) {
      const a = Math.max(0, 1 - f.life / f.maxLife);
      ctx.fillStyle = `rgba(224, 242, 254, ${(a * 0.7).toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const s of state.sparks) {
      const a = Math.max(0, 1 - s.life / s.maxLife);
      ctx.fillStyle = s.color;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const c of state.confetti) {
      const a = Math.max(0, 1 - c.life / c.maxLife);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size * 0.5, -c.size * 0.35, c.size, c.size * 0.7);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPostFX(ctx, state, _timeSec, viewW, viewH) {
    if (state.transition && state.transition.active) {
      const tr = state.transition;
      const alpha = tr.phase === "out" ? Math.min(1, tr.t / 0.16) : Math.max(0, 1 - tr.t / 0.18);
      ctx.save();
      ctx.fillStyle = `rgba(7, 11, 26, ${alpha.toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  }

  C.pnc2Scenes = {
    spawnConfettiBurst,
    addRipple,
    updateParticles,
    drawScene,
    drawPostFX,
  };
})();
