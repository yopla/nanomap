// Biome 5 : Lagon des Miroirs d'Hier (carillon/biome_lagon_miroir)
// Décor interactif : trios de piliers-miroirs orientables (inspirés de lightstage_mirrors / tesla_coil) formant des circuits arc-en-ciel.
(function () {
  const GENERATOR_ID = "carillon/biome_lagon_miroir";
  const SOURCE_25D = "carillon_lagon_miroir_25d";
  const C = window.CarillonBiomes;

  const loading = C.registerPreloader(
    "carillon-lagon",
    [GENERATOR_ID, "biome_lagon_miroir"],
    "🪞",
    "Lagon des Miroirs",
    "#38bdf8",
    "Eaux nocturnes reflétant les étoiles et piliers-miroirs à orienter…"
  );

  const chunkStates = new Map();
  let latestEnv = null;

  function sampleBiome(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 505;
    return C.fbm(wx * (0.00075 / sc), wy * (0.00075 / sc), seed + 37, 2);
  }
  function sampleElev(wx, wy, env) {
    const sc = (env && env.biomeScale) || 1;
    const seed = (env && env.worldSeed) || 505;
    return C.fbm(wx * (0.0017 / sc), wy * (0.0017 / sc), seed, 3);
  }
  function sampleDetail(wx, wy, env) {
    return C.valueNoise2D(wx * 0.01, wy * 0.01, ((env && env.worldSeed) || 505) + 63);
  }
  function sampleGroundColor(wx, wy, env) {
    const elev = sampleElev(wx, wy, env);
    const bio = sampleBiome(wx, wy, env);
    const colA = (env && env.groundColA) || [16, 42, 62];
    const colB = (env && env.groundColB) || [24, 72, 86];
    const colC = (env && env.groundColC) || [32, 34, 76];
    let col = bio < 0 ? C.mixRGB(colA, colB, C.clamp(-bio * 1.4, 0, 1)) : C.mixRGB(colA, colC, C.clamp(bio * 1.4, 0, 1));
    col = C.shadeRGB(col, elev * 0.12);
    const d = Math.hypot(wx, wy);
    const clearR = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (d < clearR) {
      col = C.mixRGB(col, [28, 66, 94], C.clamp(1 - d / clearR, 0, 1) * 0.65);
    }
    return C.rgbStr(col);
  }

  function normStep(step) {
    return ((step % 8) + 8) % 8;
  }

  function updateTrioBeam(trio, playSound = true) {
    const p0 = trio.pillars[0];
    const p1 = trio.pillars[1];
    const p2 = trio.pillars[2];
    const target1 = p1.targetStep;
    const target2 = p2.targetStep;
    const aligned1 = normStep(p1.step) === target1;
    const aligned2 = normStep(p2.step) === target2;
    const wasAligned = trio.aligned;
    trio.aligned1 = aligned1;
    trio.aligned = aligned1 && aligned2;
    if (trio.aligned && !wasAligned) {
      if (playSound) {
        C.playChime(5, { duration: 0.7, volume: 0.1 });
        setTimeout(() => C.playChime(7, { duration: 0.7, volume: 0.09, force: true }), 90);
      }
      if (!trio.emitted) {
        trio.emitted = true;
        C.emitCarillonEvent("mirror_circuit", { biomeId: "lagon_miroir", x: p2.x, y: p2.y });
      }
    }
  }

  function rotatePillar(trio, pillar) {
    if (!pillar.rotatable) return;
    const now = Date.now();
    if (now - pillar.lastMs < 240) return;
    pillar.lastMs = now;
    pillar.step = normStep(pillar.step + 1);
    C.playChime(pillar.step, { duration: 0.32, volume: 0.06 });
    updateTrioBeam(trio, true);
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const seed = (env && env.worldSeed) || 55991;
    const rng = C.chunkRng(seed, cx, cy, 53);
    const pickups = C.spawnPickups(cx, cy, env, C.chunkRng(seed, cx, cy, 107));
    if (env && env.dryRun) {
      return { cx, cy, ox, oy, generator: GENERATOR_ID, pickups };
    }
    latestEnv = env;
    attach25D();

    const { subCount, subSize, tiles } = C.makeTiles(cx, cy, env, sampleGroundColor);
    const stars = [];
    for (let i = 0; i < 9; i++) {
      stars.push({
        x: ox + 20 + rng() * (CHUNK_SIZE - 40),
        y: oy + 20 + rng() * (CHUNK_SIZE - 40),
        r: 1.5 + rng() * 2.5,
        col: rng() > 0.5 ? "rgba(103, 232, 249, 0.45)" : "rgba(249, 168, 212, 0.45)",
      });
    }

    const trios = [];
    // 1 trio de piliers-miroirs par chunk Pair ou au centre (0,0)
    const shouldSpawnTrio = (cx === 0 && cy === 0) || (((cx + cy) & 1) === 0);
    if (shouldSpawnTrio) {
      const baseX = (cx === 0 && cy === 0) ? 185 : (ox + CHUNK_SIZE * 0.5);
      const baseY = (cx === 0 && cy === 0) ? -45 : (oy + CHUNK_SIZE * 0.5);
      const p0 = { x: baseX - 95, y: baseY + 55, step: 0, targetStep: 0, rotatable: false, lastMs: 0 };
      // p0 pointe vers p1 (angle 0 -> droite), p1 doit pointer vers p2 (haut: step 6), p2 vers p0 (bas-gauche: step 3)
      const p1 = { x: baseX + 20, y: baseY + 55, step: (cx === 0 && cy === 0) ? 5 : Math.floor(rng() * 8), targetStep: 6, rotatable: true, lastMs: 0 };
      if (p1.step === p1.targetStep) p1.step = normStep(p1.step + 2);
      const p2 = { x: baseX + 20, y: baseY - 55, step: (cx === 0 && cy === 0) ? 2 : Math.floor(rng() * 8), targetStep: 3, rotatable: true, lastMs: 0 };
      if (p2.step === p2.targetStep) p2.step = normStep(p2.step + 2);
      const trio = { pillars: [p0, p1, p2], aligned1: false, aligned: false, emitted: false };
      updateTrioBeam(trio, false);
      trios.push(trio);
    }

    chunkStates.set(`${cx},${cy}`, { cx, cy, trios });

    const ch = {
      cx,
      cy,
      ox,
      oy,
      generator: GENERATOR_ID,
      theme: (env && env.theme) || "ice",
      accent: (env && env.accentRgb) || [56, 189, 248],
      subCount,
      subSize,
      tiles,
      craters: [],
      rocks: [],
      crystals: [],
      flora: [],
      stars,
      pickups,
      colliders: [],
    };
    C.precache25DGround(ch, env, drawStaticDecor);
    return ch;
  }

  function drawStaticDecor(g, ch) {
    const pts = ch.stars || [];
    for (let i = 0; i < pts.length; i++) {
      const s = pts[i];
      g.fillStyle = s.col;
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      g.fill();
      if (i > 0 && i % 2 === 0) {
        g.strokeStyle = "rgba(165, 243, 252, 0.16)";
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(pts[i - 1].x, pts[i - 1].y);
        g.lineTo(s.x, s.y);
        g.stroke();
      }
    }
  }

  function drawChunk(ctx, ch, env) {
    C.drawChunkWithCache(ctx, ch, env, drawStaticDecor);
  }

  function drawTrio(ctx, trio, timeSec) {
    const [p0, p1, p2] = trio.pillars;
    ctx.save();
    // Faisceaux lumineux
    const drawRay = (ax, ay, bx, by, col, w) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    };

    // Rayon émetteur p0 -> p1 toujours actif
    drawRay(p0.x, p0.y - 16, p1.x, p1.y - 16, trio.aligned ? "rgba(249, 168, 212, 0.72)" : "rgba(56, 189, 248, 0.55)", 4.5);
    if (trio.aligned1) {
      drawRay(p1.x, p1.y - 16, p2.x, p2.y - 16, trio.aligned ? "rgba(110, 231, 255, 0.85)" : "rgba(56, 189, 248, 0.65)", 4.5);
    } else {
      const ang1 = (p1.step * Math.PI) / 4;
      drawRay(p1.x, p1.y - 16, p1.x + Math.cos(ang1) * 70, p1.y - 16 + Math.sin(ang1) * 70, "rgba(56, 189, 248, 0.45)", 3);
    }
    if (trio.aligned) {
      drawRay(p2.x, p2.y - 16, p0.x, p0.y - 16, "rgba(253, 224, 71, 0.82)", 5);
    } else if (trio.aligned1) {
      const ang2 = (p2.step * Math.PI) / 4;
      drawRay(p2.x, p2.y - 16, p2.x + Math.cos(ang2) * 70, p2.y - 16 + Math.sin(ang2) * 70, "rgba(167, 139, 250, 0.45)", 3);
    }

    // Piliers-miroirs
    for (let i = 0; i < trio.pillars.length; i++) {
      const p = trio.pillars[i];
      const ang = (p.step * Math.PI) / 4;
      ctx.fillStyle = "rgba(6, 18, 30, 0.45)";
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 4, 15, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = p.rotatable ? (trio.aligned ? "#fde047" : "#bae6fd") : "#38bdf8";
      ctx.strokeStyle = "#161326";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(p.x - 9, p.y - 24, 18, 26, 5);
      ctx.fill();
      ctx.stroke();

      // Flèche directionnelle sur le miroir
      ctx.save();
      ctx.translate(p.x, p.y - 16);
      ctx.rotate(ang);
      ctx.fillStyle = "#0ea5e9";
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-4, -6);
      ctx.lineTo(-4, 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      if (p.rotatable) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5 + i);
        ctx.strokeStyle = trio.aligned ? "#fde047" : "rgba(110, 231, 255, 0.55)";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 18 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (C.is25DActive()) return;
    const bounds = C.getViewBounds(env, 200);
    for (const st of chunkStates.values()) {
      if (!C.isChunkVisible(st, bounds, env.CHUNK_SIZE || 512)) continue;
      for (const trio of st.trios) drawTrio(ctx, trio, timeSec);
    }
  }

  let attached25D = false;
  function attach25D() {
    if (attached25D) return;
    attached25D = true;
    C.register25DSource(SOURCE_25D, (push) => {
      const bounds = C.getViewBounds(latestEnv, 220);
      for (const st of chunkStates.values()) {
        if (!C.isChunkVisible(st, bounds, 512)) continue;
        for (const trio of st.trios) {
          const [p0, p1, p2] = trio.pillars;
          const beamY = (p0.y + p1.y + p2.y) / 3 - 5;
          push(beamY, (ctx, projectPoint, eased) => {
            const zRay = 20 * eased;
            const q0 = projectPoint(p0.x, p0.y, zRay);
            const q1 = projectPoint(p1.x, p1.y, zRay);
            const q2 = projectPoint(p2.x, p2.y, zRay);
            const drawRay25 = (ax, ay, bx, by, col, w) => {
              ctx.strokeStyle = col;
              ctx.lineWidth = Math.max(1.5, w * q0.scale);
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            };
            ctx.save();
            drawRay25(q0.x, q0.y, q1.x, q1.y, trio.aligned ? "rgba(249, 168, 212, 0.78)" : "rgba(56, 189, 248, 0.62)", 4.5);
            if (trio.aligned1) {
              drawRay25(q1.x, q1.y, q2.x, q2.y, trio.aligned ? "rgba(110, 231, 255, 0.88)" : "rgba(56, 189, 248, 0.7)", 4.5);
            } else {
              const ang1 = (p1.step * Math.PI) / 4;
              const q1e = projectPoint(p1.x + Math.cos(ang1) * 70, p1.y + Math.sin(ang1) * 70, zRay);
              drawRay25(q1.x, q1.y, q1e.x, q1e.y, "rgba(56, 189, 248, 0.48)", 3);
            }
            if (trio.aligned) {
              drawRay25(q2.x, q2.y, q0.x, q0.y, "rgba(253, 224, 71, 0.86)", 5);
            } else if (trio.aligned1) {
              const ang2 = (p2.step * Math.PI) / 4;
              const q2e = projectPoint(p2.x + Math.cos(ang2) * 70, p2.y + Math.sin(ang2) * 70, zRay);
              drawRay25(q2.x, q2.y, q2e.x, q2e.y, "rgba(167, 139, 250, 0.48)", 3);
            }
            ctx.restore();
          }, p1.x);

          for (let i = 0; i < trio.pillars.length; i++) {
            const p = trio.pillars[i];
            push(p.y, (ctx, projectPoint, eased, timeSec) => {
              const b = projectPoint(p.x, p.y, 0);
              const t = projectPoint(p.x, p.y, 26 * eased);
              const ang = (p.step * Math.PI) / 4;
              const bsc = b.scale;
              const tsc = t.scale;

              ctx.save();
              // Ombre au sol
              ctx.fillStyle = "rgba(6, 18, 30, 0.45)";
              ctx.beginPath();
              ctx.ellipse(b.x, b.y + 3 * bsc, 15 * bsc, 7 * bsc, 0, 0, Math.PI * 2);
              ctx.fill();

              // Fût de cristal
              ctx.strokeStyle = "#161326";
              ctx.lineWidth = Math.max(4, 18 * bsc);
              ctx.lineCap = "round";
              ctx.beginPath();
              ctx.moveTo(b.x, b.y);
              ctx.lineTo(t.x, t.y);
              ctx.stroke();
              ctx.strokeStyle = p.rotatable ? (trio.aligned ? "#fde047" : "#bae6fd") : "#38bdf8";
              ctx.lineWidth = Math.max(2.5, 13 * bsc);
              ctx.stroke();

              // Chapiteau et flèche directionnelle
              ctx.translate(t.x, t.y);
              ctx.scale(tsc, tsc);
              ctx.fillStyle = p.rotatable ? (trio.aligned ? "#fef08a" : "#e0f2fe") : "#7dd3fc";
              ctx.strokeStyle = "#161326";
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.roundRect(-10, -10, 20, 20, 5);
              ctx.fill();
              ctx.stroke();

              ctx.rotate(ang);
              ctx.fillStyle = "#0ea5e9";
              ctx.strokeStyle = "#ffffff";
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.moveTo(9, 0);
              ctx.lineTo(-4, -5.5);
              ctx.lineTo(-4, 5.5);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.restore();

              if (p.rotatable) {
                const pulse = 0.5 + 0.5 * Math.sin(timeSec * 3.5 + i);
                ctx.save();
                ctx.strokeStyle = trio.aligned ? "#fde047" : "rgba(110, 231, 255, 0.6)";
                ctx.lineWidth = Math.max(1, 1.6 * bsc);
                ctx.beginPath();
                ctx.ellipse(b.x, b.y, (18 + pulse * 4) * bsc, (11 + pulse * 2.5) * bsc, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
              }
            }, p.x);
          }
        }
      }
    });
  }

  function update(_dt, _timeSec, env) {
    latestEnv = env;
    attach25D();
    if (env && env.chunks) {
      for (const k of chunkStates.keys()) {
        if (!env.chunks.has(k)) chunkStates.delete(k);
      }
    }
    const alien = env && env.alien;
    if (alien) {
      for (const st of chunkStates.values()) {
        for (const trio of st.trios) {
          for (const p of trio.pillars) {
            if (p.rotatable && Math.hypot(alien.x - p.x, alien.y - p.y) < 26) {
              rotatePillar(trio, p);
            }
          }
        }
      }
    }
  }

  function onPointerDown(wx, wy) {
    for (const st of chunkStates.values()) {
      for (const trio of st.trios) {
        for (const p of trio.pillars) {
          if (p.rotatable && Math.hypot(wx - p.x, wy - (p.y - 10)) <= 32) {
            rotatePillar(trio, p);
            return true;
          }
        }
      }
    }
    return false;
  }

  function onProjectileHit(wx, wy, radius) {
    for (const st of chunkStates.values()) {
      for (const trio of st.trios) {
        for (const p of trio.pillars) {
          if (p.rotatable && Math.hypot(wx - p.x, wy - (p.y - 10)) <= radius + 24) {
            rotatePillar(trio, p);
            return true;
          }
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
    name: "Lagon des Miroirs",
    description: "Lagon stellaire nocturne avec trios de piliers-miroirs à orienter.",
    defaultParallax25D: true,
    sampleBiome,
    sampleElev,
    sampleDetail,
    sampleGroundColor,
    generateChunk,
    drawChunk,
    drawWorldAfter,
    update,
    onPointerDown,
    onProjectileHit,
    reset,
    onUnload,
  };

  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = genObj;
  window.AssemblageBiomeGenerators["biome_lagon_miroir"] = genObj;
})();
