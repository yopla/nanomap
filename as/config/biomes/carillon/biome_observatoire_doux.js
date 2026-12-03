// Biome 7 : Observatoire des Horloges Douces (carillon/biome_observatoire_doux)
// Décor interactif : 6 obélisques-cloches autour du Grand Carillon & anneaux d'astrolabe céleste.
(function () {
  const GENERATOR_ID = "carillon/biome_observatoire_doux";
  const SOURCE_25D = "carillon_observatoire_doux_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-observatoire",
    [GENERATOR_ID, "biome_observatoire_doux"],
    "🔭",
    "Observatoire Doux",
    "#ffd166",
    "Terrasse céleste violet-laiton, astrolabe doré et Grand Carillon…"
  );

  const chunkStates = new Map();
  const chimeWaves = [];
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 707;
    return C.fbm(wx * (0.00075 / sc), wy * (0.00075 / sc), seed + 47, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 707;
    return C.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.011, wy * 0.011, ((env && env.worldSeed) || 707) + 83);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const colA = (env && env.groundColA) || [42, 32, 74];
    const colB = (env && env.groundColB) || [64, 46, 102];
    const colC = (env && env.groundColC) || [36, 48, 86];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.4, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.4, 0, 1));
    col = C.shadeRGB(col, elev * 0.14);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [78, 62, 118], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function ringBellPillar(b) {
    const now = Date.now();
    if (now - b.lastMs < 280) return;
    b.lastMs = now;
    b.glow = 1.0;
    C.playChime(b.noteIdx, { duration: 0.65, volume: 0.09 });
    chimeWaves.push({ x: b.x, y: b.y, r: 10, maxR: 88, life: 0.7, maxLife: 0.7, col: b.col });
    C.emitCarillonEvent("carillon_ring", { biomeId: "observatoire_doux", noteIdx: b.noteIdx });
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 77991;
    const rng = C.chunkRng(seed, cx, cy, 73);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 113));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const bells = [];
    const glyphs = [];

    for (let i = 0; i < 6; i++) {
      glyphs.push({
        x: ox + 36 + rng() * (CHUNK_SIZE - 72),
        y: oy + 36 + rng() * (CHUNK_SIZE - 72),
        r: 12 + rng() * 14,
      });
    }

    if (cx === 0 && cy === 0) {
      const palette = ["#6ee7ff", "#7bf1a8", "#f9a8d4", "#ffd166", "#c084fc", "#38e0d1"];
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6;
        bells.push({
          x: Math.cos(ang) * 195,
          y: Math.sin(ang) * 195,
          noteIdx: i,
          col: palette[i],
          glow: 0,
          lastMs: 0,
        });
      }
    } else if (((cx + cy) & 1) === 0) {
      const wx = ox + CHUNK_SIZE * 0.5;
      const wy = oy + CHUNK_SIZE * 0.5;
      if (Math.hypot(wx, wy) > LANDING_CLEAR_RADIUS) {
        bells.push({
          x: wx,
          y: wy,
          noteIdx: Math.floor(rng() * 8),
          col: "#ffd166",
          glow: 0,
          lastMs: 0,
        });
      }
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, bells });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "astral",
      accent: (env && env.accentRgb) || [255, 209, 102],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      glyphs,
      pickups,
      colliders: [],
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const gl of ch.glyphs || []) {
      g.strokeStyle = "rgba(255, 209, 102, 0.22)";
      g.lineWidth = 1.6;
      g.beginPath();
      g.arc(gl.x, gl.y, gl.r, 0, Math.PI * 2);
      g.stroke();
      g.beginPath();
      g.arc(gl.x, gl.y, gl.r * 0.45, 0, Math.PI * 2);
      g.stroke();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawWorldBefore(ctx, timeSec) {
    // Anneaux d'astrolabe dorés tournant autour de (0, 0)
    ctx.save();
    ctx.strokeStyle = "rgba(255, 209, 102, 0.34)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([14, 10]);
    ctx.rotate(timeSec * 0.14);
    ctx.beginPath();
    ctx.arc(0, 0, 178, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(-timeSec * 0.28);
    ctx.strokeStyle = "rgba(110, 231, 255, 0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    for (const w of chimeWaves) {
      const a = C.clamp(w.life / w.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.72;
      ctx.strokeStyle = w.col;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.r, w.r * 0.56, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawBellObelisk(ctx, b, timeSec) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 2.8 + b.noteIdx);
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.glow > 0.05) {
      ctx.fillStyle = b.col;
      ctx.globalAlpha = b.glow * 0.35;
      ctx.beginPath();
      ctx.arc(0, -14, 26 + b.glow * 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "#312456";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-9, -24, 18, 28, 4);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = b.col;
    ctx.beginPath();
    ctx.arc(0, -28 + pulse * 1.5, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (C.is25DActive()) return;
    const bounds = C.getViewBounds(env, 180);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const b of st.bells) drawBellObelisk(ctx, b, timeSec);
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
        for (const b of st.bells) {
          push(b.y, (ctx, projectPoint, eased, timeSec) => {
            const floatZ = (34 + Math.sin(timeSec * 2.5 + b.noteIdx) * 2.5) * eased;
            const p0 = projectPoint(b.x, b.y, 0);
            const pTop = projectPoint(b.x, b.y, 28 * eased);
            const pOrb = projectPoint(b.x, b.y, floatZ);
            const bsc = p0.scale;

            ctx.save();
            // Ombre au sol
            ctx.fillStyle = "rgba(14, 10, 28, 0.36)";
            ctx.beginPath();
            ctx.ellipse(p0.x, p0.y + 3 * bsc, 14 * bsc, 6 * bsc, 0, 0, Math.PI * 2);
            ctx.fill();

            // Obélisque en contour encre
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(4, 16 * bsc);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(p0.x, p0.y);
            ctx.lineTo(pTop.x, pTop.y);
            ctx.stroke();
            ctx.strokeStyle = "#312456";
            ctx.lineWidth = Math.max(2.5, 11.5 * bsc);
            ctx.stroke();

            // Halo d'accord si frappé
            if (b.glow > 0.05) {
              ctx.fillStyle = b.col;
              ctx.globalAlpha = b.glow * 0.38;
              ctx.beginPath();
              ctx.arc(pOrb.x, pOrb.y, (26 + b.glow * 10) * pOrb.scale, 0, Math.PI * 2);
              ctx.fill();
              ctx.globalAlpha = 1;
            }

            // Orbe cristal en lévitation
            ctx.fillStyle = b.col;
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(1.4, 2 * pOrb.scale);
            ctx.beginPath();
            ctx.arc(pOrb.x, pOrb.y, 9.5 * pOrb.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "rgba(255,255,255,0.65)";
            ctx.beginPath();
            ctx.arc(pOrb.x - 2.6 * pOrb.scale, pOrb.y - 2.6 * pOrb.scale, 3 * pOrb.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }, b.x);
        }
      }
    });
  }

  function update(dt, _timeSec, env) {
    latestEnv = env;
    attach25D();
    const safeDt = C.clamp(dt || 0.016, 0, 0.05);
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }
    const alien = env && env.alien;
    for (const st of chunkStates.values()) {
      for (const b of st.bells) {
        if (alien && Math.hypot(alien.x - b.x, alien.y - b.y) < 30) {
          ringBellPillar(b);
        }
        if (b.glow > 0) b.glow = Math.max(0, b.glow - safeDt * 1.4);
      }
    }
    for (let i = chimeWaves.length - 1; i >= 0; i--) {
      const w = chimeWaves[i];
      w.life -= safeDt;
      w.r = C.lerp(10, w.maxR, 1 - C.clamp(w.life / w.maxLife, 0, 1));
      if (w.life <= 0) chimeWaves.splice(i, 1);
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const b of st.bells) {
        if (Math.hypot(wx - b.x, wy - (b.y - 12)) <= 32) {
          ringBellPillar(b);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const b of st.bells) {
        if (Math.hypot(wx - b.x, wy - (b.y - 12)) <= radius + 24) {
          ringBellPillar(b);
          return true;
        }
      }
    }
    return false;
  }

  function reset() {
    chunkStates.clear();
    chimeWaves.length = 0;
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
    name: "Observatoire Doux",
    description: "Terrasse céleste aux anneaux d'astrolabe et obélisques-cloches harmoniques.",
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
  window.AssemblageBiomeGenerators["biome_observatoire_doux"] = genObj;
})();
