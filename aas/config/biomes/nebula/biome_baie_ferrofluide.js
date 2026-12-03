// Biome 1 : Baie de Ferrofluide (nebula/biome_baie_ferrofluide)
// Algo détourné de marais_puddles.js : bassins ferro-magnétiques hérissés vers l'Alien + pylônes inductifs interactifs.
(function () {
  const GENERATOR_ID = "nebula/biome_baie_ferrofluide";
  const SOURCE_25D = "nebula_baie_ferro_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-baie-ferro",
    [GENERATOR_ID, "biome_baie_ferrofluide"],
    "🧲",
    "Baie de Ferrofluide",
    "#38f2ff",
    "Bassins de liquide magnétique réactif et pylônes inductifs autour de l'épave…"
  );

  const chunkStates = new Map();
  const sparks = [];
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3011;
    return N.fbm(wx * (0.0009 / sc), wy * (0.0009 / sc), seed + 17, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3011;
    return N.fbm(wx * (0.0018 / sc), wy * (0.0018 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.014, wy * 0.014, ((env && env.worldSeed) || 3011) + 73);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [16, 28, 48];
    const colB = (env && env.groundColB) || [24, 48, 72];
    const colC = (env && env.groundColC) || [18, 38, 60];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = N.mixRGB(col, [28, 52, 76], N.clamp(1 - d / clearR, 0, 1) * 0.6);
    }
    return N.rgbStr(col);
  }

  function activatePylon(py, playSfx = true) {
    if (py.cooldown > 0 && py.active) return;
    py.cooldown = 0.4;
    py.pulse = 1.0;
    if (playSfx) N.playSfTone("mag", py.toneIdx, { duration: 0.38, volume: 0.08 });
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      sparks.push({ x: py.x, y: py.y - 16, vx: Math.cos(a) * 58, vy: Math.sin(a) * 58 - 18, life: 0.45, maxLife: 0.45, col: "#38f2ff" });
    }
    if (!py.active) {
      py.active = true;
      N.emitNebulaEvent("ferro_pylon_activated", { biomeId: "baie_ferrofluide", x: py.x, y: py.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3011;
    const rng = N.chunkRng(seed, cx, cy, 19);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const plates = [];
    const pools = [];
    const pylons = [];
    const colliders = [];

    // Plaques métalliques hexagonales
    const plateCount = 4 + Math.floor(rng() * 4);
    for (let i = 0; i < plateCount; i++) {
      const wx = ox + 34 + rng() * (CHUNK_SIZE - 68);
      const wy = oy + 34 + rng() * (CHUNK_SIZE - 68);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 20) continue;
      plates.push({ x: wx, y: wy, r: 16 + rng() * 16, rot: rng() * Math.PI });
    }

    // Bassins de ferrofluide (dérivés des flaques à lobes)
    const poolCount = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < poolCount; i++) {
      const wx = ox + 64 + rng() * (CHUNK_SIZE - 128);
      const wy = oy + 64 + rng() * (CHUNK_SIZE - 128);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const baseR = 26 + rng() * 24;
      if (!N.canPlaceSpot(spots, wx, wy, baseR, 40)) continue;
      N.registerSpot(spots, wx, wy, baseR);
      const lobes = [];
      const lobeN = 3 + Math.floor(rng() * 3);
      for (let k = 0; k < lobeN; k++) {
        const ang = (Math.PI * 2 * k) / lobeN + rng() * 0.5;
        const dist = baseR * (0.2 + rng() * 0.3);
        lobes.push({
          dx: Math.cos(ang) * dist,
          dy: Math.sin(ang) * dist,
          rx: baseR * (0.55 + rng() * 0.35),
          ry: baseR * (0.4 + rng() * 0.3),
        });
      }
      pools.push({ x: wx, y: wy, r: baseR, lobes, spikePhase: rng() * Math.PI * 2, intensity: 0 });
    }

    // Pylônes inductifs interactifs (dont 3 proches du vaisseau dans le chunk 0,0)
    const pylonTarget = (cx === 0 && cy === 0) ? 3 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < pylonTarget; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = (Math.PI * 2 * i) / 3 + 0.55;
        wx = Math.cos(ang) * 168;
        wy = Math.sin(ang) * 168;
      } else {
        wx = ox + 58 + rng() * (CHUNK_SIZE - 116);
        wy = oy + 58 + rng() * (CHUNK_SIZE - 116);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 60) continue;
      }
      if (!N.canPlaceSpot(spots, wx, wy, 20, 44)) continue;
      N.registerSpot(spots, wx, wy, 20);
      pylons.push({ x: wx, y: wy, h: 38, active: false, pulse: 0, cooldown: 0, toneIdx: Math.floor(rng() * 8) });
      colliders.push({ x: wx, y: wy, r: 12 });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, pools, pylons });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "ionic",
      accent: (env && env.accentRgb) || [56, 242, 255],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      plates,
      pickups,
      colliders,
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const p of ch.plates || []) {
      g.save();
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = "rgba(30, 52, 78, 0.55)";
      g.strokeStyle = "rgba(56, 242, 255, 0.25)";
      g.lineWidth = 1.6;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * p.r;
        const py = Math.sin(a) * p.r * 0.78;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  function drawChunk(ctx, ch, env) {
    N.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    const bounds = N.getViewBounds(env, 160);
    const alien = env && env.alien;
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pl of st.pools) {
        ctx.save();
        // Bassin sombre magnétique
        ctx.fillStyle = "rgba(7, 13, 28, 0.86)";
        for (const l of pl.lobes) {
          ctx.beginPath();
          ctx.ellipse(pl.x + l.dx, pl.y + l.dy, l.rx, l.ry, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = pl.intensity > 0.1 ? "#38f2ff" : "rgba(56, 242, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(pl.x, pl.y, pl.r * 0.85, pl.r * 0.65, 0, 0, Math.PI * 2);
        ctx.stroke();

        // Pics de ferrofluide orientés vers l'Alien lorsqu'il approche
        const spikeCount = 10;
        const aimAng = alien ? Math.atan2(alien.y - pl.y, alien.x - pl.x) : 0;
        const amp = 4 + pl.intensity * 10;
        ctx.fillStyle = "#111c33";
        ctx.strokeStyle = "#38f2ff";
        ctx.lineWidth = 1.4;
        for (let s = 0; s < spikeCount; s++) {
          const a = (Math.PI * 2 * s) / spikeCount + timeSec * 0.35;
          const bias = Math.max(0, Math.cos(a - aimAng));
          const len = amp * (0.4 + bias * 0.9) * (0.7 + 0.3 * Math.sin(timeSec * 5 + s + pl.spikePhase));
          const bx = pl.x + Math.cos(a) * (pl.r * 0.55);
          const by = pl.y + Math.sin(a) * (pl.r * 0.42);
          const tx = bx + Math.cos(a) * len;
          const ty = by + Math.sin(a) * len * 0.8 - len * 0.4;
          ctx.beginPath();
          ctx.moveTo(bx - Math.sin(a) * 4, by + Math.cos(a) * 3);
          ctx.lineTo(tx, ty);
          ctx.lineTo(bx + Math.sin(a) * 4, by - Math.cos(a) * 3);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function drawPylonAt(ctx, x, y, sc, h, py, timeSec) {
    ctx.save();
    ctx.fillStyle = "rgba(8, 12, 24, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 3 * sc, 15 * sc, 6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    // Base + mât inductif
    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.roundRect(x - 10 * sc, y - 6 * sc, 20 * sc, 9 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = py.active ? "#38f2ff" : "#64748b";
    ctx.beginPath();
    ctx.roundRect(x - 4 * sc, y - h * sc, 8 * sc, h * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();

    // Anneaux bobines
    for (let k = 0; k < 2; k++) {
      const ry = y - (14 + k * 11) * sc;
      ctx.fillStyle = py.active ? "#fb923c" : "#94a3b8";
      ctx.beginPath();
      ctx.ellipse(x, ry, 9 * sc, 3.8 * sc, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Orbe sommet
    const glow = py.active ? (0.75 + 0.25 * Math.sin(timeSec * 5)) : 0.25;
    if (py.active || py.pulse > 0.05) {
      ctx.fillStyle = "#38f2ff";
      ctx.globalAlpha = 0.28 + py.pulse * 0.35;
      ctx.beginPath();
      ctx.arc(x, y - h * sc, (16 + py.pulse * 8) * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = py.active ? "#fde047" : "#475569";
    ctx.globalAlpha = glow + 0.25;
    ctx.beginPath();
    ctx.arc(x, y - h * sc, 6.5 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (!N.is25DActive()) {
      const bounds = N.getViewBounds(env, 160);
      for (const st of chunkStates.values()) {
        if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
        for (const py of st.pylons) {
          drawPylonAt(ctx, py.x, py.y, 1, py.h, py, timeSec);
        }
      }
    }
    for (const sp of sparks) {
      const a = N.clamp(sp.life / sp.maxLife, 0, 1);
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
    N.register25DSource(SOURCE_25D, (push) => {
      const bounds = N.getViewBounds(latestEnv, 200);
      for (const st of chunkStates.values()) {
        if (!N.isChunkVisible(st, bounds, 512)) continue;
        for (const py of st.pylons) {
          push(py.y, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(py.x, py.y, 0);
            drawPylonAt(ctx, p.x, p.y, p.scale, py.h * eased, py, timeSec);
          }, py.x);
        }
      }
    });
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    attach25D();
    const safeDt = N.clamp(dt || 0.016, 0, 0.05);
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }
    const alien = env && env.alien;
    for (const st of chunkStates.values()) {
      for (const pl of st.pools) {
        if (alien) {
          const d = Math.hypot(pl.x - alien.x, pl.y - alien.y);
          const target = d < 165 ? N.clamp(1 - d / 165, 0, 1) : 0;
          pl.intensity = N.lerp(pl.intensity, target, safeDt * 5);
        }
      }
      for (const py of st.pylons) {
        if (py.cooldown > 0) py.cooldown = Math.max(0, py.cooldown - safeDt);
        if (py.pulse > 0) py.pulse = Math.max(0, py.pulse - safeDt * 1.6);
        if (alien && Math.hypot(py.x - alien.x, py.y - alien.y) < 38) {
          activatePylon(py, true);
        }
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

  function drawOverlay() {}

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const py of st.pylons) {
        if (Math.hypot(wx - py.x, wy - (py.y - 18)) <= 36) {
          activatePylon(py, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const py of st.pylons) {
        if (Math.hypot(wx - py.x, wy - (py.y - 18)) <= radius + 24) {
          activatePylon(py, true);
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
      N.unregister25DSource(SOURCE_25D);
      attached25D = false;
    }
    reset();
  }

  const genObj = {
    id: GENERATOR_ID,
    name: "Baie de Ferrofluide",
    description: "Bassins ferro-magnétiques hérissés vers l'Alien et pylônes inductifs interactifs.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_baie_ferrofluide"] = genObj;
})();
