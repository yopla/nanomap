// Gestionnaire d'ancres spatiales (découverte, PRNG déterministe, résolution par biome).
(function () {
  window.AssemblageRuntime = window.AssemblageRuntime || {};

  window.AssemblageRuntime.createAnchorsManager = function createAnchorsManager(app) {
    const { consts, data, state, world, api } = app;
    const {
      CHUNK_SIZE,
      TILE_COUNT,
      TILE_SIZE,
      LANDING_CLEAR_RADIUS,
      ANCHOR_PIXELS_PER_METER,
    } = consts;
    const { alien, discoveredAnchorsByBiome, resolvedAnchorsById } = world;

    function getDiscoveredAnchorSet(biomeId = state.activeBiomeId, create = false) {
      const bid = String(biomeId || state.activeBiomeId || "").trim();
      if (!bid) return null;
      let set = discoveredAnchorsByBiome.get(bid);
      if (!set && create) {
        set = new Set();
        discoveredAnchorsByBiome.set(bid, set);
      }
      return set || null;
    }

    function discoverAnchor(anchorId, biomeId = state.activeBiomeId) {
      const aid = String(anchorId || "").trim();
      const bid = String(biomeId || state.activeBiomeId || "").trim();
      if (!aid || !bid) return false;
      const set = getDiscoveredAnchorSet(bid, true);
      if (!set || set.has(aid)) return false;
      set.add(aid);
      state.autosaveDirty = true;
      api.emitHostEvent("anchor_discovered", {
        anchorId: aid,
        biomeId: bid,
        anchor: resolvedAnchorsById.get(aid) || null,
      });
      return true;
    }

    function isAnchorDiscovered(anchorId, biomeId = state.activeBiomeId) {
      const aid = String(anchorId || "").trim();
      const set = getDiscoveredAnchorSet(biomeId, false);
      return Boolean(aid && set && set.has(aid));
    }

    function getDiscoveredAnchors(biomeId = state.activeBiomeId) {
      const set = getDiscoveredAnchorSet(biomeId, false);
      return set ? Array.from(set).sort() : [];
    }

    function exportDiscoveredAnchorsObj() {
      const out = {};
      for (const [bid, set] of discoveredAnchorsByBiome.entries()) {
        if (set && set.size > 0) out[bid] = Array.from(set).sort();
      }
      return out;
    }

    function importDiscoveredAnchorsObj(obj) {
      discoveredAnchorsByBiome.clear();
      if (!obj || typeof obj !== "object") return;
      for (const [rawBid, list] of Object.entries(obj)) {
        const bid = String(rawBid || "").trim();
        if (!bid || !Array.isArray(list)) continue;
        const set = getDiscoveredAnchorSet(bid, true);
        for (const rawAid of list) {
          const aid = String(rawAid || "").trim();
          if (aid) set.add(aid);
        }
      }
    }

    function hashAnchorSeed(worldSeed, key) {
      let h = (2166136261 ^ (worldSeed >>> 0)) >>> 0;
      const bytes = new TextEncoder().encode(String(key));
      for (let i = 0; i < bytes.length; i++) {
        h = (h ^ bytes[i]) >>> 0;
        h = Math.imul(h, 16777619) >>> 0;
      }
      return h >>> 0;
    }

    function nextAnchorPrng(state) {
      const t = (state + 0x6D2B79F5) >>> 0;
      let x = Math.imul(t ^ (t >>> 15), (t | 1) >>> 0) >>> 0;
      x = (x ^ ((x + Math.imul(x ^ (x >>> 7), (x | 61) >>> 0)) >>> 0)) >>> 0;
      const out = (x ^ (x >>> 14)) >>> 0;
      return { state: t, value: out / 4294967296 };
    }

    function anchorMatchesBiome(a, biomeId) {
      if (!biomeId) return true;
      if (Array.isArray(a?.biomes)) {
        return a.biomes.includes("all") || a.biomes.includes(biomeId);
      }
      const single = String(a?.biome || "").trim();
      if (single) {
        const parts = single.split(",").map((s) => s.trim()).filter(Boolean);
        return parts.includes("all") || parts.includes(biomeId);
      }
      return true;
    }

    function resolveAnchors() {
      resolvedAnchorsById.clear();
      const anchorsData = data.anchorsData;
      const activeBiomeId = state.activeBiomeId;
      const activeBiomeGeneratorId = state.activeBiomeGeneratorId;
      const worldSeed = state.worldSeed;
      const list = Array.isArray(anchorsData?.anchors) ? anchorsData.anchors : [];
      const byId = new Map();
      for (const a of list) {
        if (!a || typeof a !== "object") continue;
        if (a.enabled === false) continue;
        if (!anchorMatchesBiome(a, activeBiomeId)) continue;
        const aid = String(a.id || "").trim();
        if (aid && !byId.has(aid)) byId.set(aid, a);
      }

      const ordered = [];
      const seenOrder = new Set();
      for (const a of byId.values()) {
        const aid = String(a.id || "").trim();
        if (String(a.positionMode || "fixed") === "fixed") {
          ordered.push(a);
          seenOrder.add(aid);
        }
      }
      for (const a of byId.values()) {
        const aid = String(a.id || "").trim();
        if (seenOrder.has(aid)) continue;
        if (String(a.positionMode || "fixed") === "generative_ship") {
          ordered.push(a);
          seenOrder.add(aid);
        }
      }
      let progress = true;
      while (progress) {
        progress = false;
        for (const a of byId.values()) {
          const aid = String(a.id || "").trim();
          if (seenOrder.has(aid)) continue;
          const refId = String(a.referenceAnchorId || "").trim();
          if (!refId || seenOrder.has(refId) || !byId.has(refId)) {
            ordered.push(a);
            seenOrder.add(aid);
            progress = true;
          }
        }
      }
      for (const a of byId.values()) {
        const aid = String(a.id || "").trim();
        if (!seenOrder.has(aid)) {
          ordered.push(a);
          seenOrder.add(aid);
        }
      }

      const activeGen = (window.AssemblageBiomeGenerators && window.AssemblageBiomeGenerators[activeBiomeGeneratorId]) || null;
      const hasTerrainAnchorCheck = Boolean(
        activeGen && (typeof activeGen.isAnchorValid === "function" || typeof activeGen.isWalkable === "function")
      );
      const anchorEnv = hasTerrainAnchorCheck ? {
        CHUNK_SIZE,
        TILE_COUNT,
        TILE_SIZE,
        LANDING_CLEAR_RADIUS,
        worldSeed,
        rockDensity: state.rockDensity,
        crystalDensity: state.crystalDensity,
        rockPlantDensity: state.rockPlantDensity,
        biomeScale: state.biomeScale,
        biomeId: activeBiomeId,
        theme: state.activeBiomeTheme,
        generator: activeBiomeGeneratorId,
        biome: state.activeBiome,
        groundColA: state.groundColA,
        groundColB: state.groundColB,
        groundColC: state.groundColC,
        accentRgb: state.accentRgb,
      } : null;

      const isTerrainValidForAnchor = (wxM, wyM) => {
        if (!hasTerrainAnchorCheck) return true;
        const wxPx = wxM * ANCHOR_PIXELS_PER_METER;
        const wyPx = wyM * ANCHOR_PIXELS_PER_METER;
        if (typeof activeGen.isAnchorValid === "function") {
          return Boolean(activeGen.isAnchorValid(wxPx, wyPx, anchorEnv));
        }
        return Boolean(activeGen.isWalkable(wxPx, wyPx, anchorEnv));
      };

      let biomeDistributed = null;
      if (activeGen && typeof activeGen.distributeAnchors === "function") {
        const eligible = ordered.filter(
          (a) => String(a.positionMode || "fixed") === "generative_ship" && !a.useAngleRange
        );
        if (eligible.length > 0) {
          const anchorScores = {};
          const votesApi = window.AssemblageMinigdVotes;
          if (votesApi && typeof votesApi.normalizeGameKey === "function" && typeof votesApi.getVotes === "function") {
            const exts = Array.isArray(data?.extensionsData?.extensions) ? data.extensionsData.extensions : [];
            const minigdExt = exts.find((e) => {
              if (!e || typeof e !== "object") return false;
              const fn = String(e.filename || "").trim().toLowerCase();
              const eid = String(e.id || "").trim().toLowerCase();
              return fn === "transition_vers_minigd.html" || eid.includes("transition_vers_minigd");
            });
            const bindings = Array.isArray(minigdExt?.ui?.custom?.anchorBindings)
              ? minigdExt.ui.custom.anchorBindings
              : [];
            for (const b of bindings) {
              if (!b || typeof b !== "object") continue;
              const bindAnchorId = String(b.anchorId || "").trim();
              const mgPath = String(b.minigamePath || "").trim();
              if (!bindAnchorId || !mgPath) continue;
              const gameKey = votesApi.normalizeGameKey(mgPath);
              if (!gameKey) continue;
              anchorScores[bindAnchorId] = Object.assign({ gameKey }, votesApi.getVotes(gameKey));
            }
          }
          biomeDistributed = activeGen.distributeAnchors(eligible, anchorEnv, {
            ANCHOR_PIXELS_PER_METER,
            anchorScores,
            layoutNoiseSalt: state.archipelLayoutSalt || 0,
          }) || {};
        }
      }

      const placedList = [];
      for (const a of ordered) {
        const aid = String(a.id || "").trim();
        const mode = String(a.positionMode || "fixed");
        let xm = 0;
        let ym = 0;

        if (biomeDistributed && biomeDistributed[aid] && Number.isFinite(biomeDistributed[aid].x) && Number.isFinite(biomeDistributed[aid].y)) {
          xm = biomeDistributed[aid].x / ANCHOR_PIXELS_PER_METER;
          ym = biomeDistributed[aid].y / ANCHOR_PIXELS_PER_METER;
        } else if (mode === "fixed") {
          xm = Number(a.x || 0);
          ym = Number(a.y || 0);
          if (hasTerrainAnchorCheck && !isTerrainValidForAnchor(xm, ym) && typeof activeGen.findNearestValidAnchorPos === "function") {
            const snapped = activeGen.findNearestValidAnchorPos(
              xm * ANCHOR_PIXELS_PER_METER,
              ym * ANCHOR_PIXELS_PER_METER,
              anchorEnv,
              {
                placedPx: placedList.map((p) => ({
                  x: p.x,
                  y: p.y,
                  minSepPx: p.minSeparation * ANCHOR_PIXELS_PER_METER,
                })),
                minSepPx: 0,
              }
            );
            if (snapped && Number.isFinite(snapped.x) && Number.isFinite(snapped.y)) {
              xm = snapped.x / ANCHOR_PIXELS_PER_METER;
              ym = snapped.y / ANCHOR_PIXELS_PER_METER;
            }
          }
        } else {
          let refXm = 0;
          let refYm = 0;
          if (mode === "generative_anchor") {
            const refEntry = resolvedAnchorsById.get(String(a.referenceAnchorId || "").trim());
            if (refEntry) {
              refXm = refEntry.xm;
              refYm = refEntry.ym;
            }
          }
          const minD = Math.max(0, Number(a.minDistance ?? 20));
          const maxD = Math.max(minD, Number(a.maxDistance ?? 60));
          const minSep = Math.max(0, Number(a.minSeparation ?? 15));
          const useAngleRange = Boolean(a.useAngleRange);
          const minAngleDeg = Number(a.minAngle ?? 0);
          const maxAngleDeg = Number(a.maxAngle ?? 360);
          let adjMaxDeg = maxAngleDeg;
          while (adjMaxDeg < minAngleDeg) adjMaxDeg += 360;
          const angleSpanDeg = Math.max(0, Math.min(360, adjMaxDeg - minAngleDeg));

          let st = hashAnchorSeed(worldSeed, "anchor|" + aid);
          let found = false;
          const initAngle = useAngleRange ? ((minAngleDeg + angleSpanDeg * 0.5) * Math.PI / 180) : 0;
          let bestXm = refXm + Math.cos(initAngle) * minD;
          let bestYm = refYm + Math.sin(initAngle) * minD;
          let bestClearance = -1e9;
          let hasValidCandidate = false;
          let bestValidXm = bestXm;
          let bestValidYm = bestYm;
          let bestValidClearance = -1e9;

          const evaluateSeparation = (cx, cy) => {
            let worstClearance = 1e9;
            let ok = true;
            for (const other of placedList) {
              const reqSep = Math.max(minSep, other.minSeparation);
              if (reqSep <= 0) continue;
              const dOther = Math.hypot(cx - other.xm, cy - other.ym);
              const clearance = dOther - reqSep;
              if (clearance < worstClearance) worstClearance = clearance;
              if (dOther < reqSep) ok = false;
            }
            return { ok, worstClearance };
          };

          for (let attempt = 0; attempt < 256; attempt++) {
            const r1 = nextAnchorPrng(st);
            st = r1.state;
            const r2 = nextAnchorPrng(st);
            st = r2.state;

            const angle = useAngleRange
              ? ((minAngleDeg + r1.value * angleSpanDeg) * Math.PI / 180)
              : (r1.value * Math.PI * 2);
            const dist = minD + r2.value * (maxD - minD);
            const cx = refXm + Math.cos(angle) * dist;
            const cy = refYm + Math.sin(angle) * dist;

            const sep = evaluateSeparation(cx, cy);
            const terrainOk = isTerrainValidForAnchor(cx, cy);

            if (sep.ok && terrainOk) {
              xm = cx;
              ym = cy;
              found = true;
              hasValidCandidate = true;
              break;
            }
            if (terrainOk && (!hasValidCandidate || sep.worstClearance > bestValidClearance)) {
              hasValidCandidate = true;
              bestValidClearance = sep.worstClearance;
              bestValidXm = cx;
              bestValidYm = cy;
            }
            if (sep.worstClearance > bestClearance) {
              bestClearance = sep.worstClearance;
              bestXm = cx;
              bestYm = cy;
            }
          }

          // Si le biome filtre le terrain (ex: archipel avec eau) et qu'aucun point valide
          // n'a été trouvé dans l'anneau strict, élargit la recherche sur la terre ferme atteignable
          if (!found && hasTerrainAnchorCheck) {
            const expMinD = Math.max(7, minD * 0.45);
            const expMaxD = Math.max(maxD * 1.85, maxD + 25);
            const searchPasses = useAngleRange
              ? [{ useAng: true, attempts: 256 }, { useAng: false, attempts: 192 }]
              : [{ useAng: false, attempts: 256 }];

            let bestExpScore = -1e9;
            let foundExpOk = false;

            for (const pass of searchPasses) {
              if (foundExpOk) break;
              for (let attempt = 0; attempt < pass.attempts; attempt++) {
                const r1 = nextAnchorPrng(st);
                st = r1.state;
                const r2 = nextAnchorPrng(st);
                st = r2.state;

                const angle = pass.useAng
                  ? ((minAngleDeg + r1.value * angleSpanDeg) * Math.PI / 180)
                  : (r1.value * Math.PI * 2);
                const dist = expMinD + r2.value * (expMaxD - expMinD);
                const cx = refXm + Math.cos(angle) * dist;
                const cy = refYm + Math.sin(angle) * dist;
                if (!isTerrainValidForAnchor(cx, cy)) continue;

                const sep = evaluateSeparation(cx, cy);
                const distPenalty = dist < minD ? (minD - dist) : (dist > maxD ? (dist - maxD) : 0);
                if (sep.ok) {
                  const score = -distPenalty;
                  if (!foundExpOk || score > bestExpScore) {
                    foundExpOk = true;
                    bestExpScore = score;
                    xm = cx;
                    ym = cy;
                    found = true;
                    hasValidCandidate = true;
                  }
                } else if (!hasValidCandidate || sep.worstClearance > bestValidClearance) {
                  hasValidCandidate = true;
                  bestValidClearance = sep.worstClearance;
                  bestValidXm = cx;
                  bestValidYm = cy;
                }
              }
            }
          }

          if (!found) {
            if (hasValidCandidate) {
              xm = bestValidXm;
              ym = bestValidYm;
            } else {
              xm = bestXm;
              ym = bestYm;
              if (hasTerrainAnchorCheck && typeof activeGen.findNearestValidAnchorPos === "function") {
                const snapped = activeGen.findNearestValidAnchorPos(
                  xm * ANCHOR_PIXELS_PER_METER,
                  ym * ANCHOR_PIXELS_PER_METER,
                  anchorEnv,
                  {
                    placedPx: placedList.map((p) => ({
                      x: p.x,
                      y: p.y,
                      minSepPx: p.minSeparation * ANCHOR_PIXELS_PER_METER,
                    })),
                    minSepPx: minSep * ANCHOR_PIXELS_PER_METER,
                  }
                );
                if (snapped && Number.isFinite(snapped.x) && Number.isFinite(snapped.y)) {
                  xm = snapped.x / ANCHOR_PIXELS_PER_METER;
                  ym = snapped.y / ANCHOR_PIXELS_PER_METER;
                }
              }
            }
          }
        }

        const entry = {
          id: aid,
          emoji: String(a.emoji || a.icon || "⚓"),
          description: String(a.description || ""),
          showOnMap: Boolean(a.showOnMap),
          positionMode: mode,
          xm: Math.round(xm * 10) / 10,
          ym: Math.round(ym * 10) / 10,
          x: xm * ANCHOR_PIXELS_PER_METER,
          y: ym * ANCHOR_PIXELS_PER_METER,
          minSeparation: mode !== "fixed" ? Math.max(0, Number(a.minSeparation ?? 0)) : 0,
          zoneRadiusM: Math.max(0, Number(a.zoneRadiusM ?? 0)),
        };
        resolvedAnchorsById.set(aid, entry);
        placedList.push(entry);
      }
    }

    function getDistanceToAnchorMeters(anchorId) {
      const entry = resolvedAnchorsById.get(String(anchorId || "").trim());
      if (!entry) return null;
      return Math.hypot(alien.x - entry.x, alien.y - entry.y) / ANCHOR_PIXELS_PER_METER;
    }

    return {
      getDiscoveredAnchorSet,
      discoverAnchor,
      isAnchorDiscovered,
      getDiscoveredAnchors,
      exportDiscoveredAnchorsObj,
      importDiscoveredAnchorsObj,
      hashAnchorSeed,
      nextAnchorPrng,
      anchorMatchesBiome,
      resolveAnchors,
      getDistanceToAnchorMeters,
    };
  };
})();
