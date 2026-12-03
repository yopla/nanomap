// Biome 3 : Plateau Anti-G (nebula/biome_plateau_gravite)
// Décor interactif : dalles anti-gravité donnant un boost de glisse et orbes flottants poussables vers des socles.
(function () {
  const GENERATOR_ID = "nebula/biome_plateau_gravite";
  const SOURCE_25D = "nebula_plateau_gravite_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-plateau-gravite",
    [GENERATOR_ID, "biome_plateau_gravite"],
    "🪐",
    "Plateau Anti-G",
    "#c084fc",
    "Terrasses violettes lévitantes, dalles anti-gravité et orbes flottants…"
  );

  const chunkStates = new Map();
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3033;
    return N.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 19, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3033;
    return N.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.013, wy * 0.013, ((env && env.worldSeed) || 3033) + 61);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [36, 22, 62];
    const colB = (env && env.groundColB) || [58, 32, 86];
    const colC = (env && env.groundColC) || [26, 36, 78];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    return N.rgbStr(col);
  }

  function lockPair(pair, playSfx = true) {
    if (pair.locked) return;
    pair.locked = true;
    pair.orbX = pair.padX;
    pair.orbY = pair.padY;
    pair.vx = 0;
    pair.vy = 0;
    if (playSfx) N.playSfTone("grav", pair.toneIdx, { duration: 0.45, volume: 0.09 });
    N.emitNebulaEvent("grav_orb_locked", { biomeId: "plateau_gravite", x: pair.padX, y: pair.padY });
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3033;
    const rng = N.chunkRng(seed, cx, cy, 31);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const shards = [];
    const pads = [];
    const pairs = [];

    const shardCount = 4 + Math.floor(rng() * 4);
    for (let i = 0; i < shardCount; i++) {
      const wx = ox + 30 + rng() * (CHUNK_SIZE - 60);
      const wy = oy + 30 + rng() * (CHUNK_SIZE - 60);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 20) continue;
      shards.push({ x: wx, y: wy, r: 9 + rng() * 10, rot: rng() * Math.PI * 2 });
    }

    const boostCount = 2 + Math.floor(rng() * 2);
    for (let i = 0; i < boostCount; i++) {
      const wx = ox + 64 + rng() * (CHUNK_SIZE - 128);
      const wy = oy + 64 + rng() * (CHUNK_SIZE - 128);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      if (!N.canPlaceSpot(spots, wx, wy, 26, 48)) continue;
      N.registerSpot(spots, wx, wy, 26);
      pads.push({ x: wx, y: wy, r: 26, boostTimer: 0 });
    }

    const pairCount = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < pairCount; i++) {
      const px = ox + 84 + rng() * (CHUNK_SIZE - 168);
      const py = oy + 84 + rng() * (CHUNK_SIZE - 168);
      if (Math.hypot(px, py) < LANDING_CLEAR_RADIUS + 20) continue;
      if (!N.canPlaceSpot(spots, px, py, 24, 60)) continue;
      N.registerSpot(spots, px, py, 24);
      const ang = rng() * Math.PI * 2;
      const dist = 54 + rng() * 28;
      pairs.push({
        padX: px,
        padY: py,
        orbX: px + Math.cos(ang) * dist,
        orbY: py + Math.sin(ang) * dist,
        vx: 0,
        vy: 0,
        locked: false,
        toneIdx: Math.floor(rng() * 8),
      });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, pads, pairs });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "astral",
      accent: (env && env.accentRgb) || [192, 132, 252],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      shards, pickups, colliders: [],
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const s of ch.shards || []) {
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.rot);
      g.fillStyle = "rgba(192, 132, 252, 0.35)";
      g.strokeStyle = "rgba(232, 121, 249, 0.55)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(0, -s.r);
      g.lineTo(s.r * 0.7, 0);
      g.lineTo(0, s.r);
      g.lineTo(-s.r * 0.7, 0);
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
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pad of st.pads) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.2 + pad.x * 0.02);
        ctx.save();
        ctx.fillStyle = "rgba(56, 242, 255, 0.16)";
        ctx.beginPath();
        ctx.ellipse(pad.x, pad.y, pad.r + pulse * 5, (pad.r + pulse * 5) * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#38f2ff";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(pad.x, pad.y, pad.r * 0.75, pad.r * 0.5, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      for (const pr of st.pairs) {
        ctx.save();
        ctx.strokeStyle = pr.locked ? "#fde047" : "#c084fc";
        ctx.lineWidth = 2.5;
        ctx.fillStyle = pr.locked ? "rgba(253, 224, 71, 0.25)" : "rgba(192, 132, 252, 0.18)";
        ctx.beginPath();
        ctx.ellipse(pr.padX, pr.padY, 20, 14, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        if (!pr.locked) {
          ctx.setLineDash([5, 5]);
          ctx.strokeStyle = "rgba(232, 121, 249, 0.45)";
          ctx.beginPath();
          ctx.moveTo(pr.orbX, pr.orbY);
          ctx.lineTo(pr.padX, pr.padY);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  function drawOrbAt(ctx, x, y, sc, pr, timeSec) {
    const hover = Math.sin(timeSec * 3.5 + pr.padX * 0.03) * 4 * sc;
    ctx.save();
    ctx.fillStyle = "rgba(16, 8, 34, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + 6 * sc, 13 * sc, 5 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = pr.locked ? "#fde047" : "#e879f9";
    ctx.lineWidth = 2.2 * sc;
    ctx.beginPath();
    ctx.ellipse(x, y - 10 * sc + hover, 18 * sc, 6 * sc, 0.25, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = pr.locked ? "#38f2ff" : "#c084fc";
    ctx.strokeStyle = "#0f172a";
    ctx.beginPath();
    ctx.arc(x, y - 10 * sc + hover, 11 * sc, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (N.is25DActive()) return;
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pr of st.pairs) {
        drawOrbAt(ctx, pr.orbX, pr.orbY, 1, pr, timeSec);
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
        for (const pr of st.pairs) {
          push(pr.orbY, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(pr.orbX, pr.orbY, 12 * eased);
            drawOrbAt(ctx, p.x, p.y, p.scale, pr, timeSec);
          }, pr.orbX);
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
      for (const pad of st.pads) {
        if (pad.boostTimer > 0) pad.boostTimer = Math.max(0, pad.boostTimer - safeDt);
        if (alien && Math.hypot(pad.x - alien.x, pad.y - alien.y) < pad.r + 12) {
          if (pad.boostTimer <= 0) {
            pad.boostTimer = 0.7;
            N.playSfTone("grav", 4, { duration: 0.25, volume: 0.06 });
          }
          alien.x += (alien.vx || 0) * safeDt * 0.55;
          alien.y += (alien.vy || 0) * safeDt * 0.55;
        }
      }
      for (const pr of st.pairs) {
        if (pr.locked) continue;
        if (alien) {
          const dx = pr.orbX - alien.x;
          const dy = pr.orbY - alien.y;
          const d = Math.hypot(dx, dy);
          if (d < 34 && d > 0.1) {
            pr.vx += (dx / d) * 140 * safeDt;
            pr.vy += (dy / d) * 140 * safeDt;
          }
        }
        pr.orbX += pr.vx * safeDt;
        pr.orbY += pr.vy * safeDt;
        pr.vx *= 0.9;
        pr.vy *= 0.9;
        if (Math.hypot(pr.orbX - pr.padX, pr.orbY - pr.padY) < 26) {
          lockPair(pr, true);
        }
      }
    }
  }

  function drawOverlay() {}

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const pr of st.pairs) {
        if (pr.locked) continue;
        if (Math.hypot(wx - pr.orbX, wy - (pr.orbY - 10)) <= 36) {
          const dx = pr.padX - pr.orbX;
          const dy = pr.padY - pr.orbY;
          const d = Math.hypot(dx, dy) || 1;
          pr.vx += (dx / d) * 185;
          pr.vy += (dy / d) * 185;
          N.playSfTone("grav", pr.toneIdx, { duration: 0.22, volume: 0.06 });
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const pr of st.pairs) {
        if (pr.locked) continue;
        if (Math.hypot(wx - pr.orbX, wy - (pr.orbY - 10)) <= radius + 24) {
          lockPair(pr, true);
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
    name: "Plateau Anti-G",
    description: "Dalles anti-gravité de glisse et orbes magnétiques à guider vers leur socle.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_plateau_gravite"] = genObj;
})();
