// Biome 6 : Grotte aux Lanternes (carillon/biome_abysse_lanternes)
// Décor interactif : lanternes endormies à allumer + pénombre douce percée de halos lumineux (inspirée de donjon_folklore).
(function () {
  const GENERATOR_ID = "carillon/biome_abysse_lanternes";
  const SOURCE_25D = "carillon_abysse_lanternes_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-abysse",
    [GENERATOR_ID, "biome_abysse_lanternes"],
    "🏮",
    "Grotte aux Lanternes",
    "#ff8fab",
    "Caverne indigo veloutée et bocaux-lanternes prêts à s'éveiller…"
  );

  const chunkStates = new Map();
  let latestEnv = null;
  let darknessCanvas = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 606;
    return C.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 41, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 606;
    return C.fbm(wx * (0.0018 / sc), wy * (0.0018 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.012, wy * 0.012, ((env && env.worldSeed) || 606) + 71);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const colA = (env && env.groundColA) || [24, 20, 52];
    const colB = (env && env.groundColB) || [38, 28, 72];
    const colC = (env && env.groundColC) || [20, 32, 66];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.4, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.4, 0, 1));
    col = C.shadeRGB(col, elev * 0.14);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [48, 38, 86], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function lightLantern(lan) {
    if (lan.lit) return;
    lan.lit = true;
    lan.flash = 1.0;
    C.playChime(lan.noteIdx, { duration: 0.55, volume: 0.09 });
    C.emitCarillonEvent("lantern_lit", { biomeId: "abysse_lanternes", x: lan.x, y: lan.y });
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 66991;
    const rng = C.chunkRng(seed, cx, cy, 61);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 109));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const lanternCrystals = [];
    const lanterns = [];
    const colliders = [];

    const cryCount = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < cryCount; i++) {
      const wx = ox + 36 + rng() * (CHUNK_SIZE - 72);
      const wy = oy + 36 + rng() * (CHUNK_SIZE - 72);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      const sc = 0.8 + rng() * 0.6;
      lanternCrystals.push({ x: wx, y: wy, sc, col: rng() > 0.5 ? "#818cf8" : "#c084fc" });
      C.registerSpot(spots, wx, wy, 14 * sc);
      if (sc > 1.15) colliders.push({ x: wx, y: wy, r: 12 * sc });
    }

    const lanTarget = (cx === 0 && cy === 0) ? 3 : (2 + Math.floor(rng() * 2));
    for (let i = 0; i < lanTarget; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = (Math.PI * 2 * i) / 3 + 0.3;
        wx = Math.cos(ang) * 168;
        wy = Math.sin(ang) * 168;
      } else {
        wx = ox + 64 + rng() * (CHUNK_SIZE - 128);
        wy = oy + 64 + rng() * (CHUNK_SIZE - 128);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 55) continue;
      }
      if (!C.canPlaceSpot(spots, wx, wy, 24, 42)) continue;
      lanterns.push({
        x: wx,
        y: wy,
        lit: false,
        flash: 0,
        noteIdx: Math.floor(rng() * 8),
        phase: rng() * Math.PI * 2,
      });
      C.registerSpot(spots, wx, wy, 24);
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, lanterns });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "space",
      accent: (env && env.accentRgb) || [255, 143, 171],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      lanternCrystals,
      pickups,
      colliders,
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const cr of ch.lanternCrystals || []) {
      g.save();
      g.translate(cr.x, cr.y);
      g.fillStyle = cr.col;
      g.strokeStyle = "#161326";
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(0, -16 * cr.sc);
      g.lineTo(10 * cr.sc, 4 * cr.sc);
      g.lineTo(0, 10 * cr.sc);
      g.lineTo(-10 * cr.sc, 4 * cr.sc);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawLantern(ctx, lan, timeSec) {
    const bob = lan.lit ? Math.sin(timeSec * 2.5 + lan.phase) * 3 : 0;
    ctx.save();
    ctx.translate(lan.x, lan.y + bob);
    if (lan.lit) {
      ctx.fillStyle = "rgba(255, 186, 118, 0.25)";
      ctx.beginPath();
      ctx.arc(0, -6, 36 + lan.flash * 14, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = lan.lit ? "#ffb36b" : "#3b3564";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.roundRect(-10, -18, 20, 24, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#f59e0b";
    ctx.beginPath();
    ctx.roundRect(-12, -21, 24, 5, 2);
    ctx.roundRect(-12, 4, 24, 5, 2);
    ctx.fill();
    ctx.stroke();

    if (lan.lit) {
      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(0, -6, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (C.is25DActive()) return;
    const bounds = C.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const lan of st.lanterns) drawLantern(ctx, lan, timeSec);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    if (typeof document === "undefined" || !env || !env.cam) return;
    if (!darknessCanvas) darknessCanvas = document.createElement("canvas");
    if (darknessCanvas.width !== viewW || darknessCanvas.height !== viewH) {
      darknessCanvas.width = viewW;
      darknessCanvas.height = viewH;
    }
    const dg = darknessCanvas.getContext("2d");
    if (!dg) return;
    dg.clearRect(0, 0, viewW, viewH);
    dg.fillStyle = "rgba(10, 8, 28, 0.36)";
    dg.fillRect(0, 0, viewW, viewH);

    dg.globalCompositeOperation = "destination-out";
    const cam = env.cam;
    const zoom = Math.max(0.2, Number(env.currentZoom) || 1);
    const toScreen = (wx, wy) => {
      if (C.is25DActive()) {
        const p25 = C.project25D(wx, wy, 10);
        if (p25) return [p25.x, p25.y];
      }
      let dx = (wx - cam.x) * zoom;
      let dy = (wy - cam.y) * zoom;
      if (cam.angle) {
        const ca = Math.cos(-cam.angle);
        const sa = Math.sin(-cam.angle);
        const rx = dx * ca - dy * sa;
        const ry = dx * sa + dy * ca;
        dx = rx;
        dy = ry;
      }
      return [viewW * 0.5 + dx, viewH * 0.5 + dy];
    };
    const punch = (wx, wy, rad) => {
      const [sx, sy] = toScreen(wx, wy);
      const r = rad * zoom;
      if (sx + r < 0 || sx - r > viewW || sy + r < 0 || sy - r > viewH) return;
      const gr = dg.createRadialGradient(sx, sy, r * 0.15, sx, sy, r);
      gr.addColorStop(0, "rgba(0,0,0,1)");
      gr.addColorStop(1, "rgba(0,0,0,0)");
      dg.fillStyle = gr;
      dg.beginPath();
      dg.arc(sx, sy, r, 0, Math.PI * 2);
      dg.fill();
    };
    if (env.alien) punch(env.alien.x, env.alien.y, 210);
    punch(Number(env.shipX || 0), Number(env.shipY || 0), 230);
    for (const st of chunkStates.values()) {
      for (const lan of st.lanterns) {
        if (lan.lit) punch(lan.x, lan.y, 185);
      }
    }
    dg.globalCompositeOperation = "source-over";
    ctx.drawImage(darknessCanvas, 0, 0);
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    C.register25DSource(SOURCE_25D, (push) => {
      const bounds = C.getViewBounds(latestEnv, 180);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const lan of st.lanterns) {
          push(lan.y, (ctx, projectPoint, eased, timeSec) => {
            const bob = lan.lit ? Math.sin(timeSec * 2.5 + lan.phase) * 3 : 0;
            const b = projectPoint(lan.x, lan.y, 0);
            const pt = projectPoint(lan.x, lan.y, (18 + bob) * eased);
            const bsc = b.scale;
            const sc = pt.scale;

            ctx.save();
            // Ombre au sol
            ctx.fillStyle = "rgba(8, 6, 22, 0.42)";
            ctx.beginPath();
            ctx.ellipse(b.x, b.y + 3 * bsc, 13 * bsc, 6 * bsc, 0, 0, Math.PI * 2);
            ctx.fill();

            // Socle sombre jusqu'au bocal
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(2, 6 * bsc);
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(b.x, b.y);
            ctx.lineTo(pt.x, pt.y + 8 * sc);
            ctx.stroke();

            // Halo si allumée
            if (lan.lit) {
              ctx.fillStyle = "rgba(255, 186, 118, 0.28)";
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, (34 + lan.flash * 14) * sc, 0, Math.PI * 2);
              ctx.fill();
            }

            // Bocal lanterne en verre
            ctx.translate(pt.x, pt.y);
            ctx.scale(sc, sc);
            ctx.fillStyle = lan.lit ? "#ffb36b" : "#3b3564";
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.roundRect(-10, -12, 20, 24, 6);
            ctx.fill();
            ctx.stroke();

            // Cœur lumineux ou endormi
            ctx.fillStyle = lan.lit ? "#fef3c7" : "#6d64a6";
            ctx.beginPath();
            ctx.arc(0, 0, lan.lit ? 5.5 : 3.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }, lan.x);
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
      for (const lan of st.lanterns) {
        if (!lan.lit && alien && Math.hypot(alien.x - lan.x, alien.y - lan.y) < 34) {
          lightLantern(lan);
        }
        if (lan.flash > 0) lan.flash = Math.max(0, lan.flash - safeDt * 1.5);
      }
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const lan of st.lanterns) {
        if (Math.hypot(wx - lan.x, wy - lan.y) <= 32) {
          lightLantern(lan);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const lan of st.lanterns) {
        if (Math.hypot(wx - lan.x, wy - lan.y) <= radius + 24) {
          lightLantern(lan);
          return true;
        }
      }
    }
    return false;
  }

  function reset() {
    chunkStates.clear();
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
    name: "Grotte aux Lanternes",
    description: "Caverne indigo veloutée illuminée par des bocaux-lanternes interactifs.",
    defaultParallax25D: true,
    sampleBiome,
    sampleElev,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldAfter,
    drawOverlay,
    update,
    onPointerDown,
    onProjectileHit,
    reset,
    onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_abysse_lanternes"] = genObj;
})();
