// Biome 2 : Jardin des Pendules (carillon/biome_jardin_pendules)
// Décor interactif : engrenages de cuivre tactiles (inspirés de dump_toys) et fleurs-métronomes oscillantes.
(function () {
  const GENERATOR_ID = "carillon/biome_jardin_pendules";
  const SOURCE_25D = "carillon_jardin_pendules_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-jardin",
    [GENERATOR_ID, "biome_jardin_pendules"],
    "🕰️",
    "Jardin des Pendules",
    "#f6ad55",
    "Rouages en cuivre moussus, fleurs-métronomes et balanciers dorés…"
  );

  const chunkStates = new Map();
  const sparks = [];
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 202;
    return C.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 19, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 202;
    return C.fbm(wx * (0.0018 / sc), wy * (0.0018 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.011, wy * 0.011, ((env && env.worldSeed) || 202) + 77);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [46, 70, 50];
    const colB = (env && env.groundColB) || [78, 92, 46];
    const colC = (env && env.groundColC) || [64, 56, 42];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.4, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.4, 0, 1));
    col = C.shadeRGB(col, elev * 0.14 + det * 0.05);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [86, 82, 54], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function spinGear(gear, impulse, playSound = true) {
    gear.omega = C.clamp(gear.omega + impulse, -14, 14);
    gear.flash = 1.0;
    if (Math.abs(gear.omega) >= 4.2 && !gear.tuned) {
      gear.tuned = true;
      if (playSound) C.playChime(gear.noteIdx, { duration: 0.5, volume: 0.09 });
      for (let i = 0; i < 12; i++) {
        const a = (Math.PI * 2 * i) / 12;
        const spd = 45 + Math.random() * 55;
        sparks.push({ x: gear.x, y: gear.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: 0.6, maxLife: 0.6, col: "#fde047" });
      }
      C.emitCarillonEvent("gear_tuned", { biomeId: "jardin_pendules", x: gear.x, y: gear.y });
    } else if (playSound && Math.abs(impulse) > 1.5) {
      C.playChime(gear.noteIdx + 2, { duration: 0.28, volume: 0.05 });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 22991;
    const rng = C.chunkRng(seed, cx, cy, 29);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 83));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const mossRocks = [];
    const gears = [];
    const flowers = [];
    const colliders = [];

    // Pierres d'horloge moussues
    const rockCount = 2 + Math.floor(rng() * 3);
    for (let i = 0; i < rockCount; i++) {
      const wx = ox + 40 + rng() * (CHUNK_SIZE - 80);
      const wy = oy + 40 + rng() * (CHUNK_SIZE - 80);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const rad = 14 + rng() * 12;
      mossRocks.push({ x: wx, y: wy, r: rad, rot: rng() * Math.PI });
      C.registerSpot(spots, wx, wy, rad);
      if (rad > 20) colliders.push({ x: wx, y: wy, r: rad * 0.72 });
    }

    // Engrenages botaniques interactifs
    const gearCount = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < gearCount; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = i * Math.PI + 0.6;
        wx = Math.cos(ang) * 185;
        wy = Math.sin(ang) * 185;
      } else {
        wx = ox + 75 + rng() * (CHUNK_SIZE - 150);
        wy = oy + 75 + rng() * (CHUNK_SIZE - 150);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 40) continue;
      }
      if (!C.canPlaceSpot(spots, wx, wy, 36, 48)) continue;
      gears.push({
        x: wx,
        y: wy,
        r: 28 + rng() * 10,
        teeth: 8 + Math.floor(rng() * 4),
        angle: rng() * Math.PI * 2,
        omega: 0.4 + rng() * 0.4,
        flash: 0,
        tuned: false,
        noteIdx: Math.floor(rng() * 8),
        lastTouchMs: 0,
      });
      C.registerSpot(spots, wx, wy, 36);
    }

    // Fleurs-métronomes oscillantes
    const flowerCount = 3 + Math.floor(rng() * 4);
    for (let i = 0; i < flowerCount; i++) {
      const wx = ox + 36 + rng() * (CHUNK_SIZE - 72);
      const wy = oy + 36 + rng() * (CHUNK_SIZE - 72);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 30) continue;
      flowers.push({
        x: wx,
        y: wy,
        h: 22 + rng() * 10,
        phase: rng() * Math.PI * 2,
        col: rng() > 0.5 ? "#fde047" : "#fb7185",
      });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, gears, flowers });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "jungle",
      accent: (env && env.accentRgb) || [246, 173, 85],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      mossRocks,
      pickups,
      colliders,
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const r of ch.mossRocks || []) {
      g.save();
      g.translate(r.x, r.y);
      g.rotate(r.rot);
      g.fillStyle = "rgba(18, 22, 14, 0.3)";
      g.beginPath();
      g.ellipse(3, 4, r.r, r.r * 0.78, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = "#5c6b50";
      g.strokeStyle = "#161326";
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 0, r.r, r.r * 0.78, 0, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.strokeStyle = "#d97706";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(0, 0, r.r * 0.45, 0, Math.PI * 1.4);
      g.stroke();
      g.restore();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawGear(ctx, gr) {
    ctx.save();
    ctx.translate(gr.x, gr.y);
    if (gr.tuned || gr.flash > 0.05) {
      ctx.fillStyle = gr.tuned ? "rgba(253, 224, 71, 0.24)" : `rgba(246, 173, 85, ${(gr.flash * 0.3).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(0, 0, gr.r + 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.rotate(gr.angle);
    ctx.fillStyle = gr.tuned ? "#fbbf24" : "#d97706";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2;
    const tCount = gr.teeth;
    ctx.beginPath();
    for (let i = 0; i < tCount * 2; i++) {
      const a = (Math.PI * i) / tCount;
      const rad = (i % 2 === 0) ? gr.r : gr.r * 0.76;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#3f4f32";
    ctx.beginPath();
    ctx.arc(0, 0, gr.r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = gr.tuned ? "#fef08a" : "#7bf1a8";
    ctx.beginPath();
    ctx.arc(0, 0, gr.r * 0.16, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFlower(ctx, fl, timeSec) {
    const sway = Math.sin(timeSec * 3.14 + fl.phase) * 0.42;
    const tx = fl.x + Math.sin(sway) * fl.h;
    const ty = fl.y - Math.cos(sway) * fl.h;
    ctx.save();
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(fl.x, fl.y);
    ctx.lineTo(tx, ty);
    ctx.stroke();
    ctx.strokeStyle = "#68d391";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = fl.col;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(tx, ty, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, env) {
    const bounds = C.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const gr of st.gears) drawGear(ctx, gr);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (!C.is25DActive()) {
      const bounds = C.getViewBounds(env, 140);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
        for (const fl of st.flowers) drawFlower(ctx, fl, timeSec);
      }
    }
    for (const sp of sparks) {
      const a = C.clamp(sp.life / sp.maxLife, 0, 1);
      ctx.fillStyle = sp.col;
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.2 * a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    C.register25DSource(SOURCE_25D, (push) => {
      const bounds = C.getViewBounds(latestEnv, 180);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const fl of st.flowers) {
          push(fl.y, (ctx, projectPoint, eased, timeSec) => {
            const sway = Math.sin(timeSec * 3.14 + fl.phase) * 0.42;
            const b = projectPoint(fl.x, fl.y, 0);
            const t = projectPoint(fl.x + Math.sin(sway) * fl.h, fl.y, Math.cos(sway) * fl.h * eased);
            ctx.save();
            // Ombre au sol
            ctx.fillStyle = "rgba(18, 22, 14, 0.34)";
            ctx.beginPath();
            ctx.ellipse(b.x, b.y + 1.5 * b.scale, 7 * b.scale, 3.2 * b.scale, 0, 0, Math.PI * 2);
            ctx.fill();
            // Tige avec contour encre
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(2, 4.2 * b.scale);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(t.x, t.y);
            ctx.stroke();
            ctx.strokeStyle = "#68d391";
            ctx.lineWidth = Math.max(1.2, 2.2 * b.scale);
            ctx.stroke();
            // Tête florale + cœur pâle
            ctx.fillStyle = fl.col;
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = 1.8 * t.scale;
            ctx.beginPath();
            ctx.arc(t.x, t.y, 6.8 * t.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#fef9c3";
            ctx.beginPath();
            ctx.arc(t.x, t.y, 2.5 * t.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }, fl.x);
        }
      }
    });
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    attach25D();
    const safeDt = C.clamp(dt || 0.016, 0, 0.05);
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }
    const alien = env && env.alien;
    const now = Date.now();
    for (const st of chunkStates.values()) {
      for (const gr of st.gears) {
        if (alien && Math.hypot(alien.x - gr.x, alien.y - gr.y) < gr.r + 22 && now - gr.lastTouchMs > 380) {
          gr.lastTouchMs = now;
          spinGear(gr, 5.4, true);
        }
        gr.angle += gr.omega * safeDt;
        gr.omega = C.lerp(gr.omega, gr.tuned ? 1.8 : 0.45, safeDt * 0.75);
        if (gr.flash > 0) gr.flash = Math.max(0, gr.flash - safeDt * 1.8);
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const sp = sparks[i];
      sp.x += sp.vx * safeDt;
      sp.y += sp.vy * safeDt;
      sp.life -= safeDt;
      if (sp.life <= 0) sparks.splice(i, 1);
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const gr of st.gears) {
        if (Math.hypot(wx - gr.x, wy - gr.y) <= gr.r + 18) {
          spinGear(gr, 6.5, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const gr of st.gears) {
        if (Math.hypot(wx - gr.x, wy - gr.y) <= gr.r + radius + 12) {
          spinGear(gr, 7.0, true);
          return true;
        }
      }
    }
    return false;
  }

  function reset() {
    chunkStates.clear();
    sparks.length = 0;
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
    name: "Jardin des Pendules",
    description: "Jardin botanique d'horlogerie aux rouages tactiles en cuivre et fleurs-métronomes.",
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
    onPointerDown,
    onProjectileHit,
    reset,
    onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_jardin_pendules"] = genObj;
})();
