// Utilitaires déterministes, couleurs, schéma de paramètres et SFX WebAudio pour Cratère.
(function () {
  const H = (window.HelldiveBiome = window.HelldiveBiome || {});

  H.PARAMS_SCHEMA = [
    { key: "rockDensity", label: "Densité rochers basaltiques", min: 0.4, max: 2.0, step: 0.1, default: 1.0, rebuildChunks: false },
    { key: "weatherIntensity", label: "Intensité cendres volcaniques", min: 0.0, max: 1.5, step: 0.1, default: 0.8, rebuildChunks: false },
  ];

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

  function hash2(ix, iy, seed) {
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) >>> 0;
    n = Math.imul(n, 1274126177) >>> 0;
    return (((n ^ (n >>> 16)) >>> 0) / 4294967296) * 2 - 1;
  }

  function hash2u(ix, iy, seed) {
    return (hash2(ix, iy, seed) + 1) * 0.5;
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
    let val = 0, amp = 0.5, freq = 1, norm = 0;
    for (let i = 0; i < octaves; i++) {
      val += valueNoise2D(x * freq, y * freq, seed + i * 31) * amp;
      norm += amp;
      amp *= 0.5;
      freq *= 2.02;
    }
    return val / norm;
  }

  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function smoothstep(edge0, edge1, x) {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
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

  // --- Synthèse Audio WebAudio légère ---
  let audioCtx = null;
  function getAudioCtx() {
    if (typeof window === "undefined") return null;
    try {
      const ha = window.AssemblageRuntime && window.AssemblageRuntime.hostAudio;
      if (ha && typeof ha.isSfxMuted === "function") {
        if (ha.isSfxMuted()) return null;
      } else {
        const rs = localStorage.getItem("assemblage_sfx_muted");
        if (rs === "1" || (rs === null && localStorage.getItem("assemblage_audio_muted") === "1")) return null;
      }
    } catch (_e) {}
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try { audioCtx = new AC(); } catch (_e) { return null; }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freqStart, freqEnd, duration, type = "sawtooth", gain = 0.08) {
    const ac = getAudioCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + duration);
      }
      g.gain.setValueAtTime(gain, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + duration);
      osc.connect(g);
      g.connect(ac.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch (_e) {}
  }

  function playSound(kind) {
    const ba = typeof window !== "undefined" && window.AssemblageRuntime && window.AssemblageRuntime.biomeAudio;
    if (ba && typeof ba.triggerAccent === "function") {
      if (kind === "hellpod") ba.triggerAccent("orbital_drop");
      else if (kind === "alarm" || kind === "beacon") ba.triggerAccent("tactical_alert");
      else if (kind === "shuttle") ba.triggerAccent("extraction_swell");
      else if (kind === "objective") ba.triggerAccent("objective_complete");
    }
    switch (kind) {
      case "shot_rifle":
        playTone(480, 130, 0.065, "sawtooth", 0.06);
        break;
      case "shot_shotgun":
        playTone(220, 55, 0.14, "square", 0.09);
        break;
      case "shot_railgun":
        playTone(920, 140, 0.22, "sawtooth", 0.1);
        break;
      case "shot_flame":
        playTone(180, 95, 0.08, "triangle", 0.04);
        break;
      case "shot_laser":
        playTone(760, 740, 0.05, "sine", 0.045);
        break;
      case "shot_plasma":
        playTone(540, 190, 0.15, "triangle", 0.09);
        break;
      case "explosion":
        playTone(140, 32, 0.34, "sawtooth", 0.13);
        break;
      case "beep":
        playTone(880, 880, 0.05, "sine", 0.06);
        break;
      case "beacon":
        playTone(620, 980, 0.18, "sine", 0.08);
        break;
      case "alarm":
        playTone(440, 660, 0.22, "square", 0.08);
        break;
      case "hellpod":
        playTone(210, 42, 0.42, "sawtooth", 0.14);
        break;
      case "shuttle":
        // Giant pterodactyl screech & powerful wingbeat
        playTone(1120, 560, 0.34, "sawtooth", 0.085);
        playTone(540, 260, 0.42, "triangle", 0.09);
        playTone(130, 68, 0.48, "sine", 0.08);
        break;
      case "objective":
        playTone(523, 784, 0.24, "triangle", 0.09);
        break;
      case "hit":
        playTone(160, 70, 0.1, "square", 0.08);
        break;
      case "pickup":
        playTone(580, 880, 0.14, "sine", 0.07);
        break;
    }
  }

  Object.assign(H, {
    mulberry32,
    hash2,
    hash2u,
    valueNoise2D,
    fbm,
    lerp,
    clamp,
    smoothstep,
    mixRGB,
    shadeRGB,
    rgbStr,
    playSound,
  });
})();
