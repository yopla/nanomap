// Biome 1 : Prairie de Verre (carillon/biome_prairie_verre)
// Décor interactif : tiges-carillons physiques (ressorts dérivés de marais_vines) et cloches de verre musicales.
(function () {
  const GENERATOR_ID = "carillon/biome_prairie_verre";
  const SOURCE_25D = "carillon_prairie_verre_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-prairie",
    [GENERATOR_ID, "biome_prairie_verre"],
    "🎐",
    "Prairie de Verre",
    "#6ee7ff",
    "Herbes translucides, galets irisés et cloches de verre chantantes…"
  );

  const chunkStates = new Map();
  const ripples = [];
  const motes = [];
  let latestEnv = null;
  let dragPointer = null;
  let lastRingTime = 0;

  function ensureMotes() {
    if (motes.length) return;
    const rng = C.mulberry32(4109);
    for (let i = 0; i < 28; i++) {
      motes.push({
        x: rng(),
        y: rng(),
        vx: (rng() - 0.5) * 0.022,
        vy: -0.008 - rng() * 0.018,
        r: 1.5 + rng() * 2.1,
        phase: rng() * Math.PI * 2,
        col: i % 2 === 0 ? "#6ee7ff" : "#f9a8d4",
      });
    }
  }

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 101;
    return C.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 17, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 101;
    return C.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.012, wy * 0.012, ((env && env.worldSeed) || 101) + 99);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [58, 46, 94];
    const colB = (env && env.groundColB) || [46, 84, 92];
    const colC = (env && env.groundColC) || [104, 62, 108];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.4, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.4, 0, 1));
    col = C.shadeRGB(col, elev * 0.14 + det * 0.05);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      const t = C.clamp(1 - d / clearR, 0, 1);
      col = C.mixRGB(col, [78, 72, 118], t * 0.65);
    }
    return C.rgbStr(col);
  }

  function createChimeStand(x, y, rng) {
    const hues = [
      { bell: "#6ee7ff", rim: "#e0f2fe", strip: "#f9a8d4" },
      { bell: "#7bf1a8", rim: "#dcfce7", strip: "#fde047" },
      { bell: "#f9a8d4", rim: "#fce7f3", strip: "#6ee7ff" },
      { bell: "#c4b5fd", rim: "#ede9fe", strip: "#7bf1a8" },
    ];
    const pal = hues[Math.floor(rng() * hues.length)];
    return {
      x,
      y,
      h: 34 + rng() * 14,
      angle: 0,
      vel: 0,
      glow: 0,
      noteIdx: Math.floor(rng() * 8),
      pal,
      r: 18,
      rungOnce: false,
      lastRingMs: 0,
    };
  }

  function ringStand(st, forceX, playSound = true) {
    const now = Date.now();
    st.vel += C.clamp(forceX, -9, 9);
    st.glow = 1.0;
    if (now - st.lastRingMs > 280) {
      st.lastRingMs = now;
      if (playSound && now - lastRingTime > 70) {
        lastRingTime = now;
        C.playChime(st.noteIdx, { duration: 0.55, volume: 0.09 });
      }
      ripples.push({ x: st.x, y: st.y, r: 8, maxR: 72, life: 0.65, maxLife: 0.65, col: st.pal.bell });
      if (!st.rungOnce) {
        st.rungOnce = true;
        C.emitCarillonEvent("chime_rung", { biomeId: "prairie_verre", x: st.x, y: st.y, noteIdx: st.noteIdx });
      }
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 14021;
    const rng = C.chunkRng(seed, cx, cy, 13);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const tufts = [];
    const pebbles = [];
    const colliders = [];

    // Galets de verre translucides
    const pebbleCount = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < pebbleCount; i++) {
      const wx = ox + 36 + rng() * (CHUNK_SIZE - 72);
      const wy = oy + 36 + rng() * (CHUNK_SIZE - 72);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const rad = 11 + rng() * 11;
      pebbles.push({
        x: wx,
        y: wy,
        r: rad,
        col: rng() > 0.5 ? "rgba(110, 231, 255, 0.45)" : "rgba(196, 181, 253, 0.48)",
        edge: "#161326",
      });
      C.registerSpot(spots, wx, wy, rad);
      if (rad > 18) colliders.push({ x: wx, y: wy, r: rad * 0.72 });
    }

    // Touffes d'herbe en verre
    const bladeCount = 6 + Math.floor(rng() * 6);
    for (let i = 0; i < bladeCount; i++) {
      const wx = ox + 24 + rng() * (CHUNK_SIZE - 48);
      const wy = oy + 24 + rng() * (CHUNK_SIZE - 48);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 30) continue;
      tufts.push({
        x: wx,
        y: wy,
        r: 7 + rng() * 6,
        blades: 3 + Math.floor(rng() * 3),
        col: rng() > 0.45 ? "#7bf1a8" : "#6ee7ff",
      });
    }

    // Tiges-carillons interactives (2 à 3 par chunk, dont autour du vaisseau dès 165m!)
    const chimes = [];
    const chimeTarget = (cx === 0 && cy === 0) ? 3 : (2 + Math.floor(rng() * 2));
    for (let i = 0; i < chimeTarget; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = (Math.PI * 2 * i) / 3 + 0.4;
        wx = Math.cos(ang) * 165;
        wy = Math.sin(ang) * 165;
      } else {
        wx = ox + 56 + rng() * (CHUNK_SIZE - 112);
        wy = oy + 56 + rng() * (CHUNK_SIZE - 112);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 65) continue;
      }
      if (!C.canPlaceSpot(spots, wx, wy, 20, 44)) continue;
      chimes.push(createChimeStand(wx, wy, rng));
      C.registerSpot(spots, wx, wy, 20);
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, chimes });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "astral",
      accent: (env && env.accentRgb) || [110, 231, 255],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      pebbles,
      tufts,
      pickups,
      colliders,
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const f of ch.tufts || []) {
      g.strokeStyle = "#161326";
      g.lineWidth = 3.2;
      g.lineCap = "round";
      for (let i = 0; i < f.blades; i++) {
        const lean = (i - (f.blades - 1) * 0.5) * 4.5;
        g.beginPath();
        g.moveTo(f.x + lean * 0.3, f.y);
        g.quadraticCurveTo(f.x + lean * 0.8, f.y - f.r * 0.7, f.x + lean * 1.4, f.y - f.r * 1.3);
        g.stroke();
        g.strokeStyle = f.col;
        g.lineWidth = 1.8;
        g.stroke();
        g.strokeStyle = "#161326";
        g.lineWidth = 3.2;
      }
    }
    for (const r of ch.pebbles || []) {
      g.fillStyle = "rgba(18, 12, 34, 0.28)";
      g.beginPath();
      g.ellipse(r.x + 3, r.y + 4, r.r, r.r * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = r.col;
      g.strokeStyle = r.edge;
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(r.x, r.y, r.r, r.r * 0.72, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.45)";
      g.beginPath();
      g.ellipse(r.x - r.r * 0.28, r.y - r.r * 0.22, r.r * 0.32, r.r * 0.16, -0.3, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawChimeStand2D(ctx, chm, timeSec) {
    const tipX = chm.x + Math.sin(chm.angle) * chm.h;
    const tipY = chm.y - Math.cos(chm.angle) * chm.h;
    const bellSway = Math.sin(chm.angle * 1.6 + timeSec * 2.2) * 0.18;

    ctx.save();
    // Ombre au sol
    ctx.fillStyle = "rgba(14, 10, 28, 0.34)";
    ctx.beginPath();
    ctx.ellipse(chm.x, chm.y + 3, 14, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tige courbe en verre
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(chm.x, chm.y);
    ctx.quadraticCurveTo(chm.x + Math.sin(chm.angle) * chm.h * 0.4, chm.y - chm.h * 0.6, tipX, tipY);
    ctx.stroke();
    ctx.strokeStyle = "#a5f3fc";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // Cloche de verre suspendue au bout
    ctx.translate(tipX, tipY);
    ctx.rotate(chm.angle * 0.65 + bellSway);

    if (chm.glow > 0.05) {
      ctx.fillStyle = chm.pal.bell;
      ctx.globalAlpha = chm.glow * 0.35;
      ctx.beginPath();
      ctx.arc(0, 6, 18 + chm.glow * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Ruban flottant sous la cloche
    ctx.fillStyle = chm.pal.strip;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-2.5, 11, 5, 11, 2);
    ctx.fill();
    ctx.stroke();

    // Dôme de cloche
    ctx.fillStyle = chm.pal.bell;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(10, -4, 11, 10);
    ctx.lineTo(-11, 10);
    ctx.quadraticCurveTo(-10, -4, 0, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = chm.pal.rim;
    ctx.globalAlpha = 0.65;
    ctx.beginPath();
    ctx.ellipse(-3.5, 2, 2.2, 4.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, env) {
    for (const rp of ripples) {
      const a = C.clamp(rp.life / rp.maxLife, 0, 1);
      ctx.save();
      ctx.strokeStyle = rp.col;
      ctx.globalAlpha = a * 0.72;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (C.is25DActive()) return;
    const bounds = C.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const chm of st.chimes) {
        drawChimeStand2D(ctx, chm, timeSec);
      }
    }
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    C.register25DSource(SOURCE_25D, (push) => {
      const bounds = C.getViewBounds(latestEnv, 200);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const chm of st.chimes) {
          push(chm.y, (ctx, projectPoint, eased, timeSec) => {
            const base = projectPoint(chm.x, chm.y, 0);
            const ctrl = projectPoint(chm.x + Math.sin(chm.angle) * chm.h * 0.45, chm.y, chm.h * 0.62 * eased);
            const tip = projectPoint(chm.x + Math.sin(chm.angle) * chm.h, chm.y, Math.cos(chm.angle) * chm.h * eased);
            const bellSway = Math.sin(chm.angle * 1.6 + timeSec * 2.2) * 0.16;
            const bsc = base.scale;
            const tsc = tip.scale;

            ctx.save();
            // Ombre au sol
            ctx.fillStyle = "rgba(14, 10, 28, 0.36)";
            ctx.beginPath();
            ctx.ellipse(base.x, base.y + 2 * bsc, 14 * bsc, 5.5 * bsc, 0, 0, Math.PI * 2);
            ctx.fill();

            // Tige courbe en verre
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(2, 4.8 * bsc);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(base.x, base.y);
            ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y);
            ctx.stroke();
            ctx.strokeStyle = "#a5f3fc";
            ctx.lineWidth = Math.max(1.2, 2.3 * bsc);
            ctx.stroke();

            // Cloche de verre suspendue au bout
            ctx.translate(tip.x, tip.y);
            ctx.rotate(chm.angle * 0.55 + bellSway);
            ctx.scale(tsc, tsc);

            if (chm.glow > 0.05) {
              ctx.fillStyle = chm.pal.bell;
              ctx.globalAlpha = chm.glow * 0.38;
              ctx.beginPath();
              ctx.arc(0, 6, 18 + chm.glow * 8, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }

            // Ruban flottant sous la cloche
            ctx.fillStyle = chm.pal.strip;
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.roundRect(-2.5, 11, 5, 11, 2);
            ctx.fill();
            ctx.stroke();

            // Dôme de cloche
            ctx.fillStyle = chm.pal.bell;
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, -6);
            ctx.quadraticCurveTo(10, -4, 11, 10);
            ctx.lineTo(-11, 10);
            ctx.quadraticCurveTo(-10, -4, 0, -6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Reflet
            ctx.fillStyle = chm.pal.rim;
            ctx.globalAlpha = 0.65;
            ctx.beginPath();
            ctx.ellipse(-3.5, 2, 2.2, 4.8, 0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }, chm.x);
        }
      }
    });
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    attach25D();
    ensureMotes();
    const safeDt = C.clamp(dt || 0.016, 0, 0.05);
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }

    const alien = env && env.alien;
    for (const st of chunkStates.values()) {
      for (const chm of st.chimes) {
        if (alien) {
          const dx = chm.x - alien.x;
          const dy = chm.y - alien.y;
          const d = Math.hypot(dx, dy);
          if (d < 34) {
            const dir = dx >= 0 ? 1 : -1;
            ringStand(chm, dir * 5.2 * safeDt * 12, true);
          }
        }
        // Ressort de rappel
        const acc = -52 * chm.angle - 4.2 * chm.vel;
        chm.vel += acc * safeDt;
        chm.angle = C.clamp(chm.angle + chm.vel * safeDt, -0.85, 0.85);
        if (chm.glow > 0) chm.glow = Math.max(0, chm.glow - safeDt * 1.4);
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      rp.life -= safeDt;
      rp.r = C.lerp(8, rp.maxR, 1 - C.clamp(rp.life / rp.maxLife, 0, 1));
      if (rp.life <= 0) ripples.splice(i, 1);
    }
    for (const m of motes) {
      m.x = (m.x + m.vx * safeDt + 1) % 1;
      m.y = (m.y + m.vy * safeDt + 1) % 1;
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec) {
    ensureMotes();
    ctx.save();
    for (const m of motes) {
      const a = 0.25 + 0.3 * Math.sin(timeSec * 2.4 + m.phase);
      ctx.globalAlpha = C.clamp(a, 0.08, 0.6);
      ctx.fillStyle = m.col;
      ctx.beginPath();
      ctx.arc(m.x * viewW, m.y * viewH, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const chm of st.chimes) {
        if (Math.hypot(wx - chm.x, wy - (chm.y - chm.h * 0.5)) <= 36) {
          dragPointer = chm;
          ringStand(chm, (wx >= chm.x ? -1 : 1) * 4.5, true);
          return true;
        }
      }
    }
    return false;
  }

  function onPointerMove(wx) {
    if (!dragPointer) return false;
    const dx = C.clamp((wx - dragPointer.x) * 0.03, -0.8, 0.8);
    dragPointer.angle = dx;
    return true;
  }

  function onPointerUp() {
    if (!dragPointer) return false;
    ringStand(dragPointer, -dragPointer.angle * 7.5, true);
    dragPointer = null;
    return true;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const chm of st.chimes) {
        if (Math.hypot(wx - chm.x, wy - (chm.y - chm.h * 0.5)) <= radius + 24) {
          ringStand(chm, (Math.random() > 0.5 ? 1 : -1) * 6.0, true);
          return true;
        }
      }
    }
    return false;
  }

  function reset() {
    chunkStates.clear();
    ripples.length = 0;
    dragPointer = null;
  }

  function onUnload() {
    if (loading) loading.hide();
    if (attached25D) {
      C.unregister25DSource(SOURCE_25D);
      attached25D = false;
    }
    reset();
  }

  const genObj = {
    id: GENERATOR_ID,
    name: "Prairie de Verre",
    description: "Prairie crépusculaire aux tiges-carillons chantantes et galets de verre translucides.",
    defaultParallax25D: true,
    sampleBiome,
    sampleElev,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldBefore,
    drawWorldAfter,
    update,
    drawOverlay,
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onProjectileHit,
    reset,
    onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_prairie_verre"] = genObj;
})();
