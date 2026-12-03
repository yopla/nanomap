// Utilitaires partagés, audio pentatonique doux, bus d'événements et rendu de base pour les 7 biomes de « La Planète Carillon ».
(function () {
  const C = (window.CarillonBiomes = window.CarillonBiomes || {});

  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(e0, e1, x) {
    const t = clamp((x - e0) / (e1 - e0 || 1), 0, 1);
    return t * t * (3 - 2 * t);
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
    return `rgba(${Math.round(clamp(c[0], 0, 255))},${Math.round(clamp(c[1], 0, 255))},${Math.round(clamp(c[2], 0, 255))},${clamp(a, 0, 1).toFixed(3)})`;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function chunkRng(worldSeed, cx, cy, salt) {
    const h = ((Math.imul(worldSeed | 0, 73856093) ^ Math.imul(cx | 0, 19349663) ^ Math.imul(cy | 0, 83492791) ^ Math.imul(salt | 0, 2654435761)) >>> 0) || 1;
    return mulberry32(h);
  }

  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296 * 2 - 1;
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

  function fbm(x, y, seed, octaves = 3) {
    let val = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise2D(x * freq, y * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / (norm || 1);
  }

  function canPlaceSpot(spots, x, y, r, minSep = 36) {
    if (!spots) return true;
    for (let i = 0; i < spots.length; i++) {
      const s = spots[i];
      if (Math.hypot(x - s.x, y - s.y) < r + s.r + minSep) return false;
    }
    return true;
  }

  function registerSpot(spots, x, y, r) {
    if (spots) spots.push({ x, y, r });
  }

  function getViewBounds(env, pad = 200) {
    if (!env || !env.cam) return null;
    const cam = env.cam;
    const zoom = Math.max(0.2, Number(env.currentZoom) || 1);
    const viewW = Number(env.viewW) || 1280;
    const viewH = Number(env.viewH) || 720;
    const is25D = is25DActive();
    const rawHW = (viewW * 0.5) / zoom;
    const rawHH = (viewH * (is25D ? 0.65 : 0.5)) / (zoom * (is25D ? 0.6 : 1));
    let halfW = rawHW + pad;
    let halfH = rawHH + pad;
    if (cam.angle) {
      const ac = Math.abs(Math.cos(cam.angle));
      const as = Math.abs(Math.sin(cam.angle));
      halfW = rawHW * ac + rawHH * as + pad;
      halfH = rawHW * as + rawHH * ac + pad;
    }
    return {
      minX: cam.x - halfW,
      maxX: cam.x + halfW,
      minY: cam.y - halfH,
      maxY: cam.y + halfH,
    };
  }

  function isChunkVisible(chOrSt, bounds, chunkSize = 512) {
    if (!bounds) return true;
    const ox = chOrSt.cx * chunkSize;
    const oy = chOrSt.cy * chunkSize;
    return !(ox + chunkSize < bounds.minX || ox > bounds.maxX || oy + chunkSize < bounds.minY || oy > bounds.maxY);
  }

  function is25DActive() {
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    return Boolean((p25d && typeof p25d.isActive === "function" && p25d.isActive()) || (typeof window !== "undefined" && window.Assemblage25DActive));
  }

  function spawnPickups(cx, cy, env, rng) {
    const pickups = [];
    const activeLevel1Elements = Array.isArray(env && env.spawnableElements) ? env.spawnableElements : [];
    if (!activeLevel1Elements.length) return pickups;
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const activeBiomeId = env && env.biomeId;

    let totalWeight = 0;
    for (const elW of activeLevel1Elements) {
      totalWeight += Math.max(0, Number(elW.spawnWeight ?? 100));
    }
    const pickupCount = 3 + Math.floor(rng() * 3);
    const chunkMask = typeof env.getChunkMask === "function" ? env.getChunkMask(activeBiomeId, cx, cy) : 0;
    for (let i = 0; i < pickupCount; i++) {
      const wx = ox + 40 + rng() * (CHUNK_SIZE - 80);
      const wy = oy + 40 + rng() * (CHUNK_SIZE - 80);
      if (Math.hypot(wx, wy) < LANDING_CLEAR_RADIUS - 35) continue;
      let elIdx = 0;
      if (totalWeight > 0) {
        const roll = rng() * totalWeight;
        let acc = 0;
        elIdx = activeLevel1Elements.length - 1;
        for (let j = 0; j < activeLevel1Elements.length; j++) {
          acc += Math.max(0, Number(activeLevel1Elements[j].spawnWeight ?? 100));
          if (roll <= acc) {
            elIdx = j;
            break;
          }
        }
      } else {
        elIdx = Math.floor(rng() * activeLevel1Elements.length);
      }
      const el = activeLevel1Elements[elIdx];
      if ((chunkMask & (1 << i)) !== 0) continue;
      pickups.push({
        index: i,
        x: wx,
        y: wy,
        elementId: el.id,
        icon: el.icon || "",
        color: el.color || "#6ee7ff",
        collected: false,
      });
    }
    return pickups;
  }

  function makeTiles(cx, cy, env, colorFn) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const subCount = (env && env.TILE_COUNT) || 8;
    const subSize = CHUNK_SIZE / subCount;
    const ox = cx * CHUNK_SIZE;
    const oy = cy * CHUNK_SIZE;
    const tiles = [];
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        const wx = ox + (tx + 0.5) * subSize;
        const wy = oy + (ty + 0.5) * subSize;
        tiles.push(colorFn(wx, wy, env));
      }
    }
    return { subCount, subSize, tiles };
  }

  function renderCachedGround(ch, env, drawDecorFn) {
    if (typeof document === "undefined") return null;
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const cv = document.createElement("canvas");
    cv.width = CHUNK_SIZE;
    cv.height = CHUNK_SIZE;
    const g = cv.getContext("2d");
    if (!g) return null;
    const subCount = ch.subCount || env.TILE_COUNT || 8;
    const subSize = ch.subSize || CHUNK_SIZE / subCount;
    for (let ty = 0; ty < subCount; ty++) {
      for (let tx = 0; tx < subCount; tx++) {
        g.fillStyle = (ch.tiles && ch.tiles[ty * subCount + tx]) || "#1f1d38";
        g.fillRect(tx * subSize, ty * subSize, subSize + 1, subSize + 1);
      }
    }
    if (typeof drawDecorFn === "function") {
      g.save();
      g.translate(-ch.ox, -ch.oy);
      drawDecorFn(g, ch, env);
      g.restore();
    }
    return cv;
  }

  function drawLandingRings(g, ch, env) {
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (ch.ox <= LANDING_CLEAR_RADIUS && ch.ox + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS &&
        ch.oy <= LANDING_CLEAR_RADIUS && ch.oy + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS) {
      const acc = ch.accent || (env && env.accentRgb) || [110, 231, 255];
      g.save();
      g.translate(-ch.ox, -ch.oy);
      g.strokeStyle = rgbStr(acc, 0.25);
      g.lineWidth = 2.2;
      g.beginPath();
      g.arc(0, 0, 152, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = rgbStr(acc, 0.14);
      g.lineWidth = 1.4;
      g.beginPath();
      g.arc(0, 0, 120, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }

  function precache25DGround(ch, env, drawDecorFn) {
    if (typeof document === "undefined" || !ch) return null;
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const cacheTag = (ch.theme || "") + "|" + CHUNK_SIZE;
    if (ch._ground25DCanvas && ch._ground25DTag === cacheTag) return ch._ground25DCanvas;
    const cv = renderCachedGround(ch, env, drawDecorFn);
    if (!cv) return null;
    const g = cv.getContext("2d");
    if (g) drawLandingRings(g, ch, env);
    ch._ground25DCanvas = cv;
    ch._ground25DTag = cacheTag;
    ch._borderCraters25D = [];
    return cv;
  }

  function project25D(wx, wy, z = 0) {
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (!p25d || typeof p25d.projectWorldToScreen !== "function") return null;
    return p25d.projectWorldToScreen(wx, wy, z);
  }

  function drawChunkWithCache(ctx, ch, env, drawDecorFn) {
    if (!ch._groundCanvas && typeof document !== "undefined") {
      ch._groundCanvas = renderCachedGround(ch, env, drawDecorFn);
    }
    if (ch._groundCanvas) {
      ctx.drawImage(ch._groundCanvas, ch.ox, ch.oy);
    } else {
      const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
      const subCount = ch.subCount || env.TILE_COUNT || 8;
      const subSize = ch.subSize || CHUNK_SIZE / subCount;
      for (let ty = 0; ty < subCount; ty++) {
        for (let tx = 0; tx < subCount; tx++) {
          ctx.fillStyle = ch.tiles[ty * subCount + tx];
          ctx.fillRect(ch.ox + tx * subSize, ch.oy + ty * subSize, subSize + 1, subSize + 1);
        }
      }
    }
    const CHUNK_SIZE = (env && env.CHUNK_SIZE) || 512;
    const LANDING_CLEAR_RADIUS = (env && env.LANDING_CLEAR_RADIUS) || 230;
    if (ch.ox <= LANDING_CLEAR_RADIUS && ch.ox + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS &&
        ch.oy <= LANDING_CLEAR_RADIUS && ch.oy + CHUNK_SIZE >= -LANDING_CLEAR_RADIUS) {
      const acc = ch.accent || (env && env.accentRgb) || [110, 231, 255];
      ctx.strokeStyle = rgbStr(acc, 0.25);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 152, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = rgbStr(acc, 0.14);
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 120, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (env && typeof env.drawPickups === "function") {
      env.drawPickups(ctx, ch);
    }
  }

  // Synthétiseur pentatonique WebAudio doux (sans dépendance externe)
  let sharedAudioCtx = null;
  let lastChimeMs = 0;
  const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99, 880.0];

  function playChime(noteIdx = 0, opts = {}) {
    try {
      if (typeof window === "undefined") return;
      if (localStorage.getItem("assemblage_sfx_muted") === "1" || localStorage.getItem("assemblage_sfx_muted") === "true") return;
      const nowMs = Date.now();
      if (!opts.force && nowMs - lastChimeMs < 55) return;
      lastChimeMs = nowMs;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!sharedAudioCtx) sharedAudioCtx = new AC();
      if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
      }
      if (sharedAudioCtx.state !== "running") return;
      const t = sharedAudioCtx.currentTime;
      const idx = Math.abs(Math.floor(noteIdx)) % PENTATONIC_HZ.length;
      const baseHz = (Number(opts.freq) > 0) ? Number(opts.freq) : PENTATONIC_HZ[idx];
      const dur = clamp(Number(opts.duration || 0.42), 0.12, 1.4);
      const gainVal = clamp(Number(opts.volume || 0.08), 0.01, 0.18);

      const osc = sharedAudioCtx.createOscillator();
      const osc2 = sharedAudioCtx.createOscillator();
      const gain = sharedAudioCtx.createGain();
      osc.type = opts.wave || "sine";
      osc2.type = "triangle";
      osc.frequency.setValueAtTime(baseHz, t);
      osc2.frequency.setValueAtTime(baseHz * 2.0, t);

      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(gainVal, t + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      const g2 = sharedAudioCtx.createGain();
      g2.gain.value = 0.28;
      osc.connect(gain);
      osc2.connect(g2);
      g2.connect(gain);
      gain.connect(sharedAudioCtx.destination);

      osc.start(t);
      osc2.start(t);
      osc.stop(t + dur + 0.03);
      osc2.stop(t + dur + 0.03);
    } catch (_e) {}
  }

  function emitCarillonEvent(type, payload = {}) {
    if (typeof window === "undefined") return;
    const detail = Object.assign({ type: String(type || "") }, payload);
    const bus = window.AssemblageCarillonBus;
    if (bus && typeof bus.emit === "function") {
      try { bus.emit(detail.type, detail); } catch (_e) {}
    }
    try {
      window.dispatchEvent(new CustomEvent("assemblage:carillon", { detail }));
    } catch (_e) {}
  }

  function registerPreloader(id, keys, icon, title, accent, message) {
    const RT = typeof window !== "undefined" ? window.AssemblageRuntime : null;
    if (!RT || typeof RT.registerBiomePreloader !== "function") return null;
    return RT.registerBiomePreloader({
      id,
      keys,
      icon,
      title,
      titlePrefix: "Destination : ",
      message,
      defaultStatus: "Accordage du paysage…",
      accent,
      titleColor: "#f8fafc",
      titleUppercase: false,
      titleWeight: 800,
      borderRadius: 22,
      iconSize: 42,
      overlayBg: "rgba(12, 10, 26, 0.62)",
      cardBg: "rgba(18, 16, 36, 0.94)",
      textColor: "#f8fafc",
      dynamicFromBiome: true,
      useBiomeDescription: true,
      animated: true,
      defaultDelayMs: 90,
      minVisibleMs: 320,
      ensureOnUpdate: true,
    });
  }

  function register25DSource(sourceKey, drawFn) {
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (p25d && typeof p25d.registerSource === "function") {
      p25d.registerSource(sourceKey, drawFn);
    }
  }

  function unregister25DSource(sourceKey) {
    const p25d = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.parallax25d;
    if (p25d && typeof p25d.unregisterSource === "function") {
      p25d.unregisterSource(sourceKey);
    }
  }

  Object.assign(C, {
    clamp,
    lerp,
    smoothstep,
    mixRGB,
    shadeRGB,
    rgbStr,
    mulberry32,
    chunkRng,
    hash2,
    valueNoise2D,
    fbm,
    canPlaceSpot,
    registerSpot,
    getViewBounds,
    isChunkVisible,
    is25DActive,
    spawnPickups,
    makeTiles,
    renderCachedGround,
    precache25DGround,
    project25D,
    drawChunkWithCache,
    playChime,
    emitCarillonEvent,
    registerPreloader,
    register25DSource,
    unregister25DSource,
  });
})();
