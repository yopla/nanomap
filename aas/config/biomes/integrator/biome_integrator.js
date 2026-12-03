// Générateur de Biome Intégré (config/biomes/integrator/biome_integrator.js)
// Fusionne les biomes cochés sur une carte continue (limitée, illimitée, torique ou sphérique) et fournit le rendu de la mini-map.
(function () {
  const GENERATOR_ID = "integrator/biome_integrator";
  const CHUNK_SIZE_DEFAULT = 512;
  const MIN_MAP_ZOOM = 0.004;
  const MAX_MAP_ZOOM = 0.35;

  const AUTONOMOUS_TOKENS = [
    "crash_pnc",
    "3choix",
    "titanosaure_ftl",
    "jurassik_tactics",
    "astropark",
    "donjon_folklore",
    "dinopok",
    "helldive",
  ];

  function isAutonomousBiome(b) {
    if (!b || typeof b !== "object") return false;
    const gen = String(b.generator || "").trim().toLowerCase();
    return AUTONOMOUS_TOKENS.some((tok) => gen.includes(tok));
  }

  function isIntegratorBiome(b) {
    if (!b || typeof b !== "object") return false;
    if (b.isIntegrator === true) return true;
    const gen = String(b.generator || "").trim().toLowerCase();
    return gen === "integrator/biome_integrator" || gen === "biome_integrator";
  }

  function normalizeSizeMode(raw) {
    const mode = String(raw || "limited").trim().toLowerCase();
    if (mode === "unlimited") return "unlimited";
    if (mode === "toric" || mode === "torus" || mode === "torique") return "toric";
    if (mode === "spherical" || mode === "sphere" || mode === "spherique" || mode === "sphérique") return "spherical";
    return "limited";
  }

  function getModeLabel(rawMode) {
    const mode = normalizeSizeMode(rawMode);
    if (mode === "unlimited") return "♾️ Illimitée";
    if (mode === "toric") return "🍩 Torique";
    if (mode === "spherical") return "🌐 Sphérique";
    return "⭕ Limitée";
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function mixRGB(c1, c2, t) {
    return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
  }

  function shadeRGB(c, amount) {
    if (amount >= 0) {
      return [lerp(c[0], 255, amount), lerp(c[1], 255, amount), lerp(c[2], 255, amount)];
    }
    const f = 1 + amount;
    return [c[0] * f, c[1] * f, c[2] * f];
  }

  function rgbStr(c, a = 1) {
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${a})`;
  }

  function hexToRgb(hex, fallback) {
    const s = String(hex || "").trim().replace(/^#/, "");
    if (!/^[0-9a-fA-F]{6}$/.test(s)) return fallback.slice();
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }

  function posMod(v, m) {
    const r = v % m;
    return r < 0 ? r + m : r;
  }

  function wrapCoord(v, span) {
    if (!(span > 0)) return v;
    const half = span * 0.5;
    let r = (v + half) % span;
    if (r < 0) r += span;
    return r - half;
  }

  function wrapDelta(d, span) {
    if (!(span > 0)) return d;
    return d - Math.round(d / span) * span;
  }

  function wrapChunkIdx(c, halfChunks) {
    if (!(halfChunks > 0)) return c;
    const total = halfChunks * 2;
    return posMod(c + halfChunks, total) - halfChunks;
  }

  function hash2u(ix, iy, seed) {
    let n = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(seed | 0, 1442695041)) >>> 0;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return (n ^ (n >>> 16)) >>> 0;
  }

  function hash2(ix, iy, seed) {
    return (hash2u(ix, iy, seed) / 4294967296) * 2 - 1;
  }

  function hash2Unit(ix, iy, seed) {
    return hash2u(ix, iy, seed) / 4294967296;
  }

  function hash3u(ix, iy, iz, seed) {
    let n = (Math.imul(ix | 0, 374761393) + Math.imul(iy | 0, 668265263) + Math.imul(iz | 0, 1013904223) + Math.imul(seed | 0, 1442695041)) >>> 0;
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return (n ^ (n >>> 16)) >>> 0;
  }

  function hash3(ix, iy, iz, seed) {
    return (hash3u(ix, iy, iz, seed) / 4294967296) * 2 - 1;
  }

  function valueNoise2D(x, y, seed) {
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
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function fbm(x, y, seed, octaves) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise2D(x * freq, y * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  function periodicValueNoise2D(u, v, px, py, seed) {
    const x = u * px;
    const y = v * py;
    const ix0 = posMod(Math.floor(x), px);
    const iy0 = posMod(Math.floor(y), py);
    const ix1 = (ix0 + 1) % px;
    const iy1 = (iy0 + 1) % py;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = hash2(ix0, iy0, seed);
    const b = hash2(ix1, iy0, seed);
    const c = hash2(ix0, iy1, seed);
    const d = hash2(ix1, iy1, seed);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }

  function periodicFbm(u, v, basePx, basePy, seed, octaves) {
    let val = 0, amp = 0.5, norm = 0, mult = 1;
    for (let i = 0; i < octaves; i++) {
      val += periodicValueNoise2D(u, v, basePx * mult, basePy * mult, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      mult *= 2;
    }
    return norm > 0 ? val / norm : 0;
  }

  function valueNoise3D(x, y, z, seed) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const iz = Math.floor(z);
    const fx = x - ix;
    const fy = y - iy;
    const fz = z - iz;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const uz = fz * fz * (3 - 2 * fz);
    const n000 = hash3(ix, iy, iz, seed);
    const n100 = hash3(ix + 1, iy, iz, seed);
    const n010 = hash3(ix, iy + 1, iz, seed);
    const n110 = hash3(ix + 1, iy + 1, iz, seed);
    const n001 = hash3(ix, iy, iz + 1, seed);
    const n101 = hash3(ix + 1, iy, iz + 1, seed);
    const n011 = hash3(ix, iy + 1, iz + 1, seed);
    const n111 = hash3(ix + 1, iy + 1, iz + 1, seed);
    const nx00 = lerp(n000, n100, ux);
    const nx10 = lerp(n010, n110, ux);
    const nx01 = lerp(n001, n101, ux);
    const nx11 = lerp(n011, n111, ux);
    const nxy0 = lerp(nx00, nx10, uy);
    const nxy1 = lerp(nx01, nx11, uy);
    return lerp(nxy0, nxy1, uz);
  }

  function fbm3D(x, y, z, seed, octaves) {
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise3D(x * freq, y * freq, z * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return norm > 0 ? val / norm : 0;
  }

  function worldToSphere(wx, wy, layout) {
    const lon = (wx / layout.halfW) * Math.PI;
    const lat = -(wy / layout.halfH) * (Math.PI * 0.5);
    const cl = Math.cos(lat);
    return { x: cl * Math.cos(lon), y: cl * Math.sin(lon), z: Math.sin(lat) };
  }

  function worldToLatLon(wx, wy, layout) {
    if (!layout || !layout.halfW || !layout.halfH) return { latDeg: 0, lonDeg: 0 };
    const wrappedX = wrapCoord(wx, layout.worldW);
    const clampedY = clamp(wy, -layout.halfH, layout.halfH);
    return {
      lonDeg: (wrappedX / layout.halfW) * 180,
      latDeg: -(clampedY / layout.halfH) * 90,
    };
  }

  function formatLatLon(wx, wy, layout) {
    const { latDeg, lonDeg } = worldToLatLon(wx, wy, layout);
    const ns = latDeg >= 0 ? "N" : "S";
    const ew = lonDeg >= 0 ? "E" : "O";
    return `${Math.round(Math.abs(latDeg))}°${ns} ${Math.round(Math.abs(lonDeg))}°${ew}`;
  }

  function makeRng(seed) {
    let x = hash2u(seed | 0, 17, 9137) || 1;
    return function () {
      x = (x ^ (x << 13)) >>> 0;
      x = (x ^ (x >>> 17)) >>> 0;
      x = (x ^ (x << 5)) >>> 0;
      return x / 4294967296;
    };
  }

  function normalizeBiomeEntry(b) {
    const weight = clamp(Number(b.integratedSize ?? 1.0), 0.25, 4.0);
    return {
      biome: b,
      id: String(b.id || ""),
      name: String(b.name || b.id || "Biome"),
      icon: String(b.icon || "🌍"),
      theme: String(b.theme || "astral"),
      generator: String(b.generator || "biome_base"),
      worldSeed: Math.floor(Number(b.worldSeed ?? 4242)),
      biomeScale: clamp(Number(b.biomeScale ?? 1.0), 0.25, 4.0),
      rockDensity: clamp(Number(b.rockDensity ?? 1.0), 0.0, 2.5),
      crystalDensity: clamp(Number(b.crystalDensity ?? 1.0), 0.0, 2.5),
      weight,
      invWeightLimited: 1 / Math.pow(weight, 0.55),
      invWeightUnlimited: 1 / Math.pow(weight, 0.38),
      autonomous: isAutonomousBiome(b),
      groundColA: hexToRgb(b.groundColorA, [43, 36, 61]),
      groundColB: hexToRgb(b.groundColorB, [71, 54, 46]),
      groundColC: hexToRgb(b.groundColorC, [33, 56, 56]),
      accentRgb: hexToRgb(b.accentColor, [56, 224, 209]),
    };
  }

  function normalizeConfig(rawCfg, allBiomes) {
    const cfg = rawCfg && typeof rawCfg === "object" ? rawCfg : {};
    const biomesArr = Array.isArray(allBiomes) ? allBiomes : [];
    let enabled = biomesArr
      .filter((b) => b && b.id && !isIntegratorBiome(b) && b.integrated === true)
      .map(normalizeBiomeEntry);

    if (enabled.length === 0) {
      // Secours : si aucun biome n'a encore été coché, prendre le premier non-intégrateur débloqué
      const fallback = biomesArr.find((b) => b && b.id && !isIntegratorBiome(b) && !b.locked);
      if (fallback) enabled = [normalizeBiomeEntry(fallback)];
    }

    return {
      seed: (Math.floor(Number(cfg.seed ?? 202688)) || 202688) >>> 0,
      sizeMode: normalizeSizeMode(cfg.sizeMode),
      mapRadius: clamp(Number(cfg.mapRadius ?? 4800), 1200, 25000),
      cellSize: clamp(Number(cfg.cellSize ?? 1800), 600, 8000),
      blendWidth: clamp(Number(cfg.blendWidth ?? 220), 0, 800),
      warpStrength: clamp(Number(cfg.warpStrength ?? 340), 0, 1200),
      enabledBiomes: enabled,
    };
  }

  let cachedLayoutSig = "";
  let cachedLayout = null;

  function computeConfigSignature(norm) {
    const parts = norm.enabledBiomes.map((e) => `${e.id}:${e.weight.toFixed(2)}:${e.worldSeed}`).join(",");
    return `${norm.seed}|${norm.sizeMode}|${norm.mapRadius}|${norm.cellSize}|${norm.blendWidth}|${norm.warpStrength}|${parts}`;
  }

  function buildLayout(rawCfg, allBiomes) {
    const norm = normalizeConfig(rawCfg, allBiomes);
    const sig = computeConfigSignature(norm);
    if (cachedLayout && cachedLayoutSig === sig) {
      return cachedLayout;
    }

    let halfChunksX = 0;
    let halfChunksY = 0;
    let halfW = norm.mapRadius;
    let halfH = norm.mapRadius;
    let worldW = norm.mapRadius * 2;
    let worldH = norm.mapRadius * 2;
    let sphereRadius = norm.mapRadius;

    if (norm.sizeMode === "toric") {
      halfChunksX = Math.max(2, Math.round(norm.mapRadius / CHUNK_SIZE_DEFAULT));
      halfChunksY = halfChunksX;
      halfW = halfChunksX * CHUNK_SIZE_DEFAULT;
      halfH = halfW;
      worldW = halfW * 2;
      worldH = halfH * 2;
    } else if (norm.sizeMode === "spherical") {
      halfChunksY = Math.max(2, Math.round(norm.mapRadius / CHUNK_SIZE_DEFAULT));
      halfChunksX = halfChunksY * 2;
      halfH = halfChunksY * CHUNK_SIZE_DEFAULT;
      halfW = halfH * 2;
      worldW = halfW * 2;
      worldH = halfH * 2;
      sphereRadius = worldW / (Math.PI * 2);
    }

    const enabled = norm.enabledBiomes;
    const rng = makeRng(norm.seed);
    const ordered = enabled.slice();
    for (let i = ordered.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = ordered[i];
      ordered[i] = ordered[j];
      ordered[j] = tmp;
    }

    const sites = [];
    const n = ordered.length;
    if (norm.sizeMode === "limited" && n > 0) {
      if (n === 1) {
        sites.push({ x: 0, y: 0, entry: ordered[0], idx: 0 });
      } else {
        const angleBase = rng() * Math.PI * 2;
        for (let i = 0; i < n; i++) {
          const theta = angleBase + i * 2.3999632297 + (rng() - 0.5) * 0.35;
          const r = norm.mapRadius * 0.66 * Math.sqrt((i + 0.45) / n);
          sites.push({
            x: Math.cos(theta) * r,
            y: Math.sin(theta) * r,
            entry: ordered[i],
            idx: i,
          });
        }
        const minTarget = (norm.mapRadius * 1.15) / Math.sqrt(n);
        for (let iter = 0; iter < 5; iter++) {
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              const dx = sites[j].x - sites[i].x;
              const dy = sites[j].y - sites[i].y;
              const d = Math.hypot(dx, dy) || 0.001;
              const desired = minTarget * (0.7 + 0.3 * Math.sqrt(sites[i].entry.weight + sites[j].entry.weight));
              if (d < desired) {
                const push = ((desired - d) / d) * 0.25;
                sites[i].x -= dx * push;
                sites[i].y -= dy * push;
                sites[j].x += dx * push;
                sites[j].y += dy * push;
              }
            }
          }
          const maxR = norm.mapRadius * 0.74;
          for (let i = 0; i < n; i++) {
            const d = Math.hypot(sites[i].x, sites[i].y);
            if (d > maxR) {
              const s = maxR / d;
              sites[i].x *= s;
              sites[i].y *= s;
            }
          }
        }
      }
    } else if (norm.sizeMode === "toric" && n > 0) {
      if (n === 1) {
        sites.push({ x: 0, y: 0, entry: ordered[0], idx: 0 });
      } else {
        const u0 = rng();
        const v0 = rng();
        for (let i = 0; i < n; i++) {
          let u = (u0 + i * 0.61803398875 + (rng() - 0.5) * 0.14) % 1;
          if (u < 0) u += 1;
          let v = (v0 + (i + 0.5) / n + (rng() - 0.5) * 0.14) % 1;
          if (v < 0) v += 1;
          sites.push({
            x: (u - 0.5) * worldW,
            y: (v - 0.5) * worldH,
            entry: ordered[i],
            idx: i,
          });
        }
        const minTarget = worldW / Math.sqrt(n);
        for (let iter = 0; iter < 6; iter++) {
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              const dx = wrapDelta(sites[j].x - sites[i].x, worldW);
              const dy = wrapDelta(sites[j].y - sites[i].y, worldH);
              const d = Math.hypot(dx, dy) || 0.001;
              const desired = minTarget * (0.68 + 0.32 * Math.sqrt(sites[i].entry.weight + sites[j].entry.weight));
              if (d < desired) {
                const push = ((desired - d) / d) * 0.25;
                sites[i].x = wrapCoord(sites[i].x - dx * push, worldW);
                sites[i].y = wrapCoord(sites[i].y - dy * push, worldH);
                sites[j].x = wrapCoord(sites[j].x + dx * push, worldW);
                sites[j].y = wrapCoord(sites[j].y + dy * push, worldH);
              }
            }
          }
        }
      }
    } else if (norm.sizeMode === "spherical" && n > 0) {
      if (n === 1) {
        sites.push({ sx: 1, sy: 0, sz: 0, x: 0, y: 0, entry: ordered[0], idx: 0 });
      } else {
        const phiOff = rng() * Math.PI * 2;
        for (let i = 0; i < n; i++) {
          const sz = clamp(1 - (2 * (i + 0.5)) / n + (rng() - 0.5) * (0.6 / n), -0.96, 0.96);
          const rXy = Math.sqrt(Math.max(0, 1 - sz * sz));
          const lon = phiOff + i * 2.3999632297 + (rng() - 0.5) * 0.28;
          sites.push({
            sx: rXy * Math.cos(lon),
            sy: rXy * Math.sin(lon),
            sz,
            x: 0,
            y: 0,
            entry: ordered[i],
            idx: i,
          });
        }
        const minAng = Math.sqrt((4 * Math.PI) / n);
        for (let iter = 0; iter < 6; iter++) {
          for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
              const ax = sites[i].sx, ay = sites[i].sy, az = sites[i].sz;
              const bx = sites[j].sx, by = sites[j].sy, bz = sites[j].sz;
              const dotVal = clamp(ax * bx + ay * by + az * bz, -1, 1);
              const ang = Math.acos(dotVal);
              const desired = minAng * (0.68 + 0.32 * Math.sqrt(sites[i].entry.weight + sites[j].entry.weight));
              if (ang < desired && ang > 0.0001) {
                const tx = bx - ax * dotVal;
                const ty = by - ay * dotVal;
                const tz = bz - az * dotVal;
                const tlen = Math.hypot(tx, ty, tz);
                if (tlen > 0.0001) {
                  const push = ((desired - ang) * 0.24) / tlen;
                  const nix = ax - tx * push, niy = ay - ty * push, niz = az - tz * push;
                  const nilen = Math.hypot(nix, niy, niz);
                  if (nilen > 0.0001) {
                    sites[i].sx = nix / nilen;
                    sites[i].sy = niy / nilen;
                    sites[i].sz = niz / nilen;
                  }
                  const njx = bx + tx * push, njy = by + ty * push, njz = bz + tz * push;
                  const njlen = Math.hypot(njx, njy, njz);
                  if (njlen > 0.0001) {
                    sites[j].sx = njx / njlen;
                    sites[j].sy = njy / njlen;
                    sites[j].sz = njz / njlen;
                  }
                }
              }
            }
          }
        }
        for (let i = 0; i < n; i++) {
          const lon = Math.atan2(sites[i].sy, sites[i].sx);
          const lat = Math.asin(clamp(sites[i].sz, -1, 1));
          sites[i].x = (lon / Math.PI) * halfW;
          sites[i].y = -(lat / (Math.PI * 0.5)) * halfH;
        }
      }
    }

    let sumWeight = 0;
    const cumWeights = [];
    for (const e of enabled) {
      sumWeight += e.weight;
      cumWeights.push(sumWeight);
    }

    cachedLayoutSig = sig;
    cachedLayout = {
      config: norm,
      halfChunksX,
      halfChunksY,
      halfW,
      halfH,
      worldW,
      worldH,
      sphereRadius,
      sites,
      cumWeights,
      sumWeight: sumWeight || 1,
      cellSiteCache: new Map(),
    };
    return cachedLayout;
  }

  function getUnlimitedCellSite(gx, gy, layout) {
    const key = `${gx},${gy}`;
    let cached = layout.cellSiteCache.get(key);
    if (cached) return cached;
    const { seed, cellSize } = layout.config;
    const enabled = layout.config.enabledBiomes;
    const sx = (gx + 0.16 + 0.68 * hash2Unit(gx, gy, seed + 11)) * cellSize;
    const sy = (gy + 0.16 + 0.68 * hash2Unit(gx, gy, seed + 23)) * cellSize;
    let entry = enabled[0] || null;
    if (enabled.length > 1) {
      const target = hash2Unit(gx, gy, seed + 37) * layout.sumWeight;
      for (let i = 0; i < enabled.length; i++) {
        if (target <= layout.cumWeights[i]) {
          entry = enabled[i];
          break;
        }
      }
    }
    cached = { x: sx, y: sy, entry };
    if (layout.cellSiteCache.size > 4000) layout.cellSiteCache.clear();
    layout.cellSiteCache.set(key, cached);
    return cached;
  }

  function sampleSpherePoint(px, py, pz, layout) {
    const cfg = layout.config;
    const enabled = cfg.enabledBiomes;
    if (!enabled.length) {
      return { primary: null, secondary: null, blend: 0, siteX: 0, siteY: 0 };
    }
    const sr = layout.sphereRadius;
    const warpFreq = Math.max(1.5, sr * 0.00055);
    const warpAngle = cfg.warpStrength / Math.max(200, sr);
    const wxN = fbm3D(px * warpFreq, py * warpFreq, pz * warpFreq, cfg.seed + 503, 2) * warpAngle;
    const wyN = fbm3D(px * warpFreq, py * warpFreq, pz * warpFreq, cfg.seed + 709, 2) * warpAngle;
    const wzN = fbm3D(px * warpFreq, py * warpFreq, pz * warpFreq, cfg.seed + 857, 2) * warpAngle;
    let ux = px + wxN, uy = py + wyN, uz = pz + wzN;
    const ulen = Math.hypot(ux, uy, uz) || 1;
    ux /= ulen; uy /= ulen; uz /= ulen;

    let best1 = null, best2 = null;
    let score1 = Infinity, score2 = Infinity;
    for (let i = 0; i < layout.sites.length; i++) {
      const st = layout.sites[i];
      const dotVal = clamp(ux * st.sx + uy * st.sy + uz * st.sz, -1, 1);
      const d = Math.acos(dotVal) * sr;
      const sc = d * st.entry.invWeightLimited;
      if (sc < score1) {
        score2 = score1; best2 = best1;
        score1 = sc; best1 = st;
      } else if (sc < score2) {
        score2 = sc; best2 = st;
      }
    }

    let blend = 0;
    if (best1 && best2 && best1.entry.id !== best2.entry.id && cfg.blendWidth > 1) {
      blend = clamp(0.5 - (score2 - score1) / (2 * cfg.blendWidth), 0, 0.5);
    }
    return {
      primary: best1 ? best1.entry : enabled[0],
      secondary: best2 ? best2.entry : (best1 ? best1.entry : enabled[0]),
      blend,
      siteX: best1 ? best1.x : 0,
      siteY: best1 ? best1.y : 0,
    };
  }

  function sampleAt(wx, wy, layout) {
    const cfg = layout.config;
    const enabled = cfg.enabledBiomes;
    if (!enabled.length) {
      return {
        inBounds: cfg.sizeMode === "unlimited" || cfg.sizeMode === "toric",
        effRadius: cfg.mapRadius,
        distToEdge: cfg.mapRadius,
        primary: null,
        secondary: null,
        blend: 0,
        siteX: 0,
        siteY: 0,
      };
    }

    if (cfg.sizeMode === "spherical") {
      const distToPole = layout.halfH - Math.abs(wy);
      const inBounds = Math.abs(wy) <= layout.halfH;
      const clampedY = clamp(wy, -layout.halfH, layout.halfH);
      const sp = worldToSphere(wx, clampedY, layout);
      const res = sampleSpherePoint(sp.x, sp.y, sp.z, layout);
      return {
        inBounds,
        effRadius: layout.halfH,
        distToEdge: distToPole,
        primary: res.primary,
        secondary: res.secondary,
        blend: res.blend,
        siteX: res.siteX,
        siteY: res.siteY,
        spherePoint: sp,
      };
    }

    if (cfg.sizeMode === "toric") {
      let u = ((wx + layout.halfW) / layout.worldW) % 1;
      if (u < 0) u += 1;
      let v = ((wy + layout.halfH) / layout.worldH) % 1;
      if (v < 0) v += 1;
      const warpP = Math.max(3, Math.round(layout.worldW * 0.00055));
      const ux = wrapCoord(wx + periodicFbm(u, v, warpP, warpP, cfg.seed + 503, 2) * cfg.warpStrength, layout.worldW);
      const uy = wrapCoord(wy + periodicFbm(u, v, warpP, warpP, cfg.seed + 709, 2) * cfg.warpStrength, layout.worldH);

      let best1 = null, best2 = null;
      let score1 = Infinity, score2 = Infinity;
      for (let i = 0; i < layout.sites.length; i++) {
        const st = layout.sites[i];
        const dx = wrapDelta(ux - st.x, layout.worldW);
        const dy = wrapDelta(uy - st.y, layout.worldH);
        const d = Math.hypot(dx, dy);
        const sc = d * st.entry.invWeightLimited;
        if (sc < score1) {
          score2 = score1; best2 = best1;
          score1 = sc; best1 = st;
        } else if (sc < score2) {
          score2 = sc; best2 = st;
        }
      }
      let blend = 0;
      if (best1 && best2 && best1.entry.id !== best2.entry.id && cfg.blendWidth > 1) {
        blend = clamp(0.5 - (score2 - score1) / (2 * cfg.blendWidth), 0, 0.5);
      }
      return {
        inBounds: true,
        effRadius: layout.halfW,
        distToEdge: 999999,
        primary: best1 ? best1.entry : enabled[0],
        secondary: best2 ? best2.entry : (best1 ? best1.entry : enabled[0]),
        blend,
        siteX: best1 ? best1.x : 0,
        siteY: best1 ? best1.y : 0,
      };
    }

    const warpFreq = 0.00055;
    const ux = wx + fbm(wx * warpFreq, wy * warpFreq, cfg.seed + 503, 2) * cfg.warpStrength;
    const uy = wy + fbm(wx * warpFreq, wy * warpFreq, cfg.seed + 709, 2) * cfg.warpStrength;

    let inBounds = true;
    let effRadius = cfg.mapRadius;
    let distToEdge = 999999;
    if (cfg.sizeMode === "limited") {
      const edgeJ = fbm(wx * 0.00045, wy * 0.00045, cfg.seed + 911, 2) * 0.055;
      effRadius = cfg.mapRadius * (1 + edgeJ);
      const distO = Math.hypot(wx, wy);
      distToEdge = effRadius - distO;
      inBounds = distO <= effRadius;
    }

    let best1 = null;
    let best2 = null;
    let score1 = Infinity;
    let score2 = Infinity;

    if (cfg.sizeMode === "limited") {
      for (let i = 0; i < layout.sites.length; i++) {
        const st = layout.sites[i];
        const d = Math.hypot(ux - st.x, uy - st.y);
        const sc = d * st.entry.invWeightLimited;
        if (sc < score1) {
          score2 = score1;
          best2 = best1;
          score1 = sc;
          best1 = st;
        } else if (sc < score2) {
          score2 = sc;
          best2 = st;
        }
      }
    } else {
      const cgx = Math.floor(ux / cfg.cellSize);
      const cgy = Math.floor(uy / cfg.cellSize);
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const st = getUnlimitedCellSite(cgx + dx, cgy + dy, layout);
          if (!st.entry) continue;
          const d = Math.hypot(ux - st.x, uy - st.y);
          const sc = d * st.entry.invWeightUnlimited;
          if (sc < score1) {
            score2 = score1;
            best2 = best1;
            score1 = sc;
            best1 = st;
          } else if (sc < score2) {
            score2 = sc;
            best2 = st;
          }
        }
      }
    }

    let blend = 0;
    if (best1 && best2 && best1.entry.id !== best2.entry.id && cfg.blendWidth > 1) {
      const diff = score2 - score1;
      blend = clamp(0.5 - diff / (2 * cfg.blendWidth), 0, 0.5);
    }

    return {
      inBounds,
      effRadius,
      distToEdge,
      primary: best1 ? best1.entry : enabled[0],
      secondary: best2 ? best2.entry : (best1 ? best1.entry : enabled[0]),
      blend,
      siteX: best1 ? best1.x : 0,
      siteY: best1 ? best1.y : 0,
    };
  }

  function shadeEntryFromNoise(elev, biomeN, detail, entry) {
    let col;
    if (entry.theme === "archipel") {
      if (elev < -0.15) {
        col = mixRGB(entry.groundColC, [10, 16, 36], clamp((-elev - 0.15) * 1.4, 0, 0.6));
      } else if (elev < -0.02) {
        col = mixRGB(entry.groundColB, entry.groundColA, clamp((elev + 0.15) / 0.13, 0, 1) * 0.35);
      } else {
        col = mixRGB(entry.groundColA, entry.groundColB, clamp(biomeN * 0.5 + 0.5, 0, 0.35));
      }
      col = shadeRGB(col, detail * 0.04);
    } else {
      col = biomeN < 0
        ? mixRGB(entry.groundColA, entry.groundColB, clamp(-biomeN * 1.4, 0, 1))
        : mixRGB(entry.groundColA, entry.groundColC, clamp(biomeN * 1.4, 0, 1));
      col = shadeRGB(col, elev * 0.14 + detail * 0.05);
    }
    return col;
  }

  function sampleEntryGroundSphereRgb(sp, entry, layout) {
    const scale = entry.biomeScale || 1.0;
    const bSeed = entry.worldSeed || 0;
    const sr = layout.sphereRadius;
    const elevF = Math.max(2.0, sr * (0.0018 / scale));
    const bioF = Math.max(1.2, sr * (0.0007 / scale));
    const detF = Math.max(8.0, sr * 0.01);
    const elev = fbm3D(sp.x * elevF, sp.y * elevF, sp.z * elevF, bSeed, 3);
    const biomeN = fbm3D(sp.x * bioF, sp.y * bioF, sp.z * bioF, bSeed + 101, 2);
    const detail = valueNoise3D(sp.x * detF, sp.y * detF, sp.z * detF, bSeed + 202);
    return shadeEntryFromNoise(elev, biomeN, detail, entry);
  }

  function sampleEntryGroundRgb(wx, wy, entry, layout) {
    const scale = entry.biomeScale || 1.0;
    const bSeed = entry.worldSeed || 0;
    if (layout && layout.config.sizeMode === "toric") {
      let u = ((wx + layout.halfW) / layout.worldW) % 1;
      if (u < 0) u += 1;
      let v = ((wy + layout.halfH) / layout.worldH) % 1;
      if (v < 0) v += 1;
      const elevP = Math.max(3, Math.round(layout.worldW * (0.0018 / scale)));
      const bioP = Math.max(2, Math.round(layout.worldW * (0.0007 / scale)));
      const detP = Math.max(16, Math.round(layout.worldW * 0.01));
      const elev = periodicFbm(u, v, elevP, elevP, bSeed, 3);
      const biomeN = periodicFbm(u, v, bioP, bioP, bSeed + 101, 2);
      const detail = periodicValueNoise2D(u, v, detP, detP, bSeed + 202);
      return shadeEntryFromNoise(elev, biomeN, detail, entry);
    }
    const elev = fbm(wx * (0.0018 / scale), wy * (0.0018 / scale), bSeed, 3);
    const biomeN = fbm(wx * (0.0007 / scale), wy * (0.0007 / scale), bSeed + 101, 2);
    const detail = valueNoise2D(wx * 0.01, wy * 0.01, bSeed + 202);
    return shadeEntryFromNoise(elev, biomeN, detail, entry);
  }

  function wrappedDeltaVec(ax, ay, bx, by, layout) {
    let dx = ax - bx;
    let dy = ay - by;
    if (layout && layout.config.sizeMode === "toric") {
      dx = wrapDelta(dx, layout.worldW);
      dy = wrapDelta(dy, layout.worldH);
    } else if (layout && layout.config.sizeMode === "spherical") {
      dx = wrapDelta(dx, layout.worldW);
    }
    return { dx, dy };
  }

  function wrappedDist(ax, ay, bx, by, layout) {
    const v = wrappedDeltaVec(ax, ay, bx, by, layout);
    return Math.hypot(v.dx, v.dy);
  }

  function wrapWorldPos(wx, wy, layout, polePad = 0) {
    if (!layout || !layout.config) return { x: wx, y: wy };
    const mode = layout.config.sizeMode;
    if (mode === "toric") {
      return {
        x: wrapCoord(wx, layout.worldW),
        y: wrapCoord(wy, layout.worldH),
      };
    }
    if (mode === "spherical") {
      const maxY = Math.max(80, layout.halfH - Math.max(0, polePad));
      return {
        x: wrapCoord(wx, layout.worldW),
        y: clamp(wy, -maxY, maxY),
      };
    }
    if (mode === "limited") {
      const maxR = Math.max(200, layout.config.mapRadius - Math.max(0, polePad));
      const d = Math.hypot(wx, wy);
      if (d > maxR && d > 0.001) {
        return { x: (wx / d) * maxR, y: (wy / d) * maxR };
      }
    }
    return { x: wx, y: wy };
  }

  function sampleGroundRgb(wx, wy, layout, shipX = 0, shipY = 0, landingClearR = 230, minimapShade = false) {
    const info = sampleAt(wx, wy, layout);
    if (!info.inBounds || !info.primary) {
      const starN = valueNoise2D(wx * 0.004, wy * 0.004, layout.config.seed + 999);
      return shadeRGB([11, 15, 29], starN * 0.12);
    }
    const mode = layout.config.sizeMode;
    let col;
    if (mode === "spherical") {
      const sp = info.spherePoint || worldToSphere(wx, wy, layout);
      col = sampleEntryGroundSphereRgb(sp, info.primary, layout);
      if (info.blend > 0.005 && info.secondary && info.secondary.id !== info.primary.id) {
        col = mixRGB(col, sampleEntryGroundSphereRgb(sp, info.secondary, layout), info.blend);
      }
      if (minimapShade && Math.abs(wx) > layout.halfW) {
        col = mixRGB(col, [10, 16, 30], 0.45);
      }
    } else {
      col = sampleEntryGroundRgb(wx, wy, info.primary, layout);
      if (info.blend > 0.005 && info.secondary && info.secondary.id !== info.primary.id) {
        const col2 = sampleEntryGroundRgb(wx, wy, info.secondary, layout);
        col = mixRGB(col, col2, info.blend);
      }
      if (mode === "toric") {
        if (minimapShade && (Math.abs(wx) > layout.halfW || Math.abs(wy) > layout.halfH)) {
          col = mixRGB(col, [10, 16, 30], 0.45);
        }
      } else if (info.distToEdge >= 0 && info.distToEdge < 140) {
        const edgeT = 1 - info.distToEdge / 140;
        col = mixRGB(col, [42, 72, 92], edgeT * 0.45);
      }
    }
    if (landingClearR > 0) {
      const dShip = wrappedDist(wx, wy, shipX, shipY, layout);
      if (dShip < landingClearR) {
        const t = clamp(1 - dShip / landingClearR, 0, 1);
        col = mixRGB(col, [48, 56, 74], t * 0.72);
      }
    }
    return col;
  }

  // Rendu allégé de la mini-map interactive (utilisée par ship_ui.js)
  let offscreenCanvas = null;
  let offscreenCtx = null;
  let lastMinimapKey = "";

  let staticWorldCanvas = null;
  let staticWorldCtx = null;
  let lastStaticWorldKey = "";

  function writeMinimapShade(data, idx, wx, wy, e1, e2, blend, dimToEdge = 0) {
    const a1 = e1.groundColA;
    const n = valueNoise2D(wx * 0.00085, wy * 0.00085, e1.worldSeed + 101);
    const other = n < 0 ? e1.groundColB : e1.groundColC;
    const t = Math.min(1, Math.abs(n) * 1.15);
    let r = a1[0] + (other[0] - a1[0]) * t;
    let g = a1[1] + (other[1] - a1[1]) * t;
    let b = a1[2] + (other[2] - a1[2]) * t;
    if (blend > 0.01 && e2 && e2 !== e1) {
      const a2 = e2.groundColA;
      r += (a2[0] - r) * blend;
      g += (a2[1] - g) * blend;
      b += (a2[2] - b) * blend;
    }
    if (dimToEdge > 0) {
      r += (42 - r) * dimToEdge;
      g += (72 - g) * dimToEdge;
      b += (92 - b) * dimToEdge;
    }
    data[idx] = r < 0 ? 0 : (r > 255 ? 255 : (r + 0.5) | 0);
    data[idx + 1] = g < 0 ? 0 : (g > 255 ? 255 : (g + 0.5) | 0);
    data[idx + 2] = b < 0 ? 0 : (b > 255 ? 255 : (b + 0.5) | 0);
    data[idx + 3] = 255;
  }

  function ensureStaticWorldTexture(layout) {
    const cfg = layout.config;
    const mode = cfg.sizeMode;
    const sKey = `${cachedLayoutSig}|${mode}`;
    if (staticWorldCanvas && lastStaticWorldKey === sKey) {
      return staticWorldCanvas;
    }
    if (!staticWorldCanvas) {
      staticWorldCanvas = document.createElement("canvas");
      staticWorldCtx = staticWorldCanvas.getContext("2d");
    }
    lastStaticWorldKey = sKey;

    const texW = mode === "spherical" ? 192 : (mode === "toric" ? 176 : 192);
    const texH = mode === "spherical" ? 96 : texW;
    staticWorldCanvas.width = texW;
    staticWorldCanvas.height = texH;
    const imgData = staticWorldCtx.createImageData(texW, texH);
    const data = imgData.data;
    const sites = layout.sites;
    const nSites = sites.length;
    const enabled = cfg.enabledBiomes;
    const blendWidth = cfg.blendWidth;
    const invTwoBlend = blendWidth > 1 ? 0.5 / blendWidth : 0;
    const seed = cfg.seed;
    const warpStr = cfg.warpStrength;

    if (mode === "limited") {
      const boundR = cfg.mapRadius * 1.08;
      const span = boundR * 2;
      for (let py = 0; py < texH; py++) {
        const wy = -boundR + ((py + 0.5) / texH) * span;
        for (let px = 0; px < texW; px++) {
          const wx = -boundR + ((px + 0.5) / texW) * span;
          const idx = (py * texW + px) * 4;
          const edgeJ = valueNoise2D(wx * 0.00045, wy * 0.00045, seed + 911) * 0.055;
          const effR = cfg.mapRadius * (1 + edgeJ);
          const distO = Math.hypot(wx, wy);
          if (distO > effR || !nSites) {
            data[idx] = 11;
            data[idx + 1] = 15;
            data[idx + 2] = 29;
            data[idx + 3] = 255;
            continue;
          }
          const ux = wx + valueNoise2D(wx * 0.00055, wy * 0.00055, seed + 503) * warpStr;
          const uy = wy + valueNoise2D(wx * 0.00055, wy * 0.00055, seed + 709) * warpStr;
          let best1 = sites[0], best2 = null;
          let score1 = Infinity, score2 = Infinity;
          for (let i = 0; i < nSites; i++) {
            const st = sites[i];
            const dx = ux - st.x;
            const dy = uy - st.y;
            const sc = Math.sqrt(dx * dx + dy * dy) * st.entry.invWeightLimited;
            if (sc < score1) {
              score2 = score1; best2 = best1;
              score1 = sc; best1 = st;
            } else if (sc < score2) {
              score2 = sc; best2 = st;
            }
          }
          let blend = 0;
          if (invTwoBlend > 0 && best2 && best2.entry !== best1.entry) {
            blend = clamp(0.5 - (score2 - score1) * invTwoBlend, 0, 0.5);
          }
          const distToEdge = effR - distO;
          const dimEdge = distToEdge < 140 ? (1 - distToEdge / 140) * 0.45 : 0;
          writeMinimapShade(data, idx, wx, wy, best1.entry, best2 ? best2.entry : null, blend, dimEdge);
        }
      }
    } else if (mode === "toric") {
      const worldW = layout.worldW;
      const worldH = layout.worldH;
      const halfW = layout.halfW;
      const halfH = layout.halfH;
      const warpP = Math.max(3, Math.round(worldW * 0.00055));
      for (let py = 0; py < texH; py++) {
        const v = (py + 0.5) / texH;
        const wy = -halfH + v * worldH;
        for (let px = 0; px < texW; px++) {
          const u = (px + 0.5) / texW;
          const wx = -halfW + u * worldW;
          const idx = (py * texW + px) * 4;
          if (!nSites) {
            data[idx] = 11; data[idx + 1] = 15; data[idx + 2] = 29; data[idx + 3] = 255;
            continue;
          }
          const ux = wrapCoord(wx + periodicValueNoise2D(u, v, warpP, warpP, seed + 503) * warpStr, worldW);
          const uy = wrapCoord(wy + periodicValueNoise2D(u, v, warpP, warpP, seed + 709) * warpStr, worldH);
          let best1 = sites[0], best2 = null;
          let score1 = Infinity, score2 = Infinity;
          for (let i = 0; i < nSites; i++) {
            const st = sites[i];
            const dx = wrapDelta(ux - st.x, worldW);
            const dy = wrapDelta(uy - st.y, worldH);
            const sc = Math.sqrt(dx * dx + dy * dy) * st.entry.invWeightLimited;
            if (sc < score1) {
              score2 = score1; best2 = best1;
              score1 = sc; best1 = st;
            } else if (sc < score2) {
              score2 = sc; best2 = st;
            }
          }
          let blend = 0;
          if (invTwoBlend > 0 && best2 && best2.entry !== best1.entry) {
            blend = clamp(0.5 - (score2 - score1) * invTwoBlend, 0, 0.5);
          }
          writeMinimapShade(data, idx, wx, wy, best1.entry, best2 ? best2.entry : null, blend, 0);
        }
      }
    } else if (mode === "spherical") {
      const sr = layout.sphereRadius;
      const warpFreq = Math.max(1.5, sr * 0.00055);
      const warpAngle = warpStr / Math.max(200, sr);
      for (let py = 0; py < texH; py++) {
        const lat = (0.5 - (py + 0.5) / texH) * Math.PI;
        const cl = Math.cos(lat);
        const sz0 = Math.sin(lat);
        const wy = -layout.halfH + ((py + 0.5) / texH) * layout.worldH;
        for (let px = 0; px < texW; px++) {
          const lon = (((px + 0.5) / texW) * 2 - 1) * Math.PI;
          const wx = -layout.halfW + ((px + 0.5) / texW) * layout.worldW;
          const idx = (py * texW + px) * 4;
          if (!nSites) {
            data[idx] = 11; data[idx + 1] = 15; data[idx + 2] = 29; data[idx + 3] = 255;
            continue;
          }
          const spx = cl * Math.cos(lon);
          const spy = cl * Math.sin(lon);
          let ux = spx + valueNoise3D(spx * warpFreq, spy * warpFreq, sz0 * warpFreq, seed + 503) * warpAngle;
          let uy = spy + valueNoise3D(spx * warpFreq, spy * warpFreq, sz0 * warpFreq, seed + 709) * warpAngle;
          let uz = sz0 + valueNoise3D(spx * warpFreq, spy * warpFreq, sz0 * warpFreq, seed + 857) * warpAngle;
          const ulen = Math.hypot(ux, uy, uz) || 1;
          ux /= ulen; uy /= ulen; uz /= ulen;
          let best1 = sites[0], best2 = null;
          let score1 = Infinity, score2 = Infinity;
          for (let i = 0; i < nSites; i++) {
            const st = sites[i];
            const dotVal = clamp(ux * st.sx + uy * st.sy + uz * st.sz, -1, 1);
            const sc = Math.acos(dotVal) * sr * st.entry.invWeightLimited;
            if (sc < score1) {
              score2 = score1; best2 = best1;
              score1 = sc; best1 = st;
            } else if (sc < score2) {
              score2 = sc; best2 = st;
            }
          }
          let blend = 0;
          if (invTwoBlend > 0 && best2 && best2.entry !== best1.entry) {
            blend = clamp(0.5 - (score2 - score1) * invTwoBlend, 0, 0.5);
          }
          writeMinimapShade(data, idx, wx, wy, best1.entry, best2 ? best2.entry : null, blend, 0);
        }
      }
    } else if (!enabled.length) {
      data.fill(18);
    }

    staticWorldCtx.putImageData(imgData, 0, 0);
    return staticWorldCanvas;
  }

  function renderUnlimitedOffscreen(layout, w, h, cxWorld, cyWorld, zoom) {
    const baseRes = 124;
    const aspect = w / h;
    const imgW = Math.max(48, Math.round(aspect >= 1 ? baseRes : baseRes * aspect));
    const imgH = Math.max(48, Math.round(aspect >= 1 ? baseRes / aspect : baseRes));

    if (!offscreenCanvas) {
      offscreenCanvas = document.createElement("canvas");
      offscreenCtx = offscreenCanvas.getContext("2d");
    }
    const mmKey = `${cachedLayoutSig}|${imgW}x${imgH}|${cxWorld.toFixed(1)},${cyWorld.toFixed(1)}|${zoom.toFixed(5)}`;
    if (mmKey === lastMinimapKey) return offscreenCanvas;
    lastMinimapKey = mmKey;

    if (offscreenCanvas.width !== imgW || offscreenCanvas.height !== imgH) {
      offscreenCanvas.width = imgW;
      offscreenCanvas.height = imgH;
    }
    const imgData = offscreenCtx.createImageData(imgW, imgH);
    const data = imgData.data;
    const cfg = layout.config;
    const enabled = cfg.enabledBiomes;
    if (!enabled.length) {
      offscreenCtx.putImageData(imgData, 0, 0);
      return offscreenCanvas;
    }

    const cellSize = cfg.cellSize;
    const invCellSize = 1 / cellSize;
    const warpStr = cfg.warpStrength;
    const seed = cfg.seed;
    const invTwoBlend = cfg.blendWidth > 1 ? 0.5 / cfg.blendWidth : 0;

    const halfW = w * 0.5;
    const halfH = h * 0.5;
    const minWX = cxWorld - halfW / zoom - warpStr - cellSize;
    const maxWX = cxWorld + halfW / zoom + warpStr + cellSize;
    const minWY = cyWorld - halfH / zoom - warpStr - cellSize;
    const maxWY = cyWorld + halfH / zoom + warpStr + cellSize;
    const gxMin = Math.floor(minWX * invCellSize) - 1;
    const gxMax = Math.floor(maxWX * invCellSize) + 1;
    const gyMin = Math.floor(minWY * invCellSize) - 1;
    const gyMax = Math.floor(maxWY * invCellSize) + 1;
    const cols = gxMax - gxMin + 1;
    const rows = gyMax - gyMin + 1;

    // Pré-calcul plat des sites visibles (zéro allocation par pixel)
    const totalCells = cols * rows;
    const useFlatGrid = totalCells > 0 && totalCells <= 2500;
    let cellX = null;
    let cellY = null;
    let cellInvW = null;
    let cellEntry = null;
    if (useFlatGrid) {
      cellX = new Float64Array(totalCells);
      cellY = new Float64Array(totalCells);
      cellInvW = new Float32Array(totalCells);
      cellEntry = new Array(totalCells);
      const nEn = enabled.length;
      const cumW = layout.cumWeights;
      const sumW = layout.sumWeight;
      let ci = 0;
      for (let gy = gyMin; gy <= gyMax; gy++) {
        for (let gx = gxMin; gx <= gxMax; gx++, ci++) {
          cellX[ci] = (gx + 0.16 + 0.68 * hash2Unit(gx, gy, seed + 11)) * cellSize;
          cellY[ci] = (gy + 0.16 + 0.68 * hash2Unit(gx, gy, seed + 23)) * cellSize;
          let entry = enabled[0];
          if (nEn > 1) {
            const target = hash2Unit(gx, gy, seed + 37) * sumW;
            for (let k = 0; k < nEn; k++) {
              if (target <= cumW[k]) {
                entry = enabled[k];
                break;
              }
            }
          }
          cellEntry[ci] = entry;
          cellInvW[ci] = entry.invWeightUnlimited;
        }
      }
    }

    const stepX = w / (imgW * zoom);
    const stepY = h / (imgH * zoom);
    const startWX = cxWorld + ((0.5 / imgW) * w - halfW) / zoom;
    const startWY = cyWorld + ((0.5 / imgH) * h - halfH) / zoom;

    for (let py = 0; py < imgH; py++) {
      const wy = startWY + py * stepY;
      for (let px = 0; px < imgW; px++) {
        const wx = startWX + px * stepX;
        const idx = (py * imgW + px) * 4;
        const ux = wx + valueNoise2D(wx * 0.00055, wy * 0.00055, seed + 503) * warpStr;
        const uy = wy + valueNoise2D(wx * 0.00055, wy * 0.00055, seed + 709) * warpStr;
        const cgx = Math.floor(ux * invCellSize);
        const cgy = Math.floor(uy * invCellSize);

        let e1 = enabled[0], e2 = null;
        let score1 = Infinity, score2 = Infinity;

        if (useFlatGrid) {
          const baseCol = cgx - gxMin;
          const baseRow = cgy - gyMin;
          for (let dy = -1; dy <= 1; dy++) {
            const rIdx = baseRow + dy;
            if (rIdx < 0 || rIdx >= rows) continue;
            const rowOff = rIdx * cols;
            for (let dx = -1; dx <= 1; dx++) {
              const cIdx = baseCol + dx;
              if (cIdx < 0 || cIdx >= cols) continue;
              const ci = rowOff + cIdx;
              const ddx = ux - cellX[ci];
              const ddy = uy - cellY[ci];
              const sc = Math.sqrt(ddx * ddx + ddy * ddy) * cellInvW[ci];
              if (sc < score1) {
                score2 = score1; e2 = e1;
                score1 = sc; e1 = cellEntry[ci];
              } else if (sc < score2) {
                score2 = sc; e2 = cellEntry[ci];
              }
            }
          }
        } else {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const st = getUnlimitedCellSite(cgx + dx, cgy + dy, layout);
              if (!st.entry) continue;
              const ddx = ux - st.x;
              const ddy = uy - st.y;
              const sc = Math.sqrt(ddx * ddx + ddy * ddy) * st.entry.invWeightUnlimited;
              if (sc < score1) {
                score2 = score1; e2 = e1;
                score1 = sc; e1 = st.entry;
              } else if (sc < score2) {
                score2 = sc; e2 = st.entry;
              }
            }
          }
        }

        let blend = 0;
        if (invTwoBlend > 0 && e2 && e2 !== e1) {
          blend = clamp(0.5 - (score2 - score1) * invTwoBlend, 0, 0.5);
        }
        writeMinimapShade(data, idx, wx, wy, e1, e2, blend, 0);
      }
    }

    offscreenCtx.putImageData(imgData, 0, 0);
    return offscreenCanvas;
  }

  function renderMinimapToCanvas(canvas, layout, viewState) {
    if (!canvas || !layout) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = Math.max(1, canvas.width);
    const h = Math.max(1, canvas.height);
    const cxWorld = Number(viewState.centerX || 0);
    const cyWorld = Number(viewState.centerY || 0);
    const zoom = clamp(Number(viewState.zoom || 0.045), MIN_MAP_ZOOM, MAX_MAP_ZOOM);
    const cfg = layout.config;
    const mode = cfg.sizeMode;

    const worldToScreen = (wx, wy) => ({
      x: w * 0.5 + (wx - cxWorld) * zoom,
      y: h * 0.5 + (wy - cyWorld) * zoom,
    });

    ctx.fillStyle = "#0b0f1d";
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingEnabled = true;

    if (mode === "limited") {
      const tex = ensureStaticWorldTexture(layout);
      const boundR = cfg.mapRadius * 1.08;
      const tl = worldToScreen(-boundR, -boundR);
      const sizePx = boundR * 2 * zoom;
      ctx.drawImage(tex, tl.x, tl.y, sizePx, sizePx);
    } else if (mode === "toric") {
      const tex = ensureStaticWorldTexture(layout);
      const minWX = cxWorld - (w * 0.5) / zoom;
      const maxWX = cxWorld + (w * 0.5) / zoom;
      const minWY = cyWorld - (h * 0.5) / zoom;
      const maxWY = cyWorld + (h * 0.5) / zoom;
      const tx0 = Math.floor((minWX + layout.halfW) / layout.worldW);
      const tx1 = Math.floor((maxWX + layout.halfW) / layout.worldW);
      const ty0 = Math.floor((minWY + layout.halfH) / layout.worldH);
      const ty1 = Math.floor((maxWY + layout.halfH) / layout.worldH);
      const tileW = layout.worldW * zoom;
      const tileH = layout.worldH * zoom;
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          const tl = worldToScreen(tx * layout.worldW - layout.halfW, ty * layout.worldH - layout.halfH);
          ctx.drawImage(tex, tl.x, tl.y, tileW + 0.5, tileH + 0.5);
          if (tx !== 0 || ty !== 0) {
            ctx.fillStyle = "rgba(10, 16, 30, 0.42)";
            ctx.fillRect(tl.x, tl.y, tileW + 0.5, tileH + 0.5);
          }
        }
      }
    } else if (mode === "spherical") {
      const tex = ensureStaticWorldTexture(layout);
      const minWX = cxWorld - (w * 0.5) / zoom;
      const maxWX = cxWorld + (w * 0.5) / zoom;
      const tx0 = Math.floor((minWX + layout.halfW) / layout.worldW);
      const tx1 = Math.floor((maxWX + layout.halfW) / layout.worldW);
      const tileW = layout.worldW * zoom;
      const tileH = layout.worldH * zoom;
      const topY = worldToScreen(0, -layout.halfH).y;
      for (let tx = tx0; tx <= tx1; tx++) {
        const leftX = worldToScreen(tx * layout.worldW - layout.halfW, 0).x;
        ctx.drawImage(tex, leftX, topY, tileW + 0.5, tileH + 0.5);
        if (tx !== 0) {
          ctx.fillStyle = "rgba(10, 16, 30, 0.42)";
          ctx.fillRect(leftX, topY, tileW + 0.5, tileH + 0.5);
        }
      }
    } else {
      const buf = renderUnlimitedOffscreen(layout, w, h, cxWorld, cyWorld, zoom);
      ctx.drawImage(buf, 0, 0, w, h);
    }

    // Grille métrique discrète
    const gridWorldStep = zoom < 0.025 ? 2000 : (zoom < 0.07 ? 1000 : 500);
    const minWX = cxWorld - (w * 0.5) / zoom;
    const maxWX = cxWorld + (w * 0.5) / zoom;
    const minWY = cyWorld - (h * 0.5) / zoom;
    const maxWY = cyWorld + (h * 0.5) / zoom;
    ctx.strokeStyle = "rgba(180, 225, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    const gxStart = Math.floor(minWX / gridWorldStep) * gridWorldStep;
    for (let gx = gxStart; gx <= maxWX; gx += gridWorldStep) {
      const px = w * 0.5 + (gx - cxWorld) * zoom;
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
    }
    const gyStart = Math.floor(minWY / gridWorldStep) * gridWorldStep;
    for (let gy = gyStart; gy <= maxWY; gy += gridWorldStep) {
      const py = h * 0.5 + (gy - cyWorld) * zoom;
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
    }
    ctx.stroke();

    // Repères topologiques
    if (mode === "limited") {
      const c0 = worldToScreen(0, 0);
      ctx.save();
      ctx.strokeStyle = "rgba(92, 235, 201, 0.58)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(c0.x, c0.y, cfg.mapRadius * zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    } else if (mode === "toric") {
      const tl = worldToScreen(-layout.halfW, -layout.halfH);
      const br = worldToScreen(layout.halfW, layout.halfH);
      ctx.save();
      ctx.strokeStyle = "rgba(92, 235, 201, 0.72)";
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(tl.x, tl.y, br.x - tl.x, br.y - tl.y);
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(140, 245, 225, 0.85)";
      ctx.font = "700 13px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const midX = (tl.x + br.x) * 0.5;
      const midY = (tl.y + br.y) * 0.5;
      ctx.fillText("↔", tl.x + 12, midY);
      ctx.fillText("↔", br.x - 12, midY);
      ctx.fillText("↕", midX, tl.y + 12);
      ctx.fillText("↕", midX, br.y - 12);
      ctx.restore();
    } else if (mode === "spherical") {
      const tl = worldToScreen(-layout.halfW, -layout.halfH);
      const br = worldToScreen(layout.halfW, layout.halfH);
      ctx.save();
      for (const latFrac of [-2 / 3, -1 / 3, 0, 1 / 3, 2 / 3]) {
        const p = worldToScreen(0, latFrac * layout.halfH);
        ctx.strokeStyle = Math.abs(latFrac) < 0.01 ? "rgba(92, 235, 201, 0.42)" : "rgba(140, 215, 250, 0.16)";
        ctx.lineWidth = Math.abs(latFrac) < 0.01 ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(tl.x, p.y);
        ctx.lineTo(br.x, p.y);
        ctx.stroke();
      }
      for (const lonFrac of [-1, -0.5, 0, 0.5, 1]) {
        const p = worldToScreen(lonFrac * layout.halfW, 0);
        const isEdge = Math.abs(lonFrac) > 0.99;
        ctx.strokeStyle = isEdge ? "rgba(92, 235, 201, 0.65)" : "rgba(140, 215, 250, 0.18)";
        ctx.lineWidth = isEdge ? 1.8 : 1;
        if (isEdge) ctx.setLineDash([6, 5]);
        else ctx.setLineDash([]);
        ctx.beginPath();
        ctx.moveTo(p.x, tl.y);
        ctx.lineTo(p.x, br.y);
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.strokeStyle = "rgba(158, 240, 255, 0.85)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(tl.x, tl.y); ctx.lineTo(br.x, tl.y);
      ctx.moveTo(tl.x, br.y); ctx.lineTo(br.x, br.y);
      ctx.stroke();
      ctx.fillStyle = "rgba(191, 242, 255, 0.9)";
      ctx.font = "700 10px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Pôle Nord 90°N", (tl.x + br.x) * 0.5, tl.y - 8);
      ctx.fillText("Pôle Sud 90°S", (tl.x + br.x) * 0.5, br.y + 12);
      ctx.restore();
    }

    // Étiquettes des régions de biomes
    ctx.save();
    ctx.font = "700 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const drawSiteBadge = (sx, sy, entry) => {
      const p = worldToScreen(sx, sy);
      if (p.x < -80 || p.x > w + 80 || p.y < -40 || p.y > h + 40) return;
      const label = `${entry.icon} ${entry.name}`;
      const tw = ctx.measureText(label).width;
      const pw = tw + 14;
      const ph = 22;
      ctx.fillStyle = "rgba(10, 16, 30, 0.78)";
      ctx.strokeStyle = rgbStr(entry.accentRgb, 0.7);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(p.x - pw * 0.5, p.y - ph * 0.5, pw, ph, 11);
      else ctx.rect(p.x - pw * 0.5, p.y - ph * 0.5, pw, ph);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f0f9ff";
      ctx.fillText(label, p.x, p.y + 0.5);
    };

    if (mode === "limited" || mode === "toric" || mode === "spherical") {
      for (const st of layout.sites) {
        drawSiteBadge(st.x, st.y, st.entry);
      }
    } else {
      const gx0 = Math.floor(minWX / cfg.cellSize) - 1;
      const gx1 = Math.floor(maxWX / cfg.cellSize) + 1;
      const gy0 = Math.floor(minWY / cfg.cellSize) - 1;
      const gy1 = Math.floor(maxWY / cfg.cellSize) + 1;
      if ((gx1 - gx0) * (gy1 - gy0) <= 64) {
        for (let gy = gy0; gy <= gy1; gy++) {
          for (let gx = gx0; gx <= gx1; gx++) {
            const st = getUnlimitedCellSite(gx, gy, layout);
            if (st && st.entry) drawSiteBadge(st.x, st.y, st.entry);
          }
        }
      }
    }
    ctx.restore();

    // Position de l'alien
    if (Number.isFinite(viewState.alienX) && Number.isFinite(viewState.alienY)) {
      const ap = worldToScreen(viewState.alienX, viewState.alienY);
      ctx.save();
      ctx.fillStyle = "rgba(128, 255, 196, 0.28)";
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#80ffc4";
      ctx.strokeStyle = "#0b1220";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(ap.x, ap.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Trajectoire si déplacement en attente
    const curShipX = Number(viewState.shipX || 0);
    const curShipY = Number(viewState.shipY || 0);
    const destShipX = Number.isFinite(viewState.targetShipX) ? viewState.targetShipX : curShipX;
    const destShipY = Number.isFinite(viewState.targetShipY) ? viewState.targetShipY : curShipY;
    const hasPending = Math.hypot(destShipX - curShipX, destShipY - curShipY) > 2;

    if (hasPending && !viewState.hidePendingLine) {
      const pOld = worldToScreen(curShipX, curShipY);
      const pNew = worldToScreen(destShipX, destShipY);
      ctx.save();
      ctx.strokeStyle = "rgba(92, 235, 201, 0.78)";
      ctx.lineWidth = 2.2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pOld.x, pOld.y);
      ctx.lineTo(pNew.x, pNew.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(148, 163, 184, 0.45)";
      ctx.strokeStyle = "rgba(226, 232, 240, 0.65)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(pOld.x, pOld.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Zones apocalyptiques actives sur la mini-map
    if (apocalypseFx && typeof apocalypseFx.getActiveZones === "function") {
      const zones = apocalypseFx.getActiveZones();
      if (zones.length > 0) {
        const pulse = 0.55 + 0.45 * Math.sin(Date.now() * 0.008);
        ctx.save();
        for (let i = 0; i < zones.length; i++) {
          const z = zones[i];
          const zp = worldToScreen(z.x, z.y);
          const r = Math.max(4, Math.min(18, (z.radius || 45) * zoom));
          ctx.fillStyle = z.kind === "rift"
            ? `rgba(255, 86, 26, ${(0.32 + pulse * 0.22).toFixed(3)})`
            : `rgba(255, 62, 34, ${(0.28 + pulse * 0.26).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(zp.x, zp.y, r * (1.1 + pulse * 0.35), 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(255, 210, 120, ${(0.55 + pulse * 0.35).toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(zp.x, zp.y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Marqueur du vaisseau (déplaçable en glisser-déposer)
    if (!viewState.hideShipMarker) {
      const sp = worldToScreen(destShipX, destShipY);
      ctx.save();
      ctx.fillStyle = viewState.isDraggingShip ? "rgba(92, 235, 201, 0.34)" : "rgba(89, 230, 255, 0.22)";
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, viewState.isDraggingShip ? 24 : 18, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#16243d";
      ctx.strokeStyle = viewState.isDraggingShip ? "#ffe066" : "#5cebc9";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '16px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("🛸", sp.x, sp.y + 1);
      ctx.restore();
    }
  }

  // ---- Générateur Runtime Assemblage ----
  const apocalypseFx = (window.AssemblageIntegratorApocalypse && typeof window.AssemblageIntegratorApocalypse.create === "function")
    ? window.AssemblageIntegratorApocalypse.create()
    : null;
  let lastKnownRegionId = "";
  let regionBannerText = "";
  let regionBannerColor = "#5cebc9";
  let regionBannerTimer = 0;
  let poleCrossCooldown = 0;
  let glacialWindIntensity = 0;
  let glacialWindBiome = null;

  function getBaseWindGen() {
    return typeof window !== "undefined" && window.AssemblageBiomeGenerators
      ? window.AssemblageBiomeGenerators.biome_base
      : null;
  }

  function getLayoutFromEnv(env) {
    const allBiomes = Array.isArray(env?.allBiomes) ? env.allBiomes : [];
    const baseCfg = (env && env.biomeIntegrator && typeof env.biomeIntegrator === "object")
      ? env.biomeIntegrator
      : {};
    const seedOverride = Number.isFinite(Number(env?.worldSeed)) && Number(env.worldSeed) > 0
      ? Math.floor(Number(env.worldSeed))
      : null;
    const rawCfg = seedOverride ? Object.assign({}, baseCfg, { seed: seedOverride }) : baseCfg;
    return buildLayout(rawCfg, allBiomes);
  }

  function getLocalBiomeIdAt(wx, wy, env) {
    const layout = getLayoutFromEnv(env);
    const info = sampleAt(wx, wy, layout);
    return info && info.primary ? info.primary.id : (env?.biomeId || "plaine_astrale");
  }

  function generateChunk(cx, cy, env) {
    const CHUNK_SIZE = env.CHUNK_SIZE;
    const TILE_COUNT = env.TILE_COUNT;
    const TILE_SIZE = env.TILE_SIZE;
    const LANDING_CLEAR_RADIUS = env.LANDING_CLEAR_RADIUS || 230;
    const shipX = Number(env.shipX || 0);
    const shipY = Number(env.shipY || 0);
    const layout = getLayoutFromEnv(env);
    const cfg = layout.config;

    let wcx = cx;
    let wcy = cy;
    if (cfg.sizeMode === "toric") {
      wcx = wrapChunkIdx(cx, layout.halfChunksX);
      wcy = wrapChunkIdx(cy, layout.halfChunksY);
    } else if (cfg.sizeMode === "spherical") {
      wcx = wrapChunkIdx(cx, layout.halfChunksX);
    }

    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const tiles = [];
    for (let ty = 0; ty < TILE_COUNT; ty++) {
      for (let tx = 0; tx < TILE_COUNT; tx++) {
        const wx = ox + (tx + 0.5) * TILE_SIZE;
        const wy = oy + (ty + 0.5) * TILE_SIZE;
        tiles.push(rgbStr(sampleGroundRgb(wx, wy, layout, shipX, shipY, LANDING_CLEAR_RADIUS, false)));
      }
    }

    const centerSample = sampleAt(ox + CHUNK_SIZE * 0.5, oy + CHUNK_SIZE * 0.5, layout);
    const primary = centerSample.primary;

    const h = hash2u(wcx, wcy, cfg.seed ^ 0x51f15);
    const rng = makeRng(h);
    const randRange = (a, b) => a + rng() * (b - a);
    const randInt = (a, b) => Math.floor(a + rng() * (b - a + 1));

    const craters = [];
    const rocks = [];
    const crystals = [];
    const flora = [];
    const pickups = [];
    const colliders = [];
    const portals = [];

    if (!centerSample.inBounds && (cfg.sizeMode === "limited" || cfg.sizeMode === "spherical")) {
      const starCount = randInt(2, 5);
      for (let i = 0; i < starCount; i++) {
        const wx = ox + randRange(24, CHUNK_SIZE - 24);
        const wy = oy + randRange(24, CHUNK_SIZE - 24);
        const s = sampleAt(wx, wy, layout);
        if (!s.inBounds) {
          flora.push({
            x: wx,
            y: wy,
            r: randRange(1.5, 3.2),
            isStar: true,
            light: "rgba(210, 236, 255, 0.78)",
            dark: "rgba(92, 235, 201, 0.3)",
          });
        }
      }
      return {
        cx, cy, ox, oy,
        generator: GENERATOR_ID,
        theme: "space",
        accent: [92, 235, 201],
        tiles, craters, rocks, crystals, flora, pickups, colliders, portals,
      };
    }

    const localTheme = primary ? primary.theme : "astral";
    const rockDensity = primary ? primary.rockDensity : 1.0;
    const crystalDensity = primary ? primary.crystalDensity : 1.0;

    // Cratères / flaques
    const craterCount = randInt(1, 3);
    for (let i = 0; i < craterCount; i++) {
      const wx = ox + randRange(48, CHUNK_SIZE - 48);
      const wy = oy + randRange(48, CHUNK_SIZE - 48);
      if (wrappedDist(wx, wy, shipX, shipY, layout) < LANDING_CLEAR_RADIUS) continue;
      const loc = sampleAt(wx, wy, layout);
      if (!loc.inBounds) continue;
      craters.push({
        x: wx,
        y: wy,
        r: randRange(20, 48),
        theme: loc.primary ? loc.primary.theme : localTheme,
      });
    }

    // Rochers
    const rockCount = Math.round(randInt(2, 6) * rockDensity);
    for (let i = 0; i < rockCount; i++) {
      const wx = ox + randRange(28, CHUNK_SIZE - 28);
      const wy = oy + randRange(28, CHUNK_SIZE - 28);
      if (wrappedDist(wx, wy, shipX, shipY, layout) < LANDING_CLEAR_RADIUS) continue;
      const loc = sampleAt(wx, wy, layout);
      if (!loc.inBounds || !loc.primary) continue;
      const radius = randRange(8, 21);
      const sides = randInt(5, 8);
      const pts = [];
      for (let s = 0; s < sides; s++) {
        const a = (Math.PI * 2 * s) / sides + randRange(-0.2, 0.2);
        const rr = radius * randRange(0.75, 1.1);
        pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
      }
      const base = shadeRGB(mixRGB(loc.primary.groundColA, loc.primary.groundColB, 0.45), randRange(0.08, 0.25));
      rocks.push({
        x: wx,
        y: wy,
        pts,
        col: rgbStr(base),
        hi: rgbStr(mixRGB(base, loc.primary.accentRgb, 0.26)),
      });
      if (radius >= 15) {
        colliders.push({ x: wx, y: wy, r: radius * 0.78 });
      }
    }

    // Cristaux
    const crystalCount = Math.round(randInt(1, 3) * crystalDensity);
    for (let i = 0; i < crystalCount; i++) {
      const wx = ox + randRange(32, CHUNK_SIZE - 32);
      const wy = oy + randRange(32, CHUNK_SIZE - 32);
      if (wrappedDist(wx, wy, shipX, shipY, layout) < LANDING_CLEAR_RADIUS) continue;
      const loc = sampleAt(wx, wy, layout);
      if (!loc.inBounds || !loc.primary) continue;
      const sc = randRange(0.75, 1.3);
      const rot = randRange(0, Math.PI * 2);
      crystals.push({ x: wx, y: wy, rgb: loc.primary.accentRgb, sc, rot });
      if (sc >= 1.1) colliders.push({ x: wx, y: wy, r: 11 * sc });
    }

    // Flore
    const floraCount = randInt(3, 7);
    for (let i = 0; i < floraCount; i++) {
      const wx = ox + randRange(20, CHUNK_SIZE - 20);
      const wy = oy + randRange(20, CHUNK_SIZE - 20);
      if (wrappedDist(wx, wy, shipX, shipY, layout) < LANDING_CLEAR_RADIUS - 30) continue;
      const loc = sampleAt(wx, wy, layout);
      if (!loc.inBounds || !loc.primary) continue;
      const rgb = mixRGB(loc.primary.accentRgb, [130, 240, 170], 0.35);
      flora.push({
        x: wx,
        y: wy,
        r: randRange(4, 9),
        rgb,
        dark: rgbStr(shadeRGB(rgb, -0.25)),
        light: rgbStr(shadeRGB(rgb, 0.22)),
      });
    }

    // Ressources Niveau 1 propres au biome local
    const getSpawnables = typeof env.getSpawnableElementsForBiome === "function"
      ? env.getSpawnableElementsForBiome
      : (() => (Array.isArray(env.spawnableElements) ? env.spawnableElements : []));
    const pickupCount = randInt(3, 5);
    const chunkMask = typeof env.getChunkMask === "function" ? env.getChunkMask(env.biomeId, wcx, wcy) : 0;
    for (let i = 0; i < pickupCount; i++) {
      const wx = ox + randRange(40, CHUNK_SIZE - 40);
      const wy = oy + randRange(40, CHUNK_SIZE - 40);
      if (wrappedDist(wx, wy, shipX, shipY, layout) < LANDING_CLEAR_RADIUS - 35) continue;
      const loc = sampleAt(wx, wy, layout);
      if (!loc.inBounds || !loc.primary) continue;
      const list = getSpawnables(loc.primary.id);
      if (!Array.isArray(list) || list.length === 0) continue;
      let totalWeight = 0;
      for (const elW of list) totalWeight += Math.max(0, Number(elW.spawnWeight ?? 100));
      let elIdx = 0;
      if (totalWeight > 0) {
        const roll = rng() * totalWeight;
        let acc = 0;
        elIdx = list.length - 1;
        for (let j = 0; j < list.length; j++) {
          acc += Math.max(0, Number(list[j].spawnWeight ?? 100));
          if (roll <= acc) { elIdx = j; break; }
        }
      } else {
        elIdx = randInt(0, list.length - 1);
      }
      const el = list[elIdx];
      if (!el || (chunkMask & (1 << i)) !== 0) continue;
      pickups.push({
        index: i,
        x: wx,
        y: wy,
        elementId: el.id,
        icon: el.icon || "",
        color: el.color || "#66d9ff",
        collected: false,
      });
    }

    // Portails d'enclaves vers les biomes autonomes activés
    if (cfg.sizeMode === "limited") {
      for (const st of layout.sites) {
        if (!st.entry.autonomous) continue;
        if (st.x >= ox && st.x < ox + CHUNK_SIZE && st.y >= oy && st.y < oy + CHUNK_SIZE) {
          portals.push({
            x: st.x,
            y: st.y,
            biomeId: st.entry.id,
            name: st.entry.name,
            icon: st.entry.icon,
            accentRgb: st.entry.accentRgb,
          });
        }
      }
    } else if (cfg.sizeMode === "toric" || cfg.sizeMode === "spherical") {
      const canOx = wcx * CHUNK_SIZE;
      const canOy = wcy * CHUNK_SIZE;
      for (const st of layout.sites) {
        if (!st.entry.autonomous) continue;
        if (st.x >= canOx && st.x < canOx + CHUNK_SIZE && st.y >= canOy && st.y < canOy + CHUNK_SIZE) {
          portals.push({
            x: ox + (st.x - canOx),
            y: oy + (st.y - canOy),
            biomeId: st.entry.id,
            name: st.entry.name,
            icon: st.entry.icon,
            accentRgb: st.entry.accentRgb,
          });
        }
      }
    } else {
      const gx = Math.floor((ox + CHUNK_SIZE * 0.5) / cfg.cellSize);
      const gy = Math.floor((oy + CHUNK_SIZE * 0.5) / cfg.cellSize);
      const st = getUnlimitedCellSite(gx, gy, layout);
      if (st && st.entry && st.entry.autonomous) {
        if (st.x >= ox && st.x < ox + CHUNK_SIZE && st.y >= oy && st.y < oy + CHUNK_SIZE) {
          portals.push({
            x: st.x,
            y: st.y,
            biomeId: st.entry.id,
            name: st.entry.name,
            icon: st.entry.icon,
            accentRgb: st.entry.accentRgb,
          });
        }
      }
    }

    return {
      cx, cy, ox, oy,
      generator: GENERATOR_ID,
      theme: localTheme,
      accent: primary ? primary.accentRgb : [92, 235, 201],
      tiles, craters, rocks, crystals, flora, pickups, colliders, portals,
    };
  }

  function drawChunk(ctx, ch, env) {
    const CHUNK_SIZE = env.CHUNK_SIZE;
    const TILE_COUNT = env.TILE_COUNT;
    const TILE_SIZE = env.TILE_SIZE;
    const shipX = Number(env.shipX || 0);
    const shipY = Number(env.shipY || 0);
    const LANDING_CLEAR_RADIUS = env.LANDING_CLEAR_RADIUS || 230;
    const layout = getLayoutFromEnv(env);

    for (let ty = 0; ty < TILE_COUNT; ty++) {
      for (let tx = 0; tx < TILE_COUNT; tx++) {
        ctx.fillStyle = ch.tiles[ty * TILE_COUNT + tx];
        ctx.fillRect(ch.ox + tx * TILE_SIZE, ch.oy + ty * TILE_SIZE, TILE_SIZE + 1, TILE_SIZE + 1);
      }
    }

    const dVec = wrappedDeltaVec(shipX, shipY, ch.ox + CHUNK_SIZE * 0.5, ch.oy + CHUNK_SIZE * 0.5, layout);
    const nearShipX = ch.ox + CHUNK_SIZE * 0.5 + dVec.dx;
    const nearShipY = ch.oy + CHUNK_SIZE * 0.5 + dVec.dy;
    if (ch.ox <= nearShipX + LANDING_CLEAR_RADIUS && ch.ox + CHUNK_SIZE >= nearShipX - LANDING_CLEAR_RADIUS &&
        ch.oy <= nearShipY + LANDING_CLEAR_RADIUS && ch.oy + CHUNK_SIZE >= nearShipY - LANDING_CLEAR_RADIUS) {
      ctx.beginPath();
      ctx.arc(nearShipX, nearShipY, 165, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(92, 235, 201, 0.24)";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(nearShipX, nearShipY, 130, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(92, 235, 201, 0.14)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    for (const c of ch.craters) {
      if (c.theme === "volcanic") {
        ctx.fillStyle = "rgba(242, 71, 20, 0.56)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.78, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 189, 46, 0.65)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.4, 0, Math.PI * 2); ctx.fill();
      } else if (c.theme === "glacial") {
        ctx.fillStyle = "rgba(82, 173, 230, 0.42)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.86, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(219, 247, 255, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke();
      } else if (c.theme === "marais" || c.theme === "fungal") {
        ctx.fillStyle = "rgba(92, 196, 108, 0.35)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.8, 0, Math.PI * 2); ctx.fill();
      } else if (c.theme === "ionic") {
        ctx.fillStyle = "rgba(61, 242, 255, 0.12)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 1.1, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(116, 88, 245, 0.22)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r * 0.86, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(61, 242, 255, 0.28)";
        ctx.beginPath(); ctx.arc(c.x - c.r * 0.08, c.y - c.r * 0.06, c.r * 0.52, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "rgba(110, 246, 255, 0.45)";
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.stroke();
      } else {
        ctx.fillStyle = "rgba(15, 13, 25, 0.28)";
        ctx.beginPath(); ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    for (const f of ch.flora) {
      if (f.isStar) {
        ctx.fillStyle = f.light;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      ctx.fillStyle = f.dark;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = f.light;
      ctx.beginPath(); ctx.arc(f.x - f.r * 0.2, f.y - f.r * 0.2, f.r * 0.5, 0, Math.PI * 2); ctx.fill();
    }

    for (const r of ch.rocks) {
      ctx.fillStyle = "rgba(5, 5, 13, 0.32)";
      ctx.beginPath();
      r.pts.forEach((p, idx) => idx ? ctx.lineTo(r.x + p[0] + 4, r.y + p[1] + 5) : ctx.moveTo(r.x + p[0] + 4, r.y + p[1] + 5));
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = r.col;
      ctx.beginPath();
      r.pts.forEach((p, idx) => idx ? ctx.lineTo(r.x + p[0], r.y + p[1]) : ctx.moveTo(r.x + p[0], r.y + p[1]));
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = r.hi;
      ctx.beginPath();
      r.pts.forEach((p, idx) => idx ? ctx.lineTo(r.x + p[0] * 0.55 - 2, r.y + p[1] * 0.55 - 2) : ctx.moveTo(r.x + p[0] * 0.55 - 2, r.y + p[1] * 0.55 - 2));
      ctx.closePath(); ctx.fill();
    }

    for (const cr of ch.crystals) {
      ctx.fillStyle = rgbStr(cr.rgb, 0.14);
      ctx.beginPath(); ctx.arc(cr.x, cr.y, 20 * cr.sc, 0, Math.PI * 2); ctx.fill();
      for (let i = 0; i < 3; i++) {
        const a = cr.rot + i * 2.1;
        const len = (14 - i * 2.5) * cr.sc;
        const wid = 4.5 * cr.sc;
        const dx = Math.cos(a), dy = Math.sin(a);
        const px = -dy, py = dx;
        ctx.fillStyle = rgbStr(shadeRGB(cr.rgb, -0.15 * i));
        ctx.beginPath();
        ctx.moveTo(cr.x + dx * len, cr.y + dy * len);
        ctx.lineTo(cr.x + px * wid, cr.y + py * wid);
        ctx.lineTo(cr.x - dx * len * 0.4, cr.y - dy * len * 0.4);
        ctx.lineTo(cr.x - px * wid, cr.y - py * wid);
        ctx.closePath();
        ctx.fill();
      }
    }

    if (Array.isArray(ch.portals)) {
      const pulse = 0.5 + 0.5 * Math.sin((env.timeSec || 0) * 3.0);
      for (const p of ch.portals) {
        ctx.save();
        ctx.fillStyle = rgbStr(p.accentRgb, 0.18 + pulse * 0.1);
        ctx.beginPath(); ctx.arc(p.x, p.y, 46 + pulse * 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = rgbStr(p.accentRgb, 0.85);
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "rgba(12, 18, 34, 0.88)";
        ctx.beginPath(); ctx.arc(p.x, p.y, 31, 0, Math.PI * 2); ctx.fill();
        ctx.font = '26px "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = "#ffffff";
        ctx.fillText(p.icon || "🌀", p.x, p.y + 1);
        ctx.font = "700 12px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
        ctx.fillStyle = "#e0f2fe";
        ctx.fillText(`Portail : ${p.name}`, p.x, p.y + 48);
        ctx.restore();
      }
    }

    if (typeof env.drawPickups === "function") {
      env.drawPickups(ctx, ch);
    }
  }

  function resolveTerrainConstraint(alien, prevX, prevY, env) {
    const layout = getLayoutFromEnv(env);
    const mode = layout.config.sizeMode;

    if (mode === "limited") {
      const maxR = Math.max(240, layout.config.mapRadius - 28);
      const d = Math.hypot(alien.x, alien.y);
      if (d > maxR && d > 0.001) {
        alien.x = (alien.x / d) * maxR;
        alien.y = (alien.y / d) * maxR;
      }
      return;
    }

    if (mode === "toric") {
      const oldX = alien.x;
      const oldY = alien.y;
      const newX = wrapCoord(oldX, layout.worldW);
      const newY = wrapCoord(oldY, layout.worldH);
      const shiftX = newX - oldX;
      const shiftY = newY - oldY;
      if (Math.abs(shiftX) > 0.01 || Math.abs(shiftY) > 0.01) {
        alien.x = newX;
        alien.y = newY;
        if (apocalypseFx && typeof apocalypseFx.applyWrapShift === "function") {
          apocalypseFx.applyWrapShift(shiftX, shiftY);
        }
        if (env && typeof env.applyTopologyWrap === "function") {
          env.applyTopologyWrap(shiftX, shiftY);
        }
      }
      return;
    }

    if (mode === "spherical") {
      let shiftX = 0;
      const wrappedX = wrapCoord(alien.x, layout.worldW);
      if (Math.abs(wrappedX - alien.x) > 0.01) {
        shiftX = wrappedX - alien.x;
        alien.x = wrappedX;
        if (apocalypseFx && typeof apocalypseFx.applyWrapShift === "function") {
          apocalypseFx.applyWrapShift(shiftX, 0);
        }
        if (env && typeof env.applyTopologyWrap === "function") {
          env.applyTopologyWrap(shiftX, 0);
        }
      }

      const poleMargin = 36;
      const atNorth = alien.y <= -layout.halfH + poleMargin;
      const atSouth = alien.y >= layout.halfH - poleMargin;
      if (atNorth || atSouth) {
        const movingIntoPole = (atNorth && alien.y < prevY) || (atSouth && alien.y > prevY);
        if (movingIntoPole && poleCrossCooldown <= 0) {
          const oldX = alien.x;
          const oldY = alien.y;
          const newX = wrapCoord(oldX + layout.halfW, layout.worldW);
          const newY = atNorth ? (-layout.halfH + poleMargin + 22) : (layout.halfH - poleMargin - 22);
          alien.vy = -alien.vy;
          if (Math.abs(alien.vy) < 40) {
            alien.vy = atNorth ? 80 : -80;
          }
          alien.x = newX;
          alien.y = newY;
          poleCrossCooldown = 1.25;
          regionBannerText = atNorth
            ? "🌐 Passage du Pôle Nord — méridien opposé"
            : "🌐 Passage du Pôle Sud — méridien opposé";
          regionBannerColor = "#7dd3fc";
          regionBannerTimer = 2.6;

          const wrapOpts = { snapCamera: true };
          if (env && env.hasTarget) {
            wrapOpts.newTargetX = wrapCoord(Number(env.targetWorldX || 0) + layout.halfW, layout.worldW);
            const overY = Number(env.targetWorldY || 0);
            const poleY = atNorth ? -layout.halfH : layout.halfH;
            wrapOpts.newTargetY = clamp(2 * poleY - overY, -layout.halfH + poleMargin + 24, layout.halfH - poleMargin - 24);
          }
          if (env && typeof env.applyTopologyWrap === "function") {
            env.applyTopologyWrap(newX - oldX, newY - oldY, wrapOpts);
          }
        } else {
          alien.y = clamp(alien.y, -layout.halfH + poleMargin, layout.halfH - poleMargin);
        }
      }
    }
  }

  function getCompassTarget(env) {
    if (!env || !env.alien) return null;
    const layout = getLayoutFromEnv(env);
    const mode = layout.config.sizeMode;
    const sx = Number(env.shipX || 0);
    const sy = Number(env.shipY || 0);
    if (mode === "toric") {
      return {
        x: env.alien.x + wrapDelta(sx - env.alien.x, layout.worldW),
        y: env.alien.y + wrapDelta(sy - env.alien.y, layout.worldH),
      };
    }
    if (mode === "spherical") {
      return {
        x: env.alien.x + wrapDelta(sx - env.alien.x, layout.worldW),
        y: sy,
      };
    }
    return null;
  }

  function update(dt, timeSec, env) {
    if (poleCrossCooldown > 0) {
      poleCrossCooldown = Math.max(0, poleCrossCooldown - dt);
    }
    if (!env || !env.alien) return;
    const layout = getLayoutFromEnv(env);
    const info = sampleAt(env.alien.x, env.alien.y, layout);
    if (info && info.primary && info.primary.id !== lastKnownRegionId) {
      lastKnownRegionId = info.primary.id;
      if (poleCrossCooldown <= 0.8) {
        regionBannerText = `${info.primary.icon} ${info.primary.name}`;
        regionBannerColor = info.primary.biome?.accentColor || "#5cebc9";
        regionBannerTimer = 2.8;
      }
    }
    if (regionBannerTimer > 0) {
      regionBannerTimer = Math.max(0, regionBannerTimer - dt);
    }

    let targetGlacial = 0;
    let nextGlacialBiome = null;
    if (info && info.inBounds) {
      const pIsGlacial = info.primary && (info.primary.theme === "glacial" || info.primary.id === "toundra_glaciaire");
      const sIsGlacial = info.secondary && (info.secondary.theme === "glacial" || info.secondary.id === "toundra_glaciaire");
      if (pIsGlacial) {
        targetGlacial += 1 - (info.blend || 0);
        nextGlacialBiome = info.primary.biome || null;
      }
      if (sIsGlacial) {
        targetGlacial += (info.blend || 0);
        if (!nextGlacialBiome) nextGlacialBiome = info.secondary.biome || null;
      }
    }
    glacialWindBiome = nextGlacialBiome;
    glacialWindIntensity = lerp(glacialWindIntensity, clamp(targetGlacial, 0, 1), clamp((dt || 0.016) * 2.4, 0, 1));
    if (glacialWindIntensity < 0.004 && targetGlacial === 0) {
      glacialWindIntensity = 0;
    }
    const baseGen = getBaseWindGen();
    if (glacialWindIntensity > 0.004 && baseGen && typeof baseGen.updateGlacialWind === "function") {
      baseGen.updateGlacialWind(dt, timeSec, env, glacialWindIntensity, glacialWindBiome);
    } else if (
      baseGen &&
      typeof baseGen.getGlacialWindState === "function" &&
      typeof baseGen.resetGlacialWind === "function" &&
      baseGen.getGlacialWindState().active
    ) {
      baseGen.resetGlacialWind();
    }
    if (apocalypseFx && typeof apocalypseFx.update === "function") {
      apocalypseFx.update(dt, timeSec, env);
    }
  }

  function drawWorldBefore(ctx, timeSec, env) {
    if (glacialWindIntensity > 0.01) {
      const baseGen = getBaseWindGen();
      if (baseGen && typeof baseGen.drawGlacialWindGround === "function") {
        baseGen.drawGlacialWindGround(ctx, timeSec, env, glacialWindIntensity);
      }
    }
    if (apocalypseFx && typeof apocalypseFx.drawWorldBefore === "function") {
      apocalypseFx.drawWorldBefore(ctx, timeSec, env);
    }
  }

  function drawWorldAfter(ctx, timeSec, env) {
    if (apocalypseFx && typeof apocalypseFx.drawWorldAfter === "function") {
      apocalypseFx.drawWorldAfter(ctx, timeSec, env);
    }
  }

  function drawOverlay(ctx, viewW, viewH, timeSec, env) {
    if (!env || !env.alien) return;
    if (apocalypseFx && typeof apocalypseFx.drawOverlay === "function") {
      apocalypseFx.drawOverlay(ctx, viewW, viewH, timeSec, env);
    }
    if (glacialWindIntensity > 0.004) {
      const baseGen = getBaseWindGen();
      if (baseGen && typeof baseGen.drawGlacialWindOverlay === "function") {
        baseGen.drawGlacialWindOverlay(ctx, viewW, viewH, timeSec, env, glacialWindIntensity);
      }
    }
    const layout = getLayoutFromEnv(env);
    const info = sampleAt(env.alien.x, env.alien.y, layout);
    const mode = layout.config.sizeMode;
    let label = info.inBounds && info.primary
      ? `${info.primary.icon} ${info.primary.name}`
      : "🌌 Bordure de la Planète";
    if (regionBannerTimer > 0 && regionBannerText) {
      label = regionBannerText;
    } else if (mode === "spherical" && info.inBounds && info.primary) {
      label = `${info.primary.icon} ${info.primary.name} • ${formatLatLon(env.alien.x, env.alien.y, layout)}`;
    } else if (mode === "toric" && info.primary) {
      label = `${info.primary.icon} ${info.primary.name} 🍩`;
    }
    const accent = (regionBannerTimer > 0 && regionBannerColor)
      ? regionBannerColor
      : (info.inBounds && info.primary ? (info.primary.biome?.accentColor || "#5cebc9") : "#94a3b8");

    ctx.save();
    ctx.font = "700 13px -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif";
    const safe = (window.AssemblageRuntime && typeof window.AssemblageRuntime.getSettingsSafeZone === "function")
      ? window.AssemblageRuntime.getSettingsSafeZone()
      : { top: 12, clearLeft: 66, clearTop: 66 };
    const isPiloting = Boolean(
      (env.ship && env.ship.isPiloting)
      || (typeof document !== "undefined" && document.body && document.body.classList.contains("ship-pilot-active"))
    );
    let pilotBarBottom = 0;
    if (isPiloting && typeof document !== "undefined") {
      const pilotBarEl = document.querySelector("#ship-pilot-hud.active .ship-pilot-bar");
      if (pilotBarEl) {
        const rect = pilotBarEl.getBoundingClientRect();
        if (rect && rect.height > 0) pilotBarBottom = Math.ceil(rect.bottom);
      }
      if (pilotBarBottom <= 0) pilotBarBottom = safe.top + 44;
    }
    const tw = ctx.measureText(label).width;
    const rawPw = tw + 24;
    const maxCenterW = Math.max(120, viewW - 2 * safe.clearLeft);
    const fitsTopCenter = rawPw <= maxCenterW;
    const basePy = fitsTopCenter ? Math.max(14, safe.top + 8) : safe.clearTop;
    const py = isPiloting ? Math.max(basePy, pilotBarBottom + 8) : basePy;
    const pw = (fitsTopCenter || py < safe.clearTop)
      ? Math.min(rawPw, maxCenterW)
      : Math.min(rawPw, Math.max(120, viewW - 24));
    const ph = 28;
    const px = viewW * 0.5 - pw * 0.5;
    ctx.globalAlpha = regionBannerTimer > 0 ? 0.96 : 0.76;
    ctx.fillStyle = "rgba(10, 16, 30, 0.84)";
    ctx.strokeStyle = accent;
    ctx.lineWidth = regionBannerTimer > 0 ? 2 : 1.2;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 14);
    else ctx.rect(px, py, pw, ph);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#f1f5f9";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, viewW * 0.5, py + ph * 0.5 + 0.5, pw - 20);
    ctx.restore();
  }

  function onPointerDown(wx, wy, _sx, _sy, _touchId, env) {
    if (!env || !env.chunks || typeof env.travelToBiome !== "function") return false;
    const cx = Math.floor(wx / env.CHUNK_SIZE);
    const cy = Math.floor(wy / env.CHUNK_SIZE);
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ch = env.chunks.get(`${cx + dx},${cy + dy}`);
        if (!ch || !Array.isArray(ch.portals)) continue;
        for (const p of ch.portals) {
          if (Math.hypot(wx - p.x, wy - p.y) <= 44) {
            env.travelToBiome(p.biomeId);
            return true;
          }
        }
      }
    }
    return false;
  }

  function reset() {
    lastKnownRegionId = "";
    regionBannerText = "";
    regionBannerTimer = 0;
    poleCrossCooldown = 0;
    glacialWindIntensity = 0;
    glacialWindBiome = null;
    const baseGen = getBaseWindGen();
    if (baseGen && typeof baseGen.resetGlacialWind === "function") {
      baseGen.resetGlacialWind();
    }
    if (apocalypseFx && typeof apocalypseFx.reset === "function") {
      apocalypseFx.reset();
    }
    lastMinimapKey = "";
    lastStaticWorldKey = "";
  }

  function onUnload() {
    reset();
  }

  const API = window.AssemblageBiomeIntegrator || {};
  Object.assign(API, {
    GENERATOR_ID,
    isAutonomousBiome,
    isIntegratorBiome,
    normalizeSizeMode,
    getModeLabel,
    normalizeConfig,
    buildLayout,
    sampleAt,
    sampleGroundRgb,
    wrapWorldPos,
    worldToLatLon,
    formatLatLon,
    renderMinimapToCanvas,
    invalidateCache: () => {
      cachedLayoutSig = "";
      cachedLayout = null;
      lastMinimapKey = "";
      lastStaticWorldKey = "";
    },
  });
  window.AssemblageBiomeIntegrator = API;

  const generatorObj = {
    id: GENERATOR_ID,
    name: "Planète",
    description: "Combine plusieurs biomes en une carte continue explorable.",
    getLocalBiomeIdAt,
    generateChunk,
    drawChunk,
    resolveTerrainConstraint,
    getCompassTarget,
    update,
    drawWorldBefore,
    drawWorldAfter,
    drawOverlay,
    onPointerDown,
    reset,
    onUnload,
  };
  window.AssemblageBiomeGenerators = window.AssemblageBiomeGenerators || {};
  window.AssemblageBiomeGenerators[GENERATOR_ID] = generatorObj;
  window.AssemblageBiomeGenerators["biome_integrator"] = generatorObj;
})();
