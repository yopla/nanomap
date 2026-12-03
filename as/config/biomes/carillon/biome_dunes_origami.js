// Biome 4 : Dunes d'Origami (carillon/biome_dunes_origami)
// Décor interactif : plaques de papier pliées (grille élastique inspirée de dump_toys_a) libérant des mini-grues lumineuses.
(function () {
  const GENERATOR_ID = "carillon/biome_dunes_origami";
  const SOURCE_25D = "carillon_dunes_origami_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-origami",
    [GENERATOR_ID, "biome_dunes_origami"],
    "🦢",
    "Dunes d'Origami",
    "#fb923c",
    "Dunes géométriques pliées en papier crème et grues stellaires…"
  );

  const chunkStates = new Map();
  const paperCranes = [];
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 404;
    return C.fbm(wx * (0.0008 / sc), wy * (0.0008 / sc), seed + 31, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 404;
    return C.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.014, wy * 0.014, ((env && env.worldSeed) || 404) + 55);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const colA = (env && env.groundColA) || [176, 128, 92];
    const colB = (env && env.groundColB) || [214, 174, 132];
    const colC = (env && env.groundColC) || [136, 90, 74];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.35, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.35, 0, 1));
    col = C.shadeRGB(col, elev * 0.12);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [188, 152, 118], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function unfoldPlate(plate, playSound = true) {
    const now = Date.now();
    if (now - plate.lastMs < 420) return;
    plate.lastMs = now;
    plate.openTarget = plate.openTarget > 0.5 ? 0 : 1;
    plate.pulse = 1.0;
    if (playSound) C.playChime(plate.noteIdx, { duration: 0.45, volume: 0.08 });
    for (let i = 0; i < 3; i++) {
      const a = (Math.PI * 2 * i) / 3 + Math.random() * 0.4;
      paperCranes.push({
        x: plate.x,
        y: plate.y,
        vx: Math.cos(a) * 68,
        vy: Math.sin(a) * 68 - 22,
        rot: a,
        life: 1.5,
        maxLife: 1.5,
        col: i === 0 ? "#fef3c7" : (i === 1 ? "#67e8f9" : "#fb923c"),
      });
    }
    if (!plate.unfoldedOnce) {
      plate.unfoldedOnce = true;
      C.emitCarillonEvent("origami_unfolded", { biomeId: "dunes_origami", x: plate.x, y: plate.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 44991;
    const rng = C.chunkRng(seed, cx, cy, 43);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 101));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const folds = [];
    const plates = [];
    const colliders = [];

    // Facettes géométriques de dunes pliées
    const foldCount = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < foldCount; i++) {
      const wx = ox + 40 + rng() * (CHUNK_SIZE - 80);
      const wy = oy + 40 + rng() * (CHUNK_SIZE - 80);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 20) continue;
      const sz = 22 + rng() * 20;
      folds.push({
        x: wx,
        y: wy,
        sz,
        rot: rng() * Math.PI * 2,
        colA: rng() > 0.5 ? "#fde68a" : "#fed7aa",
        colB: "#ea580c",
      });
      if (sz > 36) colliders.push({ x: wx, y: wy, r: sz * 0.48 });
      C.registerSpot(spots, wx, wy, sz);
    }

    // Plaques d'origami interactives
    const plateTarget = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < plateTarget; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = i * Math.PI + 0.5;
        wx = Math.cos(ang) * 180;
        wy = Math.sin(ang) * 180;
      } else {
        wx = ox + 72 + rng() * (CHUNK_SIZE - 144);
        wy = oy + 72 + rng() * (CHUNK_SIZE - 144);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 35) continue;
      }
      if (!C.canPlaceSpot(spots, wx, wy, 30, 44)) continue;
      plates.push({
        x: wx,
        y: wy,
        r: 26,
        open: 0,
        openTarget: 0,
        pulse: 0,
        unfoldedOnce: false,
        lastMs: 0,
        noteIdx: Math.floor(rng() * 8),
      });
      C.registerSpot(spots, wx, wy, 30);
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, plates });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "desert",
      accent: (env && env.accentRgb) || [251, 146, 60],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      folds,
      pickups,
      colliders,
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const fd of ch.folds || []) {
      g.save();
      g.translate(fd.x, fd.y);
      g.rotate(fd.rot);
      g.fillStyle = "rgba(42, 22, 12, 0.22)";
      g.beginPath();
      g.moveTo(4, -fd.sz + 4);
      g.lineTo(fd.sz + 4, fd.sz * 0.7 + 4);
      g.lineTo(-fd.sz + 4, fd.sz * 0.7 + 4);
      g.closePath();
      g.fill();

      g.fillStyle = fd.colA;
      g.strokeStyle = "#161326";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, -fd.sz);
      g.lineTo(fd.sz, fd.sz * 0.7);
      g.lineTo(0, fd.sz * 0.3);
      g.closePath();
      g.fill();
      g.stroke();

      g.fillStyle = fd.colB;
      g.beginPath();
      g.moveTo(0, -fd.sz);
      g.lineTo(-fd.sz, fd.sz * 0.7);
      g.lineTo(0, fd.sz * 0.3);
      g.closePath();
      g.fill();
      g.stroke();
      g.restore();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawOrigamiPlate(ctx, pl) {
    const spread = 1 + pl.open * 0.55;
    ctx.save();
    ctx.translate(pl.x, pl.y);
    if (pl.pulse > 0.05) {
      ctx.strokeStyle = "#67e8f9";
      ctx.globalAlpha = pl.pulse * 0.75;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, pl.r * (1.2 + (1 - pl.pulse) * 0.8), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    const pts = [
      [0, -pl.r * spread],
      [pl.r * spread, 0],
      [0, pl.r * spread],
      [-pl.r * spread, 0],
    ];
    ctx.fillStyle = pl.open > 0.5 ? "#fef3c7" : "#fed7aa";
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    ctx.lineTo(pts[2][0], pts[2][1]);
    ctx.moveTo(pts[1][0], pts[1][1]);
    ctx.lineTo(pts[3][0], pts[3][1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, env) {
    const bounds = C.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pl of st.plates) drawOrigamiPlate(ctx, pl);
    }
  }

  function drawWorldAfter(ctx) {
    if (C.is25DActive()) return;
    for (const cr of paperCranes) {
      const a = C.clamp(cr.life / cr.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(cr.x, cr.y);
      ctx.rotate(cr.rot);
      ctx.fillStyle = cr.col;
      ctx.strokeStyle = "#161326";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-6, -8);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    C.register25DSource(SOURCE_25D, (push) => {
      const bounds = C.getViewBounds(latestEnv, 180);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const pl of st.plates) {
          push(pl.y, (ctx, projectPoint, eased) => {
            const spread = 1 + pl.open * 0.28;
            const r = pl.r * spread;
            const pN = projectPoint(pl.x, pl.y - r, 2 * eased);
            const pE = projectPoint(pl.x + r, pl.y, 2 * eased);
            const pS = projectPoint(pl.x, pl.y + r, 2 * eased);
            const pW = projectPoint(pl.x - r, pl.y, 2 * eased);
            const apex = projectPoint(pl.x, pl.y, (10 + pl.open * 16) * eased);

            ctx.save();
            // Facette gauche (lumière chaude)
            ctx.fillStyle = pl.open > 0.5 ? "#fef3c7" : "#fed7aa";
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = Math.max(1.4, 1.9 * apex.scale);
            ctx.beginPath();
            ctx.moveTo(pN.x, pN.y);
            ctx.lineTo(apex.x, apex.y);
            ctx.lineTo(pS.x, pS.y);
            ctx.lineTo(pW.x, pW.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Facette droite (pli ombré)
            ctx.fillStyle = pl.open > 0.5 ? "#fde68a" : "#fdba74";
            ctx.beginPath();
            ctx.moveTo(pN.x, pN.y);
            ctx.lineTo(pE.x, pE.y);
            ctx.lineTo(pS.x, pS.y);
            ctx.lineTo(apex.x, apex.y);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Pli cyan central
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = Math.max(1, 1.5 * apex.scale);
            ctx.beginPath();
            ctx.moveTo(pW.x, pW.y);
            ctx.lineTo(apex.x, apex.y);
            ctx.lineTo(pE.x, pE.y);
            ctx.stroke();
            ctx.restore();
          }, pl.x);
        }
      }
      for (const cr of paperCranes) {
        push(cr.y, (ctx, projectPoint, eased) => {
          const z = (18 + (1 - C.clamp(cr.life / cr.maxLife, 0, 1)) * 26) * eased;
          const pt = projectPoint(cr.x, cr.y, z);
          const a = C.clamp(cr.life / cr.maxLife, 0, 1);
          ctx.save();
          ctx.globalAlpha = a;
          ctx.translate(pt.x, pt.y);
          ctx.rotate(cr.rot);
          ctx.scale(pt.scale, pt.scale);
          ctx.fillStyle = cr.col;
          ctx.strokeStyle = "#161326";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(10, 0);
          ctx.lineTo(-6, -8);
          ctx.lineTo(-2, 0);
          ctx.lineTo(-6, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }, cr.x);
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
      for (const pl of st.plates) {
        if (alien && Math.hypot(alien.x - pl.x, alien.y - pl.y) < pl.r + 18) {
          unfoldPlate(pl, true);
        }
        pl.open = C.lerp(pl.open, pl.openTarget, safeDt * 6);
        if (pl.pulse > 0) pl.pulse = Math.max(0, pl.pulse - safeDt * 1.6);
      }
    }
    for (let i = paperCranes.length - 1; i >= 0; i--) {
      const cr = paperCranes[i];
      cr.x += cr.vx * safeDt;
      cr.y += cr.vy * safeDt;
      cr.rot += safeDt * 2.2;
      cr.life -= safeDt;
      if (cr.life <= 0) paperCranes.splice(i, 1);
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const pl of st.plates) {
        if (Math.hypot(wx - pl.x, wy - pl.y) <= pl.r + 16) {
          unfoldPlate(pl, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const pl of st.plates) {
        if (Math.hypot(wx - pl.x, wy - pl.y) <= pl.r + radius + 12) {
          unfoldPlate(pl, true);
          return true;
        }
      }
    }
    return false;
  }

  function reset() {
    chunkStates.clear();
    paperCranes.length = 0;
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
    name: "Dunes d'Origami",
    description: "Dunes pliées en papier stellaire et plaques d'origami libérant des grues lumineuses.",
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
  window.AssemblageBiomeGenerators["biome_dunes_origami"] = genObj;
})();
