// Générateur de terrain volcanique fusionné avec Dino Ways to Die (config/biomes/dinodumb/dinodumb_map.js)
(function () {
  const D = (window.DinoDumbBiome = window.DinoDumbBiome || {});
  const GENERATOR_ID = "dinodumb/biome_dinodumb";
  const DINO_COLORS = ["#4ade80", "#38bdf8", "#fbbf24", "#f472b6", "#fb923c"];

  function getBaseGen() {
    const gens = window.AssemblageBiomeGenerators;
    return (gens && gens.biome_base) || null;
  }

  function makeVolcanicEnv(env) {
    const base = env || {};
    return Object.assign({}, base, {
      theme: "volcanic",
      groundColA: base.groundColA || [38, 22, 20],
      groundColB: base.groundColB || [61, 30, 20],
      groundColC: base.groundColC || [28, 26, 36],
      accentRgb: base.accentRgb || [255, 106, 43],
    });
  }

  function hash2(ix, iy, seed) {
    let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed, 1442695041);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix, iy, seed);
    const b = hash2(ix + 1, iy, seed);
    const c = hash2(ix, iy + 1, seed);
    const d = hash2(ix + 1, iy + 1, seed);
    return (a + (b - a) * ux) + ((c + (d - c) * ux) - (a + (b - a) * ux)) * uy;
  }

  function createInitialState() {
    return {
      seed: 849463,
      launchPending: false,
      rescuesAttempted: 0,
      rescuesWon: 0,
      rescuesFailed: 0,
      unloaded: false,
    };
  }

  function sampleElev(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleElev === "function") {
      return baseGen.sampleElev(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.002, wy * 0.002, seed + 13) * 2 - 1;
  }

  function sampleBiome(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleBiome === "function") {
      return baseGen.sampleBiome(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.001, wy * 0.001, seed + 41) * 2 - 1;
  }

  function sampleDetail(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleDetail === "function") {
      return baseGen.sampleDetail(wx, wy, makeVolcanicEnv(env));
    }
    const seed = (env && env.worldSeed) || (state && state.seed) || 849463;
    return valueNoise(wx * 0.012, wy * 0.012, seed + 97) * 2 - 1;
  }

  function sampleGroundColor(wx, wy, state, env) {
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.sampleGroundColor === "function") {
      return baseGen.sampleGroundColor(wx, wy, makeVolcanicEnv(env));
    }
    const d = sampleDetail(wx, wy, state, env);
    return d > 0.1 ? "#3d1e14" : (d < -0.1 ? "#1c1a24" : "#261614");
  }

  function generateChunk(cx, cy, env, state) {
    const vEnv = makeVolcanicEnv(env);
    const baseGen = getBaseGen();
    let ch;
    if (baseGen && typeof baseGen.generateChunk === "function") {
      ch = baseGen.generateChunk(cx, cy, vEnv);
    } else {
      const CHUNK_SIZE = vEnv.CHUNK_SIZE || 512;
      const TILE_COUNT = vEnv.TILE_COUNT || 8;
      const TILE_SIZE = vEnv.TILE_SIZE || CHUNK_SIZE / TILE_COUNT;
      const ox = cx * CHUNK_SIZE;
      const oy = cy * CHUNK_SIZE;
      const tiles = [];
      for (let ty = 0; ty < TILE_COUNT; ty++) {
        for (let tx = 0; tx < TILE_COUNT; tx++) {
          tiles.push(sampleGroundColor(ox + (tx + 0.5) * TILE_SIZE, oy + (ty + 0.5) * TILE_SIZE, state, vEnv));
        }
      }
      ch = {
        cx,
        cy,
        ox,
        oy,
        generator: GENERATOR_ID,
        theme: "volcanic",
        accent: vEnv.accentRgb || [255, 106, 43],
        tiles,
        craters: [],
        rocks: [],
        crystals: [],
        flora: [],
        pickups: [],
        colliders: [],
      };
    }

    ch.generator = GENERATOR_ID;
    ch.theme = "volcanic";
    if (Array.isArray(ch.pickups)) {
      const seed = Number(vEnv.worldSeed || (state && state.seed) || 849463);
      for (let i = 0; i < ch.pickups.length; i++) {
        const p = ch.pickups[i];
        const h = hash2(cx * 31 + i, cy * 17 + (p.index || 0), seed);
        p._dinoColor = DINO_COLORS[Math.floor(h * DINO_COLORS.length) % DINO_COLORS.length];
        p._dinoPhase = h * Math.PI * 2;
        p._dinoFlip = h > 0.5;
      }
    }
    return ch;
  }

  function drawMiniCartoonDino(ctx, x, y, color, bounce, flipX, scale = 1) {
    ctx.save();
    ctx.translate(x, y - bounce);
    ctx.scale((flipX ? -1 : 1) * scale, scale);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#1e1b2e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(-16, -22, 32, 40, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(4, -10, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#1e1b2e";
    ctx.beginPath();
    ctx.arc(5, -10, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawChunk(ctx, ch, env) {
    const vEnv = makeVolcanicEnv(env);
    const baseGen = getBaseGen();
    if (baseGen && typeof baseGen.drawChunk === "function") {
      baseGen.drawChunk(ctx, ch, vEnv);
    } else {
      const TILE_COUNT = vEnv.TILE_COUNT || 8;
      const TILE_SIZE = vEnv.TILE_SIZE || 64;
      for (let ty = 0; ty < TILE_COUNT; ty++) {
        for (let tx = 0; tx < TILE_COUNT; tx++) {
          ctx.fillStyle = ch.tiles[ty * TILE_COUNT + tx] || "#261614";
          ctx.fillRect(ch.ox + tx * TILE_SIZE, ch.oy + ty * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
        }
      }
    }

    if (!Array.isArray(ch.pickups) || ch.pickups.length === 0) return;
    const timeSec = Number(vEnv.timeSec || (typeof performance !== "undefined" ? performance.now() * 0.001 : 0));

    for (const p of ch.pickups) {
      if (!p || p.collected) continue;
      const pulse = 0.5 + 0.5 * Math.sin(timeSec * 5.2 + (p._dinoPhase || 0));

      ctx.save();

      // Halo de détresse autour du loot volcanique
      ctx.strokeStyle = pulse > 0.5 ? "rgba(255, 107, 107, 0.85)" : "rgba(253, 224, 71, 0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 21 + pulse * 4, 0, Math.PI * 2);
      ctx.stroke();

      // Mini dino en danger à côté du loot
      const dx = p.x + (p._dinoFlip ? -20 : 20);
      const dy = p.y - 10;
      const bounce = Math.abs(Math.sin(timeSec * 6.5 + (p._dinoPhase || 0))) * 4.5;
      drawMiniCartoonDino(ctx, dx, dy, p._dinoColor || "#4ade80", bounce, p._dinoFlip, 0.58);

      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff8f0";
      ctx.strokeStyle = "#1e1b2e";
      ctx.lineWidth = 3;
      ctx.strokeText("🆘", dx, dy - bounce - 17);
      ctx.fillText("🆘", dx, dy - bounce - 17);
      ctx.restore();
    }
  }

  function drawWorldGround() {}
  function drawWorldProps() {}

  D.map = {
    createInitialState,
    sampleElev,
    sampleBiome,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldGround,
    drawWorldProps,
  };
})();
