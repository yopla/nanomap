// Biome 2 : Jungle Optique (nebula/biome_foret_optique)
// Algo détourné de marais_vines.js (chaîne de ressorts + Bézier degré 5 getBez4) : câbles-lianes à paquets de données lumineux.
(function () {
  const GENERATOR_ID = "nebula/biome_foret_optique";
  const SOURCE_25D = "nebula_foret_optique_25d";
  const N = window.NebulaBiomes;

  const loading = N.registerPreloader(
    "nebula-foret-optique",
    [GENERATOR_ID, "biome_foret_optique"],
    "🧬",
    "Jungle Optique",
    "#34d399",
    "Fougères de fibre optique souples et nœuds-routeurs bio-luminescents…"
  );

  const chunkStates = new Map();
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3022;
    return N.fbm(wx * (0.00085 / sc), wy * (0.00085 / sc), seed + 23, 2);
  }

  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 3022;
    return N.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }

  function sampleDetail(wx, wy, env) {
    return N.valueNoise2D(wx * 0.013, wy * 0.013, ((env && env.worldSeed) || 3022) + 89);
  }

  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const det = sampleDetail(wx, wy, env);
    const colA = (env && env.groundColA) || [12, 34, 32];
    const colB = (env && env.groundColB) || [18, 56, 48];
    const colC = (env && env.groundColC) || [14, 42, 58];
    let col = bio < 0 ? N.mixRGB(colA, colB, N.clamp(-bio * 1.4, 0, 1)) : N.mixRGB(colA, colC, N.clamp(bio * 1.4, 0, 1));
    col = N.shadeRGB(col, elev * 0.14 + det * 0.05);
    return N.rgbStr(col);
  }

  function doSpring(a, b, rest, dtNorm) {
    const dx = a.cx - b.cx;
    const dy = a.cy - b.cy;
    let mag = Math.hypot(dx, dy);
    if (mag < 0.0001) mag = 0.0001;
    const nx = dx / mag;
    const ny = dy / mag;
    const ax = a.vx - b.vx;
    const ay = a.vy - b.vy;
    const imp = (((ax * nx + ay * ny) + (mag - rest) / 10) * 0.5) * 0.5 * dtNorm;
    a.vx += imp * (-0.5 * nx);
    a.vy += imp * (-0.5 * ny);
    b.vx += imp * (0.5 * nx);
    b.vy += imp * (0.5 * ny);
  }

  function syncRouter(rt, playSfx = true) {
    rt.pulse = 1.0;
    for (const c of rt.cables) {
      c.packetT = 0.01;
    }
    if (playSfx) N.playSfTone("optic", rt.toneIdx, { duration: 0.35, volume: 0.08 });
    if (!rt.synced) {
      rt.synced = true;
      N.emitNebulaEvent("optic_node_synced", { biomeId: "foret_optique", x: rt.x, y: rt.y });
    }
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 3022;
    const rng = N.chunkRng(seed, cx, cy, 29);
    const pickups = N.spawnPickups(cx, cy, env, N.chunkRng(seed, cx, cy, 71));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = N.makeTiles(cx, cy, env, sampleGroundColor);
    const spots = [];
    const pads = [];
    const routers = [];
    const colliders = [];

    const padCount = 6 + Math.floor(rng() * 5);
    for (let i = 0; i < padCount; i++) {
      const wx = ox + 28 + rng() * (CHUNK_SIZE - 56);
      const wy = oy + 28 + rng() * (CHUNK_SIZE - 56);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 25) continue;
      pads.push({ x: wx, y: wy, r: 10 + rng() * 11, col: rng() > 0.5 ? "rgba(52, 211, 153, 0.36)" : "rgba(56, 242, 255, 0.32)" });
    }

    const routerCount = (cx === 0 && cy === 0) ? 2 : (2 + Math.floor(rng() * 2));
    for (let i = 0; i < routerCount; i++) {
      const wx = ox + 64 + rng() * (CHUNK_SIZE - 128);
      const wy = oy + 64 + rng() * (CHUNK_SIZE - 128);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS) continue;
      if (!N.canPlaceSpot(spots, wx, wy, 22, 54)) continue;
      N.registerSpot(spots, wx, wy, 22);

      const cables = [];
      for (let c = 0; c < 3; c++) {
        const ang = (Math.PI * 2 * c) / 3 + rng() * 0.5;
        const rest = 12 + rng() * 4;
        const nodes = [];
        for (let k = 0; k < 6; k++) {
          nodes.push({ cx: wx + Math.cos(ang) * k * rest * 0.72, cy: wy + Math.sin(ang) * k * rest * 0.55 - k * 4, vx: 0, vy: 0 });
        }
        cables.push({
          ang,
          rest,
          col: c % 2 === 0 ? "#34d399" : "#38f2ff",
          packetT: 0,
          nodes,
        });
      }
      routers.push({ x: wx, y: wy, synced: false, pulse: 0, toneIdx: Math.floor(rng() * 8), cables });
      colliders.push({ x: wx, y: wy, r: 12 });
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, routers });

    const ch = {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "fungal",
      accent: (env && env.accentRgb) || [52, 211, 153],
      subCount, subSize, tiles,
      craters: [], rocks: [], crystals: [], flora: [],
      pads, pickups, colliders,
    };
    N.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    for (const p of ch.pads || []) {
      g.fillStyle = p.col;
      g.beginPath();
      g.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = "rgba(167, 243, 208, 0.45)";
      g.lineWidth = 1.5;
      g.stroke();
    }
  }

  function drawChunk(ctx, ch, env) {
    N.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawCableCurve(ctx, cable, synced) {
    const nd = cable.nodes;
    ctx.strokeStyle = "#06201c";
    ctx.lineWidth = 4.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(nd[0].cx, nd[0].cy);
    for (let s = 1; s <= 10; s++) {
      const t = s / 10;
      const bx = N.getBez4(nd[0].cx, nd[1].cx, nd[2].cx, nd[3].cx, nd[4].cx, nd[5].cx, t);
      const by = N.getBez4(nd[0].cy, nd[1].cy, nd[2].cy, nd[3].cy, nd[4].cy, nd[5].cy, t);
      ctx.lineTo(bx, by);
    }
    ctx.stroke();
    ctx.strokeStyle = synced ? cable.col : "rgba(52, 211, 153, 0.65)";
    ctx.lineWidth = 2.4;
    ctx.stroke();

    if (cable.packetT > 0 && cable.packetT < 1) {
      const px = N.getBez4(nd[0].cx, nd[1].cx, nd[2].cx, nd[3].cx, nd[4].cx, nd[5].cx, cable.packetT);
      const py = N.getBez4(nd[0].cy, nd[1].cy, nd[2].cy, nd[3].cy, nd[4].cy, nd[5].cy, cable.packetT);
      ctx.fillStyle = "#fde047";
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    const tip = nd[5];
    ctx.fillStyle = synced ? "#a7f3d0" : cable.col;
    ctx.beginPath();
    ctx.arc(tip.cx, tip.cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawRouter2D(ctx, rt, timeSec) {
    for (const c of rt.cables) {
      drawCableCurve(ctx, c, rt.synced);
    }
    ctx.save();
    ctx.fillStyle = "rgba(6, 20, 18, 0.4)";
    ctx.beginPath();
    ctx.ellipse(rt.x, rt.y + 4, 15, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    if (rt.synced || rt.pulse > 0.05) {
      ctx.fillStyle = "#34d399";
      ctx.globalAlpha = 0.25 + rt.pulse * 0.35;
      ctx.beginPath();
      ctx.arc(rt.x, rt.y - 12, 18 + rt.pulse * 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = rt.synced ? "#38f2ff" : "#0f766e";
    ctx.strokeStyle = "#06201c";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(rt.x, rt.y - 12, 11 + Math.sin(timeSec * 3) * 0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = rt.synced ? "#fde047" : "#a7f3d0";
    ctx.beginPath();
    ctx.arc(rt.x, rt.y - 12, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawWorldBefore() {}

  function drawWorldAfter(ctx, timeSec, env) {
    if (N.is25DActive()) return;
    const bounds = N.getViewBounds(env, 160);
    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const rt of st.routers) drawRouter2D(ctx, rt, timeSec);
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
        for (const rt of st.routers) {
          push(rt.y, (ctx, projectPoint, eased, timeSec) => {
            const p = projectPoint(rt.x, rt.y, 0);
            const sc = p.scale;
            ctx.save();
            for (const c of rt.cables) {
              ctx.strokeStyle = "#06201c";
              ctx.lineWidth = Math.max(1.5, 4 * sc);
              ctx.beginPath();
              const n0 = projectPoint(c.nodes[0].cx, c.nodes[0].cy, 4 * eased);
              ctx.moveTo(n0.x, n0.y);
              for (let k = 1; k < c.nodes.length; k++) {
                const nk = projectPoint(c.nodes[k].cx, c.nodes[k].cy, (4 + k * 5) * eased);
                ctx.lineTo(nk.x, nk.y);
              }
              ctx.stroke();
              ctx.strokeStyle = rt.synced ? c.col : "rgba(52, 211, 153, 0.72)";
              ctx.lineWidth = Math.max(1, 2.1 * sc);
              ctx.stroke();
              const tip = projectPoint(c.nodes[5].cx, c.nodes[5].cy, 29 * eased);
              ctx.fillStyle = rt.synced ? "#a7f3d0" : c.col;
              ctx.beginPath();
              ctx.arc(tip.x, tip.y, 4 * tip.scale, 0, Math.PI * 2);
              ctx.fill();
            }
            const top = projectPoint(rt.x, rt.y, 18 * eased);
            ctx.fillStyle = rt.synced ? "#38f2ff" : "#0f766e";
            ctx.strokeStyle = "#06201c";
            ctx.lineWidth = 2 * sc;
            ctx.beginPath();
            ctx.arc(top.x, top.y, (11 + Math.sin(timeSec * 3) * 0.6) * top.scale, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }, rt.x);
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
    const stepScale = N.clamp((safeDt * 60) / 4, 0.1, 0.5);
    const bounds = N.getViewBounds(env, 240);

    for (const st of chunkStates.values()) {
      if (!N.isChunkVisible(st, bounds, (env && env.CHUNK_SIZE) || 512)) continue;
      for (const rt of st.routers) {
        if (rt.pulse > 0) rt.pulse = Math.max(0, rt.pulse - safeDt * 1.5);
        if (alien && Math.hypot(rt.x - alien.x, rt.y - alien.y) < 38) {
          syncRouter(rt, !rt.synced);
        }
        for (const c of rt.cables) {
          if (c.packetT > 0) {
            c.packetT += safeDt * 1.3;
            if (c.packetT >= 1) c.packetT = rt.synced ? 0.01 : 0;
          }
          const nd = c.nodes;
          nd[0].cx = rt.x;
          nd[0].cy = rt.y - 10;
          for (let i = 1; i < nd.length; i++) {
            const p = nd[i];
            p.vx += Math.cos(c.ang) * 0.22 * stepScale + Math.sin(timeSec * 2.2 + i) * 0.08;
            p.vy += Math.sin(c.ang) * 0.18 * stepScale - 0.12 * stepScale;
            if (alien) {
              const dx = p.cx - alien.x;
              const dy = p.cy - alien.y;
              const d = Math.hypot(dx, dy);
              if (d < 44 && d > 0.1) {
                const f = (1 - d / 44) * 2.4;
                p.vx += (dx / d) * f;
                p.vy += (dy / d) * f;
                if (c.packetT === 0) c.packetT = 0.01;
              }
            }
            p.vx *= 0.88;
            p.vy *= 0.88;
            p.cx += p.vx * stepScale;
            p.cy += p.vy * stepScale;
          }
          for (let sub = 0; sub < 2; sub++) {
            for (let i = 0; i < nd.length - 1; i++) {
              doSpring(nd[i], nd[i + 1], c.rest, stepScale);
            }
            nd[0].cx = rt.x;
            nd[0].cy = rt.y - 10;
          }
        }
      }
    }
  }

  function drawOverlay() {}

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const rt of st.routers) {
        if (Math.hypot(wx - rt.x, wy - (rt.y - 12)) <= 36) {
          syncRouter(rt, true);
          return true;
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const rt of st.routers) {
        if (Math.hypot(wx - rt.x, wy - (rt.y - 12)) <= radius + 24) {
          syncRouter(rt, true);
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
    name: "Jungle Optique",
    description: "Fougères de fibre optique physiques à courbe de Bézier et nœuds-routeurs.",
    defaultParallax25D: true,
    sampleBiome, sampleElev, sampleDetail, sampleGroundColor,
    generateChunk, drawChunk, drawWorldBefore, drawWorldAfter, update, drawOverlay,
    onPointerDown, onProjectileHit, reset, onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_foret_optique"] = genObj;
})();
