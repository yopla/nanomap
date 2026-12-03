// Biome 5 : Désert d'Hélios (nebula/biome_desert_helios)
// Décor interactif : héliostats orientables vers des tours-condensateurs solaires qui projettent des faisceaux dorés.
(function () {
  const GENERATOR_ID = "nebula/biome_desert_helios";
  const SOURCE_25D = "nebula_desert_helios_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-desert-helios",
    [GENERATOR_ID, "biome_desert_helios"],
    "☀️",
    "Désert d'Hélios",
    "#fbbf24",
    "Dunes d'obsidienne dorée, miroirs héliostats et tours-condensateurs plasma…"
  );

  const chunkStates = new Map();
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3055;
    return N.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 37, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3055;
    return N.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.014, wy * 0.014, ((env && env.worldSeed) || 3055) + 43);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [46, 32, 22];
    const colB = (env && env.groundColB) || [74, 48, 24];
    const colC = (env && env.groundColC) || [36, 28, 38];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    return N.rgbStr(col);
  }

  function chargeTower(tw, playSfx = true) {
    tw.pulse = 1.0;
    if (playSfx) N.playSfTone("helios", tw.toneIdx, { duration: 0.42, volume: 0.08 });
    if (!tw.charged) {
      tw.charged = true;
      N.emitNebulaEvent("helios_tower_charged", { biomeId: "desert_helios", x: tw.x, y: tw.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3055;
    const rng = N.chunkRng(seed, cx, cy, 53);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const dunes = [];
    const towers = [];
    const colliders = [];

    const duneCount = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < duneCount; i++) {
      const wx = ox + 32 + rng() * (CHUNK_SIZE - 64);
      const wy = oy + 32 + rng() * (CHUNK_SIZE - 64);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 20) continue;
      dunes.push({ x: wx, y: wy, rx: 24 + rng() * 24, ry: 8 + rng() * 8, rot: (rng() - 0.5) * 0.6 });
    }

    const towerCount = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < towerCount; i++) {
      const wx = ox + 78 + rng() * (CHUNK_SIZE - 156);
      const wy = oy + 78 + rng() * (CHUNK_SIZE - 156);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      if (!N.canPlaceSpot(spots, wx, wy, 24, 58)) continue;
      N.registerSpot(spots, wx, wy, 24);
      const ang = rng() * Math.PI * 2;
      towers.push({
        x: wx,
        y: wy,
        mirrorX: wx + Math.cos(ang) * 58,
        mirrorY: wy + Math.sin(ang) * 58,
        charged: false,
        pulse: 0,
        toneIdx: Math.floor(rng() * 8),
      });
      colliders.push({ x: wx, y: wy, r: 12 });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, towers });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "ionic",
      accent: (env && env.accentRgb) || [251, 191, 36],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      dunes, pickups, colliders,
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const d of ch.dunes || []) {
      g.save();
      g.translate(d.x, d.y);
      g.rotate(d.rot);
      g.fillStyle = "rgba(251, 191, 36, 0.14)";
      g.beginPath();
      g.ellipse(0, 0, d.rx, d.ry, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
  }

  function drawChunk(ctx, ch, env) {
    N.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawWorldBefore(ctx, timeSec, env) {
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const tw of st.towers) {
        if (tw.charged || tw.pulse > 0.05) {
          ctx.save();
          ctx.strokeStyle = "#fde047";
          ctx.globalAlpha = tw.charged ? (0.65 + 0.25 * Math.sin(timeSec * 6)) : tw.pulse;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(tw.mirrorX, tw.mirrorY - 12);
          ctx.lineTo(tw.x, tw.y - 26);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
  }

  function drawTowerAt(ctx, x, y, sc, tw, timeSec) {
    ctx.save();
    ctx.fillStyle = "rgba(18, 10, 6, 0.4)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * sc, 15 * sc, 6 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#451a03";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.moveTo(x - 10 * sc, y);
    ctx.lineTo(x - 5 * sc, y - 34 * sc);
    ctx.lineTo(x + 5 * sc, y - 34 * sc);
    ctx.lineTo(x + 10 * sc, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tw.charged ? "#fde047" : "#fb923c";
    ctx.beginPath();
    ctx.arc(x, y - 34 * sc, (8 + Math.sin(timeSec * 4) * 0.8) * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawMirrorAt(ctx, x, y, sc, tw) {
    ctx.save();
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.ellipse(x, y + 2 * sc, 11 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const ang = Math.atan2(tw.y - y, tw.x - x);
    ctx.translate(x, y - 12 * sc);
    ctx.rotate(ang);
    ctx.fillStyle = tw.charged ? "#fde047" : "#fbbf24";
    ctx.beginPath();
    ctx.roundRect(-4 * sc, -12 * sc, 8 * sc, 24 * sc, 3 * sc);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (N.is25DActive()) return;
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const tw of st.towers) {
        drawTowerAt(ctx, tw.x, tw.y, 1, tw, timeSec);
        drawMirrorAt(ctx, tw.mirrorX, tw.mirrorY, 1, tw);
      }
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
        for (const tw of st.towers) {
          push(tw.y, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(tw.x, tw.y, 0);
            drawTowerAt(ctx, p.x, p.y, p.scale * (0.7 + 0.3 * eased), tw, timeSec);
          }, tw.x);
          push(tw.mirrorY, (ctx, projectPoint, eased) => {
            const p = projectPoint(tw.mirrorX, tw.mirrorY, 0);
            drawMirrorAt(ctx, p.x, p.y, p.scale * (0.75 + 0.25 * eased), tw);
          }, tw.mirrorX);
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
      for (const tw of st.towers) {
        if (tw.pulse > 0) tw.pulse = Math.max(0, tw.pulse - safeDt * 1.4);
        if (alien && (Math.hypot(tw.mirrorX - alien.x, tw.mirrorY - alien.y) < 36 || Math.hypot(tw.x - alien.x, tw.y - alien.y) < 36)) {
          chargeTower(tw, !tw.charged);
        }
      }
    }
  }

  function drawOverlay() {}

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const tw of st.towers) {
        if (Math.hypot(wx - tw.mirrorX, wy - (tw.mirrorY - 12)) <= 34 || Math.hypot(wx - tw.x, wy - (tw.y - 18)) <= 36) {
          chargeTower(tw, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const tw of st.towers) {
        if (Math.hypot(wx - tw.mirrorX, wy - (tw.mirrorY - 12)) <= radius + 24 || Math.hypot(wx - tw.x, wy - (tw.y - 18)) <= radius + 24) {
          chargeTower(tw, true);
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
    name: "Désert d'Hélios",
    description: "Dunes dorées et héliostats rechargeant les tours-condensateurs solaires.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_desert_helios"] = genObj;
})();
