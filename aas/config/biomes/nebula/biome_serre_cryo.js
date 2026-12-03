// Biome 4 : Biodôme Cryo-Flore (nebula/biome_serre_cryo)
// Algo détourné du vent glaciaire + spores : brise givrée animée et radiateurs thermiques faisant éclore les capsules florales.
(function () {
  const GENERATOR_ID = "nebula/biome_serre_cryo";
  const SOURCE_25D = "nebula_serre_cryo_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-serre-cryo",
    [GENERATOR_ID, "biome_serre_cryo"],
    "🧊",
    "Biodôme Cryo-Flore",
    "#7dd3fc",
    "Serre cristalline givrée abritant des semences en stase et des radiateurs solaires…"
  );

  const chunkStates = new Map();
  const snowflakes = [];
  let latestEnv = null;

  function ensureSnow() {
    if (snowflakes.length) return;
    const rng = N.mulberry32(7331);
    for (let i = 0; i < 32; i++) {
      snowflakes.push({ x: rng(), y: rng(), vx: 0.025 + rng() * 0.03, vy: 0.012 + rng() * 0.02, r: 1.4 + rng() * 2.0, phase: rng() * Math.PI * 2 });
    }
  }

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3044;
    return N.fbm(wx * (0.00085 / sc), wy * (0.00085 / sc), seed + 29, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3044;
    return N.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.014, wy * 0.014, ((env && env.worldSeed) || 3044) + 51);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [18, 42, 62];
    const colB = (env && env.groundColB) || [24, 62, 74];
    const colC = (env && env.groundColC) || [18, 54, 52];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    return N.rgbStr(col);
  }

  function bloomPod(pod, playSfx = true) {
    pod.warmPulse = 1.0;
    if (playSfx) N.playSfTone("cryo", pod.toneIdx, { duration: 0.42, volume: 0.08 });
    if (!pod.bloomed) {
      pod.bloomed = true;
      N.emitNebulaEvent("cryo_flower_bloomed", { biomeId: "serre_cryo", x: pod.x, y: pod.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3044;
    const rng = N.chunkRng(seed, cx, cy, 41);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const frostHex = [];
    const pods = [];
    const colliders = [];

    const hexCount = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < hexCount; i++) {
      const wx = ox + 34 + rng() * (CHUNK_SIZE - 68);
      const wy = oy + 34 + rng() * (CHUNK_SIZE - 68);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 25) continue;
      frostHex.push({ x: wx, y: wy, r: 14 + rng() * 14 });
    }

    const podCount = (cx === 0 && cy === 0) ? 2 : (2 + Math.floor(rng() * 2));
    for (let i = 0; i < podCount; i++) {
      const wx = ox + 66 + rng() * (CHUNK_SIZE - 132);
      const wy = oy + 66 + rng() * (CHUNK_SIZE - 132);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      if (!N.canPlaceSpot(spots, wx, wy, 22, 52)) continue;
      N.registerSpot(spots, wx, wy, 22);
      pods.push({ x: wx, y: wy, bloomed: false, bloomT: 0, warmPulse: 0, toneIdx: Math.floor(rng() * 8) });
      colliders.push({ x: wx, y: wy, r: 11 });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, pods });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "glacial",
      accent: (env && env.accentRgb) || [125, 211, 252],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      frostHex, pickups, colliders,
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const h of ch.frostHex || []) {
      g.fillStyle = "rgba(186, 230, 253, 0.22)";
      g.strokeStyle = "rgba(125, 211, 252, 0.42)";
      g.lineWidth = 1.6;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = h.x + Math.cos(a) * h.r;
        const py = h.y + Math.sin(a) * h.r * 0.78;
        if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
      }
      g.closePath();
      g.fill();
      g.stroke();
    }
  }

  function drawChunk(ctx, ch, env) {
    N.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawPodAt(ctx, x, y, sc, pod, timeSec) {
    ctx.save();
    ctx.fillStyle = "rgba(8, 22, 34, 0.35)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4 * sc, 18 * sc, 7 * sc, 0, 0, Math.PI * 2);
    ctx.fill();

    if (pod.bloomed || pod.warmPulse > 0.05) {
      ctx.fillStyle = "#4ade80";
      ctx.globalAlpha = 0.22 + pod.warmPulse * 0.3;
      ctx.beginPath();
      ctx.arc(x, y - 10 * sc, (26 + pod.warmPulse * 8) * sc, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Dôme de serre (s'ouvre quand bloomT > 0)
    const openAngle = pod.bloomT * 0.7;
    ctx.fillStyle = pod.bloomed ? "rgba(74, 222, 128, 0.35)" : "rgba(186, 230, 253, 0.55)";
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2 * sc;
    ctx.beginPath();
    ctx.arc(x, y - 4 * sc - openAngle * 10 * sc, 16 * sc, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Fleur cryo-stellaire au centre
    const petals = 5;
    const fScale = (0.55 + pod.bloomT * 0.65) * sc;
    ctx.translate(x, y - 8 * sc);
    ctx.rotate(timeSec * (pod.bloomed ? 0.6 : 0));
    ctx.fillStyle = pod.bloomed ? "#4ade80" : "#7dd3fc";
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * i) / petals);
      ctx.beginPath();
      ctx.ellipse(0, -8 * fScale, 4.5 * fScale, 9 * fScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = pod.bloomed ? "#fde047" : "#e0f2fe";
    ctx.beginPath();
    ctx.arc(0, 0, 5 * fScale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldBefore() {}

  function drawWorldAfter(ctx, timeSec, env) {
    if (N.is25DActive()) return;
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pod of st.pods) drawPodAt(ctx, pod.x, pod.y, 1, pod, timeSec);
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
        for (const pod of st.pods) {
          push(pod.y, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(pod.x, pod.y, 2 * eased);
            drawPodAt(ctx, p.x, p.y, p.scale, pod, timeSec);
          }, pod.x);
        }
      }
    });
  }

  function update(dt, timeSec, env) {
    latestEnv = env;
    attach25D();
    ensureSnow();
    const safeDt = N.clamp(dt || 0.016, 0, 0.05);
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }
    const alien = env && env.alien;
    // Brise cryo douce (détournement discret du vent glaciaire)
    if (alien) {
      const gust = Math.sin(timeSec * 0.55) * 14;
      alien.x += gust * safeDt * 0.45;
    }
    for (const st of chunkStates.values()) {
      for (const pod of st.pods) {
        if (pod.warmPulse > 0) pod.warmPulse = Math.max(0, pod.warmPulse - safeDt * 1.4);
        if (pod.bloomed && pod.bloomT < 1) pod.bloomT = Math.min(1, pod.bloomT + safeDt * 1.8);
        if (alien && Math.hypot(pod.x - alien.x, pod.y - alien.y) < 38) {
          bloomPod(pod, !pod.bloomed);
        }
      }
    }
    for (const f of snowflakes) {
      f.x = (f.x + f.vx * safeDt + 1) % 1;
      f.y = (f.y + f.vy * safeDt + 1) % 1;
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec) {
    ensureSnow();
    ctx.save();
    for (const f of snowflakes) {
      ctx.globalAlpha = 0.35 + 0.25 * Math.sin(timeSec * 2 + f.phase);
      ctx.fillStyle = "#e0f2fe";
      ctx.beginPath();
      ctx.arc(f.x * viewW, f.y * viewH, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const pod of st.pods) {
        if (Math.hypot(wx - pod.x, wy - (pod.y - 10)) <= 36) {
          bloomPod(pod, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const pod of st.pods) {
        if (Math.hypot(wx - pod.x, wy - (pod.y - 10)) <= radius + 24) {
          bloomPod(pod, true);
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
    name: "Biodôme Cryo-Flore",
    description: "Dalles givrées à brise douce et capsules florales à réchauffer.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_serre_cryo"] = genObj;
})();
