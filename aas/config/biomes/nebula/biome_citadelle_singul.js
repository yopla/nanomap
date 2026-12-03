// Biome 6 : Citadelle Singulière (nebula/biome_citadelle_singul)
// Décor interactif : anneaux orbitaux à courant doux autour du Grand Relais Gravitaire et balises de phase à allumer.
(function () {
  const GENERATOR_ID = "nebula/biome_citadelle_singul";
  const SOURCE_25D = "nebula_citadelle_singul_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-citadelle-singul",
    [GENERATOR_ID, "biome_citadelle_singul"],
    "🛰️",
    "Citadelle Singulière",
    "#818cf8",
    "Anneaux métalliques concentriques et balises de phase autour du Grand Relais…"
  );

  const chunkStates = new Map();
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3066;
    return N.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 41, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3066;
    return N.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.014, wy * 0.014, ((env && env.worldSeed) || 3066) + 97);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [20, 24, 52];
    const colB = (env && env.groundColB) || [32, 38, 78];
    const colC = (env && env.groundColC) || [18, 36, 68];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    return N.rgbStr(col);
  }

  function lightBeacon(bc, playSfx = true) {
    bc.pulse = 1.0;
    if (playSfx) N.playSfTone("phase", bc.toneIdx, { duration: 0.44, volume: 0.085 });
    if (!bc.lit) {
      bc.lit = true;
      N.emitNebulaEvent("citadelle_beacon_lit", { biomeId: "citadelle_singul", x: bc.x, y: bc.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3066;
    const rng = N.chunkRng(seed, cx, cy, 67);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const conduits = [];
    const beacons = [];
    const colliders = [];

    const condCount = 4 + Math.floor(rng() * 4);
    for (let i = 0; i < condCount; i++) {
      const x1 = ox + 32 + rng() * (CHUNK_SIZE - 64);
      const y1 = oy + 32 + rng() * (CHUNK_SIZE - 64);
      if (Math.hypot(x1, y1) < LANDING_CLEAR_RADIUS - 20) continue;
      const horiz = rng() > 0.5;
      const len = 36 + rng() * 42;
      conduits.push({ x1, y1, x2: x1 + (horiz ? len : 0), y2: y1 + (horiz ? 0 : len) });
    }

    const beaconCount = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < beaconCount; i++) {
      const wx = ox + 66 + rng() * (CHUNK_SIZE - 132);
      const wy = oy + 66 + rng() * (CHUNK_SIZE - 132);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      if (!N.canPlaceSpot(spots, wx, wy, 22, 54)) continue;
      N.registerSpot(spots, wx, wy, 22);
      beacons.push({ x: wx, y: wy, lit: false, pulse: 0, toneIdx: Math.floor(rng() * 8) });
      colliders.push({ x: wx, y: wy, r: 12 });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, beacons });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "astral",
      accent: (env && env.accentRgb) || [129, 140, 248],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      conduits, pickups, colliders,
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    g.strokeStyle = "rgba(129, 140, 248, 0.34)";
    g.lineWidth = 3;
    for (const c of ch.conduits || []) {
      g.beginPath();
      g.moveTo(c.x1, c.y1);
      g.lineTo(c.x2, c.y2);
      g.stroke();
      g.fillStyle = "rgba(56, 242, 255, 0.5)";
      g.beginPath();
      g.arc(c.x1, c.y1, 3.5, 0, Math.PI * 2);
      g.arc(c.x2, c.y2, 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawChunk(ctx, ch, env) {
    N.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    // Anneaux concentriques orbitaux autour du Grand Relais (centre 0, -240)
    ctx.save();
    for (const r of [240, 360, 480]) {
      ctx.strokeStyle = "rgba(129, 140, 248, 0.22)";
      ctx.lineWidth = 2.4;
      ctx.setLineDash([14, 10]);
      ctx.lineDashOffset = -timeSec * 24;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBeaconAt(ctx, x, y, sc, bc, timeSec) {
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 32, 0.42)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * sc, 15 * sc, 6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    if (bc.lit || bc.pulse > 0.05) {
      ctx.fillStyle = "#38f2ff";
      ctx.globalAlpha = 0.24 + bc.pulse * 0.34;
      ctx.beginPath();
      ctx.arc(x, y - 22 * sc, (20 + bc.pulse * 8) * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.fillStyle = "#334155";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.roundRect(x - 6 * sc, y - 26 * sc, 12 * sc, 26 * sc, 4 * sc);
    ctx.fill();
    ctx.stroke();

    ctx.translate(x, y - 32 * sc);
    ctx.rotate(timeSec * (bc.lit ? 1.8 : 0.4));
    ctx.fillStyle = bc.lit ? "#fde047" : "#818cf8";
    ctx.beginPath();
    ctx.moveTo(0, -10 * sc);
    ctx.lineTo(8 * sc, 0);
    ctx.lineTo(0, 10 * sc);
    ctx.lineTo(-8 * sc, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (N.is25DActive()) return;
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const bc of st.beacons) drawBeaconAt(ctx, bc.x, bc.y, 1, bc, timeSec);
    }
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    N.register25DSource(SOURCE_25D, (push) => {
      const bounds = N.getViewBounds(latestEnv, 200);
      for (const st of chunkStates.values()) {
        if (!N.isChunkVisible(st, bounds, 512)) continue;
        for (const bc of st.beacons) {
          push(bc.y, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(bc.x, bc.y, 0);
            drawBeaconAt(ctx, p.x, p.y, p.scale * (0.7 + 0.3 * eased), bc, timeSec);
          }, bc.x);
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
    // Légère dérive orbitale sur l'anneau médian (340-380)
    if (alien) {
      const r = Math.hypot(alien.x, alien.y);
      if (r > 320 && r < 400) {
        const tx = -alien.y / r;
        const ty = alien.x / r;
        alien.x += tx * 16 * safeDt;
        alien.y += ty * 16 * safeDt;
      }
    }
    for (const st of chunkStates.values()) {
      for (const bc of st.beacons) {
        if (bc.pulse > 0) bc.pulse = Math.max(0, bc.pulse - safeDt * 1.4);
        if (alien && Math.hypot(bc.x - alien.x, bc.y - alien.y) < 38) {
          lightBeacon(bc, !bc.lit);
        }
      }
    }
  }

  function drawOverlay() {}

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const bc of st.beacons) {
        if (Math.hypot(wx - bc.x, wy - (bc.y - 18)) <= 36) {
          lightBeacon(bc, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const bc of st.beacons) {
        if (Math.hypot(wx - bc.x, wy - (bc.y - 18)) <= radius + 24) {
          lightBeacon(bc, true);
          return true;
        }
      }
    }
    return false;
  }

  function reset() { chunkStates.clear(); }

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
    name: "Citadelle Singulière",
    description: "Anneaux orbitaux à courant doux et balises de phase du Grand Relais.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_citadelle_singul"] = genObj;
})();
