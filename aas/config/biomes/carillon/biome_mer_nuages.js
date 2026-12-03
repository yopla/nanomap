// Biome 3 : Archipel des Nuages-Trampolines (carillon/biome_mer_nuages)
// Décor interactif : coussins-nuages élastiques (physique molle inspirée de marais_melon) et bulles d'aurore.
(function () {
  const GENERATOR_ID = "carillon/biome_mer_nuages";
  const SOURCE_25D = "carillon_mer_nuages_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-nuages",
    [GENERATOR_ID, "biome_mer_nuages"],
    "☁️",
    "Archipel des Nuages",
    "#f9a8d4",
    "Coussins de cumulus élastiques, bulles d'aurore et courants pastel…"
  );

  const chunkStates = new Map();
  const bubbles = [];
  let latestEnv = null;
  let draggedPad = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 303;
    return C.fbm(wx * (0.00075 / sc), wy * (0.00075 / sc), seed + 23, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 303;
    return C.fbm(wx * (0.0016 / sc), wy * (0.0016 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.009, wy * 0.009, ((env && env.worldSeed) || 303) + 61);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const colA = (env && env.groundColA) || [46, 54, 108];
    const colB = (env && env.groundColB) || [88, 66, 126];
    const colC = (env && env.groundColC) || [44, 98, 122];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.35, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.35, 0, 1));
    col = C.shadeRGB(col, elev * 0.12);
    const wave = 0.5 + 0.5 * Math.sin(wx * 0.006 + wy * 0.005);
    col = C.mixRGB(col, [249, 168, 212], wave * 0.07);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [78, 86, 146], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function bouncePad(pad, fx, fy, playSound = true) {
    pad.vx += C.clamp(fx, -18, 18);
    pad.vy += C.clamp(fy, -18, 18);
    pad.squash = 1.0;
    if (playSound) C.playChime(pad.noteIdx, { duration: 0.44, volume: 0.08 });
    for (let i = 0; i < 6; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 45;
      bubbles.push({
        x: pad.x + Math.cos(a) * pad.r * 0.4,
        y: pad.y + Math.sin(a) * pad.r * 0.3,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 20,
        r: 4 + Math.random() * 6,
        life: 0.9 + Math.random() * 0.5,
        maxLife: 1.4,
        col: i % 2 === 0 ? "#f9a8d4" : "#67e8f9",
      });
    }
    if (!pad.bouncedOnce) {
      pad.bouncedOnce = true;
      C.emitCarillonEvent("cloud_bounced", { biomeId: "mer_nuages", x: pad.x, y: pad.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 33991;
    const rng = C.chunkRng(seed, cx, cy, 41);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 97));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const pads = [];
    const wisps = [];

    // Bancs de nuages décoratifs au sol
    for (let i = 0; i < 4; i++) {
      wisps.push({
        x: ox + 30 + rng() * (CHUNK_SIZE - 60),
        y: oy + 30 + rng() * (CHUNK_SIZE - 60),
        rx: 38 + rng() * 42,
        ry: 16 + rng() * 14,
        col: rng() > 0.5 ? "rgba(253, 213, 232, 0.16)" : "rgba(165, 243, 252, 0.16)",
      });
    }

    // Coussins-nuages élastiques interactifs
    const padTarget = (cx === 0 && cy === 0) ? 2 : (1 + Math.floor(rng() * 2));
    for (let i = 0; i < padTarget; i++) {
      let wx, wy;
      if (cx === 0 && cy === 0) {
        const ang = i * Math.PI + 0.9;
        wx = Math.cos(ang) * 185;
        wy = Math.sin(ang) * 185;
      } else {
        wx = ox + 75 + rng() * (CHUNK_SIZE - 150);
        wy = oy + 75 + rng() * (CHUNK_SIZE - 150);
        if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 30) continue;
      }
      if (!C.canPlaceSpot(spots, wx, wy, 36, 48)) continue;
      pads.push({
        x: wx,
        y: wy,
        r: 32 + rng() * 10,
        ox: 0,
        oy: 0,
        vx: 0,
        vy: 0,
        squash: 0,
        bouncedOnce: false,
        lastTouchMs: 0,
        noteIdx: Math.floor(rng() * 8),
        tint: rng() > 0.45 ? "#fbcfe8" : "#a5f3fc",
      });
      C.registerSpot(spots, wx, wy, 36);
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, pads });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "ocean",
      accent: (env && env.accentRgb) || [249, 168, 212],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      wisps,
      pickups,
      colliders: [],
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const w of ch.wisps || []) {
      g.fillStyle = w.col;
      g.beginPath();
      g.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawCloudPad(ctx, pad, timeSec) {
    const px = pad.x + pad.ox;
    const py = pad.y + pad.oy;
    const scX = 1 + pad.squash * 0.22;
    const scY = 1 - pad.squash * 0.16;
    const bob = Math.sin(timeSec * 2.2 + pad.x * 0.01) * 2.5;
    ctx.save();
    ctx.fillStyle = "rgba(18, 16, 48, 0.32)";
    ctx.beginPath();
    ctx.ellipse(pad.x + 3, pad.y + 8, pad.r * 1.04, pad.r * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(px, py + bob);
    ctx.scale(scX, scY);
    ctx.fillStyle = pad.tint;
    ctx.strokeStyle = "#161326";
    ctx.lineWidth = 2.4;
    const lobes = [
      [-pad.r * 0.45, 2, pad.r * 0.56],
      [pad.r * 0.45, 2, pad.r * 0.56],
      [0, -pad.r * 0.16, pad.r * 0.72],
    ];
    for (const [lx, ly, lr] of lobes) {
      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, -pad.r * 0.1, pad.r * 0.68, pad.r * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldBefore(ctx, timeSec, env) {
    if (C.is25DActive()) return;
    const bounds = C.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const pad of st.pads) drawCloudPad(ctx, pad, timeSec);
    }
  }

  function drawWorldAfter(ctx) {
    if (C.is25DActive()) return;
    for (const b of bubbles) {
      const a = C.clamp(b.life / b.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = a * 0.75;
      ctx.fillStyle = b.col;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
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
      const bounds = C.getViewBounds(latestEnv, 200);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const pad of st.pads) {
          push(pad.y, (ctx, projectPoint, eased, timeSec) => {
            const xw = pad.x + pad.ox;
            const yw = pad.y + pad.oy;
            const base = projectPoint(xw, yw, 0);
            const pt = projectPoint(xw, yw, (10 + pad.squash * 6) * eased);
            const sx = (1 + pad.squash * 0.16) * pt.scale;
            const sy = (1 - pad.squash * 0.1) * pt.scale;
            const bob = Math.sin(timeSec * 2 + pad.noteIdx) * 1.8 * pt.scale;

            ctx.save();
            // Ombre au sol
            ctx.fillStyle = "rgba(18, 12, 42, 0.28)";
            ctx.beginPath();
            ctx.ellipse(base.x, base.y + 4 * base.scale, pad.r * 1.02 * base.scale, pad.r * 0.56 * base.scale, 0, 0, Math.PI * 2);
            ctx.fill();

            // Coussin nuageux 3 lobes soulevé en 2.5D
            ctx.translate(pt.x, pt.y + bob);
            ctx.scale(sx, sy);
            ctx.fillStyle = pad.tint;
            ctx.strokeStyle = "#161326";
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.ellipse(0, 0, pad.r, pad.r * 0.68, 0, 0, Math.PI * 2);
            ctx.ellipse(-pad.r * 0.55, 2, pad.r * 0.52, pad.r * 0.42, 0, 0, Math.PI * 2);
            ctx.ellipse(pad.r * 0.55, 2, pad.r * 0.52, pad.r * 0.42, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
            ctx.beginPath();
            ctx.ellipse(-pad.r * 0.24, -pad.r * 0.24, pad.r * 0.44, pad.r * 0.2, -0.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }, pad.x);
        }
      }
      for (const b of bubbles) {
        push(b.y, (ctx, projectPoint, eased) => {
          const pt = projectPoint(b.x, b.y, 24 * eased);
          const a = C.clamp(b.life / b.maxLife, 0, 1);
          ctx.save();
          ctx.globalAlpha = a * 0.8;
          ctx.fillStyle = b.col;
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = Math.max(1, 1.4 * pt.scale);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, b.r * pt.scale, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }, b.x);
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
      for (const pad of st.pads) {
        if (alien && now - pad.lastTouchMs > 460) {
          const dx = alien.x - pad.x;
          const dy = alien.y - pad.y;
          const dist = Math.hypot(dx, dy);
          if (dist < pad.r + 16) {
            pad.lastTouchMs = now;
            bouncePad(pad, -dx * 0.25, -dy * 0.25, true);
            if (typeof env.applyAlienKnockback === "function") {
              env.applyAlienKnockback(dx, dy, 52);
            }
          }
        }
        pad.vx += (-90 * pad.ox - 7 * pad.vx) * safeDt;
        pad.vy += (-90 * pad.oy - 7 * pad.vy) * safeDt;
        pad.ox = C.clamp(pad.ox + pad.vx * safeDt, -26, 26);
        pad.oy = C.clamp(pad.oy + pad.vy * safeDt, -26, 26);
        if (pad.squash > 0) pad.squash = Math.max(0, pad.squash - safeDt * 2.4);
      }
    }
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i];
      b.x += b.vx * safeDt;
      b.y += b.vy * safeDt;
      b.life -= safeDt;
      if (b.life <= 0) bubbles.splice(i, 1);
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const pad of st.pads) {
        if (Math.hypot(wx - pad.x, wy - pad.y) <= pad.r + 14) {
          draggedPad = pad;
          bouncePad(pad, 0, 0, true);
          return true;
        }
      }
    }
    return false;
  }

  function onPointerMove(wx, wy) {
    if (!draggedPad) return false;
    draggedPad.ox = C.clamp((wx - draggedPad.x) * 0.45, -24, 24);
    draggedPad.oy = C.clamp((wy - draggedPad.y) * 0.45, -24, 24);
    return true;
  }

  function onPointerUp() {
    if (!draggedPad) return false;
    bouncePad(draggedPad, -draggedPad.ox * 2.4, -draggedPad.oy * 2.4, true);
    draggedPad = null;
    return true;
  }

  function reset() {
    chunkStates.clear();
    bubbles.length = 0;
    draggedPad = null;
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
    name: "Archipel des Nuages",
    description: "Mer de nuages pastel aux coussins-trampolines élastiques et bulles d'aurore.",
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
    onPointerMove,
    onPointerUp,
    reset,
    onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_mer_nuages"] = genObj;
})();
