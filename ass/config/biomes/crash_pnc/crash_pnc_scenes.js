// Rendu des 3 tableaux à points de vue distincts, particules et post-FX glitch (config/biomes/crash_pnc/crash_pnc_scenes.js)
(function () {
  const C = (window.CrashPncBiome = window.CrashPncBiome || {});

  // Cache de CanvasGradient par contexte + sprites radiaux (évite les recréations à chaque frame)
  const _ctxGradCache = new WeakMap();
  function getCachedGrad(ctx, key, factory) {
    let map = _ctxGradCache.get(ctx);
    if (!map) {
      map = new Map();
      _ctxGradCache.set(ctx, map);
    }
    if (map.has(key)) return map.get(key);
    const g = factory();
    map.set(key, g);
    return g;
  }

  const _radialGlowSprites = new Map();
  function drawRadialGlow(ctx, x, y, r, key, stops, alpha) {
    let cv = _radialGlowSprites.get(key);
    if (!cv && typeof document !== "undefined") {
      const sz = 96, half = sz * 0.5;
      cv = document.createElement("canvas");
      cv.width = sz; cv.height = sz;
      const g = cv.getContext("2d");
      if (g) {
        const grad = g.createRadialGradient(half, half, 3, half, half, half);
        for (let i = 0; i < stops.length; i++) grad.addColorStop(stops[i][0], stops[i][1]);
        g.fillStyle = grad;
        g.fillRect(0, 0, sz, sz);
        _radialGlowSprites.set(key, cv);
      }
    }
    if (cv) {
      const prevA = ctx.globalAlpha;
      if (alpha !== undefined) ctx.globalAlpha = prevA * alpha;
      ctx.drawImage(cv, x - r, y - r, r * 2, r * 2);
      if (alpha !== undefined) ctx.globalAlpha = prevA;
    }
  }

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

  function spawnSmoke(state, x, y, scale, tint) {
    if (state.smoke.length > 75) return;
    state.smoke.push({
      x: x + (Math.random() - 0.5) * 26,
      y: y + (Math.random() - 0.5) * 14,
      vx: (Math.random() - 0.35) * 22,
      vy: -28 - Math.random() * 34,
      r: (14 + Math.random() * 20) * (scale || 1),
      life: 0,
      maxLife: 2.2 + Math.random() * 1.4,
      tint: tint || "dark",
    });
  }

  function spawnSpark(state, x, y, color) {
    if (state.sparks.length > 60) return;
    const ang = -Math.PI * 0.9 + Math.random() * Math.PI * 0.8;
    const spd = 65 + Math.random() * 140;
    state.sparks.push({
      x,
      y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 20,
      life: 0,
      maxLife: 0.35 + Math.random() * 0.45,
      color: color || (Math.random() > 0.45 ? "#ff5c8a" : "#38f2e6"),
    });
  }

  function spawnSteam(state, x, y, vx, vy) {
    if (state.steam.length > 55) return;
    state.steam.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: vx + (Math.random() - 0.5) * 32,
      vy: vy + (Math.random() - 0.5) * 24,
      r: 8 + Math.random() * 14,
      life: 0,
      maxLife: 0.55 + Math.random() * 0.35,
    });
  }

  function spawnConfettiBurst(state, x, y, count) {
    const palette = ["#38f2e6", "#ffb703", "#4ade80", "#ff5c8a", "#c084fc"];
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
      color: color || "#38f2e6",
    });
  }

  function updateParticles(state, dt, _timeSec) {
    // Emit scene-specific smoke/sparks/steam
    if (!state.solved) {
      if (state.scene === "crater") {
        if (Math.random() < dt * 8.5) spawnSmoke(state, 760, 295, 1.25, "dark");
        if (Math.random() < dt * 5.0) spawnSmoke(state, 595, 385, 0.9, "dark");
        if (Math.random() < dt * 6.5) spawnSpark(state, 760, 420);
        if (!state.hasWrench && Math.random() < dt * 3.5) spawnSpark(state, 495, 515, "#ffb703");
      } else if (state.scene === "engine") {
        if (!state.fuseInserted && Math.random() < dt * 7.5) spawnSmoke(state, 670, 240, 1.0, "purple");
        if (!state.fuseInserted && Math.random() < dt * 8.5) spawnSpark(state, 665, 225);
        if (!state.valvePurged && Math.random() < dt * 26) {
          spawnSteam(state, 336, 404, 195, 42);
        }
      } else if (state.scene === "cockpit") {
        if (Math.random() < dt * 4.5) spawnSmoke(state, 285, 220, 0.75, "purple");
        if (!state.fuseInserted && Math.random() < dt * 5.5) spawnSpark(state, 650, 275);
      }
    } else {
      // Calm gentle mist particles when stabilized
      if (state.scene === "crater" && Math.random() < dt * 1.8) {
        spawnSmoke(state, 780, 320, 0.65, "clean");
      }
    }

    for (let i = state.smoke.length - 1; i >= 0; i--) {
      const p = state.smoke[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += dt * 13;
      if (p.life >= p.maxLife) state.smoke.splice(i, 1);
    }

    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const s = state.sparks[i];
      s.life += dt;
      s.vy += 260 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.life >= s.maxLife) state.sparks.splice(i, 1);
    }

    for (let i = state.steam.length - 1; i >= 0; i--) {
      const st = state.steam[i];
      st.life += dt;
      st.x += st.vx * dt;
      st.y += st.vy * dt;
      st.r += dt * 24;
      if (st.life >= st.maxLife) state.steam.splice(i, 1);
    }

    for (let i = state.confetti.length - 1; i >= 0; i--) {
      const c = state.confetti[i];
      c.life += dt;
      c.vy += 220 * dt;
      c.vx *= Math.pow(0.45, dt);
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      if (c.life >= c.maxLife) state.confetti.splice(i, 1);
    }

    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.life += dt;
      r.r += dt * 78;
      if (r.life >= r.maxLife) state.ripples.splice(i, 1);
    }
  }

  function drawSmokeAndSparks(ctx, state) {
    for (const p of state.smoke) {
      const k = p.life / p.maxLife;
      const alpha = Math.sin(k * Math.PI) * (p.tint === "clean" ? 0.16 : 0.34);
      if (p.tint === "purple") ctx.fillStyle = `rgba(92, 54, 128, ${alpha.toFixed(3)})`;
      else if (p.tint === "clean") ctx.fillStyle = `rgba(110, 240, 224, ${alpha.toFixed(3)})`;
      else ctx.fillStyle = `rgba(42, 34, 58, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const st of state.steam) {
      const k = st.life / st.maxLife;
      const alpha = (1 - k) * 0.48;
      ctx.fillStyle = `rgba(220, 245, 255, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of state.sparks) {
      const k = 1 - s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.vx * 0.035, s.y - s.vy * 0.035);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHotspotHighlights(ctx, state, timeSec) {
    const hotspots = C.stateMod.getHotspotsForScene(state);
    const showRadar = state.radarPulse > 0;

    for (const hs of hotspots) {
      const isHover = state.hoveredHotspotId === hs.id;
      if (!isHover && !showRadar) continue;

      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 6);
      const radarAlpha = showRadar ? Math.min(1, state.radarPulse) * (0.45 + 0.35 * pulse) : 0;
      const col = hs.kind === "exit" ? "#38f2e6" : (hs.kind === "pickup" ? "#ffb703" : "#ff5c8a");

      ctx.save();
      ctx.strokeStyle = isHover ? "#ffffff" : col;
      ctx.globalAlpha = isHover ? 0.92 : radarAlpha;
      ctx.lineWidth = isHover ? 2.6 : 1.8;
      ctx.setLineDash(isHover ? [] : [7, 5]);
      roundRectPath(ctx, hs.x, hs.y, hs.w, hs.h, 14);
      ctx.stroke();
      ctx.setLineDash([]);

      if (showRadar && !isHover) {
        ctx.fillStyle = "rgba(15, 11, 28, 0.84)";
        const tagW = Math.min(190, hs.label.length * 7.6 + 20);
        const tagX = hs.x + hs.w * 0.5 - tagW * 0.5;
        const tagY = Math.max(82, hs.y - 26);
        roundRectPath(ctx, tagX, tagY, tagW, 22, 11);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.fillStyle = "#f4f8ff";
        ctx.font = "700 11px system-ui, -apple-system, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(hs.label, tagX + tagW * 0.5, tagY + 11.5);
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // TABLEAU 1 : LE CRATÈRE — PLAN LARGE LATÉRAL
  // =========================================================================
  function drawCraterScene(ctx, state, timeSec, px, py) {
    const W = C.stateMod.STAGE_W;
    const H = C.stateMod.STAGE_H;

    // Sky gradient
    const skyGrad = getCachedGrad(ctx, state.solved ? "sky_solved" : "sky_crash", () => {
      const g = ctx.createLinearGradient(0, 0, 0, 480);
      if (state.solved) {
        g.addColorStop(0, "#0b1a2d");
        g.addColorStop(0.55, "#15324a");
        g.addColorStop(1, "#204754");
      } else {
        g.addColorStop(0, "#0d091a");
        g.addColorStop(0.55, "#1f1233");
        g.addColorStop(1, "#351a3a");
      }
      return g;
    });
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H);

    // Stars (far parallax)
    for (const s of state.stars) {
      const tw = 0.4 + 0.6 * Math.sin(timeSec * s.speed + s.phase);
      ctx.fillStyle = `rgba(220, 240, 255, ${(tw * 0.75).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(s.x + px * 0.25, s.y + py * 0.25, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Dual alien moons
    ctx.save();
    ctx.translate(px * 0.35, py * 0.35);
    ctx.fillStyle = "rgba(255, 165, 200, 0.16)";
    ctx.beginPath();
    ctx.arc(240, 148, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.solved ? "#88fff5" : "#ffb3c9";
    ctx.beginPath();
    ctx.arc(240, 148, 40, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40, 20, 60, 0.24)";
    ctx.beginPath();
    ctx.arc(228, 138, 9, 0, Math.PI * 2);
    ctx.arc(255, 158, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#8a72c9";
    ctx.beginPath();
    ctx.arc(320, 114, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant horizon mountains (mid-far parallax)
    ctx.save();
    ctx.translate(px * 0.5, py * 0.45);
    ctx.fillStyle = state.solved ? "#14273b" : "#1c132d";
    ctx.beginPath();
    ctx.moveTo(-40, 455);
    ctx.lineTo(130, 345);
    ctx.lineTo(280, 415);
    ctx.lineTo(445, 315);
    ctx.lineTo(620, 395);
    ctx.lineTo(790, 290);
    ctx.lineTo(975, 385);
    ctx.lineTo(1165, 325);
    ctx.lineTo(1340, 455);
    ctx.closePath();
    ctx.fill();

    // Closer ridge
    ctx.fillStyle = state.solved ? "#1b3347" : "#251839";
    ctx.beginPath();
    ctx.moveTo(-40, 495);
    ctx.lineTo(190, 415);
    ctx.lineTo(395, 458);
    ctx.lineTo(615, 405);
    ctx.lineTo(860, 445);
    ctx.lineTo(1090, 395);
    ctx.lineTo(1340, 495);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Foreground ground + crater trench
    ctx.save();
    ctx.translate(px, py);
    const groundGrad = getCachedGrad(ctx, "ground_" + H, () => {
      const g = ctx.createLinearGradient(0, 465, 0, H);
      g.addColorStop(0, "#2f2242");
      g.addColorStop(0.45, "#231a32");
      g.addColorStop(1, "#151021");
      return g;
    });
    ctx.fillStyle = groundGrad;
    ctx.fillRect(-30, 465, W + 60, H - 440);

    // Scorched impact furrow behind ship
    ctx.fillStyle = "rgba(12, 8, 18, 0.72)";
    ctx.beginPath();
    ctx.ellipse(620, 540, 460, 62, -0.04, 0, Math.PI * 2);
    ctx.fill();

    // Crater rim stones
    ctx.fillStyle = "#3c2c52";
    const rocks = [
      [88, 590, 36, 18],
      [352, 578, 28, 14],
      [628, 596, 44, 16],
      [1135, 565, 42, 22],
      [1215, 595, 30, 15],
    ];
    for (const [rx, ry, rw, rh] of rocks) {
      ctx.beginPath();
      ctx.ellipse(rx, ry, rw, rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // CRASHED SPACESHIP (Tilted dramatic silhouette)
    ctx.save();
    ctx.translate(765, 390);
    ctx.rotate(-0.24);

    // Ship shadow on ground
    ctx.fillStyle = "rgba(5, 3, 12, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-10, 125, 290, 42, 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Lower hull saucer / main fuselage
    const hullGrad = getCachedGrad(ctx, "hull", () => {
      const g = ctx.createLinearGradient(-280, -90, 260, 110);
      g.addColorStop(0, "#334766");
      g.addColorStop(0.5, "#5a759e");
      g.addColorStop(1, "#273752");
      return g;
    });
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.ellipse(0, 20, 290, 108, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#162236";
    ctx.lineWidth = 4;
    ctx.stroke();

    // Panel seams & scorch marks
    ctx.strokeStyle = "rgba(16, 24, 40, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 22, 235, 0.15, Math.PI - 0.15);
    ctx.stroke();
    ctx.fillStyle = "rgba(18, 12, 24, 0.52)";
    ctx.beginPath();
    ctx.ellipse(-120, 45, 72, 26, 0.2, 0, Math.PI * 2);
    ctx.fill();

    // Glowing trim lights
    const trimCol = state.solved ? "#4ade80" : (Math.sin(timeSec * 8) > 0.2 ? "#ff5c8a" : "#38f2e6");
    for (let i = -3; i <= 3; i++) {
      ctx.fillStyle = trimCol;
      ctx.beginPath();
      ctx.arc(i * 68, 72 - Math.abs(i) * 8, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Reactor breach tear (leads to Tableau 2)
    ctx.save();
    ctx.translate(15, 26);
    const tearCol = state.solved ? "rgba(74, 222, 128, 0.45)" : "rgba(255, 92, 138, 0.65)";
    ctx.fillStyle = "#120c1c";
    ctx.beginPath();
    ctx.moveTo(-58, -42);
    ctx.lineTo(35, -55);
    ctx.lineTo(68, 12);
    ctx.lineTo(22, 62);
    ctx.lineTo(-48, 38);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = tearCol;
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner reactor glow pulse
    const corePulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2);
    if (state.solved) {
      drawRadialGlow(ctx, 5, 4, 52, "reactor_solved", [
        [0, "rgba(74, 222, 128, 0.85)"],
        [1, "rgba(0,0,0,0)"],
      ]);
    } else {
      drawRadialGlow(ctx, 5, 4, 52, "reactor_err", [
        [0, "rgba(255, 92, 138, 0.90)"],
        [1, "rgba(0,0,0,0)"],
      ], 0.6 + corePulse * 0.4);
    }
    ctx.restore();

    // Cockpit Dome (leads to Tableau 3)
    ctx.save();
    ctx.translate(195, -55);
    const domeGrad = getCachedGrad(ctx, state.solved ? "dome_solved" : "dome_crash", () => {
      const g = ctx.createLinearGradient(-75, -75, 75, 55);
      g.addColorStop(0, state.solved ? "rgba(110, 255, 238, 0.72)" : "rgba(96, 198, 255, 0.55)");
      g.addColorStop(1, "rgba(24, 46, 78, 0.85)");
      return g;
    });
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 82, 58, 0.12, Math.PI, Math.PI * 2);
    ctx.lineTo(82, 14);
    ctx.ellipse(0, 14, 82, 18, 0, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Cracked glass lines on canopy
    if (!state.solved) {
      ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-18, -32);
      ctx.lineTo(4, -12);
      ctx.lineTo(-10, 6);
      ctx.moveTo(4, -12);
      ctx.lineTo(26, -2);
      ctx.stroke();
    }
    ctx.restore();

    ctx.restore(); // end spaceship

    // Hotspot 1: Distress Beacon (left)
    ctx.save();
    ctx.translate(158, 525);
    ctx.fillStyle = "#2b3854";
    ctx.fillRect(-16, -8, 32, 30);
    ctx.strokeStyle = "#162033";
    ctx.lineWidth = 2;
    ctx.strokeRect(-16, -8, 32, 30);
    // Pole
    ctx.strokeStyle = "#6c87b0";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(-6, -65);
    ctx.stroke();
    // Blinking light
    const blink = state.solved ? 1 : (Math.sin(timeSec * 6.5) > 0 ? 1 : 0.2);
    ctx.fillStyle = state.solved ? `rgba(74, 222, 128, ${blink})` : `rgba(255, 92, 138, ${blink})`;
    ctx.beginPath();
    ctx.arc(-6, -68, 9, 0, Math.PI * 2);
    ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = state.solved ? "rgba(74, 222, 128, 0.25)" : "rgba(255, 92, 138, 0.28)";
      ctx.beginPath();
      ctx.arc(-6, -68, 24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Hotspot 2: Debris Panel + Magnetic Wrench
    ctx.save();
    ctx.translate(486, 522);
    ctx.rotate(0.14);
    ctx.fillStyle = "#3f5375";
    roundRectPath(ctx, -56, -28, 112, 52, 8);
    ctx.fill();
    ctx.strokeStyle = "#182338";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Loose cable
    ctx.strokeStyle = "#ff5c8a";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-42, 14);
    ctx.quadraticCurveTo(-15, 38, 22, 22);
    ctx.stroke();
    // Magnetic Wrench glinting if not picked up yet
    if (!state.hasWrench) {
      const glint = 0.65 + 0.35 * Math.sin(timeSec * 4.5);
      ctx.save();
      ctx.translate(10, -8);
      ctx.rotate(-0.42);
      ctx.fillStyle = `rgba(255, 200, 60, ${glint.toFixed(2)})`;
      roundRectPath(ctx, -26, -5, 44, 10, 4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(20, 0, 10, 0.6, Math.PI * 2 - 0.6);
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#ffd166";
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();

    drawSmokeAndSparks(ctx, state);
    drawHotspotHighlights(ctx, state, timeSec);
    ctx.restore();
  }

  // =========================================================================
  // TABLEAU 2 : BRÈCHE RÉACTEUR — CONTRE-PLONGÉE (LOW ANGLE)
  // =========================================================================
  function drawEngineScene(ctx, state, timeSec, px, py) {
    const W = C.stateMod.STAGE_W;
    const H = C.stateMod.STAGE_H;

    // Dramatic upward chamber gradient
    const bg = getCachedGrad(ctx, (state.fuseInserted ? "chamber_on_" : "chamber_off_") + W, () => {
      const g = ctx.createRadialGradient(W * 0.52, 190, 40, W * 0.52, 340, 740);
      if (state.fuseInserted) {
        g.addColorStop(0, "#194858");
        g.addColorStop(0.45, "#15253c");
        g.addColorStop(1, "#0b0d1a");
      } else {
        g.addColorStop(0, "#4a1738");
        g.addColorStop(0.45, "#22132e");
        g.addColorStop(1, "#0d0917");
      }
      return g;
    });
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(px, py);

    // Converging perspective ribs (low-angle camera looking UP!)
    ctx.strokeStyle = "#31244d";
    ctx.lineWidth = 14;
    const vanishX = 670;
    const vanishY = 40;
    const ribAnchors = [-60, 170, 430, 890, 1130, 1360];
    for (const ax of ribAnchors) {
      ctx.beginPath();
      ctx.moveTo(ax, H + 20);
      ctx.lineTo(vanishX + (ax - vanishX) * 0.25, vanishY);
      ctx.stroke();
    }

    // Horizontal overhead catwalk beams converging upward
    ctx.strokeStyle = "rgba(65, 54, 96, 0.6)";
    ctx.lineWidth = 4;
    for (let y = 140; y <= 460; y += 90) {
      ctx.beginPath();
      ctx.moveTo(110, y);
      ctx.lineTo(1170, y);
      ctx.stroke();
    }

    // Floor grating (foreground low perspective)
    const floorGrad = getCachedGrad(ctx, "floor_" + H, () => {
      const g = ctx.createLinearGradient(0, 505, 0, H);
      g.addColorStop(0, "#1c172b");
      g.addColorStop(1, "#0f0c18");
      return g;
    });
    ctx.fillStyle = floorGrad;
    ctx.beginPath();
    ctx.moveTo(0, 520);
    ctx.lineTo(W, 520);
    ctx.lineTo(W, H + 20);
    ctx.lineTo(0, H + 20);
    ctx.closePath();
    ctx.fill();

    // Grating grid lines
    ctx.strokeStyle = "rgba(96, 130, 180, 0.18)";
    ctx.lineWidth = 2;
    for (let gx = 40; gx < W; gx += 72) {
      ctx.beginPath();
      ctx.moveTo(gx, 520);
      ctx.lineTo(gx + (gx - W * 0.5) * 0.35, H + 20);
      ctx.stroke();
    }

    // Left Exit Doorway back to Crater
    ctx.save();
    ctx.fillStyle = "#101726";
    ctx.beginPath();
    ctx.moveTo(76, 635);
    ctx.lineTo(94, 448);
    ctx.lineTo(192, 466);
    ctx.lineTo(186, 635);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#88fff5";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("◀ CRATÈRE", 136, 546);
    ctx.restore();

    // Right Ladder Shaft up to Cockpit
    ctx.save();
    ctx.fillStyle = "rgba(18, 36, 52, 0.85)";
    roundRectPath(ctx, 1020, 265, 118, 275, 12);
    ctx.fill();
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    // Ladder rungs
    ctx.strokeStyle = "#7dd3fc";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(1050, 535);
    ctx.lineTo(1062, 272);
    ctx.moveTo(1108, 535);
    ctx.lineTo(1096, 272);
    for (let ry = 305; ry <= 515; ry += 36) {
      ctx.moveTo(1050, ry);
      ctx.lineTo(1108, ry);
    }
    ctx.stroke();
    ctx.fillStyle = "#88fff5";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("▲ COCKPIT", 1079, 254);
    ctx.restore();

    // Giant Reactor Core towering overhead (Glitch Core)
    ctx.save();
    ctx.translate(670, 215);
    // Containment rings
    const ringCol = state.fuseInserted ? "#38f2e6" : "#ff5c8a";
    ctx.strokeStyle = "#3c4b6e";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(0, -68, 124, 30, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 74, 134, 34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Pulsing plasma orb
    const orbR = 62 + Math.sin(timeSec * 4.5) * 4;
    if (state.fuseInserted) {
      drawRadialGlow(ctx, 0, 0, orbR * 1.45, "orb_on", [
        [0, "#ffffff"],
        [0.35, "#38f2e6"],
        [0.75, "rgba(74, 222, 128, 0.45)"],
        [1, "rgba(0,0,0,0)"],
      ]);
    } else {
      drawRadialGlow(ctx, 0, 0, orbR * 1.45, "orb_off", [
        [0, "#ffd6e7"],
        [0.4, "#ff5c8a"],
        [0.78, "rgba(180, 60, 255, 0.4)"],
        [1, "rgba(0,0,0,0)"],
      ]);
    }

    // Core harmonic readout (shows the 3-glyph code clearly once fuseInserted!)
    if (state.fuseInserted) {
      ctx.fillStyle = "rgba(10, 20, 34, 0.86)";
      roundRectPath(ctx, -96, -24, 192, 48, 14);
      ctx.fill();
      ctx.strokeStyle = ringCol;
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.font = "900 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const glyphs = C.stateMod.GLYPHS;
      for (let i = 0; i < 3; i++) {
        const g = glyphs[C.stateMod.TARGET_CODE[i]];
        ctx.fillStyle = g.color;
        ctx.fillText(g.symbol, -52 + i * 52, 1);
      }
    } else {
      ctx.fillStyle = "rgba(255, 220, 235, 0.9)";
      ctx.font = "900 15px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ERR://NOYAU", 0, 0);
    }
    ctx.restore();

    // Left Pressure Pipe & Steam Valve
    ctx.save();
    ctx.strokeStyle = "#485978";
    ctx.lineWidth = 26;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(245, 120);
    ctx.lineTo(275, 404);
    ctx.lineTo(335, 404);
    ctx.stroke();

    // Valve wheel
    ctx.save();
    ctx.translate(275, 404);
    ctx.rotate(state.valvePurged ? Math.PI * 0.65 : Math.sin(timeSec * 22) * 0.04);
    ctx.strokeStyle = state.valvePurged ? "#4ade80" : "#ff6b6b";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-24, 0);
    ctx.lineTo(24, 0);
    ctx.moveTo(0, -24);
    ctx.lineTo(0, 24);
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Fusebox below Core
    ctx.save();
    ctx.translate(505, 438);
    ctx.fillStyle = "#26334d";
    roundRectPath(ctx, -46, -54, 92, 108, 10);
    ctx.fill();
    ctx.strokeStyle = state.fuseInserted ? "#4ade80" : "#ffb703";
    ctx.lineWidth = 3;
    ctx.stroke();
    // Inner fuse slot
    ctx.fillStyle = "#111827";
    roundRectPath(ctx, -22, -30, 44, 60, 6);
    ctx.fill();
    if (state.fuseInserted) {
      ctx.fillStyle = "#38f2e6";
      roundRectPath(ctx, -12, -22, 24, 44, 5);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-4, -14, 8, 28);
    } else {
      ctx.strokeStyle = "rgba(255, 183, 3, 0.65)";
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(-14, -22, 28, 44);
      ctx.setLineDash([]);
    }
    ctx.restore();

    drawSmokeAndSparks(ctx, state);
    drawHotspotHighlights(ctx, state, timeSec);
    ctx.restore();
  }

  // =========================================================================
  // TABLEAU 3 : LE COCKPIT — PLONGÉE ZÉNITHALE (TOP-DOWN 3/4)
  // =========================================================================
  function drawCockpitScene(ctx, state, timeSec, px, py) {
    const W = C.stateMod.STAGE_W;
    const H = C.stateMod.STAGE_H;

    // Exterior ground visible around cutaway cockpit shell
    ctx.fillStyle = state.solved ? "#0d1f2d" : "#150e22";
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.translate(px, py);

    // Outer crushed crater texture visible through shattered front canopy
    ctx.fillStyle = state.solved ? "#153244" : "#221533";
    ctx.beginPath();
    ctx.ellipse(640, 120, 480, 110, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tilted Cockpit Cutaway Shell (Plongée zénithale)
    const deckGrad = getCachedGrad(ctx, "deck", () => {
      const g = ctx.createLinearGradient(0, 110, 0, 650);
      g.addColorStop(0, "#1c2840");
      g.addColorStop(0.55, "#23304d");
      g.addColorStop(1, "#151d30");
      return g;
    });
    ctx.fillStyle = deckGrad;
    ctx.beginPath();
    ctx.moveTo(220, 150);
    ctx.quadraticCurveTo(640, 75, 1060, 150);
    ctx.lineTo(1115, 585);
    ctx.quadraticCurveTo(640, 648, 165, 585);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#48608a";
    ctx.lineWidth = 8;
    ctx.stroke();

    // Floor panels seen from above
    ctx.strokeStyle = "rgba(85, 120, 175, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(280, 360);
    ctx.lineTo(1000, 360);
    ctx.moveTo(430, 170);
    ctx.lineTo(395, 595);
    ctx.moveTo(850, 170);
    ctx.lineTo(885, 595);
    ctx.stroke();

    // Front Shattered Windshield Arc (top edge)
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(255, 185);
    ctx.quadraticCurveTo(640, 102, 1025, 185);
    ctx.stroke();

    // Centerpiece Console Desk (top-down view)
    ctx.save();
    ctx.fillStyle = "#192338";
    roundRectPath(ctx, 498, 200, 304, 176, 22);
    ctx.fill();
    ctx.strokeStyle = state.fuseInserted ? "#38f2e6" : "#ff5c8a";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3 Frequency Dials (interactive!)
    const glyphs = C.stateMod.GLYPHS;
    for (let i = 0; i < 3; i++) {
      const dx = 563 + i * 87;
      const dy = 269;
      const g = glyphs[state.dials[i]];
      const isCorrect = state.fuseInserted && state.dials[i] === C.stateMod.TARGET_CODE[i];

      ctx.fillStyle = "#0e1626";
      roundRectPath(ctx, dx - 34, dy - 38, 68, 76, 14);
      ctx.fill();
      ctx.strokeStyle = state.fuseInserted ? (isCorrect ? "#4ade80" : g.color) : "#475569";
      ctx.lineWidth = isCorrect ? 3 : 2;
      ctx.stroke();

      if (state.fuseInserted) {
        ctx.fillStyle = g.color;
        ctx.font = "900 32px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(g.symbol, dx, dy);
      } else {
        ctx.fillStyle = "#64748b";
        ctx.font = "800 18px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("--", dx, dy);
      }
    }

    // SYNCHRONISER Button
    const allMatch = state.fuseInserted && state.dials.every((v, idx) => v === C.stateMod.TARGET_CODE[idx]);
    ctx.fillStyle = state.solved
      ? "#166534"
      : (allMatch ? "#0ea5e9" : (state.fuseInserted ? "#334155" : "#1e293b"));
    roundRectPath(ctx, 565, 318, 170, 44, 12);
    ctx.fill();
    ctx.strokeStyle = state.solved ? "#4ade80" : (allMatch ? "#38f2e6" : "#64748b");
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#f8fafc";
    ctx.font = "800 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(state.solved ? "✓ SYNCHRONISÉ" : "SYNCHRONISER", 650, 340);
    ctx.restore();

    // NOVA-9 Hologram Projector (upper left)
    ctx.save();
    ctx.translate(422, 275);
    ctx.fillStyle = "#263552";
    ctx.beginPath();
    ctx.ellipse(0, 42, 42, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hologram cone
    const holoAlpha = state.solved ? 0.32 : (0.18 + 0.12 * Math.sin(timeSec * 12));
    const holoCol = state.solved ? "74, 222, 128" : (state.fuseInserted ? "56, 242, 230" : "255, 92, 138");
    ctx.fillStyle = `rgba(${holoCol}, ${holoAlpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(-26, 40);
    ctx.lineTo(-56, -78);
    ctx.lineTo(56, -78);
    ctx.lineTo(26, 40);
    ctx.closePath();
    ctx.fill();

    // Floating holographic AI head
    const bob = Math.sin(timeSec * 3.5) * 4;
    const jitter = state.solved ? 0 : (Math.random() < 0.08 ? (Math.random() - 0.5) * 8 : 0);
    ctx.translate(jitter, -36 + bob);
    ctx.fillStyle = `rgba(${holoCol}, 0.88)`;
    roundRectPath(ctx, -26, -24, 52, 44, 14);
    ctx.fill();
    ctx.fillStyle = "#0b1120";
    ctx.beginPath();
    ctx.arc(-9, -4, 4.5, 0, Math.PI * 2);
    ctx.arc(9, -4, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0b1120";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (state.solved) ctx.arc(0, 4, 8, 0.1, Math.PI - 0.1);
    else ctx.moveTo(-8, 8), ctx.lineTo(8, 8);
    ctx.stroke();
    ctx.restore();

    // Pilot Seat (tilted askew) + Black Box Compartment
    ctx.save();
    ctx.translate(292, 452);
    // Openable black-box floor compartment
    ctx.fillStyle = state.hasFuse ? "#142235" : "#241933";
    roundRectPath(ctx, -56, -42, 112, 84, 12);
    ctx.fill();
    ctx.strokeStyle = state.hasFuse ? "#4ade80" : "#ffb703";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (!state.hasFuse) {
      // Glowing plasma fuse inside
      ctx.fillStyle = "#38f2e6";
      roundRectPath(ctx, -20, -12, 40, 24, 7);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-10, -4, 20, 8);
    } else {
      ctx.fillStyle = "rgba(148, 163, 184, 0.7)";
      ctx.font = "700 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("BOÎTE NOIRE", 0, 4);
    }
    // Tilted pilot seat beside it
    ctx.save();
    ctx.translate(-52, -62);
    ctx.rotate(-0.35);
    ctx.fillStyle = "#334155";
    roundRectPath(ctx, -26, -32, 52, 64, 10);
    ctx.fill();
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
    ctx.restore();

    // Exit hatches (top-down hatches)
    // Bottom-left -> Crater
    ctx.save();
    ctx.fillStyle = "#111b2d";
    roundRectPath(ctx, 174, 518, 128, 84, 14);
    ctx.fill();
    ctx.strokeStyle = "#38f2e6";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#88fff5";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("◀ CRATÈRE", 238, 564);
    ctx.restore();

    // Bottom-right -> Engine
    ctx.save();
    ctx.fillStyle = "#22132e";
    roundRectPath(ctx, 954, 496, 132, 96, 14);
    ctx.fill();
    ctx.strokeStyle = "#ff5c8a";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#ffb3c9";
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("▼ RÉACTEUR", 1020, 548);
    ctx.restore();

    drawSmokeAndSparks(ctx, state);
    drawHotspotHighlights(ctx, state, timeSec);
    ctx.restore();
  }

  function drawScene(ctx, state, timeSec, viewW, viewH, tf) {
    // Letterbox / full-viewport backdrop
    ctx.fillStyle = state.solved ? "#091522" : "#0b0714";
    ctx.fillRect(0, 0, viewW, viewH);

    const px = -state.pointerNormX * 10;
    const py = -state.pointerNormY * 7;

    ctx.save();
    ctx.translate(tf.offsetX, tf.offsetY);
    ctx.scale(tf.scale, tf.scale);
    roundRectPath(ctx, 0, 0, C.stateMod.STAGE_W, C.stateMod.STAGE_H, 0);
    ctx.clip();

    if (state.scene === "crater") {
      drawCraterScene(ctx, state, timeSec, px, py);
    } else if (state.scene === "engine") {
      drawEngineScene(ctx, state, timeSec, px, py);
    } else {
      drawCockpitScene(ctx, state, timeSec, px, py);
    }

    // Walk click ripples & victory confetti in stage coordinates
    for (const r of state.ripples) {
      const k = 1 - r.life / r.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k * 0.75);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    for (const c of state.confetti) {
      const k = 1 - c.life / c.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      ctx.translate(c.x, c.y);
      ctx.rotate(c.rot);
      ctx.fillStyle = c.color;
      ctx.fillRect(-c.size * 0.5, -c.size * 0.3, c.size, c.size * 0.6);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawGlitchPostFX(ctx, state, timeSec, viewW, viewH) {
    const g = state.glitchIntensity;
    if (g > 0.02) {
      // Subtle CRT scanlines
      ctx.save();
      ctx.fillStyle = `rgba(0, 0, 0, ${(0.09 * g).toFixed(3)})`;
      for (let y = 0; y < viewH; y += 6) {
        ctx.fillRect(0, y, viewW, 2);
      }

      // Intermittent chromatic horizontal tear bars
      const burst = Math.sin(timeSec * 19) * Math.sin(timeSec * 7.3);
      if (burst > 0.48 - g * 0.25) {
        const count = Math.ceil(g * 4);
        for (let i = 0; i < count; i++) {
          const gy = ((Math.sin(timeSec * 41 + i * 17.3) * 0.5 + 0.5) * viewH);
          const gh = 3 + ((i * 7) % 10);
          ctx.fillStyle = i % 2 === 0
            ? `rgba(255, 92, 138, ${(0.18 * g).toFixed(3)})`
            : `rgba(56, 242, 230, ${(0.16 * g).toFixed(3)})`;
          ctx.fillRect(0, gy, viewW, gh);
        }
      }
      ctx.restore();
    }

    // Camera-cut glitch transition overlay
    if (state.transition && state.transition.active) {
      const tr = state.transition;
      const alpha = tr.phase === "out" ? Math.min(1, tr.t / 0.16) : Math.max(0, 1 - tr.t / 0.18);
      ctx.save();
      ctx.fillStyle = `rgba(12, 8, 24, ${(alpha * 0.92).toFixed(3)})`;
      ctx.fillRect(0, 0, viewW, viewH);
      for (let i = 0; i < 6; i++) {
        const sy = ((i * 137 + tr.t * 900) % viewH);
        ctx.fillStyle = i % 2 === 0
          ? `rgba(255, 92, 138, ${(alpha * 0.55).toFixed(3)})`
          : `rgba(56, 242, 230, ${(alpha * 0.55).toFixed(3)})`;
        ctx.fillRect(0, sy, viewW, 6 + (i % 3) * 4);
      }
      ctx.restore();
    }
  }

  C.scenes = {
    updateParticles,
    spawnConfettiBurst,
    addRipple,
    drawScene,
    drawGlitchPostFX,
  };
})();
